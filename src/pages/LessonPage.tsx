import {
  AlertCircle,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Eye,
  HelpCircle,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AudioButton } from '../components/AudioButton';
import { ProvisionalBadge, RegisterBadge } from '../components/RegisterBadge';
import { RimauMascot } from '../components/RimauMascot';
import { useAppState } from '../context/AppStateContext';
import { getLessonById, getPlayableLessons } from '../curriculum';
import type { CourseDirection, Exercise, WordMatchExercise } from '../curriculum/types';
import { ACHIEVEMENTS } from '../engine/achievements';
import { evaluateExerciseResponse, type EvaluationResult } from '../engine/evaluator';
import { stopSpeech } from '../engine/speech';
import './LessonPage.css';

interface BankToken {
  key: string;
  text: string;
}

function deterministicShuffle<T>(items: T[], seed: string): T[] {
  const arr = [...items];
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 2147483647;
  }
  for (let i = arr.length - 1; i > 0; i -= 1) {
    hash = (hash * 48271) % 2147483647;
    const j = hash % (i + 1);
    const temp = arr[i];
    arr[i] = arr[j];
    arr[j] = temp;
  }
  return arr;
}

function computeElapsedMinutes(startedAt: number): number {
  if (startedAt <= 0) return 1;
  return Math.max(1, Math.round((Date.now() - startedAt) / 60000));
}

export function LessonPage() {
  const { courseId, lessonId } = useParams<{ courseId: CourseDirection; lessonId: string }>();
  return (
    <LessonSession
      key={`${courseId ?? 'en-to-ms'}-${lessonId ?? ''}`}
      courseId={courseId}
      lessonId={lessonId}
    />
  );
}

function LessonSession({
  courseId,
  lessonId,
}: {
  courseId: CourseDirection | undefined;
  lessonId: string | undefined;
}) {
  const { recordLessonCompletion } = useAppState();

  const validCourseId: CourseDirection = courseId === 'ms-to-en' ? 'ms-to-en' : 'en-to-ms';
  const lesson = lessonId ? getLessonById(validCourseId, lessonId) : undefined;

  const [phase, setPhase] = useState<'intro' | 'playing' | 'summary'>('intro');
  const [queue, setQueue] = useState<Exercise[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [firstPassCorrect, setFirstPassCorrect] = useState<Set<string>>(() => new Set());
  const [attemptedIds, setAttemptedIds] = useState<Set<string>>(() => new Set());
  const [startedAt, setStartedAt] = useState<number>(0);
  const [summaryData, setSummaryData] = useState<{
    scorePercent: number;
    xpEarned: number;
    newlyUnlocked: string[];
  } | null>(null);

  // Per-exercise interactive state
  const [selectedOption, setSelectedOption] = useState<string>('');
  const [typedAnswer, setTypedAnswer] = useState<string>('');
  const [showHint, setShowHint] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const [placedTokens, setPlacedTokens] = useState<BankToken[]>([]);
  const [matchSelectedLeft, setMatchSelectedLeft] = useState<string | null>(null);
  const [matchedPairs, setMatchedPairs] = useState<Record<string, string>>({});
  const [mismatchFlash, setMismatchFlash] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);

  const currentExercise = queue[currentIdx];

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);

  const resetExerciseState = () => {
    stopSpeech();
    setSelectedOption('');
    setTypedAnswer('');
    setShowHint(false);
    setShowTranscript(false);
    setPlacedTokens([]);
    setMatchSelectedLeft(null);
    setMatchedPairs({});
    setMismatchFlash(null);
    setEvaluation(null);
  };

  const startLesson = () => {
    if (!lesson) return;
    setQueue(lesson.exercises);
    setCurrentIdx(0);
    setFirstPassCorrect(new Set());
    setAttemptedIds(new Set());
    setStartedAt(Date.now());
    setSummaryData(null);
    resetExerciseState();
    setPhase('playing');
  };

  const builderBank = useMemo<BankToken[]>(() => {
    if (!currentExercise || currentExercise.type !== 'sentence-builder') return [];
    const allTokens = [...currentExercise.tokens, ...(currentExercise.distractors ?? [])].map(
      (text, idx) => ({ key: `${currentExercise.id}-${idx}-${text}`, text }),
    );
    return deterministicShuffle(allTokens, currentExercise.id);
  }, [currentExercise]);

  const shuffledRightPairs = useMemo(() => {
    if (!currentExercise || currentExercise.type !== 'word-match') return [];
    return deterministicShuffle(currentExercise.pairs, `${currentExercise.id}-right`);
  }, [currentExercise]);

  const handleMatchRightPick = (exercise: WordMatchExercise, rightValue: string) => {
    if (!matchSelectedLeft || evaluation) return;
    const pair = exercise.pairs.find((p) => p.id === matchSelectedLeft);
    if (!pair) return;

    if (pair.right === rightValue) {
      const nextMatched = { ...matchedPairs, [pair.id]: rightValue };
      setMatchedPairs(nextMatched);
      setMatchSelectedLeft(null);
      setMismatchFlash(null);

      if (Object.keys(nextMatched).length === exercise.pairs.length) {
        const result = evaluateExerciseResponse(exercise, nextMatched);
        commitEvaluation(exercise, result);
      }
    } else {
      setMismatchFlash(rightValue);
      window.setTimeout(() => setMismatchFlash(null), 500);
    }
  };

  const commitEvaluation = (exercise: Exercise, result: EvaluationResult) => {
    setEvaluation(result);

    const alreadyAttempted = attemptedIds.has(exercise.id);
    if (!alreadyAttempted) {
      const nextAttempted = new Set(attemptedIds);
      nextAttempted.add(exercise.id);
      setAttemptedIds(nextAttempted);

      if (result.isCorrect) {
        const nextCorrect = new Set(firstPassCorrect);
        nextCorrect.add(exercise.id);
        setFirstPassCorrect(nextCorrect);
      } else {
        // Non-punitive mastery: gently re-queue missed exercise once at end of lesson
        setQueue((prev) => [...prev, exercise]);
      }
    }
  };

  const handleCheck = (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (!currentExercise || evaluation) return;

    let response: string | string[] | Record<string, string> = selectedOption;
    if (currentExercise.type === 'translation') {
      response = typedAnswer;
    } else if (currentExercise.type === 'sentence-builder') {
      response = placedTokens.map((t) => t.text);
    } else if (currentExercise.type === 'word-match') {
      response = matchedPairs;
    }

    const result = evaluateExerciseResponse(currentExercise, response);
    commitEvaluation(currentExercise, result);
  };

  const canCheck = (() => {
    if (!currentExercise || evaluation) return false;
    switch (currentExercise.type) {
      case 'multiple-choice':
      case 'listening':
      case 'fill-blank':
        return selectedOption.length > 0;
      case 'translation':
        return typedAnswer.trim().length > 0;
      case 'sentence-builder':
        return placedTokens.length > 0;
      case 'word-match':
        return Object.keys(matchedPairs).length === currentExercise.pairs.length;
    }
  })();

  const handleNext = () => {
    if (!lesson) return;
    if (currentIdx + 1 < queue.length) {
      setCurrentIdx((idx) => idx + 1);
      resetExerciseState();
      return;
    }

    const totalBase = Math.max(1, lesson.exercises.length);
    const scorePercent = Math.round((firstPassCorrect.size / totalBase) * 100);
    const xpEarned = 25 + Math.round(scorePercent * 0.25);
    const elapsedMin = computeElapsedMinutes(startedAt);

    const { newlyUnlockedAchievements } = recordLessonCompletion({
      courseId: lesson.courseId,
      lessonId: lesson.id,
      scorePercent,
      xpEarned,
      minutesSpent: Math.min(15, elapsedMin),
    });

    setSummaryData({
      scorePercent,
      xpEarned,
      newlyUnlocked: newlyUnlockedAchievements,
    });
    setPhase('summary');
  };

  if (!lesson || lesson.status !== 'playable') {
    return (
      <div className="container-narrow" style={{ paddingTop: '48px' }}>
        <div className="card card-padded" style={{ textAlign: 'center' }}>
          <h1 style={{ fontSize: '1.5rem', marginBottom: '10px' }}>Lesson not available yet</h1>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '20px' }}>
            This lesson is part of our upcoming curriculum roadmap or the URL is invalid.
          </p>
          <Link to="/learn" className="btn btn-primary">
            Back to Learning Path
          </Link>
        </div>
      </div>
    );
  }

  const playableSiblings = getPlayableLessons(lesson.courseId);
  const nextSibling = playableSiblings.find((l) => l.order > lesson.order);
  const progressPct =
    phase === 'intro'
      ? 0
      : phase === 'summary'
        ? 100
        : Math.round(((currentIdx + (evaluation ? 1 : 0)) / Math.max(1, queue.length)) * 100);

  return (
    <div className="lesson-shell">
      <header className="lesson-topbar">
        <div className="container-narrow lesson-topbar-inner">
          <Link
            to="/learn"
            className="icon-btn"
            aria-label="Exit lesson and return to dashboard"
            title="Exit lesson"
          >
            <X size={19} aria-hidden="true" />
          </Link>

          <div className="progress-track" aria-label={`Lesson progress ${progressPct}%`}>
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>

          <span
            style={{
              fontSize: '0.84rem',
              fontWeight: 700,
              color: 'var(--text-secondary)',
              whiteSpace: 'nowrap',
            }}
          >
            {phase === 'playing'
              ? `${currentIdx + 1}/${queue.length}`
              : phase === 'summary'
                ? 'Summary'
                : 'Overview'}
          </span>
        </div>
      </header>

      <main className="container-narrow lesson-stage">
        {phase === 'intro' && (
          <div className="card-elevated exercise-card animate-rise">
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <span className="badge badge-standard">
                {lesson.courseId === 'en-to-ms' ? 'English → Malay' : 'Malay → English'}
              </span>
              <span className="badge badge-neutral">
                {lesson.exercises.length} exercises · ~{lesson.estimatedMinutes} min
              </span>
              <ProvisionalBadge status={lesson.reviewStatus} />
            </div>

            <div>
              <h1 style={{ fontSize: '1.85rem', marginBottom: '6px' }}>{lesson.title}</h1>
              <p style={{ color: 'var(--text-secondary)', fontSize: '1rem' }}>{lesson.objective}</p>
            </div>

            <div
              style={{
                padding: '16px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-subtle)',
                display: 'grid',
                gap: '10px',
              }}
            >
              <h2 style={{ fontSize: '1rem' }}>Register Focus (Standard ↔ Everyday)</h2>
              <div style={{ fontSize: '0.92rem' }}>
                <strong style={{ color: 'var(--reg-standard-ink)' }}>Standard / Formal:</strong>{' '}
                {lesson.registerFocus.standardForm}
              </div>
              <div style={{ fontSize: '0.92rem' }}>
                <strong style={{ color: 'var(--reg-conv-ink)' }}>Everyday Conversational:</strong>{' '}
                {lesson.registerFocus.conversationalForm}
              </div>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                {lesson.registerFocus.contextNote}
              </p>
              <p
                style={{
                  fontSize: '0.84rem',
                  color: 'var(--accent-hibiscus-ink)',
                  background: 'var(--accent-hibiscus-soft)',
                  padding: '8px 11px',
                  borderRadius: 'var(--radius-sm)',
                }}
              >
                <strong>Watch out:</strong> {lesson.registerFocus.doNotOvergeneralize}
              </p>
            </div>

            <RimauMascot
              size="sm"
              speech={lesson.culturalMicroNote}
              caption="Rimau's Culture Note · No hearts lost for mistakes — experiment freely!"
            />

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                id="begin-exercises-btn"
                className="btn btn-primary btn-lg"
                onClick={startLesson}
              >
                <span>Begin Exercises</span>
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {phase === 'playing' && currentExercise && (
          <form
            className="card-elevated exercise-card animate-rise"
            onSubmit={handleCheck}
            key={`${currentExercise.id}-${currentIdx}`}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '8px',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <RegisterBadge register={currentExercise.register} />
                {currentIdx >= lesson.exercises.length && (
                  <span className="badge badge-culture">Quick Retry</span>
                )}
              </div>
              <ProvisionalBadge status={currentExercise.reviewStatus} />
            </div>

            <div>
              <h1 style={{ fontSize: '1.42rem', marginBottom: '6px' }}>{currentExercise.prompt}</h1>
              {currentExercise.subprompt && (
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.93rem' }}>
                  {currentExercise.subprompt}
                </p>
              )}
            </div>

            {/* Multiple Choice */}
            {currentExercise.type === 'multiple-choice' && (
              <div className="option-grid" role="radiogroup" aria-label="Answer choices">
                {currentExercise.options.map((opt, idx) => {
                  const isSelected = selectedOption === opt.id;
                  const stateClass = evaluation
                    ? opt.id === currentExercise.correctOptionId
                      ? 'correct'
                      : isSelected
                        ? 'incorrect'
                        : ''
                    : isSelected
                      ? 'selected'
                      : '';

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      disabled={Boolean(evaluation)}
                      className={`option-btn ${stateClass}`}
                      onClick={() => setSelectedOption(opt.id)}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <span className="option-key" aria-hidden="true">
                          {idx + 1}
                        </span>
                        <span>{opt.label}</span>
                      </span>
                      {opt.hint && (
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {opt.hint}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Listening */}
            {currentExercise.type === 'listening' && (
              <div style={{ display: 'grid', gap: '16px' }}>
                <div
                  style={{
                    padding: '16px',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-subtle)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                    <AudioButton
                      text={currentExercise.audioText ?? currentExercise.transcript}
                      lang={currentExercise.audioLang ?? 'ms-MY'}
                      showSlow
                      label="Play Audio Preview"
                    />
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setShowTranscript((v) => !v)}
                    >
                      <Eye size={15} aria-hidden="true" />
                      <span>{showTranscript ? 'Hide Transcript' : 'Show Transcript'}</span>
                    </button>
                  </div>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    Device TTS preview (provisional — native Malaysian studio audio planned).
                  </p>
                  {showTranscript && (
                    <p
                      style={{
                        fontFamily: 'var(--font-display)',
                        fontWeight: 700,
                        fontSize: '1.12rem',
                        color: 'var(--text-primary)',
                      }}
                    >
                      “{currentExercise.transcript}”
                    </p>
                  )}
                </div>

                <div className="option-grid" role="radiogroup" aria-label="Listening answer choices">
                  {currentExercise.options.map((opt, idx) => {
                    const isSelected = selectedOption === opt.id;
                    const stateClass = evaluation
                      ? opt.id === currentExercise.correctOptionId
                        ? 'correct'
                        : isSelected
                          ? 'incorrect'
                          : ''
                      : isSelected
                        ? 'selected'
                        : '';
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        disabled={Boolean(evaluation)}
                        className={`option-btn ${stateClass}`}
                        onClick={() => setSelectedOption(opt.id)}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <span className="option-key" aria-hidden="true">
                            {idx + 1}
                          </span>
                          <span>{opt.label}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Word Match */}
            {currentExercise.type === 'word-match' && (
              <div style={{ display: 'grid', gap: '10px' }}>
                <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                  Select a phrase on the left, then tap its matching meaning on the right.
                </p>
                <div className="match-grid">
                  <div className="match-column">
                    {currentExercise.pairs.map((pair) => {
                      const isMatched = Boolean(matchedPairs[pair.id]);
                      const isSelected = matchSelectedLeft === pair.id;
                      return (
                        <button
                          key={pair.id}
                          type="button"
                          disabled={isMatched || Boolean(evaluation)}
                          className={`match-item ${isMatched ? 'matched' : isSelected ? 'selected' : ''}`}
                          onClick={() => setMatchSelectedLeft(pair.id)}
                        >
                          {isMatched && <Check size={16} aria-hidden="true" />}
                          <span>{pair.left}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="match-column">
                    {shuffledRightPairs.map((pair) => {
                      const isMatched = Object.values(matchedPairs).includes(pair.right);
                      const isMismatch = mismatchFlash === pair.right;
                      return (
                        <button
                          key={pair.id}
                          type="button"
                          disabled={isMatched || Boolean(evaluation)}
                          className={`match-item ${isMatched ? 'matched' : isMismatch ? 'mismatch' : ''}`}
                          onClick={() => handleMatchRightPick(currentExercise, pair.right)}
                        >
                          {isMatched && <Check size={16} aria-hidden="true" />}
                          <span>{pair.right}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Sentence Builder */}
            {currentExercise.type === 'sentence-builder' && (
              <div style={{ display: 'grid', gap: '14px' }}>
                <div className="builder-tray" aria-label="Assembled sentence">
                  {placedTokens.length === 0 ? (
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>
                      Tap word tiles below to assemble your sentence...
                    </span>
                  ) : (
                    placedTokens.map((tok) => (
                      <button
                        key={tok.key}
                        type="button"
                        disabled={Boolean(evaluation)}
                        className="word-tile placed"
                        onClick={() =>
                          setPlacedTokens((prev) => prev.filter((item) => item.key !== tok.key))
                        }
                      >
                        {tok.text}
                      </button>
                    ))
                  )}
                </div>

                <div className="word-bank" aria-label="Word bank">
                  {builderBank.map((tok) => {
                    const isUsed = placedTokens.some((p) => p.key === tok.key);
                    return (
                      <button
                        key={tok.key}
                        type="button"
                        disabled={isUsed || Boolean(evaluation)}
                        className="word-tile"
                        style={{ opacity: isUsed ? 0.35 : 1 }}
                        onClick={() => setPlacedTokens((prev) => [...prev, tok])}
                      >
                        {tok.text}
                      </button>
                    );
                  })}
                </div>

                {placedTokens.length > 0 && !evaluation && (
                  <div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setPlacedTokens([])}
                    >
                      <RotateCcw size={14} aria-hidden="true" />
                      <span>Clear tiles</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Fill-in-the-blank */}
            {currentExercise.type === 'fill-blank' && (
              <div style={{ display: 'grid', gap: '16px' }}>
                <div className="blank-sentence">
                  {currentExercise.sentenceBefore}
                  <span className="blank-slot">{selectedOption || '_____'}</span>
                  {currentExercise.sentenceAfter}
                </div>

                <div className="word-bank" role="radiogroup" aria-label="Blank choices">
                  {currentExercise.choices.map((choice) => {
                    const isSelected = selectedOption === choice;
                    return (
                      <button
                        key={choice}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        disabled={Boolean(evaluation)}
                        className={`word-tile ${isSelected ? 'placed' : ''}`}
                        onClick={() => setSelectedOption(choice)}
                      >
                        {choice}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Typed Translation */}
            {currentExercise.type === 'translation' && (
              <div style={{ display: 'grid', gap: '10px' }}>
                <label htmlFor="translation-answer-input" className="sr-only">
                  Your translation
                </label>
                <input
                  id="translation-answer-input"
                  type="text"
                  className="translation-input"
                  value={typedAnswer}
                  disabled={Boolean(evaluation)}
                  placeholder={currentExercise.placeholder}
                  onChange={(e) => setTypedAnswer(e.target.value)}
                  autoComplete="off"
                />
                {currentExercise.hintText && !evaluation && (
                  <div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setShowHint((v) => !v)}
                    >
                      <HelpCircle size={15} aria-hidden="true" />
                      <span>{showHint ? currentExercise.hintText : 'Need a hint?'}</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Evaluation Feedback Panel */}
            {evaluation && (
              <div
                role="status"
                aria-live="polite"
                className={`feedback-panel animate-rise ${evaluation.isCorrect ? 'success' : 'error'}`}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800 }}>
                  {evaluation.isCorrect ? (
                    <CheckCircle2 size={20} aria-hidden="true" />
                  ) : (
                    <AlertCircle size={20} aria-hidden="true" />
                  )}
                  <span>{evaluation.feedbackTitle}</span>
                </div>

                {!evaluation.isCorrect && (
                  <p style={{ fontSize: '0.92rem' }}>
                    <strong>Standard answer:</strong> {currentExercise.standardAnswer}
                  </p>
                )}

                <p style={{ fontSize: '0.92rem', color: 'var(--text-primary)' }}>
                  {currentExercise.explanation}
                </p>

                {currentExercise.malayVsIndonesianNote && (
                  <p style={{ fontSize: '0.86rem', color: 'var(--accent-hibiscus-ink)', fontWeight: 600 }}>
                    Malaysia vs Indonesia: {currentExercise.malayVsIndonesianNote}
                  </p>
                )}

                {currentExercise.audioText && currentExercise.audioLang && (
                  <div style={{ marginTop: '4px' }}>
                    <AudioButton
                      text={currentExercise.audioText}
                      lang={currentExercise.audioLang}
                      compact
                      label="Hear Phrase"
                    />
                  </div>
                )}
              </div>
            )}

            <div className="lesson-footer-actions">
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Source: {currentExercise.sourceNotes}
              </span>

              {!evaluation ? (
                <button
                  type="submit"
                  id="check-answer-btn"
                  className="btn btn-primary btn-lg"
                  disabled={!canCheck}
                >
                  Check Answer
                </button>
              ) : (
                <button
                  type="button"
                  id="next-exercise-btn"
                  className="btn btn-primary btn-lg"
                  onClick={handleNext}
                >
                  <span>{currentIdx + 1 < queue.length ? 'Next Exercise' : 'Finish Lesson'}</span>
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              )}
            </div>
          </form>
        )}

        {phase === 'summary' && summaryData && (
          <div className="card-elevated exercise-card animate-rise" style={{ textAlign: 'center' }}>
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <RimauMascot
                size="md"
                speech={
                  summaryData.scorePercent >= 80
                    ? 'Tahniah! Brilliant mastery — your new phrases are saved to your Review Queue.'
                    : 'Bagus! You finished every exercise. A quick retry will lock in 80%+ mastery.'
                }
              />
            </div>

            <div>
              <span className="badge badge-standard" style={{ marginBottom: '10px' }}>
                {summaryData.scorePercent >= 80 ? 'Lesson Mastered' : 'Lesson Completed'}
              </span>
              <h1 style={{ fontSize: '1.9rem', marginBottom: '6px' }}>{lesson.title}</h1>
              <p style={{ color: 'var(--text-secondary)' }}>
                Progress saved locally in Guest Mode (IndexedDB).
              </p>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                gap: '12px',
              }}
            >
              <div className="card card-padded">
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  First-Pass Accuracy
                </div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 800 }}>
                  {summaryData.scorePercent}%
                </div>
              </div>
              <div className="card card-padded">
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>XP Earned</div>
                <div
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '1.75rem',
                    fontWeight: 800,
                    color: 'var(--brand-primary-ink)',
                  }}
                >
                  +{summaryData.xpEarned} XP
                </div>
              </div>
              <div className="card card-padded">
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  Phrases Added to Review
                </div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 800 }}>
                  {lesson.vocabulary.length}
                </div>
              </div>
            </div>

            {summaryData.newlyUnlocked.length > 0 && (
              <div
                style={{
                  padding: '14px 16px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--brand-gold-soft)',
                  color: 'var(--brand-gold-ink)',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  flexWrap: 'wrap',
                }}
              >
                <Award size={18} aria-hidden="true" />
                <span>
                  Unlocked:{' '}
                  {summaryData.newlyUnlocked
                    .map((id) => ACHIEVEMENTS.find((a) => a.id === id)?.title ?? id)
                    .join(', ')}
                </span>
              </div>
            )}

            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                gap: '10px',
                flexWrap: 'wrap',
                marginTop: '6px',
              }}
            >
              {nextSibling && (
                <Link
                  to={`/lesson/${lesson.courseId}/${nextSibling.id}`}
                  className="btn btn-primary btn-lg"
                  onClick={() => setPhase('intro')}
                >
                  <Sparkles size={17} aria-hidden="true" />
                  <span>Next: {nextSibling.title}</span>
                </Link>
              )}
              <Link to="/learn" className="btn btn-secondary btn-lg">
                Back to Dashboard
              </Link>
              <button type="button" className="btn btn-ghost" onClick={startLesson}>
                <RotateCcw size={16} aria-hidden="true" />
                <span>Practice Again</span>
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
