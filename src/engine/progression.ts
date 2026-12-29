import { getCourse, getPlayableLessons } from '../curriculum';
import {
  CHAPTER_DEFINITIONS,
  getChapterForUnitOrder,
  type ChapterDefinition,
} from '../curriculum/chapters';
import type { CourseDirection, Lesson, Unit } from '../curriculum/types';
import type { LessonProgressRecord, ProgressState } from '../storage/types';

export type LessonUnlockState = 'mastered' | 'completed' | 'current' | 'unlocked' | 'locked';

export interface ProgressionAccessOptions {
  /** When explicitly false (guest mode), only Unit 1 is unlocked; Units 2+ require a free account. */
  isAuthenticated?: boolean;
}

export interface LessonRoadmapStatus {
  lesson: Lesson;
  unit: Unit;
  /** 1-based position within this unit */
  unitStepIndex: number;
  state: LessonUnlockState;
  isUnlocked: boolean;
  /** True when locked specifically because guest access is limited to Unit 1 */
  requiresAccount?: boolean;
  /** Previous chapter order required before this lesson unlocks (e.g. 1 when Chapter 2 is locked) */
  requiresPreviousChapter?: number | null;
  isCompleted: boolean;
  isMastered: boolean;
  /** True for the learner's primary next lesson on the whole course */
  isPrimaryCurrent: boolean;
  /** True for the next unlocked incomplete lesson inside THIS unit */
  isUnitCurrent: boolean;
  /** Backward-compatible alias: true if this is the active stop in its unit */
  isCurrent: boolean;
  record?: LessonProgressRecord;
  /** Prerequisite lesson required before this lesson unlocks (null if already unlocked) */
  prerequisiteLesson: Lesson | null;
}

export interface UnitRoadmapStatus {
  unit: Unit;
  chapterOrder: number;
  isUnlocked: boolean;
  /** True when locked specifically because guest access is limited to Unit 1 */
  requiresAccount?: boolean;
  /** Previous chapter order required before this unit unlocks */
  requiresPreviousChapter?: number | null;
  isCompleted: boolean;
  completedCount: number;
  totalPlayableCount: number;
  /** Next unlocked incomplete lesson inside this unit (null if all lessons in this unit are done) */
  nextLesson: Lesson | null;
  /** True when this unit is the learner's primary continuation unit */
  isActiveUnit: boolean;
  lessons: LessonRoadmapStatus[];
  prerequisiteUnit: Unit | null;
}

export interface ChapterRoadmapStatus {
  chapter: ChapterDefinition;
  isPublished: boolean;
  isUnlocked: boolean;
  isCompleted: boolean;
  requiresAccount: boolean;
  requiresPreviousChapter: number | null;
  completedLessonsCount: number;
  totalPlayableCount: number;
  completedUnitsCount: number;
  totalUnitsCount: number;
  /** Final mastery/assessment lesson of this chapter (last lesson of its final unit) */
  assessmentLesson: Lesson | null;
  units: UnitRoadmapStatus[];
}

export interface CourseProgressionSummary {
  courseId: CourseDirection;
  chapters: ChapterRoadmapStatus[];
  units: UnitRoadmapStatus[];
  lessonsById: Record<string, LessonRoadmapStatus>;
  /** Primary continuation lesson (prioritizes most recently studied unit with incomplete lessons) */
  currentLesson: Lesson | null;
  activeUnitId: string | null;
  activeChapterOrder: number;
  completedLessonsCount: number;
  totalPlayableCount: number;
  completedUnitsCount: number;
  totalUnitsCount: number;
}

export const UNIT_COMPLETION_BONUS_XP = 50;

/**
 * Lesson completion criterion:
 * Completing all exercises in a lesson marks status as 'completed' (<80%) or 'mastered' (>=80%).
 * Perfect scores are NOT required to progress to the next lesson or earn the unit stamp.
 */
export function isLessonCompletedRecord(rec?: LessonProgressRecord): boolean {
  return Boolean(rec && (rec.status === 'completed' || rec.status === 'mastered'));
}

/**
 * Explicit legacy-to-new lesson split mapping.
 * When an overloaded lesson is split into focused microlearning stops, existing learners who
 * completed the original lesson automatically get access to the split continuation without
 * retroactively awarding completion for genuinely new grammar lessons.
 */
export const LEGACY_LESSON_SPLIT_MAP: Record<string, string[]> = {
  'en-ms-u1-l1': ['en-ms-u1-l1b'],
  'en-ms-u1-l2': ['en-ms-u1-l2b'],
};

/** A confirmed placement changes access and the resume point only. */
export function startChapterTwo(
  courseId: CourseDirection,
  progress: ProgressState,
  isAuthenticated: boolean,
): ProgressState {
  if (!isAuthenticated) return progress;
  const chapter = computeCourseProgression(courseId, progress, { isAuthenticated })
    .chapters.find((entry) => entry.chapter.order === 2);
  if (!chapter?.isPublished || chapter.isUnlocked || chapter.requiresAccount) return progress;
  const unit = chapter.units.find((entry) => entry.lessons.length > 0)?.unit;
  const first = unit?.lessons.find((lesson) => lesson.status === 'playable');
  if (!unit || !first) return progress;

  // Each unit already opens at lesson one. An override for the chapter entry
  // satisfies the existing chapter gate without relaxing lesson prerequisites.
  return {
    ...progress,
    unlockedOverrides: {
      ...progress.unlockedOverrides,
      [courseId]: [...(progress.unlockedOverrides?.[courseId] ?? []), first.id],
    },
    lastStudiedUnitByCourse: { ...progress.lastStudiedUnitByCourse, [courseId]: unit.id },
  };
}

/**
 * Computes independent per-unit sequential progression for one course direction.
 *
 * Rules:
 * - Works dynamically for units of ANY length (no 5-lesson assumption).
 * - Course progress is strictly independent between 'en-to-ms' and 'ms-to-en'.
 * - The FIRST playable lesson of EVERY published unit is unlocked by default.
 * - Lessons 2..N within a unit unlock sequentially once the immediately preceding lesson
 *   in that SAME unit is completed/mastered (or if the learner already completed this or a
 *   later lesson in this unit before curriculum restructuring, or via LEGACY_LESSON_SPLIT_MAP).
 * - Never retroactively marks genuinely new grammar lessons as completed.
 */
export function computeCourseProgression(
  courseId: CourseDirection,
  progress: Pick<ProgressState, 'lessons' | 'unlockedOverrides' | 'lastStudiedUnitByCourse'>,
  options?: ProgressionAccessOptions,
): CourseProgressionSummary {
  const isGuestRestricted = options?.isAuthenticated === false;
  const course = getCourse(courseId);
  const playableOrdered = getPlayableLessons(courseId);
  const overrideSet = new Set(progress.unlockedOverrides?.[courseId] ?? []);

  // Grant non-retroactive unlock access for split continuations of already-completed legacy lessons
  for (const [legacyParentId, splitChildren] of Object.entries(LEGACY_LESSON_SPLIT_MAP)) {
    if (isLessonCompletedRecord(progress.lessons[legacyParentId])) {
      for (const childId of splitChildren) {
        overrideSet.add(childId);
      }
    }
  }

  // Compute per-chapter completion first so Chapter 2 unlocks cleanly once Chapter 1
  // (including its mastery challenge) is completed, while preserving any existing progress
  // or explicit overrides in later chapters.
  const chapterUnlockedMap = new Map<number, { isUnlocked: boolean; requiresPreviousChapter: number | null }>();
  let previousChapterCompleted = true;
  for (const chDef of CHAPTER_DEFINITIONS) {
    const chUnits = course.units.filter((u) => u.order >= chDef.unitStart && u.order <= chDef.unitEnd);
    const chPlayable = chUnits.flatMap((u) => u.lessons.filter((l) => l.status === 'playable'));
    const hasExistingProgressOrOverride = chPlayable.some(
      (l) => isLessonCompletedRecord(progress.lessons[l.id]) || overrideSet.has(l.id),
    );
    const chIsCompleted =
      chPlayable.length > 0 && chPlayable.every((l) => isLessonCompletedRecord(progress.lessons[l.id]));

    if (chDef.status !== 'published' || chPlayable.length === 0) {
      chapterUnlockedMap.set(chDef.order, {
        isUnlocked: false,
        requiresPreviousChapter: chDef.order > 1 ? chDef.order - 1 : null,
      });
    } else if (chDef.order === 1) {
      chapterUnlockedMap.set(chDef.order, { isUnlocked: true, requiresPreviousChapter: null });
    } else if (previousChapterCompleted || hasExistingProgressOrOverride) {
      chapterUnlockedMap.set(chDef.order, { isUnlocked: true, requiresPreviousChapter: null });
    } else {
      chapterUnlockedMap.set(chDef.order, {
        isUnlocked: false,
        requiresPreviousChapter: chDef.order - 1,
      });
    }
    previousChapterCompleted = chIsCompleted;
  }

  const lessonsById: Record<string, LessonRoadmapStatus> = {};
  const preliminaryUnits: Array<{
    unit: Unit;
    chapterOrder: number;
    unitPlayable: Lesson[];
    unlockedIds: Set<string>;
    prereqs: Map<string, Lesson | null>;
    nextLesson: Lesson | null;
    completedCount: number;
    isCompleted: boolean;
    requiresAccount: boolean;
    requiresPreviousChapter: number | null;
  }> = [];

  for (const unit of course.units) {
    const chDef = getChapterForUnitOrder(unit.order);
    const chGate = chapterUnlockedMap.get(chDef.order) ?? {
      isUnlocked: true,
      requiresPreviousChapter: null,
    };
    const unitPlayable = unit.lessons.filter((l) => l.status === 'playable');
    const unlockedIds = new Set<string>();
    const prereqs = new Map<string, Lesson | null>();
    const unitRequiresAccount = isGuestRestricted && unit.order > 1;
    const unitRequiresPrevChapter = !unitRequiresAccount && !chGate.isUnlocked
      ? chGate.requiresPreviousChapter
      : null;

    // Track highest completed index in this unit so existing learners who already progressed
    // past a newly inserted grammar lesson can revisit it freely without being locked out.
    let highestCompletedIdx = -1;
    for (let i = 0; i < unitPlayable.length; i += 1) {
      if (isLessonCompletedRecord(progress.lessons[unitPlayable[i].id])) {
        highestCompletedIdx = i;
      }
    }

    for (let i = 0; i < unitPlayable.length; i += 1) {
      const lesson = unitPlayable[i];
      if (unitRequiresAccount || unitRequiresPrevChapter !== null) {
        prereqs.set(lesson.id, null);
        continue;
      }

      const rec = progress.lessons[lesson.id];
      const prevLessonInUnit = i > 0 ? unitPlayable[i - 1] : null;
      const prevCompleted = prevLessonInUnit
        ? isLessonCompletedRecord(progress.lessons[prevLessonInUnit.id])
        : true;

      const alreadyCompleted = isLessonCompletedRecord(rec);
      const hasOverride = overrideSet.has(lesson.id);
      const beforePreviouslyCompletedStop = highestCompletedIdx >= 0 && i <= highestCompletedIdx;

      if (
        i === 0 ||
        prevCompleted ||
        alreadyCompleted ||
        hasOverride ||
        beforePreviouslyCompletedStop
      ) {
        unlockedIds.add(lesson.id);
        prereqs.set(lesson.id, null);
      } else {
        prereqs.set(lesson.id, prevLessonInUnit);
      }
    }

    const completedCount = unitPlayable.filter((l) =>
      isLessonCompletedRecord(progress.lessons[l.id]),
    ).length;
    const isCompleted = unitPlayable.length > 0 && completedCount === unitPlayable.length;
    const nextLesson =
      unitRequiresAccount || unitRequiresPrevChapter !== null
        ? null
        : (unitPlayable.find(
            (l) => unlockedIds.has(l.id) && !isLessonCompletedRecord(progress.lessons[l.id]),
          ) ?? null);

    preliminaryUnits.push({
      unit,
      chapterOrder: chDef.order,
      unitPlayable,
      unlockedIds,
      prereqs,
      nextLesson,
      completedCount,
      isCompleted,
      requiresAccount: unitRequiresAccount,
      requiresPreviousChapter: unitRequiresPrevChapter,
    });
  }

  // Choose primary continuation unit among accessible units
  let recentUnitId: string | null = progress.lastStudiedUnitByCourse?.[courseId] ?? null;
  if (!recentUnitId) {
    let latestTs = -1;
    for (const entry of preliminaryUnits) {
      if (entry.requiresAccount || entry.requiresPreviousChapter !== null) continue;
      for (const l of entry.unitPlayable) {
        const ts = progress.lessons[l.id]?.completedAt ?? -1;
        if (ts > latestTs) {
          latestTs = ts;
          recentUnitId = entry.unit.id;
        }
      }
    }
  }

  const accessibleUnits = preliminaryUnits.filter(
    (u) => !u.requiresAccount && u.requiresPreviousChapter === null,
  );
  const recentUnitEntry = recentUnitId
    ? accessibleUnits.find((u) => u.unit.id === recentUnitId && u.nextLesson !== null)
    : undefined;
  const firstIncompleteUnit = accessibleUnits.find((u) => u.nextLesson !== null);
  const primaryUnitEntry = recentUnitEntry ?? firstIncompleteUnit ?? accessibleUnits[0] ?? preliminaryUnits[0];

  const accessiblePlayable = accessibleUnits.flatMap((u) => u.unitPlayable);
  const firstUnmastered = accessiblePlayable.find(
    (l) => progress.lessons[l.id]?.status !== 'mastered',
  );
  const currentLesson =
    primaryUnitEntry?.nextLesson ??
    firstUnmastered ??
    accessiblePlayable[accessiblePlayable.length - 1] ??
    null;
  const activeUnitId = primaryUnitEntry?.unit.id ?? null;
  const activeChapterOrder = primaryUnitEntry?.chapterOrder ?? 1;

  const unitStatuses: UnitRoadmapStatus[] = preliminaryUnits.map((entry) => {
    const {
      unit,
      chapterOrder,
      unitPlayable,
      unlockedIds,
      prereqs,
      nextLesson,
      completedCount,
      isCompleted,
      requiresAccount,
      requiresPreviousChapter,
    } = entry;

    const unitLessonStatuses: LessonRoadmapStatus[] = unitPlayable.map((lesson, idx) => {
      const rec = progress.lessons[lesson.id];
      const isCompletedRec = isLessonCompletedRecord(rec);
      const isMastered = rec?.status === 'mastered';
      const isUnlocked =
        !requiresAccount && requiresPreviousChapter === null && unlockedIds.has(lesson.id);
      const isUnitCurrent = nextLesson?.id === lesson.id && isUnlocked;
      const isPrimaryCurrent = currentLesson?.id === lesson.id && isUnlocked;

      let state: LessonUnlockState;
      if (!isUnlocked) {
        state = 'locked';
      } else if (isMastered) {
        state = 'mastered';
      } else if (isCompletedRec) {
        state = 'completed';
      } else if (isUnitCurrent || isPrimaryCurrent) {
        state = 'current';
      } else {
        state = 'unlocked';
      }

      const statusObj: LessonRoadmapStatus = {
        lesson,
        unit,
        unitStepIndex: idx + 1,
        state,
        isUnlocked,
        requiresAccount,
        requiresPreviousChapter,
        isCompleted: isCompletedRec,
        isMastered,
        isPrimaryCurrent,
        isUnitCurrent,
        isCurrent: isUnitCurrent || isPrimaryCurrent,
        record: rec,
        prerequisiteLesson: isUnlocked ? null : (prereqs.get(lesson.id) ?? null),
      };
      lessonsById[lesson.id] = statusObj;
      return statusObj;
    });

    return {
      unit,
      chapterOrder,
      isUnlocked: !requiresAccount && requiresPreviousChapter === null && unitPlayable.length > 0,
      requiresAccount,
      requiresPreviousChapter,
      isCompleted,
      completedCount,
      totalPlayableCount: unitPlayable.length,
      nextLesson,
      isActiveUnit: unit.id === activeUnitId,
      lessons: unitLessonStatuses,
      prerequisiteUnit: null,
    };
  });

  const chapters: ChapterRoadmapStatus[] = CHAPTER_DEFINITIONS.map((chDef) => {
    const chUnits = unitStatuses.filter((u) => u.chapterOrder === chDef.order);
    const totalPlayable = chUnits.reduce((acc, u) => acc + u.totalPlayableCount, 0);
    const completedLessons = chUnits.reduce((acc, u) => acc + u.completedCount, 0);
    const completedUnits = chUnits.filter((u) => u.isCompleted).length;
    const isPublished = chDef.status === 'published' && totalPlayable > 0;
    const chGate = chapterUnlockedMap.get(chDef.order) ?? {
      isUnlocked: false,
      requiresPreviousChapter: chDef.order > 1 ? chDef.order - 1 : null,
    };
    const chRequiresAccount = isGuestRestricted && chDef.order > 1;
    const lastUnit = chUnits[chUnits.length - 1];
    const assessmentLesson =
      lastUnit && lastUnit.lessons.length > 0
        ? lastUnit.lessons[lastUnit.lessons.length - 1].lesson
        : null;

    return {
      chapter: chDef,
      isPublished,
      isUnlocked: isPublished && !chRequiresAccount && chGate.isUnlocked,
      isCompleted: isPublished && completedLessons === totalPlayable,
      requiresAccount: chRequiresAccount,
      requiresPreviousChapter:
        !chRequiresAccount && isPublished && !chGate.isUnlocked
          ? chGate.requiresPreviousChapter
          : null,
      completedLessonsCount: completedLessons,
      totalPlayableCount: totalPlayable,
      completedUnitsCount: completedUnits,
      totalUnitsCount: chUnits.length,
      assessmentLesson,
      units: chUnits,
    };
  });

  return {
    courseId,
    chapters,
    units: unitStatuses,
    lessonsById,
    currentLesson,
    activeUnitId,
    activeChapterOrder,
    completedLessonsCount: playableOrdered.filter((l) =>
      isLessonCompletedRecord(progress.lessons[l.id]),
    ).length,
    totalPlayableCount: playableOrdered.length,
    completedUnitsCount: unitStatuses.filter((u) => u.isCompleted).length,
    totalUnitsCount: unitStatuses.length,
  };
}

export function getLessonAccessStatus(
  courseId: CourseDirection,
  lessonId: string,
  progress: Pick<ProgressState, 'lessons' | 'unlockedOverrides' | 'lastStudiedUnitByCourse'>,
  options?: ProgressionAccessOptions,
): {
  allowed: boolean;
  requiresAccount: boolean;
  requiresPreviousChapter: number | null;
  status: LessonRoadmapStatus | null;
  currentLesson: Lesson | null;
  unitCurrentLesson: Lesson | null;
} {
  const progression = computeCourseProgression(courseId, progress, options);
  const status = progression.lessonsById[lessonId] ?? null;
  const owningUnitStatus = status
    ? progression.units.find((u) => u.unit.id === status.unit.id)
    : undefined;
  return {
    allowed: Boolean(status?.isUnlocked),
    requiresAccount: Boolean(status?.requiresAccount),
    requiresPreviousChapter: status?.requiresPreviousChapter ?? null,
    status,
    currentLesson: progression.currentLesson,
    unitCurrentLesson: owningUnitStatus?.nextLesson ?? progression.currentLesson,
  };
}

export function getNextUnlockedLessonAfter(
  courseId: CourseDirection,
  lessonId: string,
  progress: Pick<ProgressState, 'lessons' | 'unlockedOverrides' | 'lastStudiedUnitByCourse'>,
  options?: ProgressionAccessOptions,
): Lesson | null {
  const playable = getPlayableLessons(courseId);
  const idx = playable.findIndex((l) => l.id === lessonId);
  if (idx < 0 || idx + 1 >= playable.length) return null;
  const candidate = playable[idx + 1];
  const access = getLessonAccessStatus(courseId, candidate.id, progress, options);
  return access.allowed ? candidate : null;
}
