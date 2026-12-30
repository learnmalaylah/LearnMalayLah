import { AuthProvider } from './context/AuthContext';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppRoutes } from './App';
import { AppStateProvider } from './context/AppStateContext';

function renderAt(initialPath: string) {
  return render(
    <AppStateProvider>
      <AuthProvider>
        <MemoryRouter initialEntries={[initialPath]}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>
    </AppStateProvider>,
  );
}

describe('LearnMalayLah user flows', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('starts onboarding from the redesigned landing page and lets visitors compare both registers', async () => {
    const user = userEvent.setup();
    renderAt('/');
    expect(
      await screen.findByRole('heading', { name: /Your next adventure starts with a word\./i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Start learning for free/i })).toHaveAttribute(
      'href',
      '/onboarding',
    );
    expect(screen.getAllByRole('link', { name: /^Sign in$/i })[0]).toHaveAttribute(
      'href',
      '/auth?mode=signin',
    );
    expect(screen.getByText('Saya nak makan.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Standard \/ Formal/i }));
    expect(screen.getByText('Saya mahu makan.')).toBeInTheDocument();
  });

  it('switches courses exclusively through Settings while keeping the dashboard switcher-free', async () => {
    const user = userEvent.setup();
    renderAt('/learn');

    expect(
      await screen.findByRole('heading', { name: /^First Week in Malaysia$/i }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: /Course direction/i })).not.toBeInTheDocument();

    const menus = screen.getAllByRole('navigation');
    expect(menus).toHaveLength(2);
    for (const menu of menus) {
      expect(within(menu).getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
        '/learn', '/review', '/vocabulary', '/leaderboard', '/profile',
      ]);
    }
    const nav = menus[0];
    const profile = within(nav).getByRole('link', { name: /^Profile$/i });
    await user.click(profile);
    await user.click(await screen.findByRole('link', { name: /Settings/i }, { timeout: 10_000 }));
    await user.click(await screen.findByRole('button', { name: /English \(BM\)/i }, { timeout: 10_000 }));
    await user.click(screen.getAllByRole('link', { name: /Belajar/i })[0]);

    expect(
      await screen.findByRole('heading', { name: /^Asas Bahasa Inggeris Harian$/i }, { timeout: 10_000 }),
    ).toBeInTheDocument();
  }, 20_000);

  it('starts a playable EN->MS lesson and evaluates the first exercise', async () => {
    const user = userEvent.setup();
    renderAt('/lesson/en-to-ms/en-ms-u1-l1');

    await user.click(await screen.findByRole('button', { name: /Begin Lesson/i }, { timeout: 4000 }));
    await user.click(screen.getByRole('radio', { name: /Selamat pagi/i }));
    await user.click(screen.getByRole('button', { name: /Check Answer/i }));

    const feedback = screen.getByRole('status');
    expect(within(feedback).getByText(/Correct!/i)).toBeInTheDocument();
    expect(within(feedback).getByText(/Good morning/i)).toBeInTheDocument();
  });

  it('starts a playable MS->EN lesson and evaluates the first exercise', async () => {
    const user = userEvent.setup();
    renderAt('/lesson/ms-to-en/ms-en-u1-l1');

    await user.click(await screen.findByRole('button', { name: /Mula Pelajaran/i }));
    await user.click(screen.getByRole('radio', { name: /Good morning/i }));
    await user.click(screen.getByRole('button', { name: /Check Answer/i }));

    const feedback = screen.getByRole('status');
    expect(within(feedback).getByText(/Correct!/i)).toBeInTheDocument();
    expect(within(feedback).getByText(/Selamat pagi/i)).toBeInTheDocument();
  });
});
