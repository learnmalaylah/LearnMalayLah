import { ArrowLeft, ArrowRight, CheckCircle2, Compass, Info, RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AudioButton } from '../components/AudioButton';
import { BrandLogo } from '../components/BrandLogo';
import { RimauMascot } from '../components/RimauMascot';
import { useAppState } from '../context/AppStateContext';
import { useOptionalAuth } from '../context/AuthContext';
import type { CourseDirection } from '../curriculum/types';
import {
  buildPlacementQuestions,
  evaluatePlacementAssessment,
  PLACEMENT_HONEST_DISCLAIMER_EN,
  PLACEMENT_HONEST_DISCLAIMER_MS,
  type PlacementSkill,
} from '../engine/placementAssessment';

const SKILL_LABEL_EN: Record<PlacementSkill, string> = {
  vocabulary: 'Vocabulary',
  grammar: 'Grammar',
  reading: 'Reading',
  listening: 'Listening',
};

const SKILL_LABEL_MS: Record<PlacementSkill, string> = {
  vocabulary: 'Kosa Kata',
  grammar: 'Tatabahasa',
  reading: 'Bacaan',
  listening: 'Pendengaran',
};

export function PlacementPage() {
  const { state, savePlacementRecommendation, updateProfile } = useAppState();
  const auth = useOptionalAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const paramCourse = searchParams.get('course');
  const courseId: CourseDirection =
    paramCourse === 'en-to-ms' || paramCourse === 'ms-to-en'
      ? paramCourse
      : state.profile.activeCourse;
  const fromOnboarding = searchParams.get('from') === 'onboarding';
  const isMsUi = courseId === 'ms-to-en';
  const isAuthenticated = Boolean(auth?.user);

  const questions = useMemo(() => buildPlacementQuestions(courseId), [courseId]);
  const [started, setStarted] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [finished, setFinished] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const currentQuestion = questions[currentIndex];
  const selectedOptionId = currentQuestion ? answers[currentQuestion.id] : undefined;

  const result = useMemo(
    () => (finished ? evaluatePlacementAssessment(courseId, questions, answers) : null),
    [finished, courseId, questions, answers],
  );

  const handleSelectOption = (optionId: string) => {
    if (!currentQuestion) return;
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optionId }));
  };

  const handleNext = () => {
    setShowTranscript(false);
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((i) => i + 1);
      return;
    }
    const evalResult = evaluatePlacementAssessment(courseId, questions, answers);
    // Record recommendation only (zero XP, zero completed lessons, zero stamps/seals).
    // Only signed-in learners can opt-in to applying a Unit 2+ starting override below.
    savePlacementRecommendation(
      {
        courseId,
        recommendedUnitOrder: evalResult.recommendedUnitOrder,
        scorePercent: evalResult.scorePercent,
        totalQuestions: evalResult.totalQuestions,
        correctAnswers: evalResult.correctAnswers,
        takenAt: Date.now(),
      },
      false,
    );
    setFinished(true);
  };

  const handleApplyAndContinue = (applyUnlock: boolean) => {
    if (!result) return;
    if (fromOnboarding) {
      updateProfile({ activeCourse: courseId, onboardingCompleted: true });
    }
    if (applyUnlock && isAuthenticated && result.recommendedUnitOrder > 1) {
      savePlacementRecommendation(
        {
          courseId,
          recommendedUnitOrder: result.recommendedUnitOrder,
          scorePercent: result.scorePercent,
          totalQuestions: result.totalQuestions,
          correctAnswers: result.correctAnswers,
          takenAt: Date.now(),
        },
        true,
      );
      setSavedNotice(
        isMsUi
          ? `Unit ${result.recommendedUnitOrder} dibuka sebagai cadangan permulaan anda.`
          : `Unit ${result.recommendedUnitOrder} is now ready as your recommended starting point.`,
      );
    }
    navigate('/learn');
  };

  const handleRetake = () => {
    setAnswers({});
    setCurrentIndex(0);
    setFinished(false);
    setShowTranscript(false);
    setSavedNotice(null);
    setStarted(true);
  };

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg-canvas)' }}>
      <header
        style={{
          paddingBlock: '12px',
          borderBottom: '1px solid var(--border-subtle)',
          background: 'var(--bg-surface)',
        }}
      >
        <div
          className="container-narrow"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}
        >
          <div className="brand-lockup">
            <BrandLogo size={30} />
            <span>LearnMalayLah</span>
          </div>
          <Link
            to={fromOnboarding ? '/onboarding' : '/profile'}
            className="btn btn-ghost btn-sm"
            style={{ minHeight: '40px' }}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span>{isMsUi ? 'Kembali' : 'Back'}</span>
          </Link>
        </div>
      </header>

      <main className="container-narrow animate-rise" style={{ paddingBlock: '20px', display: 'grid', gap: '16px' }}>
        {!started && !finished && (
          <section className="card-elevated card-padded" style={{ display: 'grid', gap: '14px', textAlign: 'center' }}>
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <RimauMascot size="md" mood="curious" priority />
            </div>
            <div style={{ display: 'grid', gap: '6px' }}>
              <span className="badge badge-neutral" style={{ justifySelf: 'center' }}>
                <Compass size={14} aria-hidden="true" />
                <span>{isMsUi ? 'Semakan Penempatan Pilihan' : 'Optional Placement Check'}</span>
              </span>
              <h1 style={{ fontSize: 'clamp(1.35rem, 4.5vw, 1.75rem)', margin: 0 }}>
                {isMsUi ? 'Cari unit permulaan terbaik anda' : 'Find your best starting unit'}
              </h1>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', maxWidth: '46ch', margin: '0 auto' }}>
                {isMsUi
                  ? `Jawab ${questions.length} soalan ringkas (kosa kata, tatabahasa, bacaan, dan pendengaran) daripada kurikulum sedia ada.`
                  : `Answer ${questions.length} short questions (vocabulary, grammar, reading, and listening) drawn directly from the existing curriculum.`}
              </p>
            </div>

            <div
              role="note"
              style={{
                textAlign: 'left',
                padding: '12px 14px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-muted)',
                fontSize: '0.82rem',
                color: 'var(--text-secondary)',
                display: 'flex',
                gap: '10px',
                alignItems: 'flex-start',
              }}
            >
              <Info size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
              <span>{isMsUi ? PLACEMENT_HONEST_DISCLAIMER_MS : PLACEMENT_HONEST_DISCLAIMER_EN}</span>
            </div>

            <div style={{ display: 'grid', gap: '8px' }}>
              <button
                type="button"
                id="placement-start-btn"
                className="btn btn-primary btn-lg btn-block"
                onClick={() => setStarted(true)}
              >
                <span>{isMsUi ? 'Mula Semakan (~2 min)' : 'Start Placement Check (~2 min)'}</span>
                <ArrowRight size={18} aria-hidden="true" />
              </button>
              <Link
                to={fromOnboarding ? '/onboarding' : '/learn'}
                className="btn btn-ghost btn-block"
                style={{ minHeight: '44px' }}
              >
                {isMsUi ? 'Langkau dan mula dari Unit 1' : 'Skip and start at Unit 1'}
              </Link>
            </div>
          </section>
        )}

        {started && !finished && currentQuestion && (
          <section className="card-elevated card-padded" style={{ display: 'grid', gap: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
              <span className="badge badge-formal">
                {isMsUi ? SKILL_LABEL_MS[currentQuestion.skill] : SKILL_LABEL_EN[currentQuestion.skill]}
              </span>
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                {currentIndex + 1} / {questions.length}
              </span>
            </div>

            <div
              className="progress-track"
              role="progressbar"
              aria-valuenow={currentIndex + 1}
              aria-valuemin={1}
              aria-valuemax={questions.length}
              aria-label="Placement check progress"
            >
              <div
                className="progress-fill"
                style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
              />
            </div>

            {currentQuestion.passage && (
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-muted)',
                  border: '1px solid var(--border-subtle)',
                  fontSize: '0.94rem',
                  lineHeight: 1.55,
                }}
              >
                {currentQuestion.passage}
              </div>
            )}

            {currentQuestion.audioText && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <AudioButton
                  audioId={currentQuestion.audioId}
                  text={currentQuestion.audioText}
                  lang={currentQuestion.audioLang ?? (courseId === 'en-to-ms' ? 'ms-MY' : 'en-US')}
                  showSlow
                  label={isMsUi ? 'Dengar audio' : 'Play audio'}
                />
                {currentQuestion.transcript && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setShowTranscript((v) => !v)}
                    style={{ minHeight: '40px' }}
                  >
                    {showTranscript
                      ? isMsUi
                        ? 'Sembunyi transkrip'
                        : 'Hide transcript'
                      : isMsUi
                        ? 'Tunjuk transkrip'
                        : 'Show transcript'}
                  </button>
                )}
              </div>
            )}

            {showTranscript && currentQuestion.transcript && (
              <p
                style={{
                  margin: 0,
                  padding: '8px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-muted)',
                  fontSize: '0.88rem',
                  color: 'var(--text-secondary)',
                }}
              >
                “{currentQuestion.transcript}”
              </p>
            )}

            <h1 style={{ fontSize: '1.15rem', margin: 0 }}>{currentQuestion.prompt}</h1>

            {(currentQuestion.sentenceBefore || currentQuestion.sentenceAfter) && (
              <p
                style={{
                  margin: 0,
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-muted)',
                  fontWeight: 600,
                }}
              >
                {currentQuestion.sentenceBefore} <span style={{ textDecoration: 'underline' }}>____</span>{' '}
                {currentQuestion.sentenceAfter}
              </p>
            )}

            <div style={{ display: 'grid', gap: '10px' }} role="radiogroup" aria-label="Placement answer choices">
              {currentQuestion.options.map((opt, idx) => {
                const isSelected = selectedOptionId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    className={`option-tile ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => handleSelectOption(opt.id)}
                    style={{ padding: '14px', minHeight: '48px' }}
                  >
                    <span className="option-tile-key" aria-hidden="true">
                      {idx + 1}
                    </span>
                    <span style={{ flex: 1, textAlign: 'left', fontWeight: 600 }}>{opt.label}</span>
                    {isSelected && (
                      <CheckCircle2 size={18} style={{ color: 'var(--brand-primary)' }} aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', marginTop: '4px' }}>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={currentIndex === 0}
                onClick={() => {
                  setShowTranscript(false);
                  setCurrentIndex((i) => Math.max(0, i - 1));
                }}
              >
                <ArrowLeft size={16} aria-hidden="true" />
                <span>{isMsUi ? 'Sebelum' : 'Previous'}</span>
              </button>
              <button
                type="button"
                id="placement-next-btn"
                className="btn btn-primary"
                disabled={!selectedOptionId}
                onClick={handleNext}
              >
                <span>
                  {currentIndex + 1 === questions.length
                    ? isMsUi
                      ? 'Lihat Cadangan'
                      : 'See Recommendation'
                    : isMsUi
                      ? 'Seterusnya'
                      : 'Next'}
                </span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          </section>
        )}

        {finished && result && (
          <section className="card-elevated card-padded" style={{ display: 'grid', gap: '14px' }}>
            <div style={{ textAlign: 'center', display: 'grid', gap: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <RimauMascot size="md" mood="encouraging" priority />
              </div>
              <span className="badge badge-formal" style={{ justifySelf: 'center' }}>
                {result.correctAnswers} / {result.totalQuestions} ({result.scorePercent}%)
              </span>
              <h1 style={{ fontSize: '1.4rem', margin: 0 }}>
                {isMsUi ? result.summaryTitleMs : result.summaryTitleEn}
              </h1>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', maxWidth: '46ch', margin: '0 auto' }}>
                {isMsUi ? result.summaryBodyMs : result.summaryBodyEn}
              </p>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
                gap: '8px',
              }}
            >
              {(['vocabulary', 'grammar', 'reading', 'listening'] as PlacementSkill[]).map((skill) => {
                const stats = result.skillBreakdown[skill];
                return (
                  <div
                    key={skill}
                    style={{
                      padding: '10px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--bg-muted)',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                      {isMsUi ? SKILL_LABEL_MS[skill] : SKILL_LABEL_EN[skill]}
                    </div>
                    <div style={{ fontSize: '1rem', fontWeight: 800 }}>
                      {stats.correct} / {stats.total}
                    </div>
                  </div>
                );
              })}
            </div>

            <div
              role="note"
              style={{
                padding: '10px 12px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-muted)',
                fontSize: '0.8rem',
                color: 'var(--text-secondary)',
              }}
            >
              {isMsUi ? PLACEMENT_HONEST_DISCLAIMER_MS : PLACEMENT_HONEST_DISCLAIMER_EN}
            </div>

            {!isAuthenticated && result.recommendedUnitOrder > 1 && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--accent-soft, rgba(217, 119, 6, 0.1))',
                  border: '1px solid var(--border-subtle)',
                  fontSize: '0.84rem',
                }}
              >
                {isMsUi
                  ? `Tetamu boleh mencuba Unit 1 secara percuma. Daftar akaun percuma untuk membuka cadangan Unit ${result.recommendedUnitOrder} (${result.recommendedUnitTitle}).`
                  : `Guest mode includes Unit 1 free. Create a free account to unlock your recommended starting point at Unit ${result.recommendedUnitOrder} (${result.recommendedUnitTitle}).`}
              </div>
            )}

            {savedNotice && (
              <div role="status" style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--brand-primary-ink)' }}>
                {savedNotice}
              </div>
            )}

            <div style={{ display: 'grid', gap: '8px' }}>
              {isAuthenticated && result.recommendedUnitOrder > 1 ? (
                <button
                  type="button"
                  id="placement-apply-unit-btn"
                  className="btn btn-primary btn-lg btn-block"
                  onClick={() => handleApplyAndContinue(true)}
                >
                  <span>
                    {isMsUi
                      ? `Mula di Unit ${result.recommendedUnitOrder}`
                      : `Start at Unit ${result.recommendedUnitOrder} (${result.recommendedUnitTitle})`}
                  </span>
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  id="placement-continue-btn"
                  className="btn btn-primary btn-lg btn-block"
                  onClick={() => handleApplyAndContinue(false)}
                >
                  <span>{isMsUi ? 'Terus ke Pelajaran' : 'Continue to Learning'}</span>
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              )}

              {!isAuthenticated && result.recommendedUnitOrder > 1 && (
                <Link
                  to="/auth?mode=register&returnTo=%2Fplacement"
                  className="btn btn-secondary btn-block"
                  style={{ minHeight: '44px' }}
                >
                  {isMsUi ? 'Daftar akaun percuma' : 'Create free account to unlock later units'}
                </Link>
              )}

              <button type="button" className="btn btn-ghost btn-block" onClick={handleRetake}>
                <RotateCcw size={16} aria-hidden="true" />
                <span>{isMsUi ? 'Cuba semula' : 'Retake check'}</span>
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
