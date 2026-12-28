import type { PcmAudio } from "../audio";
import type { SpeechToTextProvider, TranscriptionResult } from "../providers";
import {
  getAssetSpecs,
  MODEL_DISPLAY_NAME,
  ONDEVICE_CACHE_NAME,
} from "./assets";

export interface OnDeviceStats {
  loadMs: number;
  runtimeMs: number;
  /** JS heap of the worker after the last run (Chromium only; WebAssembly memory is not included). */
  jsHeapBytes: number | null;
}

export interface OnDeviceProvider extends SpeechToTextProvider {
  /** Loads the model into the worker (idempotent). Requires the assets to be cached already. */
  warmUp(): Promise<OnDeviceStats>;
  getStats(): OnDeviceStats | null;
  /** Stops the worker and frees its memory. */
  dispose(): void;
  /** True while the model is loaded in memory (it is released after a period of inactivity). */
  isLoaded(): boolean;
}

export interface OnDeviceProviderOptions {
  /** Release the model from memory after this many ms without use (default 90 s; 0 disables). */
  idleReleaseMs?: number;
}

/** Thrown when the browser killed or could not feed the recogniser (typically out of memory). */
export class RecogniserMemoryError extends Error {
  constructor() {
    super("The recogniser ran out of memory on this device.");
    this.name = "RecogniserMemoryError";
  }
}

const MEMORY_PATTERN = /memory|alloc|oom|abort|out of bounds|RangeError/i;

interface Pending {
  resolve: (v: Record<string, unknown>) => void;
  reject: (e: Error) => void;
}

/**
 * Speech-to-text that runs entirely inside the learner's browser tab. Audio is handed to a Web
 * Worker as a transferred array, decoded locally and never uploaded. This is plain transcription,
 * not pronunciation assessment.
 */
export function createOnDeviceProvider(
  options: OnDeviceProviderOptions = {},
): OnDeviceProvider {
  const idleReleaseMs = options.idleReleaseMs ?? 90_000;
  let idleTimer: ReturnType<typeof setTimeout> | null = null;
  let worker: Worker | null = null;
  let stats: OnDeviceStats | null = null;
  let initPromise: Promise<OnDeviceStats> | null = null;
  let nextId = 1;
  const pending = new Map<number, Pending>();

  const failAll = (error: Error) => {
    for (const p of pending.values()) p.reject(error);
    pending.clear();
  };

  const ensureWorker = (): Worker => {
    if (worker) return worker;
    const w = new Worker(new URL("./asr.worker.ts", import.meta.url), {
      type: "module",
    });
    w.onmessage = (
      event: MessageEvent<
        { id: number; ok: boolean; error?: string } & Record<string, unknown>
      >,
    ) => {
      const { id, ok, error, ...rest } = event.data;
      const p = pending.get(id);
      if (!p) return;
      pending.delete(id);
      if (ok) p.resolve(rest);
      else p.reject(new Error(error ?? "On-device recogniser failed"));
    };
    w.onerror = (event) => {
      failAll(
        new Error(
          event.message ||
            "The on-device recogniser crashed (it may have run out of memory).",
        ),
      );
      worker?.terminate();
      worker = null;
      initPromise = null;
      stats = null;
    };
    worker = w;
    return w;
  };

  const call = (
    message: Record<string, unknown>,
    transfer: Transferable[] = [],
  ): Promise<Record<string, unknown>> =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      pending.set(id, { resolve, reject });
      try {
        ensureWorker().postMessage({ id, ...message }, transfer);
      } catch (err) {
        pending.delete(id);
        reject(
          err instanceof Error
            ? err
            : new Error("Could not start the on-device recogniser"),
        );
      }
    });

  const release = () => {
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = null;
    failAll(new Error("Recogniser stopped"));
    worker?.terminate();
    worker = null;
    initPromise = null;
    stats = null;
  };
  const touch = () => {
    if (idleTimer) clearTimeout(idleTimer);
    if (idleReleaseMs > 0) idleTimer = setTimeout(release, idleReleaseMs);
  };

  const warmUp = (): Promise<OnDeviceStats> => {
    if (!initPromise) {
      const specs = Object.fromEntries(
        getAssetSpecs().map((s) => [s.key, s.url]),
      );
      initPromise = call({
        type: "init",
        cacheName: ONDEVICE_CACHE_NAME,
        assets: specs,
        tuning: (globalThis as { __LML_ASR_TUNING__?: unknown })
          .__LML_ASR_TUNING__,
      }).then((r) => {
        stats = {
          loadMs: r.loadMs as number,
          runtimeMs: r.runtimeMs as number,
          jsHeapBytes: null,
        };
        touch();
        return stats;
      });
      initPromise.catch(() => {
        initPromise = null;
      });
    }
    return initPromise;
  };

  return {
    id: "on-device",
    label: `On this device — ${MODEL_DISPLAY_NAME} (experimental)`,
    dataFlow:
      "Your recording is processed on this device by a speech model running in your browser. It is never uploaded.",
    sendsAudioOffDevice: false,
    warmUp,
    getStats: () => stats,
    dispose: release,
    isLoaded: () => worker !== null && stats !== null,
    async transcribe(
      audio: PcmAudio,
      _language,
      signal,
    ): Promise<TranscriptionResult> {
      const started = performance.now();
      if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
      if (idleTimer) clearTimeout(idleTimer); // never release mid-recognition
      let r: Record<string, unknown>;
      try {
        await warmUp();
        // Copy so the learner's PcmAudio stays usable (e.g. for retry); the copy is transferred.
        const samples = new Float32Array(audio.samples);
        r = await call({ type: "transcribe", samples }, [samples.buffer]);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        // A failed session may be corrupt: drop the worker so the next attempt starts clean.
        release();
        if (MEMORY_PATTERN.test(message)) throw new RecogniserMemoryError();
        throw err;
      }
      touch();
      if (stats)
        stats = {
          ...stats,
          jsHeapBytes: (r.jsHeapBytes as number | null) ?? stats.jsHeapBytes,
        };
      return {
        text: r.text as string,
        model: `${MODEL_DISPLAY_NAME}, on-device`,
        elapsedMs: Math.round(performance.now() - started),
      };
    },
  };
}
