import { CHAPTER_DEFINITIONS, type ChapterDefinition, type ChapterId } from '../curriculum/chapters';
import { LESSON_SPEAKING_EXERCISES } from '../curriculum/speakingExercises';
import type { Course, CourseDirection, Exercise, SpeakingExercise } from '../curriculum/types';

/**
 * Reusable CSV & Lossless JSON Curriculum Importer, Exporter, Validator & Template Generator.
 *
 * Guarantees:
 * - Supports all 20 published units across both courses AND automatically maps future
 *   Chapters 3–5 via CHAPTER_DEFINITIONS without requiring export code changes.
 * - Complete lossless JSON curriculum backup preserving lesson IDs, translations,
 *   all exercise types, vocabulary, audio references, reading passages, listening content,
 *   and speaking exercises.
 * - Spreadsheet CSV editing NEVER silently converts or removes advanced/code-managed
 *   exercise types; clearly identifies which exercises are CSV-editable vs code-managed.
 * - Enforces `reviewStatus: 'REVIEW_REQUIRED'` for unreviewed content.
 */

export const CSV_EDITABLE_EXERCISE_TYPES = new Set(['translation', 'fill-blank']);

export const VALID_EXERCISE_TYPES = new Set([
  'multiple-choice',
  'translation',
  'vocab-recall',
  'fill-blank',
  'sentence-builder',
  'word-match',
  'picture-choice',
  'audio-to-picture',
  'dialogue-choice',
  'listening',
  'guided-listening',
  'reading',
  'speaking',
]);

export function isCsvEditableExerciseType(type: string): boolean {
  return CSV_EDITABLE_EXERCISE_TYPES.has(type);
}

/**
 * Dynamically maps any unitOrder (1..50+) to its ChapterId using CHAPTER_DEFINITIONS,
 * so future Chapters 3–5 are included automatically without touching export code.
 */
export function getChapterIdForUnitOrder(unitOrder: number): ChapterId {
  const match = CHAPTER_DEFINITIONS.find(
    (ch) => unitOrder >= ch.unitStart && unitOrder <= ch.unitEnd,
  );
  if (match) return match.id;
  if (unitOrder <= 10) return 'chapter-1';
  if (unitOrder <= 20) return 'chapter-2';
  if (unitOrder <= 30) return 'chapter-3';
  if (unitOrder <= 40) return 'chapter-4';
  return 'chapter-5';
}

export interface ImportedLessonRow {
  courseId: CourseDirection;
  chapterId?: ChapterId;
  unitId: string;
  lessonId: string;
  lessonTitle: string;
  objective: string;
  durationMinutes: number;
  exerciseId: string;
  exerciseType: string;
  prompt: string;
  standardAnswer: string;
  acceptedVariants: string[];
  explanation: string;
  hintText?: string;
  audioId?: string;
  reviewStatus: 'REVIEW_REQUIRED' | 'VERIFIED';
  editSupport?: 'csv-editable' | 'code-managed-preserved';
}

export interface CodeManagedWarning {
  rowNumber: number;
  exerciseId: string;
  exerciseType: string;
  message: string;
}

export interface CsvImportValidationResult {
  valid: boolean;
  rows: ImportedLessonRow[];
  errors: Array<{ rowNumber: number; message: string }>;
  duplicates: string[];
  codeManagedWarnings: CodeManagedWarning[];
  summary: {
    totalRows: number;
    uniqueLessons: number;
    courses: string[];
    csvEditableRows: number;
    codeManagedRows: number;
  };
}

export const CSV_TEMPLATE_HEADERS = [
  'courseId',
  'chapterId',
  'unitId',
  'lessonId',
  'lessonTitle',
  'objective',
  'durationMinutes',
  'exerciseId',
  'exerciseType',
  'prompt',
  'standardAnswer',
  'acceptedVariants',
  'explanation',
  'hintText',
  'audioId',
  'reviewStatus',
  'editSupport',
] as const;

export function generateCurriculumCsvTemplate(): string {
  const sampleRow = [
    'en-to-ms',
    'chapter-2',
    'en-ms-unit-11',
    'en-ms-u11-l1',
    'Describing Yourself',
    'Describe your personality and hometown in Malay',
    '4',
    'en-ms-u11-l1-ex1',
    'translation',
    'I am friendly and calm.',
    'Saya ramah dan tenang.',
    'Saya peramah dan tenang',
    '"Ramah" means friendly and "tenang" means calm.',
    'Starts with Saya...',
    'ms-my-kawan-ramah',
    'REVIEW_REQUIRED',
    'csv-editable',
  ];
  return `${CSV_TEMPLATE_HEADERS.join(',')}\n${sampleRow.map(escapeCsvCell).join(',')}\n`;
}

function escapeCsvCell(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export interface ExportableLessonInput {
  courseId: CourseDirection;
  unitId: string;
  lessonId: string;
  lessonTitle: string;
  objective: string;
  durationMinutes: number;
  chapterId?: ChapterId;
  exercises: Array<{
    id: string;
    type: string;
    prompt: string;
    standardAnswer?: string;
    acceptedVariants?: string[];
    correctOptionId?: string;
    options?: Array<{ id: string; label: string }>;
    explanation: string;
    hint?: string;
    hintText?: string;
    audioId?: string;
    reviewStatus?: string;
  }>;
}

/**
 * Exports lessons to CSV, preserving exact exercise types and clearly tagging whether
 * each row is `csv-editable` (`translation`/`fill-blank`) or `code-managed-preserved`.
 */
export function exportLessonsToCsv(lessons: ExportableLessonInput[]): string {
  const lines: string[] = [CSV_TEMPLATE_HEADERS.join(',')];
  for (const lesson of lessons) {
    for (const ex of lesson.exercises) {
      const answer =
        ex.standardAnswer ??
        ex.options?.find((o) => o.id === ex.correctOptionId)?.label ??
        '';
      const editSupport = isCsvEditableExerciseType(ex.type)
        ? 'csv-editable'
        : 'code-managed-preserved';
      const row = [
        lesson.courseId,
        lesson.chapterId ?? 'chapter-1',
        lesson.unitId,
        lesson.lessonId,
        lesson.lessonTitle,
        lesson.objective,
        String(lesson.durationMinutes || 4),
        ex.id,
        ex.type,
        ex.prompt,
        answer,
        (ex.acceptedVariants ?? []).join('|'),
        ex.explanation,
        ex.hintText ?? ex.hint ?? '',
        ex.audioId ?? '',
        ex.reviewStatus === 'NATIVE_REVIEWED' || ex.reviewStatus === 'VERIFIED'
          ? 'VERIFIED'
          : 'REVIEW_REQUIRED',
        editSupport,
      ];
      lines.push(row.map(escapeCsvCell).join(','));
    }
  }
  return `${lines.join('\n')}\n`;
}

export interface CurriculumExportFilter {
  courseId?: CourseDirection | 'all';
  chapterId?: ChapterId | 'all';
  unitId?: string | 'all';
}

function filterCourses(courses: Course[], filter: CurriculumExportFilter = {}): Course[] {
  const { courseId = 'all', chapterId = 'all', unitId = 'all' } = filter;
  return courses
    .filter((c) => courseId === 'all' || c.id === courseId)
    .map((course) => ({
      ...course,
      units: course.units.filter((u) => {
        if (unitId !== 'all' && u.id !== unitId) return false;
        if (chapterId !== 'all' && getChapterIdForUnitOrder(u.order) !== chapterId) return false;
        return true;
      }),
    }))
    .filter((c) => c.units.length > 0);
}

/**
 * Exports all published units (1–20 and future Chapters 3–5 automatically) across one or both
 * courses to CSV with optional chapter and unit filters.
 */
export function exportCoursesToCsv(
  courses: Course[],
  filter: CurriculumExportFilter = {},
): { csv: string; unitCount: number; lessonCount: number; exerciseCount: number } {
  const filtered = filterCourses(courses, filter);
  const exportable: ExportableLessonInput[] = [];
  let unitCount = 0;
  let exerciseCount = 0;

  for (const course of filtered) {
    for (const unit of course.units) {
      unitCount += 1;
      const chapterId = getChapterIdForUnitOrder(unit.order);
      for (const lesson of unit.lessons) {
        exerciseCount += lesson.exercises.length;
        exportable.push({
          courseId: course.id,
          unitId: unit.id,
          lessonId: lesson.id,
          lessonTitle: lesson.title,
          objective: lesson.objective,
          durationMinutes: lesson.estimatedMinutes,
          chapterId,
          exercises: lesson.exercises.map((ex: Exercise) => ({
            id: ex.id,
            type: ex.type,
            prompt: ex.prompt,
            standardAnswer: ex.standardAnswer,
            acceptedVariants: ex.acceptedVariants,
            correctOptionId: 'correctOptionId' in ex ? ex.correctOptionId : undefined,
            options: 'options' in ex ? ex.options : undefined,
            explanation: ex.explanation,
            hintText: 'hintText' in ex ? ex.hintText : undefined,
            audioId: ex.audioId,
            reviewStatus: ex.reviewStatus,
          })),
        });
      }
    }
  }

  return {
    csv: exportLessonsToCsv(exportable),
    unitCount,
    lessonCount: exportable.length,
    exerciseCount,
  };
}

export interface LosslessCurriculumJsonBackup {
  format: 'learnmalaylah-curriculum-backup';
  version: 1;
  exportedAt: string;
  filter: Required<CurriculumExportFilter>;
  summary: {
    courses: number;
    units: number;
    lessons: number;
    exercises: number;
    vocabulary: number;
    readingLessons: number;
    listeningLessons: number;
    speakingExercises: number;
  };
  chapters: ChapterDefinition[];
  courses: Course[];
  speakingExercisesByLesson: Record<string, SpeakingExercise[]>;
}

/**
 * Produces a 100% lossless JSON backup of the curriculum, preserving every lesson ID,
 * vocabulary item, translation, exercise type, audio reference, reading passage,
 * listening transcript/alignment, and speaking exercise across all published chapters.
 */
export function exportCurriculumJsonBackup(
  courses: Course[],
  filter: CurriculumExportFilter = {},
): LosslessCurriculumJsonBackup {
  const normalizedFilter: Required<CurriculumExportFilter> = {
    courseId: filter.courseId ?? 'all',
    chapterId: filter.chapterId ?? 'all',
    unitId: filter.unitId ?? 'all',
  };
  const filtered = filterCourses(courses, normalizedFilter);

  let units = 0;
  let lessons = 0;
  let exercises = 0;
  let vocabulary = 0;
  let readingLessons = 0;
  let listeningLessons = 0;
  let speakingExercises = 0;
  const speakingExercisesByLesson: Record<string, SpeakingExercise[]> = {};

  for (const c of filtered) {
    units += c.units.length;
    for (const u of c.units) {
      lessons += u.lessons.length;
      for (const l of u.lessons) {
        vocabulary += l.vocabulary.length;
        exercises += l.exercises.length;
        if (l.lessonKind === 'reading') readingLessons += 1;
        if (l.lessonKind === 'listening') listeningLessons += 1;
        for (const ex of l.exercises) {
          if (ex.type === 'speaking') speakingExercises += 1;
        }
        const attachedSpeaking = LESSON_SPEAKING_EXERCISES[l.id];
        if (attachedSpeaking && attachedSpeaking.length > 0) {
          speakingExercisesByLesson[l.id] = attachedSpeaking;
          speakingExercises += attachedSpeaking.length;
        }
      }
    }
  }

  return {
    format: 'learnmalaylah-curriculum-backup',
    version: 1,
    exportedAt: new Date().toISOString(),
    filter: normalizedFilter,
    summary: {
      courses: filtered.length,
      units,
      lessons,
      exercises,
      vocabulary,
      readingLessons,
      listeningLessons,
      speakingExercises,
    },
    chapters: CHAPTER_DEFINITIONS,
    courses: filtered,
    speakingExercisesByLesson,
  };
}

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      cells.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  cells.push(cur.trim());
  return cells;
}

/**
 * Dry-run CSV validator. Produces row-specific errors, duplicate ID warnings, and
 * explicit code-managed notices without mutating any live curriculum state.
 */
export function validateCurriculumCsv(rawCsv: string): CsvImportValidationResult {
  const lines = rawCsv
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return {
      valid: false,
      rows: [],
      errors: [{ rowNumber: 1, message: 'CSV must contain a header row and at least one data row.' }],
      duplicates: [],
      codeManagedWarnings: [],
      summary: { totalRows: 0, uniqueLessons: 0, courses: [], csvEditableRows: 0, codeManagedRows: 0 },
    };
  }

  const headers = parseCsvLine(lines[0]);
  const optionalHeaders = new Set(['chapterId', 'editSupport']);
  const missingHeaders = CSV_TEMPLATE_HEADERS.filter(
    (h) => !optionalHeaders.has(h) && !headers.includes(h),
  );
  if (missingHeaders.length > 0) {
    return {
      valid: false,
      rows: [],
      errors: [
        {
          rowNumber: 1,
          message: `Missing required columns: ${missingHeaders.join(', ')}`,
        },
      ],
      duplicates: [],
      codeManagedWarnings: [],
      summary: { totalRows: 0, uniqueLessons: 0, courses: [], csvEditableRows: 0, codeManagedRows: 0 },
    };
  }

  const colIdx = Object.fromEntries(headers.map((h, i) => [h, i])) as Record<string, number>;
  const rows: ImportedLessonRow[] = [];
  const errors: Array<{ rowNumber: number; message: string }> = [];
  const codeManagedWarnings: CodeManagedWarning[] = [];
  const seenExerciseIds = new Set<string>();
  const duplicates: string[] = [];
  const lessonIds = new Set<string>();
  const courses = new Set<string>();
  let csvEditableRows = 0;
  let codeManagedRows = 0;

  for (let i = 1; i < lines.length; i += 1) {
    const rowNumber = i + 1;
    const cells = parseCsvLine(lines[i]);
    const get = (name: string) => (colIdx[name] !== undefined ? (cells[colIdx[name]] ?? '').trim() : '');

    const courseId = get('courseId');
    const chapterIdRaw = get('chapterId');
    const unitId = get('unitId');
    const lessonId = get('lessonId');
    const lessonTitle = get('lessonTitle');
    const objective = get('objective');
    const durationMinutes = Number(get('durationMinutes')) || 4;
    const exerciseId = get('exerciseId');
    const exerciseType = get('exerciseType');
    if (
      chapterIdRaw &&
      !['chapter-1', 'chapter-2', 'chapter-3', 'chapter-4', 'chapter-5'].includes(chapterIdRaw)
    ) {
      errors.push({
        rowNumber,
        message: `Invalid chapterId "${chapterIdRaw}" (must be chapter-1..chapter-5).`,
      });
      continue;
    }
    const prompt = get('prompt');
    const standardAnswer = get('standardAnswer');
    const acceptedRaw = get('acceptedVariants');
    const explanation = get('explanation');
    const hintText = get('hintText');
    const audioId = get('audioId');
    const reviewStatus = get('reviewStatus') === 'VERIFIED' ? 'VERIFIED' : 'REVIEW_REQUIRED';

    if (courseId !== 'en-to-ms' && courseId !== 'ms-to-en') {
      errors.push({ rowNumber, message: `Invalid courseId "${courseId}" (must be en-to-ms or ms-to-en).` });
      continue;
    }
    if (!unitId || !lessonId || !lessonTitle) {
      errors.push({ rowNumber, message: 'unitId, lessonId, and lessonTitle are required.' });
      continue;
    }
    if (!exerciseId) {
      errors.push({ rowNumber, message: 'exerciseId is required.' });
      continue;
    }
    if (!VALID_EXERCISE_TYPES.has(exerciseType)) {
      errors.push({
        rowNumber,
        message: `Unsupported exerciseType "${exerciseType}".`,
      });
      continue;
    }
    if (!prompt || !standardAnswer) {
      errors.push({ rowNumber, message: 'prompt and standardAnswer are required.' });
      continue;
    }

    const combinedCopy = `${lessonTitle} ${objective} ${prompt} ${explanation} ${hintText}`;
    if (/\b(indonesian|bahasa indonesia)\b/i.test(combinedCopy)) {
      errors.push({
        rowNumber,
        message: 'Avoid Indonesian comparisons in learner-facing copy; teach authentic Malaysian Malay directly.',
      });
      continue;
    }

    if (seenExerciseIds.has(exerciseId)) {
      duplicates.push(exerciseId);
      errors.push({ rowNumber, message: `Duplicate exerciseId "${exerciseId}" in CSV.` });
      continue;
    }
    seenExerciseIds.add(exerciseId);
    lessonIds.add(lessonId);
    courses.add(courseId);

    const editable = isCsvEditableExerciseType(exerciseType);
    if (editable) {
      csvEditableRows += 1;
    } else {
      codeManagedRows += 1;
      codeManagedWarnings.push({
        rowNumber,
        exerciseId,
        exerciseType,
        message: `"${exerciseType}" is a code-managed exercise. Existing structure (options/pairs/transcripts/speaking) will be preserved verbatim; structural edits require code.`,
      });
    }

    rows.push({
      courseId,
      chapterId: chapterIdRaw ? (chapterIdRaw as ChapterId) : undefined,
      unitId,
      lessonId,
      lessonTitle,
      objective: objective || lessonTitle,
      durationMinutes: Math.min(20, Math.max(1, Math.round(durationMinutes))),
      exerciseId,
      exerciseType,
      prompt,
      standardAnswer,
      acceptedVariants: acceptedRaw
        ? acceptedRaw
            .split('|')
            .map((v) => v.trim())
            .filter(Boolean)
        : [],
      explanation: explanation || `Standard form: ${standardAnswer}`,
      hintText: hintText || undefined,
      audioId: audioId || undefined,
      reviewStatus,
      editSupport: editable ? 'csv-editable' : 'code-managed-preserved',
    });
  }

  return {
    valid: errors.length === 0 && rows.length > 0,
    rows,
    errors,
    duplicates,
    codeManagedWarnings,
    summary: {
      totalRows: rows.length,
      uniqueLessons: lessonIds.size,
      courses: Array.from(courses),
      csvEditableRows,
      codeManagedRows,
    },
  };
}
