import type { PassportStampDefinition } from '../engine/roadmapWorlds';

interface PassportStampProps {
  stamp: PassportStampDefinition;
  title: string;
  motto: string;
  earned: boolean;
  earnedAt?: number;
  size?: 'sm' | 'md' | 'lg';
  animateIn?: boolean;
}

function formatStampDate(timestamp?: number): string {
  if (!timestamp) return 'MALAYSIA';
  const d = new Date(timestamp);
  return d
    .toLocaleDateString('en-MY', { day: '2-digit', month: 'short', year: 'numeric' })
    .toUpperCase();
}

function StampEmblem({ sceneId, color }: { sceneId: PassportStampDefinition['sceneId']; color: string }) {
  if (sceneId === 'kl-arrival') {
    return (
      <g fill={color}>
        <rect x="42" y="34" width="6" height="24" rx="1" />
        <path d="M45 25 L47 34 L43 34 Z" />
        <rect x="52" y="34" width="6" height="24" rx="1" />
        <path d="M55 25 L57 34 L53 34 Z" />
        <rect x="47.5" y="44" width="5" height="2.4" rx="0.6" />
      </g>
    );
  }
  if (sceneId === 'mamak-pasar') {
    return (
      <g fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M38 41 H60 L57 56 H41 Z" fill={color} fillOpacity="0.18" />
        <path d="M60 44 C65 44 65 52 58.5 52" />
        <path d="M44 35 Q42 31 46 28" />
        <path d="M52 35 Q50 31 54 28" />
      </g>
    );
  }
  return (
    <g fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="33" y="37" width="34" height="14" rx="5" fill={color} fillOpacity="0.16" />
      <line x1="38" y1="44" x2="62" y2="44" />
      <path d="M35 55 H65" />
      <circle cx="42" cy="51" r="1.8" fill={color} />
      <circle cx="58" cy="51" r="1.8" fill={color} />
    </g>
  );
}

/**
 * Original Malaysian Travel Passport Stamp badge.
 * Displays a crisp ink-stamped regional seal when earned, or a faint dashed
 * placeholder silhouette when still locked.
 */
export function PassportStamp({
  stamp,
  title,
  motto,
  earned,
  earnedAt,
  size = 'md',
  animateIn = false,
}: PassportStampProps) {
  const pixelSize = size === 'lg' ? 112 : size === 'sm' ? 68 : 88;
  const inkColor = earned ? stamp.accentColor : 'var(--text-muted)';

  return (
    <div
      className={`passport-stamp-card ${earned ? 'earned' : 'locked'} ${
        animateIn ? 'passport-stamp-pop' : ''
      } passport-stamp-${size}`}
      aria-label={
        earned
          ? `Malaysian Passport Stamp earned: ${title} (${stamp.code})`
          : `Locked Passport Stamp: ${title}`
      }
    >
      <svg
        width={pixelSize}
        height={pixelSize}
        viewBox="0 0 100 100"
        className="passport-stamp-svg"
        aria-hidden="true"
      >
        <circle
          cx="50"
          cy="50"
          r="45"
          fill={earned ? 'var(--bg-surface)' : 'transparent'}
          stroke={inkColor}
          strokeWidth={earned ? '3' : '2'}
          strokeDasharray={earned ? 'none' : '5 4'}
        />
        <circle
          cx="50"
          cy="50"
          r="39"
          fill="none"
          stroke={inkColor}
          strokeWidth="1.4"
          strokeDasharray={earned ? '2.5 2.5' : '3 4'}
          opacity={earned ? 0.85 : 0.45}
        />
        <text
          x="50"
          y="21"
          textAnchor="middle"
          fontSize="6.6"
          fontWeight="800"
          letterSpacing="0.8"
          fill={inkColor}
        >
          {stamp.code}
        </text>
        <StampEmblem sceneId={stamp.sceneId} color={inkColor} />
        <text
          x="50"
          y="70"
          textAnchor="middle"
          fontSize="6.4"
          fontWeight="800"
          fill={inkColor}
        >
          {stamp.regionLabel.toUpperCase()}
        </text>
        <text
          x="50"
          y="80"
          textAnchor="middle"
          fontSize="5.4"
          fontWeight="700"
          fill={inkColor}
          opacity="0.82"
        >
          {earned ? formatStampDate(earnedAt) : 'LOCKED'}
        </text>
      </svg>

      {size !== 'sm' && (
        <div className="passport-stamp-caption">
          <div className="passport-stamp-title">{title}</div>
          <div className="passport-stamp-motto">{earned ? motto : `Unit ${stamp.unitOrder}`}</div>
        </div>
      )}
    </div>
  );
}
