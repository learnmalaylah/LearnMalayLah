import type { SoundEffectId } from '../engine/soundEffects';

export type HouseTestAdId =
  | 'heart-rescue'
  | 'discover-malaysia'
  | 'speak-with-confidence'
  | 'streak-celebration';

export interface HouseTestAdCreative {
  id: HouseTestAdId;
  title: string;
  /** Exact voice-over narration & final headline */
  finalMessage: string;
  /** Synchronized voice-over subtitle shown during narration for sound-off accessibility */
  voiceOverCaption: string;
  /** Millisecond window [startMs, endMs] when narration caption highlights */
  voiceOverWindowMs: readonly [number, number];
  badgeText: string;
  beatCaptions: readonly [string, string, string];
  themeClass: string;
  accentCue: SoundEffectId;
  audioPath: string;
}

export const HOUSE_TEST_ADS: readonly HouseTestAdCreative[] = [
  {
    id: 'heart-rescue',
    title: 'Heart Rescue',
    finalMessage: 'More hearts, more learning!',
    voiceOverCaption: 'More hearts, more learning!',
    voiceOverWindowMs: [2400, 4600],
    badgeText: 'TEST AD · LearnMalayLah',
    beatCaptions: ['Catching fresh hearts!', 'Energy restored!', 'More hearts, more learning!'],
    themeClass: 'house-ad-theme--rescue',
    accentCue: 'comboMilestone',
    audioPath: '/audio/ads/ad-heart-rescue.mp3',
  },
  {
    id: 'discover-malaysia',
    title: 'Discover Malaysia',
    finalMessage: 'Discover Malaysia, one word at a time!',
    voiceOverCaption: 'Discover Malaysia, one word at a time!',
    voiceOverWindowMs: [1650, 4600],
    badgeText: 'TEST AD · LearnMalayLah',
    beatCaptions: ['Kuala Lumpur', 'Mamak & Pasar Malam', 'Discover Malaysia, one word at a time!'],
    themeClass: 'house-ad-theme--malaysia',
    accentCue: 'comboIncrease',
    audioPath: '/audio/ads/ad-discover-malaysia.mp3',
  },
  {
    id: 'speak-with-confidence',
    title: 'Speak With Confidence',
    finalMessage: 'Find your voice in Malay!',
    voiceOverCaption: 'Find your voice in Malay!',
    voiceOverWindowMs: [2500, 4600],
    badgeText: 'TEST AD · LearnMalayLah',
    beatCaptions: ['Take a breath…', 'Say it loud & clear!', 'Find your voice in Malay!'],
    themeClass: 'house-ad-theme--speak',
    accentCue: 'tigerCelebrate',
    audioPath: '/audio/ads/ad-speak-with-confidence.mp3',
  },
  {
    id: 'streak-celebration',
    title: 'Streak Celebration',
    finalMessage: 'A little progress every day!',
    voiceOverCaption: 'A little progress every day!',
    voiceOverWindowMs: [2000, 4600],
    badgeText: 'TEST AD · LearnMalayLah',
    beatCaptions: ['Spark the streak!', 'Milestone unlocked!', 'A little progress every day!'],
    themeClass: 'house-ad-theme--streak',
    accentCue: 'streakIncreased',
    audioPath: '/audio/ads/ad-streak-celebration.mp3',
  },
] as const;

let lastShownAdId: HouseTestAdId | null = null;

export function getHouseTestAdById(id: HouseTestAdId): HouseTestAdCreative {
  return HOUSE_TEST_ADS.find((ad) => ad.id === id) ?? HOUSE_TEST_ADS[0];
}

/**
 * Picks a randomized house test advertisement while avoiding back-to-back repeats.
 */
export function pickNextHouseTestAd(randomFn: () => number = Math.random): HouseTestAdCreative {
  const pool =
    lastShownAdId && HOUSE_TEST_ADS.length > 1
      ? HOUSE_TEST_ADS.filter((ad) => ad.id !== lastShownAdId)
      : HOUSE_TEST_ADS;
  const idx = Math.floor(Math.max(0, Math.min(0.999999, randomFn())) * pool.length);
  const chosen = pool[idx] ?? HOUSE_TEST_ADS[0];
  lastShownAdId = chosen.id;
  return chosen;
}

export function resetHouseTestAdRotation(): void {
  lastShownAdId = null;
}
