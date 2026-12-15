import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Flame,
  Lock,
  Play,
  RefreshCw,
  Sparkles,
  Target,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ProvisionalBadge } from '../components/RegisterBadge';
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
  const dailyGoalPct = Math.min(100, Math.round((minutesToday / state.profile.dailyGoalMinutes) * 100));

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

  return (
    <div className="container animate-rise">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '14px',
          flexWrap: 'wrap',
          marginBottom: '20px',
        }}
      >
        <div>
          <h1 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.1rem)', marginBottom: '4px' }}>
            {activeCourse.id === 'en-to-ms' ? 'Learning Path' : 'Laluan Pembelajaran'}
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
            {activeCourse.subtitle}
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

      {/* Dominant Focus Card: Continue Learning */}
      {nextLesson && (
        <section className="card-elevated dashboard-hero" style={{ marginBottom: '22px' }}>
          <div className="dashboard-hero-top">
            <div style={{ maxWidth: '60ch' }}>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
                <span className="badge badge-standard">{activeCourse.level}</span>
                <ProvisionalBadge status={nextLesson.reviewStatus} />
              </div>
              <h2 style={{ fontSize: 'clamp(1.35rem, 2.4vw, 1.75rem)', marginBottom: '8px' }}>
                {nextLessonRecord ? 'Continue: ' : 'Up next: '}
                {nextLesson.title}
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.96rem', marginBottom: '16px' }}>
                {nextLesson.objective}
              </p>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                <Link
                  to={`/lesson/${activeCourse.id}/${nextLesson.id}`}
                  className="btn btn-primary btn-lg"
                  id="continue-learning-cta"
                >
                  <Play size={18} aria-hidden="true" />
                  <span>{nextLessonRecord ? 'Practice Again' : 'Continue Learning'}</span>
                </Link>
                {dueReviewItems.length > 0 && (
                  <Link to="/review" className="btn btn-gold">
                    <RefreshCw size={17} aria-hidden="true" />
                    <span>Review {dueReviewItems.length} Due Cards</span>
                  </Link>
                )}
              </div>
            </div>

            <RimauMascot size="md" />
          </div>
        </section>
      )}

      {/* Compact Mastery & Gamification Metrics */}
      <section className="metrics-strip" aria-label="Learning progress summary" style={{ marginBottom: '24px' }}>
        <div className="card metric-tile">
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--brand-primary-ink)' }}>
            <Target size={16} aria-hidden="true" />
            <span className="metric-label">Course Mastery</span>
          </div>
          <span className="metric-value">{courseMastery}%</span>
        </div>

        <div className="card metric-tile">
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--brand-gold-ink)' }}>
            <Sparkles size={16} aria-hidden="true" />
            <span className="metric-label">Total XP</span>
          </div>
          <span className="metric-value">{state.progress.xp} XP</span>
        </div>

        <div className="card metric-tile">
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--accent-hibiscus-ink)' }}>
            <Flame size={16} aria-hidden="true" />
            <span className="metric-label">
              {state.profile.streakEnabled ? 'Daily Streak' : 'Streak Paused'}
            </span>
          </div>
          <span className="metric-value">
            {state.progress.streak.current} {state.progress.streak.current === 1 ? 'day' : 'days'}
          </span>
        </div>

        <div className="card metric-tile">
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--brand-primary-ink)' }}>
            <Clock size={16} aria-hidden="true" />
            <span className="metric-label">Today&apos;s Goal</span>
          </div>
          <span className="metric-value">
            {minutesToday}/{state.profile.dailyGoalMinutes}m
          </span>
          <div className="progress-track" style={{ height: '6px', marginTop: '4px' }}>
            <div className="progress-fill" style={{ width: `${dailyGoalPct}%` }} />
          </div>
        </div>
      </section>

      <div className="dashboard-grid">
        {/* Structured Unit & Lesson Path */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {activeCourse.units.map((unit) => (
            <div key={unit.id} className="card unit-card">
              <div>
                <span className="badge badge-neutral" style={{ marginBottom: '8px' }}>
                  Unit {unit.order} · {unit.stage}
                </span>
                <h2 style={{ fontSize: '1.35rem', marginBottom: '4px' }}>{unit.title}</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>{unit.subtitle}</p>
              </div>

              <div className="lesson-list">
                {unit.lessons.map((lesson) => {
                  const rec = state.progress.lessons[lesson.id];
                  const isPlayable = lesson.status === 'playable';

                  return (
                    <article
                      key={lesson.id}
                      className={`lesson-row ${isPlayable ? 'playable' : 'planned'}`}
                    >
                      <div className="lesson-row-header">
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
                            <span style={{ fontWeight: 700, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                              Lesson {lesson.order} · ~{lesson.estimatedMinutes} min
                            </span>
                            {rec?.status === 'mastered' && (
                              <span className="badge badge-standard">
                                <CheckCircle2 size={13} aria-hidden="true" />
                                Mastered ({rec.bestScore}%)
                              </span>
                            )}
                            {rec && rec.status === 'completed' && (
                              <span className="badge badge-conversational">
                                Completed ({rec.bestScore}%)
                              </span>
                            )}
                            {!isPlayable && (
                              <span className="badge badge-neutral">
                                <Lock size={12} aria-hidden="true" />
                                Coming in Milestone 4
                              </span>
                            )}
                          </div>
                          <h3 style={{ fontSize: '1.12rem', marginBottom: '3px' }}>{lesson.title}</h3>
                          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                            {lesson.subtitle}
                          </p>
                        </div>

                        {isPlayable ? (
                          <Link
                            to={`/lesson/${activeCourse.id}/${lesson.id}`}
                            className={`btn btn-sm ${rec ? 'btn-secondary' : 'btn-primary'}`}
                          >
                            <span>{rec ? 'Retry' : 'Start'}</span>
                            <ArrowRight size={15} aria-hidden="true" />
                          </Link>
                        ) : (
                          <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                            Planned
                          </span>
                        )}
                      </div>

                      <div className="lesson-register-preview">
                        <div>
                          <strong style={{ color: 'var(--reg-standard-ink)', fontSize: '0.78rem' }}>
                            STANDARD:
                          </strong>{' '}
                          <span>{lesson.registerFocus.standardForm}</span>
                        </div>
                        <div>
                          <strong style={{ color: 'var(--reg-conv-ink)', fontSize: '0.78rem' }}>
                            EVERYDAY:
                          </strong>{' '}
                          <span>{lesson.registerFocus.conversationalForm}</span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          ))}
        </section>

        {/* Supportive Side Column: Review & Gentle Achievements */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div className="card card-padded">
            <h2 style={{ fontSize: '1.15rem', marginBottom: '6px' }}>Spaced Review Queue</h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '14px' }}>
              {dueReviewItems.length > 0
                ? `You have ${dueReviewItems.length} phrase${dueReviewItems.length === 1 ? '' : 's'} ready for active recall.`
                : 'Complete a lesson to add phrases to your personalized spaced-repetition queue.'}
            </p>
            <Link to="/review" className="btn btn-secondary btn-sm">
              <RefreshCw size={15} aria-hidden="true" />
              <span>{dueReviewItems.length > 0 ? 'Start Review Session' : 'Open Review'}</span>
            </Link>
          </div>

          <div className="card card-padded">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '12px',
              }}
            >
              <h2 style={{ fontSize: '1.15rem' }}>Achievements</h2>
              <span className="badge badge-neutral">
                {state.progress.achievements.length}/{ACHIEVEMENTS.length}
              </span>
            </div>

            <div className="achievements-grid">
              {ACHIEVEMENTS.map((ach) => {
                const unlocked = state.progress.achievements.includes(ach.id);
                return (
                  <div
                    key={ach.id}
                    className={`achievement-item ${unlocked ? '' : 'locked'}`}
                  >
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
                      <div style={{ fontSize: '0.77rem', color: 'var(--text-secondary)' }}>
                        {ach.description}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
