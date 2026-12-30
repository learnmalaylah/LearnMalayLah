import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GamificationCelebrationOverlay } from '../../components/GamificationCelebrationOverlay';
import { LessonCelebrationSummary } from '../../components/LessonCelebrationSummary';
import { AppStateProvider } from '../../context/AppStateContext';
import { GamificationFeedbackProvider } from '../../context/GamificationFeedbackContext';
import { CEFR_HONEST_DISCLAIMER_EN } from '../../curriculum/chapters';
import { GAMIFICATION_AUDIO_CATALOG } from '../gamificationAudio';
import {
  buildAchievementEvent,
  buildChapterCompleteEvent,
  buildDailyStreakEvent,
  buildHeartRecoveryEvent,
  buildUnitCompleteEvent,
  createGamificationDeduper,
  enqueueCelebrationOrdered,
  getCrossedPassportMilestone,
  getCrossedXpMilestone,
  getStreakMilestoneTier,
  STREAK_MILESTONE_DAYS,
} from '../gamificationCoordinator';

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
  };
}

describe('Celebration Experience V3 — Coordinator, Persistence & Priority Queue', () => {
  it('assigns distinct milestone tiers for Day 1 welcome and all 7 milestone days', () => {
    expect(getStreakMilestoneTier(1)).toBe('welcome');
    expect(getStreakMilestoneTier(2)).toBe('daily');
    const tiers = STREAK_MILESTONE_DAYS.map((d) => getStreakMilestoneTier(d));
    expect(new Set(tiers).size).toBe(STREAK_MILESTONE_DAYS.length);
    expect(buildDailyStreakEvent({ previousStreak: 29, newStreak: 30 }).audioId).toBe(
      'streak-legend',
    );
    expect(buildDailyStreakEvent({ previousStreak: 6, newStreak: 7 }).audioId).toBe(
      'streak-milestone',
    );
  });

  it('persists completed milestones so refreshing or reopening never replays them', () => {
    const storage = createMemoryStorage();
    const deduper1 = createGamificationDeduper(storage);
    const ach = buildAchievementEvent({
      achievementId: 'first-speaking-success',
      category: 'first-speaking',
    });
    expect(deduper1.canTrigger(ach)).toBe(true);
    deduper1.markTriggered(ach);
    expect(deduper1.canTrigger(ach)).toBe(false);

    // Simulate page refresh / app reopen with a brand-new deduper instance backed by same storage
    const deduper2 = createGamificationDeduper(storage);
    expect(deduper2.canTrigger(ach)).toBe(false);

    // Streak milestone 7 also stays suppressed across reopens
    const streak7 = buildDailyStreakEvent({
      previousStreak: 6,
      newStreak: 7,
      dateKey: '2026-12-30',
    });
    expect(deduper2.canTrigger(streak7)).toBe(true);
    deduper2.markTriggered(streak7);
    const deduper3 = createGamificationDeduper(storage);
    expect(
      deduper3.canTrigger(
        buildDailyStreakEvent({ previousStreak: 6, newStreak: 7, dateKey: '2026-12-31' }),
      ),
    ).toBe(false);
  });

  it('orders multiple simultaneous celebrations into a coherent non-overlapping sequence', () => {
    const ach = buildAchievementEvent({
      achievementId: 'first-lesson',
      category: 'first-lesson',
    });
    const streak = buildDailyStreakEvent({ previousStreak: 2, newStreak: 3 });
    const unit = buildUnitCompleteEvent({ unitOrder: 1, bonusXp: 50 });
    const chapter = buildChapterCompleteEvent({ chapterOrder: 1 });

    // First active item stays at index 0; pending items sort by priority (chapter -> unit -> streak -> achievement)
    let q = enqueueCelebrationOrdered([], ach);
    q = enqueueCelebrationOrdered(q, streak);
    q = enqueueCelebrationOrdered(q, unit);
    q = enqueueCelebrationOrdered(q, chapter);
    expect(q.map((e) => e.type)).toEqual([
      'achievement-unlock',
      'chapter-complete',
      'unit-complete',
      'daily-streak',
    ]);
  });

  it('detects XP and passport collection milestone crossings accurately without false triggers', () => {
    expect(getCrossedXpMilestone(80, 115)).toBe(100);
    expect(getCrossedXpMilestone(120, 160)).toBeNull();
    expect(getCrossedXpMilestone(480, 520)).toBe(500);
    expect(getCrossedPassportMilestone(2, 3)).toBe(3);
    expect(getCrossedPassportMilestone(3, 4)).toBeNull();
    expect(getCrossedPassportMilestone(9, 10)).toBe(10);
  });

  it('supports future Chapters 3-5 dynamically without animation-system rewrites and keeps honest CEFR copy', () => {
    for (const ch of [1, 2, 3, 4, 5]) {
      const ev = buildChapterCompleteEvent({ chapterOrder: ch, courseId: 'en-to-ms' });
      expect(ev.type).toBe('chapter-complete');
      if (ev.type === 'chapter-complete') {
        expect(ev.sealCode).toContain(`MY-CH${ch}`);
        expect(ev.honestCefrNote).toBe(CEFR_HONEST_DISCLAIMER_EN);
      }
    }
  });

  it('exposes all 16 pre-generated V3 celebration tracks with EN and MS captions', () => {
    const keys = Object.keys(GAMIFICATION_AUDIO_CATALOG);
    expect(keys.length).toBe(16);
    for (const meta of Object.values(GAMIFICATION_AUDIO_CATALOG)) {
      expect(meta.path.startsWith('/audio/gamification/')).toBe(true);
      expect(meta.captionEn.length).toBeGreaterThan(3);
      expect(meta.captionMs.length).toBeGreaterThan(3);
    }
  });
});

describe('Celebration Experience V3 — Overlay & Lesson Summary UI', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it('renders Malaysian destination arrival and passport-stamping animation for unit completion', () => {
    const onDismiss = vi.fn();
    const unitEvent = buildUnitCompleteEvent({
      unitOrder: 2,
      courseId: 'en-to-ms',
      bonusXp: 50,
      lessonsCompleted: 12,
      totalLessons: 12,
      unlockedNextUnitOrder: 3,
      previewMode: true,
    });

    render(
      <AppStateProvider>
        <GamificationCelebrationOverlay
          event={unitEvent}
          remainingCount={2}
          reducedMotion={false}
          soundEnabled={false}
          onDismiss={onDismiss}
        />
      </AppStateProvider>,
    );

    expect(screen.getByTestId('unit-destination-celebration')).toBeInTheDocument();
    expect(screen.getByText(/Makan & Jalan-Jalan/i)).toBeInTheDocument();
    expect(screen.getByTestId('gamif-queue-indicator')).toHaveTextContent('+2 more');

    // Advance past 2-stage transition to reveal the slammed passport stamp
    act(() => {
      vi.advanceTimersByTime(1250);
    });
    expect(screen.getByTestId('passport-stamp-slam')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Next \(2 left\)/i }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it('renders Chapter mastery seal reveal with honest non-certification disclaimer', () => {
    const chEvent = buildChapterCompleteEvent({
      chapterOrder: 3,
      courseId: 'en-to-ms',
      unitsCompleted: 10,
      lessonsCompleted: 120,
      totalXp: 4200,
      previewMode: true,
    });

    render(
      <GamificationCelebrationOverlay
        event={chEvent}
        reducedMotion
        soundEnabled={false}
        onDismiss={() => {}}
      />,
    );

    expect(screen.getByTestId('chapter-cinematic-celebration')).toBeInTheDocument();
    expect(screen.getByTestId('chapter-mastery-seal')).toHaveTextContent('MY-CH3-A2');
    expect(screen.getByText(/not a formal language certification/i)).toBeInTheDocument();
    vi.useRealTimers();
  });

  it('renders redesigned LessonCelebrationSummary with Perfect 100% animation, Hearts Restored, and Streak', () => {
    render(
      <MemoryRouter>
        <AppStateProvider>
          <GamificationFeedbackProvider>
            <LessonCelebrationSummary
              previewMode
              onPracticeAgain={() => {}}
              metrics={{
                lessonTitle: 'Polite Greetings',
                courseId: 'en-to-ms',
                scorePercent: 100,
                correctCount: 6,
                totalExercises: 6,
                xpEarned: 60,
                bestCombo: 6,
                elapsedSeconds: 45,
                newVocabCount: 4,
                isPerfect: true,
                isNewBestCombo: true,
                streakIncreased: true,
                newStreakCount: 7,
                dailyGoalReachedNow: true,
                unitCompletedNow: false,
                newlyUnlockedAchievements: ['first-lesson'],
                heartsRecoveredInLesson: 2,
                missedExercises: [],
              }}
            />
          </GamificationFeedbackProvider>
        </AppStateProvider>
      </MemoryRouter>,
    );

    expect(screen.getByTestId('perfect-lesson-crown')).toBeInTheDocument();
    expect(screen.getByTestId('summary-hearts-recovered')).toHaveTextContent('+2');
    expect(screen.getByTestId('summary-daily-streak')).toHaveTextContent('7d');
    vi.useRealTimers();
  });

  it('still blocks duplicate heart recovery transactions with heartsAdded <= 0', () => {
    const deduper = createGamificationDeduper(createMemoryStorage());
    const zeroHeart = buildHeartRecoveryEvent({
      kind: 'heart-free-gift',
      transactionId: 'tx-zero',
      heartsAdded: 0,
      newBalance: 5,
      maxHearts: 5,
    });
    expect(deduper.canTrigger(zeroHeart)).toBe(false);
    vi.useRealTimers();
  });
});
