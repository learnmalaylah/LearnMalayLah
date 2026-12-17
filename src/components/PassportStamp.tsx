import { Lock } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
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
  if (!timestamp) return 'EARNED';
  const d = new Date(timestamp);
  return d
    .toLocaleDateString('en-MY', { day: '2-digit', month: 'short', year: 'numeric' })
    .toUpperCase();
}

function StampEmblem({
  sceneId,
  primary,
  secondary,
  highlight,
}: {
  sceneId: PassportStampDefinition['sceneId'];
  primary: string;
  secondary: string;
  highlight: string;
}) {
  if (sceneId === 'kl-arrival') {
    return (
      <g>
        {/* Golden sun halo */}
        <circle cx="50" cy="40" r="14" fill={highlight} opacity="0.35" />
        {/* Emerald Twin Towers */}
        <rect x="40" y="34" width="7" height="24" rx="1.2" fill={primary} />
        <path d="M43.5 23 L46 34 L41 34 Z" fill={primary} />
        <rect x="53" y="34" width="7" height="24" rx="1.2" fill={primary} />
        <path d="M56.5 23 L59 34 L54 34 Z" fill={primary} />
        {/* Golden skybridge */}
        <rect x="46" y="44" width="8" height="3" rx="0.8" fill={secondary} />
        {/* Green hills base */}
        <path d="M31 58 Q50 53 69 58" stroke={primary} strokeWidth="2.4" fill="none" strokeLinecap="round" />
      </g>
    );
  }
  if (sceneId === 'mamak-pasar') {
    return (
      <g>
        {/* Warm amber glow */}
        <circle cx="50" cy="44" r="14" fill={highlight} opacity="0.34" />
        {/* Glowing pasar lanterns */}
        <circle cx="35" cy="31" r="3" fill={secondary} />
        <circle cx="65" cy="31" r="3" fill={secondary} />
        <path d="M31 29 Q50 36 69 29" stroke={secondary} strokeWidth="1.5" fill="none" />
        {/* Steaming teh tarik glass */}
        <path
          d="M39 40 H59 L56 57 H42 Z"
          fill={primary}
          stroke={secondary}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <ellipse cx="49" cy="40" rx="10" ry="2.6" fill={highlight} />
        <path
          d="M59 43 C65 43 65 52 57.5 52"
          fill="none"
          stroke={secondary}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M45 35 Q43 32 46 29 M53 35 Q51 32 54 29"
          stroke={secondary}
          strokeWidth="1.6"
          fill="none"
          strokeLinecap="round"
        />
      </g>
    );
  }
  return (
    <g>
      {/* Tropical sky & park trees */}
      <circle cx="50" cy="43" r="14" fill={highlight} opacity="0.28" />
      <circle cx="35" cy="47" r="6" fill={secondary} opacity="0.82" />
      <circle cx="65" cy="47" r="6" fill={highlight} opacity="0.85" />
      {/* Sleek tropical blue LRT train */}
      <rect x="31" y="36" width="38" height="14" rx="5.5" fill={primary} />
      <rect x="35" y="40" width="7" height="5" rx="1.4" fill="#FFFFFF" opacity="0.92" />
      <rect x="45" y="40" width="10" height="5" rx="1.4" fill="#FFFFFF" opacity="0.92" />
      <rect x="58" y="40" width="7" height="5" rx="1.4" fill="#FFFFFF" opacity="0.92" />
      <rect x="33" y="47" width="34" height="2" rx="1" fill={highlight} />
      {/* Viaduct track */}
      <path d="M28 54 H72" stroke={secondary} strokeWidth="2.6" strokeLinecap="round" />
    </g>
  );
}

/**
 * Colorful original Malaysian Educational Travel Achievement Stamp.
 * - Locked: Retains recognizable destination colors (slightly subdued) + crisp corner lock badge.
 * - Earned: Full vibrant colors, decorative golden rim + stars, completion date, and stamp-press animation.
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
  const { resolvedTheme } = useAppState();
  const pixelSize = size === 'lg' ? 116 : size === 'sm' ? 72 : 94;
  const { palette } = stamp;
  const isDark = resolvedTheme === 'dark';

  const bgFill = isDark ? palette.surfaceDark : palette.surfaceLight;
  const textColor = isDark ? palette.highlight : palette.primary;
  const outerRingColor = earned ? '#F59E0B' : palette.borderTint;
  const innerRingColor = earned ? palette.primary : palette.secondary;

  return (
    <div
      className={`passport-stamp-card ${earned ? 'earned' : 'locked'} ${
        animateIn ? 'passport-stamp-pop' : ''
      } passport-stamp-${size}`}
      data-stamp-id={stamp.stampId}
      data-stamp-earned={earned ? 'true' : 'false'}
      aria-label={
        earned
          ? `Malaysian Travel Stamp earned: ${title} (${stamp.code})`
          : `Locked Travel Stamp: ${title} — complete Unit ${stamp.unitOrder} to earn`
      }
    >
      <div className="passport-stamp-medallion">
        <svg
          width={pixelSize}
          height={pixelSize}
          viewBox="0 0 100 100"
          className="passport-stamp-svg"
          aria-hidden="true"
        >
          {/* Decorative golden outer halo for earned stamps */}
          {earned && (
            <circle
              cx="50"
              cy="50"
              r="47.5"
              fill="none"
              stroke="#FCD34D"
              strokeWidth="2.2"
              strokeDasharray="4 2.5"
            />
          )}

          {/* Main colorful destination medallion */}
          <circle
            cx="50"
            cy="50"
            r="44"
            fill={bgFill}
            stroke={outerRingColor}
            strokeWidth={earned ? '3.4' : '2.4'}
          />

          {/* Inner colored ring */}
          <circle
            cx="50"
            cy="50"
            r="38.5"
            fill="none"
            stroke={innerRingColor}
            strokeWidth="1.6"
            strokeDasharray={earned ? 'none' : '4 3'}
            opacity={earned ? 0.92 : 0.72}
          />

          {/* Top destination code */}
          <text
            x="50"
            y="21"
            textAnchor="middle"
            fontSize="6.6"
            fontWeight="800"
            letterSpacing="0.8"
            fill={textColor}
          >
            {stamp.code}
          </text>

          {/* Decorative corner stars on earned stamps */}
          {earned && (
            <g fill="#F59E0B">
              <circle cx="20" cy="50" r="2.2" />
              <circle cx="80" cy="50" r="2.2" />
            </g>
          )}

          {/* Colorful Malaysian cultural landmark emblem */}
          <StampEmblem
            sceneId={stamp.sceneId}
            primary={isDark ? palette.borderTint : palette.primary}
            secondary={palette.secondary}
            highlight={palette.highlight}
          />

          {/* Region label */}
          <text
            x="50"
            y="70"
            textAnchor="middle"
            fontSize="6.5"
            fontWeight="800"
            fill={textColor}
          >
            {stamp.regionLabel.toUpperCase()}
          </text>

          {/* Status / Completion Date */}
          <text
            x="50"
            y="80"
            textAnchor="middle"
            fontSize="5.4"
            fontWeight="800"
            fill={earned ? (isDark ? '#FDE047' : '#B45309') : textColor}
            opacity={earned ? 1 : 0.8}
          >
            {earned ? formatStampDate(earnedAt) : 'UNIT ' + stamp.unitOrder}
          </text>
        </svg>

        {/* Small lock indicator on unearned stamps (removed completely when earned) */}
        {!earned && (
          <span className="passport-lock-pip" aria-hidden="true" title="Not yet earned">
            <Lock size={size === 'sm' ? 11 : 13} strokeWidth={2.6} />
          </span>
        )}
      </div>

      {size !== 'sm' && (
        <div className="passport-stamp-caption">
          <div className="passport-stamp-title">{title}</div>
          <div className="passport-stamp-motto">
            {earned ? motto : `Locked · Unit ${stamp.unitOrder}`}
          </div>
        </div>
      )}
    </div>
  );
}
