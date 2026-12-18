import { STATIC_AUDIO_MANIFEST } from '../curriculum/audioManifest';

export const OFFLINE_MANIFEST_VERSION = '2026-12-18-v2';
export const AUDIO_CACHE_NAME = 'learnmalaylah-audio-v3';
export const CORE_OFFLINE_CACHE_NAME = 'learnmalaylah-offline-core-v1';
const OFFLINE_META_KEY = 'learnmalaylah_offline_meta_v1';

export interface OfflineMetaRecord {
  version: string;
  downloadedCount: number;
  totalAssets: number;
  totalBytes: number;
  completedAt: number | null;
  isComplete: boolean;
}

export interface OfflineStatusSnapshot {
  supported: boolean;
  manifestVersion: string;
  cachedAssets: number;
  totalAssets: number;
  cachedAudioCount: number;
  totalAudioCount: number;
  cachedBytes: number;
  storageQuotaBytes: number | null;
  storageUsageBytes: number | null;
  isPersisted: boolean | null;
  isComplete: boolean;
  isOutdated: boolean;
  lastDownloadedAt: number | null;
}

export interface OfflineDownloadProgress {
  completed: number;
  total: number;
  skippedCached: number;
  failed: number;
  bytesDownloaded: number;
  currentLabel: string;
}

export interface OfflineDownloadResult {
  ok: boolean;
  completed: number;
  total: number;
  skippedCached: number;
  failed: number;
  totalBytes: number;
  error?: string;
}

const CORE_STATIC_PATHS = [
  './',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
];

function resolveAssetUrl(relPath: string): string {
  const clean = relPath.replace(/^\.\//, '');
  if (typeof window === 'undefined') return `/${clean}`;
  try {
    const base =
      typeof document !== 'undefined' && document.baseURI
        ? document.baseURI
        : window.location.href;
    return new URL(clean, base).href;
  } catch {
    return `/${clean}`;
  }
}

export function getOfflineAssetCatalog(): {
  audioUrls: string[];
  coreUrls: string[];
  allUrls: string[];
} {
  const audioSet = new Set<string>();
  for (const asset of Object.values(STATIC_AUDIO_MANIFEST)) {
    if (asset.src) audioSet.add(resolveAssetUrl(asset.src));
    if (asset.slowSrc) audioSet.add(resolveAssetUrl(asset.slowSrc));
  }
  const audioUrls = Array.from(audioSet);
  const coreUrls = CORE_STATIC_PATHS.map((p) => resolveAssetUrl(p));
  return {
    audioUrls,
    coreUrls,
    allUrls: [...coreUrls, ...audioUrls],
  };
}

function readOfflineMeta(): OfflineMetaRecord | null {
  try {
    const raw = window.localStorage.getItem(OFFLINE_META_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as OfflineMetaRecord;
  } catch {
    return null;
  }
}

function writeOfflineMeta(meta: OfflineMetaRecord | null): void {
  try {
    if (!meta) {
      window.localStorage.removeItem(OFFLINE_META_KEY);
    } else {
      window.localStorage.setItem(OFFLINE_META_KEY, JSON.stringify(meta));
    }
  } catch {
    // ignore localStorage failures
  }
}

export function isOfflineCacheSupported(): boolean {
  return typeof window !== 'undefined' && 'caches' in window && typeof window.caches !== 'undefined';
}

async function measureResponseBytes(response: Response): Promise<number> {
  const cl = response.headers.get('content-length');
  if (cl && /^\d+$/.test(cl)) {
    return Number(cl);
  }
  try {
    const blob = await response.clone().blob();
    return blob.size;
  } catch {
    return 0;
  }
}

/**
 * Inspects real Cache Storage contents and StorageManager estimates.
 * Never fabricates cache hits — counts only verified complete HTTP 200 entries.
 */
export async function getOfflineStatus(): Promise<OfflineStatusSnapshot> {
  const { audioUrls, coreUrls } = getOfflineAssetCatalog();
  const totalAudioCount = audioUrls.length;
  const totalAssets = audioUrls.length + coreUrls.length;
  const meta = readOfflineMeta();

  if (!isOfflineCacheSupported()) {
    return {
      supported: false,
      manifestVersion: OFFLINE_MANIFEST_VERSION,
      cachedAssets: 0,
      totalAssets,
      cachedAudioCount: 0,
      totalAudioCount,
      cachedBytes: 0,
      storageQuotaBytes: null,
      storageUsageBytes: null,
      isPersisted: null,
      isComplete: false,
      isOutdated: false,
      lastDownloadedAt: null,
    };
  }

  let cachedAudioCount = 0;
  let cachedCoreCount = 0;
  let cachedBytes = 0;

  try {
    const audioCache = await window.caches.open(AUDIO_CACHE_NAME);
    for (const url of audioUrls) {
      const match = await audioCache.match(url, { ignoreVary: true });
      if (match && match.status === 200) {
        cachedAudioCount += 1;
        cachedBytes += await measureResponseBytes(match);
      }
    }

    const coreCache = await window.caches.open(CORE_OFFLINE_CACHE_NAME);
    for (const url of coreUrls) {
      const match = await coreCache.match(url, { ignoreVary: true });
      if (match && match.status === 200) {
        cachedCoreCount += 1;
        cachedBytes += await measureResponseBytes(match);
      }
    }
  } catch {
    // Cache Storage unavailable in restricted/private mode
  }

  let storageQuotaBytes: number | null = null;
  let storageUsageBytes: number | null = null;
  let isPersisted: boolean | null = null;

  try {
    if (navigator.storage?.estimate) {
      const est = await navigator.storage.estimate();
      storageQuotaBytes = typeof est.quota === 'number' ? est.quota : null;
      storageUsageBytes = typeof est.usage === 'number' ? est.usage : null;
    }
    if (navigator.storage?.persisted) {
      isPersisted = await navigator.storage.persisted();
    }
  } catch {
    // ignore storage manager errors
  }

  const cachedAssets = cachedAudioCount + cachedCoreCount;
  const isComplete = cachedAudioCount === totalAudioCount && totalAudioCount > 0;
  const isOutdated = Boolean(meta && meta.version !== OFFLINE_MANIFEST_VERSION && cachedAssets > 0);

  return {
    supported: true,
    manifestVersion: OFFLINE_MANIFEST_VERSION,
    cachedAssets,
    totalAssets,
    cachedAudioCount,
    totalAudioCount,
    cachedBytes,
    storageQuotaBytes,
    storageUsageBytes,
    isPersisted,
    isComplete,
    isOutdated,
    lastDownloadedAt: meta?.completedAt ?? null,
  };
}

/**
 * Downloads all published course assets (137 complete HTTP 200 MP3 clips + core app assets)
 * into the Workbox-compatible Range-enabled audio cache (`learnmalaylah-audio-v2`) so iOS Safari
 * and Android Chrome serve normal & slow offline playback cleanly without caching partial 206 responses.
 * Automatically skips already-cached complete files so interrupted downloads resume cleanly.
 */
export async function downloadCourseForOffline(options?: {
  signal?: AbortSignal;
  onProgress?: (progress: OfflineDownloadProgress) => void;
}): Promise<OfflineDownloadResult> {
  const { audioUrls, coreUrls } = getOfflineAssetCatalog();
  const total = coreUrls.length + audioUrls.length;

  if (!isOfflineCacheSupported()) {
    return {
      ok: false,
      completed: 0,
      total,
      skippedCached: 0,
      failed: total,
      totalBytes: 0,
      error: 'Offline cache storage is not available in this browser.',
    };
  }

  // Ask browser for persistent storage where supported (reduces eviction risk; still not guaranteed)
  try {
    if (navigator.storage?.persist) {
      await navigator.storage.persist();
    }
  } catch {
    // ignore
  }

  const audioCache = await window.caches.open(AUDIO_CACHE_NAME);
  const coreCache = await window.caches.open(CORE_OFFLINE_CACHE_NAME);

  let completed = 0;
  let skippedCached = 0;
  let failed = 0;
  let bytesDownloaded = 0;

  const jobs: { url: string; cache: Cache; label: string }[] = [
    ...coreUrls.map((url) => ({ url, cache: coreCache, label: 'Core app asset' })),
    ...audioUrls.map((url) => ({ url, cache: audioCache, label: 'Pronunciation audio' })),
  ];

  // Process in small mobile-friendly batches (4 concurrent requests)
  const CONCURRENCY = 4;
  let cursor = 0;

  const worker = async () => {
    while (cursor < jobs.length) {
      if (options?.signal?.aborted) {
        return;
      }
      const idx = cursor;
      cursor += 1;
      const job = jobs[idx];

      try {
        const existing = await job.cache.match(job.url, { ignoreVary: true });
        if (existing && existing.status === 200) {
          skippedCached += 1;
          completed += 1;
          bytesDownloaded += await measureResponseBytes(existing);
          options?.onProgress?.({
            completed,
            total,
            skippedCached,
            failed,
            bytesDownloaded,
            currentLabel: job.label,
          });
          continue;
        }

        // Explicitly request a complete HTTP 200 response (never send Range header!)
        const res = await fetch(job.url, {
          method: 'GET',
          signal: options?.signal,
          cache: 'no-cache',
        });

        // Never store partial 206 responses or error pages as complete offline assets
        if (res.ok && res.status === 200) {
          const cloned = res.clone();
          const size = await measureResponseBytes(res);
          await job.cache.put(job.url, cloned);
          bytesDownloaded += size;
          completed += 1;
        } else {
          failed += 1;
        }
      } catch {
        if (options?.signal?.aborted) return;
        failed += 1;
      }

      options?.onProgress?.({
        completed,
        total,
        skippedCached,
        failed,
        bytesDownloaded,
        currentLabel: job.label,
      });
    }
  };

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

  const aborted = Boolean(options?.signal?.aborted);
  const ok = !aborted && failed === 0;
  const now = Date.now();

  writeOfflineMeta({
    version: OFFLINE_MANIFEST_VERSION,
    downloadedCount: completed,
    totalAssets: total,
    totalBytes: bytesDownloaded,
    completedAt: ok ? now : (readOfflineMeta()?.completedAt ?? null),
    isComplete: ok,
  });

  return {
    ok,
    completed,
    total,
    skippedCached,
    failed,
    totalBytes: bytesDownloaded,
    ...(aborted
      ? { error: 'Download paused. Tap Download again anytime to resume remaining files.' }
      : failed > 0
        ? { error: `${failed} file(s) could not be downloaded. Check your connection and resume.` }
        : {}),
  };
}

/**
 * Removes downloaded offline asset caches ONLY.
 * Learning progress, XP, streaks, vocabulary unlocks, and passport stamps in IndexedDB are untouched.
 */
export async function removeOfflineAssets(): Promise<boolean> {
  writeOfflineMeta(null);
  if (!isOfflineCacheSupported()) return true;
  try {
    await window.caches.delete(AUDIO_CACHE_NAME);
    await window.caches.delete(CORE_OFFLINE_CACHE_NAME);
    return true;
  } catch {
    return false;
  }
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}
