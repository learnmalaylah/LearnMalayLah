import {
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Crown,
  Flame,
  RotateCcw,
  SkipForward,
  Sparkles,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { CourseDirection, Exercise } from '../curriculum/types';
import { ACHIEVEMENTS } from '../engine/achievements';
import { useFeedback } from '../hooks/useFeedback';
import { AudioButton } from './AudioButton';
import { CelebrationParticles, type ParticlePreset } from './CelebrationParticles';
import { RimauMascot } from './RimauMascot';
import type { RimauAnimationState } from './rimauStates';

export interface LessonSummaryMetrics {
  lessonTitle: string;
  courseId: CourseDirection;
  scorePercent: number;
  correctCount: number;
  totalExercises: number;
  xpEarned: number;
  bestCombo: number;
  elapsedSeconds: number;
  newVocabCount: number;
  isPerfect: boolean;
  isNewBestCombo: boolean;
  streakIncreased: boolean;
  newStreakCount: number;
  dailyGoalReachedNow: boolean;
  unitCompletedNow: boolean;
  newlyUnlockedAchievements: string[];
  missedExercises: Exercise[];
  nextLesson?: { id: string; title: string };
}

interface LessonCelebrationSummaryProps {
  metrics: LessonSummaryMetrics;
  onPracticeAgain: () => void;
  onStartNextLesson?: () => void;
  /** Optional override for Feedback Lab preview */
  previewMode?: boolean;
}

function formatDuration(seconds: number): string {
  const safe = Math.max(1, Math.round(seconds));
  if (safe < 60) return `${safe}s`;
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`;
}

export function LessonCelebrationSummary({
  metrics,
  onPracticeAgain,
  onStartNextLesson,
  previewMode = false,
}: LessonCelebrationSummaryProps) {
  const { celebrationsActive, playSfx, vibrate } = useFeedback();
  const [skipped, setSkipped] = useState(!celebrationsActive);
  const [displayXp, setDisplayXp] = useState(celebrationsActive ? 0 : metrics.xpEarned);
  const [showMistakes, setShowMistakes] = useState(false);

  // Determine the distinct celebration tier from real lesson results
  const celebrationTier = metrics.isPerfect
    ? 'perfect'
    : metrics.unitCompletedNow
      ? 'unit'
      : metrics.newlyUnlockedAchievements.length > 0
        ? 'achievement'
        : metrics.isNewBestCombo
          ? 'best-combo'
          : metrics.dailyGoalReachedNow
            ? 'daily-goal'
            : 'standard';

  const rimauMood: RimauAnimationState =
    celebrationTier === 'perfect'
      ? 'perfect'
      : celebrationTier === 'unit'
        ? 'jumping'
        : celebrationTier === 'achievement'
          ? 'achievement'
          : celebrationTier === 'best-combo'
            ? 'combo'
            : metrics.streakIncreased
              ? 'streak'
              : 'cheering';

  const particlePreset: ParticlePreset =
    celebrationTier === 'perfect'
      ? 'perfect'
      : celebrationTier === 'best-combo'
        ? 'gold'
        : 'confetti';

  const headlineBadge =
    celebrationTier === 'perfect'
      ? 'Perfect Lesson · 100%!'
      : celebrationTier === 'unit'
        ? 'Unit Completed!'
        : celebrationTier === 'achievement'
          ? 'New Achievement Unlocked!'
          : celebrationTier === 'best-combo'
            ? `New Personal Best Combo (${metrics.bestCombo}×)!`
            : celebrationTier === 'daily-goal'
              ? 'Daily Goal Reached!'
              : metrics.scorePercent >= 80
                ? 'Lesson Mastered'
                : 'Lesson Completed';

  const rimauSpeech =
    celebrationTier === 'perfect'
      ? 'Syabas! Every single answer right on the first try — flawless Malaysian flow!'
      : celebrationTier === 'unit'
        ? 'Hebat sekali! You finished every playable lesson in this unit!'
        : celebrationTier === 'best-combo'
          ? `Terbaik! ${metrics.bestCombo} correct answers in a row — your new personal record!`
          : celebrationTier === 'daily-goal'
            ? 'Bagus! You hit your daily learning goal today!'
            : metrics.scorePercent >= 80
              ? 'Tahniah! Great mastery — your new phrases are ready in Review.'
              : 'Bagus! You finished every exercise. One more quick round locks in mastery.';

  // Trigger celebratory sound + haptics once on mount
  useEffect(() => {
    if (previewMode) return;
    if (metrics.isPerfect) {
      playSfx('perfectLesson');
      vibrate('lessonComplete');
    } else if (metrics.unitCompletedNow) {
      playSfx('unitComplete');
      vibrate('lessonComplete');
    } else if (metrics.newlyUnlockedAchievements.length > 0) {
      playSfx('achievementUnlocked');
      vibrate('achievement');
    } else {
      playSfx('lessonComplete');
      vibrate('lessonComplete');
    }

    let secondaryTimer: number | undefined;
    if (metrics.streakIncreased) {
      secondaryTimer = window.setTimeout(() => {
        playSfx('streakIncreased');
      }, 650);
    } else if (metrics.isPerfect || metrics.unitCompletedNow) {
      secondaryTimer = window.setTimeout(() => {
        playSfx('tigerCelebrate');
      }, 720);
    }

    return () => {
      if (secondaryTimer !== undefined) {
        window.clearTimeout(secondaryTimer);
      }
    };
    // Intentionally fire once for this completion view
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Smooth animated XP counter with instant Skip option
  useEffect(() => {
    if (skipped || !celebrationsActive) {
      return;
    }

    const total = metrics.xpEarned;
    const durationMs = 780;
    const started = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - started) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayXp(Math.round(total * eased));
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setSkipped(true);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [skipped, celebrationsActive, metrics.xpEarned]);

  const effectiveXp = skipped || !celebrationsActive ? metrics.xpEarned : displayXp;

  return (
    <div
      className={`card-elevated exercise-card summary-celebration-card summary-tier-${celebrationTier} animate-rise`}
      style={{ textAlign: 'center', position: 'relative', overflow: 'hidden' }}
    >
      <CelebrationParticles
        preset={particlePreset}
        burstKey={`${metrics.lessonTitle}-${celebrationTier}`}
        active={!skipped && celebrationsActive}
      />

      {!skipped && celebrationsActive && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', position: 'relative', zIndex: 5 }}>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              setSkipped(true);
              setDisplayXp(metrics.xpEarned);
            }}
            aria-label="Skip celebration animation"
          >
            <SkipForward size={14} aria-hidden="true" />
            <span>Skip</span>
          </button>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'center', position: 'relative', zIndex: 5 }}>
        <RimauMascot
          size="md"
          mood={rimauMood}
          animate={!skipped}
          priority
          speech={rimauSpeech}
        />
      </div>

      <div style={{ position: 'relative', zIndex: 5 }}>
        <span
          className={`badge ${
            celebrationTier === 'perfect' || celebrationTier === 'achievement'
              ? 'badge-culture'
              : 'badge-standard'
          }`}
          style={{ marginBottom: '8px' }}
        >
          {celebrationTier === 'perfect' ? (
            <Crown size={14} aria-hidden="true" />
          ) : celebrationTier === 'unit' ? (
            <Trophy size={14} aria-hidden="true" />
          ) : (
            <Sparkles size={14} aria-hidden="true" />
          )}
          <span>{headlineBadge}</span>
        </span>
        <h1 style={{ fontSize: 'clamp(1.45rem, 4.8vw, 1.75rem)', marginBottom: '4px' }}>
          {metrics.lessonTitle}
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
          {previewMode
            ? 'Interactive completion preview — no progress modified.'
            : `${metrics.newVocabCount} vocabulary phrases synced to your Review queue.`}
        </p>
      </div>

      {/* Real Lesson Metrics Grid */}
      <div className="summary-metrics-grid" style={{ position: 'relative', zIndex: 5 }}>
        <div className="card summary-metric-tile summary-metric-xp">
          <div className="summary-metric-label">
            <Zap size={13} aria-hidden="true" />
            <span>Earned</span>
          </div>
          <div className="summary-metric-value" style={{ color: 'var(--brand-primary-ink)' }}>
            +{effectiveXp} XP
          </div>
        </div>

        <div className="card summary-metric-tile">
          <div className="summary-metric-label">
            <Target size={13} aria-hidden="true" />
            <span>Accuracy</span>
          </div>
          <div className="summary-metric-value">{metrics.scorePercent}%</div>
        </div>

        <div className="card summary-metric-tile">
          <div className="summary-metric-label">
            <CheckCircle2 size={13} aria-hidden="true" />
            <span>Correct</span>
          </div>
          <div className="summary-metric-value">
            {metrics.correctCount}/{metrics.totalExercises}
          </div>
        </div>

        <div className="card summary-metric-tile">
          <div className="summary-metric-label">
            <Flame size={13} aria-hidden="true" />
            <span>Best Combo</span>
          </div>
          <div className="summary-metric-value">{metrics.bestCombo}×</div>
        </div>

        <div className="card summary-metric-tile">
          <div className="summary-metric-label">
            <Clock size={13} aria-hidden="true" />
            <span>Time</span>
          </div>
          <div className="summary-metric-value">{formatDuration(metrics.elapsedSeconds)}</div>
        </div>
      </div>

      {/* Milestone Highlights (Streak, Daily Goal, Personal Best Combo, Unit, Achievements) */}
      {(metrics.streakIncreased ||
        metrics.dailyGoalReachedNow ||
        metrics.isNewBestCombo ||
        metrics.unitCompletedNow ||
        metrics.newlyUnlockedAchievements.length > 0) && (
        <div className="summary-highlights" style={{ position: 'relative', zIndex: 5 }}>
          {metrics.streakIncreased && (
            <div className="summary-highlight-pill summary-pill-streak">
              <Flame size={16} aria-hidden="true" />
              <span>
                Daily Streak: <strong>{metrics.newStreakCount} day{metrics.newStreakCount === 1 ? '' : 's'}</strong>!
              </span>
            </div>
          )}

          {metrics.isNewBestCombo && (
            <div className="summary-highlight-pill summary-pill-combo">
              <Sparkles size={16} aria-hidden="true" />
              <span>
                New Personal Best Combo: <strong>{metrics.bestCombo} in a row</strong>!
              </span>
            </div>
          )}

          {metrics.dailyGoalReachedNow && (
            <div className="summary-highlight-pill summary-pill-goal">
              <Target size={16} aria-hidden="true" />
              <span>Daily learning goal complete!</span>
            </div>
          )}

          {metrics.unitCompletedNow && (
            <div className="summary-highlight-pill summary-pill-unit">
              <Trophy size={16} aria-hidden="true" />
              <span>Unit milestone completed!</span>
            </div>
          )}

          {metrics.newlyUnlockedAchievements.length > 0 && (
            <div className="summary-highlight-pill summary-pill-achievement">
              <Award size={17} aria-hidden="true" />
              <span>
                Unlocked:{' '}
                <strong>
                  {metrics.newlyUnlockedAchievements
                    .map((id) => ACHIEVEMENTS.find((a) => a.id === id)?.title ?? id)
                    .join(', ')}
                </strong>
              </span>
            </div>
          )}
        </div>
      )}

      {/* Optional Review of Mistakes */}
      {metrics.missedExercises.length > 0 && (
        <div className="summary-mistakes-box" style={{ position: 'relative', zIndex: 5 }}>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ width: '100%', justifyContent: 'space-between' }}
            onClick={() => setShowMistakes((v) => !v)}
            aria-expanded={showMistakes}
          >
            <span>
              Review Mistakes ({metrics.missedExercises.length}{' '}
              {metrics.missedExercises.length === 1 ? 'item' : 'items'})
            </span>
            {showMistakes ? (
              <ChevronUp size={16} aria-hidden="true" />
            ) : (
              <ChevronDown size={16} aria-hidden="true" />
            )}
          </button>

          {showMistakes && (
            <div className="summary-mistakes-list">
              {metrics.missedExercises.map((ex) => (
                <div key={ex.id} className="summary-mistake-row">
                  <div style={{ textAlign: 'left', flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      {ex.prompt}
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '0.94rem', marginTop: '2px' }}>
                      {ex.standardAnswer}
                    </div>
                  </div>
                  {ex.audioText && ex.audioLang && (
                    <AudioButton
                      audioId={ex.audioId}
                      text={ex.audioText}
                      lang={ex.audioLang}
                      compact
                      label="Hear"
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Primary Continue Actions */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          marginTop: '6px',
          position: 'relative',
          zIndex: 5,
        }}
      >
        {!previewMode && metrics.nextLesson && (
          <Link
            to={`/lesson/${metrics.courseId}/${metrics.nextLesson.id}`}
            className="btn btn-primary btn-lg btn-block"
            onClick={onStartNextLesson}
          >
            <Sparkles size={17} aria-hidden="true" />
            <span>Continue: {metrics.nextLesson.title}</span>
          </Link>
        )}

        {!previewMode ? (
          <Link
            to="/learn"
            className={`btn ${metrics.nextLesson ? 'btn-secondary' : 'btn-primary'} btn-lg btn-block`}
          >
            Continue to Learn
          </Link>
        ) : (
          <button type="button" className="btn btn-primary btn-lg btn-block" onClick={onPracticeAgain}>
            Replay Celebration
          </button>
        )}

        {!previewMode && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={onPracticeAgain}>
            <RotateCcw size={16} aria-hidden="true" />
            <span>Practice Again</span>
          </button>
        )}
      </div>
    </div>
  );
}
