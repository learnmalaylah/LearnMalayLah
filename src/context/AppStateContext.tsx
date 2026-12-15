import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { getLessonById } from '../curriculum';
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

interface LessonCompletionPayload {
  courseId: CourseDirection;
  lessonId: string;
  scorePercent: number;
  xpEarned: number;
  minutesSpent: number;
}

interface AppStateContextValue {
  state: GuestAppState;
  isHydrated: boolean;
  resolvedTheme: 'light' | 'dark';
  updateProfile: (patch: Partial<UserProfile>) => void;
  setActiveCourse: (courseId: CourseDirection) => void;
  recordLessonCompletion: (payload: LessonCompletionPayload) => {
    newlyUnlockedAchievements: string[];
  };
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

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GuestAppState>(() => createDefaultGuestState());
  const [isHydrated, setIsHydrated] = useState(false);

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

  const resolvedTheme = resolveTheme(state.profile.theme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', resolvedTheme);
  }, [resolvedTheme]);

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
    ({ courseId, lessonId, scorePercent, xpEarned, minutesSpent }: LessonCompletionPayload) => {
      const todayKey = getLocalDateKey();
      const nowMs = Date.now();
      const lesson = getLessonById(courseId, lessonId);

      const computeUpdatedProgress = (prev: GuestAppState) => {
        const existingLesson = prev.progress.lessons[lessonId];
        const bestScore = Math.max(existingLesson?.bestScore ?? 0, scorePercent);
        const isMastered = bestScore >= 80;

        const nextReviewItems = { ...prev.progress.reviewItems };
        if (lesson) {
          for (const vocab of lesson.vocabulary) {
            if (!nextReviewItems[vocab.id]) {
              nextReviewItems[vocab.id] = createInitialReviewItem(
                vocab.id,
                courseId,
                lessonId,
                nowMs,
              );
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

      commitState((prev) => ({
        ...prev,
        updatedAt: nowMs,
        progress: computeUpdatedProgress(prev),
      }));

      return { newlyUnlockedAchievements: newlyUnlocked };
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
    const fresh = await clearGuestState();
    setState(fresh);
  }, []);

  const value = useMemo<AppStateContextValue>(
    () => ({
      state,
      isHydrated,
      resolvedTheme,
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
