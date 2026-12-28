import { describe, expect, it } from 'vitest';
import {
  getFeatureFlags,
  resetRuntimeFeatureFlagOverrides,
  setRuntimeFeatureFlagOverrides,
} from '../../config/featureFlags';
import { AUTO_REFILL_INTERVAL_MS, HEARTS_CONFIG } from '../../config/heartsConfig';
import { createDefaultGuestState, createDefaultHeartsState } from '../../storage/db';
import { buildHeartPracticeSession } from '../heartPractice';
import {
  applyAutoRefill,
  awardRecoveredHearts,
  deductHeartForIncorrectAnswer,
  getHeartsSnapshot,
} from '../hearts';
import { SimulatedRewardedAdProvider } from '../rewardedAds';
import { getMalaysiaWeeklyWindow } from '../weeklyWindow';

describe('Hearts engine, recovery practice, rewarded ads, and feature flags', () => {
  it('starts at 5/5 hearts and deducts 1 heart idempotently per penaltyId', () => {
    const t0 = 1_750_000_000_000;
    const initial = createDefaultHeartsState(t0);
    expect(initial.current).toBe(HEARTS_CONFIG.startingHearts);
    expect(initial.max).toBe(HEARTS_CONFIG.maxHearts);

    const firstWrong = deductHeartForIncorrectAnswer(initial, 'lesson1:ex1', { nowMs: t0 + 1000 });
    expect(firstWrong.changed).toBe(true);
    expect(firstWrong.delta).toBe(-1);
    expect(firstWrong.hearts.current).toBe(4);

    // Duplicate penalty (double-tap / retry / refresh) must NOT deduct again
    const dupWrong = deductHeartForIncorrectAnswer(firstWrong.hearts, 'lesson1:ex1', {
      nowMs: t0 + 2000,
    });
    expect(dupWrong.changed).toBe(false);
    expect(dupWrong.delta).toBe(0);
    expect(dupWrong.hearts.current).toBe(4);
    expect(dupWrong.reason).toBe('duplicate-penalty');
  });

  it('refills +1 heart every 60 minutes up to 5 and guards against backward clock rollback', () => {
    const t0 = 1_750_000_000_000;
    const initial = createDefaultHeartsState(t0);
    let state = deductHeartForIncorrectAnswer(initial, 'p1', { nowMs: t0 }).hearts;
    state = deductHeartForIncorrectAnswer(state, 'p2', { nowMs: t0 + 1000 }).hearts;
    state = deductHeartForIncorrectAnswer(state, 'p3', { nowMs: t0 + 2000 }).hearts;
    expect(state.current).toBe(2);

    // 59 minutes later -> still 2 hearts
    const after59m = applyAutoRefill(state, t0 + AUTO_REFILL_INTERVAL_MS - 60_000);
    expect(after59m.current).toBe(2);

    // 120 minutes later -> +2 hearts -> 4 hearts
    const after120m = applyAutoRefill(state, t0 + 2 * AUTO_REFILL_INTERVAL_MS);
    expect(after120m.current).toBe(4);

    // Clock rollback backward must not grant negative or bonus hearts
    const rolledBack = applyAutoRefill(after120m, t0 - 3_600_000);
    expect(rolledBack.current).toBe(4);
  });

  it('awards +2 for Free Practice and +3 for Rewarded Ad idempotently, capped at 5', () => {
    const t0 = 1_750_000_000_000;
    let state = createDefaultHeartsState(t0);
    for (let i = 1; i <= 5; i += 1) {
      state = deductHeartForIncorrectAnswer(state, `p-${i}`, { nowMs: t0 + i * 1000 }).hearts;
    }
    expect(state.current).toBe(0);
    expect(getHeartsSnapshot(state, { nowMs: t0 + 6000 }).canStartNewLesson).toBe(false);

    // Practice restores +2
    const prac = awardRecoveredHearts(state, 'practice', 'prac-tx-1', t0 + 10_000);
    expect(prac.changed).toBe(true);
    expect(prac.delta).toBe(2);
    expect(prac.hearts.current).toBe(2);

    // Duplicate practice claim adds 0
    const dupPrac = awardRecoveredHearts(prac.hearts, 'practice', 'prac-tx-1', t0 + 11_000);
    expect(dupPrac.changed).toBe(false);
    expect(dupPrac.hearts.current).toBe(2);

    // Rewarded ad restores +3 -> capped at 5
    const ad = awardRecoveredHearts(prac.hearts, 'rewarded-ad', 'ad-tx-1', t0 + 12_000);
    expect(ad.changed).toBe(true);
    expect(ad.delta).toBe(3);
    expect(ad.hearts.current).toBe(5);
  });

  it('blocks simulated rewarded ads when offline and keeps live ads disabled in Private Beta', () => {
    const provider = new SimulatedRewardedAdProvider();
    expect(provider.checkAvailability(false).available).toBe(false);
    expect(provider.checkAvailability(true).available).toBe(true);

    resetRuntimeFeatureFlagOverrides();
    const defaults = getFeatureFlags();
    expect(defaults.liveRewardedAdsEnabled).toBe(false);
    expect(defaults.futurePremiumEntitlementsEnabled).toBe(false);

    // Runtime overrides cannot force live ads or premium UI on
    const overridden = setRuntimeFeatureFlagOverrides({
      liveRewardedAdsEnabled: true,
      futurePremiumEntitlementsEnabled: true,
      heartsEnabled: false,
    });
    expect(overridden.liveRewardedAdsEnabled).toBe(false);
    expect(overridden.futurePremiumEntitlementsEnabled).toBe(false);
    expect(overridden.heartsEnabled).toBe(false);
    resetRuntimeFeatureFlagOverrides();
  });

  it('builds a 3–5 question offline Heart Recovery Practice session even for brand-new learners', () => {
    const fresh = createDefaultGuestState();
    const enMsItems = buildHeartPracticeSession('en-to-ms', fresh.progress, 4);
    expect(enMsItems.length).toBeGreaterThanOrEqual(3);
    expect(enMsItems.length).toBeLessThanOrEqual(5);

    const msEnItems = buildHeartPracticeSession('ms-to-en', fresh.progress, 4);
    expect(msEnItems.length).toBeGreaterThanOrEqual(3);
    expect(msEnItems.length).toBeLessThanOrEqual(5);
  });

  it('computes Monday 00:00 Malaysia Time (UTC+8) weekly reset boundaries accurately', () => {
    // Sunday 2026-12-27 23:59:00 MYT === 2026-12-27T15:59:00Z
    const justBeforeReset = Date.parse('2026-12-27T15:59:00Z');
    // Monday 2026-12-28 00:01:00 MYT === 2026-12-27T16:01:00Z
    const justAfterReset = Date.parse('2026-12-27T16:01:00Z');

    const before = getMalaysiaWeeklyWindow(justBeforeReset);
    const after = getMalaysiaWeeklyWindow(justAfterReset);

    expect(before.weekKey).toBe('2026-12-21');
    expect(after.weekKey).toBe('2026-12-28');
    expect(after.previousWeekKey).toBe('2026-12-21');
  });
});
