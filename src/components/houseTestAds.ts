import type { SoundEffectId } from '../engine/soundEffects';

export type HouseTestAdId =
  | 'heart-rescue'
  | 'discover-malaysia'
  | 'speak-with-confidence'
  | 'streak-celebration';

export interface HouseTestAdCreative {
  id: HouseTestAdId;
  title: string;
  finalMessage: string;
  badgeText: string;
  beatCaptions: readonly [string, string, string];
  themeClass: string;
  accentCue: SoundEffectId;
}

export const HOUSE_TEST_ADS: readonly HouseTestAdCreative[] = [
  {
    id: 'heart-rescue',
    title: 'Heart Rescue',
    finalMessage: 'More hearts. More learning!',
    badgeText: 'TEST AD · LearnMalayLah',
    beatCaptions: ['Catching fresh hearts…', 'Energy restored!', 'More hearts. More learning!'],
    themeClass: 'house-ad-theme--rescue',
    accentCue: 'comboMilestone',
  },
  {
    id: 'discover-malaysia',
    title: 'Discover Malaysia',
    finalMessage: 'Explore Malaysia through language.',
    badgeText: 'TEST AD · LearnMalayLah',
    beatCaptions: ['Kuala Lumpur', 'Mamak & Pasar Malam', 'Explore Malaysia through language.'],
    themeClass: 'house-ad-theme--malaysia',
    accentCue: 'comboIncrease',
  },
  {
    id: 'speak-with-confidence',
    title: 'Speak With Confidence',
    finalMessage: 'Find your voice in Malay.',
    badgeText: 'TEST AD · LearnMalayLah',
    beatCaptions: ['Start with one phrase…', 'Say it loud & clear!', 'Find your voice in Malay.'],
    themeClass: 'house-ad-theme--speak',
    accentCue: 'tigerCelebrate',
  },
  {
    id: 'streak-celebration',
    title: 'Streak Celebration',
    finalMessage: 'A little progress every day.',
    badgeText: 'TEST AD · LearnMalayLah',
    beatCaptions: ['Keep the flame alive!', 'Milestone unlocked!', 'A little progress every day.'],
    themeClass: 'house-ad-theme--streak',
    accentCue: 'streakIncreased',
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
