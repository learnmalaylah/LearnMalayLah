import { Heart, Infinity as InfinityIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAppState } from '../context/AppStateContext';
import { getHeartsSnapshot } from '../engine/hearts';
import { HeartsModal } from './HeartsModal';
import './Hearts.css';

interface HeartsIndicatorProps {
  compact?: boolean;
  onClickOverride?: () => void;
}

export function HeartsIndicator({ compact = false, onClickOverride }: HeartsIndicatorProps) {
  const { state, featureFlags } = useAppState();
  const [modalOpen, setModalOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [animClass, setAnimClass] = useState<'hearts-pill--pulse' | 'hearts-pill--shake' | ''>('');
  const prevHeartsRef = useRef<number>(state.progress.hearts.current);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const snapshot = getHeartsSnapshot(state.progress.hearts, {
    nowMs,
    entitlements: state.progress.entitlements,
    heartsEnabled: featureFlags.heartsEnabled,
  });

  const currentHearts = snapshot.current;

  useEffect(() => {
    const prev = prevHeartsRef.current;
    prevHeartsRef.current = currentHearts;
    if (prev === currentHearts) return;
    const nextClass = currentHearts > prev ? 'hearts-pill--pulse' : 'hearts-pill--shake';
    const startTimer = window.setTimeout(() => setAnimClass(nextClass), 0);
    const clearTimer = window.setTimeout(() => setAnimClass(''), 420);
    return () => {
      window.clearTimeout(startTimer);
      window.clearTimeout(clearTimer);
    };
  }, [currentHearts]);

  if (!featureFlags.heartsEnabled) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        className={`hearts-pill ${snapshot.current === 0 && !snapshot.isUnlimited ? 'hearts-pill--zero' : ''} ${animClass}`}
        onClick={() => {
          if (onClickOverride) {
            onClickOverride();
          } else {
            setModalOpen(true);
          }
        }}
        aria-label={
          snapshot.isUnlimited
            ? 'Unlimited hearts'
            : `${snapshot.current} of ${snapshot.max} hearts${snapshot.formattedCountdown ? `, next refill in ${snapshot.formattedCountdown}` : ''}`
        }
        title={
          snapshot.isUnlimited
            ? 'Unlimited hearts'
            : `${snapshot.current}/${snapshot.max} hearts`
        }
        id="hearts-indicator-btn"
      >
        <Heart
          size={compact ? 15 : 16}
          fill={snapshot.current > 0 || snapshot.isUnlimited ? 'currentColor' : 'none'}
          aria-hidden="true"
        />
        {snapshot.isUnlimited ? (
          <InfinityIcon size={15} aria-hidden="true" />
        ) : (
          <span>{snapshot.current}</span>
        )}
      </button>

      {!onClickOverride && (
        <HeartsModal open={modalOpen} onClose={() => setModalOpen(false)} />
      )}
    </>
  );
}
