import {
  isCsvEditableExerciseType,
  type ImportedLessonRow,
} from '../engine/curriculumImport';
import { enToMsCourse } from './courses/en-ms';
import { msToEnCourse } from './courses/ms-en';
import type { Course, CourseDirection, Exercise, Lesson, Unit, VocabularyEntry } from './types';

function cloneCourse(course: Course): Course {
  return {
    ...course,
    units: course.units.map((u) => ({
      ...u,
      lessons: u.lessons.map((l) => ({
        ...l,
        vocabulary: [...l.vocabulary],
        exercises: [...l.exercises],
      })),
    })),
  };
}

let activeCourses: Record<CourseDirection, Course> = {
  'en-to-ms': enToMsCourse,
  'ms-to-en': msToEnCourse,
};

let activeOverlayVersion: number | null = null;

export const COURSES: Record<CourseDirection, Course> = activeCourses;

export const COURSE_LIST: Course[] = [enToMsCourse, msToEnCourse];

function rowToEditableExercise(row: ImportedLessonRow): Exercise | null {
  if (!isCsvEditableExerciseType(row.exerciseType)) {
    return null;
  }
  const audioLang: 'ms-MY' | 'en-US' = row.courseId === 'en-to-ms' ? 'ms-MY' : 'en-US';
  if (row.exerciseType === 'fill-blank') {
    const [before, after = ''] = row.prompt.split('_____');
    return {
      id: row.exerciseId,
      type: 'fill-blank',
      prompt: row.prompt,
      sentenceBefore: before.trim(),
      sentenceAfter: after.trim(),
      choices: Array.from(new Set([row.standardAnswer, ...row.acceptedVariants].filter(Boolean))),
      register: 'both',
      standardAnswer: row.standardAnswer,
      acceptedVariants: row.acceptedVariants,
      explanation: row.explanation,
      audioId: row.audioId,
      audioText: row.standardAnswer,
      audioLang,
      sourceNotes: 'Owner CSV curriculum release',
      reviewStatus: 'REVIEW_REQUIRED',
    };
  }
  return {
    id: row.exerciseId,
    type: 'translation',
    prompt: row.prompt,
    placeholder: row.courseId === 'en-to-ms' ? 'Type in Malay…' : 'Type in English…',
    hintText: row.hintText,
    register: 'both',
    standardAnswer: row.standardAnswer,
    acceptedVariants: row.acceptedVariants,
    explanation: row.explanation,
    audioId: row.audioId,
    audioText: row.standardAnswer,
    audioLang,
    sourceNotes: 'Owner CSV curriculum release',
    reviewStatus: 'REVIEW_REQUIRED',
  };
}

/**
 * Merges a published owner curriculum release from `/api/curriculum/published`
 * non-destructively into the live learner courses:
 * - Preserves ALL unmentioned existing lessons & exercises intact.
 * - NEVER silently converts or removes advanced/code-managed exercise types
 *   (guided-listening, multiple-choice, word-match, picture-choice, speaking, etc.).
 * - Calling with empty rows cleanly restores bundled courses without affecting learner progress.
 */
export function applyPublishedCurriculumOverlay(
  rows: ImportedLessonRow[],
  version: number | null = null,
): { appliedLessons: number; preservedCodeManaged: number; version: number | null } {
  if (!Array.isArray(rows) || rows.length === 0) {
    activeCourses = {
      'en-to-ms': enToMsCourse,
      'ms-to-en': msToEnCourse,
    };
    activeOverlayVersion = null;
    return { appliedLessons: 0, preservedCodeManaged: 0, version: null };
  }

  const next: Record<CourseDirection, Course> = {
    'en-to-ms': cloneCourse(enToMsCourse),
    'ms-to-en': cloneCourse(msToEnCourse),
  };

  // Group rows by courseId -> unitId -> lessonId
  const byLesson = new Map<string, ImportedLessonRow[]>();
  for (const row of rows) {
    const key = `${row.courseId}::${row.unitId}::${row.lessonId}`;
    const list = byLesson.get(key) ?? [];
    list.push(row);
    byLesson.set(key, list);
  }

  let appliedLessons = 0;
  let preservedCodeManaged = 0;

  for (const lessonRows of byLesson.values()) {
    const first = lessonRows[0];
    const course = next[first.courseId];
    if (!course) continue;

    let targetUnit: Unit;
    const foundUnit = course.units.find((u) => u.id === first.unitId);
    if (foundUnit) {
      targetUnit = foundUnit;
    } else {
      const nextOrder = course.units.reduce((max, u) => Math.max(max, u.order), 0) + 1;
      targetUnit = {
        id: first.unitId,
        courseId: first.courseId,
        order: nextOrder,
        stage: 'Foundation',
        title: `Unit ${nextOrder}`,
        subtitle: first.lessonTitle,
        objectives: [first.objective],
        lessons: [],
      };
      course.units.push(targetUnit);
    }

    const existingIdx = targetUnit.lessons.findIndex((l) => l.id === first.lessonId);
    if (existingIdx >= 0) {
      const prev = targetUnit.lessons[existingIdx];
      // Merge by exerciseId so unmentioned & code-managed exercises are NEVER dropped or converted
      const mergedExercises = [...prev.exercises];
      for (const row of lessonRows) {
        const exIdx = mergedExercises.findIndex((e) => e.id === row.exerciseId);
        if (exIdx >= 0) {
          const existingEx = mergedExercises[exIdx];
          if (isCsvEditableExerciseType(existingEx.type) && isCsvEditableExerciseType(row.exerciseType)) {
            const replacement = rowToEditableExercise(row);
            if (replacement) {
              mergedExercises[exIdx] = replacement;
            }
          } else {
            // Code-managed exercise: preserve original type & structure verbatim,
            // safely allowing non-structural explanation/prompt text polish only
            preservedCodeManaged += 1;
            mergedExercises[exIdx] = {
              ...existingEx,
              prompt: row.prompt || existingEx.prompt,
              explanation: row.explanation || existingEx.explanation,
              audioId: row.audioId || existingEx.audioId,
            };
          }
        } else {
          const created = rowToEditableExercise(row);
          if (created) {
            mergedExercises.push(created);
          } else {
            preservedCodeManaged += 1;
          }
        }
      }

      targetUnit.lessons[existingIdx] = {
        ...prev,
        title: first.lessonTitle || prev.title,
        objective: first.objective || prev.objective,
        estimatedMinutes: first.durationMinutes || prev.estimatedMinutes,
        exercises: mergedExercises,
        reviewStatus: 'REVIEW_REQUIRED',
      };
    } else {
      const editableExercises = lessonRows
        .map(rowToEditableExercise)
        .filter((e): e is Exercise => e !== null);
      preservedCodeManaged += lessonRows.length - editableExercises.length;
      if (editableExercises.length === 0) continue;

      const nextLessonOrder = targetUnit.lessons.reduce((max, l) => Math.max(max, l.order), 0) + 1;
      const newLesson: Lesson = {
        id: first.lessonId,
        unitId: targetUnit.id,
        courseId: first.courseId,
        order: nextLessonOrder,
        title: first.lessonTitle,
        subtitle: first.objective,
        objective: first.objective,
        estimatedMinutes: first.durationMinutes || 4,
        registerFocus: {
          standardForm: first.standardAnswer,
          conversationalForm: first.acceptedVariants[0] ?? first.standardAnswer,
          contextNote: first.explanation,
          doNotOvergeneralize: 'Owner-authored custom lesson (review pending).',
        },
        culturalMicroNote: 'Custom owner-published lesson (review pending).',
        reviewTags: ['custom-release'],
        status: 'playable',
        reviewStatus: 'REVIEW_REQUIRED',
        vocabulary: [],
        exercises: editableExercises,
      };
      targetUnit.lessons.push(newLesson);
    }
    appliedLessons += 1;
  }

  activeCourses = next;
  activeOverlayVersion = version;
  return { appliedLessons, preservedCodeManaged, version };
}

export function getPublishedCurriculumVersion(): number | null {
  return activeOverlayVersion;
}

export function getCourse(direction: CourseDirection): Course {
  return activeCourses[direction];
}

export function getAllLessons(direction?: CourseDirection): Lesson[] {
  const courses = direction ? [activeCourses[direction]] : [activeCourses['en-to-ms'], activeCourses['ms-to-en']];
  return courses.flatMap((course) => course.units.flatMap((unit) => unit.lessons));
}

export function getPlayableLessons(direction?: CourseDirection): Lesson[] {
  return getAllLessons(direction).filter((lesson) => lesson.status === 'playable');
}

export function getLessonById(courseId: CourseDirection, lessonId: string): Lesson | undefined {
  return getAllLessons(courseId).find((lesson) => lesson.id === lessonId);
}

export function getAllVocabulary(direction?: CourseDirection): VocabularyEntry[] {
  return getAllLessons(direction).flatMap((lesson) => lesson.vocabulary);
}

export function getVocabularyById(vocabId: string): VocabularyEntry | undefined {
  return getAllVocabulary().find((entry) => entry.id === vocabId);
}
