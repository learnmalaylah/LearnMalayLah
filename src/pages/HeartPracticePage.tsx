import { ArrowRight, CheckCircle2, Heart, ShieldCheck, X } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AudioButton } from '../components/AudioButton';
import { RimauMascot } from '../components/RimauMascot';
import { HEARTS_CONFIG } from '../config/heartsConfig';
import { useAppState } from '../context/AppStateContext';
import { evaluateExerciseResponse, type EvaluationResult } from '../engine/evaluator';
import { buildHeartPracticeSession } from '../engine/heartPractice';
import { getHeartsSnapshot } from '../engine/hearts';
import { useFeedback } from '../hooks/useFeedback';

/**
 * Free Heart Recovery Practice (/practice-hearts)
 *
 * - 3–5 quick review questions drawn from recent mistakes, due SRS items, and studied lessons.
 * - Works 100% offline using bundled curriculum & cached MP3s.
 * - Consumes ZERO hearts on mistakes.
 * - Awards +2 hearts (capped at maxHearts) idempotently once per completed session.
 */
export function HeartPracticePage() {
  const navigate = useNavigate();
  const { state, featureFlags, recoverHearts } = useAppState();
  const { playSfx, vibrate } = useFeedback();
  const isMsUi = state.profile.activeCourse === 'ms-to-en';

  const items = useMemo(
    () =>
      buildHeartPracticeSession(
        state.profile.activeCourse,
        state.progress,
        HEARTS_CONFIG.practiceQuestionCount,
      ),
    // Freeze session items on mount so completing doesn't reshuffle mid-session
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.profile.activeCourse],
  );

  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState('');
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [heartsGranted, setHeartsGranted] = useState(0);
  const txIdRef = useRef<string>('');

  const currentItem = items[currentIdx];
  const progressPct = items.length > 0 ? Math.round((currentIdx / items.length) * 100) : 100;

  const handleCheck = () => {
    if (!currentItem || !selectedOption || evaluation) return;
    const result = evaluateExerciseResponse(currentItem.exercise, selectedOption);
    setEvaluation(result);
    if (result.isCorrect) {
      setCorrectCount((c) => c + 1);
      playSfx('correct');
      vibrate('correct');
    } else {
      playSfx('incorrect');
      vibrate('incorrect');
    }
  };

  const handleContinue = () => {
    playSfx('tap');
    if (currentIdx + 1 < items.length) {
      setCurrentIdx((i) => i + 1);
      setSelectedOption('');
      setEvaluation(null);
      return;
    }

    if (!txIdRef.current) {
      txIdRef.current = `practice-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    }
    const res = recoverHearts('practice', txIdRef.current);
    setHeartsGranted(res.delta);
    setCompleted(true);
    playSfx('lessonComplete');
    vibrate('lessonComplete');
  };

  const snapshot = getHeartsSnapshot(state.progress.hearts, {
    entitlements: state.progress.entitlements,
    heartsEnabled: featureFlags.heartsEnabled,
  });

  if (completed || !currentItem) {
    return (
      <div className="container-narrow" style={{ paddingTop: '28px', paddingBottom: '48px' }}>
        <div
          className="card-elevated card-padded"
          style={{ display: 'grid', gap: '16px', textAlign: 'center', justifyItems: 'center' }}
        >
          <RimauMascot size="md" mood="cheering" />
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: 'var(--accent-hibiscus-ink)', fontWeight: 800, fontSize: '1.15rem' }}>
            <Heart size={24} fill="currentColor" aria-hidden="true" />
            <span>
              {heartsGranted > 0
                ? isMsUi
                  ? `+${heartsGranted} Nyawa Dipulihkan!`
                  : `+${heartsGranted} Hearts Restored!`
                : isMsUi
                  ? 'Latihan Selesai · Nyawa Penuh!'
                  : 'Practice Complete · Hearts Full!'}
            </span>
          </div>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
            {isMsUi
              ? `Anda menjawab ${correctCount}/${items.length} dengan betul. Baki sekarang: ${snapshot.current}/${snapshot.max} nyawa.`
              : `You answered ${correctCount}/${items.length} right. Current balance: ${snapshot.current}/${snapshot.max} hearts.`}
          </p>
          <div style={{ display: 'flex', gap: '10px', width: '100%', maxWidth: '340px' }}>
            <button
              type="button"
              className="btn btn-primary btn-lg"
              style={{ flex: 1 }}
              onClick={() => navigate('/learn')}
            >
              {isMsUi ? 'Kembali Belajar' : 'Back to Adventure'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: '100dvh',
        display: 'grid',
        gridTemplateRows: 'auto 1fr auto',
        background: 'var(--bg-canvas)',
      }}
    >
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 20,
          background: 'color-mix(in srgb, var(--bg-surface) 94%, transparent)',
          borderBottom: '1px solid var(--border-subtle)',
          padding: '10px 16px',
        }}
      >
        <div
          className="container-narrow"
          style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: 0 }}
        >
          <Link
            to="/learn"
            className="icon-btn"
            aria-label={isMsUi ? 'Keluar latihan' : 'Exit heart practice'}
          >
            <X size={20} aria-hidden="true" />
          </Link>
          <div style={{ flex: 1 }}>
            <div className="progress-track" style={{ height: '10px' }}>
              <div className="progress-fill" style={{ width: `${progressPct}%` }} />
            </div>
          </div>
          <span
            className="badge badge-formal"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.78rem' }}
          >
            <ShieldCheck size={14} aria-hidden="true" />
            <span>{isMsUi ? 'Percuma · +2 ❤️' : 'Free · +2 ❤️'}</span>
          </span>
        </div>
      </header>

      <main
        className="container-narrow"
        style={{ paddingTop: '18px', paddingBottom: '18px', display: 'grid', gap: '14px', alignContent: 'start' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
          <span className="badge badge-neutral" style={{ fontSize: '0.75rem' }}>
            {currentItem.sourceLabel} · {currentIdx + 1}/{items.length}
          </span>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            {isMsUi ? 'Tiada nyawa ditolak' : '0 hearts risked'}
          </span>
        </div>

        <h1 style={{ fontSize: '1.2rem', lineHeight: 1.35, margin: 0 }}>
          {currentItem.exercise.prompt}
        </h1>

        {currentItem.exercise.audioText && (
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <AudioButton
              text={currentItem.exercise.audioText}
              lang={currentItem.exercise.audioLang ?? (isMsUi ? 'en-US' : 'ms-MY')}
              audioId={currentItem.exercise.audioId}
              showSlow
              label={isMsUi ? 'Dengar' : 'Listen'}
            />
          </div>
        )}

        <div style={{ display: 'grid', gap: '10px' }}>
          {currentItem.exercise.options.map((opt) => {
            const isSelected = selectedOption === opt.id;
            const isCorrectOpt = evaluation && opt.id === currentItem.exercise.correctOptionId;
            const isWrongSelected = evaluation && isSelected && !evaluation.isCorrect;
            return (
              <button
                key={opt.id}
                type="button"
                className={`option-btn ${isSelected ? 'selected' : ''} ${isCorrectOpt ? 'correct' : ''} ${isWrongSelected ? 'incorrect' : ''}`}
                disabled={Boolean(evaluation)}
                onClick={() => {
                  setSelectedOption(opt.id);
                  playSfx('select');
                }}
                style={{ minHeight: '52px', textAlign: 'left', justifyContent: 'flex-start' }}
              >
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>

        {evaluation && (
          <div
            role="status"
            style={{
              padding: '12px 14px',
              borderRadius: 'var(--radius-md)',
              background: evaluation.isCorrect ? 'var(--status-success-bg)' : 'var(--status-warning-bg)',
              color: evaluation.isCorrect ? 'var(--status-success-ink)' : 'var(--status-warning-ink)',
              display: 'grid',
              gap: '4px',
            }}
          >
            <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <CheckCircle2 size={16} aria-hidden="true" />
              {evaluation.isCorrect
                ? isMsUi
                  ? 'Bagus! Jawapan tepat.'
                  : 'Bagus! Spot on.'
                : (() => {
                    const correctLabel =
                      currentItem.exercise.options.find(
                        (o) => o.id === currentItem.exercise.correctOptionId,
                      )?.label ?? currentItem.exercise.correctOptionId;
                    return isMsUi
                      ? `Jawapan betul: ${correctLabel}`
                      : `Correct answer: ${correctLabel}`;
                  })()}
            </strong>
            <p style={{ margin: 0, fontSize: '0.86rem', lineHeight: 1.45 }}>
              {currentItem.exercise.explanation}
            </p>
          </div>
        )}
      </main>

      <footer
        style={{
          position: 'sticky',
          bottom: 0,
          background: 'var(--bg-surface)',
          borderTop: '1px solid var(--border-subtle)',
          padding: '12px 16px',
          paddingBottom: 'max(12px, env(safe-area-inset-bottom))',
        }}
      >
        <div className="container-narrow" style={{ padding: 0 }}>
          {!evaluation ? (
            <button
              type="button"
              className="btn btn-primary btn-lg"
              style={{ width: '100%' }}
              disabled={!selectedOption}
              onClick={handleCheck}
              id="heart-practice-check-btn"
            >
              {isMsUi ? 'Semak Jawapan' : 'Check Answer'}
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary btn-lg"
              style={{ width: '100%' }}
              onClick={handleContinue}
              id="heart-practice-continue-btn"
            >
              <span>
                {currentIdx + 1 < items.length
                  ? isMsUi
                    ? 'Seterusnya'
                    : 'Continue'
                  : isMsUi
                    ? `Tuntut +${HEARTS_CONFIG.practiceRecovery} Nyawa`
                    : `Claim +${HEARTS_CONFIG.practiceRecovery} Hearts`}
              </span>
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}
