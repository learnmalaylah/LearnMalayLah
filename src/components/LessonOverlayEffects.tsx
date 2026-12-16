import { Check, Flame, Sparkles, Zap } from 'lucide-react';
import { useEffect, useState, type CSSProperties } from 'react';
import {
  DEFAULT_CELEBRATION_TIMINGS,
  getComboOverlayDurationMs,
  type CelebrationTimingConfig,
} from '../engine/celebrationConfig';
import type { ComboMilestoneConfig } from '../engine/combo';
import { useFeedback } from '../hooks/useFeedback';
import { CelebrationParticles, type ParticlePreset } from './CelebrationParticles';
import { RimauMascot } from './RimauMascot';
import type { RimauAnimationState } from './rimauStates';
import './LessonOverlayEffects.css';

export interface LessonOverlayEvent {
  /** Monotonic key so a new answer cleanly replaces any prior overlay without stacking */
  id: number;
  kind: 'correct' | 'incorrect' | 'milestone';
  xpDelta?: number;
  milestone?: ComboMilestoneConfig | null;
  particlePreset?: ParticlePreset | null;
  rimauMood?: RimauAnimationState | null;
  rimauSpeech?: string;
}

interface LessonOverlayEffectsProps {
  event: LessonOverlayEvent | null;
  timings?: CelebrationTimingConfig;
}

interface ActiveFlags {
  eventId: number;
  showCheck: boolean;
  showXp: boolean;
  showMilestone: boolean;
  showRimau: boolean;
}

/**
 * Renders lightweight, auto-dismissing, non-blocking celebration overlays
 * (pointer-events: none) so exercise layouts never shift or force scrolling.
 */
export function LessonOverlayEffects({
  event,
  timings = DEFAULT_CELEBRATION_TIMINGS,
}: LessonOverlayEffectsProps) {
  const { celebrationsActive, animationsActive, effectiveReducedMotion } = useFeedback();
  const [expired, setExpired] = useState<ActiveFlags>({
    eventId: -1,
    showCheck: false,
    showXp: false,
    showMilestone: false,
    showRimau: false,
  });

  const milestoneDuration = event?.milestone
    ? getComboOverlayDurationMs(event.milestone.threshold, timings)
    : timings.combo3Ms;

  const rimauDuration = event?.milestone
    ? Math.min(2000, Math.max(timings.rimauPeekMs, milestoneDuration))
    : timings.rimauPeekMs;

  useEffect(() => {
    if (!event) return;
    const timers: number[] = [];

    const checkDur = effectiveReducedMotion ? 260 : timings.checkmarkMs;
    const xpDur = effectiveReducedMotion ? 520 : timings.floatingXpMs;
    const msDur = effectiveReducedMotion ? 750 : milestoneDuration;
    const rimauDur = effectiveReducedMotion ? 750 : rimauDuration;

    if (event.kind === 'correct' || event.kind === 'milestone') {
      timers.push(
        window.setTimeout(() => {
          setExpired((prev) =>
            prev.eventId === event.id
              ? { ...prev, showCheck: true }
              : { eventId: event.id, showCheck: true, showXp: false, showMilestone: false, showRimau: false },
          );
        }, checkDur),
      );
    }

    if (event.xpDelta && event.xpDelta > 0) {
      timers.push(
        window.setTimeout(() => {
          setExpired((prev) =>
            prev.eventId === event.id
              ? { ...prev, showXp: true }
              : { eventId: event.id, showCheck: false, showXp: true, showMilestone: false, showRimau: false },
          );
        }, xpDur),
      );
    }

    if (event.milestone) {
      timers.push(
        window.setTimeout(() => {
          setExpired((prev) =>
            prev.eventId === event.id
              ? { ...prev, showMilestone: true }
              : { eventId: event.id, showCheck: false, showXp: false, showMilestone: true, showRimau: false },
          );
        }, msDur),
      );
    }

    if (event.rimauMood) {
      timers.push(
        window.setTimeout(() => {
          setExpired((prev) =>
            prev.eventId === event.id
              ? { ...prev, showRimau: true }
              : { eventId: event.id, showCheck: false, showXp: false, showMilestone: false, showRimau: true },
          );
        }, rimauDur),
      );
    }

    return () => {
      for (const t of timers) {
        window.clearTimeout(t);
      }
    };
  }, [event, timings, milestoneDuration, rimauDuration, effectiveReducedMotion]);

  if (!event) return null;

  const isSameExpired = expired.eventId === event.id;
  const checkAlive =
    celebrationsActive &&
    (event.kind === 'correct' || event.kind === 'milestone') &&
    !(isSameExpired && expired.showCheck);
  const xpAlive = Boolean(event.xpDelta && event.xpDelta > 0) && !(isSameExpired && expired.showXp);
  const milestoneAlive = Boolean(event.milestone) && !(isSameExpired && expired.showMilestone);
  const rimauAlive =
    Boolean(event.rimauMood) &&
    (animationsActive || event.kind === 'incorrect' || Boolean(event.milestone)) &&
    !(isSameExpired && expired.showRimau);

  if (!checkAlive && !xpAlive && !milestoneAlive && !rimauAlive && !event.particlePreset) {
    return null;
  }

  return (
    <div className="lesson-overlay-stage" aria-hidden="true" data-overlay-event={event.id}>
      {event.particlePreset && celebrationsActive && (
        <CelebrationParticles preset={event.particlePreset} burstKey={event.id} active />
      )}

      {milestoneAlive && event.milestone && (
        <div
          key={`toast-${event.id}`}
          className={`overlay-milestone-toast tier-${event.milestone.tier}`}
          style={{ '--ov-dur': `${milestoneDuration}ms` } as CSSProperties}
        >
          {event.milestone.tier === 'flame' || event.milestone.tier === 'tiger' ? (
            <Flame size={17} aria-hidden="true" style={{ flexShrink: 0 }} />
          ) : (
            <Sparkles size={17} aria-hidden="true" style={{ flexShrink: 0 }} />
          )}
          <div>
            <div className="overlay-milestone-title">{event.milestone.malayTitle}</div>
            <div className="overlay-milestone-sub">{event.milestone.englishSubtitle}</div>
          </div>
        </div>
      )}

      {xpAlive && event.xpDelta && (
        <div
          key={`xp-${event.id}`}
          className="overlay-floating-xp"
          style={{ '--xp-dur': `${timings.floatingXpMs}ms` } as CSSProperties}
        >
          <Zap size={13} aria-hidden="true" />
          <span>+{event.xpDelta} XP</span>
        </div>
      )}

      {checkAlive && (
        <div
          key={`chk-${event.id}`}
          className="overlay-checkmark-pop"
          style={{ '--check-dur': `${timings.checkmarkMs}ms` } as CSSProperties}
        >
          <Check size={32} strokeWidth={3.2} aria-hidden="true" />
        </div>
      )}

      {rimauAlive && event.rimauMood && (
        <div
          key={`rimau-${event.id}`}
          className="overlay-rimau-peek"
          style={{ '--rimau-dur': `${rimauDuration}ms` } as CSSProperties}
        >
          {event.rimauSpeech && <div className="overlay-rimau-bubble">{event.rimauSpeech}</div>}
          <RimauMascot size="xs" mood={event.rimauMood} animationKey={`ov-m-${event.id}`} />
        </div>
      )}
    </div>
  );
}
