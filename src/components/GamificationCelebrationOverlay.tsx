import {
  Award,
  BookOpen,
  Compass,
  Crown,
  Flame,
  Heart,
  MapPin,
  Mic,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { useEffect, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import {
  getStreakMilestoneTier,
  type AchievementCelebrationCategory,
  type GamificationEvent,
  type StreakMilestoneTier,
} from '../engine/gamificationCoordinator';
import { stopGamificationAudio } from '../engine/gamificationAudio';
import { getRoadmapWorldForUnit } from '../engine/roadmapWorlds';
import { ArticulatedRimau, type RimauCartoonExpression, type RimauCartoonPose } from './ArticulatedRimau';
import { CelebrationParticles } from './CelebrationParticles';
import { PassportStamp } from './PassportStamp';
import { RoadmapScenery } from './RoadmapScenery';
import './GamificationCelebrationOverlay.css';

interface GamificationCelebrationOverlayProps {
  event: GamificationEvent | null;
  remainingCount?: number;
  reducedMotion: boolean;
  soundEnabled: boolean;
  onDismiss: () => void;
  onDismissAll?: () => void;
}

interface StreakTierVisual {
  badge: string;
  headline: string;
  backdropClass: string;
  flameScale: number;
  flameColors: [string, string, string];
  pose: RimauCartoonPose;
  expression: RimauCartoonExpression;
}

function getStreakTierVisual(days: number, tier: StreakMilestoneTier): StreakTierVisual {
  switch (tier) {
    case 'welcome':
      return {
        badge: 'Day 1 · Welcome Streak',
        headline: 'Your Learning Streak Begins!',
        backdropClass: 'gamif-backdrop--streak-welcome',
        flameScale: 0.92,
        flameColors: ['#34D399', '#FBBF24', '#F97316'],
        pose: 'celebrate',
        expression: 'happy',
      };
    case 'spark-3':
      return {
        badge: '3-Day Spark Milestone',
        headline: 'Three Days Strong!',
        backdropClass: 'gamif-backdrop--milestone-spark',
        flameScale: 1.05,
        flameColors: ['#FDE047', '#F59E0B', '#EA580C'],
        pose: 'celebrate',
        expression: 'excited',
      };
    case 'flame-7':
      return {
        badge: '7-Day Flame Milestone',
        headline: 'One Full Week of Learning!',
        backdropClass: 'gamif-backdrop--milestone-flame',
        flameScale: 1.15,
        flameColors: ['#FEF08A', '#F97316', '#DC2626'],
        pose: 'leap-cheer',
        expression: 'celebrating',
      };
    case 'fortnight-14':
      return {
        badge: '14-Day Fortnight Milestone',
        headline: 'Two Weeks of Momentum!',
        backdropClass: 'gamif-backdrop--milestone-fortnight',
        flameScale: 1.22,
        flameColors: ['#FDE68A', '#FB923C', '#E11D48'],
        pose: 'leap-cheer',
        expression: 'celebrating',
      };
    case 'champion-30':
      return {
        badge: '30-Day Champion Milestone',
        headline: 'One Month Champion!',
        backdropClass: 'gamif-backdrop--milestone-champion',
        flameScale: 1.28,
        flameColors: ['#FEF9C3', '#FACC15', '#D97706'],
        pose: 'leap-cheer',
        expression: 'celebrating',
      };
    case 'legend-50':
      return {
        badge: '50-Day Legend Milestone',
        headline: 'Fifty Days — Unstoppable!',
        backdropClass: 'gamif-backdrop--milestone-legend',
        flameScale: 1.32,
        flameColors: ['#E0E7FF', '#F59E0B', '#7C3AED'],
        pose: 'leap-cheer',
        expression: 'celebrating',
      };
    case 'century-100':
      return {
        badge: '100-Day Century Milestone',
        headline: 'Century of Dedication!',
        backdropClass: 'gamif-backdrop--milestone-century',
        flameScale: 1.38,
        flameColors: ['#CCFBF1', '#FDE047', '#059669'],
        pose: 'leap-cheer',
        expression: 'celebrating',
      };
    case 'year-365':
      return {
        badge: '365-Day Year of Malay!',
        headline: 'A Full Year of Learning!',
        backdropClass: 'gamif-backdrop--milestone-year',
        flameScale: 1.44,
        flameColors: ['#FEF9C3', '#F59E0B', '#B91C1C'],
        pose: 'leap-cheer',
        expression: 'celebrating',
      };
    default:
      return {
        badge: `${days}-Day Streak`,
        headline: 'Daily Streak Extended!',
        backdropClass: 'gamif-backdrop--streak',
        flameScale: 1.0,
        flameColors: ['#FDE047', '#FB923C', '#EA580C'],
        pose: 'celebrate',
        expression: 'celebrating',
      };
  }
}

function getAchievementVisual(category: AchievementCelebrationCategory): {
  pose: RimauCartoonPose;
  expression: RimauCartoonExpression;
  withBackpack?: boolean;
  themeClass: string;
} {
  switch (category) {
    case 'first-speaking':
      return { pose: 'confident', expression: 'proud', themeClass: 'gamif-ach--speaking' };
    case 'first-perfect':
      return { pose: 'leap-cheer', expression: 'celebrating', themeClass: 'gamif-ach--perfect' };
    case 'xp-milestone':
      return { pose: 'leap-cheer', expression: 'excited', themeClass: 'gamif-ach--xp' };
    case 'combo-milestone':
      return { pose: 'celebrate', expression: 'excited', themeClass: 'gamif-ach--combo' };
    case 'passport-collection':
      return {
        pose: 'travel-jog',
        expression: 'happy',
        withBackpack: true,
        themeClass: 'gamif-ach--passport',
      };
    case 'vocab-mastery':
      return { pose: 'celebrate', expression: 'proud', themeClass: 'gamif-ach--mastery' };
    case 'first-lesson':
    default:
      return { pose: 'celebrate', expression: 'celebrating', themeClass: 'gamif-ach--first' };
  }
}

function AchievementCategoryIcon({ category }: { category: AchievementCelebrationCategory }) {
  switch (category) {
    case 'first-speaking':
      return <Mic size={16} aria-hidden="true" />;
    case 'first-perfect':
      return <Crown size={16} aria-hidden="true" />;
    case 'xp-milestone':
      return <Zap size={16} aria-hidden="true" />;
    case 'combo-milestone':
      return <Flame size={16} aria-hidden="true" />;
    case 'passport-collection':
      return <Compass size={16} aria-hidden="true" />;
    case 'vocab-mastery':
      return <BookOpen size={16} aria-hidden="true" />;
    case 'first-lesson':
    default:
      return <Award size={16} aria-hidden="true" />;
  }
}

export function GamificationCelebrationOverlay({
  event,
  remainingCount = 0,
  reducedMotion,
  soundEnabled,
  onDismiss,
  onDismissAll,
}: GamificationCelebrationOverlayProps) {
  const [prevEventId, setPrevEventId] = useState<string | null>(event?.eventId ?? null);
  const [muted, setMuted] = useState(!soundEnabled);
  const [scenePhase, setScenePhase] = useState<1 | 2>(reducedMotion ? 2 : 1);
  const [displayedStreak, setDisplayedStreak] = useState<number>(
    event?.type === 'daily-streak'
      ? reducedMotion || event.previousStreak >= event.newStreak
        ? event.newStreak
        : event.previousStreak
      : 0,
  );

  const currentEventId = event?.eventId ?? null;
  if (prevEventId !== currentEventId) {
    setPrevEventId(currentEventId);
    setMuted(!soundEnabled);
    setScenePhase(reducedMotion ? 2 : 1);
    if (event?.type === 'daily-streak') {
      setDisplayedStreak(
        reducedMotion || event.previousStreak >= event.newStreak
          ? event.newStreak
          : event.previousStreak,
      );
    }
  }

  // Animate streak counter increment from previousStreak -> newStreak
  useEffect(() => {
    if (!event || event.type !== 'daily-streak') return;
    if (reducedMotion || event.previousStreak >= event.newStreak) return;
    const t = window.setTimeout(() => {
      setDisplayedStreak(event.newStreak);
    }, 420);
    return () => window.clearTimeout(t);
  }, [event, reducedMotion]);

  // 2-stage cinematic transitions for Unit Arrival -> Passport Stamp and Chapter Reveal -> Seal
  useEffect(() => {
    if (!event || reducedMotion) return;
    if (event.type === 'unit-complete') {
      const t = window.setTimeout(() => setScenePhase(2), 1150);
      return () => window.clearTimeout(t);
    }
    if (event.type === 'chapter-complete') {
      const t = window.setTimeout(() => setScenePhase(2), 1500);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [event, reducedMotion]);

  // Auto-dismiss non-blocking combo heart toast and short heart recovery celebrations
  useEffect(() => {
    if (!event) return;
    if (event.type === 'heart-combo-recovery') {
      const t = window.setTimeout(onDismiss, reducedMotion ? 1400 : 2250);
      return () => window.clearTimeout(t);
    }
    if (event.type === 'heart-ad-reward' || event.type === 'heart-free-gift') {
      const t = window.setTimeout(onDismiss, reducedMotion ? 1800 : 3200);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [event, onDismiss, reducedMotion]);

  // Escape key dismissal for modal celebrations
  useEffect(() => {
    if (!event || event.type === 'heart-combo-recovery') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopGamificationAudio();
        onDismiss();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [event, onDismiss]);

  if (!event) return null;

  // 1) Non-blocking 3-in-a-row correct-answer heart recovery banner
  if (event.type === 'heart-combo-recovery') {
    const toast = (
      <div
        key={event.eventId}
        className="gamif-combo-heart-banner"
        role="status"
        aria-live="polite"
        data-testid="combo-heart-recovery-banner"
      >
        <div className="gamif-combo-heart-rimau">
          <ArticulatedRimau pose="celebrate" expression="excited" />
        </div>
        <div style={{ display: 'grid', gap: '2px', textAlign: 'left' }}>
          <strong style={{ fontSize: '0.92rem', lineHeight: 1.2 }}>
            {event.comboCount} in a row! +{event.heartsAdded} Heart
          </strong>
          <span style={{ fontSize: '0.8rem', opacity: 0.92 }}>{event.caption}</span>
        </div>
        <Heart
          size={22}
          fill="currentColor"
          className="gamif-combo-heart-fly"
          aria-hidden="true"
        />
      </div>
    );
    return typeof document !== 'undefined' ? createPortal(toast, document.body) : toast;
  }

  const handleToggleMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (nextMuted) stopGamificationAudio();
  };

  const handleDismiss = () => {
    stopGamificationAudio();
    onDismiss();
  };

  const streakTier =
    event.type === 'daily-streak'
      ? event.milestoneTier ?? getStreakMilestoneTier(event.newStreak)
      : 'daily';
  const streakVisual =
    event.type === 'daily-streak' ? getStreakTierVisual(event.newStreak, streakTier) : null;

  const unitWorld =
    event.type === 'unit-complete' ? getRoadmapWorldForUnit(event.unitOrder) : null;
  const unitStamp =
    event.type === 'unit-complete' ? event.passportStamp ?? unitWorld?.passportStamp : undefined;
  const unitSceneId =
    event.type === 'unit-complete' ? event.sceneId ?? unitWorld?.sceneId ?? 'kl-arrival' : 'kl-arrival';

  const achVisual =
    event.type === 'achievement-unlock' ? getAchievementVisual(event.category) : null;

  const backdropVariant =
    event.type === 'daily-streak'
      ? streakVisual?.backdropClass ?? 'gamif-backdrop--streak'
      : event.type === 'heart-ad-reward' || event.type === 'heart-free-gift'
        ? 'gamif-backdrop--heart'
        : event.type === 'achievement-unlock'
          ? 'gamif-backdrop--achievement'
          : event.type === 'unit-complete'
            ? 'gamif-backdrop--unit'
            : 'gamif-backdrop--chapter';

  const stageCardVariant =
    event.type === 'chapter-complete'
      ? 'gamif-stage-card--cinematic'
      : event.type === 'unit-complete'
        ? 'gamif-stage-card--destination'
        : '';

  const modal = (
    <div
      key={event.eventId}
      className={`gamif-backdrop ${backdropVariant}`}
      role="dialog"
      aria-modal="true"
      aria-label="Celebration"
      data-testid={`gamif-overlay-${event.type}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleDismiss();
      }}
    >
      <div className={`gamif-stage-card ${stageCardVariant}`}>
        {!reducedMotion && (
          <CelebrationParticles
            preset={
              event.type === 'daily-streak'
                ? event.isMilestone
                  ? 'confetti'
                  : 'flame'
                : event.type === 'chapter-complete' || event.type === 'unit-complete'
                  ? 'perfect'
                  : event.type === 'achievement-unlock'
                    ? 'gold'
                    : 'sparkle'
            }
            burstKey={event.eventId.length + scenePhase}
            active
          />
        )}

        <div className="gamif-top-bar">
          {remainingCount > 0 ? (
            <span className="gamif-queue-pill" data-testid="gamif-queue-indicator">
              +{remainingCount} more
            </span>
          ) : (
            <span />
          )}
          <div className="gamif-top-controls-inline">
            <button
              type="button"
              className="gamif-icon-btn"
              onClick={handleToggleMute}
              aria-label={muted ? 'Unmute celebration audio' : 'Mute celebration audio'}
            >
              {muted ? <VolumeX size={18} aria-hidden="true" /> : <Volume2 size={18} aria-hidden="true" />}
            </button>
            <button
              type="button"
              className="gamif-icon-btn"
              onClick={handleDismiss}
              aria-label="Close celebration"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* DAILY STREAK CELEBRATION V3 */}
        {event.type === 'daily-streak' && streakVisual && (
          <div className={`gamif-streak-v3 gamif-streak-tier--${streakTier}`} data-streak-tier={streakTier}>
            <span
              className="gamif-milestone-pill"
              data-testid={event.isMilestone ? 'streak-milestone-badge' : 'streak-tier-badge'}
            >
              {event.isMilestone ? <Crown size={15} aria-hidden="true" /> : <Flame size={15} aria-hidden="true" />}
              {streakVisual.badge}
            </span>

            <div className="gamif-visual-stage gamif-visual-stage--streak">
              <div className="gamif-aura" aria-hidden="true" />
              {/* Layered Animated SVG Streak Flame Backdrop */}
              <svg
                viewBox="0 0 180 180"
                className="gamif-flame-svg"
                style={{ '--flame-scale': streakVisual.flameScale } as CSSProperties}
                aria-hidden="true"
              >
                <defs>
                  <radialGradient id={`flameGrad-${streakTier}`} cx="50%" cy="62%" r="55%">
                    <stop offset="0%" stopColor={streakVisual.flameColors[0]} stopOpacity="0.95" />
                    <stop offset="52%" stopColor={streakVisual.flameColors[1]} stopOpacity="0.72" />
                    <stop offset="100%" stopColor={streakVisual.flameColors[2]} stopOpacity="0" />
                  </radialGradient>
                </defs>
                <path
                  className="gamif-flame-outer"
                  d="M90 12 C112 48, 152 72, 148 118 C144 152, 118 172, 90 172 C62 172, 36 152, 32 118 C28 72, 68 48, 90 12 Z"
                  fill={`url(#flameGrad-${streakTier})`}
                />
                <path
                  className="gamif-flame-inner"
                  d="M90 48 C104 72, 126 88, 122 118 C119 140, 106 154, 90 154 C74 154, 61 140, 58 118 C54 88, 76 72, 90 48 Z"
                  fill={streakVisual.flameColors[0]}
                  opacity="0.55"
                />
              </svg>

              <Star size={20} fill="currentColor" className="gamif-star" style={{ top: 10, left: 22 }} aria-hidden="true" />
              <Star size={16} fill="currentColor" className="gamif-star" style={{ top: 30, right: 18, animationDelay: '0.28s' }} aria-hidden="true" />
              <Star size={14} fill="currentColor" className="gamif-star" style={{ bottom: 22, left: 28, animationDelay: '0.56s' }} aria-hidden="true" />
              {event.isMilestone && (
                <Sparkles size={18} className="gamif-star" style={{ bottom: 26, right: 24, animationDelay: '0.4s' }} aria-hidden="true" />
              )}

              <div className="gamif-rimau-wrap">
                <ArticulatedRimau pose={streakVisual.pose} expression={streakVisual.expression} />
              </div>
            </div>

            <div className="gamif-streak-counter-row" aria-live="polite">
              <Flame size={28} fill="currentColor" className="gamif-flame-icon" aria-hidden="true" />
              <span key={displayedStreak} className="gamif-streak-number">
                {displayedStreak}
              </span>
              <span style={{ fontSize: '0.98rem' }}>
                {displayedStreak === 1 ? 'Day Streak!' : 'Day Streak!'}
              </span>
            </div>

            <h2 className="gamif-title gamif-title--dynamic">{streakVisual.headline}</h2>
            <p className="gamif-caption" role="status">
              “{event.caption}”
            </p>
          </div>
        )}

        {/* ADVERTISEMENT REWARD HEART RECOVERY */}
        {event.type === 'heart-ad-reward' && (
          <>
            <div className="gamif-visual-stage">
              <div className="gamif-aura gamif-aura--heart" aria-hidden="true" />
              <div className="gamif-rimau-wrap">
                <ArticulatedRimau pose="jump-catch" expression="excited" />
              </div>
              <div className="gamif-flying-hearts" aria-hidden="true">
                {Array.from({ length: Math.max(1, event.heartsAdded) }).map((_, i) => (
                  <Heart
                    key={i}
                    size={26}
                    fill="currentColor"
                    className="gamif-flying-heart"
                    style={
                      {
                        '--h-delay': `${0.18 + i * 0.2}s`,
                        '--h-mid-x': `${(i - 1) * 34}px`,
                        '--h-end-x': `${68 + i * 16}px`,
                      } as CSSProperties
                    }
                  />
                ))}
              </div>
            </div>

            <div className="gamif-heart-counter-badge">
              <Heart size={18} fill="currentColor" aria-hidden="true" />
              <span>
                +{event.heartsAdded} {event.heartsAdded === 1 ? 'Heart' : 'Hearts'} · {event.newBalance}/{event.maxHearts}
              </span>
            </div>

            <h2 className="gamif-title">Hearts Restored!</h2>
            <p className="gamif-caption" role="status">
              “{event.caption}”
            </p>
          </>
        )}

        {/* FREE-HEART RECOVERY GIFT */}
        {event.type === 'heart-free-gift' && (
          <>
            <div className="gamif-gift-scene">
              <div className="gamif-aura gamif-aura--heart" aria-hidden="true" />
              <div className="gamif-gift-box" aria-hidden="true">
                <div className="gamif-gift-lid" />
                <div className="gamif-gift-base" />
              </div>
              <div style={{ width: '132px', height: '142px', position: 'relative', zIndex: 2 }}>
                <ArticulatedRimau pose="celebrate" expression="happy" />
              </div>
              <div className="gamif-flying-hearts" aria-hidden="true">
                {Array.from({ length: Math.max(1, event.heartsAdded) }).map((_, i) => (
                  <Heart
                    key={i}
                    size={26}
                    fill="currentColor"
                    className="gamif-flying-heart"
                    style={
                      {
                        '--h-delay': `${0.48 + i * 0.22}s`,
                        '--h-mid-x': `${-26 + i * 32}px`,
                        '--h-end-x': `${64 + i * 14}px`,
                      } as CSSProperties
                    }
                  />
                ))}
              </div>
            </div>

            <div className="gamif-heart-counter-badge">
              <Sparkles size={17} aria-hidden="true" />
              <span>
                +{event.heartsAdded} Free {event.heartsAdded === 1 ? 'Heart' : 'Hearts'} · {event.newBalance}/{event.maxHearts}
              </span>
            </div>

            <h2 className="gamif-title">Free Beta Heart Gift!</h2>
            <p className="gamif-caption" role="status">
              “{event.caption}”
            </p>
          </>
        )}

        {/* UNIT COMPLETION V3 — MALAYSIAN DESTINATION ARRIVAL & PASSPORT STAMPING */}
        {event.type === 'unit-complete' && (
          <div className="gamif-unit-v3" data-testid="unit-destination-celebration">
            <span className="gamif-milestone-pill gamif-pill--emerald">
              <MapPin size={15} aria-hidden="true" />
              Unit {event.unitOrder} Destination Reached
            </span>

            <div className="gamif-destination-stage">
              <div className="gamif-destination-scenery" aria-hidden="true">
                <RoadmapScenery sceneId={unitSceneId} />
              </div>
              <div className="gamif-destination-scrim" aria-hidden="true" />

              <div className={`gamif-destination-actor ${scenePhase === 2 ? 'gamif-destination-actor--arrived' : ''}`}>
                <ArticulatedRimau
                  pose={scenePhase === 2 ? 'leap-cheer' : 'travel-jog'}
                  expression={scenePhase === 2 ? 'celebrating' : 'excited'}
                  withBackpack
                />
              </div>

              {unitStamp && scenePhase === 2 && (
                <div className="gamif-stamp-slam-wrap" data-testid="passport-stamp-slam">
                  <div className="gamif-stamp-shockwave" aria-hidden="true" />
                  <PassportStamp
                    stamp={unitStamp}
                    title={event.courseId === 'ms-to-en' ? unitStamp.titleMs : unitStamp.titleEn}
                    motto={event.courseId === 'ms-to-en' ? unitStamp.mottoMs : unitStamp.mottoEn}
                    earned
                    size="sm"
                  />
                </div>
              )}
            </div>

            <h2 className="gamif-title gamif-title--dynamic">
              {event.destinationName ?? event.unitTitle}
            </h2>
            {event.destinationSubtitle && (
              <p className="gamif-subtitle">{event.destinationSubtitle}</p>
            )}

            <div className="gamif-stat-chips">
              {event.bonusXp > 0 && (
                <span className="gamif-stat-chip gamif-stat-chip--gold">
                  <Zap size={14} aria-hidden="true" />+{event.bonusXp} Bonus XP
                </span>
              )}
              {event.lessonsCompleted !== undefined && event.totalLessons !== undefined && (
                <span className="gamif-stat-chip">
                  <Award size={14} aria-hidden="true" />
                  {event.lessonsCompleted}/{event.totalLessons} Lessons
                </span>
              )}
              {unitStamp && (
                <span className="gamif-stat-chip gamif-stat-chip--emerald">
                  <Compass size={14} aria-hidden="true" />
                  {unitStamp.code}
                </span>
              )}
            </div>

            {event.nextDestinationName && (
              <p className="gamif-next-stop">
                Next stop unlocked: <strong>{event.nextDestinationName}</strong>
              </p>
            )}

            <p className="gamif-caption" role="status">
              “{event.caption}”
            </p>
          </div>
        )}

        {/* CHAPTER COMPLETION V3 — GRAND CINEMATIC & MASTERY SEAL REVEAL */}
        {event.type === 'chapter-complete' && (
          <div className="gamif-chapter-v3" data-testid="chapter-cinematic-celebration">
            <span className="gamif-milestone-pill gamif-pill--gold">
              <Trophy size={15} aria-hidden="true" />
              Chapter {event.chapterOrder} Complete · {event.cefrTarget ?? 'Milestone'}
            </span>

            <div
              className="gamif-chapter-stage"
              style={{ '--chapter-accent': event.accentColor ?? '#059669' } as CSSProperties}
            >
              <div className="gamif-chapter-skyline" aria-hidden="true">
                <RoadmapScenery sceneId={event.chapterOrder % 2 === 1 ? 'kl-arrival' : 'sabah-kinabalu'} />
              </div>
              <div className="gamif-chapter-rays" aria-hidden="true" />

              <div className="gamif-chapter-actor">
                <ArticulatedRimau pose="leap-cheer" expression="celebrating" withBackpack />
              </div>

              {scenePhase === 2 && (
                <div className="gamif-chapter-seal" data-testid="chapter-mastery-seal">
                  <div className="gamif-chapter-seal-ring" aria-hidden="true" />
                  <Crown size={22} className="gamif-chapter-seal-crown" aria-hidden="true" />
                  <span className="gamif-chapter-seal-code">{event.sealCode ?? `MY-CH${event.chapterOrder}`}</span>
                  <span className="gamif-chapter-seal-label">{event.cefrTarget ?? `Chapter ${event.chapterOrder}`}</span>
                </div>
              )}
            </div>

            <h2 className="gamif-title gamif-title--dynamic">{event.chapterTitle}</h2>
            {event.sealTitle && <p className="gamif-subtitle">{event.sealTitle}</p>}

            <div className="gamif-stat-chips">
              {event.unitsCompleted !== undefined && (
                <span className="gamif-stat-chip gamif-stat-chip--emerald">
                  <MapPin size={14} aria-hidden="true" />
                  {event.unitsCompleted} Units Mastered
                </span>
              )}
              {event.lessonsCompleted !== undefined && (
                <span className="gamif-stat-chip">
                  <BookOpen size={14} aria-hidden="true" />
                  {event.lessonsCompleted} Lessons
                </span>
              )}
              {event.totalXp !== undefined && event.totalXp > 0 && (
                <span className="gamif-stat-chip gamif-stat-chip--gold">
                  <Zap size={14} aria-hidden="true" />
                  {event.totalXp} Total XP
                </span>
              )}
            </div>

            <p className="gamif-caption" role="status">
              “{event.caption}”
            </p>

            {event.honestCefrNote && (
              <p className="gamif-cefr-disclaimer">{event.honestCefrNote}</p>
            )}
          </div>
        )}

        {/* ADDITIONAL ACHIEVEMENT UNLOCK V3 */}
        {event.type === 'achievement-unlock' && achVisual && (
          <div className={`gamif-ach-v3 ${achVisual.themeClass}`} data-testid="achievement-unlock-celebration">
            <span className="gamif-milestone-pill">
              <AchievementCategoryIcon category={event.category} />
              {event.badgeLabel}
            </span>

            <div className="gamif-visual-stage">
              <div className="gamif-aura" aria-hidden="true" />
              <Star size={18} fill="currentColor" className="gamif-star" style={{ top: 14, left: 26 }} aria-hidden="true" />
              <Star size={15} fill="currentColor" className="gamif-star" style={{ top: 26, right: 24, animationDelay: '0.3s' }} aria-hidden="true" />
              <div className="gamif-rimau-wrap">
                <ArticulatedRimau
                  pose={achVisual.pose}
                  expression={achVisual.expression}
                  withBackpack={achVisual.withBackpack}
                />
              </div>
              {event.metricValue && (
                <span className="gamif-ach-metric-badge">{event.metricValue}</span>
              )}
            </div>

            <h2 className="gamif-title gamif-title--dynamic">{event.title}</h2>
            <p className="gamif-subtitle">{event.malaySubtitle}</p>
            <p className="gamif-ach-desc">{event.description}</p>
            <p className="gamif-caption" role="status">
              “{event.caption}”
            </p>
          </div>
        )}

        <div className="gamif-footer-actions">
          <button
            type="button"
            className="btn btn-primary btn-lg"
            onClick={handleDismiss}
            style={{ width: '100%', minHeight: '46px' }}
          >
            {remainingCount > 0 ? `Next (${remainingCount} left)` : 'Continue'}
          </button>
          {remainingCount > 0 && onDismissAll && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                stopGamificationAudio();
                onDismissAll();
              }}
              style={{ minHeight: '36px' }}
            >
              Skip remaining
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
}
