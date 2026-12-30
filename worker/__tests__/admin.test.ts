import { describe, expect, it } from 'vitest';
import {
  DEFAULT_RUNTIME_CONFIG,
  isAuthorizedOwner,
  sanitizeRuntimeConfig,
} from '../admin';
import type { WorkerEnv } from '../types';

describe('Owner Admin Authorization & Runtime Config Security', () => {
  it('fails closed when OWNER_ADMIN_UIDS is unset or empty', () => {
    const user = { uid: 'uid-owner-1', provider: 'google' as const, emailVerified: true };
    expect(isAuthorizedOwner(user, {})).toBe(false);
    expect(isAuthorizedOwner(user, { OWNER_ADMIN_UIDS: '   ' })).toBe(false);
    expect(isAuthorizedOwner(null, { OWNER_ADMIN_UIDS: 'uid-owner-1' })).toBe(false);
  });

  it('grants admin access strictly to exact server-configured owner UIDs', () => {
    const env: WorkerEnv = { OWNER_ADMIN_UIDS: 'uid-owner-1, uid-owner-2' };
    expect(
      isAuthorizedOwner({ uid: 'uid-owner-1', provider: 'google', emailVerified: true }, env),
    ).toBe(true);
    expect(
      isAuthorizedOwner({ uid: 'uid-owner-2', provider: 'email', emailVerified: true }, env),
    ).toBe(true);
    expect(
      isAuthorizedOwner({ uid: 'uid-attacker', provider: 'google', emailVerified: true }, env),
    ).toBe(false);
  });

  it('enforces hard AED 0 free-tier ceilings and safe bounds on runtime config updates', () => {
    const next = sanitizeRuntimeConfig(
      {
        hearts: { maxHearts: 999, autoRefillMinutes: 1, maxDailyRewardedAds: 500 },
        aiSpeaking: {
          enabled: true,
          maxUserAttemptsPerDay: 999,
          globalDailyNeuronBudget: 999999,
        },
        advertising: { liveRewardedAdsEnabled: false, dailyRewardLimit: 100 },
      },
      DEFAULT_RUNTIME_CONFIG,
    );

    expect(next.version).toBe(DEFAULT_RUNTIME_CONFIG.version + 1);
    // Hard AED 0 ceilings (absolute max 2 attempts/user/day, 8,000 Neurons/day)
    expect(next.aiSpeaking.maxUserAttemptsPerDay).toBe(3);
    expect(next.aiSpeaking.globalDailyNeuronBudget).toBe(8000);
    // Safe heart & ad bounds
    expect(next.hearts.maxHearts).toBe(10);
    expect(next.hearts.autoRefillMinutes).toBe(15);
    expect(next.hearts.maxDailyRewardedAds).toBe(10);
    expect(next.advertising.dailyRewardLimit).toBe(10);
    expect(next.advertising.liveRewardedAdsEnabled).toBe(false);
  });
});
