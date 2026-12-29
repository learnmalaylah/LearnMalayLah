import { AlertTriangle, CheckCircle2, Heart, PlayCircle, ShieldCheck, WifiOff, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { RewardedAdProvider, RewardedAdSession } from '../engine/rewardedAds';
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

    // Simulated Private Beta test flow (never loads third-party ad scripts)
    const loadTimer = window.setTimeout(() => {
      if (!active) return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setStatusMessage('You are offline. Free Practice restores +2 hearts offline!');
        setStage('failed');
        return;
      }
      setStage('playing');
    }, 450);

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

  return (
    <div
      className="hearts-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rewarded-ad-title"
    >
      <div className="ad-overlay-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="badge badge-conversational" style={{ fontSize: '0.72rem' }}>
            {session.mode === 'simulated' ? 'Test Ad Preview (Private Beta)' : 'Optional Sponsored Reward'}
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
              : 'Preparing test rewarded ad…')}
          {stage === 'playing' && 'Simulated Rewarded Ad in Progress'}
          {stage === 'completed' && `+${session.rewardHearts} Hearts Ready!`}
          {stage === 'failed' && 'Ad Unavailable Right Now'}
        </h2>

        {stage === 'loading' && (
          <div style={{ display: 'grid', gap: '8px' }}>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: 0 }}>
              {session.mode === 'google-ad-manager'
                ? 'Requesting an opt-in rewarded ad from Google Ad Manager…'
                : 'Checking connection and verifying test reward session…'}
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
            <div
              style={{
                padding: '18px 14px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-muted)',
                display: 'grid',
                gap: '8px',
                justifyItems: 'center',
              }}
            >
              <PlayCircle size={36} aria-hidden="true" style={{ color: 'var(--brand-primary)' }} />
              <p style={{ margin: 0, fontWeight: 700, fontSize: '0.95rem' }}>
                No real ad network is loaded in Private Beta.
              </p>
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                Finish the {secondsLeft}s preview to verify idempotent +{session.rewardHearts} heart
                delivery. Skipping grants 0 hearts.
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
