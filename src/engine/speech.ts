import { getStaticAudioAsset } from '../curriculum/audioManifest';

export interface SpeechAvailability {
  supported: boolean;
  hasMalayVoice: boolean;
  hasEnglishVoice: boolean;
  bestMalayVoiceName: string | null;
  bestEnglishVoiceName: string | null;
}

export interface AudioPlaybackResult {
  ok: boolean;
  source: 'static' | 'device-tts' | 'unavailable';
  voiceName?: string;
}

export interface PlayAudioOptions {
  audioId?: string;
  text: string;
  lang?: 'ms-MY' | 'en-US';
  rate?: number;
  slow?: boolean;
  onStart?: () => void;
  onEnd?: () => void;
}

let cachedVoices: SpeechSynthesisVoice[] = [];
let voicesListenerAttached = false;
let activeHtmlAudio: HTMLAudioElement | null = null;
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

export function stopSpeech(): void {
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
}

/**
 * Static-first audio playback:
 * 1. Plays bundled/cached prerecorded or pre-generated static clip when available in STATIC_AUDIO_MANIFEST.
 * 2. Falls back cleanly to the highest-ranked browser speech voice with async voice list support.
 */
export function playLessonAudio({
  audioId,
  text,
  lang = 'ms-MY',
  rate = 0.94,
  slow = false,
  onStart,
  onEnd,
}: PlayAudioOptions): AudioPlaybackResult {
  stopSpeech();

  const staticAsset = getStaticAudioAsset(audioId);
  if (staticAsset && typeof Audio !== 'undefined') {
    try {
      const targetSrc = slow && staticAsset.slowSrc ? staticAsset.slowSrc : staticAsset.src;
      let audio = audioElementCache.get(targetSrc);
      if (!audio) {
        audio = new Audio(targetSrc);
        audio.preload = 'auto';
        audioElementCache.set(targetSrc, audio);
      }

      audio.currentTime = 0;
      audio.playbackRate = slow && !staticAsset.slowSrc ? 0.72 : 1.0;
      audio.onended = () => {
        activeHtmlAudio = null;
        onEnd?.();
      };
      audio.onerror = () => {
        activeHtmlAudio = null;
        onEnd?.();
      };

      activeHtmlAudio = audio;
      onStart?.();
      void audio.play().catch(() => {
        activeHtmlAudio = null;
        onEnd?.();
      });

      return { ok: true, source: 'static', voiceName: staticAsset.speaker };
    } catch {
      // Fall through cleanly to browser voice fallback
    }
  }

  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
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

/** Backwards-compatible wrapper used by existing callers and tests */
export function speakText(
  text: string,
  lang: 'ms-MY' | 'en-US' = 'ms-MY',
  rate: number = 0.94,
): boolean {
  return playLessonAudio({ text, lang, rate }).ok;
}
