import type { ComponentProps } from 'react';
import type { RimauMascot } from './RimauMascot';

export type HouseTestAdId =
  | 'heart-rescue'
  | 'discover-malaysia'
  | 'speak-with-confidence'
  | 'streak-celebration';

export interface HouseTestAdCreative {
  id: HouseTestAdId;
  title: string;
  tagline: string;
  subline: string;
  badgeText: string;
  rimauMood: NonNullable<ComponentProps<typeof RimauMascot>['mood']>;
  themeClass: string;
  accentIcon: 'heart' | 'compass' | 'mic' | 'flame';
}

export const HOUSE_TEST_ADS: readonly HouseTestAdCreative[] = [
  {
    id: 'heart-rescue',
    title: 'Heart Rescue',
    tagline: 'Rimau has fresh hearts ready for your next lesson!',
    subline: 'Mistakes help you remember — keep learning with zero pressure.',
    badgeText: 'TEST AD · HOUSE PREVIEW',
    rimauMood: 'thumbs-up',
    themeClass: 'house-ad-stage--rescue',
    accentIcon: 'heart',
  },
  {
    id: 'discover-malaysia',
    title: 'Discover Malaysia',
    tagline: 'Journey through 20 authentic Malaysian units!',
    subline: 'From KL Arrival and Mamak stalls to Pasar Malam & Travel Passport stamps.',
    badgeText: 'TEST AD · HOUSE PREVIEW',
    rimauMood: 'waving',
    themeClass: 'house-ad-stage--malaysia',
    accentIcon: 'compass',
  },
  {
    id: 'speak-with-confidence',
    title: 'Speak With Confidence',
    tagline: 'Hear real Malaysian Malay & natural English.',
    subline: 'Practice 351 studio-clear Kore & Aoede recordings at normal or slow speed.',
    badgeText: 'TEST AD · HOUSE PREVIEW',
    rimauMood: 'cheering',
    themeClass: 'house-ad-stage--speak',
    accentIcon: 'mic',
  },
  {
    id: 'streak-celebration',
    title: 'Streak Celebration',
    tagline: '5 minutes a day builds lasting fluency!',
    subline: 'Keep your daily Malaysian learning flame glowing with Rimau.',
    badgeText: 'TEST AD · HOUSE PREVIEW',
    rimauMood: 'jumping',
    themeClass: 'house-ad-stage--streak',
    accentIcon: 'flame',
  },
] as const;

let lastShownAdId: HouseTestAdId | null = null;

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
