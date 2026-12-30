/**
 * Centralized Pre-Generated Gamification Celebration Audio Controller.
 *
 * Zero-cost local MP3s (`/audio/gamification/*.mp3`) featuring original upbeat
 * music, synchronized SFX, and natural Kore (ms-MY) / Aoede (en-US) voice-overs.
 *
 * Guarantees:
 *  - Unlocked synchronously on user interactions (`unlockGamificationAudio`).
 *  - Stops any playing lesson TTS (`stopSpeech`) or UI SFX (`stopSoundEffects`)
 *    so audio streams NEVER overlap.
 *  - Respects user sound settings and provides captions for every clip.
 *  - Automatically stops when the page is backgrounded or unloaded.
 */

import { ensurePlaybackAudioSession } from './audioSession';
import { stopSoundEffects } from './soundEffects';
import { stopSpeech } from './speech';

export type GamificationAudioId =
  | 'streak-hebat'
  | 'streak-syabas'
  | 'streak-milestone'
  | 'streak-legend'
  | 'heart-ad-reward'
  | 'heart-free-gift'
  | 'heart-combo-bagus'
  | 'heart-combo-hebat'
  | 'heart-combo-great'
  | 'lesson-complete'
  | 'lesson-perfect'
  | 'unit-complete'
  | 'chapter-complete'
  | 'speaking-milestone'
  | 'achievement-unlock'
  | 'passport-stamp';

export interface GamificationAudioMeta {
  id: GamificationAudioId;
  path: string;
  captionEn: string;
  captionMs: string;
}

export const GAMIFICATION_AUDIO_CATALOG: Record<GamificationAudioId, GamificationAudioMeta> = {
  'streak-hebat': {
    id: 'streak-hebat',
    path: '/audio/gamification/streak-hebat.mp3',
    captionEn: 'Hebat! Keep your streak going!',
    captionMs: 'Hebat! Teruskan rentetan harian anda!',
  },
  'streak-syabas': {
    id: 'streak-syabas',
    path: '/audio/gamification/streak-syabas.mp3',
    captionEn: 'Syabas! Another day of learning!',
    captionMs: 'Syabas! Satu lagi hari pembelajaran!',
  },
  'streak-milestone': {
    id: 'streak-milestone',
    path: '/audio/gamification/streak-milestone.mp3',
    captionEn: 'Syabas! What an amazing milestone!',
    captionMs: 'Syabas! Pencapaian yang luar biasa!',
  },
  'streak-legend': {
    id: 'streak-legend',
    path: '/audio/gamification/streak-legend.mp3',
    captionEn: 'Luar biasa! You are unstoppable!',
    captionMs: 'Luar biasa! Semangat anda tiada tandingan!',
  },
  'heart-ad-reward': {
    id: 'heart-ad-reward',
    path: '/audio/gamification/heart-ad-reward.mp3',
    captionEn: 'More hearts, more learning!',
    captionMs: 'Lebih nyawa, lebih banyak belajar!',
  },
  'heart-free-gift': {
    id: 'heart-free-gift',
    path: '/audio/gamification/heart-free-gift.mp3',
    captionEn: "Let's keep going!",
    captionMs: 'Jom teruskan belajar!',
  },
  'heart-combo-bagus': {
    id: 'heart-combo-bagus',
    path: '/audio/gamification/heart-combo-bagus.mp3',
    captionEn: 'Bagus! +1 Heart restored!',
    captionMs: 'Bagus! +1 Nyawa dipulihkan!',
  },
  'heart-combo-hebat': {
    id: 'heart-combo-hebat',
    path: '/audio/gamification/heart-combo-hebat.mp3',
    captionEn: 'Hebat! +1 Heart restored!',
    captionMs: 'Hebat! +1 Nyawa dipulihkan!',
  },
  'heart-combo-great': {
    id: 'heart-combo-great',
    path: '/audio/gamification/heart-combo-great.mp3',
    captionEn: "You're doing great! +1 Heart restored!",
    captionMs: 'Hebat sekali! +1 Nyawa dipulihkan!',
  },
  'lesson-complete': {
    id: 'lesson-complete',
    path: '/audio/gamification/lesson-complete.mp3',
    captionEn: 'Tahniah! Lesson complete!',
    captionMs: 'Tahniah! Pelajaran selesai!',
  },
  'lesson-perfect': {
    id: 'lesson-perfect',
    path: '/audio/gamification/lesson-perfect.mp3',
    captionEn: 'Sempurna! A perfect lesson!',
    captionMs: 'Sempurna! Pelajaran tanpa kesilapan!',
  },
  'unit-complete': {
    id: 'unit-complete',
    path: '/audio/gamification/unit-complete.mp3',
    captionEn: 'Tahniah! Unit complete!',
    captionMs: 'Tahniah! Unit selesai!',
  },
  'chapter-complete': {
    id: 'chapter-complete',
    path: '/audio/gamification/chapter-complete.mp3',
    captionEn: 'Syabas! You completed the chapter!',
    captionMs: 'Syabas! Anda berjaya menamatkan bab ini!',
  },
  'speaking-milestone': {
    id: 'speaking-milestone',
    path: '/audio/gamification/speaking-milestone.mp3',
    captionEn: 'Syabas! Great job speaking Malay!',
    captionMs: 'Syabas! Hebat bertutur dengan yakin!',
  },
  'achievement-unlock': {
    id: 'achievement-unlock',
    path: '/audio/gamification/achievement-unlock.mp3',
    captionEn: 'Hebat! New achievement unlocked!',
    captionMs: 'Hebat! Pencapaian baharu dibuka!',
  },
  'passport-stamp': {
    id: 'passport-stamp',
    path: '/audio/gamification/passport-stamp.mp3',
    captionEn: 'Selamat datang! New passport stamp!',
    captionMs: 'Selamat datang! Cop pasport baharu!',
  },
};

let sharedGamifAudioEl: HTMLAudioElement | null = null;
const preloadedPaths = new Set<string>();
const objectUrlCache = new Map<string, string>();
let visibilityWired = false;

function isBrowserAudioEnv(): boolean {
  return typeof window !== 'undefined' && typeof Audio !== 'undefined';
}

function isJsdomEnv(): boolean {
  return typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent || '');
}

function wireVisibilityStop(): void {
  if (visibilityWired || typeof document === 'undefined') return;
  visibilityWired = true;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      stopGamificationAudio();
    }
  });
  window.addEventListener('pagehide', () => {
    stopGamificationAudio();
  });
}

export function unlockGamificationAudio(): void {
  if (!isBrowserAudioEnv() || isJsdomEnv()) return;
  wireVisibilityStop();
  ensurePlaybackAudioSession();
  if (!sharedGamifAudioEl) {
    sharedGamifAudioEl = new Audio();
    sharedGamifAudioEl.preload = 'auto';
    sharedGamifAudioEl.setAttribute('playsinline', 'true');
  }
  try {
    if (sharedGamifAudioEl.paused && !sharedGamifAudioEl.src) {
      sharedGamifAudioEl.muted = true;
      sharedGamifAudioEl.load();
    }
  } catch {
    // ignore benign unlock errors
  }
}

export async function preloadGamificationAudio(id: GamificationAudioId): Promise<void> {
  if (!isBrowserAudioEnv() || isJsdomEnv()) return;
  const meta = GAMIFICATION_AUDIO_CATALOG[id];
  if (!meta || preloadedPaths.has(meta.path)) return;
  preloadedPaths.add(meta.path);
  try {
    const res = await fetch(meta.path, { cache: 'force-cache' });
    if (!res.ok) return;
    const blob = await res.blob();
    if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
      objectUrlCache.set(meta.path, URL.createObjectURL(blob));
    }
  } catch {
    preloadedPaths.delete(meta.path);
  }
}

export function stopGamificationAudio(): void {
  if (!sharedGamifAudioEl) return;
  try {
    sharedGamifAudioEl.pause();
    sharedGamifAudioEl.currentTime = 0;
  } catch {
    // ignore
  }
}

export function playGamificationAudio(
  id: GamificationAudioId,
  options?: { enabled?: boolean; volume?: number },
): void {
  if (options?.enabled === false) return;
  stopGamificationAudio();
  // Prevent overlapping with lesson speech or short UI SFX
  stopSpeech();
  stopSoundEffects();

  if (!isBrowserAudioEnv() || isJsdomEnv()) return;
  wireVisibilityStop();
  ensurePlaybackAudioSession();

  const meta = GAMIFICATION_AUDIO_CATALOG[id];
  if (!meta) return;

  const el = sharedGamifAudioEl ?? new Audio();
  sharedGamifAudioEl = el;
  const src = objectUrlCache.get(meta.path) ?? meta.path;
  const vol = Math.max(0, Math.min(1, options?.volume ?? 0.9));

  try {
    el.pause();
    el.src = src;
    el.loop = false;
    el.muted = false;
    el.volume = vol;
    el.currentTime = 0;
    const p = el.play();
    if (p && typeof p.catch === 'function') {
      void p.catch(() => {
        // Captions remain visible when autoplay is blocked
      });
    }
  } catch {
    // Graceful silent fallback; visual + caption still display
  }
}
