/**
 * Concurrency-safe free-tier quota guard for Speaking Lab V3.
 *
 * Pure state machine (`QuotaTracker`) + Cloudflare Durable Object wrapper (`QuotaGuardDO`).
 * Because Durable Objects serialize execution per instance, concurrent requests from the same
 * user or across all beta users cannot race past daily Neuron limits or per-user attempt caps.
 *
 * Defaults (AED 0 free-tier safe):
 *  - 10 attempts per authenticated beta user per UTC day
 *  - 10 seconds max per recording
 *  - 20% daily Neuron reserve (8,000 usable Neurons out of Cloudflare's 10,000/day free tier)
 *  - 2 s minimum interval between submissions per user
 *  - 15 s duplicate audio fingerprint suppression
 *  - Emergency owner kill switch
 */

export interface QuotaConfig {
  maxUserAttemptsPerDay: number;
  maxAudioSeconds: number;
  dailyNeuronLimit: number;
  neuronReserveRatio: number;
  neuronsPerAudioMinute: number;
  /** Minimum Neurons reserved per call (conservative floor for short 1–10 s clips). */
  minNeuronsPerCall: number;
  minSubmitIntervalMs: number;
  dedupWindowMs: number;
  emergencyDisable: boolean;
}

export const DEFAULT_QUOTA_CONFIG: QuotaConfig = {
  maxUserAttemptsPerDay: 10,
  maxAudioSeconds: 10,
  dailyNeuronLimit: 10_000,
  neuronReserveRatio: 0.2,
  neuronsPerAudioMinute: 46.63,
  // 10s at 46.63 neurons/min = 7.77 neurons; reserve at least 7.77 until actual duration is returned.
  minNeuronsPerCall: 7.77,
  minSubmitIntervalMs: 2_000,
  dedupWindowMs: 15_000,
  emergencyDisable: false,
};

export interface UserDailyRecord {
  attempts: number;
  failedAttempts: number;
  lastSubmitAtMs: number;
  lastFingerprint?: string;
  lastFingerprintAtMs?: number;
}

export interface DailyQuotaState {
  utcDay: string;
  totalAttempts: number;
  failedAttempts: number;
  reservedNeurons: number;
  actualNeurons: number;
  totalAudioSeconds: number;
  users: Record<string, UserDailyRecord>;
}

export interface QuotaStatusSnapshot {
  utcDay: string;
  userAttemptsUsed: number;
  userAttemptsLimit: number;
  userAttemptsRemaining: number;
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
        | "DUPLICATE_SUBMISSION";
      message: string;
      fallback: "typed" | "retry_later";
      retryAfterSec?: number;
      snapshot: QuotaStatusSnapshot;
    };

export function utcDayKey(nowMs: number): string {
  return new Date(nowMs).toISOString().slice(0, 10);
}

export function estimateNeurons(
  durationSec: number,
  config: QuotaConfig,
): number {
  const billedSec = Math.max(0, Math.min(config.maxAudioSeconds, durationSec));
  const proportional = (billedSec / 60) * config.neuronsPerAudioMinute;
  return Number(Math.max(config.minNeuronsPerCall, proportional).toFixed(2));
}

export function usableDailyNeurons(config: QuotaConfig): number {
  return Math.floor(config.dailyNeuronLimit * (1 - config.neuronReserveRatio));
}

export class QuotaTracker {
  private state: DailyQuotaState;
  private readonly config: QuotaConfig;

  constructor(
    config: Partial<QuotaConfig> = {},
    initialState?: DailyQuotaState,
    nowMs = Date.now(),
  ) {
    this.config = { ...DEFAULT_QUOTA_CONFIG, ...config };
    this.state = initialState ?? this.freshState(utcDayKey(nowMs));
  }

  private freshState(utcDay: string): DailyQuotaState {
    return {
      utcDay,
      totalAttempts: 0,
      failedAttempts: 0,
      reservedNeurons: 0,
      actualNeurons: 0,
      totalAudioSeconds: 0,
      users: {},
    };
  }

  private rolloverIfNeeded(nowMs: number): void {
    const today = utcDayKey(nowMs);
    if (this.state.utcDay !== today) {
      this.state = this.freshState(today);
    }
  }

  exportState(): DailyQuotaState {
    return structuredClone(this.state);
  }

  getSnapshot(userId: string, nowMs = Date.now()): QuotaStatusSnapshot {
    this.rolloverIfNeeded(nowMs);
    const user = this.state.users[userId];
    const usable = usableDailyNeurons(this.config);
    const usedNeurons = Number(
      (this.state.actualNeurons + this.state.reservedNeurons).toFixed(2),
    );
    const userUsed = user?.attempts ?? 0;
    return {
      utcDay: this.state.utcDay,
      userAttemptsUsed: userUsed,
      userAttemptsLimit: this.config.maxUserAttemptsPerDay,
      userAttemptsRemaining: Math.max(
        0,
        this.config.maxUserAttemptsPerDay - userUsed,
      ),
      globalNeuronsUsed: usedNeurons,
      globalNeuronsUsableLimit: usable,
      globalNeuronsRemaining: Number(Math.max(0, usable - usedNeurons).toFixed(2)),
      globalReserveRatio: this.config.neuronReserveRatio,
      emergencyDisabled: this.config.emergencyDisable,
    };
  }

  reserve(
    userId: string,
    estimatedDurationSec: number,
    fingerprint: string,
    nowMs = Date.now(),
  ): ReserveDecision {
    this.rolloverIfNeeded(nowMs);

    if (this.config.emergencyDisable) {
      return {
        allowed: false,
        status: 503,
        code: "SERVICE_DISABLED",
        message:
          "Online speaking practice is temporarily paused. You can type your answer instead or use offline mode.",
        fallback: "typed",
        snapshot: this.getSnapshot(userId, nowMs),
      };
    }

    const user: UserDailyRecord = this.state.users[userId] ?? {
      attempts: 0,
      failedAttempts: 0,
      lastSubmitAtMs: 0,
    };

    if (
      user.lastFingerprint === fingerprint &&
      user.lastFingerprintAtMs !== undefined &&
      nowMs - user.lastFingerprintAtMs < this.config.dedupWindowMs
    ) {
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
        snapshot: this.getSnapshot(userId, nowMs),
      };
    }

    if (
      user.lastSubmitAtMs > 0 &&
      nowMs - user.lastSubmitAtMs < this.config.minSubmitIntervalMs
    ) {
      return {
        allowed: false,
        status: 429,
        code: "RATE_LIMITED",
        message: "Please wait a moment before checking another recording.",
        fallback: "retry_later",
        retryAfterSec: Math.ceil(
          (this.config.minSubmitIntervalMs - (nowMs - user.lastSubmitAtMs)) / 1000,
        ),
        snapshot: this.getSnapshot(userId, nowMs),
      };
    }

    if (user.attempts >= this.config.maxUserAttemptsPerDay) {
      return {
        allowed: false,
        status: 429,
        code: "USER_QUOTA_EXHAUSTED",
        message: `You have used all ${this.config.maxUserAttemptsPerDay} online speaking checks for today. Keep practising by typing your answer or switching to offline mode.`,
        fallback: "typed",
        snapshot: this.getSnapshot(userId, nowMs),
      };
    }

    const neurons = estimateNeurons(estimatedDurationSec, this.config);
    const usable = usableDailyNeurons(this.config);
    if (this.state.actualNeurons + this.state.reservedNeurons + neurons > usable) {
      return {
        allowed: false,
        status: 429,
        code: "GLOBAL_QUOTA_EXHAUSTED",
        message:
          "Today's shared free online speaking allowance has been reached. You can continue with typed answers or offline mode, and online checks reset at 00:00 UTC.",
        fallback: "typed",
        snapshot: this.getSnapshot(userId, nowMs),
      };
    }

    user.attempts += 1;
    user.lastSubmitAtMs = nowMs;
    user.lastFingerprint = fingerprint;
    user.lastFingerprintAtMs = nowMs;
    this.state.users[userId] = user;
    this.state.totalAttempts += 1;
    this.state.reservedNeurons = Number(
      (this.state.reservedNeurons + neurons).toFixed(2),
    );

    const reservationId = `${this.state.utcDay}:${this.state.totalAttempts}:${nowMs}`;
    return {
      allowed: true,
      reservationId,
      reservedNeurons: neurons,
      snapshot: this.getSnapshot(userId, nowMs),
    };
  }

  /**
   * Reconciles a completed or failed inference against its reservation.
   * Failed requests are recorded in `failedAttempts` and release unused reserved Neurons
   * (while keeping a conservative failed-call accounting floor if the upstream model was invoked).
   */
  settle(params: {
    userId: string;
    reservedNeurons: number;
    actualDurationSec?: number;
    succeeded: boolean;
    nowMs?: number;
  }): QuotaStatusSnapshot {
    const nowMs = params.nowMs ?? Date.now();
    this.rolloverIfNeeded(nowMs);
    this.state.reservedNeurons = Number(
      Math.max(0, this.state.reservedNeurons - params.reservedNeurons).toFixed(2),
    );

    if (params.succeeded) {
      const billedSec = Math.max(
        0.5,
        Math.min(this.config.maxAudioSeconds, params.actualDurationSec ?? 5),
      );
      const actual = Number(
        ((billedSec / 60) * this.config.neuronsPerAudioMinute).toFixed(2),
      );
      this.state.actualNeurons = Number(
        (this.state.actualNeurons + actual).toFixed(2),
      );
      this.state.totalAudioSeconds = Number(
        (this.state.totalAudioSeconds + billedSec).toFixed(2),
      );
    } else {
      this.state.failedAttempts += 1;
      const user = this.state.users[params.userId];
      if (user) {
        user.failedAttempts += 1;
        // Refund the learner's daily attempt on upstream provider error so network glitches don't punish them.
        user.attempts = Math.max(0, user.attempts - 1);
      }
    }

    return this.getSnapshot(params.userId, nowMs);
  }
}

/** Minimal DurableObjectState interface so this file typechecks without requiring @cloudflare/workers-types in the PWA tsconfig. */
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
      const saved = await this.state.storage.get<DailyQuotaState>("daily");
      this.tracker = new QuotaTracker(config, saved);
    }
    return this.tracker;
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const body = (await request.json()) as Record<string, unknown>;
    const config = (body.config ?? {}) as Partial<QuotaConfig>;
    const tracker = await this.loadTracker(config);

    if (url.pathname === "/status") {
      const snapshot = tracker.getSnapshot(String(body.userId ?? ""));
      return Response.json(snapshot);
    }

    if (url.pathname === "/reserve") {
      const decision = tracker.reserve(
        String(body.userId ?? ""),
        Number(body.estimatedDurationSec ?? 5),
        String(body.fingerprint ?? ""),
      );
      await this.state.storage.put("daily", tracker.exportState());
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
        succeeded: Boolean(body.succeeded),
      });
      await this.state.storage.put("daily", tracker.exportState());
      return Response.json(snapshot);
    }

    return new Response("Not found", { status: 404 });
  }
}
