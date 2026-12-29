import { getUnlockedVocabularyCollection } from '../engine/vocabulary';
import { validateGuestState } from './db';
import type { GuestAppState, LessonProgressRecord, PassportStampRecord, ReviewItemRecord } from './types';

export const PROGRESS_BACKUP_FORMAT = 'learnmalaylah-progress-backup';
export const PROGRESS_BACKUP_VERSION = 1;
const MAX_BACKUP_BYTES = 512_000;

export interface ProgressBackupSummary {
  activeCourse: GuestAppState['profile']['activeCourse'];
  xp: number;
  currentStreak: number;
  completedLessonsEnMs: number;
  completedLessonsMsEn: number;
  unlockedWordsEnMs: number;
  unlockedWordsMsEn: number;
  passportStampsCount: number;
  achievementsCount: number;
}

export interface VersionedProgressBackup {
  backupFormat: typeof PROGRESS_BACKUP_FORMAT;
  backupVersion: typeof PROGRESS_BACKUP_VERSION;
  exportedAt: string;
  appSchemaVersion: 2 | 3;
  summary: ProgressBackupSummary;
  data: GuestAppState;
}

export interface ParsedBackupResult {
  ok: true;
  state: GuestAppState;
  summary: ProgressBackupSummary;
  exportedAt: string | null;
}

export interface ParsedBackupError {
  ok: false;
  error: string;
}

export function summarizeGuestState(state: GuestAppState): ProgressBackupSummary {
  const lessons = Object.values(state.progress.lessons);
  const completedLessonsEnMs = lessons.filter(
    (l) => l.courseId === 'en-to-ms' && (l.status === 'completed' || l.status === 'mastered'),
  ).length;
  const completedLessonsMsEn = lessons.filter(
    (l) => l.courseId === 'ms-to-en' && (l.status === 'completed' || l.status === 'mastered'),
  ).length;

  const enMsVocab = getUnlockedVocabularyCollection('en-to-ms', state.progress.lessons);
  const msEnVocab = getUnlockedVocabularyCollection('ms-to-en', state.progress.lessons);

  return {
    activeCourse: state.profile.activeCourse,
    xp: state.progress.xp,
    currentStreak: state.progress.streak.current,
    completedLessonsEnMs,
    completedLessonsMsEn,
    unlockedWordsEnMs: enMsVocab.unlockedCount,
    unlockedWordsMsEn: msEnVocab.unlockedCount,
    passportStampsCount: Object.keys(state.progress.passportStamps ?? {}).length,
    achievementsCount: state.progress.achievements.length,
  };
}

/**
 * Creates a clean, versioned, secret-free JSON progress backup.
 */
export function createVersionedBackupJson(state: GuestAppState): string {
  const validated = validateGuestState(state) ?? state;
  const envelope: VersionedProgressBackup = {
    backupFormat: PROGRESS_BACKUP_FORMAT,
    backupVersion: PROGRESS_BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    appSchemaVersion: 3,
    summary: summarizeGuestState(validated),
    data: validated,
  };
  return JSON.stringify(envelope, null, 2);
}

/**
 * Validates an uploaded JSON backup file. Accepts both the new VersionedProgressBackup
 * envelope and legacy raw GuestAppState (schemaVersion 1 or 2) backups.
 */
export function inspectImportedBackupJson(rawJson: string): ParsedBackupResult | ParsedBackupError {
  if (typeof rawJson !== 'string' || rawJson.trim().length === 0) {
    return { ok: false, error: 'The selected file is empty.' };
  }
  if (rawJson.length > MAX_BACKUP_BYTES) {
    return { ok: false, error: 'Backup file is too large (maximum 512 KB).' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'File is not valid JSON.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Backup file structure is invalid.' };
  }

  const record = parsed as Record<string, unknown>;
  let candidateState: unknown = parsed;
  let exportedAt: string | null = null;

  if (record.backupFormat !== undefined) {
    if (record.backupFormat !== PROGRESS_BACKUP_FORMAT) {
      return { ok: false, error: 'This file is not a LearnMalayLah progress backup.' };
    }
    if (record.backupVersion !== PROGRESS_BACKUP_VERSION) {
      return {
        ok: false,
        error: `Unsupported backup version (${String(record.backupVersion)}).`,
      };
    }
    candidateState = record.data;
    exportedAt = typeof record.exportedAt === 'string' ? record.exportedAt : null;
  }

  const validated = validateGuestState(candidateState);
  if (!validated) {
    return {
      ok: false,
      error: 'Backup contents are incompatible or corrupted. No existing progress was changed.',
    };
  }

  return {
    ok: true,
    state: validated,
    summary: summarizeGuestState(validated),
    exportedAt,
  };
}

function mergeLessonRecord(
  a: LessonProgressRecord | undefined,
  b: LessonProgressRecord | undefined,
): LessonProgressRecord {
  if (!a) return b!;
  if (!b) return a;
  const rank = { not_started: 0, in_progress: 1, completed: 2, mastered: 3 } as const;
  const bestStatus = rank[a.status] >= rank[b.status] ? a.status : b.status;
  return {
    lessonId: a.lessonId,
    courseId: a.courseId,
    status: bestStatus,
    bestScore: Math.max(a.bestScore, b.bestScore),
    lastScore: (b.completedAt ?? 0) >= (a.completedAt ?? 0) ? b.lastScore : a.lastScore,
    attempts: Math.max(a.attempts, b.attempts),
    completedAt:
      a.completedAt && b.completedAt
        ? Math.min(a.completedAt, b.completedAt)
        : (a.completedAt ?? b.completedAt),
    masteredAt:
      a.masteredAt && b.masteredAt
        ? Math.min(a.masteredAt, b.masteredAt)
        : (a.masteredAt ?? b.masteredAt),
  };
}

function mergeReviewItem(
  a: ReviewItemRecord | undefined,
  b: ReviewItemRecord | undefined,
): ReviewItemRecord {
  if (!a) return b!;
  if (!b) return a;
  return (b.lastReviewedAt ?? 0) > (a.lastReviewedAt ?? 0) ? b : a;
}

/**
 * Duplicate-proof merge of two GuestAppStates:
 * - Combines completed lessons from both devices without double-awarding XP or passport stamps.
 * - Preserves highest mastery scores, union of passport stamps & achievements, and latest SRS review states.
 */
export function mergeGuestStates(current: GuestAppState, incoming: GuestAppState): GuestAppState {
  const mergedLessons: Record<string, LessonProgressRecord> = {};
  const allLessonIds = new Set([
    ...Object.keys(current.progress.lessons),
    ...Object.keys(incoming.progress.lessons),
  ]);
  for (const id of allLessonIds) {
    mergedLessons[id] = mergeLessonRecord(current.progress.lessons[id], incoming.progress.lessons[id]);
  }

  const mergedReviewItems: Record<string, ReviewItemRecord> = {};
  const allReviewIds = new Set([
    ...Object.keys(current.progress.reviewItems),
    ...Object.keys(incoming.progress.reviewItems),
  ]);
  for (const id of allReviewIds) {
    mergedReviewItems[id] = mergeReviewItem(
      current.progress.reviewItems[id],
      incoming.progress.reviewItems[id],
    );
  }

  const mergedStamps: Record<string, PassportStampRecord> = {
    ...(incoming.progress.passportStamps ?? {}),
    ...(current.progress.passportStamps ?? {}),
  };

  const mergedCompletedUnits = Array.from(
    new Set([
      ...(current.progress.completedUnits ?? []),
      ...(incoming.progress.completedUnits ?? []),
      ...Object.keys(mergedStamps),
    ]),
  );

  const mergedDailyMinutes: Record<string, number> = { ...current.progress.dailyMinutes };
  for (const [dateKey, mins] of Object.entries(incoming.progress.dailyMinutes)) {
    mergedDailyMinutes[dateKey] = Math.max(mergedDailyMinutes[dateKey] ?? 0, mins);
  }

  const latestActiveDate = [current.progress.streak.lastActiveDate, incoming.progress.streak.lastActiveDate]
    .filter((d): d is string => Boolean(d))
    .sort()
    .pop() ?? null;

  const mergedPenaltyIds = Array.from(
    new Set([
      ...(current.progress.hearts?.processedPenaltyIds ?? []),
      ...(incoming.progress.hearts?.processedPenaltyIds ?? []),
    ]),
  ).slice(-100);
  const mergedRewardIds = Array.from(
    new Set([
      ...(current.progress.hearts?.processedRewardIds ?? []),
      ...(incoming.progress.hearts?.processedRewardIds ?? []),
    ]),
  ).slice(-100);
  const currentHearts = current.progress.hearts;
  const incomingHearts = incoming.progress.hearts;
  const mergedHearts = {
    ...currentHearts,
    current: Math.min(
      Math.max(currentHearts.max, incomingHearts.max),
      Math.max(currentHearts.current, incomingHearts.current),
    ),
    max: Math.max(currentHearts.max, incomingHearts.max),
    lastRefillAt: Math.max(currentHearts.lastRefillAt, incomingHearts.lastRefillAt),
    lastObservedClockMs: Math.max(
      currentHearts.lastObservedClockMs,
      incomingHearts.lastObservedClockMs,
    ),
    processedPenaltyIds: mergedPenaltyIds,
    processedRewardIds: mergedRewardIds,
    adClaimsToday:
      currentHearts.adClaimsDateKey && currentHearts.adClaimsDateKey === incomingHearts.adClaimsDateKey
        ? Math.max(currentHearts.adClaimsToday, incomingHearts.adClaimsToday)
        : currentHearts.adClaimsToday,
  };

  const mergedSyncQueueMap = new Map<string, GuestAppState['progress']['syncQueue'][number]>();
  for (const ev of [...(incoming.progress.syncQueue ?? []), ...(current.progress.syncQueue ?? [])]) {
    const existing = mergedSyncQueueMap.get(ev.eventId);
    if (!existing || (ev.syncedAt && !existing.syncedAt)) {
      mergedSyncQueueMap.set(ev.eventId, ev);
    }
  }

  const merged: GuestAppState = {
    schemaVersion: 3,
    updatedAt: Date.now(),
    profile: {
      ...current.profile,
      onboardingCompleted: true,
    },
    progress: {
      // Never double-add XP from overlapping progress; retain the higher authoritative XP total
      xp: Math.max(current.progress.xp, incoming.progress.xp),
      weeklyXp:
        current.progress.weeklyXpWeekKey &&
        current.progress.weeklyXpWeekKey === incoming.progress.weeklyXpWeekKey
          ? Math.max(current.progress.weeklyXp ?? 0, incoming.progress.weeklyXp ?? 0)
          : (current.progress.weeklyXp ?? incoming.progress.weeklyXp ?? 0),
      weeklyXpWeekKey: current.progress.weeklyXpWeekKey ?? incoming.progress.weeklyXpWeekKey,
      streak: {
        current: Math.max(current.progress.streak.current, incoming.progress.streak.current),
        longest: Math.max(current.progress.streak.longest, incoming.progress.streak.longest),
        lastActiveDate: latestActiveDate,
      },
      dailyMinutes: mergedDailyMinutes,
      lessons: mergedLessons,
      reviewItems: mergedReviewItems,
      achievements: Array.from(
        new Set([...current.progress.achievements, ...incoming.progress.achievements]),
      ),
      totalReviewsCompleted: Math.max(
        current.progress.totalReviewsCompleted,
        incoming.progress.totalReviewsCompleted,
      ),
      bestAnswerCombo: Math.max(
        current.progress.bestAnswerCombo,
        incoming.progress.bestAnswerCombo,
      ),
      completedUnits: mergedCompletedUnits,
      passportStamps: mergedStamps,
      hearts: mergedHearts,
      entitlements:
        current.progress.entitlements.tier === 'premium'
          ? current.progress.entitlements
          : incoming.progress.entitlements,
      syncQueue: Array.from(mergedSyncQueueMap.values()).slice(-250),
      appliedEventIds: Array.from(
        new Set([
          ...(current.progress.appliedEventIds ?? []),
          ...(incoming.progress.appliedEventIds ?? []),
        ]),
      ).slice(-200),
      recentMistakeVocabIds: Array.from(
        new Set([
          ...(current.progress.recentMistakeVocabIds ?? []),
          ...(incoming.progress.recentMistakeVocabIds ?? []),
        ]),
      ).slice(-60),
      unlockedOverrides: {
        'en-to-ms': Array.from(new Set([
          ...(incoming.progress.unlockedOverrides?.['en-to-ms'] ?? []),
          ...(current.progress.unlockedOverrides?.['en-to-ms'] ?? []),
        ])),
        'ms-to-en': Array.from(new Set([
          ...(incoming.progress.unlockedOverrides?.['ms-to-en'] ?? []),
          ...(current.progress.unlockedOverrides?.['ms-to-en'] ?? []),
        ])),
      },
      lastStudiedUnitByCourse: {
        ...(incoming.progress.lastStudiedUnitByCourse ?? {}),
        ...(current.progress.lastStudiedUnitByCourse ?? {}),
      },
    },
  };

  return validateGuestState(merged) ?? merged;
}
