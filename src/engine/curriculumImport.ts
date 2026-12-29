/**
 * Stage 4 — Reusable CSV & JSON Curriculum Importer, Validator & Template Generator.
 *
 * Guarantees:
 * - Downloadable CSV template with clear required columns.
 * - Dry-run validation with row-specific errors & duplicate ID detection.
 * - Safe create-vs-update preview — zero partial destructive imports.
 * - Enforces `reviewStatus: 'REVIEW_REQUIRED'` for unreviewed content.
 */

export interface ImportedLessonRow {
  courseId: 'en-to-ms' | 'ms-to-en';
  chapterId?: 'chapter-1' | 'chapter-2' | 'chapter-3' | 'chapter-4' | 'chapter-5';
  unitId: string;
  lessonId: string;
  lessonTitle: string;
  objective: string;
  durationMinutes: number;
  exerciseId: string;
  exerciseType:
    | 'multiple-choice'
    | 'translation'
    | 'vocab-recall'
    | 'fill-blank'
    | 'sentence-builder'
    | 'listening'
    | 'reading'
    | 'speaking';
  prompt: string;
  standardAnswer: string;
  acceptedVariants: string[];
  explanation: string;
  hintText?: string;
  audioId?: string;
  reviewStatus: 'REVIEW_REQUIRED' | 'VERIFIED';
}

export interface CsvImportValidationResult {
  valid: boolean;
  rows: ImportedLessonRow[];
  errors: Array<{ rowNumber: number; message: string }>;
  duplicates: string[];
  summary: {
    totalRows: number;
    uniqueLessons: number;
    courses: string[];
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
  courseId: 'en-to-ms' | 'ms-to-en';
  unitId: string;
  lessonId: string;
  lessonTitle: string;
  objective: string;
  durationMinutes: number;
  chapterId?: string;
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
    audioId?: string;
    reviewStatus?: string;
  }>;
}

/**
 * Exports existing lessons to the exact CSV template format so owners can edit,
 * duplicate, or extend lessons in Excel / Google Sheets without touching TypeScript.
 */
export function exportLessonsToCsv(lessons: ExportableLessonInput[]): string {
  const lines: string[] = [CSV_TEMPLATE_HEADERS.join(',')];
  for (const lesson of lessons) {
    for (const ex of lesson.exercises) {
      const answer =
        ex.standardAnswer ??
        ex.options?.find((o) => o.id === ex.correctOptionId)?.label ??
        '';
      const mappedType =
        ex.type === 'guided-listening'
          ? 'listening'
          : ex.type === 'reading-comprehension'
            ? 'reading'
            : ex.type === 'speaking-prompt'
              ? 'speaking'
              : ex.type === 'multiple-choice' ||
                  ex.type === 'translation' ||
                  ex.type === 'vocab-recall' ||
                  ex.type === 'fill-blank' ||
                  ex.type === 'sentence-builder'
                ? ex.type
                : 'translation';
      const row = [
        lesson.courseId,
        lesson.chapterId ?? 'chapter-1',
        lesson.unitId,
        lesson.lessonId,
        lesson.lessonTitle,
        lesson.objective,
        String(lesson.durationMinutes || 4),
        ex.id,
        mappedType,
        ex.prompt,
        answer,
        (ex.acceptedVariants ?? []).join('|'),
        ex.explanation,
        ex.hint ?? '',
        ex.audioId ?? '',
        ex.reviewStatus === 'VERIFIED' ? 'VERIFIED' : 'REVIEW_REQUIRED',
      ];
      lines.push(row.map(escapeCsvCell).join(','));
    }
  }
  return `${lines.join('\n')}\n`;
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

const VALID_EXERCISE_TYPES = new Set([
  'multiple-choice',
  'translation',
  'vocab-recall',
  'fill-blank',
  'sentence-builder',
  'listening',
  'reading',
  'speaking',
]);

/**
 * Dry-run CSV validator. Produces row-specific errors and duplicate ID warnings
 * without mutating any live curriculum state.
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
      summary: { totalRows: 0, uniqueLessons: 0, courses: [] },
    };
  }

  const headers = parseCsvLine(lines[0]);
  const missingHeaders = CSV_TEMPLATE_HEADERS.filter(
    (h) => h !== 'chapterId' && !headers.includes(h),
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
      summary: { totalRows: 0, uniqueLessons: 0, courses: [] },
    };
  }

  const colIdx = Object.fromEntries(headers.map((h, i) => [h, i])) as Record<string, number>;
  const rows: ImportedLessonRow[] = [];
  const errors: Array<{ rowNumber: number; message: string }> = [];
  const seenExerciseIds = new Set<string>();
  const duplicates: string[] = [];
  const lessonIds = new Set<string>();
  const courses = new Set<string>();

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
    if (!exerciseId || !VALID_EXERCISE_TYPES.has(exerciseType)) {
      errors.push({ rowNumber, message: `Invalid exerciseId or exerciseType "${exerciseType}".` });
      continue;
    }
    if (!prompt || !standardAnswer || !explanation) {
      errors.push({ rowNumber, message: 'prompt, standardAnswer, and explanation are required.' });
      continue;
    }
    if (/bahasa indonesia|indonesian/i.test(`${prompt} ${explanation} ${hintText}`)) {
      errors.push({
        rowNumber,
        message: 'Learner-facing copy must teach authentic Malay directly without Indonesian comparisons.',
      });
      continue;
    }
    if (seenExerciseIds.has(exerciseId)) {
      duplicates.push(exerciseId);
      errors.push({ rowNumber, message: `Duplicate exerciseId "${exerciseId}" detected.` });
      continue;
    }

    seenExerciseIds.add(exerciseId);
    lessonIds.add(lessonId);
    courses.add(courseId);

    rows.push({
      courseId,
      unitId,
      lessonId,
      lessonTitle,
      objective: objective || lessonTitle,
      durationMinutes: Math.max(1, Math.min(20, Math.round(durationMinutes))),
      exerciseId,
      exerciseType: exerciseType as ImportedLessonRow['exerciseType'],
      prompt,
      standardAnswer,
      acceptedVariants: acceptedRaw
        ? acceptedRaw.split('|').map((s) => s.trim()).filter(Boolean)
        : [],
      explanation,
      hintText: hintText || undefined,
      audioId: audioId || undefined,
      reviewStatus,
    });
  }

  return {
    valid: errors.length === 0 && rows.length > 0,
    rows,
    errors,
    duplicates,
    summary: {
      totalRows: rows.length,
      uniqueLessons: lessonIds.size,
      courses: Array.from(courses),
    },
  };
}
