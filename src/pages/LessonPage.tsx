import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  Flag,
  Flame,
  Headphones,
  HelpCircle,
  Lock,
  RotateCcw,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { AudioButton } from '../components/AudioButton';
import { BetaFeedbackModal } from '../components/BetaFeedbackModal';
import type { ParticlePreset } from '../components/CelebrationParticles';
import { GrammarIntroPanel } from '../components/GrammarIntroPanel';
import { GuidedListeningCard } from '../components/GuidedListeningCard';
import { HeartsIndicator } from '../components/HeartsIndicator';
import { HeartsModal } from '../components/HeartsModal';
import {
  LessonCelebrationSummary,
  type LessonSummaryMetrics,
} from '../components/LessonCelebrationSummary';
import {
  LessonOverlayEffects,
  type LessonOverlayEvent,
} from '../components/LessonOverlayEffects';
import { RegisterBadge } from '../components/RegisterBadge';
import { RimauMascot } from '../components/RimauMascot';
import type { RimauAnimationState } from '../components/rimauStates';
import { VocabIllustration } from '../components/VocabIllustration';
import { useAppState } from '../context/AppStateContext';
import { useOptionalAuth } from '../context/AuthContext';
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
import { useSpeakingBetaAccess } from '../ai/speech/useSpeakingBetaAccess';
import { LessonSpeakingExercise } from '../components/LessonSpeakingExercise';
import { OwnerSpeakingDiagnostics } from '../components/OwnerSpeakingDiagnostics';
import { HEARTS_CONFIG } from '../config/heartsConfig';
import { useGamificationFeedback } from '../context/GamificationFeedbackContext';
import { getLessonSpeakingExercises } from '../curriculum/speakingExercises';
import {
  buildAchievementEvent,
  buildChapterCompleteEvent,
  buildDailyStreakEvent,
  buildHeartRecoveryEvent,
  buildUnitCompleteEvent,
  getCrossedPassportMilestone,
  getCrossedXpMilestone,
  type AchievementCelebrationCategory,
} from '../engine/gamificationCoordinator';
import { getHeartsSnapshot } from '../engine/hearts';
import { getLessonAccessStatus } from '../engine/progression';
import { preloadLessonAudio, stopSpeech } from '../engine/speech';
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
  const {
    state,
    isHydrated,
    featureFlags,
    recordLessonCompletion,
    recordMistake,
    recordHeartPenalty,
    recoverHearts,
  } = useAppState();
  const auth = useOptionalAuth();
  const isAuthenticated = Boolean(auth?.user);
  const speakingAccess = useSpeakingBetaAccess();
  const { triggerCelebration, unlockAudio } = useGamificationFeedback();
  const { playSfx, vibrate } = useFeedback();
  const [searchParams] = useSearchParams();

  const validCourseId: CourseDirection = courseId === 'ms-to-en' ? 'ms-to-en' : 'en-to-ms';
  const lesson = lessonId ? getLessonById(validCourseId, lessonId) : undefined;
  const devBypass = import.meta.env.DEV && searchParams.get('devUnlock') === '1';
  const accessStatus = lesson
    ? getLessonAccessStatus(validCourseId, lesson.id, state.progress, { isAuthenticated })
    : null;

  const [phase, setPhase] = useState<'intro' | 'playing' | 'summary'>('intro');
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [heartsModalOpen, setHeartsModalOpen] = useState(false);
  const [queue, setQueue] = useState<Exercise[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [firstPassCorrect, setFirstPassCorrect] = useState<Set<string>>(() => new Set());
  const [attemptedIds, setAttemptedIds] = useState<Set<string>>(() => new Set());
  const [missedExercises, setMissedExercises] = useState<Exercise[]>([]);
  const [combo, setCombo] = useState<LessonComboState>(() => createInitialComboState());
  const [correctCountTotal, setCorrectCountTotal] = useState(0);
  const [incorrectCountTotal, setIncorrectCountTotal] = useState(0);
  const [overlayEvent, setOverlayEvent] = useState<LessonOverlayEvent | null>(null);
  const overlaySeqRef = useRef(0);
  const [startedAt, setStartedAt] = useState<number>(0);
  const [summaryMetrics, setSummaryMetrics] = useState<LessonSummaryMetrics | null>(null);
  const completionTokenRef = useRef<string>('');
  const [awardedSpeakingIds, setAwardedSpeakingIds] = useState<Set<string>>(() => new Set());
  const [speakingReadyToContinue, setSpeakingReadyToContinue] = useState(false);
  const [heartsRecoveredInLesson, setHeartsRecoveredInLesson] = useState(0);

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
  const [expandFeedbackDetails, setExpandFeedbackDetails] = useState(false);

  const currentExercise = queue[currentIdx];

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);

  // Lightly preload the current and next exercise's Kore/Aoede MP3 clips so tapping Listen/Slow feels instant
  useEffect(() => {
    if (phase !== 'playing' || queue.length === 0) return;
    const ids: Array<string | undefined> = [];
    for (const ex of [queue[currentIdx], queue[currentIdx + 1]]) {
      if (!ex) continue;
      if (ex.audioId) ids.push(ex.audioId);
      if ('options' in ex && Array.isArray(ex.options)) {
        for (const opt of ex.options) {
          if ('audioId' in opt && typeof opt.audioId === 'string') {
            ids.push(opt.audioId);
          }
        }
      }
    }
    preloadLessonAudio(ids);
  }, [phase, currentIdx, queue]);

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
    setExpandFeedbackDetails(false);
    setOverlayEvent(null);
    setSpeakingReadyToContinue(false);
  };

  const startLesson = () => {
    if (!lesson) return;
    const heartsSnap = getHeartsSnapshot(state.progress.hearts, {
      entitlements: state.progress.entitlements,
      heartsEnabled: featureFlags.heartsEnabled,
    });
    if (featureFlags.heartsEnabled && !heartsSnap.canStartNewLesson) {
      setHeartsModalOpen(true);
      return;
    }
    unlockAudio();
    playSfx('tap');
    vibrate('tap');
    const nowMs = new Date().getTime();
    completionTokenRef.current = `${lesson.id}-${nowMs}-${crypto.randomUUID().slice(0, 8)}`;
    setAwardedSpeakingIds(new Set());
    setHeartsRecoveredInLesson(0);
    const betaSpeaking = speakingAccess.authorized
      ? getLessonSpeakingExercises(lesson.id)
      : [];
    setQueue([...lesson.exercises, ...betaSpeaking]);
    setCurrentIdx(0);
    setFirstPassCorrect(new Set());
    setAttemptedIds(new Set());
    setMissedExercises([]);
    setCombo(createInitialComboState());
    setCorrectCountTotal(0);
    setIncorrectCountTotal(0);
    setStartedAt(nowMs);
    setSummaryMetrics(null);
    resetExerciseState();
    setPhase('playing');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0 });
      document.querySelector('.phone-preview-scroll')?.scrollTo({ top: 0 });
    }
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
    if (evaluation) return;
    const isRetryAttempt = attemptedIds.has(exercise.id);
    const submissionKey = `${exercise.id}#${currentIdx}`;
    // Prevent retry answers from artificially inflating combo counts or awarding duplicate XP
    const comboUpdate = isRetryAttempt
      ? { state: combo, milestoneHit: null, wasDuplicate: false }
      : recordGradedAnswerCombo(combo, submissionKey, result.isCorrect);
    if (comboUpdate.wasDuplicate) return;

    setEvaluation(result);
    setCombo(comboUpdate.state);
    setExpandFeedbackDetails(false);

    if (!isRetryAttempt) {
      const nextAttempted = new Set(attemptedIds);
      nextAttempted.add(exercise.id);
      setAttemptedIds(nextAttempted);

      if (result.isCorrect) {
        const nextCorrect = new Set(firstPassCorrect);
        nextCorrect.add(exercise.id);
        setFirstPassCorrect(nextCorrect);

        // Restore +1 heart for every 3 consecutive first-pass correct answers (capped at maxHearts)
        if (
          featureFlags.heartsEnabled &&
          !state.progress.entitlements.unlimitedHearts &&
          comboUpdate.state.current > 0 &&
          comboUpdate.state.current % HEARTS_CONFIG.comboHeartRecoveryInterval === 0
        ) {
          const comboTxId = `combo-${completionTokenRef.current || lesson?.id || 'lesson'}-${comboUpdate.state.current}`;
          const comboHeartRes = recoverHearts('combo', comboTxId);
          if (comboHeartRes.changed && comboHeartRes.delta > 0) {
            setHeartsRecoveredInLesson((prev) => prev + comboHeartRes.delta);
            triggerCelebration(
              buildHeartRecoveryEvent({
                kind: 'heart-combo-recovery',
                transactionId: comboTxId,
                heartsAdded: comboHeartRes.delta,
                comboCount: comboUpdate.state.current,
                newBalance: comboHeartRes.hearts.current,
                maxHearts: comboHeartRes.hearts.max,
                isMsUi: lesson?.courseId === 'ms-to-en',
              }),
            );
          }
        }
      } else {
        setMissedExercises((prev) =>
          prev.some((item) => item.id === exercise.id) ? prev : [...prev, exercise],
        );
        if (lesson) {
          recordMistake({
            courseId: lesson.courseId,
            lessonId: lesson.id,
            exerciseId: exercise.id,
            exerciseType: exercise.type,
            category: result.mistakeCategory ?? 'vocab',
            vocabId: lesson.vocabulary[0]?.id,
            prompt: exercise.prompt,
            expectedAnswer: exercise.standardAnswer,
          });
        }
        // Deduct 1 heart idempotently only on genuine first-pass incorrect graded answer
        const penaltyRes = recordHeartPenalty(
          `${completionTokenRef.current || lesson?.id || 'lesson'}:${exercise.id}`,
          lesson?.vocabulary[0]?.id,
        );
        if (
          featureFlags.heartsEnabled &&
          !state.progress.entitlements.unlimitedHearts &&
          !HEARTS_CONFIG.allowFinishInProgressLessonAtZero &&
          penaltyRes.hearts.current <= 0
        ) {
          setHeartsModalOpen(true);
        }
        // Non-punitive active recall: reintroduce the missed concept after 3 other questions (max 1 retry — no infinite loop!)
        setQueue((prev) => {
          const remainingCount = prev.length - 1 - currentIdx;
          const insertIdx = remainingCount >= 3 ? currentIdx + 4 : prev.length;
          return [...prev.slice(0, insertIdx), exercise, ...prev.slice(insertIdx)];
        });
      }
    }

    overlaySeqRef.current += 1;
    const eventId = overlaySeqRef.current;

    if (result.isCorrect) {
      const nextCorrectCount = correctCountTotal + 1;
      setCorrectCountTotal(nextCorrectCount);
      const praise = pickCorrectFeedbackPhrase(nextCorrectCount, Boolean(result.matchedVariant));
      setFeedbackHeadline(praise);

      const microXp = isRetryAttempt ? 0 : 5;
      const isHardType = exercise.type === 'translation' || exercise.type === 'sentence-builder';
      const shouldPeekRimau =
        Boolean(comboUpdate.milestoneHit) || isHardType || nextCorrectCount === 1 || nextCorrectCount % 3 === 0;

      if (comboUpdate.milestoneHit) {
        setOverlayEvent({
          id: eventId,
          kind: 'milestone',
          xpDelta: microXp,
          milestone: comboUpdate.milestoneHit,
          particlePreset: getMilestoneParticlePreset(comboUpdate.milestoneHit),
          rimauMood: getMilestoneRimauMood(comboUpdate.milestoneHit),
          rimauSpeech: comboUpdate.milestoneHit.malayTitle,
        });
        playSfx('comboMilestone', comboUpdate.state.current);
        vibrate('comboMilestone');
        if (comboUpdate.milestoneHit.threshold >= 15) {
          window.setTimeout(() => playSfx('tigerCelebrate'), 340);
        }
      } else {
        setOverlayEvent({
          id: eventId,
          kind: 'correct',
          xpDelta: microXp,
          milestone: null,
          particlePreset: 'sparkle',
          rimauMood: shouldPeekRimau
            ? isHardType
              ? 'cheering'
              : nextCorrectCount % 2 === 0
                ? 'thumbs-up'
                : 'correct'
            : null,
          rimauSpeech: shouldPeekRimau ? praise.malay : undefined,
        });
        if (!isRetryAttempt && comboUpdate.state.current >= 2) {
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
      setOverlayEvent({
        id: eventId,
        kind: 'incorrect',
        xpDelta: 0,
        milestone: null,
        particlePreset: null,
        rimauMood: 'incorrect',
        rimauSpeech: 'Tak apa! Cuba lagi.',
      });
      playSfx('incorrect');
      vibrate('incorrect');
    }
  };

  const isBlockedAtZeroHearts = () => {
    if (!featureFlags.heartsEnabled || HEARTS_CONFIG.allowFinishInProgressLessonAtZero) return false;
    const snap = getHeartsSnapshot(state.progress.hearts, {
      entitlements: state.progress.entitlements,
      heartsEnabled: featureFlags.heartsEnabled,
    });
    return !snap.isUnlimited && snap.current <= 0;
  };

  const handleCheck = (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (!currentExercise || evaluation) return;
    if (isBlockedAtZeroHearts()) {
      setHeartsModalOpen(true);
      return;
    }
    unlockAudio();

    let response: string | string[] | Record<string, string> = selectedOption;
    if (currentExercise.type === 'translation' || currentExercise.type === 'vocab-recall') {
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
      case 'guided-listening':
      case 'picture-choice':
      case 'audio-to-picture':
      case 'dialogue-choice':
      case 'fill-blank':
        return selectedOption.length > 0;
      case 'translation':
      case 'vocab-recall':
        return typedAnswer.trim().length > 0;
      case 'sentence-builder':
        return placedTokens.length > 0;
      case 'word-match':
        return Object.keys(matchedPairs).length === currentExercise.pairs.length;
      case 'speaking':
        return false;
    }
  })();

  const handleNext = () => {
    if (!lesson) return;
    if (isBlockedAtZeroHearts()) {
      setHeartsModalOpen(true);
      return;
    }
    if (currentIdx + 1 < queue.length) {
      playSfx('tap');
      setCurrentIdx((idx) => idx + 1);
      resetExerciseState();
      return;
    }

    setOverlayEvent(null);
    const totalBase = Math.max(1, lesson.exercises.length);
    const correctFirstPass = firstPassCorrect.size;
    const scorePercent = Math.round((correctFirstPass / totalBase) * 100);
    const isPerfect = correctFirstPass === totalBase && missedExercises.length === 0;
    // Award +5 XP once per unique passed speaking exercise (0 XP if skipped; never duplicated).
    const speakingBonusXp = awardedSpeakingIds.size * 5;
    const xpEarned =
      25 + Math.round(scorePercent * 0.25) + (isPerfect ? 10 : 0) + speakingBonusXp;
    const elapsedSeconds = computeElapsedSeconds(startedAt);
    const elapsedMin = Math.max(1, Math.min(15, Math.round(elapsedSeconds / 60)));

    const previousTotalXp = state.progress.xp;
    const previousStampCount = Object.keys(state.progress.passportStamps ?? {}).length;

    const completion = recordLessonCompletion({
      courseId: lesson.courseId,
      lessonId: lesson.id,
      scorePercent,
      xpEarned,
      minutesSpent: elapsedMin,
      bestCombo: combo.highest,
      completionToken: completionTokenRef.current,
    });

    const isMsUi = lesson.courseId === 'ms-to-en';
    if (!completion.alreadyRecorded) {
      const nextTotalXp = previousTotalXp + xpEarned + (completion.unitBonusXpAwarded ?? 0);
      const nextStampCount = previousStampCount + (completion.earnedPassportStamp ? 1 : 0);

      if (completion.chapterCompletedNow && completion.completedChapterOrder) {
        triggerCelebration(
          buildChapterCompleteEvent({
            chapterOrder: completion.completedChapterOrder,
            chapterTitle: completion.completedChapterTitle,
            courseId: lesson.courseId,
            totalXp: nextTotalXp,
          }),
        );
      } else if (completion.unitCompletedNow && completion.completedUnitOrder) {
        triggerCelebration(
          buildUnitCompleteEvent({
            unitOrder: completion.completedUnitOrder,
            unitId: completion.completedUnitId,
            unitTitle: lesson.title,
            courseId: lesson.courseId,
            bonusXp: completion.unitBonusXpAwarded,
            unlockedNextUnitOrder: completion.unlockedNextUnitOrder,
          }),
        );
      }

      if (completion.streakIncreased) {
        triggerCelebration(
          buildDailyStreakEvent({
            previousStreak: completion.previousStreakCount,
            newStreak: completion.newStreakCount,
            isMsUi,
          }),
        );
      }

      // Trigger verified real achievement unlocks (deduplicated persistently by achievementId)
      const categoryByAchievementId: Record<string, AchievementCelebrationCategory> = {
        'first-lesson': 'first-lesson',
        'register-detective': 'vocab-mastery',
        'bilingual-explorer': 'vocab-mastery',
        'mastery-focus': 'first-perfect',
        'review-keeper': 'vocab-mastery',
      };
      for (const achId of completion.newlyUnlockedAchievements) {
        triggerCelebration(
          buildAchievementEvent({
            achievementId: achId,
            category: categoryByAchievementId[achId] ?? 'vocab-mastery',
            isMsUi,
          }),
        );
      }

      if (isPerfect) {
        triggerCelebration(
          buildAchievementEvent({
            achievementId: 'first-perfect-lesson',
            category: 'first-perfect',
            title: isMsUi ? 'Pelajaran Sempurna Pertama!' : 'First Perfect Lesson!',
            malaySubtitle: 'Sempurna 100%',
            description: isMsUi
              ? 'Semua jawapan tepat pada percubaan pertama — pencapaian luar biasa!'
              : 'Every single answer right on the first try — flawless focus!',
            metricValue: '100%',
            isMsUi,
          }),
        );
      }

      if (awardedSpeakingIds.size > 0) {
        triggerCelebration(
          buildAchievementEvent({
            achievementId: 'first-speaking-success',
            category: 'first-speaking',
            title: isMsUi ? 'Suara Pertama Berjaya!' : 'First Speaking Success!',
            malaySubtitle: 'Yakin Bertutur',
            description: isMsUi
              ? 'Anda berjaya melengkapkan latihan bertutur pertama anda!'
              : 'You spoke aloud and passed your first interactive speaking exercise!',
            isMsUi,
          }),
        );
      }

      const crossedXp = getCrossedXpMilestone(previousTotalXp, nextTotalXp);
      if (crossedXp) {
        triggerCelebration(
          buildAchievementEvent({
            achievementId: `xp-milestone-${crossedXp}`,
            category: 'xp-milestone',
            title: `${crossedXp.toLocaleString()} XP Milestone!`,
            malaySubtitle: 'Pencapaian XP Hebat',
            description: isMsUi
              ? `Anda telah mengumpul ${crossedXp.toLocaleString()} XP melalui latihan konsisten.`
              : `You crossed ${crossedXp.toLocaleString()} total XP through steady daily practice.`,
            metricValue: `${crossedXp.toLocaleString()} XP`,
            isMsUi,
          }),
        );
      }

      const crossedStamps = getCrossedPassportMilestone(previousStampCount, nextStampCount);
      if (crossedStamps) {
        triggerCelebration(
          buildAchievementEvent({
            achievementId: `passport-collection-${crossedStamps}`,
            category: 'passport-collection',
            title: isMsUi ? `${crossedStamps} Cop Pasport Malaysia!` : `${crossedStamps} Passport Stamps Collected!`,
            malaySubtitle: 'Peneroka Malaysia',
            description: isMsUi
              ? `Pasport Kembara Malaysia anda kini mempunyai ${crossedStamps} cop destinasi!`
              : `Your Malaysian Travel Passport now holds ${crossedStamps} destination stamps!`,
            metricValue: `${crossedStamps} Stamps`,
            isMsUi,
          }),
        );
      }

      if (completion.isNewBestCombo && combo.highest >= 5) {
        triggerCelebration(
          buildAchievementEvent({
            achievementId: `combo-milestone-${combo.highest >= 10 ? 10 : 5}`,
            category: 'combo-milestone',
            title: `${combo.highest}× Answer Combo!`,
            malaySubtitle: 'Rentetan Jawapan Hebat',
            description: isMsUi
              ? `${combo.highest} jawapan tepat berturut-turut tanpa kesilapan!`
              : `${combo.highest} consecutive correct answers without a miss!`,
            metricValue: `${combo.highest}×`,
            isMsUi,
          }),
        );
      }
    }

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
      completedUnitOrder: completion.completedUnitOrder,
      unitBonusXpAwarded: completion.unitBonusXpAwarded,
      earnedPassportStamp: completion.earnedPassportStamp,
      unlockedNextUnitOrder: completion.unlockedNextUnitOrder,
      newlyUnlockedAchievements: completion.newlyUnlockedAchievements,
      heartsRecoveredInLesson,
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

  // Wait briefly for IndexedDB hydration before locking direct deep links so returning learners never flash locked
  if (!isHydrated && !devBypass && lesson.order > 1 && !accessStatus?.allowed) {
    return (
      <div className="container-narrow" style={{ paddingTop: '56px', textAlign: 'center' }}>
        <p style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Loading your adventure…</p>
      </div>
    );
  }

  // Route-level sequential progression enforcement: prevent accidental direct URL bypass
  if (!devBypass && accessStatus && !accessStatus.allowed) {
    const prereq = accessStatus.status?.prerequisiteLesson;
    const isMsUi = validCourseId === 'ms-to-en';
    const currentStop = accessStatus.unitCurrentLesson ?? accessStatus.currentLesson;

    return (
      <div className="container-narrow" style={{ paddingTop: '36px' }}>
        <div
          className="card-elevated card-padded animate-rise"
          style={{
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '14px',
          }}
          role="region"
          aria-label="Locked lesson notice"
        >
          <span
            className="badge badge-neutral"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <Lock size={14} aria-hidden="true" />
              <span>
                {accessStatus.requiresAccount
                  ? isMsUi
                    ? 'Akaun Percuma Diperlukan'
                    : 'Free Account Required'
                  : accessStatus.requiresPreviousChapter
                    ? isMsUi
                      ? `Bab ${accessStatus.requiresPreviousChapter + 1} Terkunci`
                      : `Chapter ${accessStatus.requiresPreviousChapter + 1} Locked`
                    : isMsUi
                      ? 'Destinasi Terkunci'
                      : 'Stop Locked'}
              </span>
            </span>

            <RimauMascot
              size="sm"
              mood={accessStatus.requiresAccount ? 'thumbs-up' : 'thinking'}
              priority
              speech={
                accessStatus.requiresAccount
                  ? isMsUi
                    ? 'Syabas mencuba Unit 1! Cipta akaun percuma untuk membuka Unit 2 dan semua unit seterusnya — kemajuan anda kekal tersimpan.'
                    : 'Love your progress! Create a free account to unlock Unit 2 and beyond — all your XP and vocabulary stay saved.'
                  : accessStatus.requiresPreviousChapter
                    ? isMsUi
                      ? `Lengkapkan Bab ${accessStatus.requiresPreviousChapter} dan cabaran penguasaannya dahulu untuk membuka Bab ${accessStatus.requiresPreviousChapter + 1}!`
                      : `Finish Chapter ${accessStatus.requiresPreviousChapter} and its mastery challenge first to unlock Chapter ${accessStatus.requiresPreviousChapter + 1}!`
                    : isMsUi
                      ? `Hampir sampai! Lengkapkan Pelajaran ${prereq?.order ?? lesson.order - 1} dahulu sebelum membuka hentian ini.`
                      : `Almost there! Finish Lesson ${prereq?.order ?? lesson.order - 1} first to unlock this Malaysian stop.`
              }
            />

            <div>
              <h1 style={{ fontSize: 'clamp(1.3rem, 4.5vw, 1.6rem)', marginBottom: '6px' }}>
                {isMsUi ? `Pelajaran ${lesson.order}: ${lesson.title}` : `Lesson ${lesson.order}: ${lesson.title}`}
              </h1>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', maxWidth: '46ch' }}>
                {accessStatus.requiresAccount
                  ? isMsUi
                    ? 'Tetamu boleh melengkapkan seluruh Unit 1 secara percuma. Cipta akaun percuma untuk meneruskan ke Unit 2 dan seterusnya.'
                    : 'Guest learners can complete all of Unit 1. Create a free account to unlock Unit 2 and every unit beyond — completely free.'
                  : accessStatus.requiresPreviousChapter
                    ? isMsUi
                      ? `Bab ${accessStatus.requiresPreviousChapter + 1} dibuka selepas anda melengkapkan semua unit dalam Bab ${accessStatus.requiresPreviousChapter}.`
                      : `Chapter ${accessStatus.requiresPreviousChapter + 1} unlocks as soon as you complete all units and the mastery challenge in Chapter ${accessStatus.requiresPreviousChapter}.`
                    : prereq
                      ? isMsUi
                        ? `Lengkapkan Pelajaran ${prereq.order} (${prereq.title}) terlebih dahulu untuk membuka pelajaran ini.`
                        : `Complete Lesson ${prereq.order} (${prereq.title}) first to unlock this lesson.`
                      : isMsUi
                        ? 'Lengkapkan pelajaran sebelumnya terlebih dahulu untuk meneruskan kembara anda.'
                        : 'Complete your earlier stops first to continue your Malaysian adventure.'}
              </p>
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                width: '100%',
                maxWidth: '320px',
                marginTop: '4px',
              }}
            >
              {accessStatus.requiresAccount ? (
                <>
                  <Link
                    to={`/auth?mode=register&returnTo=${encodeURIComponent(
                      `/lesson/${validCourseId}/${lesson.id}`,
                    )}`}
                    className="btn btn-primary btn-lg btn-block"
                    id="lesson-guest-gate-register"
                  >
                    <span>{isMsUi ? 'Cipta akaun percuma' : 'Create free account'}</span>
                  </Link>
                  <Link
                    to={`/auth?mode=signin&returnTo=${encodeURIComponent(
                      `/lesson/${validCourseId}/${lesson.id}`,
                    )}`}
                    className="btn btn-secondary btn-block"
                    id="lesson-guest-gate-signin"
                  >
                    <span>{isMsUi ? 'Log masuk' : 'Sign in'}</span>
                  </Link>
                </>
              ) : (
                currentStop && (
                  <Link
                    to={`/lesson/${validCourseId}/${currentStop.id}`}
                    className="btn btn-primary btn-lg btn-block"
                  >
                    <span>
                      {isMsUi
                        ? `Pergi ke Pelajaran ${currentStop.order}: ${currentStop.title}`
                        : `Go to Lesson ${currentStop.order}: ${currentStop.title}`}
                    </span>
                  </Link>
                )
              )}
              <Link to="/learn" className="btn btn-ghost btn-block">
                {isMsUi ? 'Kembali ke Peta Kembara' : 'Back to Adventure Roadmap'}
              </Link>
            </div>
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

  const hasLongerNote = Boolean(
    currentExercise && (currentExercise.usageTip || currentExercise.explanation.length > 78),
  );

  return (
    <div className="lesson-shell">
      {/* Non-blocking temporary celebration overlays (checkmark, floating XP, combo toast, Rimau peek) */}
      {phase === 'playing' && <LessonOverlayEffects event={overlayEvent} />}

      <header className="lesson-topbar">
        <div className="container-narrow lesson-topbar-inner">
          <Link
            to="/learn"
            className="icon-btn"
            aria-label="Exit lesson and return to Learn"
            title="Exit lesson"
          >
            <X size={18} aria-hidden="true" />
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

          {phase !== 'intro' && (
            <span
              style={{
                fontSize: '0.8rem',
                fontWeight: 700,
                color: 'var(--text-secondary)',
                whiteSpace: 'nowrap',
              }}
            >
              {phase === 'playing' ? `${currentIdx + 1}/${queue.length}` : 'Done'}
            </span>
          )}

          <HeartsIndicator compact />

          <button
            type="button"
            className="icon-btn"
            onClick={() => setFeedbackOpen(true)}
            aria-label={
              lesson.courseId === 'ms-to-en'
                ? 'Lapor masalah pelajaran ini'
                : 'Report a problem with this lesson'
            }
            title={lesson.courseId === 'ms-to-en' ? 'Lapor masalah' : 'Report a problem'}
          >
            <Flag size={16} aria-hidden="true" />
          </button>
        </div>
      </header>

      <HeartsModal
        open={heartsModalOpen}
        onClose={() => setHeartsModalOpen(false)}
        contextMessage={
          lesson.courseId === 'ms-to-en'
            ? 'Anda perlukan sekurang-kurangnya 1 nyawa untuk memulakan pelajaran baharu. Buat latihan percuma untuk dapat +2 nyawa sekarang!'
            : 'You need at least 1 heart to start a new lesson. Complete a quick free practice to restore +2 hearts right away!'
        }
      />

      <BetaFeedbackModal
        open={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
        context={{
          screen: `Lesson (${phase})`,
          courseId: lesson.courseId,
          lessonId: lesson.id,
          lessonTitle: lesson.title,
          exerciseId: phase === 'playing' ? currentExercise?.id : undefined,
        }}
        isMsUi={lesson.courseId === 'ms-to-en'}
      />

      <OwnerSpeakingDiagnostics
        lessonId={lesson.id}
        lessonTitle={lesson.title}
        courseId={lesson.courseId}
        speakingExerciseCount={getLessonSpeakingExercises(lesson.id).length}
        queuedSpeakingCount={queue.filter((ex) => ex.type === 'speaking').length}
        phase={phase}
        speakingAccess={speakingAccess}
      />

      <main
        className={`container-narrow lesson-stage ${
          phase === 'playing' && evaluation
            ? evaluation.isCorrect
              ? 'has-compact-feedback'
              : 'has-error-feedback'
            : ''
        }`}
      >
        {phase === 'intro' && (
          <div className="card-elevated exercise-card animate-rise" style={{ gap: '11px', padding: '14px' }}>
            <div style={{ display: 'grid', gap: '4px' }}>
              {lesson.lessonKind === 'listening' && (
                <span className="lesson-listen-badge">
                  <Headphones size={14} aria-hidden="true" />
                  <span>{lesson.courseId === 'ms-to-en' ? 'Dengar & Belajar' : 'Listen & Learn'}</span>
                </span>
              )}
              {lesson.lessonKind === 'reading' && (
                <span className="lesson-listen-badge" data-reading-badge="true">
                  <BookOpen size={14} aria-hidden="true" />
                  <span>{lesson.courseId === 'ms-to-en' ? 'Baca & Faham' : 'Read & Understand'}</span>
                </span>
              )}
              <span
                style={{
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  color: 'var(--brand-primary-ink)',
                }}
              >
                {lesson.courseId === 'ms-to-en'
                  ? `Pelajaran ${lesson.order} · ${lesson.exercises.length} latihan · ~${lesson.estimatedMinutes} min`
                  : `Lesson ${lesson.order} · ${lesson.exercises.length} exercises · ~${lesson.estimatedMinutes} min`}
              </span>
              <h1 style={{ fontSize: 'clamp(1.3rem, 4.5vw, 1.6rem)' }}>{lesson.title}</h1>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: 1.38 }}>
                {lesson.objective}
              </p>
            </div>

            {lesson.readingPassage && (
              <div
                className="card"
                data-reading-passage-card="true"
                style={{ padding: '12px 14px', display: 'grid', gap: '8px', background: 'var(--bg-subtle)' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: '0.9rem' }}>{lesson.readingPassage.title}</strong>
                  <span className="badge badge-neutral" style={{ fontSize: '0.72rem', textTransform: 'capitalize' }}>
                    {lesson.readingPassage.genre}
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: '0.96rem', lineHeight: 1.55, color: 'var(--text-primary)' }}>
                  {lesson.readingPassage.text}
                </p>
                {lesson.readingPassage.highlightedWords.length > 0 && (
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {lesson.readingPassage.highlightedWords.map((hw) => (
                      <span key={hw.word} className="badge badge-neutral" style={{ fontSize: '0.75rem' }}>
                        <strong>{hw.word}</strong>: {hw.meaning}
                      </span>
                    ))}
                  </div>
                )}
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <details style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    <summary style={{ cursor: 'pointer', fontWeight: 600 }}>
                      {lesson.courseId === 'ms-to-en' ? 'Lihat terjemahan (pilihan)' : 'Show translation (optional)'}
                    </summary>
                    <p style={{ margin: '6px 0 0', lineHeight: 1.45 }}>{lesson.readingPassage.translation}</p>
                  </details>
                  {lesson.readingPassage.audioId && lesson.readingPassage.audioText && (
                    <AudioButton
                      audioId={lesson.readingPassage.audioId}
                      text={lesson.readingPassage.audioText}
                      lang={lesson.readingPassage.audioLang ?? (lesson.courseId === 'ms-to-en' ? 'en-US' : 'ms-MY')}
                      label={lesson.courseId === 'ms-to-en' ? 'Dengar (pilihan)' : 'Listen (optional)'}
                    />
                  )}
                </div>
              </div>
            )}

            {lesson.grammarConcept && (
              <GrammarIntroPanel
                concept={lesson.grammarConcept}
                isMsUi={lesson.courseId === 'ms-to-en'}
              />
            )}

            {lesson.vocabulary.length > 0 && !lesson.grammarConcept && !lesson.readingPassage && (
              <div style={{ display: 'grid', gap: '6px' }} aria-label="Lesson key phrases preview">
                <h2 style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  {lesson.courseId === 'ms-to-en' ? 'Frasa Utama' : 'Key Phrases'}
                </h2>
                <div style={{ display: 'grid', gap: '6px' }}>
                  {lesson.vocabulary.map((v) => (
                    <div
                      key={v.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '8px',
                        flexWrap: 'wrap',
                        padding: '8px 10px',
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--bg-subtle)',
                      }}
                    >
                      <div style={{ minWidth: 0, flex: '1 1 120px' }}>
                        <div style={{ fontWeight: 700, fontSize: '0.94rem', lineHeight: 1.25 }}>
                          {v.lemma}
                        </div>
                        <div style={{ fontSize: '0.81rem', color: 'var(--text-secondary)' }}>
                          {v.meaning}
                        </div>
                        {v.audioText.toLowerCase().replace(/[^a-z0-9]/g, '') !==
                          v.lemma.toLowerCase().replace(/[^a-z0-9]/g, '') && (
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                            Audio: “{v.audioText}”
                          </div>
                        )}
                      </div>
                      <AudioButton
                        audioId={v.audioId}
                        text={v.audioText}
                        lang={v.audioLang}
                        compact
                        showSlow
                        label={lesson.courseId === 'ms-to-en' ? 'Dengar' : 'Listen'}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            <details className="learn-more-details">
              <summary className="learn-more-summary">
                <span>
                  {lesson.courseId === 'ms-to-en'
                    ? 'Ketahui Lebih Lanjut · Tip & Contoh'
                    : 'Learn More · Guide & Tips'}
                </span>
                <ChevronDown size={18} aria-hidden="true" />
              </summary>
              <div className="learn-more-body">
                <div>
                  <strong style={{ color: 'var(--reg-standard-ink)' }}>
                    {lesson.courseId === 'ms-to-en' ? 'Rasmi / Standard:' : 'Standard:'}
                  </strong>{' '}
                  {lesson.registerFocus.standardForm}
                </div>
                <div>
                  <strong style={{ color: 'var(--reg-conv-ink)' }}>
                    {lesson.courseId === 'ms-to-en' ? 'Harian:' : 'Everyday:'}
                  </strong>{' '}
                  {lesson.registerFocus.conversationalForm}
                </div>
                <p>{lesson.registerFocus.contextNote}</p>
                <p
                  style={{
                    color: 'var(--accent-hibiscus-ink)',
                    background: 'var(--accent-hibiscus-soft)',
                    padding: '8px 10px',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '0.83rem',
                  }}
                >
                  <strong>Tip:</strong> {lesson.registerFocus.doNotOvergeneralize}
                </p>
                <div style={{ paddingTop: '4px' }}>
                  <RimauMascot
                    size="xs"
                    mood="waving"
                    priority
                    speech={lesson.culturalMicroNote}
                  />
                </div>
              </div>
            </details>
          </div>
        )}

        {phase === 'playing' && currentExercise && (
          <form
            id="lesson-exercise-form"
            className="card-elevated exercise-card animate-rise"
            onSubmit={handleCheck}
            key={`${currentExercise.id}-${currentIdx}`}
          >
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
              {evaluation && <RegisterBadge register={currentExercise.register} />}
              {attemptedIds.has(currentExercise.id) && !evaluation && (
                <span className="badge badge-culture">Quick Retry</span>
              )}
              {combo.highest >= 3 && combo.current === 0 && !evaluation && (
                <span className="badge badge-neutral" style={{ fontSize: '0.72rem' }}>
                  Best combo: {combo.highest}×
                </span>
              )}
            </div>

            <div>
              <h1 className="exercise-prompt-title">{currentExercise.prompt}</h1>
              {currentExercise.subprompt && (
                <p className="exercise-prompt-sub">{currentExercise.subprompt}</p>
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
                      <span style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                        <span className="option-key" aria-hidden="true">
                          {idx + 1}
                        </span>
                        <span>{opt.label}</span>
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                        {evaluation && opt.hint && (
                          <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                            {opt.hint}
                          </span>
                        )}
                        {evaluation && isCorrectOpt && (
                          <span className="option-state-icon" aria-hidden="true">
                            <CheckCircle2 size={17} />
                          </span>
                        )}
                        {evaluation && !isCorrectOpt && isSelected && (
                          <span className="option-state-icon" aria-hidden="true">
                            <AlertCircle size={17} />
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
              <div style={{ display: 'grid', gap: '10px' }}>
                <div className="listening-audio-bar">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '6px',
                    }}
                  >
                    <AudioButton
                      audioId={currentExercise.audioId}
                      text={currentExercise.audioText ?? currentExercise.transcript}
                      lang={currentExercise.audioLang ?? 'ms-MY'}
                      showSlow
                      compact
                      label="Play"
                    />
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setShowTranscript((v) => !v)}
                    >
                      <Eye size={14} aria-hidden="true" />
                      <span>{showTranscript ? 'Hide Text' : 'Transcript'}</span>
                    </button>
                  </div>
                  {showTranscript && (
                    <p
                      style={{
                        fontFamily: 'var(--font-display)',
                        fontWeight: 700,
                        fontSize: '0.98rem',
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
                        <span style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                          <span className="option-key" aria-hidden="true">
                            {idx + 1}
                          </span>
                          <span>{opt.label}</span>
                        </span>
                        {evaluation && isCorrectOpt && (
                          <span className="option-state-icon" aria-hidden="true">
                            <CheckCircle2 size={17} />
                          </span>
                        )}
                        {evaluation && !isCorrectOpt && isSelected && (
                          <span className="option-state-icon" aria-hidden="true">
                            <AlertCircle size={17} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Guided Listen & Learn */}
            {currentExercise.type === 'guided-listening' && (
              <GuidedListeningCard
                exercise={currentExercise}
                isMsUi={lesson.courseId === 'ms-to-en'}
                selectedOption={selectedOption}
                evaluated={Boolean(evaluation)}
                onSelectOption={(optId) => {
                  setSelectedOption(optId);
                  playSfx('select');
                  vibrate('select');
                }}
              />
            )}

            {/* Word Match */}
            {currentExercise.type === 'word-match' && (
              <div style={{ display: 'grid', gap: '8px' }}>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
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
                          {isMatched && <Check size={14} aria-hidden="true" />}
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
                          {isMatched && <Check size={14} aria-hidden="true" />}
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
              <div style={{ display: 'grid', gap: '10px' }}>
                <div className="builder-tray" aria-label="Assembled sentence">
                  {placedTokens.length === 0 ? (
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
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
              <div style={{ display: 'grid', gap: '10px' }}>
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
              <div style={{ display: 'grid', gap: '8px' }}>
                <label htmlFor="translation-answer-input" className="sr-only">
                  Your translation
                </label>
                <input
                  id="translation-answer-input"
                  type="text"
                  className="translation-input"
                  value={typedAnswer}
                  disabled={Boolean(evaluation)}
                  placeholder={
                    lesson.courseId === 'ms-to-en'
                      ? 'Taip jawapan Bahasa Inggeris...'
                      : 'Type your answer in Malay...'
                  }
                  onChange={(e) => setTypedAnswer(e.target.value)}
                  onFocus={(e) =>
                    e.currentTarget.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
                  }
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  autoCapitalize="sentences"
                />
                {currentExercise.hintText && !evaluation && (
                  <div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setShowHint((v) => !v)}
                    >
                      <HelpCircle size={14} aria-hidden="true" />
                      <span>{showHint ? currentExercise.hintText : 'Hint'}</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Illustrated Vocabulary Recognition (Picture Choice) */}
            {currentExercise.type === 'picture-choice' && (
              <div className="picture-grid" role="radiogroup" aria-label="Illustrated answer choices">
                {currentExercise.options.map((opt) => {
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
                      className={`picture-tile ${stateClass}`}
                      onClick={() => {
                        setSelectedOption(opt.id);
                        playSfx('select');
                        vibrate('select');
                      }}
                    >
                      <VocabIllustration illustrationId={opt.illustrationId} size={52} decorative />
                      <span>{opt.label}</span>
                      {evaluation && isCorrectOpt && (
                        <span className="picture-tile-badge option-state-icon" aria-hidden="true">
                          <CheckCircle2 size={17} />
                        </span>
                      )}
                      {evaluation && !isCorrectOpt && isSelected && (
                        <span className="picture-tile-badge option-state-icon" aria-hidden="true">
                          <AlertCircle size={17} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Audio-to-Picture Matching */}
            {currentExercise.type === 'audio-to-picture' && (
              <div style={{ display: 'grid', gap: '8px' }}>
                <div className="listening-audio-bar">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '6px',
                    }}
                  >
                    <AudioButton
                      audioId={currentExercise.audioId}
                      text={currentExercise.audioText ?? currentExercise.transcript}
                      lang={currentExercise.audioLang ?? 'ms-MY'}
                      showSlow
                      compact
                      label="Play"
                    />
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setShowTranscript((v) => !v)}
                    >
                      <Eye size={14} aria-hidden="true" />
                      <span>{showTranscript ? 'Hide Text' : 'Transcript'}</span>
                    </button>
                  </div>
                  {showTranscript && (
                    <p
                      style={{
                        fontFamily: 'var(--font-display)',
                        fontWeight: 700,
                        fontSize: '0.96rem',
                        color: 'var(--text-primary)',
                      }}
                    >
                      “{currentExercise.transcript}”
                    </p>
                  )}
                </div>

                <div className="picture-grid" role="radiogroup" aria-label="Matching picture choices">
                  {currentExercise.options.map((opt) => {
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
                        className={`picture-tile ${stateClass}`}
                        onClick={() => {
                          setSelectedOption(opt.id);
                          playSfx('select');
                          vibrate('select');
                        }}
                      >
                        <VocabIllustration illustrationId={opt.illustrationId} size={48} decorative />
                        <span>{opt.label}</span>
                        {evaluation && isCorrectOpt && (
                          <span className="picture-tile-badge option-state-icon" aria-hidden="true">
                            <CheckCircle2 size={17} />
                          </span>
                        )}
                        {evaluation && !isCorrectOpt && isSelected && (
                          <span className="picture-tile-badge option-state-icon" aria-hidden="true">
                            <AlertCircle size={17} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Structured Dialogue / Real-Life Scenario Choice */}
            {currentExercise.type === 'dialogue-choice' && (
              <div style={{ display: 'grid', gap: '8px' }}>
                <div className="dialogue-card">
                  <div style={{ minWidth: 0 }}>
                    <div className="dialogue-speaker">{currentExercise.speakerName}</div>
                    <div className="dialogue-line">“{currentExercise.speakerLine}”</div>
                    <div className="dialogue-trans">{currentExercise.speakerTranslation}</div>
                  </div>
                  {currentExercise.illustrationId && (
                    <VocabIllustration illustrationId={currentExercise.illustrationId} size={46} decorative />
                  )}
                </div>

                <div className="option-grid" role="radiogroup" aria-label="Dialogue replies">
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
                        <span style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                          <span className="option-key" aria-hidden="true">
                            {idx + 1}
                          </span>
                          <span>{opt.label}</span>
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                          {evaluation && opt.hint && (
                            <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                              {opt.hint}
                            </span>
                          )}
                          {evaluation && isCorrectOpt && (
                            <span className="option-state-icon" aria-hidden="true">
                              <CheckCircle2 size={17} />
                            </span>
                          )}
                          {evaluation && !isCorrectOpt && isSelected && (
                            <span className="option-state-icon" aria-hidden="true">
                              <AlertCircle size={17} />
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Illustrated Vocabulary Recall */}
            {currentExercise.type === 'vocab-recall' && (
              <div style={{ display: 'grid', gap: '8px' }}>
                <div className="vocab-recall-cue">
                  {currentExercise.illustrationId && (
                    <VocabIllustration illustrationId={currentExercise.illustrationId} size={52} decorative />
                  )}
                  <div className="vocab-recall-text">{currentExercise.cueText}</div>
                </div>
                <label htmlFor="vocab-recall-input" className="sr-only">
                  Your answer
                </label>
                <input
                  id="vocab-recall-input"
                  type="text"
                  className="translation-input"
                  value={typedAnswer}
                  disabled={Boolean(evaluation)}
                  placeholder={
                    lesson.courseId === 'ms-to-en'
                      ? 'Enter the English word...'
                      : 'Enter the Malay word...'
                  }
                  onChange={(e) => setTypedAnswer(e.target.value)}
                  onFocus={(e) =>
                    e.currentTarget.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
                  }
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  autoCapitalize="sentences"
                />
                {currentExercise.hintText && !evaluation && (
                  <div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setShowHint((v) => !v)}
                    >
                      <HelpCircle size={14} aria-hidden="true" />
                      <span>{showHint ? currentExercise.hintText : 'Hint'}</span>
                    </button>
                  </div>
                )}
              </div>
            )}
            {currentExercise.type === 'speaking' && (
              <LessonSpeakingExercise
                key={currentExercise.id}
                exercise={currentExercise}
                apiUrl={speakingAccess.apiUrl}
                quota={speakingAccess.quota}
                getIdToken={speakingAccess.getIdToken}
                onQuotaUpdate={speakingAccess.setQuota}
                onPass={() => {
                  if (!awardedSpeakingIds.has(currentExercise.id)) {
                    setAwardedSpeakingIds((prev) => {
                      const next = new Set(prev);
                      next.add(currentExercise.id);
                      return next;
                    });
                    playSfx('correct');
                    vibrate('correct');
                  }
                  setSpeakingReadyToContinue(true);
                }}
                onSkip={() => {
                  // Skipping speaking never loses hearts, never blocks progression, and awards 0 speaking XP.
                  handleNext();
                }}
              />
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

      {/* Sticky Thumb-Reachable Bottom Action & Compact Feedback Sheet */}
      {phase === 'intro' && (
        <div className="lesson-action-dock">
          <div className="lesson-action-dock-inner">
            <div className="dock-cta-row">
              <button
                type="button"
                id="begin-exercises-btn"
                className="btn btn-primary dock-cta-btn"
                onClick={startLesson}
              >
                <span>{lesson.courseId === 'ms-to-en' ? 'Mula Pelajaran' : 'Begin Lesson'}</span>
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      {phase === 'playing' &&
        currentExercise &&
        (currentExercise.type !== 'speaking' || speakingReadyToContinue) && (
        <div
          className={`lesson-action-dock ${
            evaluation ? (evaluation.isCorrect ? 'dock-correct' : 'dock-incorrect') : ''
          }`}
        >
          <div className="lesson-action-dock-inner">
            {evaluation && (
              <div className="dock-feedback-strip" role="status" aria-live="polite">
                <div className="dock-feedback-header">
                  <div className="dock-feedback-title">
                    {evaluation.isCorrect ? (
                      <CheckCircle2 size={18} className="feedback-check-icon" aria-hidden="true" />
                    ) : (
                      <AlertCircle size={18} aria-hidden="true" />
                    )}
                    <span>
                      {feedbackHeadline
                        ? evaluation.isCorrect
                          ? `${feedbackHeadline.malay} Correct!`
                          : feedbackHeadline.malay
                        : evaluation.feedbackTitle}
                    </span>
                  </div>

                  <div className="dock-feedback-tools">
                    {currentExercise.audioText && currentExercise.audioLang && (
                      <AudioButton
                        audioId={currentExercise.audioId}
                        text={currentExercise.audioText}
                        lang={currentExercise.audioLang}
                        showSlow
                        compact
                        label="Hear"
                      />
                    )}
                    {hasLongerNote && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        aria-expanded={expandFeedbackDetails}
                        onClick={() => setExpandFeedbackDetails((v) => !v)}
                      >
                        <span>{expandFeedbackDetails ? 'Less' : 'More'}</span>
                        {expandFeedbackDetails ? (
                          <ChevronDown size={14} aria-hidden="true" />
                        ) : (
                          <ChevronUp size={14} aria-hidden="true" />
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {evaluation.acceptedWithTypo && evaluation.typoCorrection && (
                  <p className="dock-feedback-answer" style={{ color: 'var(--brand-primary-ink)' }}>
                    {evaluation.typoCorrection}
                  </p>
                )}

                {!evaluation.isCorrect && (
                  <>
                    <p className="dock-feedback-answer">
                      <strong>Correct answer:</strong> {currentExercise.standardAnswer}
                    </p>
                    {evaluation.diagnosticExplanation && (
                      <p className="dock-feedback-explain" data-testid="diagnostic-explanation" style={{ fontWeight: 600 }}>
                        {evaluation.diagnosticExplanation}
                      </p>
                    )}
                    {evaluation.correctExample && (
                      <p className="dock-feedback-tip" data-testid="diagnostic-example">
                        {evaluation.correctExample}
                      </p>
                    )}
                  </>
                )}

                {(evaluation.isCorrect || !evaluation.diagnosticExplanation) && (
                  <p
                    className={`dock-feedback-explain ${
                      evaluation.isCorrect && !expandFeedbackDetails ? 'clamped' : ''
                    }`}
                  >
                    {currentExercise.explanation}
                  </p>
                )}

                {currentExercise.usageTip && (expandFeedbackDetails || !evaluation.isCorrect) && (
                  <p className="dock-feedback-tip">Tip: {currentExercise.usageTip}</p>
                )}
              </div>
            )}

            <div className="dock-cta-row">
              {currentExercise.type !== 'speaking' && !evaluation ? (
                <button
                  type="submit"
                  form="lesson-exercise-form"
                  id="check-answer-btn"
                  className="btn btn-primary dock-cta-btn"
                  disabled={!canCheck}
                >
                  Check Answer
                </button>
              ) : (
                <button
                  type="button"
                  id="next-exercise-btn"
                  className="btn btn-primary dock-cta-btn"
                  onClick={handleNext}
                >
                  <span>{currentIdx + 1 < queue.length ? 'Continue' : 'Finish Lesson'}</span>
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
