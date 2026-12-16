export type ComboMilestoneTier = 'small' | 'flame' | 'gold' | 'jump' | 'tiger';

export interface ComboMilestoneConfig {
  threshold: number;
  tier: ComboMilestoneTier;
  malayTitle: string;
  englishSubtitle: string;
}

export const DEFAULT_COMBO_MILESTONES: ComboMilestoneConfig[] = [
  {
    threshold: 3,
    tier: 'small',
    malayTitle: 'Bagus! 3 berturut-turut!',
    englishSubtitle: '3 in a row — Rimau is cheering!',
  },
  {
    threshold: 5,
    tier: 'flame',
    malayTitle: 'Hebat! Kombo 5!',
    englishSubtitle: '5 in a row — you are on fire!',
  },
  {
    threshold: 10,
    tier: 'gold',
    malayTitle: 'Terbaik! Kombo 10!',
    englishSubtitle: '10 in a row — golden flow!',
  },
  {
    threshold: 15,
    tier: 'jump',
    malayTitle: 'Pandai! Kombo 15!',
    englishSubtitle: '15 in a row — Rimau jumps for joy!',
  },
  {
    threshold: 20,
    tier: 'tiger',
    malayTitle: 'Syabas! Kombo Harimau 20!',
    englishSubtitle: '20 in a row — unstoppable tiger energy!',
  },
];

export interface LessonComboState {
  current: number;
  highest: number;
  /** Unique keys for already-graded exercise attempts to prevent duplicate increments */
  gradedKeys: string[];
  lastMilestoneHit: ComboMilestoneConfig | null;
}

export function createInitialComboState(): LessonComboState {
  return {
    current: 0,
    highest: 0,
    gradedKeys: [],
    lastMilestoneHit: null,
  };
}

export interface ComboUpdateResult {
  state: LessonComboState;
  changed: boolean;
  wasDuplicate: boolean;
  milestoneHit: ComboMilestoneConfig | null;
}

/**
 * Pure, duplicate-safe in-lesson answer combo reducer.
 * Strictly separate from daily learning streaks; skipping or replaying audio never calls this.
 */
export function recordGradedAnswerCombo(
  prev: LessonComboState,
  submissionKey: string,
  isCorrect: boolean,
  milestones: ComboMilestoneConfig[] = DEFAULT_COMBO_MILESTONES,
): ComboUpdateResult {
  if (!submissionKey || prev.gradedKeys.includes(submissionKey)) {
    return {
      state: prev,
      changed: false,
      wasDuplicate: true,
      milestoneHit: null,
    };
  }

  const nextGradedKeys = [...prev.gradedKeys, submissionKey];

  if (!isCorrect) {
    return {
      state: {
        current: 0,
        highest: prev.highest,
        gradedKeys: nextGradedKeys,
        lastMilestoneHit: null,
      },
      changed: prev.current !== 0,
      wasDuplicate: false,
      milestoneHit: null,
    };
  }

  const nextCurrent = prev.current + 1;
  const nextHighest = Math.max(prev.highest, nextCurrent);
  const milestoneHit = milestones.find((m) => m.threshold === nextCurrent) ?? null;

  return {
    state: {
      current: nextCurrent,
      highest: nextHighest,
      gradedKeys: nextGradedKeys,
      lastMilestoneHit: milestoneHit,
    },
    changed: true,
    wasDuplicate: false,
    milestoneHit,
  };
}

export interface FeedbackPhrase {
  malay: string;
  english: string;
}

export const MALAYSIAN_CORRECT_PHRASES: FeedbackPhrase[] = [
  { malay: 'Bagus!', english: 'Great job!' },
  { malay: 'Hebat!', english: 'Awesome!' },
  { malay: 'Terbaik!', english: 'Top notch!' },
  { malay: 'Pandai!', english: 'Clever!' },
  { malay: 'Syabas!', english: 'Well done!' },
  { malay: 'Jom teruskan!', english: "Let's keep going!" },
];

export const MALAYSIAN_INCORRECT_PHRASES: FeedbackPhrase[] = [
  { malay: 'Tak apa! Cuba lagi.', english: 'No worries — every try builds memory.' },
  { malay: 'Sikit lagi!', english: 'Almost there — check the pattern below.' },
  { malay: 'Tak mengapa! Teruskan.', english: "It's okay — we'll revisit this gently." },
];

export function pickCorrectFeedbackPhrase(
  correctCount: number,
  isAlternateAccepted: boolean,
): FeedbackPhrase {
  if (isAlternateAccepted) {
    return { malay: 'Pandai!', english: 'Natural Malaysian answer accepted!' };
  }
  const index = Math.abs(correctCount) % MALAYSIAN_CORRECT_PHRASES.length;
  return MALAYSIAN_CORRECT_PHRASES[index];
}

export function pickIncorrectFeedbackPhrase(attemptCount: number): FeedbackPhrase {
  const index = Math.abs(attemptCount) % MALAYSIAN_INCORRECT_PHRASES.length;
  return MALAYSIAN_INCORRECT_PHRASES[index];
}
