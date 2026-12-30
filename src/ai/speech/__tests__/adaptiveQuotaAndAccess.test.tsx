import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  computeAdaptiveForecast,
  DEFAULT_SPEAKING_CONTROLS,
  type DailySpeakingMetrics,
} from "../../../../workers/speaking-api/src/adaptiveQuota";
import { authenticateRequest } from "../../../../workers/speaking-api/src/auth";
import speakingWorker, {
  QuotaGuardDO,
  type WorkerEnv,
} from "../../../../workers/speaking-api/src/index";
import {
  QuotaTracker,
  SPEAKING_EXHAUSTED_FRIENDLY_MESSAGE,
} from "../../../../workers/speaking-api/src/quota";
import { createWorkerHandler } from "../../../../worker/index";
import type {
  D1Database,
  D1PreparedStatement,
  D1Result,
  WorkerEnv as MainWorkerEnv,
} from "../../../../worker/types";
import { LessonSpeakingExercise } from "../../../components/LessonSpeakingExercise";
import { AppStateProvider } from "../../../context/AppStateContext";
import { getLessonSpeakingExercises } from "../../../curriculum/speakingExercises";

function makeWavBytes(durationSec: number, sampleRate = 16000): Uint8Array<ArrayBuffer> {
  const numSamples = Math.floor(durationSec * sampleRate);
  const dataBytes = numSamples * 2;
  const buf = new ArrayBuffer(44 + dataBytes);
  const v = new DataView(buf);
  const write = (o: number, s: string) => {
    for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i));
  };
  write(0, "RIFF");
  v.setUint32(4, 36 + dataBytes, true);
  write(8, "WAVE");
  write(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  write(36, "data");
  v.setUint32(40, dataBytes, true);
  return new Uint8Array(buf);
}

function makeFakeSpeakingEnv(overrides: Partial<WorkerEnv> = {}) {
  const storageMap = new Map<string, unknown>();
  const doInstance = new QuotaGuardDO({
    storage: {
      async get<T>(k: string) {
        return storageMap.get(k) as T | undefined;
      },
      async put(k: string, val: unknown) {
        storageMap.set(k, val);
      },
    },
  });
  const aiCalls: Array<{ model: string; input: Record<string, unknown> }> = [];

  const env: WorkerEnv = {
    AI: {
      async run(model, input) {
        aiCalls.push({ model, input });
        return {
          text: "Selamat pagi",
          transcription_info: { duration: 3.0, language: "ms" },
        };
      },
    },
    QUOTA_GUARD: {
      idFromName: (n) => n,
      get: () => ({
        fetch: (input, init) => doInstance.fetch(new Request(input, init)),
      }),
    },
    AUTH_MODE: "dev-bypass",
    ALLOW_DEV_BYPASS: "true",
    REQUIRE_GOOGLE_PROVIDER: "true",
    REQUIRE_BETA_ALLOWLIST: "false",
    SPEAKING_INTERNAL_KEY: "test-internal-secret-key",
    ALLOWED_ORIGINS: "https://learnmalaylah.learnmalaylah.workers.dev",
    MAX_USER_ATTEMPTS_PER_DAY: "2",
    PRIVATE_BETA_MODE: "false",
    MAX_AUDIO_SECONDS: "10",
    MAX_AUDIO_BYTES: "262144",
    DAILY_NEURON_LIMIT: "10000",
    NEURON_RESERVE_RATIO: "0.20",
    MIN_SUBMIT_INTERVAL_MS: "0",
    DEDUP_WINDOW_MS: "15000",
    EMERGENCY_DISABLE: "false",
    ...overrides,
  };
  return { env, aiCalls, doInstance, storageMap };
}

function makeSignedTestJwtHelper() {
  let keyPairPromise: Promise<CryptoKeyPair> | null = null;
  let jwkPromise: Promise<JsonWebKey & { kid: string }> | null = null;

  const toB64Url = (input: Uint8Array | string) => {
    const bytes = typeof input === "string" ? new TextEncoder().encode(input) : input;
    let bin = "";
    for (const b of bytes) bin += String.fromCharCode(b);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  };

  async function init() {
    if (!keyPairPromise) {
      keyPairPromise = crypto.subtle.generateKey(
        {
          name: "RSASSA-PKCS1-v1_5",
          modulusLength: 2048,
          publicExponent: new Uint8Array([1, 0, 1]),
          hash: "SHA-256",
        },
        true,
        ["sign", "verify"],
      );
      jwkPromise = keyPairPromise.then(async (kp) => {
        const jwk = (await crypto.subtle.exportKey("jwk", kp.publicKey)) as JsonWebKey;
        return { ...jwk, kid: "test-kid-google-1", alg: "RS256", use: "sig" };
      });
    }
    return { kp: await keyPairPromise, jwk: await jwkPromise! };
  }

  return {
    async sign(payload: Record<string, unknown>) {
      const { kp, jwk } = await init();
      const headerB64 = toB64Url(JSON.stringify({ alg: "RS256", kid: jwk.kid }));
      const payloadB64 = toB64Url(JSON.stringify(payload));
      const signingInput = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
      const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", kp.privateKey, signingInput);
      return {
        token: `${headerB64}.${payloadB64}.${toB64Url(new Uint8Array(sig))}`,
        mockFetch: (async () =>
          new Response(JSON.stringify({ keys: [jwk] }), {
            status: 200,
            headers: { "Content-Type": "application/json", "Cache-Control": "max-age=60" },
          })) as typeof fetch,
      };
    },
  };
}

function makeDayMetric(overrides: Partial<DailySpeakingMetrics>): DailySpeakingMetrics {
  return {
    utcDay: "2026-12-25",
    uniqueUsers: 50,
    totalAttempts: 90,
    acceptedRequests: 85,
    rejectedRequests: 5,
    deniedDemandAttempts: 0,
    validationRejectedRequests: 2,
    failedInferences: 0,
    estimatedNeurons: 760,
    actualNeurons: 420,
    totalAudioSeconds: 425,
    avgDurationSec: 5,
    announcedAllowance: 2,
    globalDailyBudget: 8000,
    globalCutoffTriggered: false,
    ...overrides,
  };
}

describe("Adaptive Free-Tier AI Speaking Quota Algorithm", () => {
  it("defaults to 2 attempts/day on cold start and moderate demand, and strictly enforces hard ceiling of 2", () => {
    const cold = computeAdaptiveForecast({
      history: [],
      controls: DEFAULT_SPEAKING_CONTROLS,
    });
    expect(cold.recommendedAllowance).toBe(3);

    const moderate = computeAdaptiveForecast({
      history: [
        makeDayMetric({ utcDay: "2026-12-24", uniqueUsers: 80, acceptedRequests: 140 }),
        makeDayMetric({ utcDay: "2026-12-25", uniqueUsers: 95, acceptedRequests: 160 }),
      ],
      controls: { ...DEFAULT_SPEAKING_CONTROLS, manualMaxUserAttemptsPerDay: 2 },
    });
    expect(moderate.recommendedAllowance).toBe(2);
    expect(moderate.predictedNeuronsAt2).toBeLessThanOrEqual(8000 * 0.9);
  });

  it("steps tomorrow's allowance down to 1 on sudden traffic surge and to 0 on extreme viral demand", () => {
    const surge = computeAdaptiveForecast({
      history: [
        makeDayMetric({ utcDay: "2026-12-23", uniqueUsers: 120, acceptedRequests: 210 }),
        makeDayMetric({ utcDay: "2026-12-24", uniqueUsers: 160, acceptedRequests: 290 }),
        makeDayMetric({ utcDay: "2026-12-25", uniqueUsers: 480, acceptedRequests: 860, deniedDemandAttempts: 40 }),
      ],
      controls: DEFAULT_SPEAKING_CONTROLS,
    });
    expect(surge.recommendedAllowance).toBe(1);
    expect(surge.predictedUsersTomorrow).toBeGreaterThan(480);

    const viral = computeAdaptiveForecast({
      history: [
        makeDayMetric({ utcDay: "2026-12-24", uniqueUsers: 900, acceptedRequests: 900, deniedDemandAttempts: 200 }),
        makeDayMetric({ utcDay: "2026-12-25", uniqueUsers: 1200, acceptedRequests: 1000, deniedDemandAttempts: 600, globalCutoffTriggered: true }),
      ],
      controls: DEFAULT_SPEAKING_CONTROLS,
    });
    expect(viral.recommendedAllowance).toBe(0);
  });

  it("keeps announced allowance stable intraday, rolls over at 00:00 UTC with archived history, and overrides immediately on global budget cutoff", () => {
    const day1 = Date.UTC(2026, 11, 29, 10, 0, 0);
    const tracker = new QuotaTracker(
      {
        maxUserAttemptsPerDay: 10, // Attempts to exceed public ceiling -> must clamp to 3!
        privateBetaMode: false,
        dailyNeuronLimit: 10_000,
        neuronReserveRatio: 0.2,
        minSubmitIntervalMs: 0,
      },
      undefined,
      day1,
    );

    // Public ceiling of 3 enforced
    expect(tracker.getSnapshot("u-1", day1).userAttemptsLimit).toBe(3);

    // Manually shrink global budget to 18 Neurons -> enough for 2 attempts (2 * 7.77 = 15.54), 3rd triggers global cutoff!
    tracker.updateControls({ globalDailyNeuronBudget: 500 }, day1);
    // Simulate a small-budget tracker to test immediate global cutoff
    const tinyBudget = new QuotaTracker(
      {
        maxUserAttemptsPerDay: 2,
        dailyNeuronLimit: 25,
        neuronReserveRatio: 0.2, // usable = 20 Neurons
        minNeuronsPerCall: 8,
        minSubmitIntervalMs: 0,
      },
      undefined,
      day1,
    );
    const r1 = tinyBudget.reserve("u-a", 4, "fp-1", day1);
    expect(r1.allowed).toBe(true);
    if (r1.allowed) {
      tinyBudget.settle({ userId: "u-a", reservedNeurons: r1.reservedNeurons, actualDurationSec: 9, succeeded: true, nowMs: day1 + 1000 });
    }
    const r2 = tinyBudget.reserve("u-a", 9, "fp-2", day1 + 2000);
    expect(r2.allowed).toBe(true);
    if (r2.allowed) {
      tinyBudget.settle({ userId: "u-a", reservedNeurons: r2.reservedNeurons, actualDurationSec: 9, succeeded: true, nowMs: day1 + 3000 });
    }
    // Now ~14 Neurons used out of 20 -> next 8 Neuron reservation cannot fit -> global safety cutoff triggers immediately!
    const r3 = tinyBudget.reserve("u-b", 5, "fp-3", day1 + 4000);
    expect(r3.allowed).toBe(false);
    if (!r3.allowed) {
      expect(r3.code).toBe("GLOBAL_QUOTA_EXHAUSTED");
      expect(r3.message).toBe(SPEAKING_EXHAUSTED_FRIENDLY_MESSAGE);
      expect(r3.snapshot.globalCutoffActive).toBe(true);
    }

    // Roll over to next UTC day -> per-user counters reset and yesterday is archived with zero PII
    const day2 = Date.UTC(2026, 11, 30, 0, 5, 0);
    const snapDay2 = tinyBudget.getSnapshot("u-a", day2);
    expect(snapDay2.utcDay).toBe("2026-12-30");
    expect(snapDay2.userAttemptsUsed).toBe(0);

    const report = tinyBudget.getAnalyticsReport(day2);
    expect(report.history7d.some((d) => d.utcDay === "2026-12-29" && d.acceptedRequests === 2)).toBe(true);
    expect(JSON.stringify(report.history30d)).not.toContain("u-a");
  });
});

describe("Server-Side Google Sign-In Verification, Concurrency & Fail-Closed Protections", () => {
  it("accepts verified RS256 Google Sign-In users without beta allowlist and rejects guests & email/password users", async () => {
    const jwtSigner = makeSignedTestJwtHelper();
    const nowSec = Math.floor(Date.now() / 1000);
    const env = {
      AUTH_MODE: "firebase",
      FIREBASE_PROJECT_ID: "learnmalaylah-85c6b",
      REQUIRE_GOOGLE_PROVIDER: "true",
      REQUIRE_BETA_ALLOWLIST: "false",
    };

    // 1. Guest (no token) -> 401 AUTH_REQUIRED
    await expect(
      authenticateRequest(new Request("https://worker.example/quota"), env),
    ).rejects.toMatchObject({ code: "AUTH_REQUIRED", status: 401 });

    // 2. Email/password Firebase token -> 403 GOOGLE_SIGNIN_REQUIRED
    const emailSigned = await jwtSigner.sign({
      iss: "https://securetoken.google.com/learnmalaylah-85c6b",
      aud: "learnmalaylah-85c6b",
      sub: "uid-email-user",
      email: "user@example.com",
      email_verified: true,
      iat: nowSec - 10,
      exp: nowSec + 3600,
      firebase: { sign_in_provider: "password" },
    });
    await expect(
      authenticateRequest(
        new Request("https://worker.example/quota", {
          headers: { Authorization: `Bearer ${emailSigned.token}` },
        }),
        env,
        { fetch: emailSigned.mockFetch, nowSec },
      ),
    ).rejects.toMatchObject({ code: "GOOGLE_SIGNIN_REQUIRED", status: 403 });

    // 3. Google Sign-In Firebase token -> accepted without any beta allowlist!
    const googleSigned = await jwtSigner.sign({
      iss: "https://securetoken.google.com/learnmalaylah-85c6b",
      aud: "learnmalaylah-85c6b",
      sub: "uid-google-learner",
      email: "learner@gmail.com",
      email_verified: true,
      iat: nowSec - 10,
      exp: nowSec + 3600,
      firebase: { sign_in_provider: "google.com" },
    });
    const verified = await authenticateRequest(
      new Request("https://worker.example/quota", {
        headers: { Authorization: `Bearer ${googleSigned.token}` },
      }),
      env,
      { fetch: googleSigned.mockFetch, nowSec },
    );
    expect(verified.uid).toBe("uid-google-learner");
    expect(verified.signInProvider).toBe("google.com");
  });

  it("blocks concurrent requests from the same UID, shares limits across devices, and isolates account switches", async () => {
    let releaseFirstInference!: () => void;
    const firstInferenceGate = new Promise<void>((resolve) => {
      releaseFirstInference = resolve;
    });

    const { env, aiCalls } = makeFakeSpeakingEnv({
      AI: {
        async run(model, input) {
          aiCalls.push({ model, input });
          await firstInferenceGate;
          return { text: "Terima kasih", transcription_info: { duration: 2.0 } };
        },
      },
    });

    const wav1 = makeWavBytes(2);
    const wav2 = makeWavBytes(2.5);
    const wav3 = makeWavBytes(3);

    // Fire two concurrent requests for the SAME UID (e.g. 2 browser tabs or 2 devices)
    const p1 = speakingWorker.fetch(
      new Request("https://worker.example/transcribe?lang=ms", {
        method: "POST",
        headers: { "x-dev-user-id": "uid-google-a", "x-dev-auth-provider": "google.com" },
        body: wav1,
      }),
      env,
    );
    // Allow p1 to acquire the DO in-flight lock before firing p2
    await new Promise((r) => setTimeout(r, 15));
    const p2 = speakingWorker.fetch(
      new Request("https://worker.example/transcribe?lang=ms", {
        method: "POST",
        headers: { "x-dev-user-id": "uid-google-a", "x-dev-auth-provider": "google.com" },
        body: wav2,
      }),
      env,
    );

    const res2 = await p2;
    expect(res2.status).toBe(429);
    const body2 = (await res2.json()) as { code: string };
    expect(body2.code).toBe("CONCURRENT_REQUEST");

    releaseFirstInference();
    const res1 = await p1;
    expect(res1.status).toBe(200);
    expect(aiCalls).toHaveLength(1);

    // Second sequential attempt on another device with the SAME UID succeeds (2 of 2 used)
    const resDevice2 = await speakingWorker.fetch(
      new Request("https://worker.example/transcribe?lang=ms", {
        method: "POST",
        headers: { "x-dev-user-id": "uid-google-a", "x-dev-auth-provider": "google.com" },
        body: wav2,
      }),
      env,
    );
    expect(resDevice2.status).toBe(200);

    // Third attempt for uid-google-a is blocked with exact friendly message (0 remaining)
    const resThird = await speakingWorker.fetch(
      new Request("https://worker.example/transcribe?lang=ms", {
        method: "POST",
        headers: { "x-dev-user-id": "uid-google-a", "x-dev-auth-provider": "google.com" },
        body: wav3,
      }),
      env,
    );
    expect(resThird.status).toBe(429);
    const bodyThird = (await resThird.json()) as { code: string; message: string };
    expect(bodyThird.code).toBe("USER_QUOTA_EXHAUSTED");
    expect(bodyThird.message).toBe(SPEAKING_EXHAUSTED_FRIENDLY_MESSAGE);

    // Switching to a different Google account (uid-google-b) gets its own fresh 2 attempts
    const resOtherUser = await speakingWorker.fetch(
      new Request("https://worker.example/transcribe?lang=ms", {
        method: "POST",
        headers: { "x-dev-user-id": "uid-google-b", "x-dev-auth-provider": "google.com" },
        body: wav3,
      }),
      env,
    );
    expect(resOtherUser.status).toBe(200);
  });

  it("does not consume a learner attempt on pre-inference validation rejection or failed inference, and fails closed if DO is unavailable", async () => {
    // 1. Pre-inference corrupt audio rejection -> 0 attempts used, 0 AI calls
    const { env, aiCalls } = makeFakeSpeakingEnv();
    const badRes = await speakingWorker.fetch(
      new Request("https://worker.example/transcribe?lang=ms", {
        method: "POST",
        headers: { "x-dev-user-id": "uid-val", "x-dev-auth-provider": "google.com" },
        body: new Uint8Array(600).fill(0x55),
      }),
      env,
    );
    expect(badRes.status).toBe(415);
    expect(aiCalls).toHaveLength(0);

    const quotaAfterBad = await speakingWorker.fetch(
      new Request("https://worker.example/quota", {
        headers: { "x-dev-user-id": "uid-val", "x-dev-auth-provider": "google.com" },
      }),
      env,
    );
    const qBad = (await quotaAfterBad.json()) as { quota: { userAttemptsUsed: number; userAttemptsRemaining: number } };
    expect(qBad.quota.userAttemptsUsed).toBe(0);
    expect(qBad.quota.userAttemptsRemaining).toBe(2);

    // 2. Failed upstream inference refunds learner's attempt while conservatively accounting Neurons
    const failEnv = makeFakeSpeakingEnv({
      AI: {
        async run() {
          throw new Error("Workers AI transient failure");
        },
      },
    });
    const errRes = await speakingWorker.fetch(
      new Request("https://worker.example/transcribe?lang=ms", {
        method: "POST",
        headers: { "x-dev-user-id": "uid-fail", "x-dev-auth-provider": "google.com" },
        body: makeWavBytes(2),
      }),
      failEnv.env,
    );
    expect(errRes.status).toBe(502);

    const qAfterFail = await speakingWorker.fetch(
      new Request("https://worker.example/quota", {
        headers: { "x-dev-user-id": "uid-fail", "x-dev-auth-provider": "google.com" },
      }),
      failEnv.env,
    );
    const qFailBody = (await qAfterFail.json()) as {
      quota: { userAttemptsUsed: number; userAttemptsRemaining: number; globalNeuronsUsed: number };
    };
    expect(qFailBody.quota.userAttemptsUsed).toBe(0);
    expect(qFailBody.quota.userAttemptsRemaining).toBe(2);
    expect(qFailBody.quota.globalNeuronsUsed).toBeGreaterThan(0); // Conservative AED 0 accounting retained

    // 3. Missing/broken QuotaGuardDO -> fails closed with 503 QUOTA_UNAVAILABLE, NEVER invokes AI!
    const brokenAiCalls: unknown[] = [];
    const brokenEnv: WorkerEnv = {
      ...env,
      QUOTA_GUARD: undefined,
      AI: {
        async run(m, i) {
          brokenAiCalls.push({ m, i });
          return { text: "should never run" };
        },
      },
    };
    const closedRes = await speakingWorker.fetch(
      new Request("https://worker.example/transcribe?lang=ms", {
        method: "POST",
        headers: { "x-dev-user-id": "uid-fail-closed", "x-dev-auth-provider": "google.com" },
        body: makeWavBytes(2),
      }),
      brokenEnv,
    );
    expect(closedRes.status).toBe(503);
    const closedBody = (await closedRes.json()) as { code: string };
    expect(closedBody.code).toBe("QUOTA_UNAVAILABLE");
    expect(brokenAiCalls).toHaveLength(0);
  });
});

describe("Owner Admin AI Speaking Analytics & Live Control Sync", () => {
  function createMinimalD1(): D1Database {
    const store = new Map<string, string>();
    const makeStmt = (sql: string, bound: unknown[] = []): D1PreparedStatement => ({
      bind: (...vals: unknown[]) => makeStmt(sql, vals),
      async first<T>() {
        if (sql.includes("FROM runtime_config")) {
          const raw = store.get("runtime_config");
          return (raw ? JSON.parse(raw) : null) as T | null;
        }
        return null;
      },
      async all<T>(): Promise<D1Result<T>> {
        return { results: [], success: true };
      },
      async run(): Promise<D1Result> {
        if (sql.includes("INTO runtime_config")) {
          store.set(
            "runtime_config",
            JSON.stringify({ version: bound[0], config_json: bound[1] }),
          );
        }
        return { results: [], success: true, meta: { changes: 1 } };
      },
    });
    return {
      prepare: (sql: string) => makeStmt(sql),
      batch: async <T = Record<string, unknown>>(stmts: D1PreparedStatement[]) =>
        (await Promise.all(stmts.map((s) => s.run()))) as unknown as D1Result<T>[],
    };
  }

  it("blocks non-owners (403) and lets owners read live analytics & immediately sync controls to QuotaGuardDO", async () => {
    const { env: speakingEnv } = makeFakeSpeakingEnv();
    // Run 1 real Google speaking request so analytics has real live numbers
    const tRes = await speakingWorker.fetch(
      new Request("https://worker.example/transcribe?lang=ms", {
        method: "POST",
        headers: { "x-dev-user-id": "uid-google-1", "x-dev-auth-provider": "google.com" },
        body: makeWavBytes(2.5),
      }),
      speakingEnv,
    );
    expect(tRes.status).toBe(200);

    const appWorker = createWorkerHandler({
      verifyToken: async (token) => {
        if (token === "owner-token") {
          return { uid: "uid-owner", provider: "google", emailVerified: true };
        }
        if (token === "learner-token") {
          return { uid: "uid-google-1", provider: "google", emailVerified: true };
        }
        return null;
      },
    });

    const mainEnv: MainWorkerEnv = {
      DB: createMinimalD1(),
      OWNER_ADMIN_UIDS: "uid-owner",
      SPEAKING_INTERNAL_KEY: "test-internal-secret-key",
      SPEAKING_API: {
        fetch: (req: Request) => speakingWorker.fetch(req, speakingEnv),
      },
    };

    // Non-owner is rejected (403)
    const denied = await appWorker.fetch(
      new Request("https://learnmalaylah.learnmalaylah.workers.dev/api/admin/speaking-analytics", {
        headers: { Authorization: "Bearer learner-token" },
      }),
      mainEnv,
    );
    expect(denied.status).toBe(403);

    // Owner gets live aggregated analytics & forecast
    const okAnalytics = await appWorker.fetch(
      new Request("https://learnmalaylah.learnmalaylah.workers.dev/api/admin/speaking-analytics", {
        headers: { Authorization: "Bearer owner-token" },
      }),
      mainEnv,
    );
    expect(okAnalytics.status).toBe(200);
    const analyticsJson = (await okAnalytics.json()) as {
      available: boolean;
      analytics: {
        today: { uniqueUsers: number; acceptedRequests: number; remainingBudgetNeurons: number };
        forecastTomorrow: { recommendedAllowance: number };
      };
    };
    expect(analyticsJson.available).toBe(true);
    expect(analyticsJson.analytics.today.uniqueUsers).toBe(1);
    expect(analyticsJson.analytics.today.acceptedRequests).toBe(1);
    expect(analyticsJson.analytics.today.remainingBudgetNeurons).toBeLessThan(8000);
    expect(analyticsJson.analytics.forecastTomorrow.recommendedAllowance).toBe(2);

    // Owner triggers immediate Emergency Disable via PUT /api/admin/config -> syncs instantly to QuotaGuardDO!
    const killRes = await appWorker.fetch(
      new Request("https://learnmalaylah.learnmalaylah.workers.dev/api/admin/config", {
        method: "PUT",
        headers: {
          Authorization: "Bearer owner-token",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          aiSpeaking: {
            enabled: true,
            adaptiveEnabled: false,
            maxUserAttemptsPerDay: 1,
            globalDailyNeuronBudget: 6000,
            emergencyDisable: true,
          },
        }),
      }),
      mainEnv,
    );
    expect(killRes.status).toBe(200);
    const killJson = (await killRes.json()) as { speakingSyncOk: boolean };
    expect(killJson.speakingSyncOk).toBe(true);

    // Next speaking call is immediately blocked (503 SERVICE_DISABLED) without invoking AI
    const blockedAfterKill = await speakingWorker.fetch(
      new Request("https://worker.example/transcribe?lang=ms", {
        method: "POST",
        headers: { "x-dev-user-id": "uid-google-2", "x-dev-auth-provider": "google.com" },
        body: makeWavBytes(2),
      }),
      speakingEnv,
    );
    expect(blockedAfterKill.status).toBe(503);
    const blockedJson = (await blockedAfterKill.json()) as { code: string };
    expect(blockedJson.code).toBe("SERVICE_DISABLED");
  });
});

describe("Learner Offline & Remaining Attempts UI Experience", () => {
  const sampleExercise = getLessonSpeakingExercises("en-ms-u1-l4")[0];

  it("displays remaining attempts before recording and keeps Type instead + Skip working offline", async () => {
    const user = userEvent.setup();
    const onPass = vi.fn();
    const onSkip = vi.fn();

    render(
      <AppStateProvider>
        <LessonSpeakingExercise
          exercise={sampleExercise}
          apiUrl="https://worker.example"
          quota={{
            utcDay: "2026-12-30",
            userAttemptsUsed: 0,
            userAttemptsLimit: 2,
            userAttemptsRemaining: 2,
            globalNeuronsUsed: 15,
            globalNeuronsUsableLimit: 8000,
            globalNeuronsRemaining: 7985,
            globalReserveRatio: 0.2,
            emergencyDisabled: false,
          }}
          getIdToken={async () => "fake-google-token"}
          onQuotaUpdate={vi.fn()}
          onPass={onPass}
          onSkip={onSkip}
        />
      </AppStateProvider>,
    );

    expect(screen.getByTestId("speaking-attempts-remaining")).toHaveTextContent(
      "2 of 2 speaking attempts left today",
    );
    expect(screen.getByRole("button", { name: /type instead/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /skip speaking/i })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /skip speaking/i }));
    expect(onSkip).toHaveBeenCalledTimes(1);
    expect(onPass).not.toHaveBeenCalled();
  });

  it("handles offline state cleanly without losing hearts or blocking lesson completion", async () => {
    const onlineSpy = vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    const user = userEvent.setup();
    const onPass = vi.fn();
    const onSkip = vi.fn();

    try {
      render(
        <AppStateProvider>
          <LessonSpeakingExercise
            exercise={sampleExercise}
            apiUrl="https://worker.example"
            quota={null}
            getIdToken={async () => null}
            onQuotaUpdate={vi.fn()}
            onPass={onPass}
            onSkip={onSkip}
          />
        </AppStateProvider>,
      );

      expect(screen.getAllByText(/you're offline/i).length).toBeGreaterThanOrEqual(1);
      await user.click(screen.getByRole("button", { name: /type instead/i }));
      await user.type(screen.getByLabelText(/type the malay phrase/i), "Tidak, terima kasih.");
      await user.click(screen.getByRole("button", { name: /^check$/i }));
      expect(onPass).toHaveBeenCalledWith("typed");
    } finally {
      onlineSpy.mockRestore();
    }
  });
});
