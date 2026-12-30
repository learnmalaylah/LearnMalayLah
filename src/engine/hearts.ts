import { AUTO_REFILL_INTERVAL_MS, HEARTS_CONFIG } from '../config/heartsConfig';
import type { EntitlementsState, HeartsState } from '../storage/types';

export interface HeartsSnapshot {
  current: number;
  max: number;
  isFull: boolean;
  isUnlimited: boolean;
  msUntilNextRefill: number | null;
  formattedCountdown: string | null;
  canStartNewLesson: boolean;
  canClaimRewardedAd: boolean;
  adCooldownSecondsRemaining: number;
  adClaimsRemainingToday: number;
}

export interface HeartMutationResult {
  hearts: HeartsState;
  changed: boolean;
  delta: number;
  reason?: string;
}

function getUtcDateKey(nowMs: number): string {
  return new Date(nowMs).toISOString().slice(0, 10);
}

/**
 * Pure deterministic auto-refill calculation with basic clock-rollback guard.
 * Refills +1 heart per 60 minutes (HEARTS_CONFIG.autoRefillMinutes) up to max.
 * Never grants free hearts if the user rolls their device clock backward.
 */
export function applyAutoRefill(
  hearts: HeartsState,
  nowMs: number = Date.now(),
): HeartsState {
  const max = Math.max(1, hearts.max || HEARTS_CONFIG.maxHearts);
  const current = Math.min(max, Math.max(0, hearts.current));
  const safeNow = Math.max(nowMs, hearts.lastObservedClockMs || 0);

  if (current >= max) {
    return {
      ...hearts,
      current: max,
      max,
      lastRefillAt: safeNow,
      lastObservedClockMs: safeNow,
    };
  }

  const elapsed = Math.max(0, safeNow - hearts.lastRefillAt);
  const gained = Math.floor(elapsed / AUTO_REFILL_INTERVAL_MS);

  if (gained <= 0) {
    return {
      ...hearts,
      current,
      max,
      lastObservedClockMs: safeNow,
    };
  }

  const nextCurrent = Math.min(max, current + gained);
  const nextAnchor =
    nextCurrent >= max
      ? safeNow
      : hearts.lastRefillAt + gained * AUTO_REFILL_INTERVAL_MS;

  return {
    ...hearts,
    current: nextCurrent,
    max,
    lastRefillAt: nextAnchor,
    lastObservedClockMs: safeNow,
  };
}

/**
 * Deducts 1 heart on a genuine first-pass incorrect graded answer.
 * Idempotent per penaltyId so double-taps, retries, or page reloads cannot deduct twice.
 */
export function deductHeartForIncorrectAnswer(
  hearts: HeartsState,
  penaltyId: string,
  options?: {
    nowMs?: number;
    entitlements?: EntitlementsState;
    heartsEnabled?: boolean;
  },
): HeartMutationResult {
  const nowMs = options?.nowMs ?? Date.now();
  const refreshed = applyAutoRefill(hearts, nowMs);

  if (options?.heartsEnabled === false || options?.entitlements?.unlimitedHearts) {
    return { hearts: refreshed, changed: false, delta: 0, reason: 'unlimited-or-disabled' };
  }

  if (!penaltyId || refreshed.processedPenaltyIds.includes(penaltyId)) {
    return { hearts: refreshed, changed: false, delta: 0, reason: 'duplicate-penalty' };
  }

  const wasFull = refreshed.current >= refreshed.max;
  const nextCurrent = Math.max(0, refreshed.current - HEARTS_CONFIG.wrongAnswerCost);
  const delta = nextCurrent - refreshed.current;

  return {
    hearts: {
      ...refreshed,
      current: nextCurrent,
      // When dropping below max from full, start the 60-minute refill timer right now
      lastRefillAt: wasFull && nextCurrent < refreshed.max ? nowMs : refreshed.lastRefillAt,
      lastObservedClockMs: Math.max(refreshed.lastObservedClockMs, nowMs),
      processedPenaltyIds: [...refreshed.processedPenaltyIds, penaltyId].slice(-100),
    },
    changed: delta !== 0,
    delta,
  };
}

export type HeartRecoverySource = 'practice' | 'rewarded-ad' | 'free-beta' | 'combo';

/**
 * Restores hearts from:
 *  - 'free-beta' (+2, unlimited during private beta, no cooldown or daily cap)
 *  - 'practice' (+2, free Heart Recovery Practice, no cooldown or daily cap)
 *  - 'rewarded-ad' (+3, daily limit + cooldown enforced)
 *  - 'combo' (+1 per 3 consecutive correct answers, no cooldown or daily cap)
 *
 * Always capped at maxHearts (5) and strictly idempotent per transactionId.
 */
export function awardRecoveredHearts(
  hearts: HeartsState,
  source: HeartRecoverySource,
  transactionId: string,
  nowMs: number = Date.now(),
): HeartMutationResult {
  const refreshed = applyAutoRefill(hearts, nowMs);

  if (!transactionId || refreshed.processedRewardIds.includes(transactionId)) {
    return { hearts: refreshed, changed: false, delta: 0, reason: 'duplicate-reward' };
  }

  const todayKey = getUtcDateKey(nowMs);
  const adClaimsToday = refreshed.adClaimsDateKey === todayKey ? refreshed.adClaimsToday : 0;

  if (source === 'rewarded-ad') {
    if (adClaimsToday >= HEARTS_CONFIG.maxRewardedAdsPerDay) {
      return { hearts: refreshed, changed: false, delta: 0, reason: 'daily-ad-limit' };
    }
    if (
      refreshed.lastAdClaimAt &&
      nowMs - refreshed.lastAdClaimAt < HEARTS_CONFIG.rewardedAdCooldownSeconds * 1000
    ) {
      return { hearts: refreshed, changed: false, delta: 0, reason: 'ad-cooldown' };
    }
  }

  const grantAmount =
    source === 'rewarded-ad'
      ? HEARTS_CONFIG.rewardedAdRecovery
      : source === 'free-beta'
        ? HEARTS_CONFIG.freeBetaRecovery
        : source === 'combo'
          ? HEARTS_CONFIG.comboHeartRecoveryAmount
          : HEARTS_CONFIG.practiceRecovery;

  const nextCurrent = Math.min(refreshed.max, refreshed.current + grantAmount);
  const delta = nextCurrent - refreshed.current;

  return {
    hearts: {
      ...refreshed,
      current: nextCurrent,
      lastRefillAt: nextCurrent >= refreshed.max ? nowMs : refreshed.lastRefillAt,
      lastObservedClockMs: Math.max(refreshed.lastObservedClockMs, nowMs),
      processedRewardIds: [...refreshed.processedRewardIds, transactionId].slice(-100),
      adClaimsToday: source === 'rewarded-ad' ? adClaimsToday + 1 : adClaimsToday,
      adClaimsDateKey: source === 'rewarded-ad' ? todayKey : refreshed.adClaimsDateKey,
      lastAdClaimAt: source === 'rewarded-ad' ? nowMs : refreshed.lastAdClaimAt,
    },
    changed: delta > 0,
    delta,
  };
}

export function formatCountdownMmSs(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getHeartsSnapshot(
  hearts: HeartsState,
  options?: {
    nowMs?: number;
    entitlements?: EntitlementsState;
    heartsEnabled?: boolean;
  },
): HeartsSnapshot {
  const nowMs = options?.nowMs ?? Date.now();
  const refreshed = applyAutoRefill(hearts, nowMs);
  const isUnlimited =
    options?.heartsEnabled === false || Boolean(options?.entitlements?.unlimitedHearts);
  const isFull = isUnlimited || refreshed.current >= refreshed.max;

  const msUntilNextRefill = isFull
    ? null
    : Math.max(0, AUTO_REFILL_INTERVAL_MS - Math.max(0, nowMs - refreshed.lastRefillAt));

  const todayKey = getUtcDateKey(nowMs);
  const claimsToday = refreshed.adClaimsDateKey === todayKey ? refreshed.adClaimsToday : 0;
  const adClaimsRemainingToday = Math.max(0, HEARTS_CONFIG.maxRewardedAdsPerDay - claimsToday);

  const adCooldownMs = refreshed.lastAdClaimAt
    ? Math.max(
        0,
        HEARTS_CONFIG.rewardedAdCooldownSeconds * 1000 - Math.max(0, nowMs - refreshed.lastAdClaimAt),
      )
    : 0;
  const adCooldownSecondsRemaining = Math.ceil(adCooldownMs / 1000);

  return {
    current: refreshed.current,
    max: refreshed.max,
    isFull,
    isUnlimited,
    msUntilNextRefill,
    formattedCountdown: msUntilNextRefill !== null ? formatCountdownMmSs(msUntilNextRefill) : null,
    canStartNewLesson:
      isUnlimited || !HEARTS_CONFIG.requireHeartToStartNewLesson || refreshed.current >= 1,
    canClaimRewardedAd:
      !isFull && adClaimsRemainingToday > 0 && adCooldownSecondsRemaining === 0,
    adCooldownSecondsRemaining,
    adClaimsRemainingToday,
  };
}
