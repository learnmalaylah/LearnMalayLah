import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppStateProvider } from '../../context/AppStateContext';
import { AuthProvider } from '../../context/AuthContext';
import { AuthPage } from '../../pages/AuthPage';
import { OnboardingPage } from '../../pages/OnboardingPage';
import { createDefaultGuestState } from '../../storage/db';
import { ensurePlaybackAudioSession } from '../audioSession';
import { computeCourseProgression, getLessonAccessStatus } from '../progression';

describe('Pre-beta UX, guest gating, theme default & audioSession', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('defaults new visitors to light mode regardless of OS preference', () => {
    const fresh = createDefaultGuestState();
    expect(fresh.profile.theme).toBe('light');
  });

  it('restricts guest users to Unit 1 while preserving previously completed later-unit progress', () => {
    const state = createDefaultGuestState();
    // Simulate a learner who previously completed a Unit 2 lesson before guest gating
    state.progress.lessons['en-ms-u2-l6'] = {
      lessonId: 'en-ms-u2-l6',
      courseId: 'en-to-ms',
      status: 'mastered',
      bestScore: 100,
      lastScore: 100,
      attempts: 1,
      completedAt: Date.now(),
      masteredAt: Date.now(),
    };

    const guestProg = computeCourseProgression('en-to-ms', state.progress, {
      isAuthenticated: false,
    });
    expect(guestProg.units[0].isUnlocked).toBe(true);
    expect(guestProg.units[1].isUnlocked).toBe(false);
    expect(guestProg.units[1].requiresAccount).toBe(true);
    // Stored progress is NEVER deleted
    expect(guestProg.units[1].completedCount).toBe(1);
    expect(guestProg.lessonsById['en-ms-u2-l6'].isMastered).toBe(true);

    const guestUnit2Access = getLessonAccessStatus('en-to-ms', 'en-ms-u2-l6', state.progress, {
      isAuthenticated: false,
    });
    expect(guestUnit2Access.allowed).toBe(false);
    expect(guestUnit2Access.requiresAccount).toBe(true);

    // Signing into a free account immediately unlocks Units 2+ with all prior progress intact
    const signedInAccess = getLessonAccessStatus('en-to-ms', 'en-ms-u2-l6', state.progress, {
      isAuthenticated: true,
    });
    expect(signedInAccess.allowed).toBe(true);
    expect(signedInAccess.requiresAccount).toBe(false);
  });

  it('guides new visitors through Welcome -> Language -> Choose how to continue without silently forcing guest mode', async () => {
    const user = userEvent.setup();
    render(
      <AppStateProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={['/onboarding']}>
            <Routes>
              <Route path="/onboarding" element={<OnboardingPage />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/learn" element={<div>Dashboard Mock</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </AppStateProvider>,
    );

    // Step 1: Welcome
    expect(await screen.findByRole('heading', { name: /Welcome to LearnMalayLah/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Continue/i }));

    // Step 2: Language selection (Malay, not Malaysian Malay)
    expect(screen.getByRole('heading', { name: /Which language do you want to learn/i })).toBeInTheDocument();
    expect(screen.getByText('Malay')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Continue/i }));

    // Step 3: Auth & guest choices
    expect(screen.getByRole('heading', { name: /Choose how to continue/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Continue with Google/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Create an account with email/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sign in to an existing account/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Continue as guest/i })).toBeInTheDocument();

    // Choosing "Create an account with email" navigates to /auth (NOT silently to /learn!)
    await user.click(screen.getByRole('button', { name: /Create an account with email/i }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Create your free account/i })).toBeInTheDocument();
    });
  });

  it('supports inline Forgot password and password visibility toggle on AuthPage', async () => {
    const user = userEvent.setup();
    render(
      <AppStateProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={['/auth?mode=signin']}>
            <Routes>
              <Route path="/auth" element={<AuthPage />} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </AppStateProvider>,
    );

    const pwInput = await screen.findByLabelText(/^Password$/i);
    expect(pwInput).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: /Show password/i }));
    expect(pwInput).toHaveAttribute('type', 'text');

    // Discreet inline Forgot password (no separate full-page screen)
    await user.click(screen.getByRole('button', { name: /Forgot password\?/i }));
    expect(screen.getByText(/Reset your password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Send reset link/i })).toBeInTheDocument();
  });

  it('sets navigator.audioSession.type to playback when supported', () => {
    const fakeSession = { type: 'ambient' as string };
    vi.stubGlobal('navigator', { ...window.navigator, audioSession: fakeSession });
    expect(ensurePlaybackAudioSession()).toBe(true);
    expect(fakeSession.type).toBe('playback');
    vi.unstubAllGlobals();
  });
});
