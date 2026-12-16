import { getStaticAudioAsset } from '../curriculum/audioManifest';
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
}

let cachedVoices: SpeechSynthesisVoice[] = [];
let voicesListenerAttached = false;
let activeHtmlAudio: HTMLAudioElement | null = null;
let activeOnEnd: (() => void) | null = null;
const audioElementCache = new Map<string, HTMLAudioElement>();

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

    // Exact locale match (ms-my or en-us)
    if (vLang === targetLang) score += 40;
    else if (targetPrefix === 'en' && (vLang === 'en-gb' || vLang === 'en-au' || vLang === 'en-my')) {
      score += 28;
    } else {
      score += 15;
    }

    // Strongly prefer natural / neural / enhanced / studio voices
    if (name.includes('neural') || name.includes('natural')) score += 60;
    if (name.includes('enhanced') || name.includes('premium') || name.includes('siri')) score += 45;
    if (name.includes('google')) score += 35;

    // Specific higher-quality named voices on Apple / Windows / Chrome platforms
    if (targetPrefix === 'ms') {
      if (name.includes('yasmin') || name.includes('osman') || name.includes('amira')) {
        score += 40;
      }
    } else {
      if (
        name.includes('samantha') ||
        name.includes('ava') ||
        name.includes('jenny') ||
        name.includes('aria') ||
        name.includes('daniel') ||
        name.includes('karen')
      ) {
        score += 25;
      }
    }

    // Penalize noticeably robotic compact/legacy engines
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

export function stopSpeech(): void {
  const previousOnEnd = activeOnEnd;
  activeOnEnd = null;

  if (activeHtmlAudio) {
    try {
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
  onStart,
  onEnd,
  onFailure,
}: {
  src: string;
  playbackRate: number;
  onStart?: () => void;
  onEnd?: () => void;
  onFailure?: () => void;
}): void {
  let audio = audioElementCache.get(src);
  if (!audio) {
    audio = new Audio(src);
    audio.preload = 'auto';
    audioElementCache.set(src, audio);
  }

  audio.currentTime = 0;
  audio.playbackRate = playbackRate;
  audio.onended = () => {
    activeHtmlAudio = null;
    if (activeOnEnd === onEnd) activeOnEnd = null;
    onEnd?.();
  };
  audio.onerror = () => {
    activeHtmlAudio = null;
    if (activeOnEnd === onEnd) activeOnEnd = null;
    if (onFailure) {
      onFailure();
    } else {
      onEnd?.();
    }
  };

  activeHtmlAudio = audio;
  activeOnEnd = onEnd ?? null;
  onStart?.();
  void audio.play().catch(() => {
    activeHtmlAudio = null;
    if (activeOnEnd === onEnd) activeOnEnd = null;
    if (onFailure) {
      onFailure();
    } else {
      onEnd?.();
    }
  });
}

/**
 * Static-first audio playback:
 * 1. Plays bundled/cached prerecorded or pre-generated static MP3 clip when available in STATIC_AUDIO_MANIFEST.
 * 2. Automatically uses the lazy-loaded inline MP3 bundle inside blob: preview environments or if static fetch fails.
 * 3. Falls back cleanly to the highest-ranked browser speech voice when no static clip exists.
 */
export function playLessonAudio(options: PlayAudioOptions): AudioPlaybackResult {
  const { audioId, slow = false, onStart, onEnd } = options;
  stopSpeech();
  stopSoundEffects();

  const staticAsset = getStaticAudioAsset(audioId);
  if (staticAsset && typeof Audio !== 'undefined') {
    const targetSrc = slow && staticAsset.slowSrc ? staticAsset.slowSrc : staticAsset.src;
    const playbackRate = slow && !staticAsset.slowSrc ? 0.72 : 1.0;
    const isBlobPreview = typeof window !== 'undefined' && window.location?.protocol === 'blob:';

    const playInlineOrBrowserFallback = () => {
      void loadInlineAudioBundle().then((bundle) => {
        const inlineUri = bundle[staticAsset.audioId];
        if (inlineUri) {
          playHtmlAudioSrc({
            src: inlineUri,
            playbackRate,
            onEnd,
            onFailure: () => {
              speakWithBrowserFallback(options);
            },
          });
        } else {
          speakWithBrowserFallback(options);
        }
      });
    };

    try {
      if (isBlobPreview) {
        onStart?.();
        playInlineOrBrowserFallback();
        return { ok: true, source: 'static', voiceName: staticAsset.speaker };
      }

      playHtmlAudioSrc({
        src: targetSrc,
        playbackRate,
        onStart,
        onEnd,
        onFailure: playInlineOrBrowserFallback,
      });

      return { ok: true, source: 'static', voiceName: staticAsset.speaker };
    } catch {
      // Fall through cleanly to browser voice fallback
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
