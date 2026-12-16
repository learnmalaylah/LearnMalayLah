import { getCourse, getPlayableLessons } from '../curriculum';
import type { CourseDirection, Lesson, Unit } from '../curriculum/types';
import type { LessonProgressRecord, ProgressState } from '../storage/types';

export type LessonUnlockState = 'mastered' | 'completed' | 'current' | 'unlocked' | 'locked';

export interface LessonRoadmapStatus {
  lesson: Lesson;
  unit: Unit;
  state: LessonUnlockState;
  isUnlocked: boolean;
  isCompleted: boolean;
  isMastered: boolean;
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
  lessons: LessonRoadmapStatus[];
  /** Previous unit that must be completed to unlock this unit (null if unlocked) */
  prerequisiteUnit: Unit | null;
}

export interface CourseProgressionSummary {
  courseId: CourseDirection;
  units: UnitRoadmapStatus[];
  lessonsById: Record<string, LessonRoadmapStatus>;
  currentLesson: Lesson | null;
  completedLessonsCount: number;
  totalPlayableCount: number;
  completedUnitsCount: number;
  totalUnitsCount: number;
}

export const UNIT_COMPLETION_BONUS_XP = 50;

/**
 * Lesson completion criterion:
 * Completing all exercises in a lesson marks status as 'completed' (<80%) or 'mastered' (>=80%).
 * Perfect scores are NOT required to progress to the next lesson or unlock the next unit.
 */
export function isLessonCompletedRecord(rec?: LessonProgressRecord): boolean {
  return Boolean(rec && (rec.status === 'completed' || rec.status === 'mastered'));
}

/**
 * Computes full sequential lesson and unit unlock state for one course direction.
 *
 * Rules:
 * - Course progress is strictly independent between 'en-to-ms' and 'ms-to-en'.
 * - Lesson 1 of Unit 1 is always unlocked.
 * - Lesson k unlocks when lesson k-1 is completed/mastered (or if lesson k itself was already
 *   completed in saved progress, or explicitly unlocked by a future placement test override).
 * - Unit u unlocks when every playable lesson in Unit u-1 is completed/mastered (or if any
 *   lesson inside Unit u is already unlocked via legacy progress / placement override).
 * - Replaying completed lessons is always permitted.
 */
export function computeCourseProgression(
  courseId: CourseDirection,
  progress: Pick<ProgressState, 'lessons' | 'unlockedOverrides'>,
): CourseProgressionSummary {
  const course = getCourse(courseId);
  const playableOrdered = getPlayableLessons(courseId);
  const overrideSet = new Set(progress.unlockedOverrides?.[courseId] ?? []);

  const unlockedLessonIds = new Set<string>();
  const prerequisiteByLessonId = new Map<string, Lesson | null>();

  for (let i = 0; i < playableOrdered.length; i += 1) {
    const lesson = playableOrdered[i];
    const rec = progress.lessons[lesson.id];
    const prevLesson = i > 0 ? playableOrdered[i - 1] : null;
    const prevCompleted = prevLesson
      ? isLessonCompletedRecord(progress.lessons[prevLesson.id])
      : true;

    const alreadyCompleted = isLessonCompletedRecord(rec);
    const hasOverride = overrideSet.has(lesson.id);

    if (i === 0 || prevCompleted || alreadyCompleted || hasOverride) {
      unlockedLessonIds.add(lesson.id);
      prerequisiteByLessonId.set(lesson.id, null);
    } else {
      prerequisiteByLessonId.set(lesson.id, prevLesson);
    }
  }

  // Current lesson = first unlocked lesson that is not yet completed,
  // or if all 15 are completed, the first unmastered lesson, or the final lesson.
  const firstIncompleteUnlocked = playableOrdered.find(
    (l) => unlockedLessonIds.has(l.id) && !isLessonCompletedRecord(progress.lessons[l.id]),
  );
  const firstUnmastered = playableOrdered.find(
    (l) => progress.lessons[l.id]?.status !== 'mastered',
  );
  const currentLesson =
    firstIncompleteUnlocked ?? firstUnmastered ?? playableOrdered[playableOrdered.length - 1] ?? null;

  const lessonsById: Record<string, LessonRoadmapStatus> = {};
  const unitStatuses: UnitRoadmapStatus[] = [];

  for (let uIdx = 0; uIdx < course.units.length; uIdx += 1) {
    const unit = course.units[uIdx];
    const prevUnit = uIdx > 0 ? course.units[uIdx - 1] : null;
    const unitPlayable = unit.lessons.filter((l) => l.status === 'playable');

    const unitLessonStatuses: LessonRoadmapStatus[] = unitPlayable.map((lesson) => {
      const rec = progress.lessons[lesson.id];
      const isCompleted = isLessonCompletedRecord(rec);
      const isMastered = rec?.status === 'mastered';
      const isUnlocked = unlockedLessonIds.has(lesson.id);
      const isCurrent = currentLesson?.id === lesson.id && isUnlocked;

      let state: LessonUnlockState;
      if (!isUnlocked) {
        state = 'locked';
      } else if (isMastered) {
        state = 'mastered';
      } else if (isCompleted) {
        state = 'completed';
      } else if (isCurrent) {
        state = 'current';
      } else {
        state = 'unlocked';
      }

      const statusObj: LessonRoadmapStatus = {
        lesson,
        unit,
        state,
        isUnlocked,
        isCompleted,
        isMastered,
        isCurrent,
        record: rec,
        prerequisiteLesson: isUnlocked ? null : (prerequisiteByLessonId.get(lesson.id) ?? null),
      };
      lessonsById[lesson.id] = statusObj;
      return statusObj;
    });

    const completedCount = unitLessonStatuses.filter((s) => s.isCompleted).length;
    const isCompleted = unitPlayable.length > 0 && completedCount === unitPlayable.length;
    const isUnlocked =
      uIdx === 0 || unitLessonStatuses.some((s) => s.isUnlocked);

    unitStatuses.push({
      unit,
      isUnlocked,
      isCompleted,
      completedCount,
      totalPlayableCount: unitPlayable.length,
      lessons: unitLessonStatuses,
      prerequisiteUnit: isUnlocked ? null : prevUnit,
    });
  }

  return {
    courseId,
    units: unitStatuses,
    lessonsById,
    currentLesson,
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
  progress: Pick<ProgressState, 'lessons' | 'unlockedOverrides'>,
): {
  allowed: boolean;
  status: LessonRoadmapStatus | null;
  currentLesson: Lesson | null;
} {
  const progression = computeCourseProgression(courseId, progress);
  const status = progression.lessonsById[lessonId] ?? null;
  return {
    allowed: Boolean(status?.isUnlocked),
    status,
    currentLesson: progression.currentLesson,
  };
}

export function getNextUnlockedLessonAfter(
  courseId: CourseDirection,
  lessonId: string,
  progress: Pick<ProgressState, 'lessons' | 'unlockedOverrides'>,
): Lesson | null {
  const playable = getPlayableLessons(courseId);
  const idx = playable.findIndex((l) => l.id === lessonId);
  if (idx < 0 || idx + 1 >= playable.length) return null;
  const candidate = playable[idx + 1];
  const access = getLessonAccessStatus(courseId, candidate.id, progress);
  return access.allowed ? candidate : null;
}
