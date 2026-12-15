import { describe, expect, it } from 'vitest';
import {
  calculateCourseMastery,
  createInitialReviewItem,
  getDueReviewItems,
  scheduleReviewItem,
  updateDailyStreak,
} from '../srs';

describe('spaced repetition & streaks', () => {
  it('progresses intervals on good/easy and resets cleanly on again', () => {
    const startMs = Date.UTC(2026, 11, 15, 10, 0, 0);
    const initial = createInitialReviewItem('vocab-1', 'en-to-ms', 'en-ms-u1-l1', startMs);

    const afterGood1 = scheduleReviewItem(initial, 'good', startMs);
    expect(afterGood1.repetitions).toBe(1);
    expect(afterGood1.intervalDays).toBe(1);
    expect(afterGood1.dueAt).toBeGreaterThan(startMs);

    const afterGood2 = scheduleReviewItem(afterGood1, 'good', afterGood1.dueAt);
    expect(afterGood2.repetitions).toBe(2);
    expect(afterGood2.intervalDays).toBe(3);

    const afterAgain = scheduleReviewItem(afterGood2, 'again', afterGood2.dueAt);
    expect(afterAgain.repetitions).toBe(0);
    expect(afterAgain.intervalDays).toBe(0);
    expect(afterAgain.ease).toBeGreaterThanOrEqual(1.3);
  });

  it('filters due items by course and timestamp', () => {
    const now = 1_000_000;
    const items = {
      a: createInitialReviewItem('a', 'en-to-ms', 'l1', now - 5000),
      b: { ...createInitialReviewItem('b', 'en-to-ms', 'l1', now), dueAt: now + 50000 },
      c: createInitialReviewItem('c', 'ms-to-en', 'l2', now - 1000),
    };

    const dueEnMs = getDueReviewItems(items, 'en-to-ms', now);
    expect(dueEnMs.map((i) => i.itemId)).toEqual(['a']);
  });

  it('updates daily streak idempotently on same day and increments on consecutive day', () => {
    const day1 = updateDailyStreak({ current: 0, longest: 0, lastActiveDate: null }, '2026-12-15');
    expect(day1).toEqual({ current: 1, longest: 1, lastActiveDate: '2026-12-15' });

    const sameDay = updateDailyStreak(day1, '2026-12-15');
    expect(sameDay).toEqual(day1);

    const day2 = updateDailyStreak(day1, '2026-12-16');
    expect(day2).toEqual({ current: 2, longest: 2, lastActiveDate: '2026-12-16' });

    const afterGap = updateDailyStreak(day2, '2026-12-20');
    expect(afterGap).toEqual({ current: 1, longest: 2, lastActiveDate: '2026-12-20' });
  });

  it('calculates course mastery percentage accurately', () => {
    const mastery = calculateCourseMastery(['l1', 'l2'], {
      l1: {
        lessonId: 'l1',
        courseId: 'en-to-ms',
        status: 'mastered',
        bestScore: 100,
        lastScore: 100,
        attempts: 1,
        completedAt: 1,
        masteredAt: 1,
      },
      l2: {
        lessonId: 'l2',
        courseId: 'en-to-ms',
        status: 'completed',
        bestScore: 60,
        lastScore: 60,
        attempts: 1,
        completedAt: 1,
        masteredAt: null,
      },
    });
    expect(mastery).toBe(80);
  });
});
