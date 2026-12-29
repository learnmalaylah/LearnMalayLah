import {
  Award,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Compass,
  Crown,
  Flame,
  Headphones,
  Lock,
  MapPin,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Stamp,
  Target,
  User,
} from 'lucide-react';
import { Fragment, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { HeartsIndicator } from '../components/HeartsIndicator';
import { PassportStamp } from '../components/PassportStamp';
import { RimauMascot } from '../components/RimauMascot';
import { RoadmapScenery, RoadmapTrailDecor } from '../components/RoadmapScenery';
import { useAppState } from '../context/AppStateContext';
import { useOptionalAuth } from '../context/AuthContext';
import { getCourse, getPlayableLessons } from '../curriculum';
import {
  CEFR_HONEST_DISCLAIMER_EN,
  CEFR_HONEST_DISCLAIMER_MS,
  getLocalizedChapterCopy,
} from '../curriculum/chapters';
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

// Dynamic winding node coordinates in unified SVG space (supports units of ANY length!)
const TRAIL_VIEW_W = 320;
const TRAIL_ROW_H = 112;
const TRAIL_PAD_TOP = 16;

function getStopPoint(index: number, totalInUnit: number) {
  const isFinal = totalInUnit > 0 && index === totalInUnit - 1;
  const xPct = isFinal ? 50 : index % 2 === 0 ? 28 : 72;
  const x = (xPct / 100) * TRAIL_VIEW_W;
  const y = TRAIL_PAD_TOP + index * TRAIL_ROW_H + TRAIL_ROW_H / 2;
  return { x, y, xPct };
}

function buildCurvePath(x1: number, y1: number, x2: number, y2: number): string {
  const midY = (y1 + y2) / 2;
  return `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`;
}

export function DashboardPage() {
  const { state, resolvedTheme, effectiveReducedMotion } = useAppState();
  const auth = useOptionalAuth();
  const isAuthenticated = Boolean(auth?.user);
  const activeCourse = getCourse(state.profile.activeCourse);
  const isMsUi = activeCourse.id === 'ms-to-en';
  const isDark = resolvedTheme === 'dark';
  const playableLessons = getPlayableLessons(activeCourse.id);
  const dueReviewItems = getDueReviewItems(state.progress.reviewItems, activeCourse.id);

  const [lockedNotice, setLockedNotice] = useState<{
    unitId: string;
    lessonStatus: LessonRoadmapStatus;
  } | null>(null);
  const primaryStopRef = useRef<HTMLDivElement | null>(null);

  const progression = computeCourseProgression(activeCourse.id, state.progress, {
    isAuthenticated,
  });
  const [selectedChapterOrder, setSelectedChapterOrder] = useState<number>(
    () => progression.activeChapterOrder,
  );
  const selectedChapterStatus =
    progression.chapters.find((c) => c.chapter.order === selectedChapterOrder) ??
    progression.chapters[0];
  const visibleUnits = selectedChapterStatus?.units ?? progression.units;

  const currentLesson = progression.currentLesson;
  const currentLessonStatus = currentLesson ? progression.lessonsById[currentLesson.id] : null;
  const activeUnitStatus =
    progression.units.find((u) => u.unit.id === progression.activeUnitId) ?? progression.units[0];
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
    primaryStopRef.current?.scrollIntoView({
      behavior: effectiveReducedMotion ? 'auto' : 'smooth',
      block: 'center',
    });
  };

  const handleLockedTap = (unitId: string, lessonStatus: LessonRoadmapStatus) => {
    setLockedNotice((prev) =>
      prev?.lessonStatus.lesson.id === lessonStatus.lesson.id
        ? null
        : { unitId, lessonStatus },
    );
  };

  return (
    <div className="container-narrow animate-rise dashboard-shell">
      {/* Clean Header (Language switching lives in Settings) */}
      <div
        className="dashboard-top-row"
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}
      >
        <div style={{ minWidth: 0 }}>
          <h1 style={{ fontSize: 'clamp(1.35rem, 4.5vw, 1.7rem)' }}>
            {isMsUi ? 'Kembara Bahasa Inggeris' : 'Malaysian Adventure'}
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
            {progression.completedLessonsCount}/{progression.totalPlayableCount}{' '}
            {isMsUi ? 'pelajaran selesai' : 'lessons completed'}
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
          <HeartsIndicator compact />
          <Link
            to="/profile"
            className="btn btn-secondary btn-sm"
            aria-label={isMsUi ? 'Buka profil dan akaun' : 'Open profile and account'}
            title={isMsUi ? 'Profil & Akaun' : 'Profile & Account'}
            id="dashboard-profile-btn"
            style={{ minHeight: '44px', padding: '0 12px', gap: '6px' }}
          >
            <User size={16} aria-hidden="true" />
            <span>{state.profile.username || (isMsUi ? 'Profil' : 'Profile')}</span>
          </Link>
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

      {/* Primary Action Card: Continue Most Recently Studied Destination */}
      {currentLesson && (
        <section className="card-elevated next-lesson-card" aria-label="Next lesson">
          <div className="next-lesson-header">
            <div style={{ minWidth: 0 }}>
              <p className="next-lesson-meta">
                <MapPin size={13} aria-hidden="true" style={{ verticalAlign: '-2px' }} /> Unit{' '}
                {activeUnitStatus?.unit.order ?? 1} · {activeWorldCopy.destination} ·{' '}
                {isMsUi ? 'Pelajaran' : 'Lesson'} {currentLesson.order}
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

      {/* Chapter Selector (5-Chapter A1 -> A2 -> B1 Architecture) */}
      <section className="card card-padded" style={{ marginBottom: '14px', display: 'grid', gap: '10px' }} aria-label="Course chapters">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <h2 style={{ fontSize: '0.96rem', margin: 0 }}>
            {isMsUi ? 'Bab Kursus' : 'Course Chapters'}
          </h2>
          <span className="badge badge-standard" style={{ fontSize: '0.75rem' }}>
            {selectedChapterStatus.chapter.cefrTarget}
          </span>
        </div>

        <div
          role="tablist"
          aria-label={isMsUi ? 'Pilih bab pembelajaran' : 'Select learning chapter'}
          style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '2px' }}
        >
          {progression.chapters.map((chStatus) => {
            const chCopy = getLocalizedChapterCopy(chStatus.chapter, activeCourse.id);
            const isSelected = chStatus.chapter.order === selectedChapterOrder;
            return (
              <button
                key={chStatus.chapter.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                data-chapter-tab={chStatus.chapter.id}
                onClick={() => setSelectedChapterOrder(chStatus.chapter.order)}
                className={`btn btn-sm ${isSelected ? 'btn-primary' : 'btn-secondary'}`}
                style={{
                  minHeight: '44px',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                  gap: '6px',
                  opacity: chStatus.isPublished ? 1 : 0.78,
                }}
              >
                {chStatus.isCompleted ? (
                  <Check size={14} aria-hidden="true" />
                ) : !chStatus.isUnlocked ? (
                  <Lock size={13} aria-hidden="true" />
                ) : null}
                <span>
                  {isMsUi ? `Bab ${chStatus.chapter.order}` : `Ch ${chStatus.chapter.order}`}: {chCopy.title}
                </span>
                <span style={{ fontSize: '0.72rem', opacity: 0.85 }}>
                  {chStatus.isPublished
                    ? `${chStatus.completedUnitsCount}/${chStatus.totalUnitsCount}`
                    : isMsUi
                      ? 'Akan Datang'
                      : 'Soon'}
                </span>
              </button>
            );
          })}
        </div>

        {(() => {
          const copy = getLocalizedChapterCopy(selectedChapterStatus.chapter, activeCourse.id);
          return (
            <div style={{ display: 'grid', gap: '4px' }}>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: 0 }}>
                <strong>
                  {isMsUi ? `Bab ${selectedChapterStatus.chapter.order}` : `Chapter ${selectedChapterStatus.chapter.order}`}:{' '}
                  {copy.title}
                </strong>{' '}
                — {copy.cefrDescriptor}
              </p>
              <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)', margin: 0 }}>
                {copy.disclaimer}
              </p>
            </div>
          );
        })()}
      </section>

      {/* Coming Soon Banner for Chapters 3-5 */}
      {!selectedChapterStatus.isPublished && (
        <section className="card card-padded" style={{ textAlign: 'center', display: 'grid', gap: '10px', justifyItems: 'center', marginBottom: '16px' }} aria-label="Chapter coming soon">
          <span className="badge badge-neutral">
            {isMsUi ? 'Akan Datang' : 'Coming Soon'} · {selectedChapterStatus.chapter.cefrTarget}
          </span>
          <RimauMascot size="sm" mood="thinking" />
          <h2 style={{ fontSize: '1.15rem', margin: 0 }}>
            {getLocalizedChapterCopy(selectedChapterStatus.chapter, activeCourse.id).title}
          </h2>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', maxWidth: '46ch', margin: 0 }}>
            {getLocalizedChapterCopy(selectedChapterStatus.chapter, activeCourse.id).subtitle}
          </p>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setSelectedChapterOrder(progression.activeChapterOrder)}
          >
            {isMsUi ? `Kembali ke Bab ${progression.activeChapterOrder}` : `Back to Chapter ${progression.activeChapterOrder}`}
          </button>
        </section>
      )}

      {/* Locked Chapter Banner (e.g. Chapter 2 before Chapter 1 mastery is completed) */}
      {selectedChapterStatus.isPublished && !selectedChapterStatus.isUnlocked && (
        <section className="card card-padded" style={{ marginBottom: '14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }} aria-label="Chapter locked notice">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
            <Lock size={18} aria-hidden="true" style={{ color: 'var(--brand-gold-ink)', flexShrink: 0 }} />
            <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
              {selectedChapterStatus.requiresAccount
                ? isMsUi
                  ? 'Cipta akaun percuma untuk meneruskan melangkaui Unit 1 dan membuka Bab 2.'
                  : 'Create a free account to progress past Unit 1 and unlock Chapter 2.'
                : isMsUi
                  ? `Lengkapkan Bab ${selectedChapterStatus.requiresPreviousChapter ?? 1} dan cabaran penguasaannya untuk membuka Bab ${selectedChapterStatus.chapter.order}.`
                  : `Complete Chapter ${selectedChapterStatus.requiresPreviousChapter ?? 1} and its mastery challenge to unlock Chapter ${selectedChapterStatus.chapter.order}.`}
            </p>
          </div>
          {selectedChapterStatus.requiresAccount ? (
            <Link to="/auth?mode=register" className="btn btn-primary btn-sm">
              {isMsUi ? 'Cipta Akaun Percuma' : 'Create Free Account'}
            </Link>
          ) : (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setSelectedChapterOrder(selectedChapterStatus.requiresPreviousChapter ?? 1)}
            >
              {isMsUi
                ? `Buka Bab ${selectedChapterStatus.requiresPreviousChapter ?? 1}`
                : `Go to Chapter ${selectedChapterStatus.requiresPreviousChapter ?? 1}`}
            </button>
          )}
        </section>
      )}

      {/* Continuous Connected Malaysian Adventure Roadmap (One Roadmap Per Chapter) */}
      {selectedChapterStatus.isPublished && (
      <section className="adventure-roadmap" aria-label="Malaysian adventure learning roadmap">
        {visibleUnits.map((unitStatus, unitIdx) => {
          const { unit, isCompleted, completedCount, totalPlayableCount, isActiveUnit } = unitStatus;
          const world = getRoadmapWorldForUnit(unit.order);
          const worldCopy = getLocalizedWorldCopy(world, activeCourse.id);
          const stampRecord = state.progress.passportStamps?.[unit.id];
          const unitBannerGradient = isDark ? world.bannerGradientDark : world.bannerGradientLight;
          const unitZoneBg = isDark ? world.zoneBgDark : world.zoneBgLight;

          const unitCount = unitStatus.lessons.length;
          const trailHeight = TRAIL_PAD_TOP * 2 + unitCount * TRAIL_ROW_H;
          const firstPt = getStopPoint(0, unitCount);
          const lastPt = getStopPoint(Math.max(0, unitCount - 1), unitCount);
          const gradId = `trail-grad-${unit.id}`;

          const nextUnitObj = visibleUnits[unitIdx + 1];
          const nextWorld = nextUnitObj ? getRoadmapWorldForUnit(nextUnitObj.unit.order) : null;
          const nextWorldCopy = nextWorld
            ? getLocalizedWorldCopy(nextWorld, activeCourse.id)
            : null;
          const activeLockedInUnit =
            lockedNotice?.unitId === unit.id ? lockedNotice.lessonStatus : null;

          // High-contrast road casing & uncompleted road colors tuned for BOTH light & dark modes
          const casingColor = isDark ? 'rgba(4, 20, 15, 0.86)' : 'rgba(255, 255, 255, 0.92)';
          const pendingTrackBg = isDark ? '#325A4D' : '#CBD5E1';
          const pendingCenterDash = isDark ? '#86D4B8' : '#64748B';

          return (
            <Fragment key={unit.id}>
              <div
                id={`roadmap-unit-${unit.order}`}
                className={`adventure-unit-zone ${isActiveUnit ? 'is-active-unit' : ''} ${
                  isCompleted ? 'completed' : ''
                }`}
                style={{
                  background: unitZoneBg,
                  borderColor: isActiveUnit ? world.passportStamp.palette.borderTint : undefined,
                }}
              >
                {/* Stylized Malaysian Scenery Destination Header */}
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
                        <MapPin size={12} aria-hidden="true" />
                        <span>
                          Unit {unit.order} · {worldCopy.destination}
                        </span>
                      </span>

                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        {isActiveUnit && !isCompleted && (
                          <span className="adventure-active-tag">
                            {isMsUi ? 'Aktif' : 'Active'}
                          </span>
                        )}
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
                    </div>

                    <h2 className="adventure-banner-title">{unit.title}</h2>
                    <p className="adventure-banner-sub">{worldCopy.subtitle}</p>
                    <p className="adventure-banner-focus">{worldCopy.culturalConnection}</p>
                  </div>
                </div>

                {/* Continuous Winding Malaysian Adventure Trail Canvas */}
                <div
                  className="adventure-trail-canvas"
                  style={{ height: `${trailHeight}px` }}
                  data-unit-trail={unit.id}
                >
                  {/* Decorative Malaysian Cultural Scenery Props in Open Spaces */}
                  <RoadmapTrailDecor sceneId={world.sceneId} />

                  {/* Unified Continuous SVG Winding Path (Zero Gaps Between Every Stop) */}
                  <svg
                    className="adventure-continuous-svg"
                    viewBox={`0 0 ${TRAIL_VIEW_W} ${trailHeight}`}
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor={world.trailDoneStart} />
                        <stop offset="100%" stopColor={world.trailDoneEnd} />
                      </linearGradient>
                    </defs>

                    {/* Entry curve connecting header down to Lesson 1 of this unit */}
                    {(() => {
                      const entryD = buildCurvePath(TRAIL_VIEW_W / 2, 0, firstPt.x, firstPt.y);
                      const entryLit = unitStatus.lessons[0]?.isUnlocked;
                      return (
                        <g data-trail-segment="entry">
                          <path
                            d={entryD}
                            fill="none"
                            stroke={casingColor}
                            strokeWidth="15"
                            strokeLinecap="round"
                          />
                          <path
                            d={entryD}
                            fill="none"
                            stroke={entryLit ? `url(#${gradId})` : pendingTrackBg}
                            strokeWidth="8.5"
                            strokeLinecap="round"
                          />
                        </g>
                      );
                    })()}

                    {/* Continuous curved segments directly center-to-center between every stop */}
                    {unitStatus.lessons.slice(0, -1).map((lessonStatus, idx) => {
                      const from = getStopPoint(idx, unitCount);
                      const to = getStopPoint(idx + 1, unitCount);
                      const segD = buildCurvePath(from.x, from.y, to.x, to.y);
                      const isSegDone = lessonStatus.isCompleted;
                      return (
                        <g
                          key={`seg-${lessonStatus.lesson.id}`}
                          data-trail-segment={`${lessonStatus.lesson.id}-next`}
                          data-trail-completed={isSegDone ? 'true' : 'false'}
                        >
                          {/* Outer casing ensures high contrast on both light and dark themes */}
                          <path
                            d={segD}
                            fill="none"
                            stroke={casingColor}
                            strokeWidth="15"
                            strokeLinecap="round"
                          />
                          {/* Base trail body */}
                          <path
                            d={segD}
                            fill="none"
                            stroke={isSegDone ? `url(#${gradId})` : pendingTrackBg}
                            strokeWidth="9"
                            strokeLinecap="round"
                          />
                          {/* Crisp inner dash guide for uncompleted segments or golden sheen for completed */}
                          <path
                            d={segD}
                            fill="none"
                            stroke={isSegDone ? '#FEF3C7' : pendingCenterDash}
                            strokeWidth={isSegDone ? '2.4' : '3'}
                            strokeLinecap="round"
                            strokeDasharray={isSegDone ? '2 10' : '7 9'}
                            opacity={isSegDone ? 0.85 : 0.9}
                          />
                        </g>
                      );
                    })}

                    {/* Exit path connecting final stop smoothly to Unit Stamp Footer & Inter-Unit Bridge */}
                    {(() => {
                      const exitD = `M ${lastPt.x} ${lastPt.y} L ${TRAIL_VIEW_W / 2} ${trailHeight}`;
                      return (
                        <g data-trail-segment="exit">
                          <path
                            d={exitD}
                            fill="none"
                            stroke={casingColor}
                            strokeWidth="15"
                            strokeLinecap="round"
                          />
                          <path
                            d={exitD}
                            fill="none"
                            stroke={isCompleted ? `url(#${gradId})` : pendingTrackBg}
                            strokeWidth="8.5"
                            strokeLinecap="round"
                          />
                          {!isCompleted && (
                            <path
                              d={exitD}
                              fill="none"
                              stroke={pendingCenterDash}
                              strokeWidth="3"
                              strokeLinecap="round"
                              strokeDasharray="6 8"
                              opacity="0.88"
                            />
                          )}
                        </g>
                      );
                    })()}
                  </svg>

                  {/* Interactive Circular Stops Positioned Directly on the Continuous Curve */}
                  {unitStatus.lessons.map((lessonStatus, idx) => {
                    const {
                      lesson,
                      state: nodeState,
                      isUnlocked: nodeUnlocked,
                      isPrimaryCurrent,
                      isUnitCurrent,
                      record,
                    } = lessonStatus;
                    const pt = getStopPoint(idx, unitCount);
                    const isGrammarLesson = lesson.lessonKind === 'grammar';
                    const isListeningLesson = lesson.lessonKind === 'listening';
                    const isMasteryChallenge =
                      lesson.lessonKind === 'mastery' ||
                      lesson.order === progression.totalPlayableCount;
                    const sideLayout =
                      pt.xPct < 45 ? 'label-right' : pt.xPct > 55 ? 'label-left' : 'label-center';

                    const statusLabel =
                      nodeState === 'mastered'
                        ? isMsUi
                          ? 'Dikuasai · Ulang'
                          : 'Mastered · Replay'
                        : nodeState === 'completed'
                          ? isMsUi
                            ? `${record?.bestScore ?? 0}% · Ulang`
                            : `${record?.bestScore ?? 0}% · Replay`
                          : isPrimaryCurrent
                            ? isMsUi
                              ? 'Hentian Utama'
                              : 'Next Up'
                            : isUnitCurrent
                              ? isMsUi
                                ? 'Sedia Dimula'
                                : 'Start Stop'
                              : nodeUnlocked
                                ? isGrammarLesson
                                  ? isMsUi
                                    ? 'Tatabahasa'
                                    : 'Grammar'
                                  : isListeningLesson
                                    ? isMsUi
                                      ? 'Dengar & Belajar'
                                      : 'Listen & Learn'
                                    : isMsUi
                                      ? 'Terbuka'
                                      : 'Ready'
                                : isMsUi
                                  ? 'Terkunci'
                                  : 'Locked';

                    const nodeVisual = (
                      <span
                        className={`adventure-node-disc state-${nodeState} ${
                          isPrimaryCurrent ? 'is-primary-stop' : isUnitCurrent ? 'is-unit-stop' : ''
                        } ${isMasteryChallenge ? 'is-capstone' : ''} ${
                          isGrammarLesson ? 'is-grammar-node' : ''
                        } ${isListeningLesson ? 'is-listening-node' : ''}`}
                        style={
                          (nodeState === 'current' || nodeState === 'mastered') && !isListeningLesson
                            ? ({
                                '--unit-accent': world.accentColor,
                                '--unit-accent-light': world.passportStamp.palette.borderTint,
                              } as React.CSSProperties)
                            : undefined
                        }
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
                          <Lock size={20} />
                        ) : isMasteryChallenge ? (
                          <Award size={23} />
                        ) : isGrammarLesson ? (
                          <BookOpen size={22} />
                        ) : isListeningLesson ? (
                          <Headphones size={22} />
                        ) : (
                          <Play size={21} fill="currentColor" style={{ marginLeft: '2px' }} />
                        )}
                        <span className="node-step-tag">
                          {isGrammarLesson ? 'G' : isListeningLesson ? 'L' : lesson.order}
                        </span>
                      </span>
                    );

                    return (
                      <div
                        key={lesson.id}
                        ref={isPrimaryCurrent ? primaryStopRef : undefined}
                        data-lesson-id={lesson.id}
                        data-lesson-state={nodeState}
                        data-current-lesson={isPrimaryCurrent ? 'true' : undefined}
                        className={`trail-stop-slot ${sideLayout}`}
                        style={{
                          top: `${TRAIL_PAD_TOP + idx * TRAIL_ROW_H}px`,
                          height: `${TRAIL_ROW_H}px`,
                        }}
                      >
                        {/* Circular Node Seated Directly Over Trail Coordinate */}
                        <div
                          className="trail-node-pin"
                          style={{ left: `${pt.xPct}%` }}
                        >
                          {(isPrimaryCurrent || isUnitCurrent) && (
                            <span
                              className={`current-start-pill ${
                                isPrimaryCurrent ? 'primary' : 'secondary'
                              }`}
                              aria-hidden="true"
                            >
                              {isPrimaryCurrent
                                ? isMsUi
                                  ? 'MULA DI SINI'
                                  : 'START LESSON'
                                : isMsUi
                                  ? 'MULA UNIT'
                                  : 'START UNIT'}
                            </span>
                          )}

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
                              aria-expanded={activeLockedInUnit?.lesson.id === lesson.id}
                              aria-label={`Lesson ${lesson.order}: ${lesson.title} — Locked. Complete Lesson ${
                                lessonStatus.prerequisiteLesson?.order ?? lesson.order - 1
                              } first.`}
                              onClick={() => handleLockedTap(unit.id, lessonStatus)}
                            >
                              {nodeVisual}
                            </button>
                          )}

                          {/* Rimau companion stands in the open outer pocket opposite the label card */}
                          {isPrimaryCurrent && (
                            <div
                              className={`roadmap-rimau-companion ${
                                pt.xPct < 45 ? 'rimau-on-left' : 'rimau-on-right'
                              }`}
                              aria-hidden="true"
                            >
                              <RimauMascot size="xs" mood="waving" priority />
                            </div>
                          )}
                        </div>

                        {/* Non-obstructing Lesson Label Card Positioned Away From the Curve */}
                        <div className={`trail-stop-card ${sideLayout}`}>
                          <div className="adventure-stop-title">{lesson.title}</div>
                          <div className="adventure-stop-meta">
                            <span className={`stop-status-tag state-${nodeState}`}>
                              {nodeState === 'mastered' || nodeState === 'completed' ? (
                                <RotateCcw size={10} aria-hidden="true" />
                              ) : !nodeUnlocked ? (
                                <Lock size={10} aria-hidden="true" />
                              ) : (
                                <Sparkles size={10} aria-hidden="true" />
                              )}
                              <span>{statusLabel}</span>
                            </span>
                            <span>~{lesson.estimatedMinutes}m</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Friendly Rimau Tip for the Active Unit */}
                {isActiveUnit && (
                  <div className="roadmap-cultural-strip" role="note">
                    <strong>{isMsUi ? 'Nota Rimau:' : 'Rimau’s Cultural Note:'}</strong>{' '}
                    {worldCopy.rimauFact}
                  </div>
                )}

                {/* Non-shifting Inline Prerequisite or Free-Account Notice When Learner Taps a Locked Stop */}
                {activeLockedInUnit && (
                  <div className="locked-prereq-callout animate-rise" role="status">
                    <div className="locked-prereq-text">
                      <Lock size={15} aria-hidden="true" style={{ flexShrink: 0 }} />
                      <span>
                        {activeLockedInUnit.requiresAccount
                          ? isMsUi
                            ? `Cipta akaun percuma untuk membuka Unit ${unit.order} dan seterusnya. Semua kemajuan Unit 1 anda akan disimpan.`
                            : `Create a free account to unlock Unit ${unit.order} and beyond. All your Unit 1 XP and vocabulary stay saved.`
                          : isMsUi
                            ? `Lengkapkan Pelajaran ${
                                activeLockedInUnit.prerequisiteLesson?.order ??
                                activeLockedInUnit.lesson.order - 1
                              } (${
                                activeLockedInUnit.prerequisiteLesson?.title ?? ''
                              }) dalam Unit ${unit.order} terlebih dahulu untuk membuka hentian ini.`
                            : `Complete Lesson ${
                                activeLockedInUnit.prerequisiteLesson?.order ??
                                activeLockedInUnit.lesson.order - 1
                              } (${
                                activeLockedInUnit.prerequisiteLesson?.title ?? ''
                              }) in Unit ${unit.order} first to unlock this stop.`}
                      </span>
                    </div>
                    {activeLockedInUnit.requiresAccount ? (
                      <Link
                        to={`/auth?mode=register&returnTo=${encodeURIComponent(
                          `/lesson/${activeCourse.id}/${activeLockedInUnit.lesson.id}`,
                        )}`}
                        className="btn btn-primary btn-sm"
                      >
                        <span>{isMsUi ? 'Cipta akaun percuma' : 'Create free account'}</span>
                      </Link>
                    ) : (
                      unitStatus.nextLesson && (
                        <Link
                          to={`/lesson/${activeCourse.id}/${unitStatus.nextLesson.id}`}
                          className="btn btn-primary btn-sm"
                        >
                          <Play size={14} aria-hidden="true" />
                          <span>
                            {isMsUi
                              ? `Pergi ke Pelajaran ${unitStatus.nextLesson.order}`
                              : `Go to Lesson ${unitStatus.nextLesson.order}`}
                          </span>
                        </Link>
                      )
                    )}
                  </div>
                )}

                {/* Colorful Unit Destination Passport Stamp Footer */}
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
                          : `Unit ${unit.order} Stamp: ${worldCopy.stampTitle}`}
                    </div>
                    <div className="unit-stamp-sub">
                      {stampRecord
                        ? isMsUi
                          ? 'Syabas! Destinasi ini telah direkodkan dalam Pasport Kembara anda (+50 XP).'
                          : 'Collected in your Malaysian Travel Passport (+50 XP bonus).'
                        : isMsUi
                          ? `Lengkapkan semua ${totalPlayableCount} hentian dalam Unit ${unit.order} untuk cop berwarna & +50 XP.`
                          : `Complete all ${totalPlayableCount} stops in Unit ${unit.order} to earn this stamp & +50 XP.`}
                    </div>
                  </div>
                </div>
              </div>

              {/* Friendly Rimau Invitation for Guests After Unit 1 */}
              {!isAuthenticated && unit.order === 1 && nextUnitObj?.requiresAccount && (
                <section
                  id="guest-unit2-invite"
                  className="card-elevated card-padded animate-rise"
                  aria-label="Create a free account to continue"
                  style={{
                    display: 'grid',
                    gap: '14px',
                    borderColor: 'var(--brand-primary)',
                    background: 'linear-gradient(155deg, var(--brand-primary-soft) 0%, var(--bg-surface) 100%)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <RimauMascot size="sm" mood="thumbs-up" />
                    <div>
                      <span
                        className="badge badge-formal"
                        style={{ marginBottom: '4px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                      >
                        <Lock size={12} aria-hidden="true" />
                        <span>{isMsUi ? 'Akaun Percuma' : 'Free Account'}</span>
                      </span>
                      <h3 style={{ fontSize: '1.1rem', margin: 0 }}>
                        {isMsUi
                          ? 'Teruskan ke Unit 2 dan seterusnya secara percuma!'
                          : 'Unlock Unit 2 & beyond with a free account!'}
                      </h3>
                    </div>
                  </div>
                  <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                    {isMsUi
                      ? 'Unit 1 percuma sepenuhnya untuk tetamu. Cipta akaun percuma untuk membuka semua unit seterusnya — semua XP, kosa kata dan kemajuan anda kekal tersimpan.'
                      : 'Guests can finish all of Unit 1. Create a free account to unlock Unit 2 and every upcoming unit — all your XP, vocabulary, and progress stay saved.'}
                  </p>
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    <Link
                      to="/auth?mode=register&returnTo=%2Flearn"
                      className="btn btn-primary"
                      id="guest-invite-register-btn"
                    >
                      {isMsUi ? 'Cipta akaun percuma' : 'Create free account'}
                    </Link>
                    <Link
                      to="/auth?mode=signin&returnTo=%2Flearn"
                      className="btn btn-secondary"
                      id="guest-invite-signin-btn"
                    >
                      {isMsUi ? 'Log masuk' : 'Sign in'}
                    </Link>
                  </div>
                </section>
              )}

              {/* Continuous Visual Destination Transition Bridge Between Units */}
              {nextUnitObj && nextWorld && nextWorldCopy && (
                <div
                  className="adventure-unit-bridge"
                  aria-hidden="true"
                  data-unit-bridge={`${unit.order}-to-${nextUnitObj.unit.order}`}
                >
                  <svg className="unit-bridge-svg" viewBox="0 0 120 56" preserveAspectRatio="none">
                    <path
                      d="M 60 0 C 60 22, 60 34, 60 56"
                      fill="none"
                      stroke={casingColor}
                      strokeWidth="14"
                    />
                    <path
                      d="M 60 0 C 60 22, 60 34, 60 56"
                      fill="none"
                      stroke={isCompleted ? world.trailDoneEnd : pendingTrackBg}
                      strokeWidth="8"
                    />
                    <path
                      d="M 60 0 L 60 56"
                      fill="none"
                      stroke={isCompleted ? '#FEF3C7' : pendingCenterDash}
                      strokeWidth="2.6"
                      strokeDasharray="5 7"
                    />
                  </svg>
                  <span
                    className="unit-bridge-signpost"
                    style={{
                      borderColor: nextWorld.passportStamp.palette.borderTint,
                    }}
                  >
                    <Compass size={13} style={{ color: nextWorld.accentColor }} />
                    <span>
                      {isMsUi ? 'Destinasi Seterusnya:' : 'Next Destination:'}{' '}
                      <strong>{nextWorldCopy.destination}</strong>
                    </span>
                  </span>
                </div>
              )}
            </Fragment>
          );
        })}
      </section>
      )}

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

      {/* Integrated Colorful Malaysian Travel Passport Drawer (No Extra Nav Tabs) */}
      <details className="card passport-drawer" id="malaysian-passport-drawer" open>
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
          {/* Chapter-Level Travel Passport Achievements */}
          <div style={{ marginBottom: '14px' }}>
            <h3 style={{ fontSize: '0.88rem', marginBottom: '6px' }}>
              {isMsUi ? 'Cop Penguasaan Bab (Sasaran CEFR)' : 'Chapter Mastery Seals (CEFR Targets)'}
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '8px' }}>
              {progression.chapters.map((chStatus) => {
                const copy = getLocalizedChapterCopy(chStatus.chapter, activeCourse.id);
                return (
                  <div
                    key={chStatus.chapter.id}
                    data-chapter-seal={chStatus.chapter.id}
                    style={{
                      padding: '10px',
                      borderRadius: '10px',
                      border: `1.5px solid ${chStatus.isCompleted ? chStatus.chapter.accentColor : 'var(--border-subtle)'}`,
                      background: chStatus.isCompleted ? 'var(--brand-primary-soft)' : 'var(--bg-subtle)',
                      opacity: chStatus.isPublished ? 1 : 0.72,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                      <span style={{ fontSize: '0.72rem', fontWeight: 700, color: chStatus.chapter.accentColor }}>
                        {chStatus.chapter.passportAchievement.code}
                      </span>
                      <span className="badge badge-neutral" style={{ fontSize: '0.68rem' }}>
                        {chStatus.chapter.cefrTarget}
                      </span>
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '0.82rem' }}>{copy.passportTitle}</div>
                    <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      {chStatus.isCompleted
                        ? isMsUi
                          ? 'Diperoleh!'
                          : 'Earned!'
                        : chStatus.isPublished
                          ? `${chStatus.completedUnitsCount}/${chStatus.totalUnitsCount} ${isMsUi ? 'unit' : 'units'}`
                          : isMsUi
                            ? 'Akan Datang'
                            : 'Coming Soon'}
                    </div>
                  </div>
                );
              })}
            </div>
            <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '6px' }}>
              {isMsUi ? CEFR_HONEST_DISCLAIMER_MS : CEFR_HONEST_DISCLAIMER_EN}
            </p>
          </div>

          <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '12px' }}>
            {isMsUi
              ? 'Lengkapkan semua hentian dalam mana-mana unit untuk membuka cop destinasi berwarna.'
              : 'Complete all stops inside any unit to collect its colorful LearnMalayLah travel stamp locally.'}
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
