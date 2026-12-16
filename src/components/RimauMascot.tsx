import {
  Award,
  Check,
  Crown,
  Flame,
  Hand,
  Heart,
  Loader2,
  Sparkles,
  ThumbsUp,
} from 'lucide-react';
import { RIMAU_MASCOT_LG_DATA_URI, RIMAU_MASCOT_SM_DATA_URI } from '../assets/rimauInline';
import { useAppState } from '../context/AppStateContext';
import type { RimauAnimationState } from './rimauStates';
import './RimauMascot.css';

interface RimauMascotProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  mood?: RimauAnimationState;
  speech?: string;
  caption?: string;
  className?: string;
  priority?: boolean;
  /** Optional explicit override; defaults to respecting user mascotAnimationsEnabled & reducedMotion */
  animate?: boolean;
  /** Optional animation replay key to retrigger one-shot reactions cleanly */
  animationKey?: number | string;
}

const SIZE_MAP = {
  xs: 56,
  sm: 68,
  md: 104,
  lg: 200,
} as const;

function renderMoodBadge(mood: RimauAnimationState) {
  switch (mood) {
    case 'correct':
      return (
        <span className="rimau-state-badge rimau-badge-correct" aria-hidden="true">
          <Check size={14} strokeWidth={3} />
        </span>
      );
    case 'incorrect':
      return (
        <span className="rimau-state-badge rimau-badge-incorrect" aria-hidden="true">
          <Heart size={13} fill="currentColor" />
        </span>
      );
    case 'thumbs-up':
      return (
        <span className="rimau-state-badge rimau-badge-gold" aria-hidden="true">
          <ThumbsUp size={13} />
        </span>
      );
    case 'waving':
    case 'welcome-back':
      return (
        <span className="rimau-state-badge rimau-badge-gold" aria-hidden="true">
          <Hand size={13} />
        </span>
      );
    case 'thinking':
      return (
        <span className="rimau-state-badge rimau-badge-info" aria-hidden="true">
          •••
        </span>
      );
    case 'combo':
    case 'streak':
      return (
        <span className="rimau-state-badge rimau-badge-flame" aria-hidden="true">
          <Flame size={14} fill="currentColor" />
        </span>
      );
    case 'perfect':
      return (
        <span className="rimau-state-badge rimau-badge-gold" aria-hidden="true">
          <Crown size={14} />
        </span>
      );
    case 'achievement':
      return (
        <span className="rimau-state-badge rimau-badge-gold" aria-hidden="true">
          <Award size={14} />
        </span>
      );
    case 'jumping':
    case 'cheering':
      return (
        <span className="rimau-state-badge rimau-badge-gold" aria-hidden="true">
          <Sparkles size={13} />
        </span>
      );
    case 'loading':
      return (
        <span className="rimau-state-badge rimau-badge-info" aria-hidden="true">
          <Loader2 size={13} />
        </span>
      );
    case 'idle':
    case 'blinking':
    default:
      return null;
  }
}

export function RimauMascot({
  size = 'md',
  mood = 'idle',
  speech,
  caption,
  className = '',
  priority = true,
  animate,
  animationKey,
}: RimauMascotProps) {
  const { state, effectiveReducedMotion } = useAppState();
  const px = SIZE_MAP[size];
  const imgSrc = size === 'lg' ? RIMAU_MASCOT_LG_DATA_URI : RIMAU_MASCOT_SM_DATA_URI;
  const isInlineRow = size === 'xs' || size === 'sm';
  const radius = isInlineRow ? '16px' : '24px';

  const shouldAnimate =
    animate !== undefined
      ? animate && !effectiveReducedMotion
      : state.profile.mascotAnimationsEnabled && !effectiveReducedMotion;

  return (
    <div
      className={className}
      style={{
        display: 'flex',
        flexDirection: isInlineRow ? 'row' : 'column',
        alignItems: 'center',
        gap: '12px',
      }}
    >
      <div
        key={animationKey}
        className={`rimau-stage rimau-mood-${mood} ${shouldAnimate ? 'rimau-animated' : ''}`}
        data-rimau-mood={mood}
        style={{ width: `${px}px`, height: `${px}px` }}
      >
        <div className="rimau-aura" style={{ borderRadius: radius }} aria-hidden="true" />
        <div className="rimau-avatar-wrap" style={{ borderRadius: radius }}>
          <img
            src={imgSrc}
            alt="Rimau, LearnMalayLah's friendly Malayan tiger guide wearing a jungle green batik neckerchief"
            width={px}
            height={px}
            loading={priority ? 'eager' : 'lazy'}
            decoding={priority ? 'sync' : 'async'}
            className="rimau-avatar-img"
            style={{
              width: `${px}px`,
              height: `${px}px`,
              borderRadius: radius,
            }}
          />
          <span className="rimau-blink-overlay" style={{ borderRadius: radius }} aria-hidden="true" />
        </div>
        {renderMoodBadge(mood)}
        <span className="rimau-shadow" aria-hidden="true" />
      </div>

      {speech && (
        <div
          style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            padding: '11px 14px',
            boxShadow: 'var(--shadow-sm)',
            maxWidth: isInlineRow ? '480px' : '340px',
          }}
        >
          <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)', fontWeight: 500 }}>
            {speech}
          </p>
          {caption && (
            <p
              style={{
                fontSize: '0.76rem',
                color: 'var(--text-muted)',
                marginTop: '4px',
              }}
            >
              {caption}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
