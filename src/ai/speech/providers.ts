import { encodeWavPcm16, type PcmAudio } from "./audio";

/**
 * Provider-independent speech-to-text interface.
 *
 * A provider turns 16 kHz mono PCM into text. Providers declare — honestly — where the audio goes
 * so the UI can show it to the learner before anything is recorded.
 */
export interface TranscriptionResult {
  text: string;
  /** Wall-clock ms spent in the provider (network + inference). */
  elapsedMs: number;
  /** Optional model id reported by the provider, shown for transparency. */
  model?: string;
}

export interface SpeechToTextProvider {
  id: string;
  label: string;
  /** Plain-language description of where recorded audio is sent. Shown in the consent panel. */
  dataFlow: string;
  /** True if audio leaves the learner's device. */
  sendsAudioOffDevice: boolean;
  transcribe(
    audio: PcmAudio,
    language: "ms" | "en",
    signal?: AbortSignal,
  ): Promise<TranscriptionResult>;
}

export interface ServerHealth {
  ok: boolean;
  model?: string;
  device?: string;
  error?: string;
}

/**
 * Talks to the self-hosted dev server in `ai/asr/serve.py` (Malaysian Whisper via CTranslate2 or
 * Transformers). Development use only: it is not a production hosting solution.
 */
export function createLocalEndpointProvider(
  baseUrl: string,
): SpeechToTextProvider {
  const root = baseUrl.replace(/\/+$/, "");
  return {
    id: "local-endpoint",
    label: "Self-hosted Malaysian Whisper (dev server)",
    dataFlow: `Your recording is sent to ${root} (a server you run) for transcription, then discarded. It is not stored.`,
    sendsAudioOffDevice:
      !/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/.test(root),
    async transcribe(audio, language, signal) {
      const started = performance.now();
      const res = await fetch(`${root}/transcribe?lang=${language}`, {
        method: "POST",
        headers: { "Content-Type": "audio/wav" },
        body: encodeWavPcm16(audio.samples, audio.sampleRate),
        signal,
      });
      if (!res.ok) throw new Error(`Recogniser returned HTTP ${res.status}`);
      const json = (await res.json()) as { text?: string; model?: string };
      return {
        text: json.text ?? "",
        model: json.model,
        elapsedMs: Math.round(performance.now() - started),
      };
    },
  };
}

export async function checkServerHealth(
  baseUrl: string,
  signal?: AbortSignal,
): Promise<ServerHealth> {
  try {
    const res = await fetch(`${baseUrl.replace(/\/+$/, "")}/health`, {
      signal,
    });
    if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
    const json = (await res.json()) as { model?: string; device?: string };
    return { ok: true, model: json.model, device: json.device };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Unreachable",
    };
  }
}

/** Deterministic provider for tests and offline UI demos. Never presented as real recognition. */
export function createMockProvider(fixedText: string): SpeechToTextProvider {
  return {
    id: "mock",
    label: "Mock recogniser (tests only)",
    dataFlow: "Nothing is sent anywhere. Returns fixed text.",
    sendsAudioOffDevice: false,
    async transcribe() {
      return { text: fixedText, elapsedMs: 0, model: "mock" };
    },
  };
}
