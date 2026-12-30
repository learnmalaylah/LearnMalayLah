import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  MessageCircle,
  Send,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { useState } from 'react';
import { useSpeakingBetaAccess } from '../ai/speech/useSpeakingBetaAccess';
import { useAppState } from '../context/AppStateContext';
import { useGamificationFeedback } from '../context/GamificationFeedbackContext';
import type { RealLifeCharacterId, RealLifeOption, RealLifeScenario } from '../curriculum/realLifeScenarios';
import { evaluateTextAnswer, type EvaluationResult } from '../engine/evaluator';
import { buildAchievementEvent } from '../engine/gamificationCoordinator';
import { ArticulatedRimau } from './ArticulatedRimau';
import { AudioButton } from './AudioButton';
import { LessonSpeakingExercise } from './LessonSpeakingExercise';

interface RealLifePracticeSessionProps {
  scenario: RealLifeScenario;
  onExit: () => void;
}

function CharacterAvatar({ characterId, name }: { characterId: RealLifeCharacterId; name: string }) {
  const palette: Record<RealLifeCharacterId, { bg: string; shirt: string; accent: string }> = {
    'abang-mamak': { bg: '#FEF3C7', shirt: '#047857', accent: '#F59E0B' },
    'mak-cik-pasar': { bg: '#FCE7F3', shirt: '#BE185D', accent: '#F472B6' },
    'pemandu-lokal': { bg: '#DBEAFE', shirt: '#1D4ED8', accent: '#60A5FA' },
    'penyambut-hotel': { bg: '#EDE9FE', shirt: '#5B21B6', accent: '#A78BFA' },
    'rakan-baru': { bg: '#DCFCE7', shirt: '#0F766E', accent: '#34D399' },
    'petugas-bantuan': { bg: '#FFEDD5', shirt: '#C2410C', accent: '#FB923C' },
  };
  const colors = palette[characterId];
  return (
    <svg
      width="56"
      height="56"
      viewBox="0 0 64 64"
      role="img"
      aria-label={name}
      style={{ borderRadius: '16px', flexShrink: 0 }}
    >
      <rect width="64" height="64" rx="16" fill={colors.bg} />
      <circle cx="32" cy="24" r="11" fill="#FDBA74" stroke="#78350F" strokeWidth="1.8" />
      <path d="M21 22 C22 12, 42 12, 43 22 C39 17, 25 17, 21 22 Z" fill="#1F2937" />
      <circle cx="28" cy="24" r="1.5" fill="#1F2937" />
      <circle cx="36" cy="24" r="1.5" fill="#1F2937" />
      <path d="M28 29 Q32 32 36 29" fill="none" stroke="#78350F" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M14 58 C16 42, 48 42, 50 58 Z" fill={colors.shirt} />
      <circle cx="32" cy="46" r="4" fill={colors.accent} />
    </svg>
  );
}

export function RealLifePracticeSession({ scenario, onExit }: RealLifePracticeSessionProps) {
  const { recordScenarioCompletion, recordMistake } = useAppState();
  const { triggerCelebration } = useGamificationFeedback();
  const speakingAccess = useSpeakingBetaAccess();

  const [nodeId, setNodeId] = useState<string>(scenario.startNodeId);
  const [showTranslations, setShowTranslations] = useState(true);
  const [typedInput, setTypedInput] = useState('');
  const [turnFeedback, setTurnFeedback] = useState<{
    isNatural: boolean;
    message: string;
    example?: string;
    nextNodeId?: string;
    isTerminal?: boolean;
  } | null>(null);
  const [turnsTotal, setTurnsTotal] = useState(0);
  const [turnsGood, setTurnsGood] = useState(0);
  const [history, setHistory] = useState<Array<{ speaker: string; line: string }>>([]);
  const [summary, setSummary] = useState<{
    accuracy: number;
    xpAwarded: number;
    firstCompletion: boolean;
  } | null>(null);

  const isMsUi = scenario.courseId === 'ms-to-en';
  const currentTurn = scenario.nodes[nodeId];

  const finishScenario = (goodCount: number, totalCount: number) => {
    const accuracy = totalCount > 0 ? Math.round((goodCount / totalCount) * 100) : 100;
    const res = recordScenarioCompletion({
      scenarioId: scenario.id,
      courseId: scenario.courseId,
      accuracyPercent: accuracy,
      xpEarned: 25,
      minutesSpent: scenario.estimatedMinutes,
    });
    if (res.firstCompletion) {
      triggerCelebration(
        buildAchievementEvent({
          achievementId: `real-life-${scenario.id}`,
          category: 'vocab-mastery',
          title: isMsUi ? 'Perbualan Situasi Selesai!' : 'Real-Life Conversation Complete!',
          malaySubtitle: scenario.locationLabel,
          description: scenario.culturalTakeaway,
          metricValue: res.xpAwarded > 0 ? `+${res.xpAwarded} XP` : `${accuracy}%`,
          isMsUi,
        }),
      );
    }
    setSummary({ accuracy, xpAwarded: res.xpAwarded, firstCompletion: res.firstCompletion });
  };

  const advanceTurn = (nextId?: string, terminal?: boolean, nextGood = turnsGood, nextTotal = turnsTotal) => {
    setTurnFeedback(null);
    setTypedInput('');
    if (terminal || !nextId || !scenario.nodes[nextId]) {
      finishScenario(nextGood, nextTotal);
      return;
    }
    setNodeId(nextId);
  };

  const handleSelectOption = (opt: RealLifeOption) => {
    if (turnFeedback || !currentTurn) return;
    const nextTotal = turnsTotal + 1;
    const nextGood = turnsGood + (opt.isNatural ? 1 : 0);
    setTurnsTotal(nextTotal);
    setTurnsGood(nextGood);
    setHistory((prev) => [
      ...prev,
      { speaker: currentTurn.speakerName, line: currentTurn.speakerLine },
      { speaker: 'You', line: opt.label },
    ]);
    if (!opt.isNatural) {
      recordMistake({
        courseId: scenario.courseId,
        lessonId: scenario.id,
        exerciseId: `${scenario.id}-${currentTurn.id}`,
        exerciseType: 'dialogue-choice',
        category: currentTurn.kind === 'listening' ? 'listening' : 'vocab',
        prompt: currentTurn.prompt,
        expectedAnswer: currentTurn.options?.find((o) => o.isNatural)?.label ?? opt.label,
        userInput: opt.label,
      });
    }
    setTurnFeedback({
      isNatural: opt.isNatural,
      message: opt.feedback,
      nextNodeId: opt.nextNodeId,
      isTerminal: currentTurn.isTerminal || !scenario.nodes[opt.nextNodeId],
    });
  };

  const handleTypingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentTurn || !currentTurn.expectedPhrase || turnFeedback) return;
    const res: EvaluationResult = evaluateTextAnswer(
      typedInput,
      currentTurn.expectedPhrase,
      currentTurn.acceptedVariants ?? [],
      { allowTypos: true },
    );
    const nextTotal = turnsTotal + 1;
    const nextGood = turnsGood + (res.isCorrect ? 1 : 0);
    setTurnsTotal(nextTotal);
    setTurnsGood(nextGood);
    setHistory((prev) => [
      ...prev,
      { speaker: currentTurn.speakerName, line: currentTurn.speakerLine },
      { speaker: 'You', line: typedInput.trim() || currentTurn.expectedPhrase || '' },
    ]);
    if (!res.isCorrect) {
      recordMistake({
        courseId: scenario.courseId,
        lessonId: scenario.id,
        exerciseId: `${scenario.id}-${currentTurn.id}`,
        exerciseType: 'translation',
        category: res.mistakeCategory ?? 'vocab',
        prompt: currentTurn.prompt,
        expectedAnswer: currentTurn.expectedPhrase,
        userInput: typedInput.trim(),
      });
    }
    setTurnFeedback({
      isNatural: res.isCorrect,
      message: res.isCorrect
        ? res.typoCorrection ?? res.feedbackTitle
        : res.diagnosticExplanation ?? `Natural phrase: "${currentTurn.expectedPhrase}"`,
      example: res.correctExample,
      nextNodeId: currentTurn.nextNodeId,
      isTerminal: currentTurn.isTerminal,
    });
  };

  if (summary) {
    return (
      <div className="card-elevated card-padded animate-rise" data-testid="real-life-summary" style={{ display: 'grid', gap: '16px', textAlign: 'center' }}>
        <div style={{ width: '132px', height: '140px', margin: '0 auto' }}>
          <ArticulatedRimau pose="celebrate" expression="celebrating" withBackpack />
        </div>
        <div>
          <span className="badge badge-culture" style={{ marginBottom: '8px' }}>
            <Trophy size={14} aria-hidden="true" />
            <span>{isMsUi ? 'Perbualan Selesai!' : 'Conversation Complete!'}</span>
          </span>
          <h2 style={{ margin: '4px 0', fontSize: '1.35rem' }}>{scenario.title}</h2>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            {scenario.locationLabel}
          </p>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <span className="badge badge-standard" style={{ padding: '6px 12px', fontSize: '0.88rem' }}>
            <CheckCircle2 size={14} aria-hidden="true" />
            <span>Accuracy: {summary.accuracy}%</span>
          </span>
          <span className="badge badge-culture" style={{ padding: '6px 12px', fontSize: '0.88rem' }}>
            <Sparkles size={14} aria-hidden="true" />
            <span>{summary.xpAwarded > 0 ? `+${summary.xpAwarded} XP` : 'Practised again!'}</span>
          </span>
        </div>

        <div className="card" style={{ padding: '12px 14px', textAlign: 'left', background: 'var(--bg-elevated)' }}>
          <strong style={{ fontSize: '0.84rem', display: 'block', marginBottom: '4px' }}>
            {isMsUi ? 'Nota Budaya Malaysia' : 'Malaysian Cultural Note'}
          </strong>
          <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
            {scenario.culturalTakeaway}
          </p>
        </div>

        <button type="button" className="btn btn-primary btn-lg" onClick={onExit}>
          {isMsUi ? 'Kembali ke Ulang Kaji' : 'Back to Review'}
        </button>
      </div>
    );
  }

  if (!currentTurn) return null;

  return (
    <div className="card-elevated card-padded animate-rise" data-testid="real-life-session" style={{ display: 'grid', gap: '14px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onExit}>
          <ArrowLeft size={15} aria-hidden="true" />
          <span>{isMsUi ? 'Keluar' : 'Exit'}</span>
        </button>
        <span className="badge badge-neutral">{scenario.locationLabel}</span>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => setShowTranslations((v) => !v)}
          aria-pressed={showTranslations}
        >
          {showTranslations ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
          <span>{showTranslations ? 'Hide' : 'Show'} translation</span>
        </button>
      </div>

      {/* Previous dialogue transcript */}
      {history.length > 0 && (
        <div style={{ display: 'grid', gap: '6px', opacity: 0.78, fontSize: '0.82rem' }}>
          {history.slice(-2).map((h, i) => (
            <div key={i} style={{ padding: '6px 10px', borderRadius: '10px', background: 'var(--bg-subtle)' }}>
              <strong>{h.speaker}:</strong> {h.line}
            </div>
          ))}
        </div>
      )}

      {/* Active Malaysian character speech bubble */}
      <div
        className="card"
        style={{
          padding: '14px',
          display: 'flex',
          gap: '12px',
          alignItems: 'flex-start',
          background: 'var(--bg-elevated)',
        }}
      >
        <CharacterAvatar characterId={scenario.characterId} name={scenario.characterName} />
        <div style={{ flex: 1, display: 'grid', gap: '6px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <strong style={{ fontSize: '0.9rem' }}>{currentTurn.speakerName}</strong>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
              {scenario.characterRole}
            </span>
          </div>
          <p style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, lineHeight: 1.4 }}>
            “{currentTurn.speakerLine}”
          </p>
          {showTranslations && (
            <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              {currentTurn.speakerTranslation}
            </p>
          )}
          {currentTurn.speakerAudioId && (
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '4px' }}>
              <AudioButton
                audioId={currentTurn.speakerAudioId}
                text={currentTurn.speakerLine}
                lang={currentTurn.audioLang}
                showSlow
                label="Listen"
              />
            </div>
          )}
        </div>
      </div>

      {/* Prompt + Rimau companion hint */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <div style={{ width: '52px', height: '54px', flexShrink: 0 }}>
          <ArticulatedRimau
            pose={turnFeedback ? (turnFeedback.isNatural ? 'celebrate' : 'shy') : 'speaking'}
            expression={turnFeedback ? (turnFeedback.isNatural ? 'happy' : 'nervous') : 'focused'}
          />
        </div>
        <div style={{ display: 'grid', gap: '2px' }}>
          <strong style={{ fontSize: '0.94rem' }}>{currentTurn.prompt}</strong>
          {currentTurn.registerHint && (
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              {currentTurn.registerHint}
            </span>
          )}
        </div>
      </div>

      {/* Choice / Listening Turn */}
      {(currentTurn.kind === 'choice' || currentTurn.kind === 'listening') && currentTurn.options && (
        <div style={{ display: 'grid', gap: '10px' }}>
          {currentTurn.options.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className="btn btn-secondary"
              disabled={Boolean(turnFeedback)}
              onClick={() => handleSelectOption(opt)}
              style={{
                justifyContent: 'flex-start',
                textAlign: 'left',
                padding: '12px 14px',
                height: 'auto',
                display: 'grid',
                gap: '3px',
              }}
            >
              <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>{opt.label}</span>
              {showTranslations && (
                <span style={{ fontSize: '0.8rem', opacity: 0.82 }}>
                  {opt.translation}
                  {opt.registerNote ? ` · ${opt.registerNote}` : ''}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Typing Turn */}
      {currentTurn.kind === 'typing' && (
        <form onSubmit={handleTypingSubmit} style={{ display: 'grid', gap: '10px' }}>
          <input
            type="text"
            className="input"
            value={typedInput}
            onChange={(e) => setTypedInput(e.target.value)}
            disabled={Boolean(turnFeedback)}
            placeholder={isMsUi ? 'Taip jawapan anda di sini...' : 'Type your reply here...'}
            aria-label="Conversation reply"
            style={{ minHeight: '46px' }}
          />
          {!turnFeedback && (
            <button type="submit" className="btn btn-primary" disabled={!typedInput.trim()}>
              <Send size={15} aria-hidden="true" />
              <span>{isMsUi ? 'Semak Jawapan' : 'Send Reply'}</span>
            </button>
          )}
        </form>
      )}

      {/* Optional Speaking Turn (respects existing quotas, Web Speech fallback, Type instead, and Skip!) */}
      {currentTurn.kind === 'speaking-optional' && currentTurn.expectedPhrase && (
        <div style={{ display: 'grid', gap: '10px' }}>
          {speakingAccess.authorized ? (
            <LessonSpeakingExercise
              exercise={{
                id: `${scenario.id}-${currentTurn.id}`,
                type: 'speaking',
                speakingVariant: 'listen-repeat',
                prompt: currentTurn.prompt,
                standardAnswer: currentTurn.expectedPhrase,
                acceptedVariants: currentTurn.acceptedVariants ?? [],
                meaning: currentTurn.expectedTranslation ?? '',
                audioId: currentTurn.targetAudioId,
                audioText: currentTurn.expectedPhrase,
                audioLang: currentTurn.audioLang,
                register: 'conversational',
                explanation: scenario.culturalTakeaway,
                reviewStatus: 'REVIEW_REQUIRED',
                sourceNotes: 'Real-life Malaysian conversation practice (provisional; native review pending).',
              }}
              apiUrl={speakingAccess.apiUrl}
              quota={speakingAccess.quota}
              getIdToken={speakingAccess.getIdToken}
              onQuotaUpdate={speakingAccess.setQuota}
              onPass={() => {
                const nextTotal = turnsTotal + 1;
                const nextGood = turnsGood + 1;
                setTurnsTotal(nextTotal);
                setTurnsGood(nextGood);
                finishScenario(nextGood, nextTotal);
              }}
              onSkip={() => finishScenario(turnsGood, turnsTotal)}
            />
          ) : (
            <form onSubmit={handleTypingSubmit} style={{ display: 'grid', gap: '10px' }}>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <MessageCircle size={15} aria-hidden="true" />
                <span>
                  {isMsUi
                    ? 'Taip frasa sasaran (atau langkau bila-bila masa):'
                    : 'Type the target phrase below (or finish now):'}
                </span>
              </div>
              <input
                type="text"
                className="input"
                value={typedInput}
                onChange={(e) => setTypedInput(e.target.value)}
                placeholder={currentTurn.expectedPhrase}
                style={{ minHeight: '46px' }}
              />
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button type="submit" className="btn btn-primary" disabled={!typedInput.trim()}>
                  <span>{isMsUi ? 'Hantar' : 'Submit'}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => finishScenario(turnsGood, turnsTotal)}
                >
                  <span>{isMsUi ? 'Langkau & Tamat' : 'Skip & Finish'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Contextual feedback & continue */}
      {turnFeedback && (
        <div
          className="card"
          role="status"
          style={{
            padding: '12px 14px',
            borderColor: turnFeedback.isNatural ? 'var(--brand-primary)' : '#d97706',
            background: turnFeedback.isNatural ? 'var(--brand-primary-soft)' : 'rgba(245, 158, 11, 0.1)',
            display: 'grid',
            gap: '8px',
          }}
        >
          <strong style={{ fontSize: '0.92rem' }}>{turnFeedback.message}</strong>
          {turnFeedback.example && (
            <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              {turnFeedback.example}
            </span>
          )}
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => advanceTurn(turnFeedback.nextNodeId, turnFeedback.isTerminal)}
          >
            {turnFeedback.isTerminal
              ? isMsUi
                ? 'Lihat Ringkasan'
                : 'View Summary'
              : isMsUi
                ? 'Teruskan Perbualan'
                : 'Continue Conversation'}
          </button>
        </div>
      )}
    </div>
  );
}
