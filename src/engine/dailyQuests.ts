/**
 * Daily Learning Goals & Achievable Daily Quests Engine (Phase 4).
 *
 * - Supports 3 clear learner goals: Casual (5m), Regular (10m), Committed (15m).
 * - Generates 3 achievable daily quests per day using existing activities.
 * - NEVER requires microphone access or viewing advertisements to finish a daily goal.
 * - Idempotent claim IDs (`quest-${dateKey}-${questId}`) prevent duplicate rewards.
 */

import type { DailyQuestProgressState, ProgressState } from '../storage/types';
import { getLocalDateKey } from './srs';

export type DailyGoalTierId = 'casual' | 'regular' | 'committed';

export interface DailyGoalTier {
  id: DailyGoalTierId;
  minutes: 5 | 10 | 15;
  labelEn: string;
  labelMs: string;
  descEn: string;
  descMs: string;
}

export const DAILY_GOAL_TIERS: DailyGoalTier[] = [
  {
    id: 'casual',
    minutes: 5,
    labelEn: 'Casual',
    labelMs: 'Santai',
    descEn: '~5 min / day',
    descMs: '~5 minit / hari',
  },
  {
    id: 'regular',
    minutes: 10,
    labelEn: 'Regular',
    labelMs: 'Tetap',
    descEn: '~10 min / day',
    descMs: '~10 minit / hari',
  },
  {
    id: 'committed',
    minutes: 15,
    labelEn: 'Committed',
    labelMs: 'Komited',
    descEn: '~15 min / day',
    descMs: '~15 minit / hari',
  },
];

export type DailyQuestId =
  | 'complete-lessons'
  | 'practise-vocab'
  | 'answer-combo'
  | 'listening-exercise'
  | 'real-life-conversation'
  | 'review-mistakes';

export interface DailyQuestItem {
  id: DailyQuestId;
  titleEn: string;
  titleMs: string;
  target: number;
  current: number;
  completed: boolean;
  claimed: boolean;
  xpReward: number;
  ctaTo: string;
  /** Strictly false — daily quests never require mic or ads */
  requiresMicrophone: false;
  requiresAds: false;
}

export function createEmptyDailyQuestState(dateKey: string = getLocalDateKey()): DailyQuestProgressState {
  return {
    dateKey,
    lessonsCompleted: 0,
    vocabPractised: 0,
    bestCombo: 0,
    listeningCompleted: 0,
    conversationsCompleted: 0,
    mistakesReviewed: 0,
    claimedQuestIds: [],
  };
}

export function getActiveDailyQuestState(
  progress: ProgressState,
  todayKey: string = getLocalDateKey(),
): DailyQuestProgressState {
  const existing = progress.dailyQuestState;
  if (existing && existing.dateKey === todayKey) {
    return existing;
  }
  return createEmptyDailyQuestState(todayKey);
}

/**
 * Builds 3 achievable daily quests tailored to the learner's goal (5/10/15m)
 * and current mistake/review state. Deterministic per local dateKey.
 */
export function buildDailyQuests(
  progress: ProgressState,
  dailyGoalMinutes: 5 | 10 | 15,
  todayKey: string = getLocalDateKey(),
): DailyQuestItem[] {
  const qState = getActiveDailyQuestState(progress, todayKey);
  const claimedSet = new Set(qState.claimedQuestIds);

  const lessonTarget = dailyGoalMinutes >= 15 ? 2 : 1;
  const vocabTarget = dailyGoalMinutes >= 15 ? 8 : 5;
  const comboTarget = dailyGoalMinutes >= 10 ? 5 : 3;

  const hasMistakes =
    (progress.mistakeHistory?.length ?? 0) > 0 || (progress.recentMistakeVocabIds?.length ?? 0) > 0;

  // Deterministic day rotation for quest #2 and #3 while keeping quest #1 core learning
  const daySeed = todayKey
    .split('-')
    .reduce((acc, part) => acc + (Number.parseInt(part, 10) || 0), 0);

  const qLessons: DailyQuestItem = {
    id: 'complete-lessons',
    titleEn: lessonTarget === 1 ? 'Complete 1 lesson' : `Complete ${lessonTarget} lessons`,
    titleMs: lessonTarget === 1 ? 'Lengkapkan 1 pelajaran' : `Lengkapkan ${lessonTarget} pelajaran`,
    target: lessonTarget,
    current: Math.min(lessonTarget, qState.lessonsCompleted),
    completed: qState.lessonsCompleted >= lessonTarget,
    claimed: claimedSet.has('complete-lessons'),
    xpReward: lessonTarget === 2 ? 25 : 15,
    ctaTo: '/learn',
    requiresMicrophone: false,
    requiresAds: false,
  };

  const qVocab: DailyQuestItem = {
    id: 'practise-vocab',
    titleEn: `Practise ${vocabTarget} vocabulary words`,
    titleMs: `Latih ${vocabTarget} perkataan kosa kata`,
    target: vocabTarget,
    current: Math.min(vocabTarget, qState.vocabPractised),
    completed: qState.vocabPractised >= vocabTarget,
    claimed: claimedSet.has('practise-vocab'),
    xpReward: 15,
    ctaTo: '/review?tab=smart',
    requiresMicrophone: false,
    requiresAds: false,
  };

  const qCombo: DailyQuestItem = {
    id: 'answer-combo',
    titleEn: `Answer ${comboTarget} questions in a row`,
    titleMs: `Jawab ${comboTarget} soalan tepat berturut-turut`,
    target: comboTarget,
    current: Math.min(comboTarget, qState.bestCombo),
    completed: qState.bestCombo >= comboTarget,
    claimed: claimedSet.has('answer-combo'),
    xpReward: 15,
    ctaTo: '/learn',
    requiresMicrophone: false,
    requiresAds: false,
  };

  const qListening: DailyQuestItem = {
    id: 'listening-exercise',
    titleEn: 'Complete a listening exercise',
    titleMs: 'Lengkapkan satu latihan pendengaran',
    target: 1,
    current: Math.min(1, qState.listeningCompleted),
    completed: qState.listeningCompleted >= 1,
    claimed: claimedSet.has('listening-exercise'),
    xpReward: 15,
    ctaTo: '/learn',
    requiresMicrophone: false,
    requiresAds: false,
  };

  const qConversation: DailyQuestItem = {
    id: 'real-life-conversation',
    titleEn: 'Finish a real-life conversation',
    titleMs: 'Tamatkan satu perbualan situasi sebenar',
    target: 1,
    current: Math.min(1, qState.conversationsCompleted),
    completed: qState.conversationsCompleted >= 1,
    claimed: claimedSet.has('real-life-conversation'),
    xpReward: 20,
    ctaTo: '/review?tab=real-life',
    requiresMicrophone: false,
    requiresAds: false,
  };

  const qMistakes: DailyQuestItem = {
    id: 'review-mistakes',
    titleEn: 'Review 3 previous mistakes',
    titleMs: 'Semak 3 kesilapan terdahulu',
    target: 3,
    current: Math.min(3, qState.mistakesReviewed),
    completed: qState.mistakesReviewed >= 3,
    claimed: claimedSet.has('review-mistakes'),
    xpReward: 20,
    ctaTo: '/review?tab=smart',
    requiresMicrophone: false,
    requiresAds: false,
  };

  const secondPool = hasMistakes ? [qMistakes, qVocab] : [qVocab, qCombo];
  const thirdPool = [qConversation, qListening, qCombo];

  const slot2 = secondPool[daySeed % secondPool.length];
  const slot3 =
    thirdPool.find((q) => q.id !== slot2.id && q.id === (daySeed % 2 === 0 ? 'real-life-conversation' : 'listening-exercise')) ??
    qConversation;

  return [qLessons, slot2, slot3];
}
