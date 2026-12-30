/**
 * Concurrency-safe, adaptive free-tier quota guard for LearnMalayLah AI Speaking.
 *
 * Pure state machine (`QuotaTracker`) + Cloudflare Durable Object wrapper (`QuotaGuardDO`).
 * Because Durable Objects serialize execution per instance, concurrent requests from the same
 * Firebase UID (across tabs or devices) or across all learners cannot race past daily Neuron
 * budgets or per-user attempt limits.
 *
 * Strict AED 0 Free-Tier Guardrails:
 *  - Default & absolute ceiling: 2 speaking attempts / Google-authenticated UID / UTC day (0, 1, or 2)
 *  - Global ceiling: <= 8,000 usable Neurons / day (>= 20% reserve below Cloudflare's 10,000 free tier)
 *  - Atomic worst-case Neuron reservation BEFORE inference + conservative post-inference reconciliation
 *  - Per-user in-flight lock preventing concurrent double-spend bypass
 *  - Rolling 7-day adaptive forecast locking tomorrow's allowance (0, 1, or 2) at UTC midnight
 *  - Day-stability rule: announced daily allowance stays stable intraday, while global safety cutoff
 *    and owner kill switches override immediately
 *  - Privacy-first: zero recordings, zero transcripts, zero raw UIDs in 30-day analytics history
 */

import {
  ABSOLUTE_MAX_USER_ATTEMPTS,
  CLOUDFLARE_FREE_NEURONS_PER_DAY,
  DEFAULT_BETA_ATTEMPTS,
  DEFAULT_OWNER_ATTEMPTS,
  DEFAULT_SPEAKING_CONTROLS,
  DEFAULT_USER_ATTEMPTS,
  MAX_BETA_ATTEMPTS,
  MAX_HISTORY_DAYS,
  MAX_OWNER_ATTEMPTS,
  MAX_RECORDING_SECONDS,
  MAX_USABLE_DAILY_NEURONS,
  MIN_SAFETY_RESERVE_RATIO,
  ROLLING_WINDOW_DAYS,
  WHISPER_TURBO_NEURONS_PER_MINUTE,
  clampDailyAllowance,
  clampDailyNeuronBudget,
  clampTierAllowance,
  computeAdaptiveForecast,
  resolveEffectiveTierAllowance,
  sanitizeSpeakingControls,
  type DailyAllowanceLevel,
  type DailySpeakingMetrics,
  type SpeakingAnalyticsReport,
  type SpeakingRuntimeControls,
  type SpeakingUserTier,
} from "./adaptiveQuota";

export {
  ABSOLUTE_MAX_USER_ATTEMPTS,
  CLOUDFLARE_FREE_NEURONS_PER_DAY,
  DEFAULT_BETA_ATTEMPTS,
  DEFAULT_OWNER_ATTEMPTS,
  DEFAULT_SPEAKING_CONTROLS,
  MAX_BETA_ATTEMPTS,
  MAX_OWNER_ATTEMPTS,
  MAX_USABLE_DAILY_NEURONS,
  computeAdaptiveForecast,
  resolveEffectiveTierAllowance,
  sanitizeSpeakingControls,
  type DailyAllowanceLevel,
  type DailySpeakingMetrics,
  type SpeakingAnalyticsReport,
  type SpeakingRuntimeControls,
  type SpeakingUserTier,
};

export const SPEAKING_EXHAUSTED_FRIENDLY_MESSAGE =
  "You've used your speaking practice for today. You can still continue learning!";

export interface QuotaConfig {
  maxUserAttemptsPerDay: number;
  betaMaxUserAttemptsPerDay?: number;
  ownerMaxUserAttemptsPerDay?: number;
  privateBetaMode?: boolean;
  maxAudioSeconds: number;
  dailyNeuronLimit: number;
  neuronReserveRatio: number;
  neuronsPerAudioMinute: number;
  /** Conservative floor reserved per call (10 s at 46.63 Neurons/min = 7.77 Neurons). */
  minNeuronsPerCall: number;
  /** Safety cushion multiplier applied to pre-inference duration reservations (default 1.15). */
  reservationSafetyFactor: number;
  minSubmitIntervalMs: number;
  dedupWindowMs: number;
  inFlightLockTimeoutMs: number;
  emergencyDisable: boolean;
  adaptiveEnabled: boolean;
  speakingEnabled: boolean;
}

export const DEFAULT_QUOTA_CONFIG: QuotaConfig = {
  maxUserAttemptsPerDay: DEFAULT_USER_ATTEMPTS,
  betaMaxUserAttemptsPerDay: DEFAULT_BETA_ATTEMPTS,
  ownerMaxUserAttemptsPerDay: DEFAULT_OWNER_ATTEMPTS,
  privateBetaMode: true,
  maxAudioSeconds: MAX_RECORDING_SECONDS,
  dailyNeuronLimit: CLOUDFLARE_FREE_NEURONS_PER_DAY,
  neuronReserveRatio: MIN_SAFETY_RESERVE_RATIO,
  neuronsPerAudioMinute: WHISPER_TURBO_NEURONS_PER_MINUTE,
  minNeuronsPerCall: 7.77,
  reservationSafetyFactor: 1.15,
  minSubmitIntervalMs: 2_000,
  dedupWindowMs: 15_000,
  inFlightLockTimeoutMs: 30_000,
  emergencyDisable: false,
  adaptiveEnabled: true,
  speakingEnabled: true,
};

export interface UserDailyRecord {
  attempts: number;
  failedAttempts: number;
  lastSubmitAtMs: number;
  lastFingerprint?: string;
  lastFingerprintAtMs?: number;
  inFlight?: boolean;
  inFlightSinceMs?: number;
}

export interface DailyQuotaState {
  utcDay: string;
  announcedAllowance: DailyAllowanceLevel;
  totalAttempts: number;
  acceptedRequests: number;
  rejectedRequests: number;
  deniedDemandAttempts: number;
  validationRejectedRequests: number;
  failedAttempts: number;
  reservedNeurons: number;
  estimatedNeurons: number;
  actualNeurons: number;
  totalAudioSeconds: number;
  globalCutoffTriggered: boolean;
  users: Record<string, UserDailyRecord>;
}

export interface PersistedQuotaStore {
  daily: DailyQuotaState;
  history: DailySpeakingMetrics[];
  controls: SpeakingRuntimeControls;
}

export interface QuotaStatusSnapshot {
  utcDay: string;
  tier?: SpeakingUserTier;
  privateBetaMode?: boolean;
  userAttemptsUsed: number;
  userAttemptsLimit: number;
  userAttemptsRemaining: number;
  announcedAllowance: DailyAllowanceLevel;
  adaptiveEnabled: boolean;
  speakingEnabled: boolean;
  globalCutoffActive: boolean;
  globalNeuronsUsed: number;
  globalNeuronsUsableLimit: number;
  globalNeuronsRemaining: number;
  globalReserveRatio: number;
  emergencyDisabled: boolean;
}

export type ReserveDecision =
  | {
      allowed: true;
      reservationId: string;
      reservedNeurons: number;
      snapshot: QuotaStatusSnapshot;
    }
  | {
      allowed: false;
      status: number;
      code:
        | "SERVICE_DISABLED"
        | "USER_QUOTA_EXHAUSTED"
        | "GLOBAL_QUOTA_EXHAUSTED"
        | "RATE_LIMITED"
        | "CONCURRENT_REQUEST"
        | "DUPLICATE_SUBMISSION";
      message: string;
      fallback: "typed" | "retry_later";
      retryAfterSec?: number;
      snapshot: QuotaStatusSnapshot;
    };

export function utcDayKey(nowMs: number): string {
  return new Date(nowMs).toISOString().slice(0, 10);
}

/**
 * Computes conservative worst-case pre-inference Neuron reservation.
 * Uses a safety multiplier (default 1.15×) and never drops below `minNeuronsPerCall`.
 */
export function estimateNeurons(
  durationSec: number,
  config: QuotaConfig,
): number {
  const safeDuration = Number.isFinite(durationSec) && durationSec > 0
    ? durationSec
    : config.maxAudioSeconds;
  const billedSec = Math.max(0.5, Math.min(config.maxAudioSeconds, safeDuration));
  const proportional =
    (billedSec / 60) *
    config.neuronsPerAudioMinute *
    Math.max(1, config.reservationSafetyFactor);
  return Number(Math.max(config.minNeuronsPerCall, proportional).toFixed(2));
}

export function usableDailyNeurons(
  config: QuotaConfig,
  controls?: SpeakingRuntimeControls,
): number {
  const reserveRatio = Math.max(MIN_SAFETY_RESERVE_RATIO, config.neuronReserveRatio);
  const envUsable = Math.floor(config.dailyNeuronLimit * (1 - reserveRatio));
  const hardCap = Math.min(MAX_USABLE_DAILY_NEURONS, envUsable);
  if (controls) {
    return Math.min(hardCap, clampDailyNeuronBudget(controls.globalDailyNeuronBudget));
  }
  return hardCap;
}

function summarizeDailyState(
  state: DailyQuotaState,
  globalDailyBudget: number,
): DailySpeakingMetrics {
  const uniqueUsers = Object.keys(state.users).length;
  const avgDurationSec =
    state.acceptedRequests > 0
      ? Number((state.totalAudioSeconds / state.acceptedRequests).toFixed(2))
      : 0;
  return {
    utcDay: state.utcDay,
    uniqueUsers,
    totalAttempts: state.acceptedRequests + state.rejectedRequests,
    acceptedRequests: state.acceptedRequests,
    rejectedRequests: state.rejectedRequests,
    deniedDemandAttempts: state.deniedDemandAttempts,
    validationRejectedRequests: state.validationRejectedRequests,
    failedInferences: state.failedAttempts,
    estimatedNeurons: Number(state.estimatedNeurons.toFixed(2)),
    actualNeurons: Number(state.actualNeurons.toFixed(2)),
    totalAudioSeconds: Number(state.totalAudioSeconds.toFixed(2)),
    avgDurationSec,
    announcedAllowance: state.announcedAllowance,
    globalDailyBudget,
    globalCutoffTriggered: state.globalCutoffTriggered,
  };
}

function normalizeLegacyDailyState(
  saved: Partial<DailyQuotaState>,
  defaultAllowance: DailyAllowanceLevel,
  fallbackDay: string,
): DailyQuotaState {
  const accepted = typeof saved.acceptedRequests === "number"
    ? saved.acceptedRequests
    : Math.max(0, (saved.totalAttempts ?? 0) - (saved.failedAttempts ?? 0));
  return {
    utcDay: typeof saved.utcDay === "string" ? saved.utcDay : fallbackDay,
    announcedAllowance: clampDailyAllowance(saved.announcedAllowance, defaultAllowance),
    totalAttempts: saved.totalAttempts ?? accepted,
    acceptedRequests: accepted,
    rejectedRequests: saved.rejectedRequests ?? saved.failedAttempts ?? 0,
    deniedDemandAttempts: saved.deniedDemandAttempts ?? 0,
    validationRejectedRequests: saved.validationRejectedRequests ?? 0,
    failedAttempts: saved.failedAttempts ?? 0,
    reservedNeurons: saved.reservedNeurons ?? 0,
    estimatedNeurons: saved.estimatedNeurons ?? saved.actualNeurons ?? 0,
    actualNeurons: saved.actualNeurons ?? 0,
    totalAudioSeconds: saved.totalAudioSeconds ?? 0,
    globalCutoffTriggered: Boolean(saved.globalCutoffTriggered),
    users: saved.users ?? {},
  };
}

export class QuotaTracker {
  private state: DailyQuotaState;
  private history: DailySpeakingMetrics[];
  private controls: SpeakingRuntimeControls;
  private readonly config: QuotaConfig;

  constructor(
    config: Partial<QuotaConfig> = {},
    initialStore?: Partial<PersistedQuotaStore> | DailyQuotaState,
    nowMs = Date.now(),
  ) {
    const mergedConfig: QuotaConfig = {
      ...DEFAULT_QUOTA_CONFIG,
      ...config,
      maxUserAttemptsPerDay: clampDailyAllowance(
        config.maxUserAttemptsPerDay,
        DEFAULT_USER_ATTEMPTS,
      ),
      neuronReserveRatio: Math.max(
        MIN_SAFETY_RESERVE_RATIO,
        config.neuronReserveRatio ?? DEFAULT_QUOTA_CONFIG.neuronReserveRatio,
      ),
    };
    this.config = mergedConfig;

    const envUsable = usableDailyNeurons(mergedConfig);
    const defaultControls: SpeakingRuntimeControls = {
      enabled: mergedConfig.speakingEnabled,
      adaptiveEnabled: mergedConfig.adaptiveEnabled,
      privateBetaMode: mergedConfig.privateBetaMode !== false,
      manualMaxUserAttemptsPerDay: clampDailyAllowance(
        mergedConfig.maxUserAttemptsPerDay,
        DEFAULT_USER_ATTEMPTS,
      ),
      betaMaxUserAttemptsPerDay: clampTierAllowance(
        mergedConfig.betaMaxUserAttemptsPerDay,
        MAX_BETA_ATTEMPTS,
        DEFAULT_BETA_ATTEMPTS,
      ),
      ownerMaxUserAttemptsPerDay: clampTierAllowance(
        mergedConfig.ownerMaxUserAttemptsPerDay,
        MAX_OWNER_ATTEMPTS,
        DEFAULT_OWNER_ATTEMPTS,
      ),
      globalDailyNeuronBudget: Math.min(MAX_USABLE_DAILY_NEURONS, envUsable),
      emergencyDisable: mergedConfig.emergencyDisable,
      maintenanceMessage: "",
      updatedAtMs: 0,
    };

    const today = utcDayKey(nowMs);
    if (initialStore && "daily" in initialStore && initialStore.daily) {
      this.controls = sanitizeSpeakingControls(
        initialStore.controls,
        defaultControls,
        initialStore.controls?.updatedAtMs ?? 0,
      );
      this.history = Array.isArray(initialStore.history)
        ? initialStore.history.slice(-MAX_HISTORY_DAYS)
        : [];
      this.state = normalizeLegacyDailyState(
        initialStore.daily,
        this.controls.manualMaxUserAttemptsPerDay,
        today,
      );
    } else if (initialStore && "utcDay" in initialStore) {
      this.controls = defaultControls;
      this.history = [];
      this.state = normalizeLegacyDailyState(
        initialStore,
        defaultControls.manualMaxUserAttemptsPerDay,
        today,
      );
    } else {
      this.controls = defaultControls;
      this.history = [];
      this.state = this.freshState(today, this.computeStartOfDayAllowance());
    }

    // Apply env-level hard emergency kill switch immediately if configured in Wrangler vars
    if (mergedConfig.emergencyDisable) {
      this.controls = { ...this.controls, emergencyDisable: true };
    }
  }

  private computeStartOfDayAllowance(): DailyAllowanceLevel {
    const forecast = computeAdaptiveForecast({
      history: this.history,
      controls: this.controls,
      neuronsPerAudioMinute: this.config.neuronsPerAudioMinute,
      minNeuronsPerCall: this.config.minNeuronsPerCall,
      maxAudioSeconds: this.config.maxAudioSeconds,
    });
    return forecast.recommendedAllowance;
  }

  private freshState(
    utcDay: string,
    announcedAllowance: DailyAllowanceLevel,
  ): DailyQuotaState {
    return {
      utcDay,
      announcedAllowance: clampDailyAllowance(announcedAllowance, 0),
      totalAttempts: 0,
      acceptedRequests: 0,
      rejectedRequests: 0,
      deniedDemandAttempts: 0,
      validationRejectedRequests: 0,
      failedAttempts: 0,
      reservedNeurons: 0,
      estimatedNeurons: 0,
      actualNeurons: 0,
      totalAudioSeconds: 0,
      globalCutoffTriggered: false,
      users: {},
    };
  }

  private rolloverIfNeeded(nowMs: number): void {
    const today = utcDayKey(nowMs);
    if (this.state.utcDay !== today) {
      const archived = summarizeDailyState(
        this.state,
        this.effectiveDailyBudget(),
      );
      // Avoid duplicating same utcDay in history
      this.history = [
        ...this.history.filter((d) => d.utcDay !== archived.utcDay),
        archived,
      ].slice(-MAX_HISTORY_DAYS);

      const nextAllowance = this.computeStartOfDayAllowance();
      this.state = this.freshState(today, nextAllowance);
    }
  }

  private effectiveDailyBudget(): number {
    return usableDailyNeurons(this.config, this.controls);
  }

  private isServiceDisabled(): boolean {
    return (
      this.config.emergencyDisable ||
      this.controls.emergencyDisable ||
      !this.controls.enabled
    );
  }

  /**
   * Intraday stability: keeps `state.announcedAllowance` stable throughout the day,
   * while allowing immediate downward manual overrides or emergency disable.
   */
  private effectiveAllowanceToday(): DailyAllowanceLevel {
    if (this.isServiceDisabled()) return 0;
    const manualCap = clampDailyAllowance(this.controls.manualMaxUserAttemptsPerDay);
    if (!this.controls.adaptiveEnabled) {
      return manualCap;
    }
    // Intraday: never raise above announcedAllowance mid-day, but immediate manual reductions apply right away.
    return Math.min(
      this.state.announcedAllowance,
      manualCap,
      ABSOLUTE_MAX_USER_ATTEMPTS,
    ) as DailyAllowanceLevel;
  }

  exportState(): DailyQuotaState {
    return structuredClone(this.state);
  }

  exportStore(): PersistedQuotaStore {
    return structuredClone({
      daily: this.state,
      history: this.history,
      controls: this.controls,
    });
  }

  updateControls(
    incoming: Partial<SpeakingRuntimeControls>,
    nowMs = Date.now(),
  ): SpeakingRuntimeControls {
    this.rolloverIfNeeded(nowMs);
    this.controls = sanitizeSpeakingControls(incoming, this.controls, nowMs);
    if (this.config.emergencyDisable) {
      this.controls.emergencyDisable = true;
    }
    return structuredClone(this.controls);
  }

  getControls(): SpeakingRuntimeControls {
    return structuredClone(this.controls);
  }

  /**
   * Records a pre-inference validation rejection (e.g. silent/corrupt/oversized audio)
   * without consuming a learner's daily attempt or any Workers AI Neurons.
   */
  recordValidationRejection(nowMs = Date.now()): void {
    this.rolloverIfNeeded(nowMs);
    this.state.validationRejectedRequests += 1;
    this.state.rejectedRequests += 1;
  }

  private effectiveAllowanceForTier(tier: SpeakingUserTier = "public"): number {
    return resolveEffectiveTierAllowance({
      tier,
      effectivePublicAllowance: this.effectiveAllowanceToday(),
      controls: this.controls,
      serviceDisabled: this.isServiceDisabled(),
    });
  }

  getSnapshot(
    userId: string,
    nowMs = Date.now(),
    tier: SpeakingUserTier = "public",
  ): QuotaStatusSnapshot {
    this.rolloverIfNeeded(nowMs);
    const user = this.state.users[userId];
    const usable = this.effectiveDailyBudget();
    const usedNeurons = Number(
      (this.state.actualNeurons + this.state.reservedNeurons).toFixed(2),
    );
    const remainingNeurons = Number(Math.max(0, usable - usedNeurons).toFixed(2));
    const minCallCost = estimateNeurons(1, this.config);
    const globalCutoffActive =
      this.state.globalCutoffTriggered || remainingNeurons < minCallCost;
    const effectiveLimit = this.effectiveAllowanceForTier(tier);
    const effectiveTier: SpeakingUserTier =
      tier === "owner"
        ? "owner"
        : tier === "beta" || this.controls.privateBetaMode
          ? "beta"
          : "public";
    const userUsed = user?.attempts ?? 0;

    return {
      utcDay: this.state.utcDay,
      tier: effectiveTier,
      privateBetaMode: this.controls.privateBetaMode,
      userAttemptsUsed: userUsed,
      userAttemptsLimit: effectiveLimit,
      userAttemptsRemaining: globalCutoffActive
        ? 0
        : Math.max(0, effectiveLimit - userUsed),
      announcedAllowance: this.state.announcedAllowance,
      adaptiveEnabled: this.controls.adaptiveEnabled,
      speakingEnabled: !this.isServiceDisabled(),
      globalCutoffActive,
      globalNeuronsUsed: usedNeurons,
      globalNeuronsUsableLimit: usable,
      globalNeuronsRemaining: remainingNeurons,
      globalReserveRatio: Number(
        (1 - usable / this.config.dailyNeuronLimit).toFixed(2),
      ),
      emergencyDisabled: this.config.emergencyDisable || this.controls.emergencyDisable,
    };
  }

  getAnalyticsReport(nowMs = Date.now()): SpeakingAnalyticsReport {
    this.rolloverIfNeeded(nowMs);
    const usable = this.effectiveDailyBudget();
    const todayMetrics = summarizeDailyState(this.state, usable);
    const usedNeurons = Number(
      (this.state.actualNeurons + this.state.reservedNeurons).toFixed(2),
    );
    const remainingBudgetNeurons = Number(Math.max(0, usable - usedNeurons).toFixed(2));
    const minCallCost = estimateNeurons(1, this.config);
    const globalCutoffActive =
      this.state.globalCutoffTriggered || remainingBudgetNeurons < minCallCost;

    const forecastTomorrow = computeAdaptiveForecast({
      history: this.history,
      today: todayMetrics,
      controls: this.controls,
      neuronsPerAudioMinute: this.config.neuronsPerAudioMinute,
      minNeuronsPerCall: this.config.minNeuronsPerCall,
      maxAudioSeconds: this.config.maxAudioSeconds,
    });

    const combinedHistory = [
      ...this.history.filter((d) => d.utcDay !== todayMetrics.utcDay),
      todayMetrics,
    ].sort((a, b) => a.utcDay.localeCompare(b.utcDay));

    return {
      utcDay: this.state.utcDay,
      controls: structuredClone(this.controls),
      today: {
        ...todayMetrics,
        reservedNeurons: Number(this.state.reservedNeurons.toFixed(2)),
        remainingBudgetNeurons,
        freeTierLimitNeurons: this.config.dailyNeuronLimit,
        reserveRatio: Number((1 - usable / this.config.dailyNeuronLimit).toFixed(2)),
        effectiveAllowanceToday: this.effectiveAllowanceToday(),
        globalCutoffActive,
      },
      forecastTomorrow,
      history7d: combinedHistory.slice(-ROLLING_WINDOW_DAYS),
      history30d: combinedHistory.slice(-MAX_HISTORY_DAYS),
      privacyNotice:
        "Privacy-conscious aggregated counters only. Raw voice recordings, transcripts, and learner identifiers are never stored in analytics history.",
    };
  }

  reserve(
    userId: string,
    estimatedDurationSec: number,
    fingerprint: string,
    nowMs = Date.now(),
    tier: SpeakingUserTier = "public",
  ): ReserveDecision {
    this.rolloverIfNeeded(nowMs);

    if (this.isServiceDisabled()) {
      this.state.rejectedRequests += 1;
      return {
        allowed: false,
        status: 503,
        code: "SERVICE_DISABLED",
        message:
          this.controls.maintenanceMessage ||
          "Online speaking practice is temporarily paused. You can still continue with Type instead or Skip speaking!",
        fallback: "typed",
        snapshot: this.getSnapshot(userId, nowMs, tier),
      };
    }

    const user: UserDailyRecord = this.state.users[userId] ?? {
      attempts: 0,
      failedAttempts: 0,
      lastSubmitAtMs: 0,
      inFlight: false,
    };

    // Expire stale in-flight locks automatically after timeout (prevents permanent lockout on worker crash)
    if (
      user.inFlight &&
      user.inFlightSinceMs !== undefined &&
      nowMs - user.inFlightSinceMs >= this.config.inFlightLockTimeoutMs
    ) {
      user.inFlight = false;
      user.inFlightSinceMs = undefined;
    }

    if (
      user.lastFingerprint === fingerprint &&
      user.lastFingerprintAtMs !== undefined &&
      nowMs - user.lastFingerprintAtMs < this.config.dedupWindowMs
    ) {
      this.state.rejectedRequests += 1;
      return {
        allowed: false,
        status: 429,
        code: "DUPLICATE_SUBMISSION",
        message:
          "That exact recording was just checked. Record a fresh attempt to try again.",
        fallback: "retry_later",
        retryAfterSec: Math.ceil(
          (this.config.dedupWindowMs - (nowMs - user.lastFingerprintAtMs)) / 1000,
        ),
        snapshot: this.getSnapshot(userId, nowMs, tier),
      };
    }

    if (
      user.lastSubmitAtMs > 0 &&
      nowMs - user.lastSubmitAtMs < this.config.minSubmitIntervalMs
    ) {
      this.state.rejectedRequests += 1;
      return {
        allowed: false,
        status: 429,
        code: "RATE_LIMITED",
        message: "Please wait a moment before checking another recording.",
        fallback: "retry_later",
        retryAfterSec: Math.ceil(
          (this.config.minSubmitIntervalMs - (nowMs - user.lastSubmitAtMs)) / 1000,
        ),
        snapshot: this.getSnapshot(userId, nowMs, tier),
      };
    }

    // Prevent concurrent double-spend across simultaneous tabs/devices for the same Firebase UID
    if (user.inFlight) {
      this.state.rejectedRequests += 1;
      return {
        allowed: false,
        status: 429,
        code: "CONCURRENT_REQUEST",
        message:
          "Another speaking check is already in progress for your account. Please wait a moment.",
        fallback: "retry_later",
        retryAfterSec: 2,
        snapshot: this.getSnapshot(userId, nowMs, tier),
      };
    }

    const effectiveLimit = this.effectiveAllowanceForTier(tier);
    if (user.attempts >= effectiveLimit) {
      this.state.rejectedRequests += 1;
      this.state.deniedDemandAttempts += 1;
      return {
        allowed: false,
        status: 429,
        code: "USER_QUOTA_EXHAUSTED",
        message: SPEAKING_EXHAUSTED_FRIENDLY_MESSAGE,
        fallback: "typed",
        snapshot: this.getSnapshot(userId, nowMs, tier),
      };
    }

    const worstCaseNeurons = estimateNeurons(estimatedDurationSec, this.config);
    const usable = this.effectiveDailyBudget();
    if (
      this.state.actualNeurons + this.state.reservedNeurons + worstCaseNeurons >
      usable
    ) {
      this.state.globalCutoffTriggered = true;
      this.state.rejectedRequests += 1;
      this.state.deniedDemandAttempts += 1;
      return {
        allowed: false,
        status: 429,
        code: "GLOBAL_QUOTA_EXHAUSTED",
        message: SPEAKING_EXHAUSTED_FRIENDLY_MESSAGE,
        fallback: "typed",
        snapshot: this.getSnapshot(userId, nowMs),
      };
    }

    user.attempts += 1;
    user.lastSubmitAtMs = nowMs;
    user.lastFingerprint = fingerprint;
    user.lastFingerprintAtMs = nowMs;
    user.inFlight = true;
    user.inFlightSinceMs = nowMs;
    this.state.users[userId] = user;
    this.state.totalAttempts += 1;
    this.state.reservedNeurons = Number(
      (this.state.reservedNeurons + worstCaseNeurons).toFixed(2),
    );
    this.state.estimatedNeurons = Number(
      (this.state.estimatedNeurons + worstCaseNeurons).toFixed(2),
    );

    const reservationId = `${this.state.utcDay}:${this.state.totalAttempts}:${nowMs}`;
    return {
      allowed: true,
      reservationId,
      reservedNeurons: worstCaseNeurons,
      snapshot: this.getSnapshot(userId, nowMs),
    };
  }

  /**
   * Conservatively reconciles a completed or failed inference against its atomic reservation.
   *
   * - On success: reconciles actual Neurons conservatively (`max(reportedNeurons, durationCost)`),
   *   releases unused surplus reservation, and clears the user's in-flight lock.
   * - On failure: refunds the learner's daily attempt (zero silent consumption), clears in-flight lock,
   *   and when `inferenceInvoked` is true, conservatively accounts for a minimum Neuron floor so
   *   repeated upstream errors cannot overrun Cloudflare's 10,000 free Neurons/day.
   */
  settle(params: {
    userId: string;
    reservedNeurons: number;
    actualDurationSec?: number;
    reportedNeurons?: number;
    inferenceInvoked?: boolean;
    succeeded: boolean;
    nowMs?: number;
    tier?: SpeakingUserTier;
  }): QuotaStatusSnapshot {
    const nowMs = params.nowMs ?? Date.now();
    this.rolloverIfNeeded(nowMs);
    this.state.reservedNeurons = Number(
      Math.max(0, this.state.reservedNeurons - params.reservedNeurons).toFixed(2),
    );

    const user = this.state.users[params.userId];
    if (user) {
      user.inFlight = false;
      user.inFlightSinceMs = undefined;
    }

    if (params.succeeded) {
      const billedSec = Math.max(
        0.5,
        Math.min(this.config.maxAudioSeconds, params.actualDurationSec ?? 5),
      );
      const durationNeurons = (billedSec / 60) * this.config.neuronsPerAudioMinute;
      const reported =
        typeof params.reportedNeurons === "number" &&
        Number.isFinite(params.reportedNeurons) &&
        params.reportedNeurons > 0
          ? params.reportedNeurons
          : 0;
      const actual = Number(Math.max(durationNeurons, reported).toFixed(2));
      this.state.acceptedRequests += 1;
      this.state.actualNeurons = Number(
        (this.state.actualNeurons + actual).toFixed(2),
      );
      this.state.totalAudioSeconds = Number(
        (this.state.totalAudioSeconds + billedSec).toFixed(2),
      );
    } else {
      this.state.failedAttempts += 1;
      this.state.rejectedRequests += 1;
      if (params.inferenceInvoked) {
        // Conservative AED 0 protection: assume partial Neuron cost if Workers AI was actually invoked.
        const conservativeFailureCost = Number(
          Math.min(params.reservedNeurons, this.config.minNeuronsPerCall).toFixed(2),
        );
        this.state.actualNeurons = Number(
          (this.state.actualNeurons + conservativeFailureCost).toFixed(2),
        );
      }
      if (user) {
        user.failedAttempts += 1;
        // Refund the learner's attempt so recognition/network failures never silently waste their daily cap.
        user.attempts = Math.max(0, user.attempts - 1);
      }
    }

    return this.getSnapshot(params.userId, nowMs, params.tier ?? "public");
  }
}

/** Minimal DurableObjectState interface so this file typechecks cleanly across app & worker tsconfigs. */
interface DOStorage {
  get<T>(key: string): Promise<T | undefined>;
  put<T>(key: string, value: T): Promise<void>;
}
interface DOState {
  storage: DOStorage;
}

export class QuotaGuardDO {
  private readonly state: DOState;
  private tracker: QuotaTracker | null = null;

  constructor(state: DOState) {
    this.state = state;
  }

  private async loadTracker(config: Partial<QuotaConfig>): Promise<QuotaTracker> {
    if (!this.tracker) {
      const savedStore = await this.state.storage.get<PersistedQuotaStore>("quota_store_v2");
      if (savedStore) {
        this.tracker = new QuotaTracker(config, savedStore);
      } else {
        const legacyDaily = await this.state.storage.get<DailyQuotaState>("daily");
        this.tracker = new QuotaTracker(config, legacyDaily);
      }
    }
    return this.tracker;
  }

  private async persist(tracker: QuotaTracker): Promise<void> {
    await this.state.storage.put("quota_store_v2", tracker.exportStore());
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const config = (body.config ?? {}) as Partial<QuotaConfig>;
    const tracker = await this.loadTracker(config);

    const tier: SpeakingUserTier =
      body.tier === "owner" || body.tier === "beta" ? body.tier : "public";

    if (url.pathname === "/status") {
      const snapshot = tracker.getSnapshot(
        String(body.userId ?? ""),
        typeof body.nowMs === "number" ? body.nowMs : undefined,
        tier,
      );
      return Response.json(snapshot);
    }

    if (url.pathname === "/reserve") {
      const decision = tracker.reserve(
        String(body.userId ?? ""),
        Number(body.estimatedDurationSec ?? MAX_RECORDING_SECONDS),
        String(body.fingerprint ?? ""),
        typeof body.nowMs === "number" ? body.nowMs : undefined,
        tier,
      );
      await this.persist(tracker);
      return Response.json(decision);
    }

    if (url.pathname === "/settle") {
      const snapshot = tracker.settle({
        userId: String(body.userId ?? ""),
        reservedNeurons: Number(body.reservedNeurons ?? 0),
        actualDurationSec:
          typeof body.actualDurationSec === "number"
            ? body.actualDurationSec
            : undefined,
        reportedNeurons:
          typeof body.reportedNeurons === "number"
            ? body.reportedNeurons
            : undefined,
        inferenceInvoked: Boolean(body.inferenceInvoked),
        succeeded: Boolean(body.succeeded),
        nowMs: typeof body.nowMs === "number" ? body.nowMs : undefined,
        tier,
      });
      await this.persist(tracker);
      return Response.json(snapshot);
    }

    if (url.pathname === "/record-rejection") {
      tracker.recordValidationRejection(
        typeof body.nowMs === "number" ? body.nowMs : undefined,
      );
      await this.persist(tracker);
      return Response.json({ ok: true });
    }

    if (url.pathname === "/analytics") {
      const report = tracker.getAnalyticsReport(
        typeof body.nowMs === "number" ? body.nowMs : undefined,
      );
      return Response.json({ analytics: report });
    }

    if (url.pathname === "/controls") {
      const incoming = (body.controls ?? {}) as Partial<SpeakingRuntimeControls>;
      const updated = tracker.updateControls(
        incoming,
        typeof body.nowMs === "number" ? body.nowMs : undefined,
      );
      await this.persist(tracker);
      return Response.json({ controls: updated, analytics: tracker.getAnalyticsReport() });
    }

    return new Response("Not found", { status: 404 });
  }
}
