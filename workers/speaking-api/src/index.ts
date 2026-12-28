/**
 * LearnMalayLah — Isolated Experimental Speaking Lab Worker
 *
 * Uses Cloudflare's native Workers AI binding (`env.AI`) with `@cf/openai/whisper-large-v3-turbo`.
 *
 * Security & privacy guarantees:
 *  - Requires verified Firebase ID token (`AUTH_MODE="firebase"`).
 *  - Enforces concurrency-safe daily per-user and global Neuron caps via `QuotaGuardDO`.
 *  - Never trusts client-reported recording duration; validates bytes & headers server-side.
 *  - Never passes expected answer into `initial_prompt` (prevents biased false acceptance).
 *  - Never persists audio or transcripts; never logs audio, transcripts, or PII.
 *  - Sets `Cache-Control: no-store, private` so PWA service workers and CDNs never cache responses.
 */

import { authenticateRequest, AuthError } from "./auth";
import {
  AudioValidationError,
  bytesToBase64,
  validateUploadedAudio,
} from "./audioValidation";
import {
  DEFAULT_QUOTA_CONFIG,
  QuotaGuardDO,
  type QuotaConfig,
  type QuotaStatusSnapshot,
  type ReserveDecision,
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
    }>;
  };
  QUOTA_GUARD: {
    idFromName(name: string): unknown;
    get(id: unknown): { fetch(input: RequestInfo, init?: RequestInit): Promise<Response> };
  };
  MAX_USER_ATTEMPTS_PER_DAY?: string;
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
  REQUIRE_BETA_ALLOWLIST?: string;
  BETA_TESTER_EMAILS?: string;
  BETA_TESTER_UIDS?: string;
  ALLOWED_ORIGINS?: string;
}

function parseQuotaConfig(env: WorkerEnv): QuotaConfig {
  return {
    maxUserAttemptsPerDay: Number(
      env.MAX_USER_ATTEMPTS_PER_DAY ?? DEFAULT_QUOTA_CONFIG.maxUserAttemptsPerDay,
    ),
    maxAudioSeconds: Number(
      env.MAX_AUDIO_SECONDS ?? DEFAULT_QUOTA_CONFIG.maxAudioSeconds,
    ),
    dailyNeuronLimit: Number(
      env.DAILY_NEURON_LIMIT ?? DEFAULT_QUOTA_CONFIG.dailyNeuronLimit,
    ),
    neuronReserveRatio: Number(
      env.NEURON_RESERVE_RATIO ?? DEFAULT_QUOTA_CONFIG.neuronReserveRatio,
    ),
    neuronsPerAudioMinute: Number(
      env.NEURONS_PER_AUDIO_MINUTE ?? DEFAULT_QUOTA_CONFIG.neuronsPerAudioMinute,
    ),
    minNeuronsPerCall: Number(
      env.MIN_NEURONS_PER_CALL ?? DEFAULT_QUOTA_CONFIG.minNeuronsPerCall,
    ),
    minSubmitIntervalMs: Number(
      env.MIN_SUBMIT_INTERVAL_MS ?? DEFAULT_QUOTA_CONFIG.minSubmitIntervalMs,
    ),
    dedupWindowMs: Number(
      env.DEDUP_WINDOW_MS ?? DEFAULT_QUOTA_CONFIG.dedupWindowMs,
    ),
    emergencyDisable: env.EMERGENCY_DISABLE === "true",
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
    headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "Authorization, Content-Type, X-Dev-User-Id";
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
  const id = env.QUOTA_GUARD.idFromName("global-daily-quota");
  const stub = env.QUOTA_GUARD.get(id);
  const res = await stub.fetch(`https://quota.internal${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return (await res.json()) as T;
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
          betaRestricted: env.REQUIRE_BETA_ALLOWLIST === "true",
          limits: {
            maxUserAttemptsPerDay: config.maxUserAttemptsPerDay,
            maxAudioSeconds: config.maxAudioSeconds,
            maxAudioBytes: Number(env.MAX_AUDIO_BYTES ?? 262_144),
            maxCompressedAudioBytes: Number(env.MAX_COMPRESSED_AUDIO_BYTES ?? 131_072),
          },
        },
        200,
        headers,
      );
    }

    if (url.pathname === "/quota" && request.method === "GET") {
      try {
        const user = await authenticateRequest(request, env);
        const snapshot = await callQuotaDO<QuotaStatusSnapshot>(env, "/status", {
          userId: user.uid,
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
      let reservedNeurons = 0;

      try {
        const user = await authenticateRequest(request, env);
        userUid = user.uid;

        const langParam = (url.searchParams.get("lang") ?? "ms").toLowerCase();
        const language: "ms" | "en" = langParam === "en" ? "en" : "ms";

        const rawBytes = new Uint8Array(await request.arrayBuffer());
        const validated = await validateUploadedAudio(rawBytes, {
          maxBytes: Number(env.MAX_AUDIO_BYTES ?? 262_144),
          maxCompressedBytes: Number(env.MAX_COMPRESSED_AUDIO_BYTES ?? 131_072),
          maxSeconds: config.maxAudioSeconds,
        });

        const decision = await callQuotaDO<ReserveDecision>(env, "/reserve", {
          userId: user.uid,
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

        // Invoke Cloudflare Workers AI binding.
        // IMPORTANT: Do NOT pass expected phrase in `initial_prompt` to avoid biasing recognition.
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

        const settledQuota = await callQuotaDO<QuotaStatusSnapshot>(
          env,
          "/settle",
          {
            userId: user.uid,
            reservedNeurons,
            actualDurationSec,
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
            succeeded: false,
            config,
          }).catch(() => {});
        }
        if (err instanceof AuthError) {
          return jsonResponse(
            { code: err.code, message: err.message },
            err.status,
            headers,
          );
        }
        if (err instanceof AudioValidationError) {
          return jsonResponse(
            { code: err.code, message: err.message },
            err.status,
            headers,
          );
        }
        return jsonResponse(
          {
            code: "UPSTREAM_ERROR",
            message:
              "Online speech recognition could not complete right now. Please try again or type your answer.",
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
