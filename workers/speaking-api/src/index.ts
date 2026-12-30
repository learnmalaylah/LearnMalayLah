/**
 * LearnMalayLah — Adaptive Free-Tier AI Speaking Worker
 *
 * Uses Cloudflare's native Workers AI binding (`env.AI`) with `@cf/openai/whisper-large-v3-turbo`.
 *
 * Security, AED 0 & Privacy Guarantees:
 *  - Requires verified Firebase RS256 ID token AND server-side `google.com` sign-in provider.
 *  - Guests and non-Google providers are rejected before inference.
 *  - Enforces concurrency-safe, adaptive daily per-user (hard max 2) and global Neuron caps
 *    (hard max 8,000/day = >= 20% reserve below Cloudflare's 10,000 free allocation) via `QuotaGuardDO`.
 *  - Fails closed (`503 QUOTA_UNAVAILABLE`) if quota tracking is unavailable.
 *  - Validates audio bytes, magic headers & duration (<= 10 s) BEFORE reserving any attempt or Neurons.
 *  - Never passes expected answer into `initial_prompt` (prevents biased false acceptance).
 *  - Never persists audio recordings or transcripts; never logs audio, transcripts, or PII.
 *  - Sets `Cache-Control: no-store, private` so PWA service workers and CDNs never cache responses.
 */

import {
  authenticateRequest,
  AuthError,
  isAuthorizedOwnerUid,
  resolveUserSpeakingTier,
  verifyFirebaseIdToken,
  verifyInternalServiceKey,
} from "./auth";
import {
  AudioValidationError,
  bytesToBase64,
  validateUploadedAudio,
} from "./audioValidation";
import {
  ABSOLUTE_MAX_USER_ATTEMPTS,
  DEFAULT_BETA_ATTEMPTS,
  DEFAULT_OWNER_ATTEMPTS,
  DEFAULT_QUOTA_CONFIG,
  MAX_BETA_ATTEMPTS,
  MAX_OWNER_ATTEMPTS,
  QuotaGuardDO,
  type QuotaConfig,
  type QuotaStatusSnapshot,
  type ReserveDecision,
  type SpeakingAnalyticsReport,
  type SpeakingRuntimeControls,
} from "./quota";

export { QuotaGuardDO };

export const WHISPER_MODEL = "@cf/openai/whisper-large-v3-turbo";

export interface WorkerEnv {
  AI: {
    run(
      model: string,
      input: Record<string, unknown>,
    ): Promise<{
      text?: string;
      word_count?: number;
      transcription_info?: { duration?: number; language?: string };
      usage?: { neurons?: number };
    }>;
  };
  QUOTA_GUARD?: {
    idFromName(name: string): unknown;
    get(id: unknown): { fetch(input: RequestInfo, init?: RequestInit): Promise<Response> };
  };
  MAX_USER_ATTEMPTS_PER_DAY?: string;
  BETA_USER_ATTEMPTS_PER_DAY?: string;
  OWNER_USER_ATTEMPTS_PER_DAY?: string;
  PRIVATE_BETA_MODE?: string;
  MAX_AUDIO_SECONDS?: string;
  MAX_AUDIO_BYTES?: string;
  MAX_COMPRESSED_AUDIO_BYTES?: string;
  DAILY_NEURON_LIMIT?: string;
  NEURON_RESERVE_RATIO?: string;
  NEURONS_PER_AUDIO_MINUTE?: string;
  MIN_NEURONS_PER_CALL?: string;
  MIN_SUBMIT_INTERVAL_MS?: string;
  DEDUP_WINDOW_MS?: string;
  EMERGENCY_DISABLE?: string;
  AUTH_MODE?: string;
  ALLOW_DEV_BYPASS?: string;
  FIREBASE_PROJECT_ID?: string;
  REQUIRE_GOOGLE_PROVIDER?: string;
  REQUIRE_BETA_ALLOWLIST?: string;
  BETA_TESTER_EMAILS?: string;
  BETA_TESTER_UIDS?: string;
  OWNER_ADMIN_UIDS?: string;
  SPEAKING_INTERNAL_KEY?: string;
  ALLOWED_ORIGINS?: string;
}

class QuotaUnavailableError extends Error {
  constructor(message = "Quota tracking is temporarily unavailable.") {
    super(message);
    this.name = "QuotaUnavailableError";
  }
}

function parseQuotaConfig(env: WorkerEnv): QuotaConfig {
  const rawMaxUser = Number(
    env.MAX_USER_ATTEMPTS_PER_DAY ?? DEFAULT_QUOTA_CONFIG.maxUserAttemptsPerDay,
  );
  const clampedMaxUser = Number.isFinite(rawMaxUser)
    ? Math.max(0, Math.min(ABSOLUTE_MAX_USER_ATTEMPTS, Math.round(rawMaxUser)))
    : ABSOLUTE_MAX_USER_ATTEMPTS;

  const rawBeta = Number(env.BETA_USER_ATTEMPTS_PER_DAY ?? DEFAULT_BETA_ATTEMPTS);
  const clampedBeta = Number.isFinite(rawBeta)
    ? Math.max(0, Math.min(MAX_BETA_ATTEMPTS, Math.round(rawBeta)))
    : DEFAULT_BETA_ATTEMPTS;

  const rawOwner = Number(env.OWNER_USER_ATTEMPTS_PER_DAY ?? DEFAULT_OWNER_ATTEMPTS);
  const clampedOwner = Number.isFinite(rawOwner)
    ? Math.max(0, Math.min(MAX_OWNER_ATTEMPTS, Math.round(rawOwner)))
    : DEFAULT_OWNER_ATTEMPTS;

  return {
    maxUserAttemptsPerDay: clampedMaxUser,
    betaMaxUserAttemptsPerDay: clampedBeta,
    ownerMaxUserAttemptsPerDay: clampedOwner,
    privateBetaMode: env.PRIVATE_BETA_MODE !== "false",
    maxAudioSeconds: Number(
      env.MAX_AUDIO_SECONDS ?? DEFAULT_QUOTA_CONFIG.maxAudioSeconds,
    ),
    dailyNeuronLimit: Number(
      env.DAILY_NEURON_LIMIT ?? DEFAULT_QUOTA_CONFIG.dailyNeuronLimit,
    ),
    neuronReserveRatio: Math.max(
      0.2,
      Number(env.NEURON_RESERVE_RATIO ?? DEFAULT_QUOTA_CONFIG.neuronReserveRatio),
    ),
    neuronsPerAudioMinute: Number(
      env.NEURONS_PER_AUDIO_MINUTE ?? DEFAULT_QUOTA_CONFIG.neuronsPerAudioMinute,
    ),
    minNeuronsPerCall: Number(
      env.MIN_NEURONS_PER_CALL ?? DEFAULT_QUOTA_CONFIG.minNeuronsPerCall,
    ),
    reservationSafetyFactor: DEFAULT_QUOTA_CONFIG.reservationSafetyFactor,
    minSubmitIntervalMs: Number(
      env.MIN_SUBMIT_INTERVAL_MS ?? DEFAULT_QUOTA_CONFIG.minSubmitIntervalMs,
    ),
    dedupWindowMs: Number(
      env.DEDUP_WINDOW_MS ?? DEFAULT_QUOTA_CONFIG.dedupWindowMs,
    ),
    inFlightLockTimeoutMs: DEFAULT_QUOTA_CONFIG.inFlightLockTimeoutMs,
    emergencyDisable: env.EMERGENCY_DISABLE === "true",
    adaptiveEnabled: true,
    speakingEnabled: env.EMERGENCY_DISABLE !== "true",
  };
}

function corsHeaders(request: Request, env: WorkerEnv): Record<string, string> {
  const origin = request.headers.get("origin") ?? "";
  const allowed = (env.ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const matchedOrigin = allowed.includes(origin) ? origin : "";
  const headers: Record<string, string> = {
    "Cache-Control": "no-store, private",
    "Pragma": "no-cache",
    "Vary": "Origin",
    "X-Content-Type-Options": "nosniff",
  };
  if (matchedOrigin) {
    headers["Access-Control-Allow-Origin"] = matchedOrigin;
    headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, OPTIONS";
    headers["Access-Control-Allow-Headers"] =
      "Authorization, Content-Type, X-Dev-User-Id, X-Dev-Auth-Provider";
    headers["Access-Control-Max-Age"] = "600";
  }
  return headers;
}

function jsonResponse(
  body: unknown,
  status: number,
  headers: Record<string, string>,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...headers,
    },
  });
}

async function callQuotaDO<T>(
  env: WorkerEnv,
  path: string,
  payload: Record<string, unknown>,
): Promise<T> {
  if (!env.QUOTA_GUARD) {
    throw new QuotaUnavailableError("Quota guard binding is missing.");
  }
  try {
    const id = env.QUOTA_GUARD.idFromName("global-daily-quota");
    const stub = env.QUOTA_GUARD.get(id);
    const res = await stub.fetch(`https://quota.internal${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      throw new QuotaUnavailableError(`Quota guard returned HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  } catch (err) {
    if (err instanceof QuotaUnavailableError) throw err;
    throw new QuotaUnavailableError("Could not reach quota tracking storage.");
  }
}

async function authorizeAdminOrInternal(
  request: Request,
  env: WorkerEnv,
): Promise<boolean> {
  // 1. Authenticated Cloudflare Service Binding call from main LearnMalayLah worker
  if (verifyInternalServiceKey(request, env)) {
    return true;
  }
  // 2. Direct owner Firebase JWT with exact UID in OWNER_ADMIN_UIDS
  const authHeader = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  if (!match) return false;
  try {
    const user = await verifyFirebaseIdToken(
      match[1],
      env.FIREBASE_PROJECT_ID ?? "",
    );
    return isAuthorizedOwnerUid(user.uid, env);
  } catch {
    return false;
  }
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const headers = corsHeaders(request, env);
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }

    const url = new URL(request.url);
    const config = parseQuotaConfig(env);

    if (url.pathname === "/health" && request.method === "GET") {
      return jsonResponse(
        {
          ok: !config.emergencyDisable,
          model: WHISPER_MODEL,
          disabled: config.emergencyDisable,
          googleAuthRequired: env.REQUIRE_GOOGLE_PROVIDER !== "false",
          betaRestricted: env.REQUIRE_BETA_ALLOWLIST === "true",
          privateBetaMode: config.privateBetaMode !== false,
          limits: {
            maxUserAttemptsPerDay: config.maxUserAttemptsPerDay,
            betaMaxUserAttemptsPerDay: config.betaMaxUserAttemptsPerDay,
            ownerMaxUserAttemptsPerDay: config.ownerMaxUserAttemptsPerDay,
            maxAudioSeconds: config.maxAudioSeconds,
            maxAudioBytes: Number(env.MAX_AUDIO_BYTES ?? 262_144),
            maxCompressedAudioBytes: Number(env.MAX_COMPRESSED_AUDIO_BYTES ?? 131_072),
            usableDailyNeuronCap: Math.floor(
              config.dailyNeuronLimit * (1 - config.neuronReserveRatio),
            ),
          },
        },
        200,
        headers,
      );
    }

    // Strictly authenticated owner / internal service-binding analytics & controls
    if (
      (url.pathname === "/internal/analytics" || url.pathname === "/admin/analytics") &&
      request.method === "GET"
    ) {
      const authorized = await authorizeAdminOrInternal(request, env);
      if (!authorized) {
        return jsonResponse(
          { code: "ADMIN_FORBIDDEN", message: "Owner authorization required." },
          403,
          headers,
        );
      }
      try {
        const result = await callQuotaDO<{ analytics: SpeakingAnalyticsReport }>(
          env,
          "/analytics",
          { config },
        );
        return jsonResponse(result, 200, headers);
      } catch {
        return jsonResponse(
          { code: "QUOTA_UNAVAILABLE", message: "Speaking analytics unavailable." },
          503,
          headers,
        );
      }
    }

    if (
      (url.pathname === "/internal/controls" || url.pathname === "/admin/controls") &&
      request.method === "PUT"
    ) {
      const authorized = await authorizeAdminOrInternal(request, env);
      if (!authorized) {
        return jsonResponse(
          { code: "ADMIN_FORBIDDEN", message: "Owner authorization required." },
          403,
          headers,
        );
      }
      try {
        const body = (await request.json().catch(() => ({}))) as {
          controls?: Partial<SpeakingRuntimeControls>;
        };
        const result = await callQuotaDO<{
          controls: SpeakingRuntimeControls;
          analytics: SpeakingAnalyticsReport;
        }>(env, "/controls", {
          config,
          controls: body.controls ?? body,
        });
        return jsonResponse(result, 200, headers);
      } catch {
        return jsonResponse(
          { code: "QUOTA_UNAVAILABLE", message: "Could not update speaking controls." },
          503,
          headers,
        );
      }
    }

    if (url.pathname === "/quota" && request.method === "GET") {
      try {
        const user = await authenticateRequest(request, env);
        const tier = resolveUserSpeakingTier(user, env);
        const snapshot = await callQuotaDO<QuotaStatusSnapshot>(env, "/status", {
          userId: user.uid,
          tier,
          config,
        });
        return jsonResponse({ quota: snapshot }, 200, headers);
      } catch (err) {
        if (err instanceof AuthError) {
          return jsonResponse(
            { code: err.code, message: err.message },
            err.status,
            headers,
          );
        }
        if (err instanceof QuotaUnavailableError) {
          return jsonResponse(
            {
              code: "QUOTA_UNAVAILABLE",
              message:
                "Speaking quota check is temporarily unavailable. You can still use Type instead or Skip speaking!",
              fallback: "typed",
            },
            503,
            headers,
          );
        }
        return jsonResponse(
          { code: "INTERNAL_ERROR", message: "Could not check quota." },
          500,
          headers,
        );
      }
    }

    if (url.pathname === "/transcribe" && request.method === "POST") {
      const started = Date.now();
      let userUid = "";
      let userTier: "owner" | "beta" | "public";
      let reservedNeurons = 0;
      let inferenceInvoked = false;

      try {
        const user = await authenticateRequest(request, env);
        userUid = user.uid;
        userTier = resolveUserSpeakingTier(user, env);

        const langParam = (url.searchParams.get("lang") ?? "ms").toLowerCase();
        const language: "ms" | "en" = langParam === "en" ? "en" : "ms";

        // Validate audio strictly BEFORE reserving any learner attempt or Neurons.
        const rawBytes = new Uint8Array(await request.arrayBuffer());
        const validated = await validateUploadedAudio(rawBytes, {
          maxBytes: Number(env.MAX_AUDIO_BYTES ?? 262_144),
          maxCompressedBytes: Number(env.MAX_COMPRESSED_AUDIO_BYTES ?? 131_072),
          maxSeconds: config.maxAudioSeconds,
        });

        // Atomic pre-inference reservation inside serialized QuotaGuardDO (fails closed on DO error)
        const decision = await callQuotaDO<ReserveDecision>(env, "/reserve", {
          userId: user.uid,
          tier: userTier,
          estimatedDurationSec: validated.estimatedDurationSec,
          fingerprint: validated.fingerprint,
          config,
        });

        if (!decision.allowed) {
          const extraHeaders: Record<string, string> = decision.retryAfterSec
            ? { "Retry-After": String(decision.retryAfterSec) }
            : {};
          return jsonResponse(
            {
              code: decision.code,
              message: decision.message,
              fallback: decision.fallback,
              quota: decision.snapshot,
            },
            decision.status,
            { ...headers, ...extraHeaders },
          );
        }

        reservedNeurons = decision.reservedNeurons;

        // Invoke Cloudflare Workers AI binding ONLY after atomic reservation succeeds.
        // IMPORTANT: Do NOT pass expected phrase in `initial_prompt` to avoid biasing recognition.
        inferenceInvoked = true;
        const aiResult = await env.AI.run(WHISPER_MODEL, {
          audio: bytesToBase64(rawBytes),
          task: "transcribe",
          language,
          vad_filter: true,
          condition_on_previous_text: false,
          no_speech_threshold: 0.6,
        });

        const actualDurationSec =
          typeof aiResult.transcription_info?.duration === "number" &&
          aiResult.transcription_info.duration > 0
            ? aiResult.transcription_info.duration
            : validated.headerDurationSec ?? validated.estimatedDurationSec;

        const reportedNeurons =
          typeof aiResult.usage?.neurons === "number" && aiResult.usage.neurons > 0
            ? aiResult.usage.neurons
            : undefined;

        const settledQuota = await callQuotaDO<QuotaStatusSnapshot>(
          env,
          "/settle",
          {
            userId: user.uid,
            tier: userTier,
            reservedNeurons,
            actualDurationSec,
            reportedNeurons,
            inferenceInvoked: true,
            succeeded: true,
            config,
          },
        );
        reservedNeurons = 0;

        if (actualDurationSec > config.maxAudioSeconds + 1.0) {
          return jsonResponse(
            {
              code: "AUDIO_TOO_LONG",
              message: `Recording was ${actualDurationSec.toFixed(1)} s; maximum allowed is ${config.maxAudioSeconds} s.`,
              quota: settledQuota,
            },
            400,
            headers,
          );
        }

        // Privacy: Never log transcript text, audio bytes, or user UID.
        return jsonResponse(
          {
            text: (aiResult.text ?? "").trim(),
            model: WHISPER_MODEL,
            elapsedMs: Date.now() - started,
            audioBytes: validated.bytes,
            audioFormat: validated.format,
            durationSec: Number(actualDurationSec.toFixed(2)),
            quota: settledQuota,
          },
          200,
          headers,
        );
      } catch (err) {
        if (reservedNeurons > 0 && userUid) {
          await callQuotaDO<QuotaStatusSnapshot>(env, "/settle", {
            userId: userUid,
            reservedNeurons,
            inferenceInvoked,
            succeeded: false,
            config,
          }).catch(() => {});
        }
        if (err instanceof AuthError) {
          return jsonResponse(
            { code: err.code, message: err.message, fallback: "typed" },
            err.status,
            headers,
          );
        }
        if (err instanceof AudioValidationError) {
          // Record pre-inference rejection in aggregated metrics WITHOUT consuming user attempt or Neurons.
          await callQuotaDO(env, "/record-rejection", { config }).catch(() => {});
          return jsonResponse(
            { code: err.code, message: err.message, fallback: "typed" },
            err.status,
            headers,
          );
        }
        if (err instanceof QuotaUnavailableError) {
          return jsonResponse(
            {
              code: "QUOTA_UNAVAILABLE",
              message:
                "Speaking quota service is temporarily unavailable. You can still use Type instead or Skip speaking!",
              fallback: "typed",
            },
            503,
            headers,
          );
        }
        return jsonResponse(
          {
            code: "UPSTREAM_ERROR",
            message:
              "Online speech recognition could not complete right now. Your speaking attempt was not used — try again, type instead, or skip speaking.",
            fallback: "typed",
          },
          502,
          headers,
        );
      }
    }

    return jsonResponse({ code: "NOT_FOUND", message: "Not found" }, 404, headers);
  },
};
