import { getCourse } from '../curriculum';
import type {
  CourseDirection,
  DialogueChoiceExercise,
  Exercise,
  FillBlankExercise,
  ListeningExercise,
  MultipleChoiceExercise,
} from '../curriculum/types';

export type PlacementSkill = 'vocabulary' | 'grammar' | 'reading' | 'listening';

export interface PlacementQuestion {
  id: string;
  skill: PlacementSkill;
  unitOrder: number;
  unitTitle: string;
  lessonId: string;
  prompt: string;
  passage?: string;
  sentenceBefore?: string;
  sentenceAfter?: string;
  audioId?: string;
  audioText?: string;
  audioLang?: 'ms-MY' | 'en-US';
  transcript?: string;
  options: Array<{ id: string; label: string }>;
  correctOptionId: string;
  explanation: string;
}

export interface PlacementAssessmentResult {
  courseId: CourseDirection;
  totalQuestions: number;
  correctAnswers: number;
  scorePercent: number;
  recommendedUnitOrder: number;
  recommendedUnitTitle: string;
  skillBreakdown: Record<PlacementSkill, { correct: number; total: number }>;
  summaryTitleEn: string;
  summaryTitleMs: string;
  summaryBodyEn: string;
  summaryBodyMs: string;
}

export const PLACEMENT_HONEST_DISCLAIMER_EN =
  'This quick check only recommends a comfortable starting unit in LearnMalayLah. It is not a certified CEFR examination and does not award XP, completed lessons, streaks, passport stamps, or chapter mastery seals.';

export const PLACEMENT_HONEST_DISCLAIMER_MS =
  'Semakan pantas ini hanya mencadangkan unit permulaan yang sesuai di LearnMalayLah. Ia bukan peperiksaan CEFR bertauliah dan tidak memberikan XP, pelajaran tamat, rekod harian, cop pasport, atau mohor bab.';

function toPlacementQuestion(
  ex: Exercise,
  skill: PlacementSkill,
  unitOrder: number,
  unitTitle: string,
  lessonId: string,
  courseId: CourseDirection,
): PlacementQuestion | null {
  const defaultLang: 'ms-MY' | 'en-US' = courseId === 'en-to-ms' ? 'ms-MY' : 'en-US';

  if (ex.type === 'multiple-choice') {
    const mc = ex as MultipleChoiceExercise;
    if (!mc.options || mc.options.length < 2) return null;
    return {
      id: `place-${ex.id}`,
      skill,
      unitOrder,
      unitTitle,
      lessonId,
      prompt: mc.prompt,
      audioId: mc.audioId,
      audioText: mc.audioText,
      audioLang: mc.audioLang ?? defaultLang,
      options: mc.options.map((o) => ({ id: o.id, label: o.label })),
      correctOptionId: mc.correctOptionId,
      explanation: mc.explanation,
    };
  }

  if (ex.type === 'fill-blank') {
    const fb = ex as FillBlankExercise;
    if (!fb.choices || fb.choices.length < 2) return null;
    const correctIndex = fb.choices.findIndex(
      (c) => c.trim().toLowerCase() === fb.standardAnswer.trim().toLowerCase(),
    );
    if (correctIndex < 0) return null;
    return {
      id: `place-${ex.id}`,
      skill,
      unitOrder,
      unitTitle,
      lessonId,
      prompt: fb.prompt,
      sentenceBefore: fb.sentenceBefore,
      sentenceAfter: fb.sentenceAfter,
      audioId: fb.audioId,
      audioText: fb.audioText,
      audioLang: fb.audioLang ?? defaultLang,
      options: fb.choices.map((label, idx) => ({ id: `opt-${idx}`, label })),
      correctOptionId: `opt-${correctIndex}`,
      explanation: fb.explanation,
    };
  }

  if (ex.type === 'listening') {
    const li = ex as ListeningExercise;
    if (!li.options || li.options.length < 2) return null;
    return {
      id: `place-${ex.id}`,
      skill: 'listening',
      unitOrder,
      unitTitle,
      lessonId,
      prompt: li.prompt,
      audioId: li.audioId,
      audioText: li.audioText ?? li.transcript,
      audioLang: li.audioLang ?? defaultLang,
      transcript: li.transcript,
      options: li.options.map((o) => ({ id: o.id, label: o.label })),
      correctOptionId: li.correctOptionId,
      explanation: li.explanation,
    };
  }

  if (ex.type === 'dialogue-choice') {
    const dc = ex as DialogueChoiceExercise;
    if (!dc.options || dc.options.length < 2) return null;
    return {
      id: `place-${ex.id}`,
      skill: 'reading',
      unitOrder,
      unitTitle,
      lessonId,
      prompt: dc.prompt,
      passage: `${dc.speakerName}: “${dc.speakerLine}”`,
      audioId: dc.audioId,
      audioText: dc.audioText ?? dc.speakerLine,
      audioLang: dc.audioLang ?? defaultLang,
      options: dc.options.map((o) => ({ id: o.id, label: o.label })),
      correctOptionId: dc.correctOptionId,
      explanation: dc.explanation,
    };
  }

  return null;
}

interface SlotSpec {
  minUnit: number;
  maxUnit: number;
  preferredTypes: Exercise['type'][];
  skill: PlacementSkill;
}

const PLACEMENT_SLOTS: SlotSpec[] = [
  { minUnit: 1, maxUnit: 2, preferredTypes: ['multiple-choice'], skill: 'vocabulary' },
  { minUnit: 1, maxUnit: 3, preferredTypes: ['listening', 'multiple-choice'], skill: 'listening' },
  { minUnit: 3, maxUnit: 5, preferredTypes: ['fill-blank', 'multiple-choice'], skill: 'grammar' },
  { minUnit: 4, maxUnit: 6, preferredTypes: ['multiple-choice'], skill: 'vocabulary' },
  { minUnit: 6, maxUnit: 9, preferredTypes: ['listening', 'multiple-choice'], skill: 'listening' },
  { minUnit: 7, maxUnit: 10, preferredTypes: ['dialogue-choice', 'multiple-choice'], skill: 'reading' },
  { minUnit: 11, maxUnit: 14, preferredTypes: ['fill-blank', 'multiple-choice'], skill: 'grammar' },
  { minUnit: 13, maxUnit: 18, preferredTypes: ['dialogue-choice', 'multiple-choice'], skill: 'reading' },
];

/**
 * Deterministically builds an 8-question optional placement check from existing curriculum exercises
 * covering vocabulary, grammar, reading, and listening across Units 1–18.
 */
export function buildPlacementQuestions(courseId: CourseDirection): PlacementQuestion[] {
  const course = getCourse(courseId);
  const usedExerciseIds = new Set<string>();
  const questions: PlacementQuestion[] = [];

  for (const slot of PLACEMENT_SLOTS) {
    const candidateUnits = course.units.filter(
      (u) => u.order >= slot.minUnit && u.order <= slot.maxUnit,
    );
    let picked: PlacementQuestion | null = null;

    for (const preferredType of slot.preferredTypes) {
      if (picked) break;
      for (const unit of candidateUnits) {
        if (picked) break;
        for (const lesson of unit.lessons) {
          if (picked) break;
          for (const ex of lesson.exercises) {
            if (ex.type !== preferredType || usedExerciseIds.has(ex.id)) continue;
            const candidate = toPlacementQuestion(
              ex,
              slot.skill,
              unit.order,
              unit.title,
              lesson.id,
              courseId,
            );
            if (candidate) {
              usedExerciseIds.add(ex.id);
              picked = candidate;
              break;
            }
          }
        }
      }
    }

    if (picked) {
      questions.push(picked);
    }
  }

  return questions;
}

/**
 * Scores completed placement responses and recommends a starting unit.
 * Strictly read-only recommendation logic — never grants XP, lessons, stamps, or seals.
 */
export function evaluatePlacementAssessment(
  courseId: CourseDirection,
  questions: PlacementQuestion[],
  answersByQuestionId: Record<string, string>,
): PlacementAssessmentResult {
  const course = getCourse(courseId);
  const skillBreakdown: Record<PlacementSkill, { correct: number; total: number }> = {
    vocabulary: { correct: 0, total: 0 },
    grammar: { correct: 0, total: 0 },
    reading: { correct: 0, total: 0 },
    listening: { correct: 0, total: 0 },
  };

  let correctAnswers = 0;
  for (const q of questions) {
    skillBreakdown[q.skill].total += 1;
    if (answersByQuestionId[q.id] === q.correctOptionId) {
      correctAnswers += 1;
      skillBreakdown[q.skill].correct += 1;
    }
  }

  const totalQuestions = Math.max(1, questions.length);
  const scorePercent = Math.round((correctAnswers / totalQuestions) * 100);

  let recommendedUnitOrder = 1;
  let summaryTitleEn = 'Start fresh at Unit 1';
  let summaryTitleMs = 'Mula dari asas di Unit 1';
  let summaryBodyEn =
    'Beginning at Unit 1 builds essential greetings, pronunciation, and core Malaysian Malay patterns step by step.';
  let summaryBodyMs =
    'Bermula di Unit 1 membantu anda membina ucapan asas, sebutan, dan pola ayat harian secara teratur.';

  if (scorePercent >= 88) {
    recommendedUnitOrder = 11;
    summaryTitleEn = 'Ready for Chapter 2 (Unit 11)';
    summaryTitleMs = 'Sedia untuk Bab 2 (Unit 11)';
    summaryBodyEn =
      'You handled everyday vocabulary, grammar, reading, and listening comfortably. Chapter 2 is a great place to continue building fluency.';
    summaryBodyMs =
      'Anda menguasai kosa kata, tatabahasa, bacaan, dan pendengaran asas dengan baik. Bab 2 ialah tempat permulaan yang sesuai.';
  } else if (scorePercent >= 68) {
    recommendedUnitOrder = 6;
    summaryTitleEn = 'Recommended start: Unit 6';
    summaryTitleMs = 'Cadangan permulaan: Unit 6';
    summaryBodyEn =
      'You already know core beginner phrases. Starting around Unit 6 lets you practise everyday conversations without repeating the very basics.';
    summaryBodyMs =
      'Anda sudah biasa dengan ungkapan asas. Bermula sekitar Unit 6 membolehkan anda terus berlatih perbualan harian.';
  } else if (scorePercent >= 45) {
    recommendedUnitOrder = 3;
    summaryTitleEn = 'Recommended start: Unit 3';
    summaryTitleMs = 'Cadangan permulaan: Unit 3';
    summaryBodyEn =
      'You recognized several foundational phrases. Unit 3 helps bridge beginner greetings into practical daily sentences.';
    summaryBodyMs =
      'Anda mengenali beberapa ungkapan asas. Unit 3 membantu menyambung ucapan asas kepada ayat harian praktikal.';
  }

  const matchedUnit =
    course.units.find((u) => u.order === recommendedUnitOrder) ?? course.units[0];

  return {
    courseId,
    totalQuestions: questions.length,
    correctAnswers,
    scorePercent,
    recommendedUnitOrder: matchedUnit?.order ?? 1,
    recommendedUnitTitle: matchedUnit?.title ?? 'Unit 1',
    skillBreakdown,
    summaryTitleEn,
    summaryTitleMs,
    summaryBodyEn,
    summaryBodyMs,
  };
}
