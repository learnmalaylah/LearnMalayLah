export interface CelebrationTimingConfig {
  /** Correct-answer animated checkmark overlay (300-500ms) */
  checkmarkMs: number;
  /** Floating +XP micro-indicator (600-900ms) */
  floatingXpMs: number;
  /** 3-answer combo overlay (~1000ms) */
  combo3Ms: number;
  /** 5-answer combo overlay (~1200ms) */
  combo5Ms: number;
  /** 10-answer combo overlay (~1500ms) */
  combo10Ms: number;
  /** Larger 15/20 milestones (<= 2000ms during ordinary lessons) */
  comboMajorMs: number;
  /** Temporary Rimau companion peek duration */
  rimauPeekMs: number;
}

export const DEFAULT_CELEBRATION_TIMINGS: CelebrationTimingConfig = {
  checkmarkMs: 440,
  floatingXpMs: 820,
  combo3Ms: 1000,
  combo5Ms: 1200,
  combo10Ms: 1500,
  comboMajorMs: 1900,
  rimauPeekMs: 1150,
};

/**
 * Resolves the auto-dismiss duration for an in-lesson combo milestone overlay.
 * Kept strictly <= 2000ms for ordinary lessons so progression stays snappy.
 */
export function getComboOverlayDurationMs(
  threshold: number,
  timings: CelebrationTimingConfig = DEFAULT_CELEBRATION_TIMINGS,
): number {
  if (threshold <= 3) return timings.combo3Ms;
  if (threshold <= 5) return timings.combo5Ms;
  if (threshold <= 10) return timings.combo10Ms;
  return Math.min(2000, timings.comboMajorMs);
}
