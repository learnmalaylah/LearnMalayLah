import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppRoutes } from './App';
import { AppStateProvider } from './context/AppStateContext';

function renderAt(initialPath: string) {
  return render(
    <AppStateProvider>
      <MemoryRouter initialEntries={[initialPath]}>
        <AppRoutes />
      </MemoryRouter>
    </AppStateProvider>,
  );
}

describe('LearnMalayLah user flows', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders the simplified landing page with one primary CTA and expandable register preview', async () => {
    const user = userEvent.setup();
    renderAt('/');

    expect(
      await screen.findByRole('heading', {
        name: /Learn real Malay, one friendly step at a time\./i,
      }),
    ).toBeInTheDocument();

    expect(screen.getByRole('link', { name: /Get Started/i })).toHaveAttribute('href', '/onboarding');

    // Expand secondary marketing & register preview
    await user.click(screen.getByText(/About LearnMalayLah & sample phrases/i));
    expect(screen.getByText('Saya nak makan.')).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: /Standard \/ Formal/i }));
    expect(screen.getByText('Saya mahu makan.')).toBeInTheDocument();
  });

  it('switches courses exclusively through Settings while keeping the dashboard switcher-free', async () => {
    const user = userEvent.setup();
    renderAt('/learn');

    expect(
      await screen.findByRole('heading', { name: /^First Week in Malaysia$/i }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: /Course direction/i })).not.toBeInTheDocument();

    await user.click(screen.getAllByRole('link', { name: /Settings/i })[0]);
    await user.click(await screen.findByRole('button', { name: /English \(BM\)/i }, { timeout: 4000 }));
    await user.click(screen.getAllByRole('link', { name: /Belajar/i })[0]);

    expect(
      await screen.findByRole('heading', { name: /^Asas Bahasa Inggeris Harian$/i }, { timeout: 4000 }),
    ).toBeInTheDocument();
  });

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
