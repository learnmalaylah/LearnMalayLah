/**
 * Adaptive Free-Tier AI Speaking Quota Algorithm & Analytics Types.
 *
 * Pure, deterministic module shared across `QuotaGuardDO`, `worker/admin.ts`,
 * the Owner Admin Dashboard, and isolated Vitest suites.
 *
 * Strictly enforces AED 0 Cloudflare Workers AI free-tier guardrails:
 *  - Cloudflare Workers AI Free Allocation: 10,000 Neurons / UTC day (verified Dec 2026)
 *  - Minimum Safety Reserve: >= 20% (hard cap <= 8,000 usable Neurons / day)
 *  - Model: `@cf/openai/whisper-large-v3-turbo` (46.63 Neurons / audio minute)
 *  - Tiered server-authorized ceilings:
 *      - Public Google learners: default 3 attempts/day (clamped 0–3, adaptive 0–3)
 *      - Authorized Private-Beta testers: default 10 attempts/day (clamped 0–10)
 *      - Verified Owner: default 30 attempts/day (clamped 0–30)
 *  - Automatically scales down ALL tiers when demand threatens the 8,000-Neuron budget.
 *  - Privacy-first: aggregates only; zero recordings, zero transcripts, zero PII.
 */

export const ABSOLUTE_MAX_USER_ATTEMPTS = 3 as const;
export const DEFAULT_USER_ATTEMPTS = 3 as const;
export const DEFAULT_BETA_ATTEMPTS = 10 as const;
export const MAX_BETA_ATTEMPTS = 10 as const;
export const DEFAULT_OWNER_ATTEMPTS = 30 as const;
export const MAX_OWNER_ATTEMPTS = 30 as const;

export const CLOUDFLARE_FREE_NEURONS_PER_DAY = 10_000;
export const MIN_SAFETY_RESERVE_RATIO = 0.2;
export const MAX_USABLE_DAILY_NEURONS = 8_000;
export const MIN_USABLE_DAILY_NEURONS = 500;
export const WHISPER_TURBO_NEURONS_PER_MINUTE = 46.63;
export const MAX_RECORDING_SECONDS = 10;
export const ROLLING_WINDOW_DAYS = 7;
export const MAX_HISTORY_DAYS = 30;

export type SpeakingUserTier = "public" | "beta" | "owner";
export type DailyAllowanceLevel = 0 | 1 | 2 | 3;

export interface SpeakingRuntimeControls {
  enabled: boolean;
  adaptiveEnabled: boolean;
  /** While true, all verified Google learners automatically receive the beta allowance (default 10/day) without individual allowlisting. */
  privateBetaMode: boolean;
  /** Public Google learner ceiling per verified UID (clamped 0..3). */
  manualMaxUserAttemptsPerDay: DailyAllowanceLevel;
  /** Private-beta Google learner ceiling per verified UID (clamped 0..10). */
  betaMaxUserAttemptsPerDay: number;
  /** Verified owner testing ceiling per verified UID (clamped 0..30). */
  ownerMaxUserAttemptsPerDay: number;
  /** Global usable daily Neuron budget (strictly clamped to 500..8,000). */
  globalDailyNeuronBudget: number;
  /** Immediate emergency kill switch; blocks all inference before calling Workers AI. */
  emergencyDisable: boolean;
  maintenanceMessage: string;
  updatedAtMs: number;
}

export const DEFAULT_SPEAKING_CONTROLS: SpeakingRuntimeControls = {
  enabled: true,
  adaptiveEnabled: true,
  privateBetaMode: true,
  manualMaxUserAttemptsPerDay: DEFAULT_USER_ATTEMPTS,
  betaMaxUserAttemptsPerDay: DEFAULT_BETA_ATTEMPTS,
  ownerMaxUserAttemptsPerDay: DEFAULT_OWNER_ATTEMPTS,
  globalDailyNeuronBudget: MAX_USABLE_DAILY_NEURONS,
  emergencyDisable: false,
  maintenanceMessage: "",
  updatedAtMs: 0,
};

export interface DailySpeakingMetrics {
  utcDay: string;
  uniqueUsers: number;
  totalAttempts: number;
  acceptedRequests: number;
  rejectedRequests: number;
  deniedDemandAttempts: number;
  validationRejectedRequests: number;
  failedInferences: number;
  estimatedNeurons: number;
  actualNeurons: number;
  totalAudioSeconds: number;
  avgDurationSec: number;
  announcedAllowance: DailyAllowanceLevel;
  globalDailyBudget: number;
  globalCutoffTriggered: boolean;
}

export interface AdaptiveForecast {
  windowDaysUsed: number;
  rolling7dAvgUsers: number;
  rolling7dPeakUsers: number;
  rolling7dDeniedDemand: number;
  rolling7dAvgDurationSec: number;
  conservativeNeuronsPerAttempt: number;
  predictedUsersTomorrow: number;
  predictedAttemptsAt1: number;
  predictedAttemptsAt2: number;
  predictedAttemptsAt3: number;
  predictedNeuronsAt1: number;
  predictedNeuronsAt2: number;
  predictedNeuronsAt3: number;
  availableDailyBudget: number;
  recommendedAllowance: DailyAllowanceLevel;
  adaptiveEnabled: boolean;
  reason: string;
}

export interface SpeakingAnalyticsReport {
  utcDay: string;
  controls: SpeakingRuntimeControls;
  today: DailySpeakingMetrics & {
    reservedNeurons: number;
    remainingBudgetNeurons: number;
    freeTierLimitNeurons: number;
    reserveRatio: number;
    effectiveAllowanceToday: DailyAllowanceLevel;
    globalCutoffActive: boolean;
  };
  forecastTomorrow: AdaptiveForecast;
  history7d: DailySpeakingMetrics[];
  history30d: DailySpeakingMetrics[];
  privacyNotice: string;
}

export function clampDailyAllowance(
  value: unknown,
  fallback: DailyAllowanceLevel = DEFAULT_USER_ATTEMPTS,
): DailyAllowanceLevel {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  const rounded = Math.round(n);
  if (rounded <= 0) return 0;
  if (rounded === 1) return 1;
  if (rounded === 2) return 2;
  return ABSOLUTE_MAX_USER_ATTEMPTS;
}

export function clampTierAllowance(
  value: unknown,
  max: number,
  fallback: number,
): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return Math.max(0, Math.min(max, Math.round(fallback)));
  return Math.max(0, Math.min(max, Math.round(n)));
}

export function clampDailyNeuronBudget(
  value: unknown,
  fallback: number = MAX_USABLE_DAILY_NEURONS,
): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(
    MIN_USABLE_DAILY_NEURONS,
    Math.min(MAX_USABLE_DAILY_NEURONS, Math.round(n)),
  );
}

/**
 * Computes effective daily allowance for a server-verified user tier:
 *  - Verified owner: up to `ownerMaxUserAttemptsPerDay` (default 30)
 *  - While `controls.privateBetaMode` is true: every verified Google learner receives
 *    up to `betaMaxUserAttemptsPerDay` (default 10) automatically without individual allowlisting
 *  - When `controls.privateBetaMode` is false: ordinary Google learners revert to
 *    `effectivePublicAllowance` (default 3)
 *
 * Automatically scales down ALL tiers when adaptive throttling reduces the public allowance
 * to protect the 8,000-Neuron free-tier cap.
 */
export function resolveEffectiveTierAllowance(params: {
  tier: SpeakingUserTier;
  effectivePublicAllowance: DailyAllowanceLevel;
  controls: SpeakingRuntimeControls;
  serviceDisabled: boolean;
}): number {
  const { tier, effectivePublicAllowance, controls, serviceDisabled } = params;
  if (serviceDisabled) return 0;

  const effectiveTier: SpeakingUserTier =
    tier === "owner"
      ? "owner"
      : tier === "beta" || controls.privateBetaMode
        ? "beta"
        : "public";

  if (effectiveTier === "public") return effectivePublicAllowance;

  const tierCeiling =
    effectiveTier === "owner"
      ? clampTierAllowance(
          controls.ownerMaxUserAttemptsPerDay,
          MAX_OWNER_ATTEMPTS,
          DEFAULT_OWNER_ATTEMPTS,
        )
      : clampTierAllowance(
          controls.betaMaxUserAttemptsPerDay,
          MAX_BETA_ATTEMPTS,
          DEFAULT_BETA_ATTEMPTS,
        );

  if (tierCeiling === 0) return 0;
  if (!controls.adaptiveEnabled) return tierCeiling;

  const publicCap = Math.max(1, clampDailyAllowance(controls.manualMaxUserAttemptsPerDay));
  if (effectivePublicAllowance === 0) {
    return 0;
  }
  if (effectivePublicAllowance < publicCap) {
    const scale = effectivePublicAllowance / publicCap;
    return Math.max(effectivePublicAllowance, Math.floor(tierCeiling * scale));
  }
  return tierCeiling;
}

export function sanitizeSpeakingControls(
  incoming: Partial<SpeakingRuntimeControls> | undefined,
  current: SpeakingRuntimeControls = DEFAULT_SPEAKING_CONTROLS,
  nowMs = Date.now(),
): SpeakingRuntimeControls {
  if (!incoming || typeof incoming !== "object") {
    return {
      ...current,
      privateBetaMode:
        typeof current.privateBetaMode === "boolean" ? current.privateBetaMode : true,
      manualMaxUserAttemptsPerDay: clampDailyAllowance(current.manualMaxUserAttemptsPerDay),
      betaMaxUserAttemptsPerDay: clampTierAllowance(
        current.betaMaxUserAttemptsPerDay,
        MAX_BETA_ATTEMPTS,
        DEFAULT_BETA_ATTEMPTS,
      ),
      ownerMaxUserAttemptsPerDay: clampTierAllowance(
        current.ownerMaxUserAttemptsPerDay,
        MAX_OWNER_ATTEMPTS,
        DEFAULT_OWNER_ATTEMPTS,
      ),
      globalDailyNeuronBudget: clampDailyNeuronBudget(current.globalDailyNeuronBudget),
    };
  }

  return {
    enabled:
      typeof incoming.enabled === "boolean" ? incoming.enabled : current.enabled,
    adaptiveEnabled:
      typeof incoming.adaptiveEnabled === "boolean"
        ? incoming.adaptiveEnabled
        : current.adaptiveEnabled,
    privateBetaMode:
      typeof incoming.privateBetaMode === "boolean"
        ? incoming.privateBetaMode
        : typeof current.privateBetaMode === "boolean"
          ? current.privateBetaMode
          : true,
    manualMaxUserAttemptsPerDay: clampDailyAllowance(
      incoming.manualMaxUserAttemptsPerDay,
      clampDailyAllowance(current.manualMaxUserAttemptsPerDay),
    ),
    betaMaxUserAttemptsPerDay: clampTierAllowance(
      incoming.betaMaxUserAttemptsPerDay,
      MAX_BETA_ATTEMPTS,
      current.betaMaxUserAttemptsPerDay ?? DEFAULT_BETA_ATTEMPTS,
    ),
    ownerMaxUserAttemptsPerDay: clampTierAllowance(
      incoming.ownerMaxUserAttemptsPerDay,
      MAX_OWNER_ATTEMPTS,
      current.ownerMaxUserAttemptsPerDay ?? DEFAULT_OWNER_ATTEMPTS,
    ),
    globalDailyNeuronBudget: clampDailyNeuronBudget(
      incoming.globalDailyNeuronBudget,
      clampDailyNeuronBudget(current.globalDailyNeuronBudget),
    ),
    emergencyDisable:
      typeof incoming.emergencyDisable === "boolean"
        ? incoming.emergencyDisable
        : current.emergencyDisable,
    maintenanceMessage:
      typeof incoming.maintenanceMessage === "string"
        ? incoming.maintenanceMessage.trim().slice(0, 240)
        : current.maintenanceMessage,
    updatedAtMs: nowMs,
  };
}

export interface AdaptiveForecastParams {
  history: DailySpeakingMetrics[];
  today?: DailySpeakingMetrics;
  controls: SpeakingRuntimeControls;
  neuronsPerAudioMinute?: number;
  minNeuronsPerCall?: number;
  maxAudioSeconds?: number;
}

/**
 * Computes tomorrow's conservative demand forecast and recommended public allowance (0, 1, 2, or 3)
 * using rolling 7-day history + today's live demand (so sudden spikes today protect tomorrow).
 */
export function computeAdaptiveForecast(
  params: AdaptiveForecastParams,
): AdaptiveForecast {
  const {
    history,
    today,
    controls,
    neuronsPerAudioMinute = WHISPER_TURBO_NEURONS_PER_MINUTE,
    minNeuronsPerCall = 7.77,
    maxAudioSeconds = MAX_RECORDING_SECONDS,
  } = params;

  const availableDailyBudget = clampDailyNeuronBudget(controls.globalDailyNeuronBudget);
  const manualCap = clampDailyAllowance(controls.manualMaxUserAttemptsPerDay);

  const sortedHistory = [...history].sort((a, b) => a.utcDay.localeCompare(b.utcDay));
  const recentCompleted = sortedHistory.slice(-ROLLING_WINDOW_DAYS);
  const windowDays: DailySpeakingMetrics[] = [...recentCompleted];
  if (
    today &&
    !windowDays.some((d) => d.utcDay === today.utcDay) &&
    (today.uniqueUsers > 0 || today.totalAttempts > 0 || today.deniedDemandAttempts > 0)
  ) {
    windowDays.push(today);
    if (windowDays.length > ROLLING_WINDOW_DAYS) {
      windowDays.shift();
    }
  }

  const windowDaysUsed = windowDays.length;

  let totalAccepted = 0;
  let totalActualNeurons = 0;
  let totalAudioSec = 0;
  let totalDeniedDemand = 0;

  for (const day of windowDays) {
    totalAccepted += day.acceptedRequests;
    totalActualNeurons += day.actualNeurons;
    totalAudioSec += day.totalAudioSeconds;
    totalDeniedDemand += day.deniedDemandAttempts;
  }

  const avgDurationSec =
    totalAccepted > 0
      ? Number(Math.min(maxAudioSeconds, Math.max(1, totalAudioSec / totalAccepted)).toFixed(2))
      : 5.0;

  const observedAvgNeurons =
    totalAccepted > 0 ? totalActualNeurons / totalAccepted : minNeuronsPerCall;
  const durationBasedNeurons = (avgDurationSec / 60) * neuronsPerAudioMinute;
  const conservativeNeuronsPerAttempt = Number(
    Math.max(
      minNeuronsPerCall,
      observedAvgNeurons * 1.15,
      durationBasedNeurons * 1.15,
    ).toFixed(2),
  );

  const userCounts = windowDays.map((d) => d.uniqueUsers);
  const rolling7dAvgUsers =
    windowDaysUsed > 0
      ? Number((userCounts.reduce((sum, n) => sum + n, 0) / windowDaysUsed).toFixed(2))
      : 0;
  const rolling7dPeakUsers = userCounts.length > 0 ? Math.max(...userCounts) : 0;
  const latestUsers = userCounts.length > 0 ? userCounts[userCounts.length - 1] : 0;

  let growthSlope = 0;
  if (userCounts.length >= 2) {
    const split = Math.floor(userCounts.length / 2);
    const earlier = userCounts.slice(0, split);
    const recent = userCounts.slice(split);
    const earlierAvg = earlier.reduce((s, n) => s + n, 0) / earlier.length;
    const recentAvg = recent.reduce((s, n) => s + n, 0) / recent.length;
    growthSlope = Math.max(0, recentAvg - earlierAvg);
  }

  const avgDeniedPerDay = windowDaysUsed > 0 ? totalDeniedDemand / windowDaysUsed : 0;
  const suppressedUserEquiv = avgDeniedPerDay > 0 ? Math.ceil(avgDeniedPerDay / 2) : 0;

  const baseUsers = Math.max(
    rolling7dAvgUsers,
    rolling7dPeakUsers * 0.85,
    latestUsers,
  );
  const growthCushion =
    baseUsers > 0
      ? Math.max(baseUsers * 0.25, growthSlope * 1.5, 5)
      : 5;
  const predictedUsersTomorrow = Math.ceil(
    baseUsers + growthCushion + suppressedUserEquiv,
  );

  const observedUtilization =
    windowDaysUsed > 0
      ? windowDays.reduce((acc, d) => {
          const capacityAttempts = Math.max(1, d.uniqueUsers * Math.max(1, d.announcedAllowance));
          const demandAttempts = d.acceptedRequests + d.deniedDemandAttempts;
          return acc + Math.min(1, demandAttempts / capacityAttempts);
        }, 0) / windowDaysUsed
      : 0.85;
  const utilizationFactor = Math.max(0.85, Math.min(1.0, observedUtilization));

  const predictedAttemptsAt1 = Math.ceil(predictedUsersTomorrow * 1 * utilizationFactor);
  const predictedAttemptsAt2 = Math.ceil(predictedUsersTomorrow * 2 * utilizationFactor);
  const predictedAttemptsAt3 = Math.ceil(predictedUsersTomorrow * 3 * utilizationFactor);
  const predictedNeuronsAt1 = Number(
    (predictedAttemptsAt1 * conservativeNeuronsPerAttempt).toFixed(2),
  );
  const predictedNeuronsAt2 = Number(
    (predictedAttemptsAt2 * conservativeNeuronsPerAttempt).toFixed(2),
  );
  const predictedNeuronsAt3 = Number(
    (predictedAttemptsAt3 * conservativeNeuronsPerAttempt).toFixed(2),
  );

  const safeForecastCeiling = availableDailyBudget * 0.9;

  let recommendedAllowance: DailyAllowanceLevel;
  let reason: string;

  if (controls.emergencyDisable || !controls.enabled) {
    recommendedAllowance = 0;
    reason = controls.emergencyDisable
      ? "Emergency kill switch is active — allowance held at 0."
      : "AI speaking is disabled in owner controls — allowance held at 0.";
  } else if (manualCap === 0) {
    recommendedAllowance = 0;
    reason = "Owner manual cap is set to 0 attempts/user/day.";
  } else if (!controls.adaptiveEnabled) {
    recommendedAllowance = manualCap;
    reason = `Adaptive mode is off; holding manual limit of ${manualCap} attempt${manualCap === 1 ? "" : "s"}/user/day (global ${availableDailyBudget} Neuron safety cutoff still active).`;
  } else {
    if (manualCap >= 3 && predictedNeuronsAt3 <= safeForecastCeiling) {
      recommendedAllowance = 3;
      reason = `Healthy free-tier capacity: forecasted ${predictedUsersTomorrow} users × 3 attempts (~${Math.round(predictedNeuronsAt3)} Neurons) fits safely inside the ${availableDailyBudget} Neuron daily cap.`;
    } else if (manualCap >= 2 && predictedNeuronsAt2 <= safeForecastCeiling) {
      recommendedAllowance = 2;
      reason = `Forecasted demand (${predictedUsersTomorrow} users) fits safely at 2 attempts/user (~${Math.round(predictedNeuronsAt2)} Neurons) within the ${availableDailyBudget} Neuron daily cap.`;
    } else if (manualCap >= 1 && predictedNeuronsAt1 <= safeForecastCeiling) {
      recommendedAllowance = 1;
      reason = `Demand forecast (${predictedUsersTomorrow} users, ~${Math.round(predictedNeuronsAt2)} Neurons at 2/day) exceeds the safe ceiling — stepping down to 1 attempt/user tomorrow (~${Math.round(predictedNeuronsAt1)} Neurons).`;
    } else {
      recommendedAllowance = 0;
      reason = `High forecasted demand (${predictedUsersTomorrow} users, ~${Math.round(predictedNeuronsAt1)} Neurons even at 1/day) exceeds the safe ${Math.round(safeForecastCeiling)} Neuron target — pausing tomorrow's speaking allowance to protect AED 0 free tier.`;
    }
  }

  return {
    windowDaysUsed,
    rolling7dAvgUsers,
    rolling7dPeakUsers,
    rolling7dDeniedDemand: totalDeniedDemand,
    rolling7dAvgDurationSec: avgDurationSec,
    conservativeNeuronsPerAttempt,
    predictedUsersTomorrow,
    predictedAttemptsAt1,
    predictedAttemptsAt2,
    predictedAttemptsAt3,
    predictedNeuronsAt1,
    predictedNeuronsAt2,
    predictedNeuronsAt3,
    availableDailyBudget,
    recommendedAllowance,
    adaptiveEnabled: controls.adaptiveEnabled,
    reason,
  };
}
