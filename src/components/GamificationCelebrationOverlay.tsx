import { Award, Crown, Flame, Heart, Sparkles, Star, Trophy, Volume2, VolumeX, X } from 'lucide-react';
import { useEffect, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import type { GamificationEvent } from '../engine/gamificationCoordinator';
import { stopGamificationAudio } from '../engine/gamificationAudio';
import { ArticulatedRimau } from './ArticulatedRimau';
import { CelebrationParticles } from './CelebrationParticles';
import './GamificationCelebrationOverlay.css';

interface GamificationCelebrationOverlayProps {
  event: GamificationEvent | null;
  reducedMotion: boolean;
  soundEnabled: boolean;
  onDismiss: () => void;
}

function getMilestoneLabel(days: number): string {
  switch (days) {
    case 3:
      return '3-Day Spark Milestone';
    case 7:
      return '7-Day Flame Milestone';
    case 14:
      return '14-Day Fortnight Milestone';
    case 30:
      return '30-Day Champion Milestone';
    case 50:
      return '50-Day Legend Milestone';
    case 100:
      return '100-Day Century Milestone';
    case 365:
      return '365-Day Year of Malay!';
    default:
      return `${days}-Day Milestone`;
  }
}

export function GamificationCelebrationOverlay({
  event,
  reducedMotion,
  soundEnabled,
  onDismiss,
}: GamificationCelebrationOverlayProps) {
  const [prevEventId, setPrevEventId] = useState<string | null>(event?.eventId ?? null);
  const [muted, setMuted] = useState(!soundEnabled);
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
    if (event?.type === 'daily-streak') {
      setDisplayedStreak(
        reducedMotion || event.previousStreak >= event.newStreak
          ? event.newStreak
          : event.previousStreak,
      );
    }
  }

  // Animate streak counter increment from previousStreak -> newStreak via timer callback
  useEffect(() => {
    if (!event || event.type !== 'daily-streak') return;
    if (reducedMotion || event.previousStreak >= event.newStreak) return;
    const t = window.setTimeout(() => {
      setDisplayedStreak(event.newStreak);
    }, 360);
    return () => window.clearTimeout(t);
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

  const backdropVariant =
    event.type === 'daily-streak'
      ? event.isMilestone
        ? 'gamif-backdrop--milestone'
        : 'gamif-backdrop--streak'
      : event.type === 'heart-ad-reward' || event.type === 'heart-free-gift'
        ? 'gamif-backdrop--heart'
        : 'gamif-backdrop--chapter';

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
      <div className="gamif-stage-card">
        {!reducedMotion && (
          <CelebrationParticles
            preset={
              event.type === 'daily-streak'
                ? event.isMilestone
                  ? 'confetti'
                  : 'flame'
                : event.type === 'chapter-complete' || event.type === 'unit-complete'
                  ? 'confetti'
                  : 'sparkle'
            }
            burstKey={event.eventId.length}
            active
          />
        )}

        <div className="gamif-top-controls">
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

        {/* DAILY STREAK CELEBRATION */}
        {event.type === 'daily-streak' && (
          <>
            {event.isMilestone && (
              <span className="gamif-milestone-pill" data-testid="streak-milestone-badge">
                <Crown size={15} aria-hidden="true" />
                {getMilestoneLabel(event.newStreak)}
              </span>
            )}
            <div className="gamif-visual-stage">
              <div className="gamif-aura" aria-hidden="true" />
              <Star size={20} fill="currentColor" className="gamif-star" style={{ top: 14, left: 26 }} aria-hidden="true" />
              <Star size={16} fill="currentColor" className="gamif-star" style={{ top: 34, right: 24, animationDelay: '0.3s' }} aria-hidden="true" />
              <Star size={14} fill="currentColor" className="gamif-star" style={{ bottom: 26, left: 32, animationDelay: '0.6s' }} aria-hidden="true" />
              <div className="gamif-rimau-wrap">
                <ArticulatedRimau
                  pose={event.isMilestone ? 'leap-cheer' : 'celebrate'}
                  expression="celebrating"
                />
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

            <h2 className="gamif-title">
              {event.isMilestone ? 'Incredible Streak Milestone!' : 'Daily Streak Extended!'}
            </h2>
            <p className="gamif-caption" role="status">
              “{event.caption}”
            </p>
          </>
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

        {/* UNIT & CHAPTER COMPLETION */}
        {(event.type === 'unit-complete' || event.type === 'chapter-complete') && (
          <>
            <span className="gamif-milestone-pill">
              {event.type === 'chapter-complete' ? (
                <Trophy size={15} aria-hidden="true" />
              ) : (
                <Award size={15} aria-hidden="true" />
              )}
              {event.type === 'chapter-complete'
                ? `Chapter ${event.chapterOrder} Complete`
                : `Unit ${event.unitOrder} Complete`}
            </span>
            <div className="gamif-visual-stage">
              <div className="gamif-aura" aria-hidden="true" />
              <Star size={20} fill="currentColor" className="gamif-star" style={{ top: 12, left: 24 }} aria-hidden="true" />
              <Star size={18} fill="currentColor" className="gamif-star" style={{ top: 28, right: 20, animationDelay: '0.25s' }} aria-hidden="true" />
              <div className="gamif-rimau-wrap">
                <ArticulatedRimau pose="leap-cheer" expression="celebrating" withBackpack />
              </div>
            </div>
            <h2 className="gamif-title">
              {event.type === 'chapter-complete' ? event.chapterTitle : event.unitTitle}
            </h2>
            {event.type === 'unit-complete' && event.bonusXp > 0 && (
              <div className="gamif-streak-counter-row">
                <Sparkles size={18} aria-hidden="true" />
                <span>+{event.bonusXp} Bonus XP</span>
              </div>
            )}
            <p className="gamif-caption" role="status">
              “{event.caption}”
            </p>
          </>
        )}

        <button
          type="button"
          className="btn btn-primary btn-lg"
          onClick={handleDismiss}
          style={{ width: '100%', minHeight: '46px' }}
        >
          Continue
        </button>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
}
