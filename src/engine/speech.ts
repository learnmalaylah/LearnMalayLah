import { getStaticAudioAsset } from '../curriculum/audioManifest';
import { ensurePlaybackAudioSession } from './audioSession';
import { stopSoundEffects } from './soundEffects';

export interface SpeechAvailability {
  supported: boolean;
  hasMalayVoice: boolean;
  hasEnglishVoice: boolean;
  bestMalayVoiceName: string | null;
  bestEnglishVoiceName: string | null;
}

export interface AudioPlaybackResult {
  ok: boolean;
  source: 'static' | 'device-tts' | 'pending-recording' | 'unavailable';
  voiceName?: string;
}

export interface PlayAudioOptions {
  audioId?: string;
  text: string;
  lang?: 'ms-MY' | 'en-US';
  rate?: number;
  slow?: boolean;
  /** When true, explicitly allows browser device TTS preview even if static neural clip is pending */
  allowDeviceFallback?: boolean;
  onStart?: () => void;
  onEnd?: () => void;
  /** Called with actual playback position (seconds) and total duration (seconds) while playing */
  onProgress?: (currentTime: number, duration: number) => void;
}

let cachedVoices: SpeechSynthesisVoice[] = [];
let voicesListenerAttached = false;

// Single shared HTMLAudioElement (unlocks cleanly on iOS Safari across user gestures)
let sharedHtmlAudio: HTMLAudioElement | null = null;
let activeHtmlAudio: HTMLAudioElement | null = null;

// Unlocked Web Audio API MP3 decoder + fast RAM playback cache (works reliably on iOS Safari &
// installed PWAs even if <audio> HTTP 206 Range requests are slow or blocked by a proxy)
let speechAudioCtx: AudioContext | null = null;
let activeWebAudioSource: AudioBufferSourceNode | null = null;
let activeWebAudioBuffer: AudioBuffer | null = null;
let activeWebAudioRate = 1.0;
let activeWebAudioStartCtxTime = 0;
let activeWebAudioOffset = 0;
let activeWebAudioPaused = false;
let activeProgressRaf: number | null = null;
let activeProgressCb: ((currentTime: number, duration: number) => void) | null = null;

const MAX_RAM_AUDIO_ENTRIES = 40;
const decodedBufferCache = new Map<string, AudioBuffer>();
const prefetchedArrayBufferCache = new Map<string, ArrayBuffer>();
const inflightPrefetchMap = new Map<string, Promise<ArrayBuffer | null>>();
let runtimeAudioOverrides: Record<string, number> = {};

/** Registers owner-uploaded replacement audio clips from `/api/audio/overrides`. */
export function setRuntimeAudioOverrides(overrides: Record<string, number>): void {
  runtimeAudioOverrides = { ...overrides };
}

export function getRuntimeAudioOverrideUrl(audioId?: string): string | null {
  if (!audioId) return null;
  const ver = runtimeAudioOverrides[audioId];
  if (!ver) return null;
  return `/api/audio/override/${encodeURIComponent(audioId)}?v=${ver}`;
}

function setBoundedCache<T>(cache: Map<string, T>, key: string, value: T): void {
  if (cache.has(key)) {
    cache.delete(key);
  } else if (cache.size >= MAX_RAM_AUDIO_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) cache.delete(oldestKey);
  }
  cache.set(key, value);
}

let activeOnEnd: (() => void) | null = null;
let playbackSeq = 0;

function stopProgressLoop(): void {
  if (activeProgressRaf !== null && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(activeProgressRaf);
  }
  activeProgressRaf = null;
}

function startProgressLoop(seq: number): void {
  stopProgressLoop();
  if (!activeProgressCb) return;

  const tick = () => {
    if (seq !== playbackSeq || !activeProgressCb) {
      stopProgressLoop();
      return;
    }

    if (activeHtmlAudio) {
      const dur = Number.isFinite(activeHtmlAudio.duration) ? activeHtmlAudio.duration : 0;
      const cur = Number.isFinite(activeHtmlAudio.currentTime) ? activeHtmlAudio.currentTime : 0;
      activeProgressCb(cur, dur);
      if (!activeHtmlAudio.paused && !activeHtmlAudio.ended && typeof requestAnimationFrame === 'function') {
        activeProgressRaf = requestAnimationFrame(tick);
      }
      return;
    }

    if (activeWebAudioSource && activeWebAudioBuffer && speechAudioCtx && !activeWebAudioPaused) {
      const dur = activeWebAudioBuffer.duration;
      const elapsed =
        activeWebAudioOffset +
        Math.max(0, speechAudioCtx.currentTime - activeWebAudioStartCtxTime) * activeWebAudioRate;
      activeProgressCb(Math.min(dur, elapsed), dur);
      if (elapsed < dur && typeof requestAnimationFrame === 'function') {
        activeProgressRaf = requestAnimationFrame(tick);
      }
    }
  };

  if (typeof requestAnimationFrame === 'function') {
    activeProgressRaf = requestAnimationFrame(tick);
  }
}

function getSpeechAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  if (!speechAudioCtx) {
    try {
      speechAudioCtx = new AudioCtx();
    } catch {
      return null;
    }
  }
  if (speechAudioCtx.state === 'suspended') {
    void speechAudioCtx.resume().catch(() => {
      // ignore resume rejection outside gesture
    });
  }
  return speechAudioCtx;
}

function getSharedAudioElement(): HTMLAudioElement | null {
  if (typeof Audio === 'undefined') return null;
  if (!sharedHtmlAudio) {
    sharedHtmlAudio = new Audio();
    sharedHtmlAudio.preload = 'auto';
    try {
      sharedHtmlAudio.setAttribute('playsinline', '');
      (sharedHtmlAudio as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;
    } catch {
      // ignore in jsdom
    }
  }
  return sharedHtmlAudio;
}

function resolveStaticAudioUrl(relSrc: string): string {
  if (/^(?:https?:|data:|blob:)/i.test(relSrc)) return relSrc;
  const cleanRel = relSrc.replace(/^\.\//, '');
  if (typeof window !== 'undefined' && window.location) {
    try {
      const base =
        typeof document !== 'undefined' && document.baseURI
          ? document.baseURI
          : window.location.href;
      return new URL(cleanRel, base).href;
    } catch {
      return `/${cleanRel}`;
    }
  }
  return relSrc;
}

function refreshCachedVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return [];
  }
  const latest = window.speechSynthesis.getVoices?.() ?? [];
  if (latest.length > 0) {
    cachedVoices = latest;
  }
  if (!voicesListenerAttached && typeof window.speechSynthesis.addEventListener === 'function') {
    voicesListenerAttached = true;
    window.speechSynthesis.addEventListener('voiceschanged', () => {
      const updated = window.speechSynthesis.getVoices?.() ?? [];
      if (updated.length > 0) {
        cachedVoices = updated;
      }
    });
  }
  return cachedVoices.length > 0 ? cachedVoices : latest;
}

/**
 * Ranks available browser speech voices so natural/neural/enhanced voices are selected
 * ahead of robotic compact/eSpeak fallbacks. Strictly filters ms-MY / ms for Malay so
 * unrelated locales are never selected.
 */
export function selectBestVoice(
  voices: SpeechSynthesisVoice[],
  lang: 'ms-MY' | 'en-US',
): SpeechSynthesisVoice | undefined {
  if (voices.length === 0) return undefined;

  const targetLang = lang.toLowerCase();
  const targetPrefix = targetLang.split('-')[0];

  const matching = voices.filter((v) => {
    const vLang = v.lang.toLowerCase().replace('_', '-');
    return vLang === targetLang || vLang.startsWith(`${targetPrefix}-`) || vLang === targetPrefix;
  });

  if (matching.length === 0) return undefined;

  const scoreVoice = (voice: SpeechSynthesisVoice): number => {
    const name = voice.name.toLowerCase();
    const vLang = voice.lang.toLowerCase().replace('_', '-');
    let score = 0;

    if (vLang === targetLang) score += 40;
    else if (targetPrefix === 'en' && (vLang === 'en-gb' || vLang === 'en-au' || vLang === 'en-my')) {
      score += 28;
    } else {
      score += 15;
    }

    if (name.includes('neural') || name.includes('natural')) score += 60;
    if (name.includes('enhanced') || name.includes('premium') || name.includes('siri')) score += 45;
    if (name.includes('google')) score += 35;

    if (targetPrefix === 'ms') {
      if (name.includes('yasmin') || name.includes('osman') || name.includes('amira')) {
        score += 40;
      }
    } else if (
      name.includes('samantha') ||
      name.includes('ava') ||
      name.includes('jenny') ||
      name.includes('aria') ||
      name.includes('daniel') ||
      name.includes('karen')
    ) {
      score += 25;
    }

    if (name.includes('espeak') || name.includes('compact') || name.includes('eloquence')) {
      score -= 40;
    }

    if (voice.default) score += 3;
    return score;
  };

  return [...matching].sort((a, b) => scoreVoice(b) - scoreVoice(a))[0];
}

export function getSpeechAvailability(): SpeechAvailability {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return {
      supported: false,
      hasMalayVoice: false,
      hasEnglishVoice: false,
      bestMalayVoiceName: null,
      bestEnglishVoiceName: null,
    };
  }

  const voices = refreshCachedVoices();
  const bestMalay = selectBestVoice(voices, 'ms-MY');
  const bestEnglish = selectBestVoice(voices, 'en-US');

  return {
    supported: true,
    hasMalayVoice: Boolean(bestMalay),
    hasEnglishVoice: Boolean(bestEnglish),
    bestMalayVoiceName: bestMalay?.name ?? null,
    bestEnglishVoiceName: bestEnglish?.name ?? null,
  };
}

export function isLessonSpeechActive(): boolean {
  if (activeWebAudioSource) return true;
  if (activeHtmlAudio && !activeHtmlAudio.paused && !activeHtmlAudio.ended) {
    return true;
  }
  if (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    Boolean(window.speechSynthesis.speaking)
  ) {
    return true;
  }
  return false;
}

export function pauseSpeech(): boolean {
  if (activeHtmlAudio && !activeHtmlAudio.paused && !activeHtmlAudio.ended) {
    try {
      activeHtmlAudio.pause();
      stopProgressLoop();
      return true;
    } catch {
      return false;
    }
  }
  if (activeWebAudioSource && activeWebAudioBuffer && speechAudioCtx && !activeWebAudioPaused) {
    try {
      const elapsed =
        activeWebAudioOffset +
        Math.max(0, speechAudioCtx.currentTime - activeWebAudioStartCtxTime) * activeWebAudioRate;
      activeWebAudioOffset = Math.min(activeWebAudioBuffer.duration, elapsed);
      activeWebAudioPaused = true;
      activeWebAudioSource.onended = null;
      activeWebAudioSource.stop();
      activeWebAudioSource.disconnect();
      activeWebAudioSource = null;
      stopProgressLoop();
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

export function resumeSpeech(): boolean {
  ensurePlaybackAudioSession();
  const seq = playbackSeq;
  if (activeHtmlAudio && activeHtmlAudio.paused && !activeHtmlAudio.ended) {
    try {
      const p = activeHtmlAudio.play();
      if (p && typeof p.catch === 'function') {
        void p.catch(() => {});
      }
      startProgressLoop(seq);
      return true;
    } catch {
      return false;
    }
  }
  if (activeWebAudioPaused && activeWebAudioBuffer && speechAudioCtx) {
    try {
      const source = speechAudioCtx.createBufferSource();
      source.buffer = activeWebAudioBuffer;
      source.playbackRate.value = activeWebAudioRate;
      source.connect(speechAudioCtx.destination);
      const savedOnEnd = activeOnEnd;
      source.onended = () => {
        if (seq !== playbackSeq) return;
        if (activeWebAudioSource === source) {
          activeWebAudioSource = null;
          activeWebAudioBuffer = null;
          activeWebAudioPaused = false;
          activeWebAudioOffset = 0;
        }
        stopProgressLoop();
        if (activeOnEnd === savedOnEnd) activeOnEnd = null;
        activeProgressCb = null;
        savedOnEnd?.();
      };
      activeWebAudioSource = source;
      activeWebAudioStartCtxTime = speechAudioCtx.currentTime;
      activeWebAudioPaused = false;
      source.start(0, Math.min(activeWebAudioOffset, Math.max(0, activeWebAudioBuffer.duration - 0.01)));
      startProgressLoop(seq);
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

export function stopSpeech(): void {
  playbackSeq += 1;
  stopProgressLoop();
  activeProgressCb = null;
  const previousOnEnd = activeOnEnd;
  activeOnEnd = null;

  if (activeWebAudioSource) {
    try {
      activeWebAudioSource.onended = null;
      activeWebAudioSource.stop();
      activeWebAudioSource.disconnect();
    } catch {
      // ignore already-stopped buffer source
    }
    activeWebAudioSource = null;
  }
  activeWebAudioBuffer = null;
  activeWebAudioPaused = false;
  activeWebAudioOffset = 0;

  if (activeHtmlAudio) {
    try {
      activeHtmlAudio.onended = null;
      activeHtmlAudio.onerror = null;
      activeHtmlAudio.ontimeupdate = null;
      activeHtmlAudio.pause();
      activeHtmlAudio.currentTime = 0;
    } catch {
      // ignore playback reset errors
    }
    activeHtmlAudio = null;
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore cancellation failures in constrained browsers
    }
  }

  previousOnEnd?.();
}

let inlineAudioCachePromise: Promise<Record<string, string>> | null = null;

function loadInlineAudioBundle(): Promise<Record<string, string>> {
  if (!inlineAudioCachePromise) {
    inlineAudioCachePromise = import('../curriculum/audioInlineBundle')
      .then((m) => m.INLINE_AUDIO_DATA_URIS)
      .catch(() => ({}));
  }
  return inlineAudioCachePromise;
}

function dataUriToArrayBuffer(dataUri: string): ArrayBuffer | null {
  const commaIdx = dataUri.indexOf(',');
  if (commaIdx < 0) return null;
  try {
    const bin = window.atob(dataUri.slice(commaIdx + 1));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes.buffer;
  } catch {
    return null;
  }
}

function prefetchAudioUrl(resolvedUrl: string): Promise<ArrayBuffer | null> {
  const existing = prefetchedArrayBufferCache.get(resolvedUrl);
  if (existing) return Promise.resolve(existing);

  const inflight = inflightPrefetchMap.get(resolvedUrl);
  if (inflight) return inflight;

  if (typeof fetch !== 'function' || /^(?:data:|blob:)/i.test(resolvedUrl)) {
    return Promise.resolve(null);
  }

  const task = fetch(resolvedUrl)
    .then(async (res) => {
      if (!res.ok) return null;
      const buf = await res.arrayBuffer();
      if (buf.byteLength === 0) return null;
      setBoundedCache(prefetchedArrayBufferCache, resolvedUrl, buf);

      // If Web AudioContext is already unlocked and running, pre-decode in background for <5 ms taps
      if (
        speechAudioCtx &&
        speechAudioCtx.state === 'running' &&
        typeof speechAudioCtx.decodeAudioData === 'function' &&
        !decodedBufferCache.has(resolvedUrl)
      ) {
        void speechAudioCtx
          .decodeAudioData(buf.slice(0))
          .then((decoded) => {
            setBoundedCache(decodedBufferCache, resolvedUrl, decoded);
          })
          .catch(() => {
            // ignore background decode failures; HTMLAudioElement remains available
          });
      }
      return buf;
    })
    .catch(() => null)
    .finally(() => {
      inflightPrefetchMap.delete(resolvedUrl);
    });

  inflightPrefetchMap.set(resolvedUrl, task);
  return task;
}

/**
 * Lightweight, non-blocking preloader for the current and upcoming exercise's MP3 assets.
 * Fetches through the existing CacheFirst Service Worker (learnmalaylah-audio-v4) and keeps
 * a bounded in-memory copy so tapping Listen or Slow starts near-instantly.
 */
export function preloadLessonAudio(audioIds: Array<string | undefined>): void {
  if (typeof window === 'undefined' || window.location?.protocol === 'blob:') return;
  const seen = new Set<string>();
  for (const id of audioIds) {
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const asset = getStaticAudioAsset(id);
    if (!asset) continue;
    const primaryUrl = resolveStaticAudioUrl(asset.src);
    void prefetchAudioUrl(primaryUrl);
    if (asset.slowSrc) {
      void prefetchAudioUrl(resolveStaticAudioUrl(asset.slowSrc));
    }
  }
}

async function playViaWebAudio({
  cacheKey,
  url,
  dataUri,
  playbackRate,
  seq,
  onStart,
  onEnd,
}: {
  cacheKey: string;
  url?: string;
  dataUri?: string;
  playbackRate: number;
  seq: number;
  onStart?: () => void;
  onEnd?: () => void;
}): Promise<boolean> {
  const ctx = getSpeechAudioContext();
  if (!ctx || typeof ctx.decodeAudioData !== 'function') return false;

  try {
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    let audioBuffer = decodedBufferCache.get(cacheKey);
    if (!audioBuffer) {
      let arrayBuf: ArrayBuffer | null = null;
      if (dataUri) {
        arrayBuf = dataUriToArrayBuffer(dataUri);
      } else if (url) {
        arrayBuf = prefetchedArrayBufferCache.get(url) ?? (await prefetchAudioUrl(url));
      }
      if (!arrayBuf || seq !== playbackSeq) return false;
      audioBuffer = await ctx.decodeAudioData(arrayBuf.slice(0));
      setBoundedCache(decodedBufferCache, cacheKey, audioBuffer);
    }

    if (seq !== playbackSeq) return false;

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.playbackRate.value = playbackRate;
    source.connect(ctx.destination);
    source.onended = () => {
      if (seq !== playbackSeq) return;
      if (activeWebAudioSource === source) {
        activeWebAudioSource = null;
        activeWebAudioBuffer = null;
        activeWebAudioPaused = false;
        activeWebAudioOffset = 0;
      }
      stopProgressLoop();
      if (activeProgressCb) {
        activeProgressCb(audioBuffer.duration, audioBuffer.duration);
        activeProgressCb = null;
      }
      if (activeOnEnd === onEnd) {
        activeOnEnd = null;
      }
      onEnd?.();
    };

    activeWebAudioSource = source;
    activeWebAudioBuffer = audioBuffer;
    activeWebAudioRate = playbackRate;
    activeWebAudioStartCtxTime = ctx.currentTime;
    activeWebAudioOffset = 0;
    activeWebAudioPaused = false;
    activeOnEnd = onEnd ?? null;
    onStart?.();
    source.start(0);
    startProgressLoop(seq);
    return true;
  } catch {
    return false;
  }
}

function speakWithBrowserFallback({
  text,
  lang = 'ms-MY',
  rate = 0.94,
  slow = false,
  onStart,
  onEnd,
}: PlayAudioOptions): AudioPlaybackResult {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onEnd?.();
    return { ok: false, source: 'unavailable' };
  }

  try {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    const effectiveRate = slow ? 0.68 : rate;
    utterance.rate = Math.min(1.15, Math.max(0.6, effectiveRate));
    utterance.pitch = 1.0;

    const voices = refreshCachedVoices();
    const preferredVoice = selectBestVoice(voices, lang);
    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }

    utterance.onstart = () => onStart?.();
    utterance.onend = () => onEnd?.();
    utterance.onerror = () => onEnd?.();

    window.speechSynthesis.speak(utterance);
    return {
      ok: true,
      source: 'device-tts',
      voiceName: preferredVoice?.name,
    };
  } catch {
    onEnd?.();
    return { ok: false, source: 'unavailable' };
  }
}

function playHtmlAudioSrc({
  src,
  playbackRate,
  seq,
  onStart,
  onEnd,
  onFailure,
}: {
  src: string;
  playbackRate: number;
  seq: number;
  onStart?: () => void;
  onEnd?: () => void;
  onFailure?: () => void;
}): void {
  const audio = getSharedAudioElement();
  if (!audio) {
    onFailure?.();
    return;
  }

  let handledFailure = false;
  const triggerFailure = () => {
    if (handledFailure || seq !== playbackSeq) return;
    handledFailure = true;
    activeHtmlAudio = null;
    if (activeOnEnd === onEnd) activeOnEnd = null;
    if (onFailure) {
      onFailure();
    } else {
      onEnd?.();
    }
  };

  try {
    audio.pause();
  } catch {
    // ignore
  }

  // Avoid redundant audio.load() which tears down the pipeline and adds latency before play().
  // Assigning audio.src initiates loading automatically; reusing the same src seeks to 0 instantly.
  if (audio.src !== src) {
    audio.src = src;
  } else {
    try {
      audio.currentTime = 0;
    } catch {
      // ignore
    }
  }

  audio.defaultPlaybackRate = playbackRate;
  audio.playbackRate = playbackRate;
  audio.ontimeupdate = () => {
    if (seq !== playbackSeq || !activeProgressCb) return;
    const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
    const cur = Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
    activeProgressCb(cur, dur);
  };
  audio.onended = () => {
    if (seq !== playbackSeq) return;
    stopProgressLoop();
    if (activeProgressCb) {
      const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
      activeProgressCb(dur, dur);
      activeProgressCb = null;
    }
    activeHtmlAudio = null;
    if (activeOnEnd === onEnd) activeOnEnd = null;
    onEnd?.();
  };
  audio.onerror = triggerFailure;

  activeHtmlAudio = audio;
  activeOnEnd = onEnd ?? null;
  onStart?.();
  startProgressLoop(seq);

  try {
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      void playPromise.catch(triggerFailure);
    }
  } catch {
    triggerFailure();
  }
}

/**
 * Static-first, mobile-safe (iOS Safari + Android Chrome + PWA) audio playback:
 * 1. Sets `navigator.audioSession.type = 'playback'` where supported (iOS 17+ silent-mode playback).
 * 2. If the clip is already preloaded/decoded in RAM, starts immediately via Web Audio (<5 ms).
 * 3. Otherwise plays immediately via the shared HTMLAudioElement (without redundant .load() resets)
 *    while warming the RAM cache in the background for instant replays.
 * 4. If HTMLAudioElement fails (e.g. Safari Range quirk or blob: preview), seamlessly falls back
 *    to Web Audio decode or the lazy inline MP3 bundle — never robotic browser TTS for pending clips.
 */
export function playLessonAudio(options: PlayAudioOptions): AudioPlaybackResult {
  const { audioId, slow = false, onStart, onEnd, onProgress } = options;
  stopSpeech();
  stopSoundEffects();

  // Request media playback audio session (feature-detected; helps iOS play in silent mode & after mic use)
  ensurePlaybackAudioSession();

  // Synchronously unlock Web AudioContext inside user gesture so fast RAM & iOS fallback work reliably
  const ctx = getSpeechAudioContext();
  const seq = playbackSeq;
  activeProgressCb = onProgress ?? null;

  const staticAsset = getStaticAudioAsset(audioId);
  const overrideUrl = getRuntimeAudioOverrideUrl(audioId);
  if (staticAsset && (typeof Audio !== 'undefined' || ctx)) {
    const rawSrc = overrideUrl
      ? overrideUrl
      : slow && staticAsset.slowSrc
        ? staticAsset.slowSrc
        : staticAsset.src;
    const resolvedUrl = overrideUrl ? overrideUrl : resolveStaticAudioUrl(rawSrc);
    const playbackRate = slow && (overrideUrl || !staticAsset.slowSrc) ? 0.72 : 1.0;
    const isBlobPreview = typeof window !== 'undefined' && window.location?.protocol === 'blob:';

    const playWebAudioOrInlineFallback = () => {
      if (seq !== playbackSeq) return;
      void (async () => {
        if (!isBlobPreview) {
          const decodedOk = await playViaWebAudio({
            cacheKey: resolvedUrl,
            url: resolvedUrl,
            playbackRate,
            seq,
            onEnd,
          });
          if (decodedOk || seq !== playbackSeq) return;
        }

        const bundle = await loadInlineAudioBundle();
        if (seq !== playbackSeq) return;
        const inlineUri = bundle[staticAsset.audioId];
        if (inlineUri) {
          const inlineWebAudioOk = await playViaWebAudio({
            cacheKey: `inline:${staticAsset.audioId}`,
            dataUri: inlineUri,
            playbackRate,
            seq,
            onEnd,
          });
          if (inlineWebAudioOk || seq !== playbackSeq) return;

          playHtmlAudioSrc({
            src: inlineUri,
            playbackRate,
            seq,
            onEnd,
            onFailure: () => {
              if (options.allowDeviceFallback) {
                speakWithBrowserFallback(options);
              } else {
                onEnd?.();
              }
            },
          });
          return;
        }

        if (options.allowDeviceFallback) {
          speakWithBrowserFallback(options);
        } else {
          onEnd?.();
        }
      })();
    };

    try {
      if (isBlobPreview) {
        onStart?.();
        playWebAudioOrInlineFallback();
        return { ok: true, source: 'static', voiceName: staticAsset.speaker };
      }

      // Fast path: if already decoded or prefetched in RAM and Web Audio is available, play with near-zero latency
      if (
        ctx &&
        typeof ctx.decodeAudioData === 'function' &&
        (decodedBufferCache.has(resolvedUrl) || prefetchedArrayBufferCache.has(resolvedUrl))
      ) {
        void playViaWebAudio({
          cacheKey: resolvedUrl,
          url: resolvedUrl,
          playbackRate,
          seq,
          onStart,
          onEnd,
        }).then((ok) => {
          if (!ok && seq === playbackSeq) {
            playHtmlAudioSrc({
              src: resolvedUrl,
              playbackRate,
              seq,
              onStart,
              onEnd,
              onFailure: playWebAudioOrInlineFallback,
            });
          }
        });
        return { ok: true, source: 'static', voiceName: staticAsset.speaker };
      }

      // Cold path: start shared HTMLAudioElement immediately and warm RAM cache in parallel for instant replays
      void prefetchAudioUrl(resolvedUrl);
      playHtmlAudioSrc({
        src: resolvedUrl,
        playbackRate,
        seq,
        onStart,
        onEnd,
        onFailure: playWebAudioOrInlineFallback,
      });

      return { ok: true, source: 'static', voiceName: staticAsset.speaker };
    } catch {
      playWebAudioOrInlineFallback();
      return { ok: true, source: 'static', voiceName: staticAsset.speaker };
    }
  }

  if (audioId && !options.allowDeviceFallback) {
    onEnd?.();
    return { ok: false, source: 'pending-recording' };
  }

  return speakWithBrowserFallback(options);
}

/** Backwards-compatible wrapper used by existing callers and tests */
export function speakText(
  text: string,
  lang: 'ms-MY' | 'en-US' = 'ms-MY',
  rate: number = 0.94,
): boolean {
  return playLessonAudio({ text, lang, rate }).ok;
}
