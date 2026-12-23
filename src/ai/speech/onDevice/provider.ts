import type { PcmAudio } from '../audio';
import type { SpeechToTextProvider, TranscriptionResult } from '../providers';
import { getAssetSpecs, MODEL_DISPLAY_NAME, ONDEVICE_CACHE_NAME } from './assets';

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
}

interface Pending {
  resolve: (v: Record<string, unknown>) => void;
  reject: (e: Error) => void;
}

/**
 * Speech-to-text that runs entirely inside the learner's browser tab. Audio is handed to a Web
 * Worker as a transferred array, decoded locally and never uploaded. This is plain transcription,
 * not pronunciation assessment.
 */
export function createOnDeviceProvider(): OnDeviceProvider {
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
    const w = new Worker(new URL('./asr.worker.ts', import.meta.url), { type: 'module' });
    w.onmessage = (event: MessageEvent<{ id: number; ok: boolean; error?: string } & Record<string, unknown>>) => {
      const { id, ok, error, ...rest } = event.data;
      const p = pending.get(id);
      if (!p) return;
      pending.delete(id);
      if (ok) p.resolve(rest);
      else p.reject(new Error(error ?? 'On-device recogniser failed'));
    };
    w.onerror = (event) => {
      failAll(new Error(event.message || 'The on-device recogniser crashed (it may have run out of memory).'));
      worker?.terminate();
      worker = null;
      initPromise = null;
      stats = null;
    };
    worker = w;
    return w;
  };

  const call = (message: Record<string, unknown>, transfer: Transferable[] = []): Promise<Record<string, unknown>> =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      pending.set(id, { resolve, reject });
      try {
        ensureWorker().postMessage({ id, ...message }, transfer);
      } catch (err) {
        pending.delete(id);
        reject(err instanceof Error ? err : new Error('Could not start the on-device recogniser'));
      }
    });

  const warmUp = (): Promise<OnDeviceStats> => {
    if (!initPromise) {
      const specs = Object.fromEntries(getAssetSpecs().map((s) => [s.key, s.url]));
      initPromise = call({ type: 'init', cacheName: ONDEVICE_CACHE_NAME, assets: specs }).then((r) => {
        stats = { loadMs: r.loadMs as number, runtimeMs: r.runtimeMs as number, jsHeapBytes: null };
        return stats;
      });
      initPromise.catch(() => {
        initPromise = null;
      });
    }
    return initPromise;
  };

  return {
    id: 'on-device',
    label: `On this device — ${MODEL_DISPLAY_NAME} (experimental)`,
    dataFlow: 'Your recording is processed on this device by a speech model running in your browser. It is never uploaded.',
    sendsAudioOffDevice: false,
    warmUp,
    getStats: () => stats,
    dispose() {
      failAll(new Error('Recogniser stopped'));
      worker?.terminate();
      worker = null;
      initPromise = null;
      stats = null;
    },
    async transcribe(audio: PcmAudio, _language, signal): Promise<TranscriptionResult> {
      const started = performance.now();
      if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      await warmUp();
      // Copy so the learner's PcmAudio stays usable (e.g. for retry); the copy is transferred.
      const samples = new Float32Array(audio.samples);
      const r = await call({ type: 'transcribe', samples }, [samples.buffer]);
      if (stats) stats = { ...stats, jsHeapBytes: (r.jsHeapBytes as number | null) ?? stats.jsHeapBytes };
      return {
        text: r.text as string,
        model: `${MODEL_DISPLAY_NAME}, on-device`,
        elapsedMs: Math.round(performance.now() - started),
      };
    },
  };
}
