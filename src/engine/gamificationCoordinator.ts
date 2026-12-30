/**
 * Centralized Gamification Event & Reward Deduplication Coordinator.
 *
 * Pure, testable state logic ensuring:
 *  - Every reward or celebration event triggers AT MOST ONCE per eventId/transactionId.
 *  - Daily streak celebrations trigger once per genuine daily streak increase/milestone
 *    (persisted by local YYYY-MM-DD date key) and NEVER on app reopen or page refresh.
 *  - Heart recovery animations ONLY fire when confirmed `heartsAdded > 0` (except Lab previews).
 *  - Milestone streaks (3, 7, 14, 30, 50, 100, 365 days) receive special milestone tiering.
 */

import type { GamificationAudioId } from './gamificationAudio';
import { GAMIFICATION_AUDIO_CATALOG } from './gamificationAudio';
import { getLocalDateKey } from './srs';

export const STREAK_MILESTONE_DAYS = [3, 7, 14, 30, 50, 100, 365] as const;
export type StreakMilestoneDay = (typeof STREAK_MILESTONE_DAYS)[number];

export const LAST_STREAK_CELEBRATION_STORAGE_KEY = 'lml_last_streak_celebration_date_v1';

export function isStreakMilestone(days: number): boolean {
  return (STREAK_MILESTONE_DAYS as readonly number[]).includes(days);
}

export function pickStreakAudioId(days: number): GamificationAudioId {
  if (isStreakMilestone(days)) return 'streak-milestone';
  return days % 2 === 0 ? 'streak-syabas' : 'streak-hebat';
}

export function pickComboHeartAudioId(comboCount: number): GamificationAudioId {
  const idx = Math.floor(Math.max(1, comboCount) / 3) % 3;
  if (idx === 1) return 'heart-combo-bagus';
  if (idx === 2) return 'heart-combo-hebat';
  return 'heart-combo-great';
}

export type GamificationEvent =
  | {
      eventId: string;
      type: 'daily-streak';
      previousStreak: number;
      newStreak: number;
      isMilestone: boolean;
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
      audioId: 'unit-complete';
      caption: string;
      previewMode?: boolean;
    }
  | {
      eventId: string;
      type: 'chapter-complete';
      chapterOrder: number;
      chapterTitle: string;
      audioId: 'chapter-complete';
      caption: string;
      previewMode?: boolean;
    };

export interface GamificationDeduper {
  canTrigger: (event: GamificationEvent) => boolean;
  markTriggered: (event: GamificationEvent) => void;
  resetForTests: () => void;
}

export function createGamificationDeduper(storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null): GamificationDeduper {
  const seenEventIds = new Set<string>();
  const seenTransactions = new Set<string>();
  let lastStreakDateKey: string | null = null;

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

  const canTrigger = (event: GamificationEvent): boolean => {
    if (event.previewMode) return true;

    if (!event.eventId || seenEventIds.has(event.eventId)) {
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
    try {
      getStore()?.removeItem(LAST_STREAK_CELEBRATION_STORAGE_KEY);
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
    dateKey,
    audioId,
    caption: params.isMsUi ? meta.captionMs : meta.captionEn,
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
