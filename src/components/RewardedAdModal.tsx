import { AlertTriangle, CheckCircle2, Heart, PlayCircle, WifiOff, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { RewardedAdSession } from '../engine/rewardedAds';
import './Hearts.css';

interface RewardedAdModalProps {
  session: RewardedAdSession;
  onComplete: (transactionId: string) => void;
  onCancel: () => void;
}

export function RewardedAdModal({ session, onComplete, onCancel }: RewardedAdModalProps) {
  const [stage, setStage] = useState<'loading' | 'playing' | 'completed' | 'failed'>('loading');
  const [secondsLeft, setSecondsLeft] = useState<number>(session.durationSeconds);
  const completedRef = useRef(false);

  useEffect(() => {
    const loadTimer = window.setTimeout(() => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setStage('failed');
        return;
      }
      setStage('playing');
    }, 450);

    return () => window.clearTimeout(loadTimer);
  }, []);

  useEffect(() => {
    if (stage !== 'playing') return;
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
  }, [stage, secondsLeft]);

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
            {session.mode === 'simulated' ? 'Test Ad Preview (Private Beta)' : 'Sponsored Reward'}
          </span>
          {stage !== 'completed' && (
            <button
              type="button"
              className="icon-btn"
              onClick={onCancel}
              aria-label="Cancel test ad"
              title="Close without earning hearts"
            >
              <X size={18} aria-hidden="true" />
            </button>
          )}
        </div>

        <h2 id="rewarded-ad-title" style={{ fontSize: '1.15rem', margin: 0 }}>
          {stage === 'loading' && 'Preparing test rewarded ad...'}
          {stage === 'playing' && 'Simulated Rewarded Ad in Progress'}
          {stage === 'completed' && `+${session.rewardHearts} Hearts Ready!`}
          {stage === 'failed' && 'Ad Unavailable Right Now'}
        </h2>

        {stage === 'loading' && (
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: 0 }}>
            Checking connection and verifying test reward session...
          </p>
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
              <button type="button" className="btn btn-secondary" onClick={onCancel}>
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
              onClick={() => onComplete(session.transactionId)}
            >
              Claim +{session.rewardHearts} Hearts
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
              <span style={{ fontSize: '0.88rem' }}>
                You can still earn +2 hearts offline with Free Practice!
              </span>
            </div>
            <button type="button" className="btn btn-secondary" onClick={onCancel}>
              Close
            </button>
          </>
        )}
      </div>
    </div>
  );
}
