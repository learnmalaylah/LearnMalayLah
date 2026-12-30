import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { GamificationCelebrationOverlay } from '../../components/GamificationCelebrationOverlay';
import { HeartsModal } from '../../components/HeartsModal';
import { HEARTS_CONFIG } from '../../config/heartsConfig';
import { AppStateProvider, useAppState } from '../../context/AppStateContext';
import { GamificationFeedbackProvider } from '../../context/GamificationFeedbackContext';
import {
  buildDailyStreakEvent,
  buildHeartRecoveryEvent,
  createGamificationDeduper,
  isStreakMilestone,
  STREAK_MILESTONE_DAYS,
} from '../gamificationCoordinator';
import { awardRecoveredHearts, deductHeartForIncorrectAnswer } from '../hearts';
import type { HeartsState } from '../../storage/types';

function makeHearts(current: number): HeartsState {
  const now = 1_750_000_000_000;
  return {
    current,
    max: HEARTS_CONFIG.maxHearts,
    lastRefillAt: now,
    lastObservedClockMs: now,
    processedPenaltyIds: [],
    processedRewardIds: [],
    adClaimsToday: 0,
    adClaimsDateKey: null,
    lastAdClaimAt: null,
  };
}

afterEach(() => {
  cleanup();
});

describe('Phase 1 — Heart Rules & Recovery Safeguards', () => {
  it('blocks in-progress lesson progression at zero hearts by configuration', () => {
    expect(HEARTS_CONFIG.allowFinishInProgressLessonAtZero).toBe(false);
    expect(HEARTS_CONFIG.comboHeartRecoveryInterval).toBe(3);
    expect(HEARTS_CONFIG.comboHeartRecoveryAmount).toBe(1);
    expect(HEARTS_CONFIG.freeBetaRecovery).toBe(2);
    expect(HEARTS_CONFIG.rewardedAdRecovery).toBe(3);
    expect(HEARTS_CONFIG.maxHearts).toBe(5);
  });

  it('enables unlimited free-beta recovery (+2) with no cooldown or daily cap, capped at maxHearts', () => {
    let hearts = makeHearts(0);
    const baseNow = 1_750_000_000_000;

    // Repeated instant claims (0ms apart, >10 times) succeed without cooldown or daily limit
    for (let i = 0; i < 6; i++) {
      hearts = { ...hearts, current: 0 };
      const r1 = awardRecoveredHearts(hearts, 'free-beta', `free-${i}-a`, baseNow + i);
      expect(r1.changed).toBe(true);
      expect(r1.delta).toBe(2);
      expect(r1.hearts.current).toBe(2);

      const r2 = awardRecoveredHearts(r1.hearts, 'free-beta', `free-${i}-b`, baseNow + i);
      expect(r2.changed).toBe(true);
      expect(r2.delta).toBe(2);
      expect(r2.hearts.current).toBe(4);

      // Third claim from 4 -> capped at 5 (+1 actual delta)
      const r3 = awardRecoveredHearts(r2.hearts, 'free-beta', `free-${i}-c`, baseNow + i);
      expect(r3.changed).toBe(true);
      expect(r3.delta).toBe(1);
      expect(r3.hearts.current).toBe(5);
      hearts = r3.hearts;
    }

    // Duplicate transaction ID is strictly rejected
    const dup = awardRecoveredHearts(makeHearts(1), 'free-beta', 'same-tx', baseNow);
    const dup2 = awardRecoveredHearts(dup.hearts, 'free-beta', 'same-tx', baseNow + 100);
    expect(dup2.changed).toBe(false);
    expect(dup2.delta).toBe(0);
    expect(dup2.reason).toBe('duplicate-reward');
  });

  it('restores +1 heart per 3 consecutive correct answers (combo), capped at maxHearts and idempotent', () => {
    const now = 1_750_000_000_000;
    const h = makeHearts(3);
    const r1 = awardRecoveredHearts(h, 'combo', 'combo-lesson1-3', now);
    expect(r1.changed).toBe(true);
    expect(r1.delta).toBe(1);
    expect(r1.hearts.current).toBe(4);

    // Same transaction ID cannot grant twice
    const rDup = awardRecoveredHearts(r1.hearts, 'combo', 'combo-lesson1-3', now + 500);
    expect(rDup.changed).toBe(false);
    expect(rDup.hearts.current).toBe(4);

    // Next combo at 6 brings to 5 (max)
    const r2 = awardRecoveredHearts(r1.hearts, 'combo', 'combo-lesson1-6', now + 1000);
    expect(r2.hearts.current).toBe(5);

    // At maxHearts (5), combo at 9 never exceeds 5
    const r3 = awardRecoveredHearts(r2.hearts, 'combo', 'combo-lesson1-9', now + 2000);
    expect(r3.changed).toBe(false);
    expect(r3.delta).toBe(0);
    expect(r3.hearts.current).toBe(5);
  });

  it('deducts hearts down to 0 cleanly without going negative', () => {
    const now = 1_750_000_000_000;
    let h = makeHearts(1);
    const res = deductHeartForIncorrectAnswer(h, 'pen-1', { nowMs: now, heartsEnabled: true });
    expect(res.hearts.current).toBe(0);
    h = res.hearts;
    const res2 = deductHeartForIncorrectAnswer(h, 'pen-2', { nowMs: now + 100, heartsEnabled: true });
    expect(res2.hearts.current).toBe(0);
  });
});

describe('Phases 2–6 — Gamification Coordinator Deduplication & Milestones', () => {
  it('identifies all required streak milestone days', () => {
    for (const day of [3, 7, 14, 30, 50, 100, 365]) {
      expect(isStreakMilestone(day)).toBe(true);
    }
    expect(STREAK_MILESTONE_DAYS).toEqual([3, 7, 14, 30, 50, 100, 365]);
    expect(isStreakMilestone(2)).toBe(false);
    expect(isStreakMilestone(8)).toBe(false);
  });

  it('fires daily streak celebration at most once per dateKey and blocks app-reopen replays', () => {
    const mem = new Map<string, string>();
    const storage = {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => {
        mem.set(k, v);
      },
      removeItem: (k: string) => {
        mem.delete(k);
      },
    };

    const deduper1 = createGamificationDeduper(storage);
    const evtDay1 = buildDailyStreakEvent({
      previousStreak: 2,
      newStreak: 3,
      dateKey: '2026-12-30',
    });
    expect(evtDay1.type === 'daily-streak' && evtDay1.isMilestone).toBe(true);
    expect(deduper1.canTrigger(evtDay1)).toBe(true);
    deduper1.markTriggered(evtDay1);

    // Same session duplicate blocked
    expect(deduper1.canTrigger(evtDay1)).toBe(false);

    // Fresh app reopen (new deduper instance reading same storage) still blocked on same day!
    const deduper2 = createGamificationDeduper(storage);
    expect(deduper2.canTrigger(evtDay1)).toBe(false);

    // Next day genuine streak increase is allowed
    const evtDay2 = buildDailyStreakEvent({
      previousStreak: 3,
      newStreak: 4,
      dateKey: '2026-12-31',
    });
    expect(deduper2.canTrigger(evtDay2)).toBe(true);
  });

  it('rejects ungranted heart rewards (delta <= 0) and duplicate transaction IDs', () => {
    const deduper = createGamificationDeduper(null);
    const zeroEvent = buildHeartRecoveryEvent({
      kind: 'heart-free-gift',
      transactionId: 'tx-zero',
      heartsAdded: 0,
      newBalance: 5,
      maxHearts: 5,
    });
    expect(deduper.canTrigger(zeroEvent)).toBe(false);

    const validEvent = buildHeartRecoveryEvent({
      kind: 'heart-ad-reward',
      transactionId: 'tx-ad-1',
      heartsAdded: 3,
      newBalance: 5,
      maxHearts: 5,
    });
    expect(deduper.canTrigger(validEvent)).toBe(true);
    deduper.markTriggered(validEvent);
    expect(deduper.canTrigger(validEvent)).toBe(false);

    // Preview mode always replays for Feedback Lab without mutating deduper
    const previewEvent = buildHeartRecoveryEvent({
      kind: 'heart-ad-reward',
      transactionId: 'tx-ad-1',
      heartsAdded: 3,
      newBalance: 5,
      maxHearts: 5,
      previewMode: true,
    });
    expect(deduper.canTrigger(previewEvent)).toBe(true);
  });
});

describe('Phases 2–3 — UI Celebration Overlays & Free Heart Gift Flow', () => {
  it('renders streak milestone overlay and dismisses cleanly on Continue', () => {
    let dismissed = false;
    const evt = buildDailyStreakEvent({ previousStreak: 6, newStreak: 7, previewMode: true });
    render(
      <AppStateProvider>
        <GamificationCelebrationOverlay
          event={evt}
          reducedMotion={false}
          soundEnabled={false}
          onDismiss={() => {
            dismissed = true;
          }}
        />
      </AppStateProvider>,
    );
    expect(screen.getByTestId('streak-milestone-badge')).toHaveTextContent('7-Day Flame Milestone');
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(dismissed).toBe(true);
  });

  it('renders non-blocking 3-in-a-row combo heart banner without modal backdrop', () => {
    const evt = buildHeartRecoveryEvent({
      kind: 'heart-combo-recovery',
      transactionId: 'combo-ui-1',
      heartsAdded: 1,
      comboCount: 3,
      newBalance: 4,
      maxHearts: 5,
      previewMode: true,
    });
    render(
      <GamificationCelebrationOverlay
        event={evt}
        reducedMotion={true}
        soundEnabled={false}
        onDismiss={() => {}}
      />,
    );
    const banner = screen.getByTestId('combo-heart-recovery-banner');
    expect(banner).toHaveTextContent('3 in a row! +1 Heart');
  });

  it('grants +2 free beta hearts from HeartsModal and displays Free Heart Gift celebration', () => {
    function Harness() {
      const { state, recordHeartPenalty } = useAppState();
      return (
        <div>
          <span data-testid="heart-bal">{state.progress.hearts.current}</span>
          <button type="button" onClick={() => recordHeartPenalty('p1')}>
            Lose1
          </button>
          <button type="button" onClick={() => recordHeartPenalty('p2')}>
            Lose2
          </button>
          <HeartsModal open onClose={() => {}} />
        </div>
      );
    }

    render(
      <MemoryRouter>
        <AppStateProvider>
          <GamificationFeedbackProvider>
            <Harness />
          </GamificationFeedbackProvider>
        </AppStateProvider>
      </MemoryRouter>,
    );

    // Drop hearts from 5 -> 3
    fireEvent.click(screen.getByText('Lose1'));
    fireEvent.click(screen.getByText('Lose2'));
    expect(screen.getByTestId('heart-bal')).toHaveTextContent('3');

    // Claim Free Heart Recovery Gift (+2 -> 5)
    fireEvent.click(screen.getByRole('button', { name: /Free Heart Recovery Gift/i }));
    expect(screen.getByTestId('heart-bal')).toHaveTextContent('5');
    expect(screen.getByTestId('gamif-overlay-heart-free-gift')).toHaveTextContent('Free Beta Heart Gift!');
  });
});
