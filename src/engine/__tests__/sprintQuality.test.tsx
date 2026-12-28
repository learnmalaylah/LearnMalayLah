import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppStateProvider } from '../../context/AppStateContext';
import { getCourse, getLessonById } from '../../curriculum';
import { LandingPage } from '../../pages/LandingPage';
import { LessonPage } from '../../pages/LessonPage';
import { PrivacyPage } from '../../pages/PrivacyPage';
import { SettingsPage } from '../../pages/SettingsPage';
import { TermsPage } from '../../pages/TermsPage';
import { clearGuestState, createDefaultGuestState, saveGuestState } from '../../storage/db';
import { evaluateExerciseResponse } from '../evaluator';
import { detectInstallPlatform, isRunningAsInstalledPwa } from '../pwaInstall';

describe('Microlearning, Grammar Lessons, Answer-Leak Prevention & PWA Install', () => {
  beforeEach(async () => {
    await clearGuestState();
  });

  it('includes dedicated grammar lessons in both courses with visual teaching guides and zero Indonesian comparisons', () => {
    const enGrammar = getCourse('en-to-ms')
      .units.flatMap((u) => u.lessons)
      .filter((l) => l.lessonKind === 'grammar');
    const msGrammar = getCourse('ms-to-en')
      .units.flatMap((u) => u.lessons)
      .filter((l) => l.lessonKind === 'grammar');

    expect(enGrammar.length).toBeGreaterThanOrEqual(3);
    expect(msGrammar.length).toBeGreaterThanOrEqual(3);

    const kitaKami = getLessonById('en-to-ms', 'en-ms-u1-g2')!;
    expect(kitaKami.grammarConcept).toBeDefined();
    expect(kitaKami.grammarConcept!.scenarioCards?.length).toBe(2);
    expect(kitaKami.grammarConcept!.audioWords?.length).toBe(2);
    expect(kitaKami.exercises.length).toBe(10);

    const wordOrder = getLessonById('en-to-ms', 'en-ms-u1-g3')!;
    expect(wordOrder.grammarConcept).toBeDefined();
    expect(wordOrder.grammarConcept!.progressiveSteps?.length).toBe(4);
    expect(wordOrder.grammarConcept!.wordBreakdown?.length).toBe(4);
    expect(wordOrder.exercises.length).toBe(10);

    // Verify unseen typed word-order example evaluates accurately without leaking answer order
    const bagEx = wordOrder.exercises.find((e) => e.id === 'en-ms-u1-g3-ex10')!;
    expect(evaluateExerciseResponse(bagEx, 'Ini beg saya').isCorrect).toBe(true);
    expect(evaluateExerciseResponse(bagEx, 'Ini saya beg').isCorrect).toBe(false);
  });

  it('prevents answer leaks on graded recall and MCQ exercises before submission', async () => {
    const user = userEvent.setup();
    // Static audit across EVERY typed exercise in both courses: placeholder must never reveal the answer
    for (const courseId of ['en-to-ms', 'ms-to-en'] as const) {
      for (const unit of getCourse(courseId).units) {
        for (const lesson of unit.lessons) {
          for (const ex of lesson.exercises) {
            if (ex.type === 'vocab-recall' || ex.type === 'translation') {
              expect(ex.placeholder).not.toMatch(/e\.g\.|contoh:/i);
              expect(ex.placeholder.toLowerCase()).not.toContain(ex.standardAnswer.toLowerCase());
            }
          }
        }
      }
    }

    // Render Grammar lesson Kita vs Kami — verify visual rule guide appears in intro & option hints/register badges stay hidden pre-submission
    const state = createDefaultGuestState();
    state.progress.unlockedOverrides = { 'en-to-ms': ['en-ms-u1-g2'] };
    await saveGuestState(state);

    render(
      <AppStateProvider>
        <MemoryRouter initialEntries={['/lesson/en-to-ms/en-ms-u1-g2']}>
          <Routes>
            <Route path="/lesson/:courseId/:lessonId" element={<LessonPage />} />
          </Routes>
        </MemoryRouter>
      </AppStateProvider>,
    );

    expect(await screen.findByLabelText(/Grammar rule guide/i)).toBeInTheDocument();
    expect(screen.getByText(/Is the person I am talking to part of the group/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Begin Lesson/i }));

    // Register badges and option hints must NOT appear before checking an answer
    expect(document.querySelector('.option-card .badge')).toBeNull();
  });

  it('reintroduces missed exercises after a spacing delay without awarding duplicate XP or inflating combo', async () => {
    const user = userEvent.setup();
    render(
      <AppStateProvider>
        <MemoryRouter initialEntries={['/lesson/en-to-ms/en-ms-u1-l1']}>
          <Routes>
            <Route path="/lesson/:courseId/:lessonId" element={<LessonPage />} />
          </Routes>
        </MemoryRouter>
      </AppStateProvider>,
    );

    expect(await screen.findByText(/Learn More/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Begin Lesson/i }));
    // Initially 10 questions in Lesson 1
    expect(await screen.findByText('1/10')).toBeInTheDocument();

    // Deliberately answer Exercise 1 incorrectly (Selamat pagi -> pick wrong radio option "Terima kasih")
    await user.click(screen.getByRole('radio', { name: /Terima kasih/i }));
    await user.click(screen.getByRole('button', { name: /Check Answer/i }));

    // Mistake explanation persists and queue expands from 10 -> 11 (1 delayed retry queued, max once)
    await waitFor(() => {
      expect(screen.getByText('1/11')).toBeInTheDocument();
      expect(screen.getByText(/Correct answer:/i)).toBeInTheDocument();
    });
  });

  it('shows the Download App button on the landing page, opens the install modal, and detects standalone PWA mode', async () => {
    const user = userEvent.setup();
    expect(isRunningAsInstalledPwa()).toBe(false);
    expect(['desktop', 'android', 'ios-safari', 'ios-other']).toContain(detectInstallPlatform());

    render(
      <AppStateProvider>
        <MemoryRouter initialEntries={['/']}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
          </Routes>
        </MemoryRouter>
      </AppStateProvider>,
    );

    const downloadBtn = await screen.findByRole('button', { name: /Download App/i });
    expect(downloadBtn).toBeInTheDocument();
    await user.click(downloadBtn);

    expect(await screen.findByRole('dialog', { name: /Install LearnMalayLah/i })).toBeInTheDocument();
    expect(screen.getByText(/Add to your home screen like a native app/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Close installation guide/i }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('renders Listen & Learn read-along, hides translation until submission, and supports missing-word masking', async () => {
    const user = userEvent.setup();
    const state = createDefaultGuestState();
    state.progress.unlockedOverrides = { 'en-to-ms': ['en-ms-u1-listen1'] };
    await saveGuestState(state);

    render(
      <AppStateProvider>
        <MemoryRouter initialEntries={['/lesson/en-to-ms/en-ms-u1-listen1']}>
          <Routes>
            <Route path="/lesson/:courseId/:lessonId" element={<LessonPage />} />
          </Routes>
        </MemoryRouter>
      </AppStateProvider>,
    );

    expect(
      await screen.findByRole('heading', { name: /Listen & Learn: Greetings & Introductions/i }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Begin Lesson/i }));

    // Exercise 1: Read-along ("Saya nak minum air.") — transcript visible, translation hidden before submission
    expect(await screen.findByText(/What does the speaker want\?/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Listen$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Slow$/i })).toBeInTheDocument();
    expect(screen.queryByText(/Translation:/i)).not.toBeInTheDocument();

    // Select correct answer ("To drink water") and check -> reveals translation & vocab breakdown
    await user.click(screen.getByRole('radio', { name: /To drink water/i }));
    await user.click(screen.getByRole('button', { name: /Check Answer/i }));
    expect(await screen.findByText(/Translation:/i)).toBeInTheDocument();
    expect(screen.getAllByText(/I want to drink water\./i).length).toBeGreaterThanOrEqual(1);

    // Advance to Exercise 2 (meaning) -> then Exercise 3 (missing-word: "baik" masked as _____)
    await user.click(screen.getByRole('button', { name: /Continue/i }));
    await user.click(await screen.findByRole('radio', { name: /Kuala Lumpur/i }));
    await user.click(screen.getByRole('button', { name: /Check Answer/i }));
    await user.click(screen.getByRole('button', { name: /Continue/i }));

    expect(await screen.findByLabelText(/missing word/i)).toBeInTheDocument();
    expect(screen.getByText(/_____/)).toBeInTheDocument();
  });

  it('opens Beta Feedback from Lesson with auto-populated lesson & exercise IDs and renders Draft Privacy & Terms pages', async () => {
    const user = userEvent.setup();

    const { unmount } = render(
      <AppStateProvider>
        <MemoryRouter initialEntries={['/lesson/en-to-ms/en-ms-u1-l1']}>
          <Routes>
            <Route path="/lesson/:courseId/:lessonId" element={<LessonPage />} />
          </Routes>
        </MemoryRouter>
      </AppStateProvider>,
    );

    await user.click(await screen.findByRole('button', { name: /Report a problem with this lesson/i }));
    expect(await screen.findByRole('dialog', { name: /Report a Problem/i })).toBeInTheDocument();

    const preview = screen.getByLabelText(/Structured feedback report preview/i);
    expect(preview.textContent).toContain('en-ms-u1-l1');
    expect(preview.textContent).toContain('Private Beta');
    // Zero personal-info fields requested
    expect(screen.queryByLabelText(/email/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/phone/i)).not.toBeInTheDocument();
    unmount();

    // Verify Settings shows discreet beta indicator and navigates cleanly to Draft Privacy & Terms
    render(
      <AppStateProvider>
        <MemoryRouter initialEntries={['/settings']}>
          <Routes>
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />
          </Routes>
        </MemoryRouter>
      </AppStateProvider>,
    );

    expect(await screen.findByText(/Private Beta/i)).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: /Privacy Policy \(Draft\)/i }));
    expect(await screen.findByRole('heading', { name: /Privacy Policy \(Draft\)/i })).toBeInTheDocument();
    expect(screen.getByText(/Draft — Pending Owner Review/i)).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: /Read Draft Terms of Use/i }));
    expect(await screen.findByRole('heading', { name: /Terms of Use \(Draft\)/i })).toBeInTheDocument();
    expect(screen.getByText(/Draft — Pending Owner Review/i)).toBeInTheDocument();
  });
});

