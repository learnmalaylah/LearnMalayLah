import { getFeatureFlags } from '../config/featureFlags';
import { HEARTS_CONFIG } from '../config/heartsConfig';

/**
 * Modular Rewarded Advertisement Infrastructure (Stage 8).
 *
 * - Real production rewarded ads (Google Ad Manager mobile web) remain STRICTLY DISABLED
 *   during Private Beta (liveRewardedAdsEnabled === false).
 * - In development / private beta testing, SimulatedRewardedAdProvider provides a clearly
 *   labeled test flow to verify opt-in UX, cancel handling, offline blocking, frequency caps,
 *   and idempotent +3 heart delivery without loading any third-party ad scripts.
 */

export type RewardedAdMode = 'disabled' | 'simulated' | 'google-ad-manager';

export interface RewardedAdAvailability {
  available: boolean;
  mode: RewardedAdMode;
  reason?: string;
}

export interface RewardedAdSession {
  transactionId: string;
  mode: RewardedAdMode;
  durationSeconds: number;
  rewardHearts: number;
}

export interface RewardedAdOutcome {
  status: 'completed' | 'cancelled' | 'failed' | 'offline' | 'disabled';
  transactionId: string;
  rewardHearts: number;
  message: string;
}

export interface RewardedAdProvider {
  readonly mode: RewardedAdMode;
  checkAvailability(isOnline: boolean): RewardedAdAvailability;
  createSession(): RewardedAdSession;
}

function generateTransactionId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${rand}`;
}

export class DisabledRewardedAdProvider implements RewardedAdProvider {
  readonly mode: RewardedAdMode = 'disabled';

  checkAvailability(): RewardedAdAvailability {
    return {
      available: false,
      mode: 'disabled',
      reason: 'Rewarded ads are currently disabled. Use free Heart Recovery Practice instead.',
    };
  }

  createSession(): RewardedAdSession {
    return {
      transactionId: generateTransactionId('ad-disabled'),
      mode: 'disabled',
      durationSeconds: 0,
      rewardHearts: 0,
    };
  }
}

export class SimulatedRewardedAdProvider implements RewardedAdProvider {
  readonly mode: RewardedAdMode = 'simulated';

  checkAvailability(isOnline: boolean): RewardedAdAvailability {
    if (!isOnline) {
      return {
        available: false,
        mode: 'simulated',
        reason: 'Rewarded ads require an internet connection. Free Practice works offline!',
      };
    }
    return {
      available: true,
      mode: 'simulated',
    };
  }

  createSession(): RewardedAdSession {
    return {
      transactionId: generateTransactionId('sim-ad'),
      mode: 'simulated',
      durationSeconds: 5,
      rewardHearts: HEARTS_CONFIG.rewardedAdRecovery,
    };
  }
}

/**
 * Placeholder adapter for future Google Ad Manager / GPT mobile-web rewarded slots.
 * Remains inactive unless owner explicitly enables VITE_FLAG_LIVE_ADS=true and configures
 * a verified ad unit path in production. See docs/HEARTS_AND_ADS.md for full setup steps.
 */
export class GoogleAdManagerRewardedProvider implements RewardedAdProvider {
  readonly mode: RewardedAdMode = 'google-ad-manager';

  checkAvailability(isOnline: boolean): RewardedAdAvailability {
    if (!isOnline) {
      return {
        available: false,
        mode: 'google-ad-manager',
        reason: 'Internet connection required to load a rewarded ad.',
      };
    }
    const adUnitPath = (import.meta.env?.VITE_GAM_REWARDED_AD_UNIT as string | undefined) ?? '';
    if (!adUnitPath) {
      return {
        available: false,
        mode: 'google-ad-manager',
        reason: 'Live rewarded ad unit is not configured yet.',
      };
    }
    return {
      available: true,
      mode: 'google-ad-manager',
    };
  }

  createSession(): RewardedAdSession {
    return {
      transactionId: generateTransactionId('gam-ad'),
      mode: 'google-ad-manager',
      durationSeconds: 15,
      rewardHearts: HEARTS_CONFIG.rewardedAdRecovery,
    };
  }
}

export function getActiveRewardedAdProvider(): RewardedAdProvider {
  const flags = getFeatureFlags();
  if (flags.liveRewardedAdsEnabled) {
    return new GoogleAdManagerRewardedProvider();
  }
  if (flags.simulatedRewardedAdsEnabled) {
    return new SimulatedRewardedAdProvider();
  }
  return new DisabledRewardedAdProvider();
}
