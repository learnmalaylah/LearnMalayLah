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
import { isLessonCompletedRecord, UNIT_COMPLETION_BONUS_XP } from '../engine/progression';
import { getRoadmapWorldForUnit } from '../engine/roadmapWorlds';
import {
  createInitialReviewItem,
  getLocalDateKey,
  scheduleReviewItem,
  updateDailyStreak,
  type ReviewRating,
} from '../engine/srs';
import { inspectImportedBackupJson, mergeGuestStates } from '../storage/backup';
import {
  clearGuestState,
  createDefaultGuestState,
  loadGuestState,
  saveGuestState,
} from '../storage/db';
import type { GuestAppState, PassportStampRecord, UserProfile } from '../storage/types';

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
  completedUnitId?: string;
  completedUnitOrder?: number;
  unitBonusXpAwarded: number;
  earnedPassportStamp?: PassportStampRecord;
  unlockedNextUnitOrder?: number;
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
  importStateJson: (rawJson: string, mode?: 'replace' | 'merge') => boolean;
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
          unitBonusXpAwarded: 0,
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
      const nextUnitInCourse = owningUnit
        ? course.units.find((u) => u.order === owningUnit.order + 1)
        : undefined;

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

        const nextLessons = {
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
        };

        // First-time unit completion check (never re-awards on replay)
        const prevCompletedUnits = prev.progress.completedUnits ?? [];
        const prevPassportStamps = prev.progress.passportStamps ?? {};
        let nextCompletedUnits = prevCompletedUnits;
        let nextPassportStamps = prevPassportStamps;
        let unitBonusXp = 0;

        if (owningUnit && !prevCompletedUnits.includes(owningUnit.id)) {
          const playableUnitLessons = owningUnit.lessons.filter((l) => l.status === 'playable');
          const allUnitLessonsDone =
            playableUnitLessons.length > 0 &&
            playableUnitLessons.every((l) => isLessonCompletedRecord(nextLessons[l.id]));

          if (allUnitLessonsDone) {
            unitBonusXp = UNIT_COMPLETION_BONUS_XP;
            nextCompletedUnits = [...prevCompletedUnits, owningUnit.id];
            const world = getRoadmapWorldForUnit(owningUnit.order);
            nextPassportStamps = {
              ...prevPassportStamps,
              [owningUnit.id]: {
                stampId: world.passportStamp.stampId,
                unitId: owningUnit.id,
                courseId,
                unitOrder: owningUnit.order,
                earnedAt: nowMs,
                bonusXpAwarded: unitBonusXp,
              },
            };
          }
        }

        const nextStreak = prev.profile.streakEnabled
          ? updateDailyStreak(prev.progress.streak, todayKey)
          : prev.progress.streak;

        const nextLastStudied = owningUnit
          ? {
              ...(prev.progress.lastStudiedUnitByCourse ?? {}),
              [courseId]: owningUnit.id,
            }
          : prev.progress.lastStudiedUnitByCourse;

        const nextProgress = {
          ...prev.progress,
          xp: prev.progress.xp + xpEarned + unitBonusXp,
          streak: nextStreak,
          dailyMinutes: {
            ...prev.progress.dailyMinutes,
            [todayKey]: (prev.progress.dailyMinutes[todayKey] ?? 0) + Math.max(1, minutesSpent),
          },
          lessons: nextLessons,
          reviewItems: nextReviewItems,
          bestAnswerCombo: Math.max(prev.progress.bestAnswerCombo ?? 0, bestCombo),
          completedUnits: nextCompletedUnits,
          passportStamps: nextPassportStamps,
          ...(nextLastStudied ? { lastStudiedUnitByCourse: nextLastStudied } : {}),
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

      const unitCompletedNow = Boolean(
        owningUnit &&
          !(state.progress.completedUnits ?? []).includes(owningUnit.id) &&
          previewNext.completedUnits.includes(owningUnit.id),
      );
      const earnedPassportStamp =
        unitCompletedNow && owningUnit ? previewNext.passportStamps[owningUnit.id] : undefined;
      const unitBonusXpAwarded = unitCompletedNow ? UNIT_COMPLETION_BONUS_XP : 0;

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
        completedUnitId: unitCompletedNow ? owningUnit?.id : undefined,
        completedUnitOrder: unitCompletedNow ? owningUnit?.order : undefined,
        unitBonusXpAwarded,
        earnedPassportStamp,
        unlockedNextUnitOrder: unitCompletedNow ? nextUnitInCourse?.order : undefined,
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

  const importStateJson = useCallback((rawJson: string, mode: 'replace' | 'merge' = 'replace') => {
    const inspected = inspectImportedBackupJson(rawJson);
    if (!inspected.ok) return false;
    setState((prev) => {
      const next = mode === 'merge' ? mergeGuestStates(prev, inspected.state) : inspected.state;
      void saveGuestState(next);
      return next;
    });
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
