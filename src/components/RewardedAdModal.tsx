import { AlertTriangle, CheckCircle2, Compass, Flame, Heart, Mic, ShieldCheck, WifiOff, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { RewardedAdProvider, RewardedAdSession } from '../engine/rewardedAds';
import { RimauMascot } from './RimauMascot';
import { pickNextHouseTestAd, type HouseTestAdCreative } from './houseTestAds';
import './Hearts.css';

interface RewardedAdModalProps {
  session: RewardedAdSession;
  provider?: RewardedAdProvider;
  onComplete: (transactionId: string) => void | Promise<void>;
  onCancel: (reason?: string) => void;
}

export function RewardedAdModal({ session, provider, onComplete, onCancel }: RewardedAdModalProps) {
  const [stage, setStage] = useState<'loading' | 'playing' | 'completed' | 'failed'>('loading');
  const [secondsLeft, setSecondsLeft] = useState<number>(session.durationSeconds);
  const [houseAd] = useState<HouseTestAdCreative>(() => pickNextHouseTestAd());
  const [statusMessage, setStatusMessage] = useState<string>(
    'You can still earn +2 hearts offline with Free Practice!',
  );
  const [claiming, setClaiming] = useState(false);
  const completedRef = useRef(false);

  useEffect(() => {
    let active = true;

    // Live Google Ad Manager (GPT) rewarded web flow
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
      setStage('playing');
    }, 350);

    return () => {
      active = false;
      window.clearTimeout(loadTimer);
    };
  }, [session, provider, onCancel]);

  useEffect(() => {
    if (session.mode !== 'simulated' || stage !== 'playing') return;
    if (secondsLeft <= 0) {
      if (!completedRef.current) {
        completedRef.current = true;
        setStage('completed');
      }
      return;
    }
    const tick = window.setTimeout(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(tick);
  }, [session.mode, stage, secondsLeft]);

  const handleClaim = async () => {
    if (claiming) return;
    setClaiming(true);
    try {
      await onComplete(session.transactionId);
    } finally {
      setClaiming(false);
    }
  };

  const progressPct =
    session.durationSeconds > 0
      ? Math.min(100, Math.round(((session.durationSeconds - secondsLeft) / session.durationSeconds) * 100))
      : 100;

  const renderAccentIcon = () => {
    if (houseAd.accentIcon === 'heart') return <Heart size={15} fill="currentColor" aria-hidden="true" style={{ color: 'var(--accent-hibiscus)' }} />;
    if (houseAd.accentIcon === 'compass') return <Compass size={15} aria-hidden="true" />;
    if (houseAd.accentIcon === 'mic') return <Mic size={15} aria-hidden="true" />;
    return <Flame size={15} aria-hidden="true" style={{ color: '#d97706' }} />;
  };

  return (
    <div
      className="hearts-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rewarded-ad-title"
    >
      <div className="ad-overlay-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
          <span className="badge badge-conversational" style={{ fontSize: '0.72rem' }}>
            {session.mode === 'simulated' ? houseAd.badgeText : 'Optional Sponsored Reward'}
          </span>
          {stage !== 'completed' && (
            <button
              type="button"
              className="icon-btn"
              onClick={() => onCancel()}
              aria-label="Cancel rewarded ad"
              title="Close without earning hearts"
            >
              <X size={18} aria-hidden="true" />
            </button>
          )}
        </div>

        <h2 id="rewarded-ad-title" style={{ fontSize: '1.15rem', margin: 0 }}>
          {stage === 'loading' &&
            (session.mode === 'google-ad-manager'
              ? 'Loading optional rewarded ad…'
              : 'Preparing test advertisement…')}
          {stage === 'playing' && `LearnMalayLah Test Ad: ${houseAd.title}`}
          {stage === 'completed' && `+${session.rewardHearts} Hearts Ready!`}
          {stage === 'failed' && 'Ad Unavailable Right Now'}
        </h2>

        {stage === 'loading' && (
          <div style={{ display: 'grid', gap: '8px' }}>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: 0 }}>
              {session.mode === 'google-ad-manager'
                ? 'Requesting an opt-in rewarded ad from Google Ad Manager…'
                : 'Starting 5-second Rimau house test advertisement (no commercial ad network)…'}
            </p>
            {(session.nonPersonalizedOnly || session.underAgeRestricted) && (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  fontSize: '0.76rem',
                  color: 'var(--text-muted)',
                }}
              >
                <ShieldCheck size={14} aria-hidden="true" />
                <span>Non-personalized &amp; age-safe ad settings enforced.</span>
              </div>
            )}
          </div>
        )}

        {stage === 'playing' && (
          <>
            <div className={`house-ad-stage ${houseAd.themeClass}`} data-house-ad-id={houseAd.id}>
              <span className="house-ad-spark" aria-live="polite">
                {renderAccentIcon()}
                <span>{secondsLeft}s</span>
              </span>
              <div className="house-ad-mascot-wrap">
                <RimauMascot size="sm" mood={houseAd.rimauMood} />
              </div>
              <p style={{ margin: 0, fontWeight: 800, fontSize: '0.98rem', color: 'var(--text-primary)' }}>
                {houseAd.tagline}
              </p>
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                {houseAd.subline}
              </p>
              <div className="house-ad-progress-track" aria-label={`Test ad progress ${progressPct}%`}>
                <div className="house-ad-progress-fill" style={{ width: `${progressPct}%` }} />
              </div>
              <p style={{ margin: 0, fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                Private Beta Test Advertisement · No commercial ad SDK loaded · Skipping grants 0 hearts.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
              <button type="button" className="btn btn-secondary" onClick={() => onCancel()}>
                Skip (0 Hearts)
              </button>
            </div>
          </>
        )}

        {stage === 'completed' && (
          <>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                color: 'var(--brand-primary-ink)',
                fontWeight: 800,
              }}
            >
              <CheckCircle2 size={24} aria-hidden="true" />
              <Heart size={22} fill="currentColor" aria-hidden="true" style={{ color: 'var(--accent-hibiscus)' }} />
              <span>+{session.rewardHearts} Hearts earned</span>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-lg"
              disabled={claiming}
              onClick={() => void handleClaim()}
            >
              {claiming ? 'Verifying reward…' : `Claim +${session.rewardHearts} Hearts`}
            </button>
          </>
        )}

        {stage === 'failed' && (
          <>
            <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px', color: 'var(--text-secondary)' }}>
              {typeof navigator !== 'undefined' && navigator.onLine === false ? (
                <WifiOff size={20} aria-hidden="true" />
              ) : (
                <AlertTriangle size={20} aria-hidden="true" />
              )}
              <span style={{ fontSize: '0.88rem' }}>{statusMessage}</span>
            </div>
            <button type="button" className="btn btn-secondary" onClick={() => onCancel(statusMessage)}>
              Close
            </button>
          </>
        )}
      </div>
    </div>
  );
}
