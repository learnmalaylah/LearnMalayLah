/// Experimental on-device speech recogniser (module Web Worker).
///
/// Runs Scicom-intl/Tiny-Malaysian-STT-CTC (Apache-2.0, int8 ONNX zipformer2-CTC) with the MIT-licensed
/// onnxruntime-web WebAssembly runtime. Every asset is read from the Cache API, which the main
/// thread fills only after the learner opts in. After that download this worker needs NO network.
/// Audio arrives as a transferred Float32Array, is decoded locally and is never sent anywhere.
///
/// Plain speech-to-text only. It does not score pronunciation.
import { computeFbank, ctcGreedyDecode, FEATURE_DIM, parseTokens } from "./dsp";

interface OrtTensor {
  dims: readonly number[];
  data: Float32Array | BigInt64Array;
  dispose(): void;
}
interface OrtSession {
  run(feeds: Record<string, OrtTensor>): Promise<Record<string, OrtTensor>>;
  release(): Promise<void>;
}
interface OrtModule {
  env: {
    wasm: {
      wasmPaths?: Record<string, string>;
      numThreads?: number;
      proxy?: boolean;
    };
  };
  Tensor: new (
    type: "float32" | "int64",
    data: Float32Array | BigInt64Array,
    dims: number[],
  ) => OrtTensor;
  InferenceSession: {
    create(
      buffer: Uint8Array,
      options?: Record<string, unknown>,
    ): Promise<OrtSession>;
  };
}

interface InitMessage {
  id: number;
  type: "init";
  cacheName: string;
  assets: {
    ortLoader: string;
    ortGlue: string;
    ortWasm: string;
    model: string;
    tokens: string;
  };
  tuning?: SessionTuning;
}

/** Memory/latency knobs for the ONNX Runtime session. Defaults are chosen from measured runs (docs/AI_ROADMAP.md). */
export interface SessionTuning {
  graphOptimizationLevel?: "disabled" | "basic" | "extended" | "all";
  enableCpuMemArena?: boolean;
  enableMemPattern?: boolean;
  /** Raw ONNX Runtime session config entries, e.g. { 'session.disable_prepacking': '1' }. */
  extra?: Record<string, string>;
}
export const DEFAULT_TUNING: Required<SessionTuning> = {
  graphOptimizationLevel: "all",
  enableCpuMemArena: true,
  enableMemPattern: true,
  extra: {},
};
interface TranscribeMessage {
  id: number;
  type: "transcribe";
  samples: Float32Array;
}
interface DisposeMessage {
  id: number;
  type: "dispose";
}
type Incoming = InitMessage | TranscribeMessage | DisposeMessage;

const scope = self as unknown as {
  postMessage(message: unknown): void;
  onmessage: ((event: MessageEvent<Incoming>) => void) | null;
};

let ort: OrtModule | null = null;
let session: OrtSession | null = null;
let pieces: string[] = [];
const blobUrls: string[] = [];

async function cached(cacheName: string, url: string): Promise<Response> {
  const cache = await caches.open(cacheName);
  const res = await cache.match(url);
  if (!res) throw new Error(`Asset not downloaded: ${url.split("/").pop()}`);
  return res;
}

async function blobUrlFor(
  cacheName: string,
  url: string,
  type: string,
): Promise<string> {
  const blob = new Blob([await (await cached(cacheName, url)).arrayBuffer()], {
    type,
  });
  const objectUrl = URL.createObjectURL(blob);
  blobUrls.push(objectUrl);
  return objectUrl;
}

async function init(msg: InitMessage) {
  const t0 = performance.now();
  const { cacheName, assets } = msg;
  const loaderUrl = await blobUrlFor(
    cacheName,
    assets.ortLoader,
    "text/javascript",
  );
  const glueUrl = await blobUrlFor(
    cacheName,
    assets.ortGlue,
    "text/javascript",
  );
  const wasmUrl = await blobUrlFor(
    cacheName,
    assets.ortWasm,
    "application/wasm",
  );

  ort = (await import(/* @vite-ignore */ loaderUrl)) as OrtModule;
  ort.env.wasm.numThreads = 1; // no SharedArrayBuffer / cross-origin isolation required
  ort.env.wasm.proxy = false;
  ort.env.wasm.wasmPaths = { mjs: glueUrl, wasm: wasmUrl };
  const tRuntime = performance.now();

  {
    // Block-scoped so the 42 MB JS buffer is collectable once ONNX Runtime has its own copy.
    const modelBytes = new Uint8Array(
      await (await cached(cacheName, assets.model)).arrayBuffer(),
    );
    const t = { ...DEFAULT_TUNING, ...(msg.tuning ?? {}) };
    session = await ort.InferenceSession.create(modelBytes, {
      executionProviders: ["wasm"],
      graphOptimizationLevel: t.graphOptimizationLevel,
      enableCpuMemArena: t.enableCpuMemArena,
      enableMemPattern: t.enableMemPattern,
      extra: t.extra,
    });
  }
  pieces = parseTokens(await (await cached(cacheName, assets.tokens)).text());
  // The runtime is instantiated: the Blob copies of the loader/glue/wasm are no longer needed.
  for (const u of blobUrls.splice(0)) URL.revokeObjectURL(u);
  return {
    loadMs: Math.round(performance.now() - t0),
    runtimeMs: Math.round(tRuntime - t0),
  };
}

async function transcribe(msg: TranscribeMessage) {
  if (!ort || !session) throw new Error("Recogniser is not initialised");
  const t0 = performance.now();
  const { data, frames } = computeFbank(msg.samples);
  if (frames === 0) return { text: "", inferenceMs: 0, frames: 0 };
  const tFeatures = performance.now();
  const feeds = {
    x: new ort.Tensor("float32", data, [1, frames, FEATURE_DIM]),
    x_lens: new ort.Tensor("int64", BigInt64Array.from([BigInt(frames)]), [1]),
  };
  let text: string;
  const out = await session.run(feeds);
  try {
    const logProbs = out["log_probs"];
    const [, outFrames, vocab] = logProbs.dims;
    text = ctcGreedyDecode(
      logProbs.data as Float32Array,
      outFrames,
      vocab,
      pieces,
    );
  } finally {
    // Release native tensor memory right away instead of waiting for garbage collection.
    for (const t of Object.values(out)) t.dispose();
    feeds.x.dispose();
    feeds.x_lens.dispose();
  }
  const memory = (
    performance as unknown as { memory?: { usedJSHeapSize: number } }
  ).memory;
  return {
    text,
    inferenceMs: Math.round(performance.now() - t0),
    featureMs: Math.round(tFeatures - t0),
    frames,
    jsHeapBytes: memory?.usedJSHeapSize ?? null,
  };
}

function dispose() {
  void session?.release();
  session = null;
  ort = null;
  pieces = [];
  for (const u of blobUrls.splice(0)) URL.revokeObjectURL(u);
}

scope.onmessage = async (event) => {
  const msg = event.data;
  try {
    let payload: Record<string, unknown> = {};
    if (msg.type === "init") payload = await init(msg);
    else if (msg.type === "transcribe") payload = await transcribe(msg);
    else if (msg.type === "dispose") dispose();
    scope.postMessage({ id: msg.id, ok: true, ...payload });
  } catch (err) {
    scope.postMessage({
      id: msg.id,
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    });
  }
};
