import { getMalaysiaWeeklyWindow } from '../src/engine/weeklyWindow';

export const VALID_AVATARS = new Set([
  'rimau-classic',
  'rimau-scholar',
  'rimau-explorer',
  'hibiscus',
  'wau-bulan',
  'teh-tarik',
]);

export const VALID_COURSES = new Set(['en-to-ms', 'ms-to-en']);

/** Server-authoritative XP bounds to prevent client tampering on competitive leaderboards */
export const SERVER_XP_RULES = {
  maxLessonXp: 120,
  maxUnitBonusXp: 50,
  maxReviewXp: 10,
  maxEventAgeMs: 14 * 24 * 60 * 60 * 1000, // 14 days offline queue grace window
  maxFutureSkewMs: 5 * 60 * 1000, // 5 minutes clock skew tolerance
};

export const SERVER_HEARTS_RULES = {
  maxHearts: 5,
  wrongAnswerCost: 1,
  practiceRecovery: 2,
  rewardedAdRecovery: 3,
  autoRefillMs: 60 * 60 * 1000,
  maxRewardedAdsPerDay: 5,
  rewardedAdCooldownMs: 30 * 1000,
};

const EMAIL_LIKE_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SAFE_USERNAME_PATTERN = /^[a-zA-Z0-9 _\-'.]{2,24}$/;

export function validatePublicUsername(raw: unknown): { ok: true; value: string } | { ok: false; error: string } {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Username must be a text string.' };
  }
  const trimmed = raw.trim().replace(/\s+/g, ' ');
  if (trimmed.length === 0) {
    return { ok: true, value: '' };
  }
  if (EMAIL_LIKE_PATTERN.test(trimmed)) {
    return { ok: false, error: 'Please choose a display name instead of an email address.' };
  }
  if (!SAFE_USERNAME_PATTERN.test(trimmed)) {
    return {
      ok: false,
      error: 'Username must be 2–24 characters using letters, numbers, spaces, hyphens, or underscores.',
    };
  }
  return { ok: true, value: trimmed };
}

/**
 * Computes server-authoritative XP for a learning event.
 * Rejects tampered/negative/excessive XP values and guarantees that rewarded ads,
 * heart penalties, or profile updates NEVER award leaderboard XP.
 */
export function computeAuthoritativeEventXp(
  eventType: string,
  payload: Record<string, unknown>,
): { ok: true; awardedXp: number; competitiveEligible: boolean } | { ok: false; error: string } {
  if (eventType === 'lesson_completed') {
    const scorePercent = typeof payload.scorePercent === 'number' ? payload.scorePercent : -1;
    const claimedXp = typeof payload.xpEarned === 'number' ? payload.xpEarned : -1;
    const claimedUnitBonus = typeof payload.unitBonusXp === 'number' ? payload.unitBonusXp : 0;

    if (!Number.isFinite(scorePercent) || scorePercent < 0 || scorePercent > 100) {
      return { ok: false, error: 'Invalid lesson scorePercent.' };
    }
    if (!Number.isFinite(claimedXp) || claimedXp < 0 || claimedXp > SERVER_XP_RULES.maxLessonXp) {
      return { ok: false, error: 'Lesson XP exceeds valid server bounds.' };
    }
    if (
      !Number.isFinite(claimedUnitBonus) ||
      claimedUnitBonus < 0 ||
      claimedUnitBonus > SERVER_XP_RULES.maxUnitBonusXp
    ) {
      return { ok: false, error: 'Unit bonus XP exceeds valid server bounds.' };
    }

    // Server-side deterministic calculation capped by score & valid bounds
    const baseXp = Math.min(Math.round(claimedXp), scorePercent === 100 ? 60 : 45);
    const unitBonus = claimedUnitBonus > 0 ? Math.min(Math.round(claimedUnitBonus), 50) : 0;
    return { ok: true, awardedXp: baseXp + unitBonus, competitiveEligible: true };
  }

  if (eventType === 'review_rated') {
    const rating = payload.rating;
    if (rating !== 'again' && rating !== 'hard' && rating !== 'good' && rating !== 'easy') {
      return { ok: false, error: 'Invalid review rating.' };
    }
    const xp = rating === 'again' ? 2 : 5;
    return { ok: true, awardedXp: xp, competitiveEligible: true };
  }

  if (eventType === 'heart_penalty' || eventType === 'heart_reward' || eventType === 'profile_updated') {
    return { ok: true, awardedXp: 0, competitiveEligible: false };
  }

  return { ok: false, error: `Unsupported event type: ${eventType}` };
}

export function getServerWeeklyWindow(nowMs: number = Date.now()) {
  return getMalaysiaWeeklyWindow(nowMs);
}
