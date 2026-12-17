import {
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Crown,
  Flame,
  MapPin,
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
import { getLocalizedWorldCopy, getRoadmapWorldForUnit } from '../engine/roadmapWorlds';
import { useFeedback } from '../hooks/useFeedback';
import type { PassportStampRecord } from '../storage/types';
import { AudioButton } from './AudioButton';
import { CelebrationParticles, type ParticlePreset } from './CelebrationParticles';
import { PassportStamp } from './PassportStamp';
import { RimauMascot } from './RimauMascot';
import type { RimauAnimationState } from './rimauStates';
import { RoadmapScenery } from './RoadmapScenery';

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
  completedUnitOrder?: number;
  unitBonusXpAwarded?: number;
  earnedPassportStamp?: PassportStampRecord;
  unlockedNextUnitOrder?: number;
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
  const totalAwardedXp = metrics.xpEarned + (metrics.unitBonusXpAwarded ?? 0);
  const [skipped, setSkipped] = useState(!celebrationsActive);
  const [displayXp, setDisplayXp] = useState(celebrationsActive ? 0 : totalAwardedXp);
  const [showMistakes, setShowMistakes] = useState(false);

  const isMsUi = metrics.courseId === 'ms-to-en';
  const completedWorld =
    metrics.unitCompletedNow && metrics.completedUnitOrder
      ? getRoadmapWorldForUnit(metrics.completedUnitOrder)
      : null;
  const completedWorldCopy = completedWorld
    ? getLocalizedWorldCopy(completedWorld, metrics.courseId)
    : null;
  const nextWorld =
    metrics.unitCompletedNow && metrics.unlockedNextUnitOrder
      ? getRoadmapWorldForUnit(metrics.unlockedNextUnitOrder)
      : null;
  const nextWorldCopy = nextWorld
    ? getLocalizedWorldCopy(nextWorld, metrics.courseId)
    : null;

  // Prioritize first-time unit completion celebration so the destination stamp shines
  const celebrationTier = metrics.unitCompletedNow
    ? 'unit'
    : metrics.isPerfect
      ? 'perfect'
      : metrics.newlyUnlockedAchievements.length > 0
        ? 'achievement'
        : metrics.isNewBestCombo
          ? 'best-combo'
          : metrics.dailyGoalReachedNow
            ? 'daily-goal'
            : 'standard';

  const rimauMood: RimauAnimationState =
    celebrationTier === 'unit'
      ? 'jumping'
      : celebrationTier === 'perfect'
        ? 'perfect'
        : celebrationTier === 'achievement'
          ? 'achievement'
          : celebrationTier === 'best-combo'
            ? 'combo'
            : metrics.streakIncreased
              ? 'streak'
              : 'cheering';

  const particlePreset: ParticlePreset =
    celebrationTier === 'perfect' || celebrationTier === 'unit'
      ? 'perfect'
      : celebrationTier === 'best-combo'
        ? 'gold'
        : 'confetti';

  const headlineBadge =
    celebrationTier === 'unit'
      ? isMsUi
        ? `Unit ${metrics.completedUnitOrder ?? ''} Tamat! Cop Pasport Diperoleh!`
        : `Unit ${metrics.completedUnitOrder ?? ''} Complete · Stamp Earned!`
      : celebrationTier === 'perfect'
        ? 'Perfect Lesson · 100%!'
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
    celebrationTier === 'unit'
      ? isMsUi
        ? `Hebat sekali! Anda telah menguasai ${completedWorldCopy?.destination ?? 'unit ini'} dan menerima cop Pasport Kembara Malaysia!`
        : `Hebat sekali! You mastered ${completedWorldCopy?.destination ?? 'this unit'} and earned your Malaysian Travel Passport stamp!`
      : celebrationTier === 'perfect'
        ? 'Syabas! Every single answer right on the first try — flawless Malaysian flow!'
        : celebrationTier === 'best-combo'
          ? `Terbaik! ${metrics.bestCombo} correct answers in a row — your new personal record!`
          : celebrationTier === 'daily-goal'
            ? 'Bagus! You hit your daily learning goal today!'
            : metrics.scorePercent >= 80
              ? 'Tahniah! Great mastery — your new phrases are ready in Review.'
              : 'Bagus! You finished every exercise — the next stop on your Malaysian roadmap is now unlocked!';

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

    const total = totalAwardedXp;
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
  }, [skipped, celebrationsActive, totalAwardedXp]);

  const effectiveXp = skipped || !celebrationsActive ? totalAwardedXp : displayXp;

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
              setDisplayXp(totalAwardedXp);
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
            celebrationTier === 'perfect' ||
            celebrationTier === 'achievement' ||
            celebrationTier === 'unit'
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

      {/* First-Time Unit Completion Malaysian Passport Stamp & Next Destination Unlock Showcase */}
      {metrics.unitCompletedNow && completedWorld && completedWorldCopy && (
        <div
          className="card unit-celebration-showcase"
          style={{
            position: 'relative',
            zIndex: 5,
            padding: '14px',
            display: 'grid',
            gap: '12px',
            textAlign: 'left',
            background: 'var(--bg-elevated)',
            borderColor: 'var(--brand-gold)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <PassportStamp
              stamp={completedWorld.passportStamp}
              title={completedWorldCopy.stampTitle}
              motto={completedWorldCopy.stampMotto}
              earned
              earnedAt={metrics.earnedPassportStamp?.earnedAt}
              size="lg"
              animateIn={!skipped && celebrationsActive}
            />
            <div style={{ flex: 1, minWidth: '170px', display: 'grid', gap: '4px' }}>
              <span className="badge badge-culture" style={{ justifySelf: 'start' }}>
                <Trophy size={13} aria-hidden="true" />
                <span>+{metrics.unitBonusXpAwarded ?? 50} XP Unit Bonus</span>
              </span>
              <h2 style={{ fontSize: '1.08rem', marginTop: '2px' }}>
                {completedWorldCopy.destination}
              </h2>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                {isMsUi
                  ? 'Cop destinasi baharu telah direkodkan dalam Pasport Kembara Malaysia anda!'
                  : 'Stamped into your Malaysian Travel Passport!'}
              </p>
            </div>
          </div>

          {nextWorld && nextWorldCopy ? (
            <div
              style={{
                borderRadius: 'var(--radius-md)',
                overflow: 'hidden',
                border: '1px solid var(--border-subtle)',
                background: nextWorld.bannerGradientLight,
                color: '#FFFFFF',
                position: 'relative',
              }}
            >
              <div style={{ position: 'absolute', inset: 0, opacity: 0.72, pointerEvents: 'none' }}>
                <RoadmapScenery sceneId={nextWorld.sceneId} />
              </div>
              <div
                style={{
                  position: 'relative',
                  zIndex: 2,
                  padding: '10px 12px',
                  background: 'linear-gradient(90deg, rgba(6,24,18,0.82), rgba(6,24,18,0.45))',
                }}
              >
                <div
                  style={{
                    fontSize: '0.7rem',
                    fontWeight: 800,
                    letterSpacing: '0.05em',
                    textTransform: 'uppercase',
                    color: '#FDE68A',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <MapPin size={12} aria-hidden="true" />
                  <span>
                    {isMsUi
                      ? `Terokai Destinasi Seterusnya · Unit ${nextWorld.unitOrder}`
                      : `Explore Next Destination · Unit ${nextWorld.unitOrder}`}
                  </span>
                </div>
                <div style={{ fontWeight: 800, fontSize: '0.98rem', marginTop: '2px' }}>
                  {nextWorldCopy.destination}
                </div>
                <div style={{ fontSize: '0.78rem', opacity: 0.92 }}>{nextWorldCopy.subtitle}</div>
              </div>
            </div>
          ) : (
            <div
              style={{
                padding: '9px 12px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--brand-primary-soft)',
                color: 'var(--brand-primary-ink)',
                fontWeight: 700,
                fontSize: '0.84rem',
              }}
            >
              {isMsUi
                ? 'Tahniah! Anda telah menamatkan keseluruhan Kembara Asas Malaysia (Unit 1–3)!'
                : 'Tahniah! You completed all 3 Starter Malaysian Adventure destinations!'}
            </div>
          )}
        </div>
      )}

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
                Daily Streak:{' '}
                <strong>
                  {metrics.newStreakCount} day{metrics.newStreakCount === 1 ? '' : 's'}
                </strong>
                !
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
              <span>
                Unit {metrics.completedUnitOrder ?? ''} completed (+{metrics.unitBonusXpAwarded ?? 50} XP
                &amp; Passport Stamp)!
              </span>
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
        {!previewMode && metrics.unitCompletedNow ? (
          <Link to="/learn" className="btn btn-primary btn-lg btn-block">
            <Compass size={18} aria-hidden="true" />
            <span>{isMsUi ? 'Teruskan Kembara Malaysia' : 'Continue Adventure'}</span>
          </Link>
        ) : (
          !previewMode &&
          metrics.nextLesson && (
            <Link
              to={`/lesson/${metrics.courseId}/${metrics.nextLesson.id}`}
              className="btn btn-primary btn-lg btn-block"
              onClick={onStartNextLesson}
            >
              <Sparkles size={17} aria-hidden="true" />
              <span>Continue: {metrics.nextLesson.title}</span>
            </Link>
          )
        )}

        {!previewMode && !metrics.unitCompletedNow ? (
          <Link
            to="/learn"
            className={`btn ${metrics.nextLesson ? 'btn-secondary' : 'btn-primary'} btn-lg btn-block`}
          >
            Continue to Adventure Roadmap
          </Link>
        ) : !previewMode && metrics.nextLesson ? (
          <Link
            to={`/lesson/${metrics.courseId}/${metrics.nextLesson.id}`}
            className="btn btn-secondary btn-lg btn-block"
            onClick={onStartNextLesson}
          >
            <Sparkles size={17} aria-hidden="true" />
            <span>
              {isMsUi
                ? `Mula Sekarang: ${metrics.nextLesson.title}`
                : `Jump into ${metrics.nextLesson.title}`}
            </span>
          </Link>
        ) : (
          previewMode && (
            <button
              type="button"
              className="btn btn-primary btn-lg btn-block"
              onClick={onPracticeAgain}
            >
              Replay Celebration
            </button>
          )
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
