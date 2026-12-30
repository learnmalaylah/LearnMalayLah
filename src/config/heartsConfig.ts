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
  /** Hearts restored instantly via unlimited Private Beta Free Heart Recovery Gift (capped at maxHearts) */
  freeBetaRecovery: number;
  /** Consecutive first-pass correct answers needed to earn +1 bonus heart */
  comboHeartRecoveryInterval: number;
  /** Hearts restored per comboHeartRecoveryInterval consecutive correct answers */
  comboHeartRecoveryAmount: number;
  /** Minutes required to automatically regenerate +1 heart */
  autoRefillMinutes: number;
  /** Maximum rewarded ad claims per rolling 24h / UTC day */
  maxRewardedAdsPerDay: number;
  /** Minimum cooldown in seconds between rewarded ad claims */
  rewardedAdCooldownSeconds: number;
  /** Number of questions in a Heart Recovery Practice session (3–5) */
  practiceQuestionCount: number;
  /** Block in-progress lesson progression when hearts hit 0 and automatically open recovery popup */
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
  freeBetaRecovery: 2,
  comboHeartRecoveryInterval: 3,
  comboHeartRecoveryAmount: 1,
  autoRefillMinutes: 60,
  maxRewardedAdsPerDay: 5,
  rewardedAdCooldownSeconds: 30,
  practiceQuestionCount: 4,
  allowFinishInProgressLessonAtZero: false,
  requireHeartToStartNewLesson: true,
};

export const AUTO_REFILL_INTERVAL_MS = HEARTS_CONFIG.autoRefillMinutes * 60 * 1000;
