export type AudioAssetOrigin = 'native-recording' | 'neural-pregenerated';

export interface StaticAudioAsset {
  audioId: string;
  lang: 'ms-MY' | 'en-US';
  /** Relative URL served from public/audio/... and cached offline by the PWA service worker */
  src: string;
  /** Optional dedicated slow recording; if omitted, playbackRate = 0.72 is applied cleanly */
  slowSrc?: string;
  speaker: string;
  origin: AudioAssetOrigin;
}

/**
 * Registry of verified static audio clips bundled under public/audio/.
 *
 * Keep entries strictly limited to clips that actually exist on disk and carry valid
 * commercial redistribution rights (native Malaysian speaker recordings or approved
 * neural TTS batch exports). Any audioId not listed here automatically falls back to
 * the browser's highest-ranked local voice and is labeled transparently in the UI.
 */
export const STATIC_AUDIO_MANIFEST: Record<string, StaticAudioAsset> = {};

export function getStaticAudioAsset(audioId?: string): StaticAudioAsset | undefined {
  if (!audioId) return undefined;
  return STATIC_AUDIO_MANIFEST[audioId];
}

export function getStaticAudioCoverage(audioIds: string[]): {
  total: number;
  staticCount: number;
} {
  const unique = Array.from(new Set(audioIds.filter(Boolean)));
  const staticCount = unique.filter((id) => Boolean(STATIC_AUDIO_MANIFEST[id])).length;
  return { total: unique.length, staticCount };
}
