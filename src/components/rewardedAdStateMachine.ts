/**
 * Explicit, one-way 7-state Rewarded Advertisement State Machine.
 *
 * States:
 *  - `ready`     : Session created; waiting briefly for asset/provider readiness (or offline check).
 *  - `playing`   : Active 5-second foreground playback (pauses cleanly when backgrounded).
 *  - `completed` : Playback finished permanently for this `transactionId`; Claim Hearts button
 *                  stays visible indefinitely until user explicitly claims or dismisses.
 *  - `claiming`  : Claim in-flight; prevents duplicate taps / concurrent claims.
 *  - `claimed`   : Terminal success; hearts awarded once, modal closes immediately.
 *  - `cancelled` : Terminal early-exit / user dismissal; 0 hearts awarded.
 *  - `error`     : Recoverable claim error (retry with SAME `transactionId`) or load failure.
 *
 * Hard Invariant:
 *  Once a session reaches `completed`, `claiming`, `claimed`, or `cancelled`, NO timer,
 *  parent re-render, or lifecycle effect can EVER transition it back to `ready` or `playing`.
 */

export type RewardedAdState =
  | 'ready'
  | 'playing'
  | 'completed'
  | 'claiming'
  | 'claimed'
  | 'cancelled'
  | 'error';

export type RewardedAdErrorKind = 'load' | 'claim' | null;

export interface RewardedAdMachineSnapshot {
  transactionId: string;
  state: RewardedAdState;
  elapsedMs: number;
  totalDurationMs: number;
  paused: boolean;
  errorKind: RewardedAdErrorKind;
  errorMessage: string | null;
  /** True once the full duration has been watched; locks out any return to `playing`. */
  hasCompletedWatch: boolean;
}

export type RewardedAdMachineAction =
  | { type: 'START_PLAYING' }
  | { type: 'TICK'; deltaMs: number }
  | { type: 'SET_PAUSED'; paused: boolean }
  | { type: 'MARK_COMPLETED' }
  | { type: 'START_CLAIM' }
  | { type: 'CLAIM_SUCCEEDED' }
  | { type: 'CLAIM_FAILED'; message: string }
  | { type: 'LOAD_FAILED'; message: string }
  | { type: 'CANCEL' };

export function createInitialAdMachineState(
  transactionId: string,
  durationSeconds: number,
  initiallyPaused = false,
): RewardedAdMachineSnapshot {
  return {
    transactionId,
    state: 'ready',
    elapsedMs: 0,
    totalDurationMs: Math.max(1000, Math.round(durationSeconds * 1000)),
    paused: initiallyPaused,
    errorKind: null,
    errorMessage: null,
    hasCompletedWatch: false,
  };
}

export function rewardedAdReducer(
  current: RewardedAdMachineSnapshot,
  action: RewardedAdMachineAction,
): RewardedAdMachineSnapshot {
  switch (action.type) {
    case 'START_PLAYING': {
      // HARD GUARD: Never restart once completed, claiming, claimed, cancelled, or already playing!
      if (current.state !== 'ready' || current.hasCompletedWatch) {
        return current;
      }
      return {
        ...current,
        state: 'playing',
        errorKind: null,
        errorMessage: null,
      };
    }

    case 'SET_PAUSED': {
      if (current.paused === action.paused) return current;
      return {
        ...current,
        paused: action.paused,
      };
    }

    case 'TICK': {
      if (current.state !== 'playing' || current.paused || current.hasCompletedWatch) {
        return current;
      }
      const safeDelta = Math.max(0, Math.min(250, action.deltaMs));
      const nextElapsed = Math.min(current.totalDurationMs, current.elapsedMs + safeDelta);
      if (nextElapsed >= current.totalDurationMs) {
        return {
          ...current,
          state: 'completed',
          elapsedMs: current.totalDurationMs,
          hasCompletedWatch: true,
        };
      }
      return {
        ...current,
        elapsedMs: nextElapsed,
      };
    }

    case 'MARK_COMPLETED': {
      if (
        current.state === 'claimed' ||
        current.state === 'cancelled' ||
        current.state === 'claiming' ||
        current.state === 'completed'
      ) {
        return current;
      }
      return {
        ...current,
        state: 'completed',
        elapsedMs: current.totalDurationMs,
        hasCompletedWatch: true,
        errorKind: null,
        errorMessage: null,
      };
    }

    case 'START_CLAIM': {
      // Allow claiming from `completed` OR retrying a failed claim from `error` (when watch completed)
      const canClaim =
        current.state === 'completed' ||
        (current.state === 'error' && current.errorKind === 'claim' && current.hasCompletedWatch);
      if (!canClaim) return current;
      return {
        ...current,
        state: 'claiming',
        errorKind: null,
        errorMessage: null,
      };
    }

    case 'CLAIM_SUCCEEDED': {
      if (current.state !== 'claiming') return current;
      return {
        ...current,
        state: 'claimed',
        errorKind: null,
        errorMessage: null,
      };
    }

    case 'CLAIM_FAILED': {
      if (current.state !== 'claiming') return current;
      return {
        ...current,
        state: 'error',
        errorKind: 'claim',
        errorMessage: action.message,
      };
    }

    case 'LOAD_FAILED': {
      // Never overwrite completed/claiming/claimed states with a late load error
      if (current.hasCompletedWatch || current.state === 'claimed' || current.state === 'cancelled') {
        return current;
      }
      return {
        ...current,
        state: 'error',
        errorKind: 'load',
        errorMessage: action.message,
      };
    }

    case 'CANCEL': {
      if (current.state === 'claimed' || current.state === 'cancelled') {
        return current;
      }
      return {
        ...current,
        state: 'cancelled',
      };
    }

    default:
      return current;
  }
}
