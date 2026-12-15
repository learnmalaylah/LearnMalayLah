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

  it('renders the landing page USP and switches registers interactively', async () => {
    const user = userEvent.setup();
    renderAt('/');

    expect(
      await screen.findByRole('heading', {
        name: /Formal Malay when you need it\. Natural Malaysian Malay when you live it\./i,
      }),
    ).toBeInTheDocument();

    expect(screen.getByText('Saya nak makan.')).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: /Standard \/ Formal/i }));
    expect(screen.getByText('Saya mahu makan.')).toBeInTheDocument();
  });

  it('switches courses cleanly on the dashboard between EN->MS and MS->EN', async () => {
    const user = userEvent.setup();
    renderAt('/learn');

    expect(
      await screen.findByRole('heading', { name: /^First Week in Malaysia$/i }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Malay → English/i }));
    expect(
      await screen.findByRole('heading', { name: /^Asas Bahasa Inggeris Harian$/i }),
    ).toBeInTheDocument();
  });

  it('starts a playable EN->MS lesson and evaluates the first exercise', async () => {
    const user = userEvent.setup();
    renderAt('/lesson/en-to-ms/en-ms-u1-l1');

    await user.click(await screen.findByRole('button', { name: /Begin Exercises/i }));
    await user.click(screen.getByRole('radio', { name: /Selamat pagi/i }));
    await user.click(screen.getByRole('button', { name: /Check Answer/i }));

    const feedback = screen.getByRole('status');
    expect(within(feedback).getByText(/Correct!/i)).toBeInTheDocument();
    expect(within(feedback).getByText(/Good morning/i)).toBeInTheDocument();
  });

  it('starts a playable MS->EN lesson and evaluates the first exercise', async () => {
    const user = userEvent.setup();
    renderAt('/lesson/ms-to-en/ms-en-u1-l1');

    await user.click(await screen.findByRole('button', { name: /Begin Exercises/i }));
    await user.click(screen.getByRole('radio', { name: /Good morning/i }));
    await user.click(screen.getByRole('button', { name: /Check Answer/i }));

    const feedback = screen.getByRole('status');
    expect(within(feedback).getByText(/Correct!/i)).toBeInTheDocument();
    expect(within(feedback).getByText(/Selamat pagi/i)).toBeInTheDocument();
  });
});
