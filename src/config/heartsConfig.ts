/**
 * Centrally configurable Heart System rules for LearnMalayLah.
 *
 * Mirrored in the Cloudflare Worker API (worker/hearts.ts) so client and server
 * enforce identical caps, refill intervals, and reward amounts.
 */

export interface HeartsConfig {
  /** Maximum heart capacity (non-premium learners) */
  maxHearts: number;
  /** Starting hearts for brand-new learners */
  startingHearts: number;
  /** Hearts deducted on a genuine first-pass incorrect graded answer */
  wrongAnswerCost: number;
  /** Hearts restored when completing a rewarded ad (capped at maxHearts) */
  rewardedAdRecovery: number;
  /** Hearts restored when completing a free Heart Recovery Practice (capped at maxHearts) */
  practiceRecovery: number;
  /** Minutes required to automatically regenerate +1 heart */
  autoRefillMinutes: number;
  /** Maximum rewarded ad claims per rolling 24h / UTC day */
  maxRewardedAdsPerDay: number;
  /** Minimum cooldown in seconds between rewarded ad claims */
  rewardedAdCooldownSeconds: number;
  /** Number of questions in a Heart Recovery Practice session (3–5) */
  practiceQuestionCount: number;
  /** Learners can always finish an already-started lesson even if hearts hit 0 */
  allowFinishInProgressLessonAtZero: boolean;
  /** Starting a new ordinary lesson requires >= 1 heart when hearts are enabled */
  requireHeartToStartNewLesson: boolean;
}

export const HEARTS_CONFIG: HeartsConfig = {
  maxHearts: 5,
  startingHearts: 5,
  wrongAnswerCost: 1,
  rewardedAdRecovery: 3,
  practiceRecovery: 2,
  autoRefillMinutes: 60,
  maxRewardedAdsPerDay: 5,
  rewardedAdCooldownSeconds: 30,
  practiceQuestionCount: 4,
  allowFinishInProgressLessonAtZero: true,
  requireHeartToStartNewLesson: true,
};

export const AUTO_REFILL_INTERVAL_MS = HEARTS_CONFIG.autoRefillMinutes * 60 * 1000;
