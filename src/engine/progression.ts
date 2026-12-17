import { getCourse, getPlayableLessons } from '../curriculum';
import type { CourseDirection, Lesson, Unit } from '../curriculum/types';
import type { LessonProgressRecord, ProgressState } from '../storage/types';

export type LessonUnlockState = 'mastered' | 'completed' | 'current' | 'unlocked' | 'locked';

export interface LessonRoadmapStatus {
  lesson: Lesson;
  unit: Unit;
  /** 1-based position within this unit (1..5) */
  unitStepIndex: number;
  state: LessonUnlockState;
  isUnlocked: boolean;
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
  isUnlocked: boolean;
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

export interface CourseProgressionSummary {
  courseId: CourseDirection;
  units: UnitRoadmapStatus[];
  lessonsById: Record<string, LessonRoadmapStatus>;
  /** Primary continuation lesson (prioritizes most recently studied unit with incomplete lessons) */
  currentLesson: Lesson | null;
  activeUnitId: string | null;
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
 * Computes independent per-unit sequential progression for one course direction.
 *
 * Rules:
 * - Course progress is strictly independent between 'en-to-ms' and 'ms-to-en'.
 * - The FIRST playable lesson of EVERY published unit is unlocked by default so learners
 *   can freely explore Unit 1, Unit 2, or Unit 3 without finishing earlier units first.
 * - Lessons 2..N within a unit remain locked until the immediately preceding lesson
 *   in that SAME unit is completed/mastered (or already completed in saved progress,
 *   or explicitly unlocked via unlockedOverrides for a future placement test).
 * - Completed lessons remain replayable forever.
 * - Primary continuation highlights the most recently studied unit that still has
 *   remaining lessons (falling back to the first incomplete unit).
 */
export function computeCourseProgression(
  courseId: CourseDirection,
  progress: Pick<ProgressState, 'lessons' | 'unlockedOverrides' | 'lastStudiedUnitByCourse'>,
): CourseProgressionSummary {
  const course = getCourse(courseId);
  const playableOrdered = getPlayableLessons(courseId);
  const overrideSet = new Set(progress.unlockedOverrides?.[courseId] ?? []);

  const lessonsById: Record<string, LessonRoadmapStatus> = {};
  const preliminaryUnits: Array<{
    unit: Unit;
    unitPlayable: Lesson[];
    unlockedIds: Set<string>;
    prereqs: Map<string, Lesson | null>;
    nextLesson: Lesson | null;
    completedCount: number;
    isCompleted: boolean;
  }> = [];

  for (const unit of course.units) {
    const unitPlayable = unit.lessons.filter((l) => l.status === 'playable');
    const unlockedIds = new Set<string>();
    const prereqs = new Map<string, Lesson | null>();

    for (let i = 0; i < unitPlayable.length; i += 1) {
      const lesson = unitPlayable[i];
      const rec = progress.lessons[lesson.id];
      const prevLessonInUnit = i > 0 ? unitPlayable[i - 1] : null;
      const prevCompleted = prevLessonInUnit
        ? isLessonCompletedRecord(progress.lessons[prevLessonInUnit.id])
        : true;

      const alreadyCompleted = isLessonCompletedRecord(rec);
      const hasOverride = overrideSet.has(lesson.id);

      // Independent per-unit sequential rule: index 0 of every published unit is always unlocked!
      if (i === 0 || prevCompleted || alreadyCompleted || hasOverride) {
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
      unitPlayable.find(
        (l) => unlockedIds.has(l.id) && !isLessonCompletedRecord(progress.lessons[l.id]),
      ) ?? null;

    preliminaryUnits.push({
      unit,
      unitPlayable,
      unlockedIds,
      prereqs,
      nextLesson,
      completedCount,
      isCompleted,
    });
  }

  // Choose primary continuation unit:
  // 1) Most recently studied unit (from lastStudiedUnitByCourse or latest lesson completedAt) if it still has a nextLesson
  // 2) First unit with an incomplete nextLesson
  // 3) First unmastered lesson across the course, or the final lesson
  let recentUnitId: string | null = progress.lastStudiedUnitByCourse?.[courseId] ?? null;
  if (!recentUnitId) {
    let latestTs = -1;
    for (const entry of preliminaryUnits) {
      for (const l of entry.unitPlayable) {
        const ts = progress.lessons[l.id]?.completedAt ?? -1;
        if (ts > latestTs) {
          latestTs = ts;
          recentUnitId = entry.unit.id;
        }
      }
    }
  }

  const recentUnitEntry = recentUnitId
    ? preliminaryUnits.find((u) => u.unit.id === recentUnitId && u.nextLesson !== null)
    : undefined;
  const firstIncompleteUnit = preliminaryUnits.find((u) => u.nextLesson !== null);
  const primaryUnitEntry = recentUnitEntry ?? firstIncompleteUnit ?? preliminaryUnits[0];

  const firstUnmastered = playableOrdered.find(
    (l) => progress.lessons[l.id]?.status !== 'mastered',
  );
  const currentLesson =
    primaryUnitEntry?.nextLesson ??
    firstUnmastered ??
    playableOrdered[playableOrdered.length - 1] ??
    null;
  const activeUnitId = primaryUnitEntry?.unit.id ?? null;

  const unitStatuses: UnitRoadmapStatus[] = preliminaryUnits.map((entry) => {
    const { unit, unitPlayable, unlockedIds, prereqs, nextLesson, completedCount, isCompleted } =
      entry;

    const unitLessonStatuses: LessonRoadmapStatus[] = unitPlayable.map((lesson, idx) => {
      const rec = progress.lessons[lesson.id];
      const isCompletedRec = isLessonCompletedRecord(rec);
      const isMastered = rec?.status === 'mastered';
      const isUnlocked = unlockedIds.has(lesson.id);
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
      isUnlocked: unitPlayable.length > 0,
      isCompleted,
      completedCount,
      totalPlayableCount: unitPlayable.length,
      nextLesson,
      isActiveUnit: unit.id === activeUnitId,
      lessons: unitLessonStatuses,
      prerequisiteUnit: null,
    };
  });

  return {
    courseId,
    units: unitStatuses,
    lessonsById,
    currentLesson,
    activeUnitId,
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
): {
  allowed: boolean;
  status: LessonRoadmapStatus | null;
  currentLesson: Lesson | null;
  unitCurrentLesson: Lesson | null;
} {
  const progression = computeCourseProgression(courseId, progress);
  const status = progression.lessonsById[lessonId] ?? null;
  const owningUnitStatus = status
    ? progression.units.find((u) => u.unit.id === status.unit.id)
    : undefined;
  return {
    allowed: Boolean(status?.isUnlocked),
    status,
    currentLesson: progression.currentLesson,
    unitCurrentLesson: owningUnitStatus?.nextLesson ?? progression.currentLesson,
  };
}

export function getNextUnlockedLessonAfter(
  courseId: CourseDirection,
  lessonId: string,
  progress: Pick<ProgressState, 'lessons' | 'unlockedOverrides' | 'lastStudiedUnitByCourse'>,
): Lesson | null {
  const playable = getPlayableLessons(courseId);
  const idx = playable.findIndex((l) => l.id === lessonId);
  if (idx < 0 || idx + 1 >= playable.length) return null;
  const candidate = playable[idx + 1];
  const access = getLessonAccessStatus(courseId, candidate.id, progress);
  return access.allowed ? candidate : null;
}
