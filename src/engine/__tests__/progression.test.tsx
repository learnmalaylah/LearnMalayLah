import { mergeGuestStates } from '../../storage/backup';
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
  startChapterTwo,
  computeCourseProgression,
  getLessonAccessStatus,
  UNIT_COMPLETION_BONUS_XP,
} from '../progression';

function ProgressionHarness() {
  const { state, recordLessonCompletion } = useAppState();
  const prog = computeCourseProgression('en-to-ms', state.progress);
  return (
    <div>
      <div data-testid="xp">{state.progress.xp}</div>
      <div data-testid="completed-units">{state.progress.completedUnits.join(',')}</div>
      <div data-testid="stamps">{Object.keys(state.progress.passportStamps).join(',')}</div>
      <div data-testid="primary-lesson">{prog.currentLesson?.id ?? ''}</div>
      <div data-testid="active-unit">{prog.activeUnitId ?? ''}</div>
      <button
        type="button"
        onClick={() =>
          recordLessonCompletion({
            courseId: 'en-to-ms',
            lessonId: 'en-ms-u2-l6',
            scorePercent: 70, // Passing without perfect score!
            xpEarned: 40,
            minutesSpent: 3,
            completionToken: `tok-u2-l6-${Math.random()}`,
          })
        }
      >
        Complete Unit 2 Lesson 1
      </button>
      <button
        type="button"
        onClick={() => {
          const u2 = getCourse('en-to-ms').units[1].lessons;
          u2.forEach((l, i) => {
            recordLessonCompletion({
              courseId: 'en-to-ms',
              lessonId: l.id,
              scorePercent: 88,
              xpEarned: 40,
              minutesSpent: 2,
              completionToken: `tok-u2-${i}-${Math.random()}`,
            });
          });
        }}
      >
        Complete All Unit 2
      </button>
      <button
        type="button"
        onClick={() =>
          recordLessonCompletion({
            courseId: 'en-to-ms',
            lessonId: 'en-ms-u2-l10',
            scorePercent: 100,
            xpEarned: 60,
            minutesSpent: 2,
            completionToken: `tok-replay-u2-l10-${Math.random()}`,
          })
        }
      >
        Replay Unit 2 Last Lesson
      </button>
    </div>
  );
}

describe('Malaysian Adventure Roadmap & Per-Unit Independent Sequential Progression', () => {
  beforeEach(async () => {
    await clearGuestState();
  });

  it('unlocks Lesson 1 of every unit in unlocked Chapter 1, locks Chapter 2 until Chapter 1 completes, and unlocks Chapter 2 cleanly afterwards', () => {
    const fresh = createDefaultGuestState();
    const enProg = computeCourseProgression('en-to-ms', fresh.progress);
    const msProg = computeCourseProgression('ms-to-en', fresh.progress);

    expect(enProg.totalPlayableCount).toBe(157);
    expect(msProg.totalPlayableCount).toBe(155);

    for (const prog of [enProg, msProg]) {
      expect(prog.units.length).toBe(20);
      expect(prog.chapters.length).toBe(5);
      expect(prog.chapters[0].isUnlocked).toBe(true);
      expect(prog.chapters[1].isUnlocked).toBe(false);
      expect(prog.chapters[1].requiresPreviousChapter).toBe(1);
      expect(prog.chapters[2].isPublished).toBe(false);

      // Chapter 1 units (1..10): Lesson 1 unlocked by default, Lessons 2..N sequential
      for (const unitStatus of prog.units.filter((u) => u.chapterOrder === 1)) {
        expect(unitStatus.isUnlocked).toBe(true);
        expect(unitStatus.lessons[0].isUnlocked).toBe(true);
        expect(unitStatus.lessons[0].state).toBe('current');
        expect(unitStatus.nextLesson?.id).toBe(unitStatus.lessons[0].lesson.id);

        for (let i = 1; i < unitStatus.lessons.length; i += 1) {
          expect(unitStatus.lessons[i].isUnlocked).toBe(false);
          expect(unitStatus.lessons[i].state).toBe('locked');
          expect(unitStatus.lessons[i].prerequisiteLesson?.id).toBe(
            unitStatus.lessons[i - 1].lesson.id,
          );
        }
      }

      // Chapter 2 units (11..20): locked until Chapter 1 completes
      for (const unitStatus of prog.units.filter((u) => u.chapterOrder === 2)) {
        expect(unitStatus.isUnlocked).toBe(false);
        expect(unitStatus.requiresPreviousChapter).toBe(1);
      }
    }

    // Direct URL access to Chapter 2 Lesson 1 is blocked before Chapter 1 finishes
    const ch2DirectBlocked = getLessonAccessStatus('en-to-ms', 'en-ms-u11-l1', fresh.progress, {
      isAuthenticated: true,
    });
    expect(ch2DirectBlocked.allowed).toBe(false);
    expect(ch2DirectBlocked.requiresPreviousChapter).toBe(1);

    // Completing all Chapter 1 lessons unlocks Chapter 2 with independent Unit 11-20 Lesson 1 access
    const completedCh1 = createDefaultGuestState();
    for (const u of enProg.units.filter((u) => u.chapterOrder === 1)) {
      for (const l of u.lessons) {
        completedCh1.progress.lessons[l.lesson.id] = {
          lessonId: l.lesson.id,
          courseId: 'en-to-ms',
          status: 'completed',
          bestScore: 90,
          lastScore: 90,
          attempts: 1,
          completedAt: Date.now(),
          masteredAt: null,
        };
      }
    }
    const unlockedCh2Prog = computeCourseProgression('en-to-ms', completedCh1.progress, {
      isAuthenticated: true,
    });
    expect(unlockedCh2Prog.chapters[0].isCompleted).toBe(true);
    expect(unlockedCh2Prog.chapters[1].isUnlocked).toBe(true);
    for (const u of unlockedCh2Prog.units.filter((u) => u.chapterOrder === 2)) {
      expect(u.isUnlocked).toBe(true);
      expect(u.lessons[0].isUnlocked).toBe(true);
    }
    // Malay -> English remains independent (Chapter 2 still locked in ms-to-en)
    const msStillLocked = computeCourseProgression('ms-to-en', completedCh1.progress, {
      isAuthenticated: true,
    });
    expect(msStillLocked.chapters[1].isUnlocked).toBe(false);
  });

  it('supports independent sequential progress across units without requiring Unit 1 first, and shifts primary continuation to the most recently studied unit', async () => {
    const user = userEvent.setup();
    render(
      <AppStateProvider>
        <ProgressionHarness />
      </AppStateProvider>,
    );

    // Initially primary continuation is Unit 1 Lesson 1
    expect(screen.getByTestId('primary-lesson').textContent).toBe('en-ms-u1-l1');
    expect(screen.getByTestId('active-unit').textContent).toBe('en-ms-unit-1');

    // Learner jumps directly into Unit 2 Lesson 1 (en-ms-u2-l6) and completes it at 70%
    await user.click(screen.getByRole('button', { name: 'Complete Unit 2 Lesson 1' }));

    await waitFor(() => {
      // Primary continuation shifts to Unit 2 Lesson 2 (en-ms-u2-l7)!
      expect(screen.getByTestId('active-unit').textContent).toBe('en-ms-unit-2');
      expect(screen.getByTestId('primary-lesson').textContent).toBe('en-ms-u2-l7');
    });

    const stored = await loadGuestState();
    const prog = computeCourseProgression('en-to-ms', stored.progress);

    // Unit 2 Lesson 2 unlocked; Unit 2 Lesson 3 still locked; Unit 1 Lesson 2 STILL locked (independent!)
    expect(prog.lessonsById['en-ms-u2-l6'].isCompleted).toBe(true);
    expect(prog.lessonsById['en-ms-u2-l7'].isUnlocked).toBe(true);
    expect(prog.lessonsById['en-ms-u2-l8'].isUnlocked).toBe(false);
    expect(prog.lessonsById['en-ms-u1-l1'].isUnlocked).toBe(true);
    expect(prog.lessonsById['en-ms-u1-l1b'].isUnlocked).toBe(false);
    expect(prog.lessonsById['en-ms-u3-l11'].isUnlocked).toBe(true);
    expect(prog.lessonsById['en-ms-u3-l12'].isUnlocked).toBe(false);
  });

  it('keeps English-to-Malay and Malay-to-English progression strictly independent', () => {
    const state = createDefaultGuestState();
    const enU2 = getCourse('en-to-ms').units[1].lessons;
    for (const lesson of enU2) {
      state.progress.lessons[lesson.id] = {
        lessonId: lesson.id,
        courseId: 'en-to-ms',
        status: 'mastered',
        bestScore: 95,
        lastScore: 95,
        attempts: 1,
        completedAt: Date.now(),
        masteredAt: Date.now(),
      };
    }

    const enProg = computeCourseProgression('en-to-ms', state.progress);
    const msProg = computeCourseProgression('ms-to-en', state.progress);

    expect(enProg.units[1].isCompleted).toBe(true);
    expect(msProg.completedLessonsCount).toBe(0);
    expect(msProg.lessonsById['ms-en-u2-l6'].isUnlocked).toBe(true);
    expect(msProg.lessonsById['ms-en-u2-l7'].isUnlocked).toBe(false);
  });

  it('awards first-time unit passport stamp & +50 XP once per completed unit and prevents duplicate rewards on replay', async () => {
    const user = userEvent.setup();
    render(
      <AppStateProvider>
        <ProgressionHarness />
      </AppStateProvider>,
    );

    // Complete all 7 lessons of Unit 2 directly (without touching Unit 1!)
    await user.click(screen.getByRole('button', { name: 'Complete All Unit 2' }));

    await waitFor(() => {
      // 8 * 40 XP + 50 XP first-time Unit 2 bonus = 370 XP
      expect(screen.getByTestId('xp').textContent).toBe(String(8 * 40 + UNIT_COMPLETION_BONUS_XP));
      expect(screen.getByTestId('completed-units').textContent).toBe('en-ms-unit-2');
      expect(screen.getByTestId('stamps').textContent).toBe('en-ms-unit-2');
    });

    // Replay Unit 2 Lesson 10 -> awards lesson XP (60) ONLY, never another +50 unit bonus
    await user.click(screen.getByRole('button', { name: 'Replay Unit 2 Last Lesson' }));

    await waitFor(() => {
      expect(screen.getByTestId('xp').textContent).toBe(
        String(8 * 40 + UNIT_COMPLETION_BONUS_XP + 60),
      );
      expect(screen.getByTestId('completed-units').textContent).toBe('en-ms-unit-2');
    });
  });

  it('non-destructively migrates v1 saved progress and preserves access to split & newly inserted grammar lessons without retroactively completing them', async () => {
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
    expect(migrated!.schemaVersion).toBe(3);
    expect(migrated!.progress.xp).toBe(320);
    expect(migrated!.progress.completedUnits).toContain('en-ms-unit-1');
    expect(migrated!.progress.passportStamps['en-ms-unit-1']?.stampId).toBe(
      'stamp-u1-selamat-datang',
    );

    await saveGuestState(migrated!);
    const reloaded = await loadGuestState();
    expect(reloaded.progress.xp).toBe(320);
    expect(getLessonAccessStatus('en-to-ms', 'en-ms-u1-l1', reloaded.progress).allowed).toBe(true);
    expect(getLessonAccessStatus('en-to-ms', 'en-ms-u2-l6', reloaded.progress).allowed).toBe(true);
    expect(getLessonAccessStatus('en-to-ms', 'en-ms-u2-l7', reloaded.progress).allowed).toBe(false);

    // Partial legacy user who finished old Lessons 1..4 before micro-split & grammar insertion
    const partialLegacy = createDefaultGuestState();
    for (const id of ['en-ms-u1-l1', 'en-ms-u1-l2', 'en-ms-u1-l3', 'en-ms-u1-l4']) {
      partialLegacy.progress.lessons[id] = {
        lessonId: id,
        courseId: 'en-to-ms',
        status: 'mastered',
        bestScore: 92,
        lastScore: 92,
        attempts: 1,
        completedAt: 1700000000000,
        masteredAt: 1700000000000,
      };
    }
    const partialProg = computeCourseProgression('en-to-ms', partialLegacy.progress);
    // Split lessons & inserted grammar lessons before l4 are unlocked so user is never trapped,
    // yet NOT retroactively marked completed!
    expect(partialProg.lessonsById['en-ms-u1-l1b'].isUnlocked).toBe(true);
    expect(partialProg.lessonsById['en-ms-u1-l1b'].isCompleted).toBe(false);
    expect(partialProg.lessonsById['en-ms-u1-g1'].isUnlocked).toBe(true);
    expect(partialProg.lessonsById['en-ms-u1-g1'].isCompleted).toBe(false);
    expect(partialProg.lessonsById['en-ms-u1-g2'].isUnlocked).toBe(true);
    expect(partialProg.lessonsById['en-ms-u1-g2'].isCompleted).toBe(false);
    expect(partialProg.lessonsById['en-ms-u1-g3'].isUnlocked).toBe(true);
    expect(partialProg.lessonsById['en-ms-u1-g3'].isCompleted).toBe(false);
    // Next lesson after l4 (en-ms-u1-l5) is unlocked too
    expect(partialProg.lessonsById['en-ms-u1-l5'].isUnlocked).toBe(true);
  });

  it('keeps guest gates and trail connections when units expand and collapse', async () => {
    const user = userEvent.setup();

    // Direct navigation to Unit 2 Lesson 2 (en-ms-u2-l7) as a guest -> blocked with Free Account Required!
    const { unmount: unmountGuest } = render(
      <AppStateProvider>
        <MemoryRouter initialEntries={['/lesson/en-to-ms/en-ms-u2-l7']}>
          <Routes>
            <Route path="/lesson/:courseId/:lessonId" element={<LessonPage />} />
            <Route path="/learn" element={<DashboardPage />} />
          </Routes>
        </MemoryRouter>
      </AppStateProvider>,
    );

    expect(await screen.findByText(/Free Account Required/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Create free account/i })).toBeInTheDocument();
    unmountGuest();

    // Direct navigation to Unit 1 Lesson 2 (en-ms-u1-l1b) before completing Lesson 1 -> Stop Locked!
    const { unmount } = render(
      <AppStateProvider>
        <MemoryRouter initialEntries={['/lesson/en-to-ms/en-ms-u1-l1b']}>
          <Routes>
            <Route path="/lesson/:courseId/:lessonId" element={<LessonPage />} />
            <Route path="/learn" element={<DashboardPage />} />
          </Routes>
        </MemoryRouter>
      </AppStateProvider>,
    );

    expect(await screen.findByText(/Stop Locked/i)).toBeInTheDocument();
    // CTA redirects straight to Unit 1 Lesson 1, which IS unlocked!
    await user.click(screen.getByRole('link', { name: /Go to Lesson 1/i }));
    await user.click(await screen.findByRole('button', { name: /Begin Lesson/i }));
    // Abandoning Lesson 1 does NOT unlock Lesson 2!
    await user.click(screen.getByRole('link', { name: /Exit lesson/i }));

    await waitFor(() => expect(document.getElementById('unit-toggle-1')).toBeInTheDocument());
    const first = document.getElementById('unit-toggle-1')!;
    const second = document.getElementById('unit-toggle-2')!;
    expect(first).toHaveAttribute('aria-expanded', 'true');
    expect(second).toHaveAttribute('aria-expanded', 'false');
    expect(document.querySelectorAll('[data-unit-trail]')).toHaveLength(10);
    expect(document.querySelectorAll('details[open]')).toHaveLength(0);
    expect(document.querySelectorAll('[data-unit-bridge]')).toHaveLength(0);
    await user.click(second);
    expect(second).toHaveAttribute('aria-expanded', 'true');
    expect(document.querySelectorAll('[data-unit-bridge]')).toHaveLength(1);
    expect(document.querySelectorAll('[data-stamp-id]').length).toBeGreaterThanOrEqual(10);
    expect(screen.getByText(/Unlock Unit 2 & beyond with a free account!/i)).toBeInTheDocument();
    await user.selectOptions(screen.getByRole('combobox', { name: /Choose chapter/i }), '2');
    expect(screen.queryByRole('button', { name: /skip ahead/i })).toBeNull();
    expect(document.querySelector('[data-unit-trail]')).toBeNull();

    const stored = await loadGuestState();
    expect(stored.progress.xp).toBe(0);
    expect(
      getLessonAccessStatus('en-to-ms', 'en-ms-u2-l7', stored.progress, { isAuthenticated: false })
        .allowed,
    ).toBe(false);
    unmount();
  });

  it('keeps confirmed access separate from completion, guest access and the other course', () => {
    const fresh = createDefaultGuestState();
    const course = 'en-to-ms';
    const before = structuredClone(fresh.progress);
    expect(startChapterTwo(course, fresh.progress, false)).toBe(fresh.progress);
    const changed = startChapterTwo(course, fresh.progress, true);
    expect(fresh.progress).toEqual(before);
    expect(changed).toEqual({
      ...before,
      unlockedOverrides: changed.unlockedOverrides,
      lastStudiedUnitByCourse: changed.lastStudiedUnitByCourse,
    });
    expect(startChapterTwo(course, changed, true)).toBe(changed);
    const saved = validateGuestState({ ...fresh, progress: changed })!;
    const restored = mergeGuestStates(createDefaultGuestState(), saved);
    const roadmap = computeCourseProgression(course, restored.progress, { isAuthenticated: true });
    expect(roadmap.chapters[0].isCompleted).toBe(false);
    expect(roadmap.chapters[1].isUnlocked).toBe(true);
    expect(roadmap.chapters[1].completedLessonsCount).toBe(0);
    expect(roadmap.activeChapterOrder).toBe(2);
    expect(roadmap.chapters[0].completedLessonsCount).toBe(0);
    expect(roadmap.currentLesson?.id).toBe(roadmap.chapters[1].units[0].lessons[0].lesson.id);
    for (const unit of roadmap.chapters[1].units) {
      expect(unit.lessons[0].isUnlocked).toBe(true);
      expect(unit.lessons[1].isUnlocked).toBe(false);
    }
    expect(roadmap.chapters.slice(2).every((c) => !c.isUnlocked)).toBe(true);
    expect(computeCourseProgression('ms-to-en', restored.progress).chapters[1].isUnlocked).toBe(false);
    expect(computeCourseProgression(course, restored.progress, { isAuthenticated: false }).chapters[1].isUnlocked).toBe(false);
  });

  it('preserves placement-test unlockedOverrides extensibility cleanly', () => {
    const state = createDefaultGuestState();
    const playable = getPlayableLessons('en-to-ms');
    const targetLesson = playable.find((l) => l.id === 'en-ms-u1-l3')!;
    state.progress.unlockedOverrides = { 'en-to-ms': [targetLesson.id] };

    const prog = computeCourseProgression('en-to-ms', state.progress);
    expect(prog.lessonsById['en-ms-u1-l3'].isUnlocked).toBe(true);
    expect(prog.lessonsById['en-ms-u1-l1b'].isUnlocked).toBe(false);
    expect(prog.lessonsById['en-ms-u1-l4'].isUnlocked).toBe(false);
  });
});
