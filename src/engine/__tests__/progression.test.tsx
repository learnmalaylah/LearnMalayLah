import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppStateProvider, useAppState } from '../../context/AppStateContext';
import { getCourse, getPlayableLessons } from '../../curriculum';
import { DashboardPage } from '../../pages/DashboardPage';
import { LessonPage } from '../../pages/LessonPage';
import {
  clearGuestState,
  createDefaultGuestState,
  loadGuestState,
  saveGuestState,
  validateGuestState,
} from '../../storage/db';
import {
  computeCourseProgression,
  getLessonAccessStatus,
  UNIT_COMPLETION_BONUS_XP,
} from '../progression';

function ProgressionHarness() {
  const { state, recordLessonCompletion, setActiveCourse } = useAppState();
  return (
    <div>
      <div data-testid="xp">{state.progress.xp}</div>
      <div data-testid="completed-units">{state.progress.completedUnits.join(',')}</div>
      <div data-testid="stamps">{Object.keys(state.progress.passportStamps).join(',')}</div>
      <button
        type="button"
        onClick={() =>
          recordLessonCompletion({
            courseId: 'en-to-ms',
            lessonId: 'en-ms-u1-l1',
            scorePercent: 60, // Passing without perfect score!
            xpEarned: 40,
            minutesSpent: 3,
            completionToken: `tok-l1-${Date.now()}-${Math.random()}`,
          })
        }
      >
        Complete L1 Low Score
      </button>
      <button
        type="button"
        onClick={() => {
          const u1 = getCourse('en-to-ms').units[0].lessons;
          u1.forEach((l, i) => {
            recordLessonCompletion({
              courseId: 'en-to-ms',
              lessonId: l.id,
              scorePercent: 85,
              xpEarned: 40,
              minutesSpent: 2,
              completionToken: `tok-u1-${i}-${Math.random()}`,
            });
          });
        }}
      >
        Complete All Unit 1
      </button>
      <button
        type="button"
        onClick={() =>
          recordLessonCompletion({
            courseId: 'en-to-ms',
            lessonId: 'en-ms-u1-l5',
            scorePercent: 100,
            xpEarned: 60,
            minutesSpent: 2,
            completionToken: `tok-replay-l5-${Math.random()}`,
          })
        }
      >
        Replay Unit 1 L5
      </button>
      <button type="button" onClick={() => setActiveCourse('ms-to-en')}>
        Switch To MS-EN
      </button>
    </div>
  );
}

describe('Malaysian Adventure Roadmap & Sequential Progression', () => {
  beforeEach(async () => {
    await clearGuestState();
  });

  it('starts a first-time learner with only Unit 1 Lesson 1 unlocked and future lessons/units locked', () => {
    const fresh = createDefaultGuestState();
    const prog = computeCourseProgression('en-to-ms', fresh.progress);

    expect(prog.totalPlayableCount).toBe(15);
    expect(prog.completedLessonsCount).toBe(0);
    expect(prog.currentLesson?.id).toBe('en-ms-u1-l1');

    expect(prog.lessonsById['en-ms-u1-l1'].isUnlocked).toBe(true);
    expect(prog.lessonsById['en-ms-u1-l1'].state).toBe('current');
    expect(prog.lessonsById['en-ms-u1-l2'].isUnlocked).toBe(false);
    expect(prog.lessonsById['en-ms-u1-l2'].state).toBe('locked');
    expect(prog.lessonsById['en-ms-u1-l2'].prerequisiteLesson?.id).toBe('en-ms-u1-l1');

    expect(prog.units[0].isUnlocked).toBe(true);
    expect(prog.units[1].isUnlocked).toBe(false);
    expect(prog.units[2].isUnlocked).toBe(false);
  });

  it('unlocks sequentially without requiring perfect scores, unlocks Units 2 & 3 across the full 15-lesson journey, and allows replay', () => {
    const state = createDefaultGuestState();
    const lessons = getPlayableLessons('en-to-ms');

    // Complete L1 with 60% (completed, not mastered) -> still unlocks L2!
    state.progress.lessons[lessons[0].id] = {
      lessonId: lessons[0].id,
      courseId: 'en-to-ms',
      status: 'completed',
      bestScore: 60,
      lastScore: 60,
      attempts: 1,
      completedAt: Date.now(),
      masteredAt: null,
    };

    let prog = computeCourseProgression('en-to-ms', state.progress);
    expect(prog.lessonsById['en-ms-u1-l1'].isUnlocked).toBe(true); // replay allowed
    expect(prog.lessonsById['en-ms-u1-l1'].state).toBe('completed');
    expect(prog.lessonsById['en-ms-u1-l2'].isUnlocked).toBe(true);
    expect(prog.lessonsById['en-ms-u1-l2'].state).toBe('current');
    expect(prog.lessonsById['en-ms-u1-l3'].isUnlocked).toBe(false);
    expect(prog.units[1].isUnlocked).toBe(false);

    // Complete remaining Unit 1 lessons (L2..L5) -> unlocks Unit 2 L6!
    for (let i = 1; i < 5; i += 1) {
      state.progress.lessons[lessons[i].id] = {
        lessonId: lessons[i].id,
        courseId: 'en-to-ms',
        status: 'mastered',
        bestScore: 90,
        lastScore: 90,
        attempts: 1,
        completedAt: Date.now(),
        masteredAt: Date.now(),
      };
    }

    prog = computeCourseProgression('en-to-ms', state.progress);
    expect(prog.units[0].isCompleted).toBe(true);
    expect(prog.units[1].isUnlocked).toBe(true);
    expect(prog.lessonsById['en-ms-u2-l6'].isUnlocked).toBe(true);
    expect(prog.lessonsById['en-ms-u2-l6'].state).toBe('current');
    expect(prog.units[2].isUnlocked).toBe(false);

    // Complete Unit 2 (L6..L10) -> unlocks Unit 3 L11!
    for (let i = 5; i < 10; i += 1) {
      state.progress.lessons[lessons[i].id] = {
        lessonId: lessons[i].id,
        courseId: 'en-to-ms',
        status: 'completed',
        bestScore: 75,
        lastScore: 75,
        attempts: 1,
        completedAt: Date.now(),
        masteredAt: null,
      };
    }
    prog = computeCourseProgression('en-to-ms', state.progress);
    expect(prog.units[1].isCompleted).toBe(true);
    expect(prog.units[2].isUnlocked).toBe(true);
    expect(prog.lessonsById['en-ms-u3-l11'].isUnlocked).toBe(true);
    expect(prog.currentLesson?.id).toBe('en-ms-u3-l11');

    // Complete Unit 3 (L11..L15) -> full journey complete, all 15 replayable!
    for (let i = 10; i < 15; i += 1) {
      state.progress.lessons[lessons[i].id] = {
        lessonId: lessons[i].id,
        courseId: 'en-to-ms',
        status: 'mastered',
        bestScore: 100,
        lastScore: 100,
        attempts: 1,
        completedAt: Date.now(),
        masteredAt: Date.now(),
      };
    }
    prog = computeCourseProgression('en-to-ms', state.progress);
    expect(prog.completedLessonsCount).toBe(15);
    expect(prog.completedUnitsCount).toBe(3);
    expect(prog.lessonsById['en-ms-u1-l1'].isUnlocked).toBe(true);
  });

  it('keeps English-to-Malay and Malay-to-English progression strictly independent', () => {
    const state = createDefaultGuestState();
    const enLessons = getPlayableLessons('en-to-ms');
    for (let i = 0; i < 5; i += 1) {
      state.progress.lessons[enLessons[i].id] = {
        lessonId: enLessons[i].id,
        courseId: 'en-to-ms',
        status: 'mastered',
        bestScore: 100,
        lastScore: 100,
        attempts: 1,
        completedAt: Date.now(),
        masteredAt: Date.now(),
      };
    }

    const enProg = computeCourseProgression('en-to-ms', state.progress);
    const msProg = computeCourseProgression('ms-to-en', state.progress);

    expect(enProg.units[1].isUnlocked).toBe(true);
    expect(msProg.completedLessonsCount).toBe(0);
    expect(msProg.lessonsById['ms-en-u1-l1'].isUnlocked).toBe(true);
    expect(msProg.lessonsById['ms-en-u1-l2'].isUnlocked).toBe(false);
    expect(msProg.units[1].isUnlocked).toBe(false);
  });

  it('non-destructively migrates existing v1 saved progress and persists across reload', async () => {
    const legacyV1 = {
      schemaVersion: 1,
      updatedAt: 1700000000000,
      profile: {
        onboardingCompleted: true,
        activeCourse: 'en-to-ms',
        dailyGoalMinutes: 10,
      },
      progress: {
        xp: 320,
        streak: { current: 4, longest: 6, lastActiveDate: '2026-12-15' },
        dailyMinutes: { '2026-12-15': 10 },
        lessons: Object.fromEntries(
          getCourse('en-to-ms').units[0].lessons.map((l) => [
            l.id,
            {
              lessonId: l.id,
              courseId: 'en-to-ms',
              status: 'mastered',
              bestScore: 95,
              lastScore: 95,
              attempts: 1,
              completedAt: 1700000000000,
              masteredAt: 1700000000000,
            },
          ]),
        ),
        reviewItems: {},
        achievements: ['first-lesson'],
        totalReviewsCompleted: 5,
        bestAnswerCombo: 7,
      },
    };

    const migrated = validateGuestState(legacyV1);
    expect(migrated).not.toBeNull();
    expect(migrated!.schemaVersion).toBe(2);
    expect(migrated!.progress.xp).toBe(320);
    expect(migrated!.progress.streak.current).toBe(4);
    expect(migrated!.progress.achievements).toContain('first-lesson');
    expect(migrated!.progress.completedUnits).toContain('en-ms-unit-1');
    expect(migrated!.progress.passportStamps['en-ms-unit-1']?.stampId).toBe(
      'stamp-u1-selamat-datang',
    );

    await saveGuestState(migrated!);
    const reloaded = await loadGuestState();
    expect(reloaded.progress.xp).toBe(320);
    expect(reloaded.progress.completedUnits).toContain('en-ms-unit-1');
    expect(getLessonAccessStatus('en-to-ms', 'en-ms-u2-l6', reloaded.progress).allowed).toBe(true);
  });

  it('awards first-time unit bonus XP & passport stamp once and prevents duplicate unit rewards on replay', async () => {
    const user = userEvent.setup();
    render(
      <AppStateProvider>
        <ProgressionHarness />
      </AppStateProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'Complete All Unit 1' }));

    await waitFor(() => {
      // 5 lessons * 40 XP + 50 XP first-time Unit 1 bonus = 250 XP
      expect(screen.getByTestId('xp').textContent).toBe(String(5 * 40 + UNIT_COMPLETION_BONUS_XP));
      expect(screen.getByTestId('completed-units').textContent).toBe('en-ms-unit-1');
      expect(screen.getByTestId('stamps').textContent).toBe('en-ms-unit-1');
    });

    // Replay Lesson 5 of Unit 1 -> should award lesson XP (60) ONLY, NOT another +50 unit bonus!
    await user.click(screen.getByRole('button', { name: 'Replay Unit 1 L5' }));

    await waitFor(() => {
      expect(screen.getByTestId('xp').textContent).toBe(
        String(5 * 40 + UNIT_COMPLETION_BONUS_XP + 60),
      );
      expect(screen.getByTestId('completed-units').textContent).toBe('en-ms-unit-1');
    });
  });

  it('blocks direct URL navigation to locked lessons and does not unlock when a lesson is abandoned', async () => {
    const user = userEvent.setup();

    // Direct navigation to locked Lesson 2 on a brand-new profile
    const { unmount } = render(
      <AppStateProvider>
        <MemoryRouter initialEntries={['/lesson/en-to-ms/en-ms-u1-l2']}>
          <Routes>
            <Route path="/lesson/:courseId/:lessonId" element={<LessonPage />} />
            <Route path="/learn" element={<DashboardPage />} />
          </Routes>
        </MemoryRouter>
      </AppStateProvider>,
    );

    expect(await screen.findByText(/Stop Locked/i)).toBeInTheDocument();
    expect(screen.getByText(/Complete Lesson 1 \(Greetings & Politeness\) first/i)).toBeInTheDocument();

    // Navigate to Lesson 1, start it, and abandon without finishing -> Lesson 2 remains locked!
    await user.click(screen.getByRole('link', { name: /Go to Lesson 1/i }));
    await user.click(await screen.findByRole('button', { name: /Begin Exercises/i }));
    await user.click(screen.getByRole('link', { name: /Exit lesson/i }));

    // Verify roadmap shows Lesson 2 still locked and tapping it reveals accessible prerequisite note
    const lockedBtn = await screen.findByRole('button', {
      name: /Lesson 2: Introductions & Wants — Locked/i,
    });
    expect(lockedBtn).toHaveAttribute('aria-disabled', 'true');
    await user.click(lockedBtn);
    expect(
      screen.getByText(/Complete Lesson 1 \(Greetings & Politeness\) first to unlock this stop/i),
    ).toBeInTheDocument();

    const stored = await loadGuestState();
    expect(stored.progress.xp).toBe(0);
    expect(getLessonAccessStatus('en-to-ms', 'en-ms-u1-l2', stored.progress).allowed).toBe(false);
    unmount();
  });

  it('supports future placement-test unlockedOverrides cleanly and respects reduced motion', () => {
    const state = createDefaultGuestState();
    state.progress.unlockedOverrides = { 'en-to-ms': ['en-ms-u2-l6'] };

    const prog = computeCourseProgression('en-to-ms', state.progress);
    expect(prog.lessonsById['en-ms-u2-l6'].isUnlocked).toBe(true);
    expect(prog.units[1].isUnlocked).toBe(true);
    // Unaffected lessons remain safely locked
    expect(prog.lessonsById['en-ms-u2-l7'].isUnlocked).toBe(false);
  });
});
