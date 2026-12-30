import { act, fireEvent, render, screen } from '@testing-library/react';
import { useEffect, useState } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppStateProvider, useAppState } from '../../context/AppStateContext';
import { AuthProvider } from '../../context/AuthContext';
import { SimulatedRewardedAdProvider, type RewardedAdSession } from '../../engine/rewardedAds';
import { HeartsModal } from '../HeartsModal';
import { RewardedAdModal } from '../RewardedAdModal';
import { HOUSE_TEST_ADS, type HouseTestAdId } from '../houseTestAds';
import { createInitialAdMachineState, rewardedAdReducer } from '../rewardedAdStateMachine';

// Mock the HTMLAudio controller so jsdom tests can verify exact audio lifecycle calls cleanly
const audioSpies = {
  start: vi.fn().mockResolvedValue(true),
  pause: vi.fn(),
  resume: vi.fn().mockResolvedValue(undefined),
  setMuted: vi.fn(),
  stop: vi.fn(),
  isPlaying: vi.fn(() => false),
  preloadHouseAdAudio: vi.fn().mockResolvedValue(undefined),
  unlockHouseAdAudio: vi.fn(),
};

vi.mock('../../engine/houseAdAudio', () => ({
  createHouseAdAudioController: () => ({
    start: audioSpies.start,
    pause: audioSpies.pause,
    resume: audioSpies.resume,
    setMuted: audioSpies.setMuted,
    stop: audioSpies.stop,
    isPlaying: audioSpies.isPlaying,
  }),
  preloadHouseAdAudio: (...args: unknown[]) => audioSpies.preloadHouseAdAudio(...args),
  unlockHouseAdAudio: (...args: unknown[]) => audioSpies.unlockHouseAdAudio(...args),
}));

vi.mock('../../engine/platformApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../engine/platformApi')>();
  return {
    ...actual,
    fetchPublicRuntimeConfig: vi.fn().mockResolvedValue(null),
    claimServerRewardedAd: vi.fn().mockResolvedValue({ ok: true }),
  };
});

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

describe('rewardedAdReducer — One-Way 7-State Machine Invariants', () => {
  it('enforces one-way completion so a completed ad can never restart back into playing', () => {
    let state = createInitialAdMachineState('tx-1', 5, false);
    expect(state.state).toBe('ready');

    state = rewardedAdReducer(state, { type: 'START_PLAYING' });
    expect(state.state).toBe('playing');

    // Single tick clamps oversized deltas defensively (e.g. tab wake jump)
    state = rewardedAdReducer(state, { type: 'TICK', deltaMs: 2500 });
    expect(state.state).toBe('playing');
    expect(state.elapsedMs).toBeLessThanOrEqual(500);

    // Advance cleanly through full 5,000ms duration
    for (let i = 0; i < 25; i += 1) {
      state = rewardedAdReducer(state, { type: 'TICK', deltaMs: 250 });
    }
    expect(state.state).toBe('completed');
    expect(state.hasCompletedWatch).toBe(true);

    // Attempting to restart or tick after completion MUST be a no-op
    expect(rewardedAdReducer(state, { type: 'START_PLAYING' })).toBe(state);
    expect(rewardedAdReducer(state, { type: 'TICK', deltaMs: 500 })).toBe(state);

    // Failed claim moves to error(claim) and preserves hasCompletedWatch for retry
    state = rewardedAdReducer(state, { type: 'START_CLAIM' });
    expect(state.state).toBe('claiming');
    state = rewardedAdReducer(state, { type: 'CLAIM_FAILED', message: 'Temporary error' });
    expect(state.state).toBe('error');
    expect(state.errorKind).toBe('claim');
    expect(state.hasCompletedWatch).toBe(true);
    expect(rewardedAdReducer(state, { type: 'START_PLAYING' })).toBe(state);

    // Retrying claim transitions cleanly to claiming -> claimed
    state = rewardedAdReducer(state, { type: 'START_CLAIM' });
    expect(state.state).toBe('claiming');
    state = rewardedAdReducer(state, { type: 'CLAIM_SUCCEEDED' });
    expect(state.state).toBe('claimed');
    expect(rewardedAdReducer(state, { type: 'START_CLAIM' })).toBe(state);
  });
});

describe('RewardedAdModal — Full-Screen Animated Cartoon House Ads & Reliability', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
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

  it.each<[HouseTestAdId, string, string]>([
    ['heart-rescue', 'More hearts, more learning!', 'More hearts, more learning!'],
    ['discover-malaysia', 'Discover Malaysia, one word at a time!', 'Discover Malaysia, one word at a time!'],
    ['speak-with-confidence', 'Find your voice in Malay!', 'Find your voice in Malay!'],
    ['streak-celebration', 'A little progress every day!', 'A little progress every day!'],
  ])(
    'plays %s cartoon ad with articulated Rimau, synchronized audio + captions, and awards hearts strictly once',
    async (adId, expectedCaption, expectedFinalMessage) => {
      const onComplete = vi.fn().mockResolvedValue({ ok: true });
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

      // Advance past initial prepare delay (180ms) into playing stage
      act(() => {
        vi.advanceTimersByTime(250);
      });

      const dialog = screen.getByRole('dialog');
      expect(dialog.getAttribute('data-ad-stage')).toBe('playing');
      expect(screen.getByText(/TEST AD · LearnMalayLah/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Skip \(0 Hearts\)/i })).toBeInTheDocument();
      expect(document.querySelector('[data-rimau-pose]')).toBeInTheDocument();
      expect(audioSpies.start).toHaveBeenCalledWith(adId, { muted: false, offsetSec: 0 });

      // Advance into the voice-over caption window (~3.2s) and confirm synchronized closed caption
      act(() => {
        vi.advanceTimersByTime(3200);
      });
      expect(screen.getByText(new RegExp(expectedCaption, 'i'))).toBeInTheDocument();

      // Advance up to 4.9s — countdown stays >= 1 (never shows 0s + Skip)
      act(() => {
        vi.advanceTimersByTime(1700);
      });
      expect(dialog.getAttribute('data-ad-stage')).toBe('playing');
      expect(screen.getByText('1')).toBeInTheDocument();

      // Advance final 200ms -> enters permanent 'completed' state, removes Skip, stops ad soundtrack
      act(() => {
        vi.advanceTimersByTime(200);
      });
      expect(dialog.getAttribute('data-ad-stage')).toBe('completed');
      expect(screen.queryByRole('button', { name: /Skip \(0 Hearts\)/i })).not.toBeInTheDocument();
      expect(screen.getByText(expectedFinalMessage)).toBeInTheDocument();
      expect(audioSpies.stop).toHaveBeenCalled();
      expect(onPlaySfx).toHaveBeenCalledTimes(1);

      // Rapid multi-taps on Claim button invoke onComplete strictly ONCE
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

  it('stays permanently on the completion screen for 35+ seconds even when parent re-renders every 1s with new callbacks & provider', async () => {
    const claimedIds: string[] = [];

    function TickingParentHost() {
      const [, setTick] = useState(0);
      const [session] = useState(() => makeSession({ transactionId: 'tx-no-restart-regression' }));

      // Reproduces the exact HeartsModal 1-second timer tick that previously caused the restart loop
      useEffect(() => {
        const id = window.setInterval(() => setTick((t) => t + 1), 1000);
        return () => window.clearInterval(id);
      }, []);

      // Deliberately create brand-new provider & callback identities on EVERY render!
      const freshProvider = new SimulatedRewardedAdProvider(3);
      return (
        <RewardedAdModal
          session={session}
          provider={freshProvider}
          forcedAdId="heart-rescue"
          onComplete={async (txId) => {
            claimedIds.push(txId);
            return { ok: true };
          }}
          onCancel={() => undefined}
        />
      );
    }

    render(<TickingParentHost />);

    // Watch full 5s ad
    act(() => {
      vi.advanceTimersByTime(250);
    });
    act(() => {
      vi.advanceTimersByTime(5100);
    });

    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('data-ad-stage')).toBe('completed');
    expect(screen.getByRole('button', { name: /Claim \+3 Hearts/i })).toBeEnabled();

    // Wait 35 full seconds (35 parent re-renders with fresh props!) — ad MUST NEVER restart
    for (let sec = 0; sec < 35; sec += 1) {
      act(() => {
        vi.advanceTimersByTime(1000);
      });
      expect(dialog.getAttribute('data-ad-stage')).toBe('completed');
      expect(screen.getByRole('button', { name: /Claim \+3 Hearts/i })).toBeEnabled();
    }

    // Explicitly claiming after 35s succeeds cleanly once
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Claim \+3 Hearts/i }));
    });
    expect(claimedIds).toEqual(['tx-no-restart-regression']);
    expect(dialog.getAttribute('data-ad-stage')).toBe('claimed');
  });

  it('completes 10 consecutive playback and claim cycles cleanly without restarts or duplicate rewards', async () => {
    const claimedTransactions: string[] = [];

    for (let cycle = 1; cycle <= 10; cycle += 1) {
      const adId = HOUSE_TEST_ADS[(cycle - 1) % HOUSE_TEST_ADS.length].id;
      const txId = `tx-cycle-${cycle}`;
      const { unmount } = render(
        <RewardedAdModal
          key={txId}
          session={makeSession({ transactionId: txId })}
          forcedAdId={adId}
          onComplete={async (id) => {
            claimedTransactions.push(id);
            return { ok: true };
          }}
          onCancel={vi.fn()}
        />,
      );

      act(() => {
        vi.advanceTimersByTime(250);
      });
      act(() => {
        vi.advanceTimersByTime(5100);
      });

      expect(screen.getByRole('dialog').getAttribute('data-ad-stage')).toBe('completed');

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: /Claim \+3 Hearts/i }));
      });
      expect(screen.getByRole('dialog').getAttribute('data-ad-stage')).toBe('claimed');
      unmount();
    }

    expect(claimedTransactions).toHaveLength(10);
    expect(new Set(claimedTransactions).size).toBe(10);
  });

  it('handles failed claim gracefully and retries with the exact same transactionId without restarting the ad', async () => {
    let attempts = 0;
    const seenTxIds: string[] = [];
    const onComplete = vi.fn(async (txId: string) => {
      attempts += 1;
      seenTxIds.push(txId);
      if (attempts === 1) {
        return { ok: false, error: 'Temporary server hiccup. Tap Retry Claim!' };
      }
      return { ok: true };
    });

    render(
      <RewardedAdModal
        session={makeSession({ transactionId: 'tx-retry-same-id' })}
        forcedAdId="streak-celebration"
        onComplete={onComplete}
        onCancel={vi.fn()}
      />,
    );

    act(() => {
      vi.advanceTimersByTime(250);
    });
    act(() => {
      vi.advanceTimersByTime(5100);
    });
    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('data-ad-stage')).toBe('completed');

    // First claim attempt fails -> enters error(claim) state with Retry Claim button
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Claim \+3 Hearts/i }));
    });
    expect(dialog.getAttribute('data-ad-stage')).toBe('error');
    expect(screen.getByText(/Temporary server hiccup/i)).toBeInTheDocument();

    // Retry Claim uses the EXACT SAME transactionId and never replays the ad
    const retryBtn = screen.getByRole('button', { name: /Retry Claim \(\+3 Hearts\)/i });
    await act(async () => {
      fireEvent.click(retryBtn);
    });
    expect(dialog.getAttribute('data-ad-stage')).toBe('claimed');
    expect(seenTxIds).toEqual(['tx-retry-same-id', 'tx-retry-same-id']);
  });

  it('prevents duplicate claims during a slow network response', async () => {
    let resolveClaim: ((v: { ok: boolean }) => void) | null = null;
    const onComplete = vi.fn(
      () =>
        new Promise<{ ok: boolean }>((resolve) => {
          resolveClaim = resolve;
        }),
    );

    render(
      <RewardedAdModal
        session={makeSession({ transactionId: 'tx-slow-claim' })}
        forcedAdId="discover-malaysia"
        onComplete={onComplete}
        onCancel={vi.fn()}
      />,
    );

    act(() => {
      vi.advanceTimersByTime(250);
    });
    act(() => {
      vi.advanceTimersByTime(5100);
    });

    const claimBtn = screen.getByRole('button', { name: /Claim \+3 Hearts/i });
    act(() => {
      fireEvent.click(claimBtn);
      fireEvent.click(claimBtn);
    });

    expect(screen.getByRole('dialog').getAttribute('data-ad-stage')).toBe('claiming');
    expect(screen.getByRole('button', { name: /Claiming hearts/i })).toBeDisabled();
    expect(onComplete).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveClaim?.({ ok: true });
    });
    expect(screen.getByRole('dialog').getAttribute('data-ad-stage')).toBe('claimed');
  });

  it('cancelling or skipping early grants 0 hearts, stops audio immediately, and never invokes onComplete', () => {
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
    expect(audioSpies.stop).toHaveBeenCalled();
  });

  it('pauses countdown, animation, and audio on backgrounding and resumes from exact position', () => {
    let hidden = false;
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => (hidden ? 'hidden' : 'visible'),
    });

    render(
      <RewardedAdModal
        session={makeSession()}
        forcedAdId="discover-malaysia"
        onComplete={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    act(() => {
      vi.advanceTimersByTime(250);
    });
    act(() => {
      vi.advanceTimersByTime(2000);
    });

    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('data-ad-stage')).toBe('playing');

    // Background the app for 15 seconds -> countdown & audio MUST pause
    hidden = true;
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
      vi.advanceTimersByTime(15_000);
    });
    expect(dialog.getAttribute('data-ad-paused')).toBe('true');
    expect(dialog.getAttribute('data-ad-stage')).toBe('playing');
    expect(audioSpies.pause).toHaveBeenCalled();
    expect(screen.getByText(/Paused while app is in background/i)).toBeInTheDocument();

    // Foreground the app -> resumes audio and completes after remaining ~3s
    hidden = false;
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(audioSpies.resume).toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(3200);
    });
    expect(dialog.getAttribute('data-ad-paused')).toBe('false');
    expect(dialog.getAttribute('data-ad-stage')).toBe('completed');
  });

  it('stops audio and unlocks body scroll cleanly if unmounted/navigated away mid-playback', () => {
    const { unmount } = render(
      <RewardedAdModal
        session={makeSession()}
        forcedAdId="speak-with-confidence"
        onComplete={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    act(() => {
      vi.advanceTimersByTime(1200);
    });
    expect(document.body.style.overflow).toBe('hidden');

    unmount();
    expect(audioSpies.stop).toHaveBeenCalled();
    expect(document.body.style.overflow).toBe('');
  });

  it('handles offline mode gracefully, supports discreet mute toggle, and respects reducedMotion', () => {
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      get: () => false,
    });

    const { unmount } = render(
      <RewardedAdModal
        session={makeSession()}
        forcedAdId="streak-celebration"
        onComplete={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(screen.getByRole('dialog').getAttribute('data-ad-stage')).toBe('error');
    expect(screen.getByText(/Free Practice restores \+2 hearts offline/i)).toBeInTheDocument();
    unmount();

    // Online + mute toggle + reduced motion check
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      get: () => true,
    });
    render(
      <RewardedAdModal
        session={makeSession()}
        forcedAdId="speak-with-confidence"
        reducedMotion
        soundEnabled
        onComplete={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    act(() => {
      vi.advanceTimersByTime(250);
    });

    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('data-ad-muted')).toBe('false');
    const muteBtn = screen.getByRole('button', { name: /Mute advertisement audio/i });
    fireEvent.click(muteBtn);
    expect(dialog.getAttribute('data-ad-muted')).toBe('true');
    expect(audioSpies.setMuted).toHaveBeenCalledWith(true);

    const unmuteBtn = screen.getByRole('button', { name: /Unmute advertisement audio/i });
    fireEvent.click(unmuteBtn);
    expect(dialog.getAttribute('data-ad-muted')).toBe('false');
    expect(audioSpies.setMuted).toHaveBeenCalledWith(false);

    const stageEl = document.querySelector('[data-house-ad-id="speak-with-confidence"]');
    expect(stageEl?.getAttribute('data-reduced-motion')).toBe('true');
    expect(HOUSE_TEST_ADS).toHaveLength(4);
  });
});

describe('HeartsModal — Actual Lesson Heart-Recovery Flow Integration', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    window.localStorage.clear();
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

  it('awards hearts once from inside a lesson, never restarts after 30s, closes cleanly, and preserves exact lesson position', async () => {
    function SimulatedLessonHeartRecoveryHarness() {
      const { state, recordHeartPenalty } = useAppState();
      const [heartsOpen, setHeartsOpen] = useState(false);
      const [exerciseIndex] = useState(3); // Mid-lesson position that must survive intact

      return (
        <div>
          <p data-testid="lesson-position">Question {exerciseIndex} of 8</p>
          <p data-testid="lesson-hearts-count">Hearts: {state.progress.hearts.current}</p>
          <button
            type="button"
            onClick={() => {
              recordHeartPenalty('lesson-err-1');
              recordHeartPenalty('lesson-err-2');
              recordHeartPenalty('lesson-err-3');
              setHeartsOpen(true);
            }}
          >
            Trigger Out Of Hearts In Lesson
          </button>
          <HeartsModal open={heartsOpen} onClose={() => setHeartsOpen(false)} />
        </div>
      );
    }

    render(
      <MemoryRouter>
        <AppStateProvider>
          <AuthProvider>
            <SimulatedLessonHeartRecoveryHarness />
          </AuthProvider>
        </AppStateProvider>
      </MemoryRouter>,
    );

    // Flush AppStateProvider initial async IndexedDB/localStorage hydration
    await act(async () => {
      vi.advanceTimersByTime(100);
    });

    expect(screen.getByTestId('lesson-position')).toHaveTextContent('Question 3 of 8');
    expect(screen.getByTestId('lesson-hearts-count')).toHaveTextContent('Hearts: 5');

    // Deplete 3 hearts inside the lesson (down to 2/5) and open HeartsModal
    fireEvent.click(screen.getByRole('button', { name: /Trigger Out Of Hearts In Lesson/i }));
    expect(screen.getByTestId('lesson-hearts-count')).toHaveTextContent('Hearts: 2');
    expect(screen.getByText('2 / 5 hearts')).toBeInTheDocument();

    // Launch the 5-second test ad from HeartsModal (unlocks audio synchronously)
    fireEvent.click(screen.getByRole('button', { name: /Watch Test Ad/i }));
    expect(audioSpies.unlockHouseAdAudio).toHaveBeenCalledTimes(1);

    // Advance into playing and finish the full 5s ad
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(screen.getByRole('dialog').getAttribute('data-ad-stage')).toBe('playing');

    act(() => {
      vi.advanceTimersByTime(5100);
    });
    expect(screen.getByRole('dialog').getAttribute('data-ad-stage')).toBe('completed');

    // Wait 30+ full seconds on the completion screen inside HeartsModal — MUST stay completed & NEVER restart!
    for (let s = 0; s < 32; s += 1) {
      act(() => {
        vi.advanceTimersByTime(1000);
      });
      expect(screen.getByRole('dialog').getAttribute('data-ad-stage')).toBe('completed');
    }

    // Claim +3 hearts -> immediately updates balance to 5, closes both ad & HeartsModal, restores exact lesson question
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Claim \+3 Hearts/i }));
    });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByTestId('lesson-hearts-count')).toHaveTextContent('Hearts: 5');
    expect(screen.getByTestId('lesson-position')).toHaveTextContent('Question 3 of 8');
  });
});
