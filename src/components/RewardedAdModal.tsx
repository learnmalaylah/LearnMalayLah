import {
  AlertTriangle,
  CheckCircle2,
  Heart,
  PauseCircle,
  RotateCcw,
  ShieldCheck,
  Volume2,
  VolumeX,
  WifiOff,
  X,
} from 'lucide-react';
import { useEffect, useReducer, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  createHouseAdAudioController,
  preloadHouseAdAudio,
  type HouseAdAudioController,
} from '../engine/houseAdAudio';
import type { RewardedAdProvider, RewardedAdSession } from '../engine/rewardedAds';
import type { SoundEffectId } from '../engine/soundEffects';
import { ArticulatedRimau } from './ArticulatedRimau';
import { HouseAdStage } from './HouseAdStage';
import {
  getHouseTestAdById,
  pickNextHouseTestAd,
  type HouseTestAdCreative,
  type HouseTestAdId,
} from './houseTestAds';
import {
  createInitialAdMachineState,
  rewardedAdReducer,
} from './rewardedAdStateMachine';
import './HouseAdOverlay.css';

export type RewardedAdClaimOutcome = void | { ok: boolean; error?: string };

interface RewardedAdModalProps {
  session: RewardedAdSession;
  provider?: RewardedAdProvider;
  onComplete: (transactionId: string) => RewardedAdClaimOutcome | Promise<RewardedAdClaimOutcome>;
  onCancel: (reason?: string) => void;
  /** Optional explicit creative ID for lab/QA previews; gameplay uses randomized non-repeating rotation. */
  forcedAdId?: HouseTestAdId;
  /** Respect user/OS reduced motion preference. */
  reducedMotion?: boolean;
  /** Respect user sound preference (defaults to true; learner can toggle mute discreetly). */
  soundEnabled?: boolean;
  /** Optional SFX callback honoring user sound settings (never loads commercial audio). */
  onPlaySfx?: (cue: SoundEffectId) => void;
}

function detectReducedMotion(explicit?: boolean): boolean {
  if (typeof explicit === 'boolean') return explicit;
  if (typeof document !== 'undefined' && document.documentElement.dataset.reducedMotion === 'true') {
    return true;
  }
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  return false;
}

export function RewardedAdModal({
  session,
  provider,
  onComplete,
  onCancel,
  forcedAdId,
  reducedMotion,
  soundEnabled = true,
  onPlaySfx,
}: RewardedAdModalProps) {
  const [machine, dispatch] = useReducer(
    rewardedAdReducer,
    undefined,
    () =>
      createInitialAdMachineState(
        session.transactionId,
        session.durationSeconds,
        typeof document !== 'undefined' && document.visibilityState === 'hidden',
      ),
  );
  const [houseAd] = useState<HouseTestAdCreative>(() =>
    forcedAdId ? getHouseTestAdById(forcedAdId) : pickNextHouseTestAd(),
  );
  const [muted, setMuted] = useState<boolean>(() => !soundEnabled);

  // Store callbacks & provider in refs so parent re-renders NEVER re-trigger ad lifecycle effects
  const onCompleteRef = useRef(onComplete);
  const onCancelRef = useRef(onCancel);
  const providerRef = useRef(provider);
  const onPlaySfxRef = useRef(onPlaySfx);
  const sessionRef = useRef(session);
  const mutedRef = useRef(muted);
  const stateRef = useRef(machine.state);

  useEffect(() => {
    onCompleteRef.current = onComplete;
    onCancelRef.current = onCancel;
    providerRef.current = provider;
    onPlaySfxRef.current = onPlaySfx;
    sessionRef.current = session;
    mutedRef.current = muted;
    stateRef.current = machine.state;
  });

  const initializedTxRef = useRef<string | null>(null);
  const claimInFlightRef = useRef(false);
  const claimedForeverRef = useRef(false);
  const playedCueRef = useRef(false);
  const lastTickRef = useRef<number>(0);
  const audioCtrlRef = useRef<HouseAdAudioController | null>(null);
  const isReducedMotion = detectReducedMotion(reducedMotion);

  // Create audio controller once and ALWAYS stop & release audio on unmount/navigation
  useEffect(() => {
    const ctrl = createHouseAdAudioController();
    audioCtrlRef.current = ctrl;
    void preloadHouseAdAudio(houseAd.id);
    return () => {
      ctrl.stop();
      audioCtrlRef.current = null;
    };
  }, [houseAd.id]);

  // Lock page scrolling while full-screen ad overlay is mounted
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // Pause countdown, animation, and audio immediately when app enters background; resume from exact spot
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const pauseNow = () => {
      dispatch({ type: 'SET_PAUSED', paused: true });
      audioCtrlRef.current?.pause();
    };
    const resumeNow = () => {
      lastTickRef.current = Date.now();
      dispatch({ type: 'SET_PAUSED', paused: false });
      if (stateRef.current === 'playing') {
        audioCtrlRef.current?.resume();
      }
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        pauseNow();
      } else {
        resumeNow();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', pauseNow);
    window.addEventListener('pageshow', resumeNow);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', pauseNow);
      window.removeEventListener('pageshow', resumeNow);
    };
  }, []);

  // STRICT ONE-SHOT SESSION INITIALIZER keyed ONLY on `session.transactionId`!
  // Never depends on parent callback/provider identities -> mathematically impossible to restart on parent re-renders.
  useEffect(() => {
    if (initializedTxRef.current === session.transactionId) {
      return;
    }
    initializedTxRef.current = session.transactionId;
    let active = true;
    const activeSession = sessionRef.current;
    const activeProvider = providerRef.current;

    if (activeSession.mode === 'google-ad-manager' && activeProvider?.showRewardedAd) {
      void activeProvider
        .showRewardedAd(activeSession, {
          consentGranted: true,
          nonPersonalizedOnly: activeSession.nonPersonalizedOnly,
          underAgeRestricted: activeSession.underAgeRestricted,
        })
        .then((outcome) => {
          if (!active) return;
          if (outcome.status === 'completed') {
            dispatch({ type: 'MARK_COMPLETED' });
          } else if (outcome.status === 'cancelled') {
            dispatch({ type: 'CANCEL' });
            onCancelRef.current(outcome.message);
          } else {
            dispatch({ type: 'LOAD_FAILED', message: outcome.message });
          }
        })
        .catch(() => {
          if (!active) return;
          dispatch({
            type: 'LOAD_FAILED',
            message: 'Ad could not be loaded. Earn +2 hearts anytime with Free Practice!',
          });
        });
      return () => {
        active = false;
      };
    }

    // Simulated Private Beta house test ad flow (zero commercial SDKs)
    const loadTimer = window.setTimeout(() => {
      if (!active) return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        dispatch({
          type: 'LOAD_FAILED',
          message: 'You are offline. Free Practice restores +2 hearts offline!',
        });
        return;
      }
      lastTickRef.current = Date.now();
      dispatch({ type: 'START_PLAYING' });
    }, 180);

    return () => {
      active = false;
      window.clearTimeout(loadTimer);
    };
  }, [session.transactionId]);

  // Synchronize soundtrack start/stop with state transitions (never overlaps lesson audio; stops cleanly on completion)
  useEffect(() => {
    if (session.mode !== 'simulated') return;

    if (machine.state === 'playing') {
      audioCtrlRef.current?.start(houseAd.id, {
        muted: mutedRef.current,
        offsetSec: machine.elapsedMs / 1000,
      });
      if (machine.paused) {
        audioCtrlRef.current?.pause();
      }
    } else {
      // Stop and release ad soundtrack immediately on completed, claiming, claimed, cancelled, or error
      audioCtrlRef.current?.stop();
    }

    if (machine.state === 'completed' && !playedCueRef.current) {
      playedCueRef.current = true;
      if (!mutedRef.current) {
        onPlaySfxRef.current?.(houseAd.accentCue);
      }
    }
    // Intentionally triggers only on state transitions, not every 50ms tick
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [machine.state, houseAd.id, houseAd.accentCue, session.mode]);

  // Monotonic foreground-only countdown ticker — permanently clears the instant state leaves 'playing'
  useEffect(() => {
    if (session.mode !== 'simulated' || machine.state !== 'playing' || machine.paused) {
      return;
    }
    lastTickRef.current = Date.now();

    const interval = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        lastTickRef.current = Date.now();
        return;
      }
      const now = Date.now();
      const delta = Math.max(0, Math.min(250, now - lastTickRef.current));
      lastTickRef.current = now;
      dispatch({ type: 'TICK', deltaMs: delta });
    }, 50);

    return () => window.clearInterval(interval);
  }, [session.mode, machine.state, machine.paused]);

  const handleToggleMute = () => {
    setMuted((prev) => {
      const next = !prev;
      mutedRef.current = next;
      audioCtrlRef.current?.setMuted(next);
      return next;
    });
  };

  const handleCancel = (reason?: string) => {
    audioCtrlRef.current?.stop();
    dispatch({ type: 'CANCEL' });
    onCancelRef.current(reason);
  };

  const handleClaim = async () => {
    if (claimInFlightRef.current || claimedForeverRef.current) return;
    const canClaim =
      machine.state === 'completed' ||
      (machine.state === 'error' && machine.errorKind === 'claim' && machine.hasCompletedWatch);
    if (!canClaim) return;

    claimInFlightRef.current = true;
    audioCtrlRef.current?.stop();
    dispatch({ type: 'START_CLAIM' });

    try {
      const outcome = await onCompleteRef.current(session.transactionId);
      if (outcome && outcome.ok === false) {
        dispatch({
          type: 'CLAIM_FAILED',
          message:
            outcome.error ??
            'Could not confirm your hearts right now. Tap Retry Claim — your completed ad is saved!',
        });
      } else {
        claimedForeverRef.current = true;
        dispatch({ type: 'CLAIM_SUCCEEDED' });
      }
    } catch (err) {
      dispatch({
        type: 'CLAIM_FAILED',
        message:
          err instanceof Error && err.message
            ? err.message
            : 'Network interruption while claiming hearts. Tap Retry Claim to finish!',
      });
    } finally {
      claimInFlightRef.current = false;
    }
  };

  const remainingMs = Math.max(0, machine.totalDurationMs - machine.elapsedMs);
  const displaySeconds = Math.max(1, Math.ceil(remainingMs / 1000));
  const progressPct = Math.min(100, Math.round((machine.elapsedMs / machine.totalDurationMs) * 100));
  const beat: 1 | 2 | 3 = progressPct < 34 ? 1 : progressPct < 68 ? 2 : 3;

  const ringRadius = 16;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCirc * (1 - progressPct / 100);

  const themeClass =
    session.mode === 'simulated' ? houseAd.themeClass : 'house-ad-theme--neutral';

  const overlay = (
    <div
      className={`house-ad-fullscreen ${themeClass} ${machine.paused ? 'house-ad-fullscreen--paused' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="rewarded-ad-title"
      data-ad-stage={machine.state}
      data-ad-paused={machine.paused ? 'true' : 'false'}
      data-ad-muted={muted ? 'true' : 'false'}
      data-ad-tx={session.transactionId}
    >
      {/* Top Discreet HUD */}
      <div className="house-ad-topbar">
        <span className="house-ad-label-pill">
          {session.mode === 'simulated' ? houseAd.badgeText : 'Optional Sponsored Reward'}
        </span>

        <div className="house-ad-topbar-right">
          {machine.state === 'playing' && (
            <>
              <button
                type="button"
                className="house-ad-hud-btn"
                onClick={handleToggleMute}
                aria-label={muted ? 'Unmute advertisement audio' : 'Mute advertisement audio'}
                aria-pressed={muted}
                title={muted ? 'Unmute audio' : 'Mute audio'}
              >
                {muted ? <VolumeX size={19} aria-hidden="true" /> : <Volume2 size={19} aria-hidden="true" />}
              </button>

              <div
                className="house-ad-countdown-ring"
                aria-label={`${displaySeconds} seconds remaining`}
              >
                <svg viewBox="0 0 38 38" aria-hidden="true">
                  <circle
                    cx="19"
                    cy="19"
                    r={ringRadius}
                    fill="rgba(15,23,42,0.45)"
                    stroke="rgba(255,255,255,0.25)"
                    strokeWidth="3"
                  />
                  <circle
                    cx="19"
                    cy="19"
                    r={ringRadius}
                    fill="none"
                    stroke="#fde047"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeDasharray={ringCirc}
                    strokeDashoffset={ringDashOffset}
                  />
                </svg>
                <span className="house-ad-countdown-num">{displaySeconds}</span>
              </div>
            </>
          )}

          {machine.state !== 'claiming' && machine.state !== 'claimed' && (
            <button
              type="button"
              className="house-ad-close-btn"
              onClick={() => handleCancel()}
              aria-label={
                machine.state === 'completed'
                  ? 'Dismiss without claiming hearts'
                  : 'Cancel rewarded ad'
              }
              title="Close"
            >
              <X size={20} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Main Full-Screen Stage */}
      <div className="house-ad-main">
        {machine.state === 'ready' && (
          <div className="house-ad-reward-screen">
            <ArticulatedRimau pose="crouch" expression="happy" />
            <h2 id="rewarded-ad-title" style={{ margin: 0, fontSize: '1.25rem', color: '#ffffff' }}>
              {session.mode === 'google-ad-manager'
                ? 'Loading optional rewarded ad…'
                : 'Preparing Rimau Test Ad…'}
            </h2>
            {(session.nonPersonalizedOnly || session.underAgeRestricted) && (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '0.78rem',
                  color: 'rgba(255,255,255,0.84)',
                }}
              >
                <ShieldCheck size={15} aria-hidden="true" />
                <span>Private Beta Test Ad · Zero commercial ad SDKs</span>
              </div>
            )}
          </div>
        )}

        {machine.state === 'playing' && (
          <>
            <h2 id="rewarded-ad-title" className="sr-only">
              LearnMalayLah Test Advertisement: {houseAd.title}
            </h2>
            <HouseAdStage
              creative={houseAd}
              beat={beat}
              elapsedMs={machine.elapsedMs}
              progressPct={progressPct}
              rewardHearts={session.rewardHearts}
              reducedMotion={isReducedMotion}
              muted={muted}
            />
            {machine.paused && (
              <div className="house-ad-paused-banner" role="status">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                  <PauseCircle size={18} aria-hidden="true" />
                  <span>Paused while app is in background</span>
                </span>
              </div>
            )}
          </>
        )}

        {(machine.state === 'completed' || machine.state === 'claiming' || machine.state === 'claimed') && (
          <div className="house-ad-reward-screen" data-testid="ad-reward-complete">
            <ArticulatedRimau pose="celebrate" expression="celebrating" />
            <span className="house-ad-reward-pill">
              <CheckCircle2 size={20} aria-hidden="true" />
              <Heart size={18} fill="currentColor" aria-hidden="true" />
              <span>+{session.rewardHearts} Hearts Earned</span>
            </span>
            <h2 id="rewarded-ad-title" style={{ margin: 0, fontSize: '1.45rem', fontWeight: 900, color: '#ffffff' }}>
              {session.mode === 'simulated' ? houseAd.finalMessage : `+${session.rewardHearts} Hearts Ready!`}
            </h2>
            <p style={{ margin: 0, fontSize: '0.86rem', color: 'rgba(255,255,255,0.88)' }}>
              Test advertisement completed. Claim your hearts once and jump right back into your lesson!
            </p>
            <button
              type="button"
              className="house-ad-claim-btn"
              disabled={machine.state !== 'completed'}
              onClick={() => void handleClaim()}
            >
              {machine.state === 'claiming'
                ? 'Claiming hearts…'
                : machine.state === 'claimed'
                  ? 'Hearts Claimed!'
                  : `Claim +${session.rewardHearts} Hearts`}
            </button>
          </div>
        )}

        {machine.state === 'error' && (
          <div className="house-ad-reward-screen" data-testid="ad-error-screen">
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: '#fde68a' }}>
              {typeof navigator !== 'undefined' && navigator.onLine === false ? (
                <WifiOff size={24} aria-hidden="true" />
              ) : (
                <AlertTriangle size={24} aria-hidden="true" />
              )}
              <h2 id="rewarded-ad-title" style={{ margin: 0, fontSize: '1.25rem', color: '#ffffff' }}>
                {machine.errorKind === 'claim' ? 'Could Not Claim Yet' : 'Ad Unavailable Right Now'}
              </h2>
            </div>
            <p style={{ margin: 0, fontSize: '0.9rem', color: 'rgba(255,255,255,0.9)' }}>
              {machine.errorMessage ?? 'You can still earn +2 hearts offline with Free Practice!'}
            </p>
            {machine.errorKind === 'claim' && machine.hasCompletedWatch && (
              <button
                type="button"
                className="house-ad-claim-btn"
                onClick={() => void handleClaim()}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                  <RotateCcw size={18} aria-hidden="true" />
                  <span>Retry Claim (+{session.rewardHearts} Hearts)</span>
                </span>
              </button>
            )}
            <button
              type="button"
              className={machine.errorKind === 'claim' ? 'house-ad-secondary-btn' : 'house-ad-claim-btn'}
              onClick={() => handleCancel(machine.errorMessage ?? undefined)}
            >
              Back to Hearts
            </button>
          </div>
        )}
      </div>

      {/* Bottom Progress & Discreet Skip (ONLY while actively playing) */}
      <div className="house-ad-footer">
        {machine.state === 'playing' ? (
          <>
            <div className="house-ad-progress-bar" aria-hidden="true">
              <div
                className="house-ad-progress-bar-fill"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <div className="house-ad-footer-row">
              <span>Test advertisement · Reward in {displaySeconds}s</span>
              <button
                type="button"
                className="house-ad-skip-link"
                onClick={() => handleCancel()}
              >
                Skip (0 Hearts)
              </button>
            </div>
          </>
        ) : (
          <div style={{ fontSize: '0.74rem', color: 'rgba(255,255,255,0.72)' }}>
            LearnMalayLah Private Beta · Demo House Preview (No commercial ad network)
          </div>
        )}
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(overlay, document.body) : overlay;
}
