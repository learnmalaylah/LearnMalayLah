import { HEARTS_CONFIG } from '../config/heartsConfig';
import { getCourse, getPlayableLessons } from '../curriculum';
import type { CourseDirection, Exercise, MultipleChoiceExercise } from '../curriculum/types';
import type { ProgressState } from '../storage/types';

export interface HeartPracticeItem {
  id: string;
  sourceLabel: string;
  exercise: MultipleChoiceExercise;
  lessonTitle: string;
}

function isMultipleChoice(ex: Exercise): ex is MultipleChoiceExercise {
  return ex.type === 'multiple-choice';
}

/**
 * Builds a focused 3–5 question Heart Recovery Practice session from:
 * 1. Recent mistakes & weak SRS items
 * 2. Completed lessons (including grammar & listening comprehension)
 * 3. Earliest playable lessons if the learner is brand new
 *
 * Works 100% offline using bundled curriculum data.
 */
export function buildHeartPracticeSession(
  courseId: CourseDirection,
  progress: ProgressState,
  count: number = HEARTS_CONFIG.practiceQuestionCount,
): HeartPracticeItem[] {
  const course = getCourse(courseId);
  const playable = getPlayableLessons(courseId);
  const targetCount = Math.min(5, Math.max(3, count));
  const picked: HeartPracticeItem[] = [];
  const usedIds = new Set<string>();

  const mistakeSet = new Set(progress.recentMistakeVocabIds ?? []);
  const dueOrHardLessons = new Set<string>();
  const now = Date.now();
  for (const item of Object.values(progress.reviewItems)) {
    if (item.courseId !== courseId) continue;
    if (item.dueAt <= now || item.lastResult === 'again' || item.lastResult === 'hard') {
      dueOrHardLessons.add(item.lessonId);
    }
  }

  const completedLessonIds = new Set(
    Object.values(progress.lessons)
      .filter((l) => l.courseId === courseId && (l.status === 'completed' || l.status === 'mastered'))
      .map((l) => l.lessonId),
  );

  const pushFromLessons = (
    lessonFilter: (lesson: (typeof playable)[number]) => boolean,
    sourceLabel: string,
  ) => {
    for (const lesson of playable) {
      if (picked.length >= targetCount) return;
      if (!lessonFilter(lesson)) continue;
      for (const ex of lesson.exercises) {
        if (picked.length >= targetCount) return;
        if (!isMultipleChoice(ex)) continue;
        if (usedIds.has(ex.id)) continue;
        usedIds.add(ex.id);
        picked.push({
          id: `hp-${ex.id}`,
          sourceLabel,
          exercise: ex,
          lessonTitle: lesson.title,
        });
        break; // spread across lessons for variety
      }
    }
  };

  // Priority 1: Lessons containing recent mistake vocabulary
  if (mistakeSet.size > 0) {
    pushFromLessons(
      (l) => l.vocabulary.some((v) => mistakeSet.has(v.id)),
      courseId === 'ms-to-en' ? 'Kesilapan Lalu' : 'Recent Mistake',
    );
  }

  // Priority 2: Due or challenging SRS review lessons
  if (dueOrHardLessons.size > 0) {
    pushFromLessons(
      (l) => dueOrHardLessons.has(l.id),
      courseId === 'ms-to-en' ? 'Ulang Kaji Penting' : 'Due Review',
    );
  }

  // Priority 3: Studied grammar & completed lessons
  if (completedLessonIds.size > 0) {
    pushFromLessons(
      (l) => completedLessonIds.has(l.id) && l.lessonKind === 'grammar',
      courseId === 'ms-to-en' ? 'Tatabahasa' : 'Grammar Review',
    );
    pushFromLessons(
      (l) => completedLessonIds.has(l.id),
      courseId === 'ms-to-en' ? 'Pelajaran Selesai' : 'Earlier Lesson',
    );
  }

  // Priority 4: Fallback to foundational Unit 1 exercises so practice always works for new learners
  const unit1Lessons = course.units[0]?.lessons.filter((l) => l.status === 'playable') ?? playable;
  for (const lesson of unit1Lessons) {
    for (const ex of lesson.exercises) {
      if (picked.length >= targetCount) break;
      if (!isMultipleChoice(ex) || usedIds.has(ex.id)) continue;
      usedIds.add(ex.id);
      picked.push({
        id: `hp-${ex.id}`,
        sourceLabel: courseId === 'ms-to-en' ? 'Asas Pantas' : 'Quick Warm-Up',
        exercise: ex,
        lessonTitle: lesson.title,
      });
    }
    if (picked.length >= targetCount) break;
  }

  return picked;
}
