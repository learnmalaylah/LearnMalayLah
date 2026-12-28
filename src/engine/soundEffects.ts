import { ensurePlaybackAudioSession } from './audioSession';

export type SoundEffectId =
  | 'correct'
  | 'incorrect'
  | 'tap'
  | 'select'
  | 'comboIncrease'
  | 'comboMilestone'
  | 'xpEarned'
  | 'streakIncreased'
  | 'achievementUnlocked'
  | 'lessonComplete'
  | 'perfectLesson'
  | 'unitComplete'
  | 'tigerCelebrate';

export interface SoundEffectOptions {
  enabled?: boolean;
  volume?: number;
  comboCount?: number;
  /** Decorative effects automatically duck or defer while Kore/Aoede pronunciation is playing */
  isSpeechPlaying?: boolean;
}

export interface SoundEffectDescriptor {
  id: SoundEffectId;
  label: string;
  description: string;
  category: 'feedback' | 'combo' | 'celebration';
}

export const SOUND_EFFECT_CATALOG: SoundEffectDescriptor[] = [
  {
    id: 'correct',
    label: 'Correct Answer',
    description: 'Warm rising major-third chime',
    category: 'feedback',
  },
  {
    id: 'incorrect',
    label: 'Incorrect Answer',
    description: 'Gentle muted wooden double-tap (non-punitive)',
    category: 'feedback',
  },
  {
    id: 'tap',
    label: 'Button Tap',
    description: 'Crisp subtle UI tactile tick',
    category: 'feedback',
  },
  {
    id: 'select',
    label: 'Answer Select',
    description: 'Soft wooden marimba selection pop',
    category: 'feedback',
  },
  {
    id: 'comboIncrease',
    label: 'Combo Increase',
    description: 'Pitch-escalating chime as consecutive streak grows',
    category: 'combo',
  },
  {
    id: 'comboMilestone',
    label: 'Combo Milestone',
    description: 'Sparkling ascending arpeggio for 3/5/10/15/20 combos',
    category: 'combo',
  },
  {
    id: 'xpEarned',
    label: 'XP Earned',
    description: 'Light shimmering pluck triad',
    category: 'combo',
  },
  {
    id: 'streakIncreased',
    label: 'Daily Streak Increased',
    description: 'Warm uplifting 4-note flame fanfare',
    category: 'celebration',
  },
  {
    id: 'achievementUnlocked',
    label: 'Achievement Unlocked',
    description: 'Resonant golden bell chord',
    category: 'celebration',
  },
  {
    id: 'lessonComplete',
    label: 'Lesson Complete',
    description: 'Joyful pentatonic completion cadence',
    category: 'celebration',
  },
  {
    id: 'perfectLesson',
    label: 'Perfect Lesson',
    description: 'Radiant golden arpeggio with sparkle overtone',
    category: 'celebration',
  },
  {
    id: 'unitComplete',
    label: 'Unit Complete',
    description: 'Triumphant celebratory chord progression',
    category: 'celebration',
  },
  {
    id: 'tigerCelebrate',
    label: 'Rimau Tiger Cheer',
    description: 'Playful friendly purr-chirp flourish',
    category: 'celebration',
  },
];

let sharedCtx: AudioContext | null = null;
let activeOscillators: OscillatorNode[] = [];
let activeGainNodes: GainNode[] = [];

function getAudioContextConstructor(): (new () => AudioContext) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    AudioContext?: new () => AudioContext;
    webkitAudioContext?: new () => AudioContext;
  };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

/**
 * Lazily initializes and resumes Web Audio API after a user interaction
 * to respect mobile Safari / Chrome autoplay policies.
 */
export function unlockSoundEngine(): AudioContext | null {
  ensurePlaybackAudioSession();
  const Ctor = getAudioContextConstructor();
  if (!Ctor) return null;

  if (!sharedCtx) {
    try {
      sharedCtx = new Ctor();
    } catch {
      return null;
    }
  }

  if (sharedCtx.state === 'suspended') {
    void sharedCtx.resume().catch(() => {
      // Autoplay still locked until next direct tap
    });
  }

  return sharedCtx;
}

/**
 * Stops any ringing decorative SFX immediately — called when Kore/Aoede
 * educational speech starts so pronunciation always has top priority.
 */
export function stopSoundEffects(): void {
  const now = sharedCtx?.currentTime ?? 0;
  for (const gain of activeGainNodes) {
    try {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0.0001, now, 0.015);
    } catch {
      // ignore
    }
  }
  for (const osc of activeOscillators) {
    try {
      osc.stop(now + 0.04);
    } catch {
      // already stopped
    }
  }
  activeOscillators = [];
  activeGainNodes = [];
}

interface ToneSpec {
  freq: number;
  endFreq?: number;
  startOffset: number;
  duration: number;
  type: OscillatorType;
  peakGain: number;
  attack?: number;
}

function scheduleTones(ctx: AudioContext, tones: ToneSpec[], masterVolume: number): void {
  const baseTime = ctx.currentTime + 0.008;

  for (const tone of tones) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = tone.type;
    const startAt = baseTime + tone.startOffset;
    const stopAt = startAt + tone.duration + 0.04;
    const attack = tone.attack ?? 0.012;
    const peak = Math.max(0.001, Math.min(0.6, tone.peakGain * masterVolume));

    osc.frequency.setValueAtTime(tone.freq, startAt);
    if (tone.endFreq && tone.endFreq !== tone.freq) {
      osc.frequency.exponentialRampToValueAtTime(tone.endFreq, startAt + tone.duration);
    }

    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.linearRampToValueAtTime(peak, startAt + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + tone.duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    activeOscillators.push(osc);
    activeGainNodes.push(gain);

    osc.onended = () => {
      activeOscillators = activeOscillators.filter((o) => o !== osc);
      activeGainNodes = activeGainNodes.filter((g) => g !== gain);
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {
        // ignore cleanup errors
      }
    };

    osc.start(startAt);
    osc.stop(stopAt);
  }
}

function buildPattern(id: SoundEffectId, comboCount: number): ToneSpec[] {
  // Subtle pitch climb for growing answer combos (capped at +6 semitones)
  const comboStep = Math.min(6, Math.max(0, comboCount - 1));
  const comboRatio = Math.pow(2, comboStep / 12);

  switch (id) {
    case 'tap':
      return [
        { freq: 520, endFreq: 420, startOffset: 0, duration: 0.025, type: 'sine', peakGain: 0.14, attack: 0.004 },
      ];

    case 'select':
      return [
        { freq: 440, endFreq: 540, startOffset: 0, duration: 0.045, type: 'triangle', peakGain: 0.18, attack: 0.005 },
      ];

    case 'correct':
      return [
        { freq: 523.25, startOffset: 0, duration: 0.13, type: 'triangle', peakGain: 0.34 },
        { freq: 659.25, startOffset: 0.065, duration: 0.22, type: 'sine', peakGain: 0.38 },
        { freq: 1046.5, startOffset: 0.065, duration: 0.18, type: 'sine', peakGain: 0.12 },
      ];

    case 'incorrect':
      // Gentle, warm, non-punitive wooden double-tap
      return [
        { freq: 311.13, endFreq: 277.18, startOffset: 0, duration: 0.12, type: 'sine', peakGain: 0.26 },
        { freq: 246.94, endFreq: 220.0, startOffset: 0.1, duration: 0.16, type: 'triangle', peakGain: 0.22 },
      ];

    case 'comboIncrease':
      return [
        { freq: 523.25 * comboRatio, startOffset: 0, duration: 0.11, type: 'triangle', peakGain: 0.3 },
        { freq: 659.25 * comboRatio, startOffset: 0.055, duration: 0.18, type: 'sine', peakGain: 0.34 },
        { freq: 783.99 * comboRatio, startOffset: 0.11, duration: 0.2, type: 'sine', peakGain: 0.2 },
      ];

    case 'comboMilestone':
      return [
        { freq: 523.25, startOffset: 0, duration: 0.12, type: 'triangle', peakGain: 0.32 },
        { freq: 659.25, startOffset: 0.07, duration: 0.14, type: 'triangle', peakGain: 0.34 },
        { freq: 783.99, startOffset: 0.14, duration: 0.16, type: 'sine', peakGain: 0.36 },
        { freq: 1046.5, startOffset: 0.21, duration: 0.34, type: 'sine', peakGain: 0.38 },
        { freq: 1567.98, startOffset: 0.24, duration: 0.28, type: 'sine', peakGain: 0.12 },
      ];

    case 'xpEarned':
      return [
        { freq: 698.46, startOffset: 0, duration: 0.09, type: 'sine', peakGain: 0.22 },
        { freq: 880.0, startOffset: 0.055, duration: 0.11, type: 'sine', peakGain: 0.25 },
        { freq: 1174.66, startOffset: 0.11, duration: 0.2, type: 'triangle', peakGain: 0.24 },
      ];

    case 'streakIncreased':
      return [
        { freq: 440.0, startOffset: 0, duration: 0.12, type: 'triangle', peakGain: 0.3 },
        { freq: 554.37, startOffset: 0.08, duration: 0.14, type: 'triangle', peakGain: 0.32 },
        { freq: 659.25, startOffset: 0.16, duration: 0.16, type: 'sine', peakGain: 0.34 },
        { freq: 880.0, startOffset: 0.24, duration: 0.36, type: 'sine', peakGain: 0.38 },
      ];

    case 'achievementUnlocked':
      return [
        { freq: 587.33, startOffset: 0, duration: 0.15, type: 'triangle', peakGain: 0.3 },
        { freq: 880.0, startOffset: 0.08, duration: 0.18, type: 'sine', peakGain: 0.32 },
        { freq: 1174.66, startOffset: 0.16, duration: 0.42, type: 'sine', peakGain: 0.35 },
        { freq: 1479.98, startOffset: 0.22, duration: 0.38, type: 'sine', peakGain: 0.16 },
      ];

    case 'lessonComplete':
      // Pentatonic uplifting progression (C5 -> D5 -> E5 -> G5 -> C6)
      return [
        { freq: 523.25, startOffset: 0, duration: 0.13, type: 'triangle', peakGain: 0.3 },
        { freq: 587.33, startOffset: 0.08, duration: 0.13, type: 'triangle', peakGain: 0.3 },
        { freq: 659.25, startOffset: 0.16, duration: 0.15, type: 'sine', peakGain: 0.34 },
        { freq: 783.99, startOffset: 0.24, duration: 0.18, type: 'sine', peakGain: 0.35 },
        { freq: 1046.5, startOffset: 0.33, duration: 0.46, type: 'sine', peakGain: 0.38 },
        { freq: 523.25, startOffset: 0.33, duration: 0.46, type: 'triangle', peakGain: 0.18 },
      ];

    case 'perfectLesson':
      return [
        { freq: 523.25, startOffset: 0, duration: 0.12, type: 'triangle', peakGain: 0.3 },
        { freq: 659.25, startOffset: 0.07, duration: 0.12, type: 'triangle', peakGain: 0.32 },
        { freq: 783.99, startOffset: 0.14, duration: 0.14, type: 'sine', peakGain: 0.34 },
        { freq: 1046.5, startOffset: 0.22, duration: 0.2, type: 'sine', peakGain: 0.38 },
        { freq: 1318.51, startOffset: 0.32, duration: 0.26, type: 'sine', peakGain: 0.32 },
        { freq: 1567.98, startOffset: 0.41, duration: 0.5, type: 'sine', peakGain: 0.34 },
        { freq: 1046.5, startOffset: 0.41, duration: 0.5, type: 'triangle', peakGain: 0.2 },
      ];

    case 'unitComplete':
      return [
        { freq: 392.0, startOffset: 0, duration: 0.16, type: 'triangle', peakGain: 0.3 },
        { freq: 523.25, startOffset: 0.1, duration: 0.16, type: 'triangle', peakGain: 0.32 },
        { freq: 659.25, startOffset: 0.2, duration: 0.18, type: 'sine', peakGain: 0.34 },
        { freq: 783.99, startOffset: 0.3, duration: 0.2, type: 'sine', peakGain: 0.36 },
        { freq: 1046.5, startOffset: 0.42, duration: 0.55, type: 'sine', peakGain: 0.4 },
        { freq: 783.99, startOffset: 0.42, duration: 0.55, type: 'triangle', peakGain: 0.22 },
      ];

    case 'tigerCelebrate':
      // Gentle playful purr-chirp harmonic sweep (warm friendly tiger mascot flair)
      return [
        { freq: 210, endFreq: 295, startOffset: 0, duration: 0.11, type: 'triangle', peakGain: 0.28 },
        { freq: 295, endFreq: 440, startOffset: 0.09, duration: 0.14, type: 'sine', peakGain: 0.26 },
        { freq: 659.25, endFreq: 880, startOffset: 0.19, duration: 0.2, type: 'sine', peakGain: 0.28 },
      ];
  }
}

export function playSoundEffect(
  id: SoundEffectId,
  options: SoundEffectOptions = {},
): boolean {
  const { enabled = true, volume = 0.7, comboCount = 1, isSpeechPlaying = false } = options;
  if (!enabled) return false;
  const clampedVol = Math.min(1, Math.max(0, volume));
  if (clampedVol <= 0.001) return false;

  // Educational pronunciation (Kore / Aoede) always takes precedence over decorative fanfare
  const isLongDecorative =
    id === 'comboMilestone' ||
    id === 'lessonComplete' ||
    id === 'perfectLesson' ||
    id === 'unitComplete' ||
    id === 'streakIncreased' ||
    id === 'achievementUnlocked' ||
    id === 'tigerCelebrate';

  if (isSpeechPlaying && isLongDecorative) {
    return false;
  }

  const ctx = unlockSoundEngine();
  if (!ctx) return false;

  // Duck subtle UI clicks/chimes to 20% if educational speech is currently playing
  const effectiveVolume = isSpeechPlaying ? clampedVol * 0.2 : clampedVol;
  const tones = buildPattern(id, comboCount);
  scheduleTones(ctx, tones, effectiveVolume);
  return true;
}
