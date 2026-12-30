/**
 * Online Cloudflare Workers AI speech provider client for Speaking Lab V3.
 *
 * Talks to our isolated Worker (`workers/speaking-api`), which uses a native
 * Cloudflare Workers AI binding (`@cf/openai/whisper-large-v3-turbo`) — never
 * exposing any Cloudflare API key to the browser.
 *
 * Sends compressed Opus/AAC audio directly (typically 15–30 KB for a 5 s clip)
 * with `cache: "no-store"` so PWA service workers never cache authenticated
 * speech requests or responses.
 */

export interface OnlineQuotaSnapshot {
  utcDay: string;
  tier?: "public" | "beta" | "owner";
  privateBetaMode?: boolean;
  userAttemptsUsed: number;
  userAttemptsLimit: number;
  userAttemptsRemaining: number;
  announcedAllowance?: 0 | 1 | 2 | 3;
  adaptiveEnabled?: boolean;
  speakingEnabled?: boolean;
  globalCutoffActive?: boolean;
  globalNeuronsUsed: number;
  globalNeuronsUsableLimit: number;
  globalNeuronsRemaining: number;
  globalReserveRatio: number;
  emergencyDisabled: boolean;
}

export interface OnlineTranscriptionResult {
  text: string;
  model: string;
  elapsedMs: number;
  audioBytes: number;
  audioFormat: string;
  durationSec: number;
  quota?: OnlineQuotaSnapshot;
}

export type OnlineSpeechErrorCode =
  | "AUTH_REQUIRED"
  | "AUTH_EXPIRED"
  | "AUTH_INVALID"
  | "GOOGLE_SIGNIN_REQUIRED"
  | "BETA_ACCESS_REQUIRED"
  | "USER_QUOTA_EXHAUSTED"
  | "GLOBAL_QUOTA_EXHAUSTED"
  | "SERVICE_DISABLED"
  | "QUOTA_UNAVAILABLE"
  | "RATE_LIMITED"
  | "CONCURRENT_REQUEST"
  | "DUPLICATE_SUBMISSION"
  | "AUDIO_EMPTY"
  | "AUDIO_TOO_LARGE"
  | "AUDIO_TOO_LONG"
  | "UNSUPPORTED_AUDIO_FORMAT"
  | "NETWORK_ERROR"
  | "UPSTREAM_ERROR";

export class OnlineSpeechError extends Error {
  readonly code: OnlineSpeechErrorCode;
  readonly status: number;
  readonly fallback: "typed" | "retry_later" | "sign_in";
  readonly retryAfterSec?: number;
  readonly quota?: OnlineQuotaSnapshot;

  constructor(params: {
    code: OnlineSpeechErrorCode;
    message: string;
    status: number;
    fallback: "typed" | "retry_later" | "sign_in";
    retryAfterSec?: number;
    quota?: OnlineQuotaSnapshot;
  }) {
    super(params.message);
    this.name = "OnlineSpeechError";
    this.code = params.code;
    this.status = params.status;
    this.fallback = params.fallback;
    this.retryAfterSec = params.retryAfterSec;
    this.quota = params.quota;
  }
}

export interface CloudflareProviderOptions {
  baseUrl: string;
  getAuthToken?: () => Promise<string | null> | string | null;
  fetchImpl?: typeof fetch;
}

export interface CloudflareSpeechClient {
  readonly id: "cloudflare-whisper";
  readonly label: string;
  readonly model: string;
  readonly dataFlow: string;
  readonly sendsAudioOffDevice: true;
  checkHealth(signal?: AbortSignal): Promise<{
    ok: boolean;
    model?: string;
    disabled?: boolean;
    error?: string;
  }>;
  fetchQuota(signal?: AbortSignal): Promise<OnlineQuotaSnapshot>;
  transcribeBlob(
    blob: Blob,
    language: "ms" | "en",
    signal?: AbortSignal,
  ): Promise<OnlineTranscriptionResult>;
}

export function createCloudflareSpeechClient(
  options: CloudflareProviderOptions,
): CloudflareSpeechClient {
  const root = options.baseUrl.replace(/\/+$/, "");
  const doFetch = options.fetchImpl ?? fetch;

  async function authHeaders(): Promise<Record<string, string>> {
    const token = await options.getAuthToken?.();
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  return {
    id: "cloudflare-whisper",
    label: "Cloudflare Whisper Large V3 Turbo (Online)",
    model: "@cf/openai/whisper-large-v3-turbo",
    dataFlow:
      "Your compressed audio clip (typically 15–30 KB) is sent over HTTPS to LearnMalayLah's Cloudflare Worker and transcribed by Cloudflare Workers AI (zero data retention, never stored or used for training).",
    sendsAudioOffDevice: true,

    async checkHealth(signal) {
      try {
        const res = await doFetch(`${root}/health`, {
          method: "GET",
          cache: "no-store",
          signal,
        });
        if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
        const json = (await res.json()) as {
          ok?: boolean;
          model?: string;
          disabled?: boolean;
        };
        return {
          ok: Boolean(json.ok),
          model: json.model,
          disabled: Boolean(json.disabled),
        };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Unreachable",
        };
      }
    },

    async fetchQuota(signal) {
      const res = await doFetch(`${root}/quota`, {
        method: "GET",
        headers: await authHeaders(),
        cache: "no-store",
        signal,
      });
      const json = (await res.json().catch(() => ({}))) as {
        quota?: OnlineQuotaSnapshot;
        code?: OnlineSpeechErrorCode;
        message?: string;
      };
      if (!res.ok || !json.quota) {
        const code: OnlineSpeechErrorCode =
          json.code ??
          (res.status === 401
            ? "AUTH_REQUIRED"
            : res.status === 403
              ? "GOOGLE_SIGNIN_REQUIRED"
              : res.status === 503
                ? "QUOTA_UNAVAILABLE"
                : "UPSTREAM_ERROR");
        throw new OnlineSpeechError({
          code,
          message: json.message ?? `Could not check quota (HTTP ${res.status}).`,
          status: res.status,
          fallback: res.status === 401 || res.status === 403 ? "sign_in" : "typed",
        });
      }
      return json.quota;
    },

    async transcribeBlob(blob, language, signal) {
      const started = performance.now();
      let res: Response;
      try {
        res = await doFetch(`${root}/transcribe?lang=${language}`, {
          method: "POST",
          headers: {
            "Content-Type": blob.type || "audio/webm",
            ...(await authHeaders()),
          },
          body: blob,
          cache: "no-store",
          signal,
        });
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") throw err;
        throw new OnlineSpeechError({
          code: "NETWORK_ERROR",
          message:
            "Could not reach the online speech service. Check your connection, switch to offline mode, or type your answer.",
          status: 0,
          fallback: "typed",
        });
      }

      const json = (await res.json().catch(() => ({}))) as {
        text?: string;
        model?: string;
        elapsedMs?: number;
        audioBytes?: number;
        audioFormat?: string;
        durationSec?: number;
        quota?: OnlineQuotaSnapshot;
        code?: OnlineSpeechErrorCode;
        message?: string;
        fallback?: "typed" | "retry_later";
      };

      if (!res.ok) {
        const retryHeader = res.headers.get("retry-after");
        const code: OnlineSpeechErrorCode =
          json.code ??
          (res.status === 401
            ? "AUTH_REQUIRED"
            : res.status === 403
              ? "GOOGLE_SIGNIN_REQUIRED"
              : res.status === 429
                ? "USER_QUOTA_EXHAUSTED"
                : res.status === 503
                  ? "SERVICE_DISABLED"
                  : "UPSTREAM_ERROR");
        const fallback =
          code === "AUTH_REQUIRED" ||
          code === "AUTH_EXPIRED" ||
          code === "AUTH_INVALID" ||
          code === "GOOGLE_SIGNIN_REQUIRED" ||
          code === "BETA_ACCESS_REQUIRED"
            ? "sign_in"
            : (json.fallback ?? "typed");
        throw new OnlineSpeechError({
          code,
          message:
            json.message ??
            `Online speech service returned HTTP ${res.status}.`,
          status: res.status,
          fallback,
          retryAfterSec: retryHeader ? Number(retryHeader) : undefined,
          quota: json.quota,
        });
      }

      return {
        text: json.text ?? "",
        model: json.model ?? "@cf/openai/whisper-large-v3-turbo",
        elapsedMs: Math.round(json.elapsedMs ?? performance.now() - started),
        audioBytes: json.audioBytes ?? blob.size,
        audioFormat: json.audioFormat ?? (blob.type || "audio/webm"),
        durationSec: json.durationSec ?? 0,
        quota: json.quota,
      };
    },
  };
}
