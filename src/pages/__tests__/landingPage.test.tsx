import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppStateProvider } from '../../context/AppStateContext';
import * as AuthContextModule from '../../context/AuthContext';
import { createDefaultGuestState, saveGuestState } from '../../storage/db';
import { LandingPage } from '../LandingPage';

function renderLanding() {
  return render(
    <AppStateProvider>
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/onboarding" element={<div>Onboarding Route</div>} />
          <Route path="/learn" element={<div>Learn Dashboard Route</div>} />
          <Route path="/auth" element={<div>Auth Route</div>} />
          <Route path="/privacy" element={<div>Privacy Route</div>} />
          <Route path="/terms" element={<div>Terms Route</div>} />
        </Routes>
      </MemoryRouter>
    </AppStateProvider>,
  );
}

describe('LandingPage — Redesigned Public Landing Experience', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('renders all 6 sections, clean navigation, footer links, and routes new visitors to onboarding or sign in', async () => {
    const user = userEvent.setup();
    renderLanding();

    // Section 1: Navigation
    const startLinks = await screen.findAllByRole('link', { name: /^Start learning$/i });
    expect(startLinks.length).toBeGreaterThanOrEqual(2);
    expect(startLinks[0]).toHaveAttribute('href', '/onboarding');
    expect(screen.getAllByRole('link', { name: /^Sign in$/i })[0]).toHaveAttribute(
      'href',
      '/auth?mode=signin',
    );
    expect(screen.getByRole('button', { name: /Switch to dark mode/i })).toBeInTheDocument();

    // Section 2: Hero
    expect(
      screen.getByRole('heading', { name: /Your next adventure starts with a word\./i }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Learn Malay through fun, bite-sized lessons inspired by everyday life in Malaysia\./i),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Start learning for free/i })).toHaveAttribute(
      'href',
      '/onboarding',
    );
    expect(screen.getByText(/Already have an account\?/i)).toBeInTheDocument();

    // Section 3: What you can learn
    expect(screen.getByRole('heading', { name: /What you can learn/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Everyday conversations/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Listening and pronunciation/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Reading and grammar/i })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Malaysian culture and practical vocabulary/i }),
    ).toBeInTheDocument();

    // Section 4: How it works
    expect(screen.getByRole('heading', { name: /How it works/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Choose your language/i })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Complete short interactive lessons/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Build confidence through daily practice/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/English → Malaysian Malay/i)).toBeInTheDocument();
    expect(screen.getByText(/Bahasa Melayu → English/i)).toBeInTheDocument();

    // Section 5: About LearnMalayLah
    expect(screen.getByRole('heading', { name: /About LearnMalayLah/i })).toBeInTheDocument();

    // Section 6: Final invitation
    expect(startLinks[startLinks.length - 1]).toHaveAttribute('href', '/onboarding');

    // Footer links & Feedback modal
    expect(screen.getByRole('link', { name: /^Privacy \(Draft\)$/i })).toHaveAttribute(
      'href',
      '/privacy',
    );
    expect(screen.getByRole('link', { name: /^Terms \(Draft\)$/i })).toHaveAttribute(
      'href',
      '/terms',
    );
    await user.click(screen.getByRole('button', { name: /^Feedback$/i }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
  });

  it('shows a prominent Continue Learning button to /learn for returning local learners without forcing onboarding', async () => {
    const returning = createDefaultGuestState();
    returning.profile.onboardingCompleted = true;
    await saveGuestState(returning);

    renderLanding();

    expect(await screen.findByRole('heading', { name: /Welcome back!/i })).toBeInTheDocument();
    const heroCta = screen.getAllByRole('link', { name: /Continue Learning/i })[0];
    expect(heroCta).toHaveAttribute('href', '/learn');
  });

  it('shows Continue Learning to /learn and hides top-nav Sign in for signed-in learners', async () => {
    vi.spyOn(AuthContextModule, 'useOptionalAuth').mockReturnValue({
      user: {
        uid: 'signed-in-learner-1',
        email: 'learner@example.com',
        displayName: 'Aina',
        emailVerified: true,
        providerId: 'google.com',
      },
      loading: false,
      authConfigured: true,
      syncStatus: 'synced',
      lastSyncedAt: Date.now(),
      syncError: null,
      signInWithGoogle: vi.fn(),
      signInWithEmail: vi.fn(),
      registerWithEmail: vi.fn(),
      sendVerificationEmail: vi.fn(),
      requestPasswordReset: vi.fn(),
      signOutUser: vi.fn(),
      syncNow: vi.fn(),
      deleteAccount: vi.fn(),
    } as unknown as ReturnType<typeof AuthContextModule.useOptionalAuth>);

    renderLanding();

    expect(await screen.findByRole('heading', { name: /Welcome back!/i })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Continue Learning/i })[0]).toHaveAttribute(
      'href',
      '/learn',
    );
    expect(screen.queryByRole('link', { name: /^Sign in$/i })).not.toBeInTheDocument();
  });
});
