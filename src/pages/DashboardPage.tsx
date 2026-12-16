import {
  Award,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Flame,
  Lock,
  Play,
  RefreshCw,
  Sparkles,
  Target,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { RimauMascot } from '../components/RimauMascot';
import { useAppState } from '../context/AppStateContext';
import { getCourse, getPlayableLessons } from '../curriculum';
import { ACHIEVEMENTS } from '../engine/achievements';
import { calculateCourseMastery, getDueReviewItems, getLocalDateKey } from '../engine/srs';
import './DashboardPage.css';

export function DashboardPage() {
  const { state, setActiveCourse } = useAppState();
  const activeCourse = getCourse(state.profile.activeCourse);
  const playableLessons = getPlayableLessons(activeCourse.id);
  const dueReviewItems = getDueReviewItems(state.progress.reviewItems, activeCourse.id);

  const todayKey = getLocalDateKey();
  const minutesToday = state.progress.dailyMinutes[todayKey] ?? 0;
  const dailyGoalPct = Math.min(
    100,
    Math.round((minutesToday / state.profile.dailyGoalMinutes) * 100),
  );

  const courseMastery = calculateCourseMastery(
    playableLessons.map((l) => l.id),
    state.progress.lessons,
  );

  // Pick the next unmastered playable lesson as the single dominant CTA
  const nextLesson =
    playableLessons.find((lesson) => {
      const rec = state.progress.lessons[lesson.id];
      return !rec || rec.status !== 'mastered';
    }) ?? playableLessons[0];

  const nextLessonRecord = nextLesson ? state.progress.lessons[nextLesson.id] : undefined;
  const activeUnit =
    activeCourse.units.find((u) => u.lessons.some((l) => l.id === nextLesson?.id)) ??
    activeCourse.units[0];

  return (
    <div className="container-narrow animate-rise dashboard-shell">
      {/* Accessible Course Switcher + Compact Title */}
      <div className="dashboard-top-row">
        <div>
          <h1 style={{ fontSize: 'clamp(1.35rem, 4.5vw, 1.7rem)' }}>
            {activeCourse.id === 'en-to-ms' ? 'Learn Malay' : 'Belajar Bahasa Inggeris'}
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.86rem' }}>
            {activeCourse.subtitle} · {playableLessons.length} lessons
          </p>
        </div>

        <div className="course-switcher" role="group" aria-label="Course direction">
          <button
            type="button"
            id="switch-course-en-ms"
            className={`course-switcher-btn ${activeCourse.id === 'en-to-ms' ? 'active' : ''}`}
            onClick={() => setActiveCourse('en-to-ms')}
          >
            English → Malay
          </button>
          <button
            type="button"
            id="switch-course-ms-en"
            className={`course-switcher-btn ${activeCourse.id === 'ms-to-en' ? 'active' : ''}`}
            onClick={() => setActiveCourse('ms-to-en')}
          >
            Malay → English
          </button>
        </div>
      </div>

      {/* Single Compact Progress Bar */}
      <section className="card compact-progress-bar" aria-label="Learning progress summary">
        <div className="compact-stats-row">
          {state.profile.streakEnabled && (
            <span className="compact-stat-pill" title="Daily streak">
              <Flame size={15} aria-hidden="true" style={{ color: 'var(--accent-hibiscus-ink)' }} />
              <span>{state.progress.streak.current}d</span>
            </span>
          )}
          <span className="compact-stat-pill" title="Total XP">
            <Sparkles size={15} aria-hidden="true" style={{ color: 'var(--brand-gold-ink)' }} />
            <span>{state.progress.xp} XP</span>
          </span>
          <span className="compact-stat-pill" title="Course mastery">
            <Target size={15} aria-hidden="true" style={{ color: 'var(--brand-primary-ink)' }} />
            <span>{courseMastery}%</span>
          </span>
          <span className="compact-stat-pill" title="Today's goal">
            <Clock size={15} aria-hidden="true" style={{ color: 'var(--brand-primary-ink)' }} />
            <span>
              {minutesToday}/{state.profile.dailyGoalMinutes}m
            </span>
          </span>
        </div>
        <div
          className="progress-track"
          style={{ height: '6px' }}
          aria-label={`Daily goal ${dailyGoalPct}% complete`}
        >
          <div className="progress-fill" style={{ width: `${dailyGoalPct}%` }} />
        </div>
      </section>

      {/* Primary Action Card: Continue Next Lesson */}
      {nextLesson && (
        <section className="card-elevated next-lesson-card" aria-label="Next lesson">
          <div className="next-lesson-header">
            <div style={{ minWidth: 0 }}>
              <p className="next-lesson-meta">
                Unit {activeUnit?.order ?? 1} · Lesson {nextLesson.order} · ~
                {nextLesson.estimatedMinutes} min
              </p>
              <h2 className="next-lesson-title">{nextLesson.title}</h2>
              <p className="next-lesson-sub">{nextLesson.objective}</p>
            </div>
            <RimauMascot
              size="sm"
              mood={state.progress.streak.current > 0 ? 'welcome-back' : 'waving'}
              priority
            />
          </div>

          <Link
            to={`/lesson/${activeCourse.id}/${nextLesson.id}`}
            className="btn btn-primary btn-lg btn-block"
            id="continue-learning-cta"
          >
            <Play size={18} aria-hidden="true" />
            <span>
              {nextLessonRecord
                ? `Continue Lesson ${nextLesson.order}`
                : `Start Lesson ${nextLesson.order}`}
            </span>
          </Link>
        </section>
      )}

      {/* Single Slim Review Nudge (only shown when cards are due; no duplicated buttons) */}
      {dueReviewItems.length > 0 && (
        <Link to="/review" className="review-nudge" id="dashboard-review-nudge">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <RefreshCw size={16} aria-hidden="true" />
            <span>
              {dueReviewItems.length} phrase{dueReviewItems.length === 1 ? '' : 's'} ready for quick
              review
            </span>
          </span>
          <ChevronRight size={18} aria-hidden="true" />
        </Link>
      )}

      {/* Visual Vertical Learning Path grouped cleanly by Unit */}
      {activeCourse.units.map((unit) => {
        const unitPlayable = unit.lessons.filter((l) => l.status === 'playable');
        const unitDoneCount = unitPlayable.filter((l) => {
          const rec = state.progress.lessons[l.id];
          return rec && (rec.status === 'completed' || rec.status === 'mastered');
        }).length;
        const isCurrentUnit = activeUnit?.id === unit.id;

        return (
          <details
            key={unit.id}
            className="unit-section"
            open={isCurrentUnit || activeCourse.units.length === 1}
          >
            <summary
              className="unit-banner"
              style={{ listStyle: 'none', cursor: 'pointer' }}
              aria-label={`Unit ${unit.order}: ${unit.title}`}
            >
              <div>
                <p className="unit-banner-kicker">
                  Unit {unit.order} · {unit.stage}
                </p>
                <h2 className="unit-banner-title">{unit.title}</h2>
                <p className="unit-banner-sub">{unit.subtitle}</p>
              </div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <span
                  style={{
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    padding: '4px 10px',
                    borderRadius: 'var(--radius-pill)',
                    background: 'rgba(255, 255, 255, 0.18)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {unitDoneCount}/{unitPlayable.length} done
                </span>
                <ChevronDown size={17} aria-hidden="true" style={{ opacity: 0.9 }} />
              </div>
            </summary>

            <div className="path-track">
              {unit.lessons.map((lesson) => {
                const rec = state.progress.lessons[lesson.id];
                const isPlayable = lesson.status === 'playable';
                const isCurrent = nextLesson?.id === lesson.id;
                const isMastered = rec?.status === 'mastered';
                const isCompleted = rec?.status === 'completed';
                const isMasteryChallenge = lesson.order === 15;

                const circleState = isMastered
                  ? 'mastered'
                  : isCurrent
                    ? 'current'
                    : isCompleted
                      ? 'completed'
                      : '';

                const nodeContent = (
                  <>
                    <span className={`path-node-circle ${circleState}`} aria-hidden="true">
                      {isMastered ? (
                        <Check size={20} strokeWidth={2.6} />
                      ) : !isPlayable ? (
                        <Lock size={17} />
                      ) : isMasteryChallenge ? (
                        <Award size={19} />
                      ) : isCurrent ? (
                        <Play size={18} />
                      ) : (
                        lesson.order
                      )}
                    </span>

                    <div className="path-node-body">
                      <h3 className="path-node-title">{lesson.title}</h3>
                      <div className="path-node-meta">
                        <span>{lesson.subtitle}</span>
                        <span>· ~{lesson.estimatedMinutes} min</span>
                        {isMasteryChallenge && !isMastered && (
                          <span className="badge badge-culture">Challenge</span>
                        )}
                        {isMastered && <span className="badge badge-standard">Mastered</span>}
                        {isCompleted && (
                          <span className="badge badge-conversational">{rec.bestScore}%</span>
                        )}
                        {!isPlayable && <span className="badge badge-neutral">Coming soon</span>}
                      </div>
                    </div>

                    {isPlayable && (
                      <ChevronRight
                        size={19}
                        aria-hidden="true"
                        style={{ color: 'var(--text-muted)', flexShrink: 0 }}
                      />
                    )}
                  </>
                );

                if (isPlayable) {
                  return (
                    <Link
                      key={lesson.id}
                      to={`/lesson/${activeCourse.id}/${lesson.id}`}
                      className={`path-node-card playable ${isCurrent ? 'current' : ''}`}
                    >
                      {nodeContent}
                    </Link>
                  );
                }

                return (
                  <div key={lesson.id} className="path-node-card planned" aria-disabled="true">
                    {nodeContent}
                  </div>
                );
              })}
            </div>
          </details>
        );
      })}

      {/* Secondary Collapsible Achievements & Milestones (tucked cleanly below the path) */}
      <details className="card achievements-drawer">
        <summary className="achievements-summary">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <Award size={18} aria-hidden="true" style={{ color: 'var(--brand-gold-ink)' }} />
            <span>Achievements</span>
            <span className="badge badge-neutral">
              {state.progress.achievements.length}/{ACHIEVEMENTS.length}
            </span>
          </span>
          <ChevronDown size={18} aria-hidden="true" style={{ color: 'var(--text-muted)' }} />
        </summary>

        <div className="achievements-content">
          {ACHIEVEMENTS.map((ach) => {
            const unlocked = state.progress.achievements.includes(ach.id);
            return (
              <div key={ach.id} className={`achievement-item ${unlocked ? '' : 'locked'}`}>
                <span
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '10px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: unlocked ? 'var(--brand-gold-soft)' : 'var(--bg-subtle)',
                    color: unlocked ? 'var(--brand-gold-ink)' : 'var(--text-muted)',
                    flexShrink: 0,
                  }}
                  aria-hidden="true"
                >
                  <Award size={18} />
                </span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{ach.title}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    {ach.description}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </details>
    </div>
  );
}
