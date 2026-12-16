import {
  Award,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Compass,
  Crown,
  Flame,
  Lock,
  MapPin,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Stamp,
  Target,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { PassportStamp } from '../components/PassportStamp';
import { RimauMascot } from '../components/RimauMascot';
import { RoadmapScenery } from '../components/RoadmapScenery';
import { useAppState } from '../context/AppStateContext';
import { getCourse, getPlayableLessons } from '../curriculum';
import { ACHIEVEMENTS } from '../engine/achievements';
import { computeCourseProgression, type LessonRoadmapStatus } from '../engine/progression';
import {
  ACTIVE_ROADMAP_WORLDS,
  FUTURE_MALAYSIAN_DESTINATIONS,
  getLocalizedWorldCopy,
  getRoadmapWorldForUnit,
} from '../engine/roadmapWorlds';
import { calculateCourseMastery, getDueReviewItems, getLocalDateKey } from '../engine/srs';
import './DashboardPage.css';

// Winding horizontal offsets (%) for the 5 stops in each unit (safe from 320px to desktop)
const NODE_OFFSETS = [0, 18, -18, 16, 0] as const;

export function DashboardPage() {
  const { state, setActiveCourse, resolvedTheme, effectiveReducedMotion } = useAppState();
  const activeCourse = getCourse(state.profile.activeCourse);
  const isMsUi = activeCourse.id === 'ms-to-en';
  const playableLessons = getPlayableLessons(activeCourse.id);
  const dueReviewItems = getDueReviewItems(state.progress.reviewItems, activeCourse.id);

  const [lockedNoticeId, setLockedNoticeId] = useState<string | null>(null);
  const currentNodeRef = useRef<HTMLDivElement | null>(null);

  const progression = computeCourseProgression(activeCourse.id, state.progress);
  const currentLesson = progression.currentLesson;
  const currentLessonStatus = currentLesson ? progression.lessonsById[currentLesson.id] : null;
  const activeUnitStatus =
    progression.units.find((u) => u.unit.id === currentLessonStatus?.unit.id) ??
    progression.units[0];
  const activeWorld = getRoadmapWorldForUnit(activeUnitStatus?.unit.order ?? 1);
  const activeWorldCopy = getLocalizedWorldCopy(activeWorld, activeCourse.id);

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

  const earnedCourseStamps = activeCourse.units.filter(
    (u) => Boolean(state.progress.passportStamps?.[u.id]),
  );

  const scrollToCurrentStop = () => {
    currentNodeRef.current?.scrollIntoView({
      behavior: effectiveReducedMotion ? 'auto' : 'smooth',
      block: 'center',
    });
  };

  const handleLockedTap = (lessonStatus: LessonRoadmapStatus) => {
    setLockedNoticeId((prev) =>
      prev === lessonStatus.lesson.id ? null : lessonStatus.lesson.id,
    );
  };

  return (
    <div className="container-narrow animate-rise dashboard-shell">
      {/* Compact Header & Course Switcher */}
      <div className="dashboard-top-row">
        <div>
          <h1 style={{ fontSize: 'clamp(1.35rem, 4.5vw, 1.7rem)' }}>
            {isMsUi ? 'Kembara Bahasa Inggeris' : 'Malaysian Adventure'}
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.86rem' }}>
            {activeCourse.subtitle} · {progression.completedLessonsCount}/
            {progression.totalPlayableCount} {isMsUi ? 'selesai' : 'stops completed'}
          </p>
        </div>

        <div className="course-switcher" role="group" aria-label="Course direction">
          <button
            type="button"
            id="switch-course-en-ms"
            className={`course-switcher-btn ${activeCourse.id === 'en-to-ms' ? 'active' : ''}`}
            onClick={() => {
              setLockedNoticeId(null);
              setActiveCourse('en-to-ms');
            }}
          >
            English → Malay
          </button>
          <button
            type="button"
            id="switch-course-ms-en"
            className={`course-switcher-btn ${activeCourse.id === 'ms-to-en' ? 'active' : ''}`}
            onClick={() => {
              setLockedNoticeId(null);
              setActiveCourse('ms-to-en');
            }}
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
          <span className="compact-stat-pill" title="Passport stamps collected">
            <Stamp size={15} aria-hidden="true" style={{ color: 'var(--brand-primary-ink)' }} />
            <span>
              {earnedCourseStamps.length}/{activeCourse.units.length}
            </span>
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

      {/* Primary Action Card: Continue Current Destination */}
      {currentLesson && (
        <section className="card-elevated next-lesson-card" aria-label="Next lesson">
          <div className="next-lesson-header">
            <div style={{ minWidth: 0 }}>
              <p className="next-lesson-meta">
                <MapPin size={13} aria-hidden="true" style={{ verticalAlign: '-2px' }} />{' '}
                {activeWorldCopy.destination} · {isMsUi ? 'Pelajaran' : 'Lesson'}{' '}
                {currentLesson.order} · ~{currentLesson.estimatedMinutes} min
              </p>
              <h2 className="next-lesson-title">{currentLesson.title}</h2>
              <p className="next-lesson-sub">{currentLesson.objective}</p>
            </div>
            <RimauMascot
              size="sm"
              mood={state.progress.streak.current > 0 ? 'welcome-back' : 'waving'}
              priority
            />
          </div>

          <div className="next-lesson-actions">
            <Link
              to={`/lesson/${activeCourse.id}/${currentLesson.id}`}
              className="btn btn-primary btn-lg"
              style={{ flex: 1 }}
              id="continue-learning-cta"
            >
              <Play size={18} aria-hidden="true" />
              <span>
                {currentLessonStatus?.isCompleted
                  ? isMsUi
                    ? `Ulang Pelajaran ${currentLesson.order}`
                    : `Practice Lesson ${currentLesson.order}`
                  : isMsUi
                    ? `Mula Pelajaran ${currentLesson.order}`
                    : `Start Lesson ${currentLesson.order}`}
              </span>
            </Link>
            <button
              type="button"
              className="btn btn-secondary btn-sm locate-stop-btn"
              onClick={scrollToCurrentStop}
              title={isMsUi ? 'Pergi ke hentian semasa' : 'Jump to current stop on map'}
              aria-label={isMsUi ? 'Pergi ke hentian semasa' : 'Jump to current stop on roadmap'}
            >
              <Compass size={16} aria-hidden="true" />
              <span>{isMsUi ? 'Peta' : 'Locate'}</span>
            </button>
          </div>
        </section>
      )}

      {/* Slim Review Nudge (only shown when cards are due) */}
      {dueReviewItems.length > 0 && (
        <Link to="/review" className="review-nudge" id="dashboard-review-nudge">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <RefreshCw size={16} aria-hidden="true" />
            <span>
              {dueReviewItems.length}{' '}
              {isMsUi
                ? 'frasa sedia untuk ulang kaji pantas'
                : `phrase${dueReviewItems.length === 1 ? '' : 's'} ready for quick review`}
            </span>
          </span>
          <ChevronRight size={18} aria-hidden="true" />
        </Link>
      )}

      {/* Stylized Malaysian Adventure Roadmap (Units 1–3) */}
      <section className="adventure-roadmap" aria-label="Malaysian adventure learning roadmap">
        {progression.units.map((unitStatus) => {
          const { unit, isUnlocked, isCompleted, completedCount, totalPlayableCount } = unitStatus;
          const world = getRoadmapWorldForUnit(unit.order);
          const worldCopy = getLocalizedWorldCopy(world, activeCourse.id);
          const stampRecord = state.progress.passportStamps?.[unit.id];
          const unitBannerGradient =
            resolvedTheme === 'dark' ? world.bannerGradientDark : world.bannerGradientLight;
          const unitZoneTint =
            resolvedTheme === 'dark' ? world.zoneTintDark : world.zoneTintLight;

          return (
            <div
              key={unit.id}
              id={`roadmap-unit-${unit.order}`}
              className={`adventure-unit-zone ${isUnlocked ? 'unlocked' : 'locked'} ${
                isCompleted ? 'completed' : ''
              }`}
              style={{ background: unitZoneTint }}
            >
              {/* Stylized Malaysian Scenery Destination Banner */}
              <div
                className="adventure-unit-banner"
                style={{ background: unitBannerGradient }}
              >
                <div className="adventure-banner-scenery">
                  <RoadmapScenery sceneId={world.sceneId} />
                </div>

                <div className="adventure-banner-content">
                  <div className="adventure-banner-top">
                    <span className="adventure-unit-pill">
                      {isUnlocked ? (
                        <MapPin size={12} aria-hidden="true" />
                      ) : (
                        <Lock size={12} aria-hidden="true" />
                      )}
                      <span>
                        Unit {unit.order} · {worldCopy.destination}
                      </span>
                    </span>

                    <span
                      className={`adventure-progress-chip ${isCompleted ? 'done' : ''}`}
                      aria-label={`${completedCount} of ${totalPlayableCount} lessons completed`}
                    >
                      {isCompleted ? (
                        <>
                          <Check size={13} strokeWidth={3} aria-hidden="true" />
                          <span>{isMsUi ? 'Tamat' : 'Stamped'}</span>
                        </>
                      ) : (
                        <span>
                          {completedCount}/{totalPlayableCount}
                        </span>
                      )}
                    </span>
                  </div>

                  <h2 className="adventure-banner-title">{unit.title}</h2>
                  <p className="adventure-banner-sub">{worldCopy.subtitle}</p>
                  <p className="adventure-banner-focus">{worldCopy.culturalConnection}</p>
                </div>
              </div>

              {/* Locked Unit Prerequisite Strip */}
              {!isUnlocked && unitStatus.prerequisiteUnit && (
                <div className="unit-locked-banner" role="note">
                  <Lock size={15} aria-hidden="true" style={{ flexShrink: 0 }} />
                  <span>
                    {isMsUi
                      ? `Lengkapkan semua ${unitStatus.prerequisiteUnit.lessons.length} pelajaran dalam Unit ${unitStatus.prerequisiteUnit.order} untuk membuka destinasi ini.`
                      : `Complete all ${unitStatus.prerequisiteUnit.lessons.length} stops in Unit ${unitStatus.prerequisiteUnit.order} to unlock this Malaysian destination.`}
                  </span>
                </div>
              )}

              {/* Winding Vertical Trail of Circular Interactive Lesson Nodes */}
              <div className="adventure-trail">
                {unitStatus.lessons.map((lessonStatus, idx) => {
                  const { lesson, state: nodeState, isUnlocked: nodeUnlocked, isCurrent, record } =
                    lessonStatus;
                  const offsetPct = NODE_OFFSETS[idx % NODE_OFFSETS.length];
                  const nextOffsetPct =
                    idx + 1 < unitStatus.lessons.length
                      ? NODE_OFFSETS[(idx + 1) % NODE_OFFSETS.length]
                      : null;
                  const isMasteryChallenge = lesson.order === 15;
                  const showLockedNotice = lockedNoticeId === lesson.id;

                  const statusLabel =
                    nodeState === 'mastered'
                      ? isMsUi
                        ? 'Dikuasai · Ulang'
                        : 'Mastered · Replay'
                      : nodeState === 'completed'
                        ? isMsUi
                          ? `${record?.bestScore ?? 0}% · Ulang`
                          : `${record?.bestScore ?? 0}% · Replay`
                        : nodeState === 'current'
                          ? isMsUi
                            ? 'Hentian Semasa'
                            : 'Current Stop'
                          : nodeState === 'unlocked'
                            ? isMsUi
                              ? 'Terbuka'
                              : 'Ready'
                            : isMsUi
                              ? 'Terkunci'
                              : 'Locked';

                  const nodeVisual = (
                    <span
                      className={`adventure-node-disc state-${nodeState} ${
                        isCurrent ? 'is-current-stop' : ''
                      } ${isMasteryChallenge ? 'is-capstone' : ''}`}
                      aria-hidden="true"
                    >
                      {nodeState === 'mastered' ? (
                        <>
                          <Check size={24} strokeWidth={3} />
                          <span className="node-crown-pip">
                            <Crown size={12} />
                          </span>
                        </>
                      ) : nodeState === 'completed' ? (
                        <Check size={24} strokeWidth={3} />
                      ) : !nodeUnlocked ? (
                        <Lock size={21} />
                      ) : isMasteryChallenge ? (
                        <Award size={24} />
                      ) : (
                        <Play size={22} fill="currentColor" style={{ marginLeft: '2px' }} />
                      )}
                      <span className="node-step-tag">{lesson.order}</span>
                    </span>
                  );

                  return (
                    <div
                      key={lesson.id}
                      ref={isCurrent ? currentNodeRef : undefined}
                      data-lesson-id={lesson.id}
                      data-lesson-state={nodeState}
                      data-current-lesson={isCurrent ? 'true' : undefined}
                      className={`adventure-stop-row ${isCurrent ? 'has-rimau' : ''}`}
                    >
                      {/* Winding SVG curved path segment connecting this node to the next */}
                      {nextOffsetPct !== null && (
                        <svg
                          className="adventure-trail-connector"
                          viewBox="0 0 200 72"
                          preserveAspectRatio="none"
                          aria-hidden="true"
                        >
                          <path
                            d={`M ${100 + offsetPct * 2} 8 C ${100 + offsetPct * 2} 38, ${
                              100 + nextOffsetPct * 2
                            } 34, ${100 + nextOffsetPct * 2} 66`}
                            fill="none"
                            stroke={
                              lessonStatus.isCompleted
                                ? 'var(--brand-primary)'
                                : 'var(--border-strong)'
                            }
                            strokeWidth="4.5"
                            strokeLinecap="round"
                            strokeDasharray={lessonStatus.isCompleted ? 'none' : '7 7'}
                            opacity={lessonStatus.isCompleted ? 0.72 : 0.45}
                          />
                        </svg>
                      )}

                      <div
                        className="adventure-stop-anchor"
                        style={{ transform: `translateX(${offsetPct}%)` }}
                      >
                        {isCurrent && (
                          <span className="current-start-pill" aria-hidden="true">
                            {isMsUi ? 'MULA DI SINI' : 'START LESSON'}
                          </span>
                        )}

                        <div className="adventure-node-cluster">
                          {nodeUnlocked ? (
                            <Link
                              to={`/lesson/${activeCourse.id}/${lesson.id}`}
                              className={`adventure-node-btn state-${nodeState}`}
                              aria-label={`Lesson ${lesson.order}: ${lesson.title} — ${statusLabel}`}
                            >
                              {nodeVisual}
                            </Link>
                          ) : (
                            <button
                              type="button"
                              className="adventure-node-btn state-locked"
                              aria-disabled="true"
                              aria-expanded={showLockedNotice}
                              aria-label={`Lesson ${lesson.order}: ${lesson.title} — Locked. Complete Lesson ${
                                lessonStatus.prerequisiteLesson?.order ?? lesson.order - 1
                              } first.`}
                              onClick={() => handleLockedTap(lessonStatus)}
                            >
                              {nodeVisual}
                            </button>
                          )}

                          {/* Rimau adventure companion beside the current lesson node */}
                          {isCurrent && (
                            <div className="roadmap-rimau-companion" aria-hidden="true">
                              <RimauMascot size="xs" mood="waving" priority />
                            </div>
                          )}
                        </div>

                        {/* Crisp readable stop label */}
                        <div className="adventure-stop-caption">
                          <div className="adventure-stop-title">{lesson.title}</div>
                          <div className="adventure-stop-meta">
                            <span className={`stop-status-tag state-${nodeState}`}>
                              {nodeState === 'mastered' || nodeState === 'completed' ? (
                                <RotateCcw size={11} aria-hidden="true" />
                              ) : !nodeUnlocked ? (
                                <Lock size={11} aria-hidden="true" />
                              ) : (
                                <Sparkles size={11} aria-hidden="true" />
                              )}
                              <span>{statusLabel}</span>
                            </span>
                            <span>~{lesson.estimatedMinutes}m</span>
                          </div>
                        </div>
                      </div>

                      {/* Friendly Malaysian cultural fact from Rimau at the current stop */}
                      {isCurrent && (
                        <div className="roadmap-cultural-note" role="note">
                          <strong>{isMsUi ? 'Nota Rimau:' : 'Rimau’s Tip:'}</strong>{' '}
                          {worldCopy.rimauFact}
                        </div>
                      )}

                      {/* Inline Prerequisite Explanation when learner taps a locked node */}
                      {!nodeUnlocked && showLockedNotice && (
                        <div className="locked-prereq-callout animate-rise" role="status">
                          <div className="locked-prereq-text">
                            <Lock size={15} aria-hidden="true" style={{ flexShrink: 0 }} />
                            <span>
                              {isMsUi
                                ? `Lengkapkan Pelajaran ${
                                    lessonStatus.prerequisiteLesson?.order ?? lesson.order - 1
                                  } (${
                                    lessonStatus.prerequisiteLesson?.title ?? ''
                                  }) terlebih dahulu untuk membuka hentian ini.`
                                : `Complete Lesson ${
                                    lessonStatus.prerequisiteLesson?.order ?? lesson.order - 1
                                  } (${
                                    lessonStatus.prerequisiteLesson?.title ?? ''
                                  }) first to unlock this stop.`}
                            </span>
                          </div>
                          {currentLesson && (
                            <Link
                              to={`/lesson/${activeCourse.id}/${currentLesson.id}`}
                              className="btn btn-primary btn-sm"
                            >
                              <Play size={14} aria-hidden="true" />
                              <span>
                                {isMsUi
                                  ? `Pergi ke Pelajaran ${currentLesson.order}`
                                  : `Go to Lesson ${currentLesson.order}`}
                              </span>
                            </Link>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Unit Destination Passport Stamp Footer */}
              <div className="adventure-unit-footer">
                <PassportStamp
                  stamp={world.passportStamp}
                  title={worldCopy.stampTitle}
                  motto={worldCopy.stampMotto}
                  earned={Boolean(stampRecord)}
                  earnedAt={stampRecord?.earnedAt}
                  size="sm"
                />
                <div style={{ minWidth: 0 }}>
                  <div className="unit-stamp-heading">
                    {stampRecord
                      ? isMsUi
                        ? `Cop Pasport Diperoleh: ${worldCopy.stampTitle}`
                        : `Passport Stamp Earned: ${worldCopy.stampTitle}`
                      : isMsUi
                        ? `Ganjaran Unit ${unit.order}: Cop ${worldCopy.stampTitle}`
                        : `Unit ${unit.order} Reward: ${worldCopy.stampTitle} Stamp`}
                  </div>
                  <div className="unit-stamp-sub">
                    {stampRecord
                      ? isMsUi
                        ? 'Syabas! Destinasi ini telah direkodkan dalam Pasport Malaysia anda.'
                        : 'Collected in your Malaysian Travel Passport (+50 XP bonus).'
                      : isMsUi
                        ? `Lengkapkan semua ${totalPlayableCount} hentian untuk +50 XP & cop pasport.`
                        : `Finish all ${totalPlayableCount} stops to earn +50 XP & unlock your stamp.`}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Extensible Horizon: Upcoming Malaysian Regional Worlds (Preview Only) */}
      <section className="card future-worlds-card" aria-label="Upcoming Malaysian destinations">
        <div className="future-worlds-header">
          <div>
            <h2 style={{ fontSize: '1.04rem' }}>
              {isMsUi ? 'Destinasi Malaysia Akan Datang' : 'More of Malaysia Coming Next'}
            </h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              {isMsUi
                ? 'Wilayah baharu sedang dirancang untuk laluan pengembaraan seterusnya.'
                : 'Future adventure worlds planned as the curriculum expands.'}
            </p>
          </div>
          <span className="badge badge-neutral">6 {isMsUi ? 'wilayah' : 'regions'}</span>
        </div>

        <div className="future-worlds-grid">
          {FUTURE_MALAYSIAN_DESTINATIONS.map((dest) => (
            <div key={dest.id} className="future-world-chip">
              <span
                className="future-world-dot"
                style={{ background: dest.accentColor }}
                aria-hidden="true"
              />
              <div style={{ minWidth: 0 }}>
                <div className="future-world-name">
                  {isMsUi ? dest.malayName : dest.name}
                </div>
                <div className="future-world-teaser">
                  {isMsUi ? dest.teaserMs : dest.teaserEn}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Integrated Malaysian Travel Passport Collection (No Extra Nav Tabs) */}
      <details className="card passport-drawer" id="malaysian-passport-drawer">
        <summary className="achievements-summary">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <Stamp size={18} aria-hidden="true" style={{ color: 'var(--brand-primary-ink)' }} />
            <span>{isMsUi ? 'Pasport Kembara Malaysia' : 'Malaysian Travel Passport'}</span>
            <span className="badge badge-standard">
              {earnedCourseStamps.length}/{activeCourse.units.length}{' '}
              {isMsUi ? 'cop' : 'stamps'}
            </span>
          </span>
          <ChevronDown size={18} aria-hidden="true" style={{ color: 'var(--text-muted)' }} />
        </summary>

        <div className="passport-drawer-body">
          <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '12px' }}>
            {isMsUi
              ? 'Lengkapkan setiap unit untuk mengumpul cop destinasi Malaysia tempatan anda.'
              : 'Complete each unit to collect official LearnMalayLah destination stamps saved locally on this device.'}
          </p>
          <div className="passport-stamps-grid">
            {activeCourse.units.map((unit) => {
              const world =
                ACTIVE_ROADMAP_WORLDS.find((w) => w.unitOrder === unit.order) ??
                ACTIVE_ROADMAP_WORLDS[0];
              const copy = getLocalizedWorldCopy(world, activeCourse.id);
              const rec = state.progress.passportStamps?.[unit.id];
              return (
                <PassportStamp
                  key={unit.id}
                  stamp={world.passportStamp}
                  title={copy.stampTitle}
                  motto={copy.stampMotto}
                  earned={Boolean(rec)}
                  earnedAt={rec?.earnedAt}
                  size="md"
                />
              );
            })}
          </div>
        </div>
      </details>

      {/* Secondary Collapsible Achievements Drawer */}
      <details className="card achievements-drawer">
        <summary className="achievements-summary">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <Award size={18} aria-hidden="true" style={{ color: 'var(--brand-gold-ink)' }} />
            <span>{isMsUi ? 'Pencapaian' : 'Achievements'}</span>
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
