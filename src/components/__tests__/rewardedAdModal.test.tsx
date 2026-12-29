import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RewardedAdModal } from '../RewardedAdModal';
import { HOUSE_TEST_ADS, type HouseTestAdId } from '../houseTestAds';
import type { RewardedAdSession } from '../../engine/rewardedAds';

function makeSession(overrides: Partial<RewardedAdSession> = {}): RewardedAdSession {
  return {
    transactionId: `tx-test-${Math.random().toString(36).slice(2, 8)}`,
    mode: 'simulated',
    durationSeconds: 5,
    rewardHearts: 3,
    nonPersonalizedOnly: true,
    underAgeRestricted: true,
    ...overrides,
  };
}

describe('RewardedAdModal — Full-Screen Animated House Test Advertisements', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => 'visible',
    });
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      get: () => true,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.style.overflow = '';
  });

  it.each<[HouseTestAdId, string]>([
    ['heart-rescue', 'More hearts. More learning!'],
    ['discover-malaysia', 'Explore Malaysia through language.'],
    ['speak-with-confidence', 'Find your voice in Malay.'],
    ['streak-celebration', 'A little progress every day.'],
  ])(
    'plays %s full-screen, transitions cleanly to completion without ever showing 0s + Skip, and awards hearts exactly once',
    async (adId, expectedFinalMessage) => {
      const onComplete = vi.fn();
      const onCancel = vi.fn();
      const onPlaySfx = vi.fn();
      const session = makeSession({ transactionId: `tx-${adId}` });

      render(
        <RewardedAdModal
          session={session}
          forcedAdId={adId}
          onComplete={onComplete}
          onCancel={onCancel}
          onPlaySfx={onPlaySfx}
        />,
      );

      // Advance past initial load delay (220ms) into playing stage
      act(() => {
        vi.advanceTimersByTime(300);
      });

      const dialog = screen.getByRole('dialog');
      expect(dialog.getAttribute('data-ad-stage')).toBe('playing');
      expect(screen.getByText(/TEST AD · LearnMalayLah/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Skip \(0 Hearts\)/i })).toBeInTheDocument();

      // Advance through 4.9s — should still be playing with countdown >= 1 (never 0)
      act(() => {
        vi.advanceTimersByTime(4900);
      });
      expect(dialog.getAttribute('data-ad-stage')).toBe('playing');
      expect(screen.getByText('1')).toBeInTheDocument();

      // Advance final 200ms -> must immediately enter 'completed' stage and remove Skip button
      act(() => {
        vi.advanceTimersByTime(200);
      });
      expect(dialog.getAttribute('data-ad-stage')).toBe('completed');
      expect(screen.queryByRole('button', { name: /Skip \(0 Hearts\)/i })).not.toBeInTheDocument();
      expect(screen.getByText(expectedFinalMessage)).toBeInTheDocument();
      expect(onPlaySfx).toHaveBeenCalledTimes(1);

      // Rapid double-tap on Claim button must invoke onComplete strictly ONCE
      const claimBtn = screen.getByRole('button', { name: /Claim \+3 Hearts/i });
      await act(async () => {
        fireEvent.click(claimBtn);
        fireEvent.click(claimBtn);
        fireEvent.click(claimBtn);
      });
      expect(onComplete).toHaveBeenCalledTimes(1);
      expect(onComplete).toHaveBeenCalledWith(`tx-${adId}`);
      expect(onCancel).not.toHaveBeenCalled();
    },
  );

  it('cancelling or skipping early grants 0 hearts and never invokes onComplete', () => {
    const onComplete = vi.fn();
    const onCancel = vi.fn();

    render(
      <RewardedAdModal
        session={makeSession()}
        forcedAdId="heart-rescue"
        onComplete={onComplete}
        onCancel={onCancel}
      />,
    );

    act(() => {
      vi.advanceTimersByTime(1500);
    });

    fireEvent.click(screen.getByRole('button', { name: /Skip \(0 Hearts\)/i }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('pauses the countdown when app enters background and resumes cleanly upon returning', () => {
    const onComplete = vi.fn();
    let hidden = false;
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => (hidden ? 'hidden' : 'visible'),
    });

    render(
      <RewardedAdModal
        session={makeSession()}
        forcedAdId="discover-malaysia"
        onComplete={onComplete}
        onCancel={vi.fn()}
      />,
    );

    // Enter playing stage, then advance 2 seconds of active playback
    act(() => {
      vi.advanceTimersByTime(300);
    });
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('data-ad-stage')).toBe('playing');

    // Background the app for 10 seconds -> timer MUST stay paused and NOT complete
    hidden = true;
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
      vi.advanceTimersByTime(10_000);
    });
    expect(dialog.getAttribute('data-ad-paused')).toBe('true');
    expect(dialog.getAttribute('data-ad-stage')).toBe('playing');
    expect(screen.getByText(/Paused while app is in background/i)).toBeInTheDocument();

    // Foreground the app -> flush React effect, then advance remaining ~3s
    hidden = false;
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    act(() => {
      vi.advanceTimersByTime(3200);
    });
    expect(dialog.getAttribute('data-ad-paused')).toBe('false');
    expect(dialog.getAttribute('data-ad-stage')).toBe('completed');
  });

  it('handles offline state gracefully and respects reducedMotion preference', () => {
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      get: () => false,
    });
    const onCancel = vi.fn();

    const { unmount } = render(
      <RewardedAdModal
        session={makeSession()}
        forcedAdId="streak-celebration"
        onComplete={vi.fn()}
        onCancel={onCancel}
      />,
    );

    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(screen.getByRole('dialog').getAttribute('data-ad-stage')).toBe('failed');
    expect(screen.getByText(/Free Practice restores \+2 hearts offline/i)).toBeInTheDocument();
    unmount();

    // Online + reduced motion check
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      get: () => true,
    });
    render(
      <RewardedAdModal
        session={makeSession()}
        forcedAdId="speak-with-confidence"
        reducedMotion
        onComplete={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    act(() => {
      vi.advanceTimersByTime(300);
    });
    const stageEl = document.querySelector('[data-house-ad-id="speak-with-confidence"]');
    expect(stageEl?.getAttribute('data-reduced-motion')).toBe('true');
    expect(HOUSE_TEST_ADS).toHaveLength(4);
  });
});
