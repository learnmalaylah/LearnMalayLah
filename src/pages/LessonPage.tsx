import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  Flame,
  HelpCircle,
  RotateCcw,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AudioButton } from '../components/AudioButton';
import { CelebrationParticles, type ParticlePreset } from '../components/CelebrationParticles';
import {
  LessonCelebrationSummary,
  type LessonSummaryMetrics,
} from '../components/LessonCelebrationSummary';
import { RegisterBadge } from '../components/RegisterBadge';
import { RimauMascot } from '../components/RimauMascot';
import type { RimauAnimationState } from '../components/rimauStates';
import { useAppState } from '../context/AppStateContext';
import { getLessonById, getPlayableLessons } from '../curriculum';
import type { CourseDirection, Exercise, WordMatchExercise } from '../curriculum/types';
import {
  createInitialComboState,
  pickCorrectFeedbackPhrase,
  pickIncorrectFeedbackPhrase,
  recordGradedAnswerCombo,
  type ComboMilestoneConfig,
  type LessonComboState,
} from '../engine/combo';
import { evaluateExerciseResponse, type EvaluationResult } from '../engine/evaluator';
import { stopSpeech } from '../engine/speech';
import { useFeedback } from '../hooks/useFeedback';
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

function computeElapsedSeconds(startedAt: number): number {
  if (startedAt <= 0) return 30;
  return Math.max(1, Math.round((Date.now() - startedAt) / 1000));
}

function getMilestoneParticlePreset(milestone: ComboMilestoneConfig | null): ParticlePreset | null {
  if (!milestone) return null;
  switch (milestone.tier) {
    case 'small':
      return 'sparkle';
    case 'flame':
      return 'flame';
    case 'gold':
      return 'gold';
    case 'jump':
      return 'gold';
    case 'tiger':
      return 'tiger';
  }
}

function getMilestoneRimauMood(milestone: ComboMilestoneConfig): RimauAnimationState {
  switch (milestone.tier) {
    case 'small':
      return 'thumbs-up';
    case 'flame':
      return 'combo';
    case 'gold':
      return 'cheering';
    case 'jump':
      return 'jumping';
    case 'tiger':
      return 'perfect';
  }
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
  const { playSfx, vibrate } = useFeedback();

  const validCourseId: CourseDirection = courseId === 'ms-to-en' ? 'ms-to-en' : 'en-to-ms';
  const lesson = lessonId ? getLessonById(validCourseId, lessonId) : undefined;

  const [phase, setPhase] = useState<'intro' | 'playing' | 'summary'>('intro');
  const [queue, setQueue] = useState<Exercise[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [firstPassCorrect, setFirstPassCorrect] = useState<Set<string>>(() => new Set());
  const [attemptedIds, setAttemptedIds] = useState<Set<string>>(() => new Set());
  const [missedExercises, setMissedExercises] = useState<Exercise[]>([]);
  const [combo, setCombo] = useState<LessonComboState>(() => createInitialComboState());
  const [correctCountTotal, setCorrectCountTotal] = useState(0);
  const [incorrectCountTotal, setIncorrectCountTotal] = useState(0);
  const [activeMilestone, setActiveMilestone] = useState<ComboMilestoneConfig | null>(null);
  const [burstCounter, setBurstCounter] = useState(0);
  const [burstPreset, setBurstPreset] = useState<ParticlePreset | null>(null);
  const [startedAt, setStartedAt] = useState<number>(0);
  const [summaryMetrics, setSummaryMetrics] = useState<LessonSummaryMetrics | null>(null);
  const completionTokenRef = useRef<string>('');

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
  const [feedbackHeadline, setFeedbackHeadline] = useState<{
    malay: string;
    english: string;
  } | null>(null);
  const [earnedMicroXp, setEarnedMicroXp] = useState<number>(0);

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
    setFeedbackHeadline(null);
    setActiveMilestone(null);
    setBurstPreset(null);
    setEarnedMicroXp(0);
  };

  const startLesson = () => {
    if (!lesson) return;
    playSfx('tap');
    vibrate('tap');
    completionTokenRef.current = `${lesson.id}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setQueue(lesson.exercises);
    setCurrentIdx(0);
    setFirstPassCorrect(new Set());
    setAttemptedIds(new Set());
    setMissedExercises([]);
    setCombo(createInitialComboState());
    setCorrectCountTotal(0);
    setIncorrectCountTotal(0);
    setStartedAt(Date.now());
    setSummaryMetrics(null);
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
      } else {
        playSfx('select');
        vibrate('select');
      }
    } else {
      playSfx('incorrect');
      vibrate('incorrect');
      setMismatchFlash(rightValue);
      window.setTimeout(() => setMismatchFlash(null), 500);
    }
  };

  const commitEvaluation = (exercise: Exercise, result: EvaluationResult) => {
    // Duplicate-submission protection: ignore if this slot was already evaluated
    if (evaluation) return;
    const submissionKey = `${exercise.id}#${currentIdx}`;
    const comboUpdate = recordGradedAnswerCombo(combo, submissionKey, result.isCorrect);
    if (comboUpdate.wasDuplicate) return;

    setEvaluation(result);
    setCombo(comboUpdate.state);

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
        setMissedExercises((prev) =>
          prev.some((item) => item.id === exercise.id) ? prev : [...prev, exercise],
        );
        // Non-punitive mastery: gently re-queue missed exercise once at end of lesson
        setQueue((prev) => [...prev, exercise]);
      }
    }

    if (result.isCorrect) {
      const nextCorrectCount = correctCountTotal + 1;
      setCorrectCountTotal(nextCorrectCount);
      setFeedbackHeadline(
        pickCorrectFeedbackPhrase(nextCorrectCount, Boolean(result.matchedVariant)),
      );
      setEarnedMicroXp(alreadyAttempted ? 3 : 5);

      if (comboUpdate.milestoneHit) {
        setActiveMilestone(comboUpdate.milestoneHit);
        setBurstPreset(getMilestoneParticlePreset(comboUpdate.milestoneHit));
        setBurstCounter((c) => c + 1);
        playSfx('comboMilestone', comboUpdate.state.current);
        vibrate('comboMilestone');
        if (comboUpdate.milestoneHit.threshold >= 15) {
          window.setTimeout(() => playSfx('tigerCelebrate'), 340);
        }
      } else {
        setActiveMilestone(null);
        setBurstPreset('sparkle');
        setBurstCounter((c) => c + 1);
        if (comboUpdate.state.current >= 2) {
          playSfx('comboIncrease', comboUpdate.state.current);
        } else {
          playSfx('correct');
        }
        vibrate('correct');
      }
    } else {
      const nextIncorrect = incorrectCountTotal + 1;
      setIncorrectCountTotal(nextIncorrect);
      setFeedbackHeadline(pickIncorrectFeedbackPhrase(nextIncorrect));
      setActiveMilestone(null);
      setBurstPreset(null);
      setEarnedMicroXp(0);
      playSfx('incorrect');
      vibrate('incorrect');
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
      playSfx('tap');
      setCurrentIdx((idx) => idx + 1);
      resetExerciseState();
      return;
    }

    const totalBase = Math.max(1, lesson.exercises.length);
    const correctFirstPass = firstPassCorrect.size;
    const scorePercent = Math.round((correctFirstPass / totalBase) * 100);
    const isPerfect = correctFirstPass === totalBase && missedExercises.length === 0;
    const xpEarned = 25 + Math.round(scorePercent * 0.25) + (isPerfect ? 10 : 0);
    const elapsedSeconds = computeElapsedSeconds(startedAt);
    const elapsedMin = Math.max(1, Math.min(15, Math.round(elapsedSeconds / 60)));

    const completion = recordLessonCompletion({
      courseId: lesson.courseId,
      lessonId: lesson.id,
      scorePercent,
      xpEarned,
      minutesSpent: elapsedMin,
      bestCombo: combo.highest,
      completionToken: completionTokenRef.current,
    });

    const playableSiblings = getPlayableLessons(lesson.courseId);
    const nextSibling = playableSiblings.find((l) => l.order > lesson.order);

    setSummaryMetrics({
      lessonTitle: lesson.title,
      courseId: lesson.courseId,
      scorePercent,
      correctCount: correctFirstPass,
      totalExercises: totalBase,
      xpEarned,
      bestCombo: combo.highest,
      elapsedSeconds,
      newVocabCount: lesson.vocabulary.length,
      isPerfect,
      isNewBestCombo: completion.isNewBestCombo,
      streakIncreased: completion.streakIncreased,
      newStreakCount: completion.newStreakCount,
      dailyGoalReachedNow: completion.dailyGoalReachedNow,
      unitCompletedNow: completion.unitCompletedNow,
      newlyUnlockedAchievements: completion.newlyUnlockedAchievements,
      missedExercises,
      nextLesson: nextSibling ? { id: nextSibling.id, title: nextSibling.title } : undefined,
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

  const progressPct =
    phase === 'intro'
      ? 0
      : phase === 'summary'
        ? 100
        : Math.round(((currentIdx + (evaluation ? 1 : 0)) / Math.max(1, queue.length)) * 100);

  const showRimauReaction =
    evaluation &&
    (!evaluation.isCorrect ||
      Boolean(activeMilestone) ||
      correctCountTotal === 1 ||
      correctCountTotal % 3 === 0);

  const reactionRimauMood: RimauAnimationState = !evaluation
    ? 'thinking'
    : !evaluation.isCorrect
      ? 'incorrect'
      : activeMilestone
        ? getMilestoneRimauMood(activeMilestone)
        : correctCountTotal % 2 === 0
          ? 'thumbs-up'
          : 'correct';

  const comboTierClass =
    combo.current >= 20
      ? 'tier-tiger'
      : combo.current >= 15
        ? 'tier-jump'
        : combo.current >= 10
          ? 'tier-gold'
          : combo.current >= 5
            ? 'tier-flame'
            : '';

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

          {phase === 'playing' && combo.current >= 2 && (
            <span
              key={`combo-${combo.current}`}
              className={`lesson-combo-pill ${comboTierClass}`}
              aria-label={`Answer combo ${combo.current} in a row`}
              title={`Current answer combo: ${combo.current} in a row`}
            >
              <Flame size={13} aria-hidden="true" />
              <span>{combo.current}×</span>
            </span>
          )}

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
              mood="waving"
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
            style={{ position: 'relative' }}
            onSubmit={handleCheck}
            key={`${currentExercise.id}-${currentIdx}`}
          >
            {burstPreset && (
              <CelebrationParticles preset={burstPreset} burstKey={burstCounter} active />
            )}

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
              <RegisterBadge register={currentExercise.register} />
              {currentIdx >= lesson.exercises.length && (
                <span className="badge badge-culture">Quick Retry</span>
              )}
              {combo.highest >= 3 && combo.current === 0 && !evaluation && (
                <span className="badge badge-neutral" style={{ fontSize: '0.74rem' }}>
                  Best combo: {combo.highest}×
                </span>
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
                  const isCorrectOpt = opt.id === currentExercise.correctOptionId;
                  const stateClass = evaluation
                    ? isCorrectOpt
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
                      onClick={() => {
                        setSelectedOption(opt.id);
                        playSfx('select');
                        vibrate('select');
                      }}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span className="option-key" aria-hidden="true">
                          {idx + 1}
                        </span>
                        <span>{opt.label}</span>
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        {opt.hint && (
                          <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                            {opt.hint}
                          </span>
                        )}
                        {evaluation && isCorrectOpt && (
                          <span className="option-state-icon" aria-hidden="true">
                            <CheckCircle2 size={18} />
                          </span>
                        )}
                        {evaluation && !isCorrectOpt && isSelected && (
                          <span className="option-state-icon" aria-hidden="true">
                            <AlertCircle size={18} />
                          </span>
                        )}
                      </span>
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
                    const isCorrectOpt = opt.id === currentExercise.correctOptionId;
                    const stateClass = evaluation
                      ? isCorrectOpt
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
                        onClick={() => {
                          setSelectedOption(opt.id);
                          playSfx('select');
                          vibrate('select');
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <span className="option-key" aria-hidden="true">
                            {idx + 1}
                          </span>
                          <span>{opt.label}</span>
                        </span>
                        {evaluation && isCorrectOpt && (
                          <span className="option-state-icon" aria-hidden="true">
                            <CheckCircle2 size={18} />
                          </span>
                        )}
                        {evaluation && !isCorrectOpt && isSelected && (
                          <span className="option-state-icon" aria-hidden="true">
                            <AlertCircle size={18} />
                          </span>
                        )}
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
                          onClick={() => {
                            setMatchSelectedLeft(pair.id);
                            playSfx('tap');
                          }}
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
                        onClick={() => {
                          playSfx('tap');
                          setPlacedTokens((prev) => prev.filter((item) => item.key !== tok.key));
                        }}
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
                        onClick={() => {
                          playSfx('select');
                          vibrate('select');
                          setPlacedTokens((prev) => [...prev, tok]);
                        }}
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
                      onClick={() => {
                        playSfx('tap');
                        setPlacedTokens([]);
                      }}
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
                        onClick={() => {
                          setSelectedOption(choice);
                          playSfx('select');
                          vibrate('select');
                        }}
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

            {/* Non-blocking Combo Milestone Celebration Banner */}
            {activeMilestone && evaluation?.isCorrect && (
              <div className="combo-milestone-banner" role="status" aria-live="polite">
                <Sparkles size={18} aria-hidden="true" style={{ flexShrink: 0, color: 'var(--brand-gold-ink)' }} />
                <div>
                  <div style={{ fontWeight: 800 }}>{activeMilestone.malayTitle}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    {activeMilestone.englishSubtitle}
                  </div>
                </div>
              </div>
            )}

            {/* Evaluation Feedback Panel */}
            {evaluation && (
              <div
                role="status"
                aria-live="polite"
                className={`feedback-panel ${evaluation.isCorrect ? 'success' : 'error'}`}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800 }}>
                    {evaluation.isCorrect ? (
                      <CheckCircle2 size={20} className="feedback-check-icon" aria-hidden="true" />
                    ) : (
                      <AlertCircle size={20} aria-hidden="true" />
                    )}
                    <span>
                      {feedbackHeadline
                        ? evaluation.isCorrect
                          ? `${feedbackHeadline.malay} Correct! — ${feedbackHeadline.english}`
                          : `${feedbackHeadline.malay} (${feedbackHeadline.english})`
                        : evaluation.feedbackTitle}
                    </span>
                  </div>

                  {evaluation.isCorrect && earnedMicroXp > 0 && (
                    <span className="xp-float-chip">
                      <Zap size={12} aria-hidden="true" />
                      <span>+{earnedMicroXp} XP</span>
                    </span>
                  )}
                </div>

                {!evaluation.isCorrect && (
                  <p style={{ fontSize: '0.92rem' }}>
                    <strong>Correct answer:</strong> {currentExercise.standardAnswer}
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

                {showRimauReaction && (
                  <div style={{ marginTop: '4px' }}>
                    <RimauMascot
                      size="xs"
                      mood={reactionRimauMood}
                      animationKey={`rx-${currentIdx}-${combo.current}`}
                      speech={
                        !evaluation.isCorrect
                          ? 'Tak apa! Cuba lagi — we will practice this once more at the end.'
                          : activeMilestone
                            ? activeMilestone.malayTitle
                            : 'Bagus! Keep that steady rhythm!'
                      }
                    />
                  </div>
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

        {phase === 'summary' && summaryMetrics && (
          <LessonCelebrationSummary
            metrics={summaryMetrics}
            onPracticeAgain={startLesson}
            onStartNextLesson={() => setPhase('intro')}
          />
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
