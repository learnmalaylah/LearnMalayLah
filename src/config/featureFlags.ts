/**
 * Centralized owner-controlled feature flags for LearnMalayLah.
 *
 * All flags can be toggled via Vite environment variables (VITE_FLAG_*) at build time
 * without destructive database changes. Real rewarded ads and future premium UI remain
 * strictly disabled by default during Private Beta (AED 0 / zero billing).
 */

export interface FeatureFlags {
  /** Master toggle for optional user accounts (Google / Email + Guest mode) */
  accountsEnabled: boolean;
  /** Continue with Google authentication option */
  googleAuthEnabled: boolean;
  /** Email and password registration / login option */
  emailAuthEnabled: boolean;
  /** Cloud progress sync & guest-to-account migration */
  cloudSyncEnabled: boolean;
  /** Opt-in weekly XP leaderboard */
  publicLeaderboardEnabled: boolean;
  /** Heart / energy system (5 max, free practice + auto-refill) */
  heartsEnabled: boolean;
  /** Clearly-labeled simulated rewarded ad test flow (never loads real ad networks) */
  simulatedRewardedAdsEnabled: boolean;
  /** Production mobile-web rewarded ads (Google Ad Manager) — strictly OFF in Private Beta */
  liveRewardedAdsEnabled: boolean;
  /** Future premium entitlements UI — strictly OFF in Private Beta (schema/API ready only) */
  futurePremiumEntitlementsEnabled: boolean;
}

const RUNTIME_OVERRIDE_KEY = 'learnmalaylah_feature_flag_overrides_v1';

function parseEnvBool(raw: unknown, fallback: boolean): boolean {
  if (typeof raw !== 'string') return fallback;
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'true' || normalized === '1' || normalized === 'yes' || normalized === 'on') {
    return true;
  }
  if (normalized === 'false' || normalized === '0' || normalized === 'no' || normalized === 'off') {
    return false;
  }
  return fallback;
}

export function getDefaultFeatureFlags(): FeatureFlags {
  const env = (import.meta.env ?? {}) as Record<string, unknown>;
  return {
    accountsEnabled: parseEnvBool(env.VITE_FLAG_ACCOUNTS, true),
    googleAuthEnabled: parseEnvBool(env.VITE_FLAG_GOOGLE_AUTH, true),
    emailAuthEnabled: parseEnvBool(env.VITE_FLAG_EMAIL_AUTH, true),
    cloudSyncEnabled: parseEnvBool(env.VITE_FLAG_CLOUD_SYNC, true),
    publicLeaderboardEnabled: parseEnvBool(env.VITE_FLAG_LEADERBOARD, true),
    heartsEnabled: parseEnvBool(env.VITE_FLAG_HEARTS, true),
    simulatedRewardedAdsEnabled: parseEnvBool(env.VITE_FLAG_SIMULATED_ADS, true),
    // Strictly disabled by default during Private Beta
    liveRewardedAdsEnabled: parseEnvBool(env.VITE_FLAG_LIVE_ADS, false),
    // Strictly disabled by default during Private Beta
    futurePremiumEntitlementsEnabled: parseEnvBool(env.VITE_FLAG_PREMIUM_UI, false),
  };
}

let runtimeOverrides: Partial<FeatureFlags> | null = null;

function readStoredOverrides(): Partial<FeatureFlags> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(RUNTIME_OVERRIDE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const clean: Partial<FeatureFlags> = {};
    const keys: Array<keyof FeatureFlags> = [
      'accountsEnabled',
      'googleAuthEnabled',
      'emailAuthEnabled',
      'cloudSyncEnabled',
      'publicLeaderboardEnabled',
      'heartsEnabled',
      'simulatedRewardedAdsEnabled',
      'liveRewardedAdsEnabled',
      'futurePremiumEntitlementsEnabled',
    ];
    for (const key of keys) {
      if (typeof parsed[key] === 'boolean') {
        // Safety guard: never allow runtime localStorage override to force live ads or premium UI on
        if (key === 'liveRewardedAdsEnabled' || key === 'futurePremiumEntitlementsEnabled') {
          continue;
        }
        clean[key] = parsed[key];
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function getFeatureFlags(): FeatureFlags {
  const defaults = getDefaultFeatureFlags();
  const overrides = runtimeOverrides ?? readStoredOverrides();
  return {
    ...defaults,
    ...overrides,
  };
}

export function setRuntimeFeatureFlagOverrides(patch: Partial<FeatureFlags>): FeatureFlags {
  const next: Partial<FeatureFlags> = {
    ...(runtimeOverrides ?? readStoredOverrides()),
    ...patch,
  };
  // Enforce Private Beta safety guard
  delete next.liveRewardedAdsEnabled;
  delete next.futurePremiumEntitlementsEnabled;
  runtimeOverrides = next;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(RUNTIME_OVERRIDE_KEY, JSON.stringify(next));
    } catch {
      // ignore quota errors
    }
  }
  return getFeatureFlags();
}

export function resetRuntimeFeatureFlagOverrides(): FeatureFlags {
  runtimeOverrides = {};
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(RUNTIME_OVERRIDE_KEY);
    } catch {
      // ignore
    }
  }
  return getFeatureFlags();
}
