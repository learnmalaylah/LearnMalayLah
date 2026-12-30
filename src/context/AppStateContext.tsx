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
import {
  getFeatureFlags,
  resetRuntimeFeatureFlagOverrides,
  setRuntimeFeatureFlagOverrides,
  type FeatureFlags,
} from '../config/featureFlags';
import { getCourse, getLessonById } from '../curriculum';
import { getChapterForUnitOrder } from '../curriculum/chapters';
import type { CourseDirection } from '../curriculum/types';
import { evaluateAchievements } from '../engine/achievements';
import {
  getActiveDailyQuestState,
  type DailyQuestId,
} from '../engine/dailyQuests';
import {
  applyAutoRefill,
  awardRecoveredHearts,
  deductHeartForIncorrectAnswer,
  type HeartMutationResult,
  type HeartRecoverySource,
} from '../engine/hearts';
import { startChapterTwo, isLessonCompletedRecord, UNIT_COMPLETION_BONUS_XP } from '../engine/progression';
import { getRoadmapWorldForUnit } from '../engine/roadmapWorlds';
import {
  createInitialReviewItem,
  getLocalDateKey,
  scheduleReviewItem,
  updateDailyStreak,
  type ReviewRating,
} from '../engine/srs';
import { getMalaysiaWeeklyWindow } from '../engine/weeklyWindow';
import { inspectImportedBackupJson, mergeGuestStates } from '../storage/backup';
import {
  clearGuestState,
  createDefaultGuestState,
  loadGuestState,
  saveGuestState,
} from '../storage/db';
import type {
  DailyQuestProgressState,
  GuestAppState,
  MistakeRecord,
  PassportStampRecord,
  PlacementRecommendationRecord,
  SyncEventRecord,
  UserProfile,
} from '../storage/types';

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
  previousStreakCount: number;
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
  chapterCompletedNow: boolean;
  completedChapterOrder?: number;
  completedChapterTitle?: string;
}

export interface ScenarioCompletionPayload {
  scenarioId: string;
  courseId: CourseDirection;
  accuracyPercent: number;
  xpEarned: number;
  minutesSpent?: number;
}

interface AppStateContextValue {
  state: GuestAppState;
  storageScope: string;
  isHydrated: boolean;
  resolvedTheme: 'light' | 'dark';
  effectiveReducedMotion: boolean;
  featureFlags: FeatureFlags;
  updateFeatureFlags: (patch: Partial<FeatureFlags>) => void;
  resetFeatureFlags: () => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  setActiveCourse: (courseId: CourseDirection) => void;
  recordLessonCompletion: (payload: LessonCompletionPayload) => LessonCompletionResult;
  recordReviewRating: (vocabId: string, rating: ReviewRating) => void;
  recordMistake: (record: Omit<MistakeRecord, 'id' | 'timestamp'>) => void;
  recordDailyQuestActivity: (
    patch: Partial<Omit<DailyQuestProgressState, 'dateKey' | 'claimedQuestIds'>>,
  ) => void;
  claimDailyQuestReward: (
    questId: DailyQuestId,
    xpReward: number,
  ) => { claimed: boolean; xpAwarded: number };
  recordScenarioCompletion: (payload: ScenarioCompletionPayload) => {
    xpAwarded: number;
    firstCompletion: boolean;
  };
  recordHeartPenalty: (penaltyId: string, mistakeVocabId?: string) => HeartMutationResult;
  recoverHearts: (source: HeartRecoverySource, transactionId: string) => HeartMutationResult;
  refreshHearts: () => void;
  markSyncEventsSynced: (eventIds: string[], syncedAt?: number) => void;
  switchStorageScope: (nextScope: string, overrideState?: GuestAppState) => Promise<GuestAppState>;
  skipToChapterTwo: (courseId: CourseDirection, accountId: string) => void;
  replaceAppState: (nextState: GuestAppState) => void;
  importStateJson: (rawJson: string, mode?: 'replace' | 'merge') => boolean;
  resetAllProgress: () => Promise<void>;
  toggleFavouritePhrase: (phraseId: string) => void;
  toggleFavouriteVocab: (vocabId: string) => void;
  createVocabCollection: (name: string) => string | null;
  toggleVocabInCollection: (collectionId: string, vocabId: string) => void;
  deleteVocabCollection: (collectionId: string) => void;
  savePlacementRecommendation: (
    record: PlacementRecommendationRecord,
    applyUnitOverride?: boolean,
  ) => void;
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

function appendSyncEvent(
  queue: SyncEventRecord[],
  event: SyncEventRecord,
): SyncEventRecord[] {
  if (queue.some((e) => e.eventId === event.eventId)) return queue;
  return [...queue, event].slice(-250);
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [storageScope, setStorageScope] = useState<string>('guest');
  const scopeRef = useRef<string>('guest');
  const [state, setState] = useState<GuestAppState>(() => createDefaultGuestState());
  const [isHydrated, setIsHydrated] = useState(false);
  const [featureFlags, setFeatureFlags] = useState<FeatureFlags>(() => getFeatureFlags());
  const [systemReducedMotion, setSystemReducedMotion] = useState<boolean>(() =>
    getSystemReducedMotion(),
  );
  const recordedTokensRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    let active = true;
    loadGuestState('guest').then((loaded) => {
      if (active) {
        const refreshed: GuestAppState = {
          ...loaded,
          progress: {
            ...loaded.progress,
            hearts: applyAutoRefill(loaded.progress.hearts),
          },
        };
        setState(refreshed);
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
    if (!isHydrated) return;
    try {
      window.localStorage.setItem('lml_theme_v1', resolvedTheme);
    } catch {
      // ignore storage restrictions
    }
  }, [resolvedTheme, isHydrated]);

  useEffect(() => {
    document.documentElement.setAttribute(
      'data-reduced-motion',
      effectiveReducedMotion ? 'true' : 'false',
    );
  }, [effectiveReducedMotion]);

  const commitState = useCallback((updater: (prev: GuestAppState) => GuestAppState) => {
    setState((prev) => {
      const next = updater(prev);
      void saveGuestState(next, scopeRef.current);
      return next;
    });
  }, []);

  const updateFeatureFlags = useCallback((patch: Partial<FeatureFlags>) => {
    const next = setRuntimeFeatureFlagOverrides(patch);
    setFeatureFlags(next);
  }, []);

  const resetFeatureFlags = useCallback(() => {
    const next = resetRuntimeFeatureFlagOverrides();
    setFeatureFlags(next);
  }, []);

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      const nowMs = Date.now();
      commitState((prev) => ({
        ...prev,
        updatedAt: nowMs,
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

  const refreshHearts = useCallback(() => {
    const nowMs = Date.now();
    commitState((prev) => {
      const nextHearts = applyAutoRefill(prev.progress.hearts, nowMs);
      if (
        nextHearts.current === prev.progress.hearts.current &&
        nextHearts.lastRefillAt === prev.progress.hearts.lastRefillAt
      ) {
        return prev;
      }
      return {
        ...prev,
        updatedAt: nowMs,
        progress: {
          ...prev.progress,
          hearts: nextHearts,
        },
      };
    });
  }, [commitState]);

  const recordHeartPenalty = useCallback(
    (penaltyId: string, mistakeVocabId?: string): HeartMutationResult => {
      const nowMs = Date.now();
      const preview = deductHeartForIncorrectAnswer(state.progress.hearts, penaltyId, {
        nowMs,
        entitlements: state.progress.entitlements,
        heartsEnabled: featureFlags.heartsEnabled,
      });

      commitState((prev) => {
        const res = deductHeartForIncorrectAnswer(prev.progress.hearts, penaltyId, {
          nowMs,
          entitlements: prev.progress.entitlements,
          heartsEnabled: featureFlags.heartsEnabled,
        });
        const nextMistakes = mistakeVocabId
          ? Array.from(
              new Set([mistakeVocabId, ...(prev.progress.recentMistakeVocabIds ?? [])]),
            ).slice(0, 60)
          : prev.progress.recentMistakeVocabIds;

        if (!res.changed && !mistakeVocabId) return prev;

        const nextSyncQueue = res.changed
          ? appendSyncEvent(prev.progress.syncQueue, {
              eventId: `hp-${penaltyId}`,
              type: 'heart_penalty',
              createdAt: nowMs,
              payload: { penaltyId, delta: res.delta },
              syncedAt: null,
            })
          : prev.progress.syncQueue;

        return {
          ...prev,
          updatedAt: nowMs,
          progress: {
            ...prev.progress,
            hearts: res.hearts,
            syncQueue: nextSyncQueue,
            recentMistakeVocabIds: nextMistakes,
          },
        };
      });

      return preview;
    },
    [commitState, featureFlags.heartsEnabled, state.progress.entitlements, state.progress.hearts],
  );

  const recoverHearts = useCallback(
    (source: HeartRecoverySource, transactionId: string): HeartMutationResult => {
      const nowMs = Date.now();
      const preview = awardRecoveredHearts(state.progress.hearts, source, transactionId, nowMs);

      if (preview.changed || preview.hearts !== state.progress.hearts) {
        commitState((prev) => {
          const res = awardRecoveredHearts(prev.progress.hearts, source, transactionId, nowMs);
          const nextSyncQueue = res.changed
            ? appendSyncEvent(prev.progress.syncQueue, {
                eventId: `hr-${transactionId}`,
                type: 'heart_reward',
                createdAt: nowMs,
                payload: { source, transactionId, delta: res.delta },
                syncedAt: null,
              })
            : prev.progress.syncQueue;

          return {
            ...prev,
            updatedAt: nowMs,
            progress: {
              ...prev.progress,
              hearts: res.hearts,
              syncQueue: nextSyncQueue,
            },
          };
        });
      }

      return preview;
    },
    [commitState, state.progress.hearts],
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
          previousStreakCount: state.progress.streak.current,
          newStreakCount: state.progress.streak.current,
          isNewBestCombo: false,
          previousBestCombo: state.progress.bestAnswerCombo,
          dailyGoalReachedNow: false,
          unitCompletedNow: false,
          unitBonusXpAwarded: 0,
          chapterCompletedNow: false,
        };
      }
      if (completionToken) {
        recordedTokensRef.current.add(completionToken);
      }

      const todayKey = getLocalDateKey();
      const nowMs = Date.now();
      const weekKey = getMalaysiaWeeklyWindow(nowMs).weekKey;
      const lesson = getLessonById(courseId, lessonId);
      const course = getCourse(courseId);
      const owningUnit = course.units.find((u) => u.lessons.some((l) => l.id === lessonId));
      const nextUnitInCourse = owningUnit
        ? course.units.find((u) => u.order === owningUnit.order + 1)
        : undefined;
      const eventId = completionToken || `lc-${lessonId}-${nowMs}`;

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

        const totalDeltaXp = xpEarned + unitBonusXp;
        const baseWeeklyXp =
          prev.progress.weeklyXpWeekKey === weekKey ? (prev.progress.weeklyXp ?? 0) : 0;

        const nextSyncQueue = appendSyncEvent(prev.progress.syncQueue, {
          eventId,
          type: 'lesson_completed',
          createdAt: nowMs,
          payload: {
            courseId,
            lessonId,
            scorePercent,
            xpEarned,
            unitBonusXp,
            minutesSpent,
            bestCombo,
            weekKey,
          },
          syncedAt: null,
        });

        const nextProgress = {
          ...prev.progress,
          xp: prev.progress.xp + totalDeltaXp,
          weeklyXp: baseWeeklyXp + totalDeltaXp,
          weeklyXpWeekKey: weekKey,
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
          syncQueue: nextSyncQueue,
          appliedEventIds: Array.from(
            new Set([...(prev.progress.appliedEventIds ?? []), eventId]),
          ).slice(-200),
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

      // Detect first-time chapter completion when the final unit of a chapter finishes
      let chapterCompletedNow = false;
      let completedChapterOrder: number | undefined;
      let completedChapterTitle: string | undefined;
      if (unitCompletedNow && owningUnit) {
        const chapterDef = getChapterForUnitOrder(owningUnit.order);
        if (chapterDef) {
          const chapterUnits = course.units.filter(
            (u) =>
              u.order >= chapterDef.unitStart &&
              u.order <= chapterDef.unitEnd &&
              u.lessons.some((l) => l.status === 'playable'),
          );
          const allUnitsDoneNow =
            chapterUnits.length > 0 &&
            chapterUnits.every((u) => previewNext.completedUnits.includes(u.id));
          if (allUnitsDoneNow) {
            chapterCompletedNow = true;
            completedChapterOrder = chapterDef.order;
            completedChapterTitle =
              courseId === 'ms-to-en' ? chapterDef.titleMs : chapterDef.titleEn;
          }
        }
      }

      commitState((prev) => {
        const updatedProgress = computeUpdatedProgress(prev);
        const qCur = getActiveDailyQuestState(updatedProgress, todayKey);
        const hadListening =
          lesson?.lessonKind === 'listening' ||
          Boolean(
            lesson?.exercises.some(
              (ex) =>
                ex.type === 'listening' ||
                ex.type === 'guided-listening' ||
                ex.type === 'audio-to-picture',
            ),
          );
        return {
          ...prev,
          updatedAt: nowMs,
          progress: {
            ...updatedProgress,
            dailyQuestState: {
              ...qCur,
              lessonsCompleted: qCur.lessonsCompleted + 1,
              vocabPractised: qCur.vocabPractised + (lesson?.vocabulary.length ?? 0),
              bestCombo: Math.max(qCur.bestCombo, bestCombo),
              listeningCompleted: qCur.listeningCompleted + (hadListening ? 1 : 0),
            },
          },
        };
      });

      return {
        alreadyRecorded: false,
        newlyUnlockedAchievements: newlyUnlocked,
        streakIncreased,
        previousStreakCount: state.progress.streak.current,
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
        chapterCompletedNow,
        completedChapterOrder,
        completedChapterTitle,
      };
    },
    [commitState, state],
  );

  const recordReviewRating = useCallback(
    (vocabId: string, rating: ReviewRating) => {
      const todayKey = getLocalDateKey();
      const nowMs = Date.now();
      const weekKey = getMalaysiaWeeklyWindow(nowMs).weekKey;
      const xpGain = rating === 'again' ? 2 : 5;
      const eventId = `rev-${vocabId}-${nowMs}`;

      commitState((prev) => {
        const existing = prev.progress.reviewItems[vocabId];
        if (!existing) return prev;

        const updatedItem = scheduleReviewItem(existing, rating, nowMs);
        const baseWeeklyXp =
          prev.progress.weeklyXpWeekKey === weekKey ? (prev.progress.weeklyXp ?? 0) : 0;
        const qCur = getActiveDailyQuestState(prev.progress, todayKey);
        const wasMistake =
          (prev.progress.recentMistakeVocabIds ?? []).includes(vocabId) ||
          existing.lastResult === 'again' ||
          existing.lastResult === 'hard';
        const nextProgress = {
          ...prev.progress,
          xp: prev.progress.xp + xpGain,
          weeklyXp: baseWeeklyXp + xpGain,
          weeklyXpWeekKey: weekKey,
          streak: prev.profile.streakEnabled
            ? updateDailyStreak(prev.progress.streak, todayKey)
            : prev.progress.streak,
          dailyMinutes: {
            ...prev.progress.dailyMinutes,
            [todayKey]: (prev.progress.dailyMinutes[todayKey] ?? 0) + 1,
          },
          dailyQuestState: {
            ...qCur,
            vocabPractised: qCur.vocabPractised + 1,
            mistakesReviewed: qCur.mistakesReviewed + (wasMistake ? 1 : 0),
          },
          reviewItems: {
            ...prev.progress.reviewItems,
            [vocabId]: updatedItem,
          },
          totalReviewsCompleted: prev.progress.totalReviewsCompleted + 1,
          syncQueue: appendSyncEvent(prev.progress.syncQueue, {
            eventId,
            type: 'review_rated',
            createdAt: nowMs,
            payload: { vocabId, rating, xpGain, weekKey },
            syncedAt: null,
          }),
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

  const markSyncEventsSynced = useCallback(
    (eventIds: string[], syncedAt: number = Date.now()) => {
      if (eventIds.length === 0) return;
      const idSet = new Set(eventIds);
      commitState((prev) => ({
        ...prev,
        progress: {
          ...prev.progress,
          syncQueue: prev.progress.syncQueue.map((ev) =>
            idSet.has(ev.eventId) ? { ...ev, syncedAt } : ev,
          ),
        },
      }));
    },
    [commitState],
  );

  const switchStorageScope = useCallback(
    async (nextScope: string, overrideState?: GuestAppState): Promise<GuestAppState> => {
      const normalized = nextScope || 'guest';
      scopeRef.current = normalized;
      setStorageScope(normalized);
      recordedTokensRef.current.clear();

      if (overrideState) {
        const refreshed: GuestAppState = {
          ...overrideState,
          progress: {
            ...overrideState.progress,
            hearts: applyAutoRefill(overrideState.progress.hearts),
          },
        };
        await saveGuestState(refreshed, normalized);
        setState(refreshed);
        return refreshed;
      }

      const loaded = await loadGuestState(normalized);
      const refreshed: GuestAppState = {
        ...loaded,
        progress: {
          ...loaded.progress,
          hearts: applyAutoRefill(loaded.progress.hearts),
        },
      };
      setState(refreshed);
      return refreshed;
    },
    [],
  );

  const skipToChapterTwo = useCallback((courseId: CourseDirection, accountId: string) => {
    if (!accountId || accountId === 'guest' || scopeRef.current !== accountId) return;
    const updatedAt = Date.now();
    commitState((prev) => {
      if (scopeRef.current !== accountId || prev.profile.activeCourse !== courseId) return prev;
      const progress = startChapterTwo(courseId, prev.progress, true);
      return progress === prev.progress ? prev : { ...prev, progress, updatedAt };
    });
  }, [commitState]);

  const replaceAppState = useCallback((nextState: GuestAppState) => {
    setState(nextState);
    void saveGuestState(nextState, scopeRef.current);
  }, []);

  const importStateJson = useCallback((rawJson: string, mode: 'replace' | 'merge' = 'replace') => {
    const inspected = inspectImportedBackupJson(rawJson);
    if (!inspected.ok) return false;
    setState((prev) => {
      const next = mode === 'merge' ? mergeGuestStates(prev, inspected.state) : inspected.state;
      void saveGuestState(next, scopeRef.current);
      return next;
    });
    return true;
  }, []);

  const recordMistake = useCallback(
    (record: Omit<MistakeRecord, 'id' | 'timestamp'>) => {
      const now = Date.now();
      const entry: MistakeRecord = {
        ...record,
        id: `m-${record.exerciseId}-${now}`,
        timestamp: now,
      };
      setState((prev) => {
        const prevHistory = prev.progress.mistakeHistory ?? [];
        const nextHistory = [entry, ...prevHistory].slice(0, 80);
        const prevVocab = prev.progress.recentMistakeVocabIds ?? [];
        const nextVocab =
          record.vocabId && !prevVocab.includes(record.vocabId)
            ? [record.vocabId, ...prevVocab].slice(0, 40)
            : prevVocab;
        const next: GuestAppState = {
          ...prev,
          updatedAt: now,
          progress: {
            ...prev.progress,
            mistakeHistory: nextHistory,
            recentMistakeVocabIds: nextVocab,
          },
        };
        void saveGuestState(next, scopeRef.current);
        return next;
      });
    },
    [],
  );

  const recordDailyQuestActivity = useCallback(
    (patch: Partial<Omit<DailyQuestProgressState, 'dateKey' | 'claimedQuestIds'>>) => {
      const todayKey = getLocalDateKey();
      const now = Date.now();
      setState((prev) => {
        const cur = getActiveDailyQuestState(prev.progress, todayKey);
        const updated: DailyQuestProgressState = {
          dateKey: todayKey,
          lessonsCompleted: cur.lessonsCompleted + (patch.lessonsCompleted ?? 0),
          vocabPractised: cur.vocabPractised + (patch.vocabPractised ?? 0),
          bestCombo: Math.max(cur.bestCombo, patch.bestCombo ?? 0),
          listeningCompleted: cur.listeningCompleted + (patch.listeningCompleted ?? 0),
          conversationsCompleted: cur.conversationsCompleted + (patch.conversationsCompleted ?? 0),
          mistakesReviewed: cur.mistakesReviewed + (patch.mistakesReviewed ?? 0),
          claimedQuestIds: cur.claimedQuestIds,
        };
        const next: GuestAppState = {
          ...prev,
          updatedAt: now,
          progress: {
            ...prev.progress,
            dailyQuestState: updated,
          },
        };
        void saveGuestState(next, scopeRef.current);
        return next;
      });
    },
    [],
  );

  const claimDailyQuestReward = useCallback(
    (questId: DailyQuestId, xpReward: number): { claimed: boolean; xpAwarded: number } => {
      const todayKey = getLocalDateKey();
      const claimEventId = `quest-${todayKey}-${questId}`;
      const curQuest = getActiveDailyQuestState(state.progress, todayKey);
      const applied = new Set(state.progress.appliedEventIds ?? []);
      if (curQuest.claimedQuestIds.includes(questId) || applied.has(claimEventId)) {
        return { claimed: false, xpAwarded: 0 };
      }
      const safeXp = Math.max(0, Math.min(30, Math.round(xpReward)));
      const now = Date.now();
      setState((prev) => {
        const latestQuest = getActiveDailyQuestState(prev.progress, todayKey);
        const latestApplied = new Set(prev.progress.appliedEventIds ?? []);
        if (latestQuest.claimedQuestIds.includes(questId) || latestApplied.has(claimEventId)) {
          return prev;
        }
        const nextApplied = [...(prev.progress.appliedEventIds ?? []), claimEventId].slice(-250);
        const next: GuestAppState = {
          ...prev,
          updatedAt: now,
          progress: {
            ...prev.progress,
            // Quest XP adds to personal XP only (never artificially inflates competitive weekly leaderboard)
            xp: prev.progress.xp + safeXp,
            appliedEventIds: nextApplied,
            dailyQuestState: {
              ...latestQuest,
              claimedQuestIds: [...latestQuest.claimedQuestIds, questId],
            },
          },
        };
        void saveGuestState(next, scopeRef.current);
        return next;
      });
      return { claimed: true, xpAwarded: safeXp };
    },
    [state],
  );

  const recordScenarioCompletion = useCallback(
    (payload: ScenarioCompletionPayload): { xpAwarded: number; firstCompletion: boolean } => {
      const todayKey = getLocalDateKey();
      const now = Date.now();
      const prevRec = state.progress.completedScenarios?.[payload.scenarioId];
      const firstCompletion = !prevRec;
      const dailyRewardKey = `scenario-${todayKey}-${payload.scenarioId}`;
      const alreadyRewardedToday = (state.progress.appliedEventIds ?? []).includes(dailyRewardKey);
      const safeXp = alreadyRewardedToday ? 0 : Math.max(0, Math.min(40, Math.round(payload.xpEarned)));
      const minutes = Math.max(1, Math.min(10, Math.round(payload.minutesSpent ?? 3)));

      setState((prev) => {
        const latestPrev = prev.progress.completedScenarios?.[payload.scenarioId];
        const latestApplied = prev.progress.appliedEventIds ?? [];
        const canAward = !latestApplied.includes(dailyRewardKey);
        const grantXp = canAward ? safeXp : 0;
        const nextApplied = canAward ? [...latestApplied, dailyRewardKey].slice(-250) : latestApplied;
        const qCur = getActiveDailyQuestState(prev.progress, todayKey);
        const nextStreak = prev.profile.streakEnabled
          ? updateDailyStreak(prev.progress.streak, todayKey)
          : prev.progress.streak;

        const next: GuestAppState = {
          ...prev,
          updatedAt: now,
          progress: {
            ...prev.progress,
            xp: prev.progress.xp + grantXp,
            streak: nextStreak,
            dailyMinutes: {
              ...prev.progress.dailyMinutes,
              [todayKey]: (prev.progress.dailyMinutes[todayKey] ?? 0) + minutes,
            },
            appliedEventIds: nextApplied,
            completedScenarios: {
              ...(prev.progress.completedScenarios ?? {}),
              [payload.scenarioId]: {
                scenarioId: payload.scenarioId,
                courseId: payload.courseId,
                completedAt: now,
                bestAccuracy: Math.max(latestPrev?.bestAccuracy ?? 0, payload.accuracyPercent),
                attempts: (latestPrev?.attempts ?? 0) + 1,
              },
            },
            dailyQuestState: {
              ...qCur,
              conversationsCompleted: qCur.conversationsCompleted + 1,
            },
          },
        };
        void saveGuestState(next, scopeRef.current);
        return next;
      });

      return { xpAwarded: safeXp, firstCompletion };
    },
    [state],
  );

  const toggleFavouritePhrase = useCallback((phraseId: string) => {
    setState((prev) => {
      const current = prev.progress.favouritePhraseIds ?? [];
      const exists = current.includes(phraseId);
      const nextIds = exists
        ? current.filter((id) => id !== phraseId)
        : [...current, phraseId];
      const next: GuestAppState = {
        ...prev,
        updatedAt: Date.now(),
        progress: {
          ...prev.progress,
          favouritePhraseIds: nextIds,
        },
      };
      void saveGuestState(next, scopeRef.current);
      return next;
    });
  }, []);

  const toggleFavouriteVocab = useCallback((vocabId: string) => {
    setState((prev) => {
      const current = prev.progress.favouriteVocabIds ?? [];
      const exists = current.includes(vocabId);
      const nextIds = exists
        ? current.filter((id) => id !== vocabId)
        : [...current, vocabId];
      const next: GuestAppState = {
        ...prev,
        updatedAt: Date.now(),
        progress: {
          ...prev.progress,
          favouriteVocabIds: nextIds,
        },
      };
      void saveGuestState(next, scopeRef.current);
      return next;
    });
  }, []);

  const createVocabCollection = useCallback((rawName: string): string | null => {
    const trimmed = rawName.trim().slice(0, 48);
    if (!trimmed) return null;
    const id = `col-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    setState((prev) => {
      const existing = prev.progress.vocabCollections ?? [];
      if (existing.length >= 20) return prev;
      const next: GuestAppState = {
        ...prev,
        updatedAt: Date.now(),
        progress: {
          ...prev.progress,
          vocabCollections: [
            ...existing,
            { id, name: trimmed, vocabIds: [], createdAt: Date.now() },
          ],
        },
      };
      void saveGuestState(next, scopeRef.current);
      return next;
    });
    return id;
  }, []);

  const toggleVocabInCollection = useCallback((collectionId: string, vocabId: string) => {
    setState((prev) => {
      const existing = prev.progress.vocabCollections ?? [];
      const nextCollections = existing.map((col) => {
        if (col.id !== collectionId) return col;
        const has = col.vocabIds.includes(vocabId);
        return {
          ...col,
          vocabIds: has
            ? col.vocabIds.filter((id) => id !== vocabId)
            : [...col.vocabIds, vocabId],
        };
      });
      const next: GuestAppState = {
        ...prev,
        updatedAt: Date.now(),
        progress: {
          ...prev.progress,
          vocabCollections: nextCollections,
        },
      };
      void saveGuestState(next, scopeRef.current);
      return next;
    });
  }, []);

  const deleteVocabCollection = useCallback((collectionId: string) => {
    setState((prev) => {
      const existing = prev.progress.vocabCollections ?? [];
      const next: GuestAppState = {
        ...prev,
        updatedAt: Date.now(),
        progress: {
          ...prev.progress,
          vocabCollections: existing.filter((col) => col.id !== collectionId),
        },
      };
      void saveGuestState(next, scopeRef.current);
      return next;
    });
  }, []);

  const savePlacementRecommendation = useCallback(
    (record: PlacementRecommendationRecord, applyUnitOverride = false) => {
      setState((prev) => {
        // Placement strictly records a recommendation (and optional starting-unit unlock for signed-in learners).
        // It NEVER grants XP, completed lessons, streaks, passport stamps, or chapter mastery seals.
        let nextOverrides = prev.progress.unlockedOverrides;
        if (applyUnitOverride && record.recommendedUnitOrder > 1) {
          const course = getCourse(record.courseId);
          const targetUnit = course.units.find((u) => u.order === record.recommendedUnitOrder);
          const firstLessonId = targetUnit?.lessons[0]?.id;
          if (firstLessonId) {
            const currentList = prev.progress.unlockedOverrides?.[record.courseId] ?? [];
            const merged = currentList.includes(firstLessonId)
              ? currentList
              : [...currentList, firstLessonId];
            nextOverrides = {
              ...(prev.progress.unlockedOverrides ?? {}),
              [record.courseId]: merged,
            };
          }
        }
        const next: GuestAppState = {
          ...prev,
          updatedAt: Date.now(),
          progress: {
            ...prev.progress,
            unlockedOverrides: nextOverrides,
            placementRecommendations: {
              ...(prev.progress.placementRecommendations ?? {}),
              [record.courseId]: record,
            },
          },
        };
        void saveGuestState(next, scopeRef.current);
        return next;
      });
    },
    [],
  );

  const resetAllProgress = useCallback(async () => {
    recordedTokensRef.current.clear();
    const fresh = await clearGuestState(scopeRef.current);
    setState(fresh);
  }, []);

  const value = useMemo<AppStateContextValue>(
    () => ({
      state,
      storageScope,
      isHydrated,
      resolvedTheme,
      effectiveReducedMotion,
      featureFlags,
      updateFeatureFlags,
      resetFeatureFlags,
      updateProfile,
      setActiveCourse,
      recordLessonCompletion,
      recordReviewRating,
      recordMistake,
      recordDailyQuestActivity,
      claimDailyQuestReward,
      recordScenarioCompletion,
      recordHeartPenalty,
      recoverHearts,
      refreshHearts,
      markSyncEventsSynced,
      switchStorageScope,
      skipToChapterTwo,
      replaceAppState,
      importStateJson,
      resetAllProgress,
      toggleFavouritePhrase,
      toggleFavouriteVocab,
      createVocabCollection,
      toggleVocabInCollection,
      deleteVocabCollection,
      savePlacementRecommendation,
    }),
    [
      state,
      storageScope,
      isHydrated,
      resolvedTheme,
      effectiveReducedMotion,
      featureFlags,
      updateFeatureFlags,
      resetFeatureFlags,
      updateProfile,
      setActiveCourse,
      recordLessonCompletion,
      recordReviewRating,
      recordMistake,
      recordDailyQuestActivity,
      claimDailyQuestReward,
      recordScenarioCompletion,
      recordHeartPenalty,
      recoverHearts,
      refreshHearts,
      markSyncEventsSynced,
      switchStorageScope,
      skipToChapterTwo,
      replaceAppState,
      importStateJson,
      resetAllProgress,
      toggleFavouritePhrase,
      toggleFavouriteVocab,
      createVocabCollection,
      toggleVocabInCollection,
      deleteVocabCollection,
      savePlacementRecommendation,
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
