/**
 * Asset registry and download/cache management for the experimental on-device recogniser.
 *
 * The speech model is NOT bundled or redistributed by LearnMalayLah: the learner's browser fetches
 * it directly from the model author's Hugging Face repository, only after the learner opts in, and
 * stores it in the Cache API on that device. Model files are pinned to a commit and verified with
 * SHA-256 before they are cached.
 *
 * Licensing status: weights are declared Apache-2.0, but the training-data provenance review is
 * unresolved (see docs/AI_PROVENANCE.md). The feature stays experimental and dev/flag gated.
 */

export const ONDEVICE_CACHE_NAME = "lml-ai-asr-v1";
export const MODEL_REPO = "Scicom-intl/Tiny-Malaysian-STT-CTC";
/** Commit that produced the "v6" default weights; verified identical to the checked SHA-256 below. */
export const MODEL_REVISION = "27624c2dd1d2a406a0e82876d34c727f4abad10d";
export const MODEL_DISPLAY_NAME = "Tiny Malaysian STT (CTC, int8)";

const hf = (file: string) =>
  `https://huggingface.co/${MODEL_REPO}/resolve/${MODEL_REVISION}/${file}`;
const base = () =>
  (typeof import.meta !== "undefined" && import.meta.env?.BASE_URL) || "/";
const local = (file: string) =>
  `${base()}ai/ort/${file}`.replace(/\/{2,}/g, "/");

export type AssetKey = "ortLoader" | "ortGlue" | "ortWasm" | "model" | "tokens";

export interface AssetSpec {
  key: AssetKey;
  label: string;
  url: string;
  /** Expected size in bytes, used for the overall progress total when Content-Length is missing. */
  bytes: number;
  /** Lower-case hex SHA-256; verified before the asset is cached. */
  sha256?: string;
  /** True when the file comes from a third-party host (disclosed to the learner). */
  external: boolean;
}

export function getAssetSpecs(): AssetSpec[] {
  return [
    {
      key: "ortLoader",
      label: "Speech runtime (script)",
      url: local("ort.wasm.min.mjs"),
      bytes: 53_725,
      sha256:
        "c21d9c326d453a4a61398270c804d5979e118540597cb0c07f7b3d64e6098234",
      external: false,
    },
    {
      key: "ortGlue",
      label: "Speech runtime (loader)",
      url: local("ort-wasm-simd-threaded.mjs"),
      bytes: 24_738,
      sha256:
        "30ed0b5cd1182ede931fea448afb567d4dc705ec957af09f108a2be5f770dac3",
      external: false,
    },
    {
      key: "ortWasm",
      label: "Speech runtime (WebAssembly)",
      url: local("ort-wasm-simd-threaded.wasm"),
      bytes: 14_848_852,
      sha256:
        "4b884c203b0fa48d057be3332c65513ff85aa3c5bddd6946acc0fab7ecda001d",
      external: false,
    },
    {
      key: "model",
      label: `${MODEL_DISPLAY_NAME} model`,
      url: hf("model.int8.onnx"),
      bytes: 42_057_913,
      sha256:
        "1984167553972fb06c3f1685fe8dd9d80c653422bc8c581a2804f9723509e9b3",
      external: true,
    },
    {
      key: "tokens",
      label: "Model vocabulary",
      url: hf("tokens.txt"),
      bytes: 75_767,
      sha256:
        "5e45859f93c2ee11bbc52cd8394a1c845814f7110fb25b25b68441187d585604",
      external: true,
    },
  ];
}

export function totalDownloadBytes(
  specs: AssetSpec[] = getAssetSpecs(),
): number {
  return specs.reduce((sum, s) => sum + s.bytes, 0);
}

export function formatMB(bytes: number): string {
  return `${(bytes / 1e6).toFixed(bytes >= 1e7 ? 1 : 2)} MB`;
}

export interface SupportReport {
  ok: boolean;
  /** Plain-language reasons shown to the learner when `ok` is false. */
  reasons: string[];
}

/** Feature-detects everything the on-device engine needs. Pure: takes the global scope to inspect. */
export function detectOnDeviceSupport(
  env: Record<string, unknown> = globalThis as unknown as Record<
    string,
    unknown
  >,
): SupportReport {
  const reasons: string[] = [];
  if (env.isSecureContext === false)
    reasons.push(
      "This page is not served over HTTPS, so the browser blocks model storage and microphone access.",
    );
  if (typeof env.Worker === "undefined")
    reasons.push("This browser does not support Web Workers.");
  if (typeof env.WebAssembly === "undefined")
    reasons.push("This browser does not support WebAssembly.");
  if (typeof env.caches === "undefined")
    reasons.push(
      "This browser cannot store downloaded files for offline use (Cache API unavailable).",
    );
  return { ok: reasons.length === 0, reasons };
}

export interface DownloadProgress {
  loadedBytes: number;
  totalBytes: number;
  /** 0..1 */
  fraction: number;
  currentLabel: string;
}

export interface AssetStatus {
  /** True when every asset is cached and the engine can run offline. */
  ready: boolean;
  missing: AssetKey[];
  storedBytes: number;
}

interface CacheLike {
  match(url: string): Promise<Response | undefined>;
  put(url: string, res: Response): Promise<void>;
}
interface CacheStorageLike {
  open(name: string): Promise<CacheLike>;
  delete(name: string): Promise<boolean>;
}

export interface StorageDeps {
  caches?: CacheStorageLike;
  fetchImpl?: typeof fetch;
  digest?: (data: ArrayBuffer) => Promise<string>;
}

async function sha256Hex(data: ArrayBuffer): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}

export async function getAssetStatus(
  deps: StorageDeps = {},
): Promise<AssetStatus> {
  const store =
    deps.caches ??
    (globalThis.caches as unknown as CacheStorageLike | undefined);
  const specs = getAssetSpecs();
  if (!store)
    return { ready: false, missing: specs.map((s) => s.key), storedBytes: 0 };
  const cache = await store.open(ONDEVICE_CACHE_NAME);
  const missing: AssetKey[] = [];
  let storedBytes = 0;
  for (const spec of specs) {
    const hit = await cache.match(spec.url);
    if (hit)
      storedBytes += Number(hit.headers.get("x-lml-bytes")) || spec.bytes;
    else missing.push(spec.key);
  }
  return { ready: missing.length === 0, missing, storedBytes };
}

/**
 * Downloads (only) the assets that are not cached yet, reporting real byte progress. Each asset is
 * checksum-verified and only then stored, so a failed or tampered download never leaves a corrupt
 * cache entry. Throws on network error, size/hash mismatch or abort.
 */
export async function downloadAssets(
  onProgress: (p: DownloadProgress) => void,
  signal?: AbortSignal,
  deps: StorageDeps = {},
): Promise<void> {
  const store =
    deps.caches ??
    (globalThis.caches as unknown as CacheStorageLike | undefined);
  if (!store) throw new Error("Cache API unavailable");
  const doFetch = deps.fetchImpl ?? fetch.bind(globalThis);
  const digest = deps.digest ?? sha256Hex;
  const specs = getAssetSpecs();
  const total = totalDownloadBytes(specs);
  const cache = await store.open(ONDEVICE_CACHE_NAME);

  let done = 0;
  for (const spec of specs) {
    if (await cache.match(spec.url)) {
      done += spec.bytes;
      onProgress({
        loadedBytes: done,
        totalBytes: total,
        fraction: done / total,
        currentLabel: `${spec.label} (already saved)`,
      });
      continue;
    }
    const res = await doFetch(spec.url, {
      signal,
      credentials: "omit",
      cache: "no-store",
    });
    if (!res.ok)
      throw new Error(`${spec.label}: download failed (HTTP ${res.status})`);
    // One pre-sized buffer (the sizes are pinned): avoids holding the chunks AND a joined copy at once,
    // which roughly tripled peak memory for the 42 MB model on low-RAM phones.
    const data = new Uint8Array(spec.bytes);
    let received = 0;
    const append = (value: Uint8Array) => {
      if (received + value.byteLength > data.byteLength) {
        throw new Error(
          `${spec.label}: unexpected size. The file was not saved.`,
        );
      }
      data.set(value, received);
      received += value.byteLength;
    };
    if (res.body) {
      const reader = res.body.getReader();
      for (;;) {
        const { done: finished, value } = await reader.read();
        if (finished) break;
        append(value);
        const loaded = done + Math.min(received, spec.bytes);
        onProgress({
          loadedBytes: loaded,
          totalBytes: total,
          fraction: Math.min(1, loaded / total),
          currentLabel: spec.label,
        });
      }
    } else {
      append(new Uint8Array(await res.arrayBuffer()));
    }
    if (received !== data.byteLength) {
      throw new Error(
        `${spec.label}: incomplete download. The file was not saved.`,
      );
    }
    if (spec.sha256) {
      const actual = await digest(data.buffer);
      if (actual !== spec.sha256)
        throw new Error(
          `${spec.label}: integrity check failed. The file was not saved.`,
        );
    }
    await cache.put(
      spec.url,
      new Response(data, {
        headers: {
          "content-type":
            res.headers.get("content-type") ?? "application/octet-stream",
          "x-lml-bytes": String(received),
        },
      }),
    );
    done += spec.bytes;
    onProgress({
      loadedBytes: done,
      totalBytes: total,
      fraction: Math.min(1, done / total),
      currentLabel: spec.label,
    });
  }
}

/** Deletes every downloaded file. Callers should also dispose the worker. */
export async function deleteAssets(deps: StorageDeps = {}): Promise<boolean> {
  const store =
    deps.caches ??
    (globalThis.caches as unknown as CacheStorageLike | undefined);
  if (!store) return false;
  return store.delete(ONDEVICE_CACHE_NAME);
}
