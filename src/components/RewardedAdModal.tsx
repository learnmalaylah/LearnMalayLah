import {
  AlertTriangle,
  CheckCircle2,
  Heart,
  PauseCircle,
  ShieldCheck,
  WifiOff,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { RIMAU_MASCOT_LG_DATA_URI } from '../assets/rimauInline';
import type { RewardedAdProvider, RewardedAdSession } from '../engine/rewardedAds';
import type { SoundEffectId } from '../engine/soundEffects';
import { HouseAdStage } from './HouseAdStage';
import {
  getHouseTestAdById,
  pickNextHouseTestAd,
  type HouseTestAdCreative,
  type HouseTestAdId,
} from './houseTestAds';
import './HouseAdOverlay.css';

interface RewardedAdModalProps {
  session: RewardedAdSession;
  provider?: RewardedAdProvider;
  onComplete: (transactionId: string) => void | Promise<void>;
  onCancel: (reason?: string) => void;
  /** Optional explicit creative ID for lab/QA previews; gameplay uses randomized non-repeating rotation. */
  forcedAdId?: HouseTestAdId;
  /** Respect user/OS reduced motion preference. */
  reducedMotion?: boolean;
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
  onPlaySfx,
}: RewardedAdModalProps) {
  const totalDurationMs = Math.max(1000, Math.round(session.durationSeconds * 1000));
  const [stage, setStage] = useState<'loading' | 'playing' | 'completed' | 'failed'>('loading');
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(
    () => typeof document !== 'undefined' && document.visibilityState === 'hidden',
  );
  const [houseAd] = useState<HouseTestAdCreative>(() =>
    forcedAdId ? getHouseTestAdById(forcedAdId) : pickNextHouseTestAd(),
  );
  const [statusMessage, setStatusMessage] = useState<string>(
    'You can still earn +2 hearts offline with Free Practice!',
  );
  const [claiming, setClaiming] = useState(false);

  const completedRef = useRef(false);
  const claimedRef = useRef(false);
  const lastTickRef = useRef<number>(0);
  const playedCueRef = useRef(false);
  const isReducedMotion = detectReducedMotion(reducedMotion);

  // Lock page scrolling while the full-screen ad overlay is mounted
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // Pause timer & CSS animations immediately whenever the app enters the background
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const handleVisibility = () => {
      const hidden = document.visibilityState === 'hidden';
      setIsPaused(hidden);
      if (!hidden) {
        lastTickRef.current = Date.now();
      }
    };
    const handlePageHide = () => setIsPaused(true);
    const handlePageShow = () => {
      setIsPaused(false);
      lastTickRef.current = Date.now();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('pageshow', handlePageShow);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, []);

  // Initialize session (simulated house test ad vs future live GAM adapter)
  useEffect(() => {
    let active = true;

    if (session.mode === 'google-ad-manager' && provider?.showRewardedAd) {
      void provider
        .showRewardedAd(session, {
          consentGranted: true,
          nonPersonalizedOnly: session.nonPersonalizedOnly,
          underAgeRestricted: session.underAgeRestricted,
        })
        .then((outcome) => {
          if (!active) return;
          if (outcome.status === 'completed') {
            completedRef.current = true;
            setStage('completed');
          } else if (outcome.status === 'cancelled') {
            onCancel(outcome.message);
          } else {
            setStatusMessage(outcome.message);
            setStage('failed');
          }
        })
        .catch(() => {
          if (!active) return;
          setStatusMessage('Ad could not be loaded. Earn +2 hearts anytime with Free Practice!');
          setStage('failed');
        });
      return () => {
        active = false;
      };
    }

    // Simulated Private Beta house test ad flow (never loads commercial ad SDKs)
    const loadTimer = window.setTimeout(() => {
      if (!active) return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setStatusMessage('You are offline. Free Practice restores +2 hearts offline!');
        setStage('failed');
        return;
      }
      lastTickRef.current = Date.now();
      setStage('playing');
    }, 220);

    return () => {
      active = false;
      window.clearTimeout(loadTimer);
    };
  }, [session, provider, onCancel]);

  // Monotonic foreground-only countdown ticker — transitions directly to 'completed' at 0ms (never shows 0s + Skip)
  useEffect(() => {
    if (session.mode !== 'simulated' || stage !== 'playing' || isPaused) return;
    lastTickRef.current = Date.now();

    const interval = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        lastTickRef.current = Date.now();
        return;
      }
      const now = Date.now();
      const delta = Math.max(0, Math.min(250, now - lastTickRef.current));
      lastTickRef.current = now;

      setElapsedMs((prev) => {
        const next = prev + delta;
        if (next >= totalDurationMs) {
          if (!completedRef.current) {
            completedRef.current = true;
            setStage('completed');
            if (!playedCueRef.current) {
              playedCueRef.current = true;
              onPlaySfx?.(houseAd.accentCue);
            }
          }
          return totalDurationMs;
        }
        return next;
      });
    }, 50);

    return () => window.clearInterval(interval);
  }, [session.mode, stage, isPaused, totalDurationMs, onPlaySfx, houseAd.accentCue]);

  const handleClaim = async () => {
    if (claimedRef.current || claiming || stage !== 'completed') return;
    claimedRef.current = true;
    setClaiming(true);
    try {
      await onComplete(session.transactionId);
    } finally {
      setClaiming(false);
    }
  };

  const remainingMs = Math.max(0, totalDurationMs - elapsedMs);
  // Display 5..1 while playing; transition immediately to 'completed' when remainingMs === 0
  const displaySeconds = Math.max(1, Math.ceil(remainingMs / 1000));
  const progressPct = Math.min(100, Math.round((elapsedMs / totalDurationMs) * 100));
  const beat: 1 | 2 | 3 = progressPct < 34 ? 1 : progressPct < 68 ? 2 : 3;

  const ringRadius = 16;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCirc * (1 - progressPct / 100);

  const themeClass =
    session.mode === 'simulated' ? houseAd.themeClass : 'house-ad-theme--neutral';

  const overlay = (
    <div
      className={`house-ad-fullscreen ${themeClass} ${isPaused ? 'house-ad-fullscreen--paused' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="rewarded-ad-title"
      data-ad-stage={stage}
      data-ad-paused={isPaused ? 'true' : 'false'}
    >
      {/* Top Discreet HUD */}
      <div className="house-ad-topbar">
        <span className="house-ad-label-pill">
          {session.mode === 'simulated' ? houseAd.badgeText : 'Optional Sponsored Reward'}
        </span>

        <div className="house-ad-topbar-right">
          {stage === 'playing' && (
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
          )}

          {stage !== 'completed' && (
            <button
              type="button"
              className="house-ad-close-btn"
              onClick={() => onCancel()}
              aria-label="Cancel rewarded ad"
              title="Close without earning hearts"
            >
              <X size={20} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Main Full-Screen Stage */}
      <div className="house-ad-main">
        {stage === 'loading' && (
          <div className="house-ad-reward-screen">
            <img
              src={RIMAU_MASCOT_LG_DATA_URI}
              alt=""
              className="house-ad-rimau-img"
              style={{ width: 120, height: 120 }}
            />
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

        {stage === 'playing' && (
          <>
            <h2 id="rewarded-ad-title" className="sr-only">
              LearnMalayLah Test Advertisement: {houseAd.title}
            </h2>
            <HouseAdStage
              creative={houseAd}
              beat={beat}
              progressPct={progressPct}
              rewardHearts={session.rewardHearts}
              reducedMotion={isReducedMotion}
            />
            {isPaused && (
              <div className="house-ad-paused-banner" role="status">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                  <PauseCircle size={18} aria-hidden="true" />
                  <span>Paused while app is in background</span>
                </span>
              </div>
            )}
          </>
        )}

        {stage === 'completed' && (
          <div className="house-ad-reward-screen" data-testid="ad-reward-complete">
            <img
              src={RIMAU_MASCOT_LG_DATA_URI}
              alt="Rimau celebrating"
              className="house-ad-rimau-img"
              style={{ width: 140, height: 140 }}
            />
            <span className="house-ad-reward-pill">
              <CheckCircle2 size={20} aria-hidden="true" />
              <Heart size={18} fill="currentColor" aria-hidden="true" />
              <span>+{session.rewardHearts} Hearts Earned</span>
            </span>
            <h2 id="rewarded-ad-title" style={{ margin: 0, fontSize: '1.45rem', fontWeight: 900, color: '#ffffff' }}>
              {session.mode === 'simulated' ? houseAd.finalMessage : `+${session.rewardHearts} Hearts Ready!`}
            </h2>
            <p style={{ margin: 0, fontSize: '0.86rem', color: 'rgba(255,255,255,0.86)' }}>
              Test advertisement completed. Claim your hearts once and jump back in!
            </p>
            <button
              type="button"
              className="house-ad-claim-btn"
              disabled={claiming}
              onClick={() => void handleClaim()}
            >
              {claiming ? 'Verifying reward…' : `Claim +${session.rewardHearts} Hearts`}
            </button>
          </div>
        )}

        {stage === 'failed' && (
          <div className="house-ad-reward-screen">
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: '#fde68a' }}>
              {typeof navigator !== 'undefined' && navigator.onLine === false ? (
                <WifiOff size={24} aria-hidden="true" />
              ) : (
                <AlertTriangle size={24} aria-hidden="true" />
              )}
              <h2 id="rewarded-ad-title" style={{ margin: 0, fontSize: '1.25rem', color: '#ffffff' }}>
                Ad Unavailable Right Now
              </h2>
            </div>
            <p style={{ margin: 0, fontSize: '0.9rem', color: 'rgba(255,255,255,0.88)' }}>
              {statusMessage}
            </p>
            <button
              type="button"
              className="house-ad-claim-btn"
              onClick={() => onCancel(statusMessage)}
            >
              Back to Hearts
            </button>
          </div>
        )}
      </div>

      {/* Bottom Progress & Discreet Skip (ONLY while actively playing) */}
      <div className="house-ad-footer">
        {stage === 'playing' ? (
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
                onClick={() => onCancel()}
              >
                Skip (0 Hearts)
              </button>
            </div>
          </>
        ) : (
          <div style={{ fontSize: '0.74rem', color: 'rgba(255,255,255,0.68)' }}>
            LearnMalayLah Private Beta · Demo House Preview (No commercial ad network)
          </div>
        )}
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(overlay, document.body) : overlay;
}
