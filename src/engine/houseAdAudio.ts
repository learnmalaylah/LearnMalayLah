/**
 * Synchronized House Advertisement Audio Controller (Music + Natural Narration + SFX).
 *
 * Mobile & Offline Reliability Guarantees:
 *  - Unlocked synchronously inside the learner's explicit "Watch Ad" tap (`unlockHouseAdAudio`).
 *  - Stops any playing lesson TTS/MP3 (`stopSpeech`) and SFX (`stopSoundEffects`) before playback
 *    so music, narration, and lesson audio NEVER overlap.
 *  - Preloads lightweight local MP3 tracks (`/audio/ads/ad-*.mp3`, ~40 KB each) with RAM cache
 *    so playback starts cleanly and works offline via Workbox precache/runtime cache.
 *  - Supports exact-position pause/resume on backgrounding (`visibilitychange` / `pagehide`).
 *  - Supports instant mute/unmute toggle without restarting the soundtrack.
 *  - Stops and releases all audio nodes/elements immediately on skip, completion, or unmount.
 */

import type { HouseTestAdId } from '../components/houseTestAds';
import { ensurePlaybackAudioSession } from './audioSession';
import { stopGamificationAudio } from './gamificationAudio';
import { stopSoundEffects } from './soundEffects';
import { stopSpeech } from './speech';

export const HOUSE_AD_AUDIO_PATHS: Record<HouseTestAdId, string> = {
  'heart-rescue': '/audio/ads/ad-heart-rescue.mp3',
  'discover-malaysia': '/audio/ads/ad-discover-malaysia.mp3',
  'speak-with-confidence': '/audio/ads/ad-speak-with-confidence.mp3',
  'streak-celebration': '/audio/ads/ad-streak-celebration.mp3',
};

let sharedAdAudioEl: HTMLAudioElement | null = null;
const preloadedUrls = new Set<string>();
const objectUrlCache = new Map<string, string>();

function isBrowserAudioEnv(): boolean {
  return typeof window !== 'undefined' && typeof Audio !== 'undefined';
}

function isJsdomEnv(): boolean {
  return typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent || '');
}

/**
 * Call synchronously inside the user's explicit "Watch Ad" click handler so iOS Safari
 * and Android Chrome grant autoplay permission for the house ad soundtrack.
 */
export function unlockHouseAdAudio(): void {
  if (!isBrowserAudioEnv() || isJsdomEnv()) return;
  ensurePlaybackAudioSession();
  if (!sharedAdAudioEl) {
    sharedAdAudioEl = new Audio();
    sharedAdAudioEl.preload = 'auto';
    sharedAdAudioEl.setAttribute('playsinline', 'true');
  }
  try {
    // Prime element silently during user gesture if currently idle
    if (sharedAdAudioEl.paused && !sharedAdAudioEl.src) {
      sharedAdAudioEl.muted = true;
      sharedAdAudioEl.load();
    }
  } catch {
    // Ignore benign unlock errors on restricted platforms
  }
}

/**
 * Preloads lightweight local MP3 audio into browser cache / blob URL for instant playback.
 */
export async function preloadHouseAdAudio(adId: HouseTestAdId): Promise<void> {
  if (!isBrowserAudioEnv() || isJsdomEnv()) return;
  const path = HOUSE_AD_AUDIO_PATHS[adId];
  if (!path || preloadedUrls.has(path)) return;
  preloadedUrls.add(path);
  try {
    const res = await fetch(path, { cache: 'force-cache' });
    if (!res.ok) return;
    const blob = await res.blob();
    if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
      const objUrl = URL.createObjectURL(blob);
      objectUrlCache.set(path, objUrl);
    }
  } catch {
    preloadedUrls.delete(path);
  }
}

export interface HouseAdAudioController {
  start: (adId: HouseTestAdId, options: { muted: boolean; offsetSec?: number }) => void;
  pause: () => void;
  resume: () => void;
  setMuted: (muted: boolean) => void;
  stop: () => void;
  getCurrentTimeSec: () => number;
}

export function createHouseAdAudioController(): HouseAdAudioController {
  let audioEl: HTMLAudioElement | null = null;
  let pausedAtSec = 0;
  let isActive = false;
  let isMuted = false;

  const stop = () => {
    isActive = false;
    pausedAtSec = 0;
    if (audioEl) {
      try {
        audioEl.pause();
        audioEl.currentTime = 0;
        audioEl.removeAttribute('src');
        audioEl.load();
      } catch {
        // Ignore teardown errors
      }
      audioEl = null;
    }
  };

  const start = (adId: HouseTestAdId, options: { muted: boolean; offsetSec?: number }) => {
    stop();
    // Prevent any overlap with lesson narration, UI SFX, or celebration audio
    stopSpeech();
    stopSoundEffects();
    stopGamificationAudio();

    isMuted = options.muted;
    pausedAtSec = Math.max(0, options.offsetSec ?? 0);
    isActive = true;

    if (!isBrowserAudioEnv() || isJsdomEnv()) return;

    ensurePlaybackAudioSession();
    const path = HOUSE_AD_AUDIO_PATHS[adId];
    const src = objectUrlCache.get(path) ?? path;

    const el = sharedAdAudioEl ?? new Audio();
    sharedAdAudioEl = el;
    audioEl = el;

    try {
      el.pause();
      el.src = src;
      el.loop = false;
      el.muted = isMuted;
      el.volume = isMuted ? 0 : 0.92;
      el.currentTime = pausedAtSec;
      const playPromise = el.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        void playPromise.catch(() => {
          // Graceful fallback if browser blocks autoplay: synchronized captions remain visible
        });
      }
    } catch {
      // Captions ensure full comprehension without sound
    }
  };

  const pause = () => {
    if (!isActive || !audioEl) return;
    try {
      pausedAtSec = Number.isFinite(audioEl.currentTime) ? audioEl.currentTime : pausedAtSec;
      audioEl.pause();
    } catch {
      // ignore
    }
  };

  const resume = () => {
    if (!isActive || !audioEl) return;
    try {
      if (Number.isFinite(pausedAtSec) && pausedAtSec > 0) {
        audioEl.currentTime = pausedAtSec;
      }
      audioEl.muted = isMuted;
      audioEl.volume = isMuted ? 0 : 0.92;
      const p = audioEl.play();
      if (p && typeof p.catch === 'function') {
        void p.catch(() => {});
      }
    } catch {
      // ignore
    }
  };

  const setMuted = (muted: boolean) => {
    isMuted = muted;
    if (audioEl) {
      audioEl.muted = muted;
      audioEl.volume = muted ? 0 : 0.92;
    }
  };

  const getCurrentTimeSec = () => {
    if (audioEl && Number.isFinite(audioEl.currentTime)) {
      return audioEl.currentTime;
    }
    return pausedAtSec;
  };

  return {
    start,
    pause,
    resume,
    setMuted,
    stop,
    getCurrentTimeSec,
  };
}
