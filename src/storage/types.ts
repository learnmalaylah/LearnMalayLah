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

export interface ProgressState {
  xp: number;
  streak: StreakState;
  dailyMinutes: Record<string, number>;
  lessons: Record<string, LessonProgressRecord>;
  reviewItems: Record<string, ReviewItemRecord>;
  achievements: string[];
  totalReviewsCompleted: number;
  bestAnswerCombo: number;
}

export interface GuestAppState {
  schemaVersion: 1;
  updatedAt: number;
  profile: UserProfile;
  progress: ProgressState;
}
