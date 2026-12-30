import type { CourseDirection } from '../curriculum/types';

export type LearningGoal =
  | 'living-in-malaysia'
  | 'moving-soon'
  | 'family-partner'
  | 'travel'
  | 'improve-english';

export type ExperienceLevel = 'brand-new' | 'know-basics' | 'conversational';

export type ThemePreference = 'system' | 'light' | 'dark';

export type ReducedMotionPreference = 'system' | 'on' | 'off';

export type AvatarId =
  | 'rimau-classic'
  | 'rimau-scholar'
  | 'rimau-explorer'
  | 'hibiscus'
  | 'wau-bulan'
  | 'teh-tarik';

export type AccountAuthMode = 'guest' | 'google' | 'email' | 'dev';

export type CloudSyncStatus = 'local-only' | 'synced' | 'syncing' | 'pending' | 'error';

export interface UserProfile {
  onboardingCompleted: boolean;
  activeCourse: CourseDirection;
  learningGoal: LearningGoal;
  experienceLevel: ExperienceLevel;
  dailyGoalMinutes: 5 | 10 | 15;
  theme: ThemePreference;
  audioEnabled: boolean;
  speechRate: number;
  streakEnabled: boolean;
  sfxEnabled: boolean;
  sfxVolume: number;
  hapticsEnabled: boolean;
  mascotAnimationsEnabled: boolean;
  celebrationsEnabled: boolean;
  reducedMotion: ReducedMotionPreference;
  /** Public learner display name (never an email address) */
  username?: string;
  /** Selected Malaysian-themed avatar ID */
  avatarId?: AvatarId;
  /** Explicit opt-in for appearing on the public weekly XP leaderboard */
  leaderboardOptIn?: boolean;
  /** Teen/adult privacy safeguard acknowledgment (13+ for public leaderboard/account features) */
  ageConfirmed13Plus?: boolean;
  /** Optional local reminder preference (no push notifications unless explicitly granted) */
  remindersEnabled?: boolean;
}

export interface StreakState {
  current: number;
  longest: number;
  lastActiveDate: string | null;
}

export interface LessonProgressRecord {
  lessonId: string;
  courseId: CourseDirection;
  status: 'not_started' | 'in_progress' | 'completed' | 'mastered';
  bestScore: number;
  lastScore: number;
  attempts: number;
  completedAt: number | null;
  masteredAt: number | null;
}

export interface ReviewItemRecord {
  itemId: string;
  courseId: CourseDirection;
  lessonId: string;
  ease: number;
  intervalDays: number;
  repetitions: number;
  dueAt: number;
  lastResult: 'again' | 'hard' | 'good' | 'easy' | null;
  lastReviewedAt: number | null;
}

export interface PassportStampRecord {
  stampId: string;
  unitId: string;
  courseId: CourseDirection;
  unitOrder: number;
  earnedAt: number;
  bonusXpAwarded: number;
}

export interface HeartsState {
  current: number;
  max: number;
  /** Epoch ms anchor used to calculate +1 auto-refill every 60 minutes */
  lastRefillAt: number;
  /** Highest observed local clock ms — guards against casual backward clock manipulation */
  lastObservedClockMs: number;
  /** Bounded set of processed graded-wrong submission keys (duplicate-penalty prevention) */
  processedPenaltyIds: string[];
  /** Bounded set of processed recovery transaction IDs (practice / rewarded ad idempotency) */
  processedRewardIds: string[];
  /** Count of rewarded ad claims on adClaimsDateKey */
  adClaimsToday: number;
  /** YYYY-MM-DD UTC date key for daily ad frequency cap */
  adClaimsDateKey: string | null;
  /** Epoch ms of last rewarded ad claim for cooldown enforcement */
  lastAdClaimAt: number | null;
}

/**
 * Future monetization readiness (Stage 10).
 * No billing or payment pages are exposed during Private Beta.
 */
export interface EntitlementsState {
  tier: 'free' | 'premium';
  unlimitedHearts: boolean;
  adFree: boolean;
  extraFeatures: string[];
}

export type SyncEventType =
  | 'lesson_completed'
  | 'review_rated'
  | 'heart_penalty'
  | 'heart_reward'
  | 'profile_updated';

export interface SyncEventRecord {
  eventId: string;
  type: SyncEventType;
  createdAt: number;
  payload: Record<string, unknown>;
  syncedAt: number | null;
}

export type MistakeCategory =
  | 'vocab'
  | 'grammar'
  | 'listening'
  | 'word-order'
  | 'spelling'
  | 'register'
  | 'missing-words';

export interface MistakeRecord {
  id: string;
  courseId: CourseDirection;
  lessonId: string;
  exerciseId: string;
  exerciseType: string;
  category: MistakeCategory;
  vocabId?: string;
  prompt: string;
  expectedAnswer: string;
  userInput?: string;
  timestamp: number;
}

export interface DailyQuestProgressState {
  dateKey: string;
  lessonsCompleted: number;
  vocabPractised: number;
  bestCombo: number;
  listeningCompleted: number;
  conversationsCompleted: number;
  mistakesReviewed: number;
  claimedQuestIds: string[];
}

export interface ScenarioCompletionRecord {
  scenarioId: string;
  courseId: CourseDirection;
  completedAt: number;
  bestAccuracy: number;
  attempts: number;
}

export interface VocabCollectionRecord {
  id: string;
  name: string;
  vocabIds: string[];
  createdAt: number;
}

export interface PlacementRecommendationRecord {
  courseId: CourseDirection;
  recommendedUnitOrder: number;
  scorePercent: number;
  totalQuestions: number;
  correctAnswers: number;
  takenAt: number;
}

export interface ProgressState {
  xp: number;
  /** Verified competitive weekly XP earned during the current MYT week (ISO week key) */
  weeklyXp?: number;
  /** Current Malaysia Time (UTC+8) week key (YYYY-MM-DD of Monday 00:00 MYT) */
  weeklyXpWeekKey?: string;
  streak: StreakState;
  dailyMinutes: Record<string, number>;
  lessons: Record<string, LessonProgressRecord>;
  reviewItems: Record<string, ReviewItemRecord>;
  achievements: string[];
  totalReviewsCompleted: number;
  bestAnswerCombo: number;
  /** Unit IDs whose first-time completion celebration & bonus XP have been granted */
  completedUnits: string[];
  /** Malaysian Travel Passport stamps earned per completed unit (keyed by unitId) */
  passportStamps: Record<string, PassportStampRecord>;
  /** Most recently studied unit ID per course direction (guides primary Continue CTA) */
  lastStudiedUnitByCourse?: Partial<Record<CourseDirection, string>>;
  /** Extensible hook for a future placement test to unlock specific lessons early */
  unlockedOverrides?: Partial<Record<CourseDirection, string[]>>;
  /** Heart balance, auto-refill anchor, and duplicate-proof transaction history */
  hearts: HeartsState;
  /** Future monetization entitlements (defaults to free tier) */
  entitlements: EntitlementsState;
  /** Offline-first idempotent event queue for cloud synchronization */
  syncQueue: SyncEventRecord[];
  /** Completed lesson/reward event IDs already applied locally to prevent double-counting on merge */
  appliedEventIds?: string[];
  /** Mistake vocabulary/exercise IDs prioritized for Heart Recovery Practice */
  recentMistakeVocabIds?: string[];
  /** Categorized recent mistakes for Personalized Smart Review (bounded to 80 entries) */
  mistakeHistory?: MistakeRecord[];
  /** Daily quest activity counters and idempotent claimed quest IDs (resets per local YYYY-MM-DD) */
  dailyQuestState?: DailyQuestProgressState;
  /** Completed Real-Life Practice conversation scenarios keyed by scenarioId */
  completedScenarios?: Record<string, ScenarioCompletionRecord>;
  /** Saved favourite phrase IDs in the Offline Travel Phrasebook */
  favouritePhraseIds?: string[];
  /** Saved favourite vocabulary IDs in the Personal Vocabulary Notebook */
  favouriteVocabIds?: string[];
  /** Personal learner-created vocabulary collections */
  vocabCollections?: VocabCollectionRecord[];
  /** Latest optional placement recommendation per course (awards zero XP/stamps/completions) */
  placementRecommendations?: Partial<Record<CourseDirection, PlacementRecommendationRecord>>;
}

export interface GuestAppState {
  schemaVersion: 3;
  updatedAt: number;
  profile: UserProfile;
  progress: ProgressState;
}
