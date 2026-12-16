import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { getCourse, getLessonById } from '../curriculum';
import type { CourseDirection } from '../curriculum/types';
import { evaluateAchievements } from '../engine/achievements';
import {
  createInitialReviewItem,
  getLocalDateKey,
  scheduleReviewItem,
  updateDailyStreak,
  type ReviewRating,
} from '../engine/srs';
import {
  clearGuestState,
  createDefaultGuestState,
  loadGuestState,
  parseImportedGuestState,
  saveGuestState,
} from '../storage/db';
import type { GuestAppState, UserProfile } from '../storage/types';

export interface LessonCompletionPayload {
  courseId: CourseDirection;
  lessonId: string;
  scorePercent: number;
  xpEarned: number;
  minutesSpent: number;
  bestCombo?: number;
  /** Unique token per legitimate completion run to prevent duplicate XP/achievement awards */
  completionToken?: string;
}

export interface LessonCompletionResult {
  alreadyRecorded: boolean;
  newlyUnlockedAchievements: string[];
  streakIncreased: boolean;
  newStreakCount: number;
  isNewBestCombo: boolean;
  previousBestCombo: number;
  dailyGoalReachedNow: boolean;
  unitCompletedNow: boolean;
}

interface AppStateContextValue {
  state: GuestAppState;
  isHydrated: boolean;
  resolvedTheme: 'light' | 'dark';
  effectiveReducedMotion: boolean;
  updateProfile: (patch: Partial<UserProfile>) => void;
  setActiveCourse: (courseId: CourseDirection) => void;
  recordLessonCompletion: (payload: LessonCompletionPayload) => LessonCompletionResult;
  recordReviewRating: (vocabId: string, rating: ReviewRating) => void;
  importStateJson: (rawJson: string) => boolean;
  resetAllProgress: () => Promise<void>;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

function resolveTheme(preference: UserProfile['theme']): 'light' | 'dark' {
  if (preference === 'light' || preference === 'dark') return preference;
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

function getSystemReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GuestAppState>(() => createDefaultGuestState());
  const [isHydrated, setIsHydrated] = useState(false);
  const [systemReducedMotion, setSystemReducedMotion] = useState<boolean>(() =>
    getSystemReducedMotion(),
  );
  const recordedTokensRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    let active = true;
    loadGuestState().then((loaded) => {
      if (active) {
        setState(loaded);
        setIsHydrated(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setSystemReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Pause non-essential CSS animations cleanly when the tab or PWA is backgrounded
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const syncVisibility = () => {
      document.documentElement.setAttribute(
        'data-page-hidden',
        document.visibilityState === 'hidden' ? 'true' : 'false',
      );
    };
    syncVisibility();
    document.addEventListener('visibilitychange', syncVisibility);
    return () => document.removeEventListener('visibilitychange', syncVisibility);
  }, []);

  const resolvedTheme = resolveTheme(state.profile.theme);
  const effectiveReducedMotion =
    state.profile.reducedMotion === 'on'
      ? true
      : state.profile.reducedMotion === 'off'
        ? false
        : systemReducedMotion;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', resolvedTheme);
  }, [resolvedTheme]);

  useEffect(() => {
    document.documentElement.setAttribute(
      'data-reduced-motion',
      effectiveReducedMotion ? 'true' : 'false',
    );
  }, [effectiveReducedMotion]);

  const commitState = useCallback((updater: (prev: GuestAppState) => GuestAppState) => {
    setState((prev) => {
      const next = updater(prev);
      void saveGuestState(next);
      return next;
    });
  }, []);

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      commitState((prev) => ({
        ...prev,
        updatedAt: Date.now(),
        profile: {
          ...prev.profile,
          ...patch,
        },
      }));
    },
    [commitState],
  );

  const setActiveCourse = useCallback(
    (courseId: CourseDirection) => {
      updateProfile({ activeCourse: courseId });
    },
    [updateProfile],
  );

  const recordLessonCompletion = useCallback(
    ({
      courseId,
      lessonId,
      scorePercent,
      xpEarned,
      minutesSpent,
      bestCombo = 0,
      completionToken,
    }: LessonCompletionPayload): LessonCompletionResult => {
      if (completionToken && recordedTokensRef.current.has(completionToken)) {
        return {
          alreadyRecorded: true,
          newlyUnlockedAchievements: [],
          streakIncreased: false,
          newStreakCount: state.progress.streak.current,
          isNewBestCombo: false,
          previousBestCombo: state.progress.bestAnswerCombo,
          dailyGoalReachedNow: false,
          unitCompletedNow: false,
        };
      }
      if (completionToken) {
        recordedTokensRef.current.add(completionToken);
      }

      const todayKey = getLocalDateKey();
      const nowMs = Date.now();
      const lesson = getLessonById(courseId, lessonId);
      const course = getCourse(courseId);
      const owningUnit = course.units.find((u) => u.lessons.some((l) => l.id === lessonId));

      const computeUpdatedProgress = (prev: GuestAppState) => {
        const existingLesson = prev.progress.lessons[lessonId];
        const bestScore = Math.max(existingLesson?.bestScore ?? 0, scorePercent);
        const isMastered = bestScore >= 80;

        const nextReviewItems = { ...prev.progress.reviewItems };
        if (lesson) {
          const needsImmediateReview = scorePercent < 100;
          for (const vocab of lesson.vocabulary) {
            const existingReview = nextReviewItems[vocab.id];
            if (!existingReview) {
              nextReviewItems[vocab.id] = createInitialReviewItem(
                vocab.id,
                courseId,
                lessonId,
                nowMs,
              );
            } else if (needsImmediateReview && existingReview.dueAt > nowMs) {
              nextReviewItems[vocab.id] = {
                ...existingReview,
                dueAt: nowMs,
                lastResult: 'again',
              };
            }
          }
        }

        const nextStreak = prev.profile.streakEnabled
          ? updateDailyStreak(prev.progress.streak, todayKey)
          : prev.progress.streak;

        const nextProgress = {
          ...prev.progress,
          xp: prev.progress.xp + xpEarned,
          streak: nextStreak,
          dailyMinutes: {
            ...prev.progress.dailyMinutes,
            [todayKey]: (prev.progress.dailyMinutes[todayKey] ?? 0) + Math.max(1, minutesSpent),
          },
          lessons: {
            ...prev.progress.lessons,
            [lessonId]: {
              lessonId,
              courseId,
              status: isMastered ? ('mastered' as const) : ('completed' as const),
              bestScore,
              lastScore: scorePercent,
              attempts: (existingLesson?.attempts ?? 0) + 1,
              completedAt: existingLesson?.completedAt ?? nowMs,
              masteredAt: isMastered ? (existingLesson?.masteredAt ?? nowMs) : null,
            },
          },
          reviewItems: nextReviewItems,
          bestAnswerCombo: Math.max(prev.progress.bestAnswerCombo ?? 0, bestCombo),
        };

        const updatedAchievements = evaluateAchievements(nextProgress);
        return {
          ...nextProgress,
          achievements: updatedAchievements,
        };
      };

      const previewNext = computeUpdatedProgress(state);
      const newlyUnlocked = Array.from(
        new Set(
          previewNext.achievements.filter((id) => !state.progress.achievements.includes(id)),
        ),
      );
      const streakIncreased =
        state.profile.streakEnabled &&
        previewNext.streak.current > state.progress.streak.current;
      const previousBestCombo = state.progress.bestAnswerCombo ?? 0;
      const isNewBestCombo = bestCombo > 0 && bestCombo > previousBestCombo;

      const prevMinutesToday = state.progress.dailyMinutes[todayKey] ?? 0;
      const nextMinutesToday = previewNext.dailyMinutes[todayKey] ?? 0;
      const dailyGoalReachedNow =
        prevMinutesToday < state.profile.dailyGoalMinutes &&
        nextMinutesToday >= state.profile.dailyGoalMinutes;

      let unitCompletedNow = false;
      if (owningUnit) {
        const playableUnitLessons = owningUnit.lessons.filter((l) => l.status === 'playable');
        const wasUnitDone = playableUnitLessons.every((l) => {
          const rec = state.progress.lessons[l.id];
          return rec && (rec.status === 'completed' || rec.status === 'mastered');
        });
        const isUnitDoneNow = playableUnitLessons.every((l) => {
          const rec = previewNext.lessons[l.id];
          return rec && (rec.status === 'completed' || rec.status === 'mastered');
        });
        unitCompletedNow = !wasUnitDone && isUnitDoneNow;
      }

      commitState((prev) => ({
        ...prev,
        updatedAt: nowMs,
        progress: computeUpdatedProgress(prev),
      }));

      return {
        alreadyRecorded: false,
        newlyUnlockedAchievements: newlyUnlocked,
        streakIncreased,
        newStreakCount: previewNext.streak.current,
        isNewBestCombo,
        previousBestCombo,
        dailyGoalReachedNow,
        unitCompletedNow,
      };
    },
    [commitState, state],
  );

  const recordReviewRating = useCallback(
    (vocabId: string, rating: ReviewRating) => {
      const todayKey = getLocalDateKey();
      const nowMs = Date.now();
      const xpGain = rating === 'again' ? 2 : 5;

      commitState((prev) => {
        const existing = prev.progress.reviewItems[vocabId];
        if (!existing) return prev;

        const updatedItem = scheduleReviewItem(existing, rating, nowMs);
        const nextProgress = {
          ...prev.progress,
          xp: prev.progress.xp + xpGain,
          streak: prev.profile.streakEnabled
            ? updateDailyStreak(prev.progress.streak, todayKey)
            : prev.progress.streak,
          dailyMinutes: {
            ...prev.progress.dailyMinutes,
            [todayKey]: (prev.progress.dailyMinutes[todayKey] ?? 0) + 1,
          },
          reviewItems: {
            ...prev.progress.reviewItems,
            [vocabId]: updatedItem,
          },
          totalReviewsCompleted: prev.progress.totalReviewsCompleted + 1,
        };

        return {
          ...prev,
          updatedAt: nowMs,
          progress: {
            ...nextProgress,
            achievements: evaluateAchievements(nextProgress),
          },
        };
      });
    },
    [commitState],
  );

  const importStateJson = useCallback((rawJson: string) => {
    const parsed = parseImportedGuestState(rawJson);
    if (!parsed) return false;
    setState(parsed);
    void saveGuestState(parsed);
    return true;
  }, []);

  const resetAllProgress = useCallback(async () => {
    recordedTokensRef.current.clear();
    const fresh = await clearGuestState();
    setState(fresh);
  }, []);

  const value = useMemo<AppStateContextValue>(
    () => ({
      state,
      isHydrated,
      resolvedTheme,
      effectiveReducedMotion,
      updateProfile,
      setActiveCourse,
      recordLessonCompletion,
      recordReviewRating,
      importStateJson,
      resetAllProgress,
    }),
    [
      state,
      isHydrated,
      resolvedTheme,
      effectiveReducedMotion,
      updateProfile,
      setActiveCourse,
      recordLessonCompletion,
      recordReviewRating,
      importStateJson,
      resetAllProgress,
    ],
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) {
    throw new Error('useAppState must be used inside AppStateProvider');
  }
  return ctx;
}
