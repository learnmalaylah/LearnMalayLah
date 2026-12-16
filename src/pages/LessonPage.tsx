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
import { RegisterBadge } from '../components/RegisterBadge';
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
          <h1 style={{ fontSize: '1.45rem', marginBottom: '10px' }}>Lesson coming soon</h1>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '20px' }}>
            This lesson is scheduled next on your learning path.
          </p>
          <Link to="/learn" className="btn btn-primary">
            Back to Learn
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
            aria-label="Exit lesson and return to Learn"
            title="Exit lesson"
          >
            <X size={19} aria-hidden="true" />
          </Link>

          <div className="progress-track" aria-label={`Lesson progress ${progressPct}%`}>
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>

          <span
            style={{
              fontSize: '0.82rem',
              fontWeight: 700,
              color: 'var(--text-secondary)',
              whiteSpace: 'nowrap',
            }}
          >
            {phase === 'playing'
              ? `${currentIdx + 1}/${queue.length}`
              : phase === 'summary'
                ? 'Done'
                : `~${lesson.estimatedMinutes}m`}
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
            </div>

            <div>
              <h1 style={{ fontSize: 'clamp(1.45rem, 5vw, 1.85rem)', marginBottom: '6px' }}>
                {lesson.title}
              </h1>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.96rem' }}>
                {lesson.objective}
              </p>
            </div>

            <div
              style={{
                padding: '14px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-subtle)',
                display: 'grid',
                gap: '8px',
              }}
            >
              <h2 style={{ fontSize: '0.96rem' }}>Formal &amp; Everyday Guide</h2>
              <div style={{ fontSize: '0.9rem' }}>
                <strong style={{ color: 'var(--reg-standard-ink)' }}>Standard:</strong>{' '}
                {lesson.registerFocus.standardForm}
              </div>
              <div style={{ fontSize: '0.9rem' }}>
                <strong style={{ color: 'var(--reg-conv-ink)' }}>Everyday:</strong>{' '}
                {lesson.registerFocus.conversationalForm}
              </div>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                {lesson.registerFocus.contextNote}
              </p>
              <p
                style={{
                  fontSize: '0.83rem',
                  color: 'var(--accent-hibiscus-ink)',
                  background: 'var(--accent-hibiscus-soft)',
                  padding: '8px 10px',
                  borderRadius: 'var(--radius-sm)',
                }}
              >
                <strong>Tip:</strong> {lesson.registerFocus.doNotOvergeneralize}
              </p>
            </div>

            <RimauMascot
              size="xs"
              priority
              speech={lesson.culturalMicroNote}
              caption="Rimau's Note · No hearts lost for mistakes — practice freely!"
            />
          </div>
        )}

        {phase === 'playing' && currentExercise && (
          <form
            id="lesson-exercise-form"
            className="card-elevated exercise-card animate-rise"
            onSubmit={handleCheck}
            key={`${currentExercise.id}-${currentIdx}`}
          >
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
              <RegisterBadge register={currentExercise.register} />
              {currentIdx >= lesson.exercises.length && (
                <span className="badge badge-culture">Quick Retry</span>
              )}
            </div>

            <div>
              <h1 style={{ fontSize: 'clamp(1.2rem, 4.4vw, 1.42rem)', marginBottom: '4px' }}>
                {currentExercise.prompt}
              </h1>
              {currentExercise.subprompt && (
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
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
                      <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span className="option-key" aria-hidden="true">
                          {idx + 1}
                        </span>
                        <span>{opt.label}</span>
                      </span>
                      {opt.hint && (
                        <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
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
              <div style={{ display: 'grid', gap: '14px' }}>
                <div
                  style={{
                    padding: '14px',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-subtle)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '8px',
                    }}
                  >
                    <AudioButton
                      audioId={currentExercise.audioId}
                      text={currentExercise.audioText ?? currentExercise.transcript}
                      lang={currentExercise.audioLang ?? 'ms-MY'}
                      showSlow
                      label="Play"
                    />
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setShowTranscript((v) => !v)}
                    >
                      <Eye size={15} aria-hidden="true" />
                      <span>{showTranscript ? 'Hide Text' : 'Transcript'}</span>
                    </button>
                  </div>
                  {showTranscript && (
                    <p
                      style={{
                        fontFamily: 'var(--font-display)',
                        fontWeight: 700,
                        fontSize: '1.08rem',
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
                        <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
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
                <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  Tap a phrase on the left, then tap its matching meaning on the right.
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
                          {isMatched && <Check size={15} aria-hidden="true" />}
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
                          {isMatched && <Check size={15} aria-hidden="true" />}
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
              <div style={{ display: 'grid', gap: '12px' }}>
                <div className="builder-tray" aria-label="Assembled sentence">
                  {placedTokens.length === 0 ? (
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                      Tap tiles below to build your sentence...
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
                      <span>Clear</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Fill-in-the-blank */}
            {currentExercise.type === 'fill-blank' && (
              <div style={{ display: 'grid', gap: '14px' }}>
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
                  onFocus={(e) =>
                    e.currentTarget.scrollIntoView({ behavior: 'smooth', block: 'center' })
                  }
                  autoComplete="off"
                  autoCapitalize="sentences"
                />
                {currentExercise.hintText && !evaluation && (
                  <div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setShowHint((v) => !v)}
                    >
                      <HelpCircle size={15} aria-hidden="true" />
                      <span>{showHint ? currentExercise.hintText : 'Hint'}</span>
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
                  <p style={{ fontSize: '0.9rem' }}>
                    <strong>Standard answer:</strong> {currentExercise.standardAnswer}
                  </p>
                )}

                <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                  {currentExercise.explanation}
                </p>

                {currentExercise.usageTip && (
                  <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                    Tip: {currentExercise.usageTip}
                  </p>
                )}

                {currentExercise.audioText && currentExercise.audioLang && (
                  <div style={{ marginTop: '4px' }}>
                    <AudioButton
                      audioId={currentExercise.audioId}
                      text={currentExercise.audioText}
                      lang={currentExercise.audioLang}
                      showSlow
                      compact
                      label="Hear Phrase"
                    />
                  </div>
                )}
              </div>
            )}
          </form>
        )}

        {phase === 'summary' && summaryData && (
          <div className="card-elevated exercise-card animate-rise" style={{ textAlign: 'center' }}>
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <RimauMascot
                size="md"
                priority
                speech={
                  summaryData.scorePercent >= 80
                    ? 'Tahniah! Great mastery — your new phrases are ready in Review.'
                    : 'Bagus! You completed every exercise. One more quick round locks in mastery.'
                }
              />
            </div>

            <div>
              <span className="badge badge-standard" style={{ marginBottom: '8px' }}>
                {summaryData.scorePercent >= 80 ? 'Lesson Mastered' : 'Lesson Completed'}
              </span>
              <h1 style={{ fontSize: '1.65rem', marginBottom: '4px' }}>{lesson.title}</h1>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                Progress saved on this device.
              </p>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                gap: '8px',
              }}
            >
              <div className="card" style={{ padding: '12px 8px' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Accuracy</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 800 }}>
                  {summaryData.scorePercent}%
                </div>
              </div>
              <div className="card" style={{ padding: '12px 8px' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Earned</div>
                <div
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '1.4rem',
                    fontWeight: 800,
                    color: 'var(--brand-primary-ink)',
                  }}
                >
                  +{summaryData.xpEarned} XP
                </div>
              </div>
              <div className="card" style={{ padding: '12px 8px' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>New Cards</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 800 }}>
                  {lesson.vocabulary.length}
                </div>
              </div>
            </div>

            {summaryData.newlyUnlocked.length > 0 && (
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--brand-gold-soft)',
                  color: 'var(--brand-gold-ink)',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  flexWrap: 'wrap',
                  fontSize: '0.9rem',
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
                flexDirection: 'column',
                gap: '10px',
                marginTop: '6px',
              }}
            >
              {nextSibling && (
                <Link
                  to={`/lesson/${lesson.courseId}/${nextSibling.id}`}
                  className="btn btn-primary btn-lg btn-block"
                  onClick={() => setPhase('intro')}
                >
                  <Sparkles size={17} aria-hidden="true" />
                  <span>Next: {nextSibling.title}</span>
                </Link>
              )}
              <Link to="/learn" className="btn btn-secondary btn-lg btn-block">
                Back to Learn
              </Link>
              <button type="button" className="btn btn-ghost btn-sm" onClick={startLesson}>
                <RotateCcw size={16} aria-hidden="true" />
                <span>Practice Again</span>
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Sticky Thumb-Reachable Bottom Action Dock for Intro & Exercises */}
      {phase === 'intro' && (
        <div className="lesson-action-dock">
          <div className="lesson-action-dock-inner">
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
        <div className="lesson-action-dock">
          <div className="lesson-action-dock-inner">
            {!evaluation ? (
              <button
                type="submit"
                form="lesson-exercise-form"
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
        </div>
      )}
    </div>
  );
}
