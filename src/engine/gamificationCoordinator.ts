/**
 * Centralized Gamification Event & Reward Deduplication Coordinator (Celebration Experience V3).
 *
 * Pure, testable state logic ensuring:
 *  - Every reward or celebration event triggers AT MOST ONCE per eventId/transactionId.
 *  - Daily streak celebrations trigger once per genuine daily streak increase/milestone
 *    (persisted by local YYYY-MM-DD date key + celebrated milestone set) and NEVER on
 *    app reopen or page refresh.
 *  - Heart recovery animations ONLY fire when confirmed `heartsAdded > 0` (except Lab previews).
 *  - Milestone streaks (3, 7, 14, 30, 50, 100, 365 days) receive distinct visual & audio tiers.
 *  - Unit & Chapter celebrations dynamically pull actual Malaysian destination worlds,
 *    Travel Passport stamps, and CHAPTER_DEFINITIONS (supporting Chapters 1–5 automatically).
 *  - Multiple simultaneous achievements are ordered into a coherent, non-overlapping sequence.
 */

import {
  CEFR_HONEST_DISCLAIMER_EN,
  CEFR_HONEST_DISCLAIMER_MS,
  CHAPTER_DEFINITIONS,
} from '../curriculum/chapters';
import type { CourseDirection } from '../curriculum/types';
import { ACHIEVEMENTS } from './achievements';
import type { GamificationAudioId } from './gamificationAudio';
import { GAMIFICATION_AUDIO_CATALOG } from './gamificationAudio';
import {
  getLocalizedWorldCopy,
  getRoadmapWorldForUnit,
  type PassportStampDefinition,
  type RoadmapSceneId,
} from './roadmapWorlds';
import { getLocalDateKey } from './srs';

export const STREAK_MILESTONE_DAYS = [3, 7, 14, 30, 50, 100, 365] as const;
export type StreakMilestoneDay = (typeof STREAK_MILESTONE_DAYS)[number];

export type StreakMilestoneTier =
  | 'welcome'
  | 'daily'
  | 'spark-3'
  | 'flame-7'
  | 'fortnight-14'
  | 'champion-30'
  | 'legend-50'
  | 'century-100'
  | 'year-365';

export type AchievementCelebrationCategory =
  | 'first-lesson'
  | 'first-speaking'
  | 'first-perfect'
  | 'xp-milestone'
  | 'combo-milestone'
  | 'passport-collection'
  | 'vocab-mastery';

export const XP_MILESTONE_THRESHOLDS = [100, 250, 500, 1000, 2500, 5000] as const;
export const PASSPORT_COLLECTION_MILESTONES = [3, 5, 10, 20] as const;

export const LAST_STREAK_CELEBRATION_STORAGE_KEY = 'lml_last_streak_celebration_date_v1';
export const CELEBRATED_MILESTONES_STORAGE_KEY = 'lml_celebrated_milestones_v1';

export function isStreakMilestone(days: number): boolean {
  return (STREAK_MILESTONE_DAYS as readonly number[]).includes(days);
}

export function getStreakMilestoneTier(days: number): StreakMilestoneTier {
  switch (days) {
    case 1:
      return 'welcome';
    case 3:
      return 'spark-3';
    case 7:
      return 'flame-7';
    case 14:
      return 'fortnight-14';
    case 30:
      return 'champion-30';
    case 50:
      return 'legend-50';
    case 100:
      return 'century-100';
    case 365:
      return 'year-365';
    default:
      return 'daily';
  }
}

export function pickStreakAudioId(days: number): GamificationAudioId {
  if (days >= 30 && isStreakMilestone(days)) return 'streak-legend';
  if (isStreakMilestone(days)) return 'streak-milestone';
  return days % 2 === 0 ? 'streak-syabas' : 'streak-hebat';
}

export function pickComboHeartAudioId(comboCount: number): GamificationAudioId {
  const idx = Math.floor(Math.max(1, comboCount) / 3) % 3;
  if (idx === 1) return 'heart-combo-bagus';
  if (idx === 2) return 'heart-combo-hebat';
  return 'heart-combo-great';
}

export function getCrossedXpMilestone(previousXp: number, newXp: number): number | null {
  for (let i = XP_MILESTONE_THRESHOLDS.length - 1; i >= 0; i -= 1) {
    const threshold = XP_MILESTONE_THRESHOLDS[i];
    if (previousXp < threshold && newXp >= threshold) {
      return threshold;
    }
  }
  return null;
}

export function getCrossedPassportMilestone(previousCount: number, newCount: number): number | null {
  for (let i = PASSPORT_COLLECTION_MILESTONES.length - 1; i >= 0; i -= 1) {
    const threshold = PASSPORT_COLLECTION_MILESTONES[i];
    if (previousCount < threshold && newCount >= threshold) {
      return threshold;
    }
  }
  return null;
}

export type GamificationEvent =
  | {
      eventId: string;
      type: 'daily-streak';
      previousStreak: number;
      newStreak: number;
      isMilestone: boolean;
      milestoneTier?: StreakMilestoneTier;
      dateKey: string;
      audioId: GamificationAudioId;
      caption: string;
      previewMode?: boolean;
    }
  | {
      eventId: string;
      type: 'heart-ad-reward';
      transactionId: string;
      heartsAdded: number;
      newBalance: number;
      maxHearts: number;
      audioId: 'heart-ad-reward';
      caption: string;
      previewMode?: boolean;
    }
  | {
      eventId: string;
      type: 'heart-free-gift';
      transactionId: string;
      heartsAdded: number;
      newBalance: number;
      maxHearts: number;
      audioId: 'heart-free-gift';
      caption: string;
      previewMode?: boolean;
    }
  | {
      eventId: string;
      type: 'heart-combo-recovery';
      transactionId: string;
      heartsAdded: number;
      comboCount: number;
      newBalance: number;
      maxHearts: number;
      audioId: GamificationAudioId;
      caption: string;
      previewMode?: boolean;
    }
  | {
      eventId: string;
      type: 'unit-complete';
      unitOrder: number;
      unitTitle: string;
      bonusXp: number;
      courseId?: CourseDirection;
      destinationName?: string;
      destinationSubtitle?: string;
      sceneId?: RoadmapSceneId;
      passportStamp?: PassportStampDefinition;
      lessonsCompleted?: number;
      totalLessons?: number;
      nextDestinationName?: string;
      audioId: GamificationAudioId;
      caption: string;
      previewMode?: boolean;
    }
  | {
      eventId: string;
      type: 'chapter-complete';
      chapterOrder: number;
      chapterTitle: string;
      courseId?: CourseDirection;
      cefrTarget?: string;
      sealCode?: string;
      sealTitle?: string;
      sealMotto?: string;
      accentColor?: string;
      unitsCompleted?: number;
      lessonsCompleted?: number;
      totalXp?: number;
      honestCefrNote?: string;
      audioId: 'chapter-complete';
      caption: string;
      previewMode?: boolean;
    }
  | {
      eventId: string;
      type: 'achievement-unlock';
      achievementId: string;
      category: AchievementCelebrationCategory;
      title: string;
      malaySubtitle: string;
      description: string;
      badgeLabel: string;
      metricValue?: string;
      audioId: GamificationAudioId;
      caption: string;
      previewMode?: boolean;
    };

export function getCelebrationPriority(type: GamificationEvent['type']): number {
  switch (type) {
    case 'chapter-complete':
      return 1;
    case 'unit-complete':
      return 2;
    case 'daily-streak':
      return 3;
    case 'achievement-unlock':
      return 4;
    case 'heart-ad-reward':
    case 'heart-free-gift':
      return 5;
    case 'heart-combo-recovery':
      return 6;
    default:
      return 10;
  }
}

/**
 * Inserts a new event into the queue while preserving the currently active item at index 0
 * and sorting pending items (index 1+) into a coherent priority sequence.
 */
export function enqueueCelebrationOrdered(
  queue: GamificationEvent[],
  event: GamificationEvent,
): GamificationEvent[] {
  if (queue.some((e) => e.eventId === event.eventId)) return queue;
  // Non-blocking combo heart toast can replace another queued combo toast without stacking
  if (event.type === 'heart-combo-recovery') {
    if (queue.length === 0) return [event];
    const [active, ...rest] = queue;
    if (active.type === 'heart-combo-recovery') {
      return [event, ...rest.filter((e) => e.type !== 'heart-combo-recovery')];
    }
    const nextPending = [...rest.filter((e) => e.type !== 'heart-combo-recovery'), event];
    nextPending.sort((a, b) => getCelebrationPriority(a.type) - getCelebrationPriority(b.type));
    return [active, ...nextPending];
  }

  if (queue.length === 0) return [event];
  const [active, ...rest] = queue;
  const nextPending = [...rest, event];
  nextPending.sort((a, b) => getCelebrationPriority(a.type) - getCelebrationPriority(b.type));
  return [active, ...nextPending];
}

export interface GamificationDeduper {
  canTrigger: (event: GamificationEvent) => boolean;
  markTriggered: (event: GamificationEvent) => void;
  resetForTests: () => void;
}

export function createGamificationDeduper(
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null,
): GamificationDeduper {
  const seenEventIds = new Set<string>();
  const seenTransactions = new Set<string>();
  let lastStreakDateKey: string | null = null;
  let persistedMilestones: Set<string> | null = null;

  const getStore = () => {
    if (storage !== undefined) return storage;
    if (typeof window !== 'undefined') {
      try {
        return window.localStorage;
      } catch {
        return null;
      }
    }
    return null;
  };

  const readLastStreakDate = (): string | null => {
    if (lastStreakDateKey) return lastStreakDateKey;
    try {
      const val = getStore()?.getItem(LAST_STREAK_CELEBRATION_STORAGE_KEY) ?? null;
      lastStreakDateKey = val;
      return val;
    } catch {
      return lastStreakDateKey;
    }
  };

  const writeLastStreakDate = (dateKey: string) => {
    lastStreakDateKey = dateKey;
    try {
      getStore()?.setItem(LAST_STREAK_CELEBRATION_STORAGE_KEY, dateKey);
    } catch {
      // ignore storage quota restrictions
    }
  };

  const readPersistedMilestones = (): Set<string> => {
    if (persistedMilestones) return persistedMilestones;
    const set = new Set<string>();
    try {
      const raw = getStore()?.getItem(CELEBRATED_MILESTONES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          for (const item of parsed) {
            if (typeof item === 'string') set.add(item);
          }
        }
      }
    } catch {
      // ignore malformed storage
    }
    persistedMilestones = set;
    return set;
  };

  const persistMilestoneKey = (key: string) => {
    const set = readPersistedMilestones();
    if (set.has(key)) return;
    set.add(key);
    try {
      // Keep bounded to last 150 milestone keys
      const list = Array.from(set).slice(-150);
      getStore()?.setItem(CELEBRATED_MILESTONES_STORAGE_KEY, JSON.stringify(list));
    } catch {
      // ignore storage quota restrictions
    }
  };

  const getPersistentMilestoneKey = (event: GamificationEvent): string | null => {
    if (event.type === 'daily-streak' && event.isMilestone) {
      return `streak-milestone-${event.newStreak}`;
    }
    if (event.type === 'unit-complete') {
      return event.eventId;
    }
    if (event.type === 'chapter-complete') {
      return event.eventId;
    }
    if (event.type === 'achievement-unlock') {
      return `achievement-${event.achievementId}`;
    }
    return null;
  };

  const canTrigger = (event: GamificationEvent): boolean => {
    if (event.previewMode) return true;

    if (!event.eventId || seenEventIds.has(event.eventId)) {
      return false;
    }

    const persistentKey = getPersistentMilestoneKey(event);
    if (persistentKey && readPersistedMilestones().has(persistentKey)) {
      return false;
    }

    if (
      event.type === 'heart-ad-reward' ||
      event.type === 'heart-free-gift' ||
      event.type === 'heart-combo-recovery'
    ) {
      if (event.heartsAdded <= 0) return false;
      if (!event.transactionId || seenTransactions.has(event.transactionId)) {
        return false;
      }
    }

    if (event.type === 'daily-streak') {
      if (event.newStreak <= event.previousStreak && !event.isMilestone) {
        return false;
      }
      const prevDate = readLastStreakDate();
      if (prevDate === event.dateKey) {
        return false;
      }
    }

    return true;
  };

  const markTriggered = (event: GamificationEvent): void => {
    if (event.previewMode) return;
    seenEventIds.add(event.eventId);
    const persistentKey = getPersistentMilestoneKey(event);
    if (persistentKey) {
      persistMilestoneKey(persistentKey);
    }
    if (
      event.type === 'heart-ad-reward' ||
      event.type === 'heart-free-gift' ||
      event.type === 'heart-combo-recovery'
    ) {
      seenTransactions.add(event.transactionId);
    }
    if (event.type === 'daily-streak') {
      writeLastStreakDate(event.dateKey);
    }
  };

  const resetForTests = () => {
    seenEventIds.clear();
    seenTransactions.clear();
    lastStreakDateKey = null;
    persistedMilestones = null;
    try {
      getStore()?.removeItem(LAST_STREAK_CELEBRATION_STORAGE_KEY);
      getStore()?.removeItem(CELEBRATED_MILESTONES_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  return { canTrigger, markTriggered, resetForTests };
}

export function buildDailyStreakEvent(params: {
  previousStreak: number;
  newStreak: number;
  isMsUi?: boolean;
  dateKey?: string;
  previewMode?: boolean;
}): GamificationEvent {
  const dateKey = params.dateKey ?? getLocalDateKey();
  const isMilestone = isStreakMilestone(params.newStreak);
  const milestoneTier = getStreakMilestoneTier(params.newStreak);
  const audioId = pickStreakAudioId(params.newStreak);
  const meta = GAMIFICATION_AUDIO_CATALOG[audioId];
  return {
    eventId: params.previewMode
      ? `preview-streak-${params.newStreak}-${Date.now()}`
      : `daily-streak-${dateKey}-${params.newStreak}`,
    type: 'daily-streak',
    previousStreak: params.previousStreak,
    newStreak: params.newStreak,
    isMilestone,
    milestoneTier,
    dateKey,
    audioId,
    caption: params.isMsUi ? meta.captionMs : meta.captionEn,
    previewMode: params.previewMode,
  };
}

export function buildUnitCompleteEvent(params: {
  unitOrder: number;
  unitId?: string;
  unitTitle?: string;
  courseId?: CourseDirection;
  bonusXp: number;
  lessonsCompleted?: number;
  totalLessons?: number;
  unlockedNextUnitOrder?: number;
  previewMode?: boolean;
}): GamificationEvent {
  const courseId: CourseDirection = params.courseId ?? 'en-to-ms';
  const isMsUi = courseId === 'ms-to-en';
  const world = getRoadmapWorldForUnit(params.unitOrder);
  const worldCopy = getLocalizedWorldCopy(world, courseId);
  const nextWorld = params.unlockedNextUnitOrder
    ? getRoadmapWorldForUnit(params.unlockedNextUnitOrder)
    : null;
  const nextWorldCopy = nextWorld ? getLocalizedWorldCopy(nextWorld, courseId) : null;
  const audioId: GamificationAudioId = world.passportStamp ? 'passport-stamp' : 'unit-complete';
  const meta = GAMIFICATION_AUDIO_CATALOG[audioId];

  return {
    eventId: params.previewMode
      ? `preview-unit-${params.unitOrder}-${Date.now()}`
      : `unit-complete-${courseId}-${params.unitId ?? params.unitOrder}`,
    type: 'unit-complete',
    unitOrder: params.unitOrder,
    unitTitle: params.unitTitle ?? worldCopy.destination,
    bonusXp: params.bonusXp,
    courseId,
    destinationName: worldCopy.destination,
    destinationSubtitle: worldCopy.subtitle,
    sceneId: world.sceneId,
    passportStamp: world.passportStamp,
    lessonsCompleted: params.lessonsCompleted,
    totalLessons: params.totalLessons,
    nextDestinationName: nextWorldCopy?.destination,
    audioId,
    caption: isMsUi ? meta.captionMs : meta.captionEn,
    previewMode: params.previewMode,
  };
}

export function buildChapterCompleteEvent(params: {
  chapterOrder: number;
  chapterTitle?: string;
  courseId?: CourseDirection;
  unitsCompleted?: number;
  lessonsCompleted?: number;
  totalXp?: number;
  previewMode?: boolean;
}): GamificationEvent {
  const courseId: CourseDirection = params.courseId ?? 'en-to-ms';
  const isMsUi = courseId === 'ms-to-en';
  const chDef =
    CHAPTER_DEFINITIONS.find((c) => c.order === params.chapterOrder) ?? CHAPTER_DEFINITIONS[0];
  const meta = GAMIFICATION_AUDIO_CATALOG['chapter-complete'];

  return {
    eventId: params.previewMode
      ? `preview-chapter-${params.chapterOrder}-${Date.now()}`
      : `chapter-complete-${courseId}-${params.chapterOrder}`,
    type: 'chapter-complete',
    chapterOrder: params.chapterOrder,
    chapterTitle: params.chapterTitle ?? (isMsUi ? chDef.titleMs : chDef.titleEn),
    courseId,
    cefrTarget: chDef.cefrTarget,
    sealCode: chDef.passportAchievement.code,
    sealTitle: isMsUi ? chDef.passportAchievement.titleMs : chDef.passportAchievement.titleEn,
    sealMotto: isMsUi ? chDef.passportAchievement.mottoMs : chDef.passportAchievement.mottoEn,
    accentColor: chDef.accentColor,
    unitsCompleted: params.unitsCompleted ?? chDef.unitEnd - chDef.unitStart + 1,
    lessonsCompleted: params.lessonsCompleted,
    totalXp: params.totalXp,
    honestCefrNote: isMsUi ? CEFR_HONEST_DISCLAIMER_MS : CEFR_HONEST_DISCLAIMER_EN,
    audioId: 'chapter-complete',
    caption: isMsUi ? meta.captionMs : meta.captionEn,
    previewMode: params.previewMode,
  };
}

export function buildAchievementEvent(params: {
  achievementId: string;
  category: AchievementCelebrationCategory;
  title?: string;
  malaySubtitle?: string;
  description?: string;
  badgeLabel?: string;
  metricValue?: string;
  isMsUi?: boolean;
  previewMode?: boolean;
}): GamificationEvent {
  const def = ACHIEVEMENTS.find((a) => a.id === params.achievementId);
  const isMsUi = Boolean(params.isMsUi);

  const audioId: GamificationAudioId =
    params.category === 'first-speaking'
      ? 'speaking-milestone'
      : params.category === 'first-perfect'
        ? 'lesson-perfect'
        : params.category === 'passport-collection'
          ? 'passport-stamp'
          : 'achievement-unlock';
  const meta = GAMIFICATION_AUDIO_CATALOG[audioId];

  const defaultBadgeByCat: Record<AchievementCelebrationCategory, string> = {
    'first-lesson': isMsUi ? 'Langkah Pertama' : 'First Lesson',
    'first-speaking': isMsUi ? 'Suara Pertama' : 'Speaking Milestone',
    'first-perfect': isMsUi ? '100% Sempurna' : 'Perfect Lesson',
    'xp-milestone': isMsUi ? 'Pencapaian XP' : 'XP Milestone',
    'combo-milestone': isMsUi ? 'Rentetan Jawapan' : 'Combo Milestone',
    'passport-collection': isMsUi ? 'Koleksi Pasport' : 'Passport Collection',
    'vocab-mastery': isMsUi ? 'Penguasaan Kosa Kata' : 'Mastery Achievement',
  };

  return {
    eventId: params.previewMode
      ? `preview-achievement-${params.achievementId}-${Date.now()}`
      : `achievement-${params.achievementId}`,
    type: 'achievement-unlock',
    achievementId: params.achievementId,
    category: params.category,
    title: params.title ?? def?.title ?? 'Achievement Unlocked!',
    malaySubtitle: params.malaySubtitle ?? def?.malaySubtitle ?? 'Pencapaian Hebat',
    description:
      params.description ??
      (isMsUi ? def?.descriptionMs : def?.description) ??
      'You reached a new milestone on your Malaysian language journey!',
    badgeLabel: params.badgeLabel ?? defaultBadgeByCat[params.category],
    metricValue: params.metricValue,
    audioId,
    caption: isMsUi ? meta.captionMs : meta.captionEn,
    previewMode: params.previewMode,
  };
}

export function buildHeartRecoveryEvent(params: {
  kind: 'heart-ad-reward' | 'heart-free-gift' | 'heart-combo-recovery';
  transactionId: string;
  heartsAdded: number;
  newBalance: number;
  maxHearts: number;
  comboCount?: number;
  isMsUi?: boolean;
  previewMode?: boolean;
}): GamificationEvent {
  if (params.kind === 'heart-combo-recovery') {
    const comboCount = params.comboCount ?? 3;
    const audioId = pickComboHeartAudioId(comboCount);
    const meta = GAMIFICATION_AUDIO_CATALOG[audioId];
    return {
      eventId: params.previewMode
        ? `preview-combo-heart-${Date.now()}`
        : `heart-combo-${params.transactionId}`,
      type: 'heart-combo-recovery',
      transactionId: params.transactionId,
      heartsAdded: params.heartsAdded,
      comboCount,
      newBalance: params.newBalance,
      maxHearts: params.maxHearts,
      audioId,
      caption: params.isMsUi ? meta.captionMs : meta.captionEn,
      previewMode: params.previewMode,
    };
  }

  if (params.kind === 'heart-ad-reward') {
    const meta = GAMIFICATION_AUDIO_CATALOG['heart-ad-reward'];
    return {
      eventId: params.previewMode
        ? `preview-heart-ad-reward-${Date.now()}`
        : `heart-ad-reward-${params.transactionId}`,
      type: 'heart-ad-reward',
      transactionId: params.transactionId,
      heartsAdded: params.heartsAdded,
      newBalance: params.newBalance,
      maxHearts: params.maxHearts,
      audioId: 'heart-ad-reward',
      caption: params.isMsUi ? meta.captionMs : meta.captionEn,
      previewMode: params.previewMode,
    };
  }

  const meta = GAMIFICATION_AUDIO_CATALOG['heart-free-gift'];
  return {
    eventId: params.previewMode
      ? `preview-heart-free-gift-${Date.now()}`
      : `heart-free-gift-${params.transactionId}`,
    type: 'heart-free-gift',
    transactionId: params.transactionId,
    heartsAdded: params.heartsAdded,
    newBalance: params.newBalance,
    maxHearts: params.maxHearts,
    audioId: 'heart-free-gift',
    caption: params.isMsUi ? meta.captionMs : meta.captionEn,
    previewMode: params.previewMode,
  };
}
