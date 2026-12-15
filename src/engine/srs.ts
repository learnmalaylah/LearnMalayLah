import type { CourseDirection } from '../curriculum/types';
import type { LessonProgressRecord, ReviewItemRecord, StreakState } from '../storage/types';

export type ReviewRating = 'again' | 'hard' | 'good' | 'easy';

const DAY_MS = 24 * 60 * 60 * 1000;

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createInitialReviewItem(
  itemId: string,
  courseId: CourseDirection,
  lessonId: string,
  nowMs: number = Date.now(),
): ReviewItemRecord {
  return {
    itemId,
    courseId,
    lessonId,
    ease: 2.5,
    intervalDays: 0,
    repetitions: 0,
    dueAt: nowMs,
    lastResult: null,
    lastReviewedAt: null,
  };
}

/**
 * SM-2-inspired spaced retrieval scheduler.
 * Deviation from textbook SM-2 (documented per Research Deliverable 23):
 * - Uses 4 learner-friendly buttons ('again' | 'hard' | 'good' | 'easy')
 * - Clamps minimum ease factor to 1.3 and caps single-step jumps cleanly for beginner retention.
 */
export function scheduleReviewItem(
  item: ReviewItemRecord,
  rating: ReviewRating,
  nowMs: number = Date.now(),
): ReviewItemRecord {
  let ease = item.ease;
  let intervalDays = item.intervalDays;
  let repetitions = item.repetitions;

  if (rating === 'again') {
    repetitions = 0;
    intervalDays = 0;
    ease = Math.max(1.3, Number((ease - 0.2).toFixed(2)));
    return {
      ...item,
      ease,
      intervalDays,
      repetitions,
      dueAt: nowMs + 10 * 60 * 1000, // revisit in 10 minutes
      lastResult: 'again',
      lastReviewedAt: nowMs,
    };
  }

  if (rating === 'hard') {
    ease = Math.max(1.3, Number((ease - 0.15).toFixed(2)));
    intervalDays = repetitions === 0 ? 1 : Math.max(1, Math.round(intervalDays * 1.2));
    repetitions += 1;
  } else if (rating === 'good') {
    if (repetitions === 0) {
      intervalDays = 1;
    } else if (repetitions === 1) {
      intervalDays = 3;
    } else {
      intervalDays = Math.max(2, Math.round(intervalDays * ease));
    }
    repetitions += 1;
  } else {
    // easy
    ease = Number((ease + 0.15).toFixed(2));
    if (repetitions === 0) {
      intervalDays = 4;
    } else {
      intervalDays = Math.max(4, Math.round(intervalDays * ease * 1.3));
    }
    repetitions += 1;
  }

  return {
    ...item,
    ease,
    intervalDays,
    repetitions,
    dueAt: nowMs + intervalDays * DAY_MS,
    lastResult: rating,
    lastReviewedAt: nowMs,
  };
}

export function getDueReviewItems(
  items: Record<string, ReviewItemRecord>,
  courseId?: CourseDirection,
  nowMs: number = Date.now(),
): ReviewItemRecord[] {
  return Object.values(items)
    .filter((item) => (!courseId || item.courseId === courseId) && item.dueAt <= nowMs)
    .sort((a, b) => a.dueAt - b.dueAt);
}

/**
 * Updates daily streak idempotently using local YYYY-MM-DD date keys.
 */
export function updateDailyStreak(streak: StreakState, todayKey: string): StreakState {
  if (streak.lastActiveDate === todayKey) {
    return streak;
  }

  if (streak.lastActiveDate) {
    const prevDate = new Date(`${streak.lastActiveDate}T00:00:00`);
    const currentDate = new Date(`${todayKey}T00:00:00`);
    const diffDays = Math.round((currentDate.getTime() - prevDate.getTime()) / DAY_MS);

    if (diffDays === 1) {
      const nextCurrent = streak.current + 1;
      return {
        current: nextCurrent,
        longest: Math.max(streak.longest, nextCurrent),
        lastActiveDate: todayKey,
      };
    }
  }

  return {
    current: 1,
    longest: Math.max(streak.longest, 1),
    lastActiveDate: todayKey,
  };
}

export function calculateCourseMastery(
  lessonIds: string[],
  lessons: Record<string, LessonProgressRecord>,
): number {
  if (lessonIds.length === 0) return 0;
  const sum = lessonIds.reduce((acc, id) => {
    const record = lessons[id];
    if (!record) return acc;
    return acc + Math.min(100, Math.max(0, record.bestScore));
  }, 0);
  return Math.round(sum / lessonIds.length);
}
