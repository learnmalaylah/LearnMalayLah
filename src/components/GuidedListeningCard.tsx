import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Headphones,
  Pause,
  Play,
  RotateCcw,
  Turtle,
  Volume2,
} from 'lucide-react';
import { getAudioAlignment } from '../curriculum/audioAlignments';
import type { GuidedListeningExercise, GuidedListeningTappableWord } from '../curriculum/types';
import { pauseSpeech, playLessonAudio, resumeSpeech, stopSpeech } from '../engine/speech';

interface GuidedListeningCardProps {
  exercise: GuidedListeningExercise;
  isMsUi: boolean;
  selectedOption: string;
  evaluated: boolean;
  onSelectOption: (optionId: string) => void;
}

function formatClock(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const total = Math.floor(sec);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function normalizeToken(word: string): string {
  return word
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/^[^a-z0-9']+|[^a-z0-9']+$/g, '');
}

const MODE_LABELS: Record<
  GuidedListeningExercise['mode'],
  { en: string; ms: string }
> = {
  'read-along': { en: 'Listen & Read Along', ms: 'Dengar & Baca Bersama' },
  meaning: { en: 'Listen & Choose Meaning', ms: 'Dengar & Pilih Maksud' },
  'missing-word': { en: 'Listen & Fill Missing Word', ms: 'Dengar & Lengkapkan Kata' },
  passage: { en: 'Short Passage', ms: 'Petikan Pendek' },
  independent: { en: 'Independent Listening', ms: 'Pendengaran Kendiri' },
  dialogue: { en: 'Short Dialogue', ms: 'Dialog Pendek' },
};

export function GuidedListeningCard({
  exercise,
  isMsUi,
  selectedOption,
  evaluated,
  onSelectOption,
}: GuidedListeningCardProps) {
  const defaultTranscriptVisible =
    exercise.transcriptDefaultVisible ?? exercise.mode !== 'independent';

  const alignment = useMemo(() => getAudioAlignment(exercise.audioId), [exercise.audioId]);

  const [transcriptVisible, setTranscriptVisible] = useState(defaultTranscriptVisible);
  const [playState, setPlayState] = useState<'idle' | 'playing' | 'paused'>('idle');
  const [activeSpeed, setActiveSpeed] = useState<'normal' | 'slow'>('normal');
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(() => alignment?.durationSec ?? 0);
  const [playingWordKey, setPlayingWordKey] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, [exercise.id]);

  const tappableMap = useMemo(() => {
    const map = new Map<string, GuidedListeningTappableWord>();
    for (const item of exercise.tappableWords ?? []) {
      const key = normalizeToken(item.word);
      if (key) map.set(key, item);
    }
    return map;
  }, [exercise.tappableWords]);

  const startPlayback = (slow: boolean) => {
    setPlayingWordKey(null);
    setActiveSpeed(slow ? 'slow' : 'normal');
    setCurrentTime(0);
    const res = playLessonAudio({
      audioId: exercise.audioId,
      text: exercise.audioText ?? exercise.transcript,
      lang: exercise.audioLang ?? 'ms-MY',
      slow,
      onStart: () => setPlayState('playing'),
      onProgress: (cur, dur) => {
        setCurrentTime(cur);
        if (dur > 0) setDuration(dur);
      },
      onEnd: () => {
        setPlayState('idle');
      },
    });
    if (!res.ok) {
      setPlayState('idle');
    }
  };

  const handlePrimaryListen = () => {
    if (playState === 'playing' && activeSpeed === 'normal') {
      if (pauseSpeech()) {
        setPlayState('paused');
        return;
      }
    }
    if (playState === 'paused' && activeSpeed === 'normal') {
      if (resumeSpeech()) {
        setPlayState('playing');
        return;
      }
    }
    startPlayback(false);
  };

  const handleSlowListen = () => {
    if (playState === 'playing' && activeSpeed === 'slow') {
      if (pauseSpeech()) {
        setPlayState('paused');
        return;
      }
    }
    if (playState === 'paused' && activeSpeed === 'slow') {
      if (resumeSpeech()) {
        setPlayState('playing');
        return;
      }
    }
    startPlayback(true);
  };

  const handleReplay = () => {
    startPlayback(activeSpeed === 'slow');
  };

  const handleTapWord = (entry: GuidedListeningTappableWord, key: string) => {
    setPlayState('idle');
    setPlayingWordKey(key);
    const res = playLessonAudio({
      audioId: entry.audioId,
      text: entry.audioText,
      lang: entry.audioLang,
      slow: false,
      onEnd: () => setPlayingWordKey(null),
    });
    if (!res.ok) setPlayingWordKey(null);
  };

  const hiddenNorm = exercise.hiddenWord ? normalizeToken(exercise.hiddenWord) : '';

  const renderWordsWithTaps = (text: string, prefixKey: string) => {
    const tokens = text.split(/(\s+)/);
    return tokens.map((tok, i) => {
      if (/^\s+$/.test(tok)) return <span key={`${prefixKey}-sp-${i}`}>{tok}</span>;
      const norm = normalizeToken(tok);
      // Mask the hidden word in missing-word mode before submission so answers never leak
      if (exercise.mode === 'missing-word' && hiddenNorm && norm === hiddenNorm && !evaluated) {
        const trailingPunct = tok.match(/[.,!?;:]+$/)?.[0] ?? '';
        return (
          <span key={`${prefixKey}-blank-${i}`}>
            <span className="guided-blank-slot" aria-label={isMsUi ? 'perkataan tersembunyi' : 'missing word'}>
              _____
            </span>
            {trailingPunct}
          </span>
        );
      }

      const tappable = tappableMap.get(norm);
      if (tappable) {
        const wordKey = `${prefixKey}-${i}-${tappable.audioId}`;
        const isWordPlaying = playingWordKey === wordKey;
        return (
          <button
            key={wordKey}
            type="button"
            className={`guided-tappable-word ${isWordPlaying ? 'is-speaking' : ''}`}
            onClick={() => handleTapWord(tappable, wordKey)}
            aria-label={`${isMsUi ? 'Dengar perkataan' : 'Listen to word'}: ${tappable.audioText}`}
          >
            {tok}
          </button>
        );
      }

      return <span key={`${prefixKey}-w-${i}`}>{tok}</span>;
    });
  };

  const progressPct =
    duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : playState === 'playing' ? 18 : 0;

  // Determine active aligned segment strictly from verified alignment timestamps (never fabricated)
  const activeSegmentIdx = useMemo(() => {
    if (
      !alignment ||
      alignment.mode === 'static-transcript' ||
      alignment.segments.length === 0 ||
      (playState !== 'playing' && playState !== 'paused')
    ) {
      return -1;
    }
    return alignment.segments.findIndex(
      (seg) => currentTime >= seg.startSec && currentTime <= seg.endSec + 0.08,
    );
  }, [alignment, currentTime, playState]);

  const modeBadge = MODE_LABELS[exercise.mode][isMsUi ? 'ms' : 'en'];

  return (
    <div className="guided-listening-wrap">
      {/* Blue Listen & Learn Audio Console */}
      <div className="guided-audio-panel">
        <div className="guided-panel-header">
          <span className="guided-mode-pill">
            <Headphones size={14} aria-hidden="true" />
            <span>{modeBadge}</span>
          </span>

          <div className="guided-panel-tools">
            {exercise.mode === 'independent' && (
              <button
                type="button"
                className="guided-toggle-btn"
                onClick={() => setTranscriptVisible((v) => !v)}
              >
                {transcriptVisible ? (
                  <EyeOff size={15} aria-hidden="true" />
                ) : (
                  <Eye size={15} aria-hidden="true" />
                )}
                <span>
                  {transcriptVisible
                    ? isMsUi
                      ? 'Sembunyi Teks'
                      : 'Hide Transcript'
                    : isMsUi
                      ? 'Tunjuk Teks'
                      : 'Show Transcript'}
                </span>
              </button>
            )}
            <button
              type="button"
              className="guided-replay-btn"
              onClick={handleReplay}
              aria-label={isMsUi ? 'Ulang audio' : 'Replay audio'}
              title={isMsUi ? 'Ulang' : 'Replay'}
            >
              <RotateCcw size={16} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Equal-sized Listen & Slow Primary Controls (48px min height) */}
        <div className="guided-controls-row">
          <button
            type="button"
            className={`guided-play-btn primary ${playState === 'playing' && activeSpeed === 'normal' ? 'is-active' : ''}`}
            onClick={handlePrimaryListen}
            aria-pressed={playState === 'playing' && activeSpeed === 'normal'}
          >
            {playState === 'playing' && activeSpeed === 'normal' ? (
              <Pause size={18} aria-hidden="true" />
            ) : (
              <Play size={18} fill="currentColor" aria-hidden="true" />
            )}
            <span>
              {playState === 'playing' && activeSpeed === 'normal'
                ? isMsUi
                  ? 'Jeda'
                  : 'Pause'
                : playState === 'paused' && activeSpeed === 'normal'
                  ? isMsUi
                    ? 'Sambung'
                    : 'Resume'
                  : isMsUi
                    ? 'Dengar'
                    : 'Listen'}
            </span>
          </button>

          <button
            type="button"
            className={`guided-play-btn slow ${playState === 'playing' && activeSpeed === 'slow' ? 'is-active' : ''}`}
            onClick={handleSlowListen}
            aria-pressed={playState === 'playing' && activeSpeed === 'slow'}
          >
            {playState === 'playing' && activeSpeed === 'slow' ? (
              <Pause size={18} aria-hidden="true" />
            ) : (
              <Turtle size={18} aria-hidden="true" />
            )}
            <span>
              {playState === 'playing' && activeSpeed === 'slow'
                ? isMsUi
                  ? 'Jeda'
                  : 'Pause'
                : isMsUi
                  ? 'Perlahan'
                  : 'Slow'}
            </span>
          </button>
        </div>

        {/* Playback Progress Indicator */}
        <div className="guided-progress-row" aria-label={isMsUi ? 'Kemajuan audio' : 'Audio playback progress'}>
          <div className="guided-progress-track">
            <div className="guided-progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
          <span className="guided-progress-time">
            {formatClock(currentTime)} / {formatClock(duration)}
          </span>
        </div>

        {/* Transcript Box (Visible by default for beginners; penalty-free toggle for independent mode) */}
        {transcriptVisible && (
          <div className="guided-transcript-box" aria-live="off">
            {exercise.dialogueLines && exercise.dialogueLines.length > 0 ? (
              <div className="guided-dialogue-list">
                {exercise.dialogueLines.map((line, lineIdx) => {
                  const isLineActive =
                    alignment?.mode === 'verified-phrase' && activeSegmentIdx === lineIdx;
                  return (
                    <div
                      key={`${line.speaker}-${lineIdx}`}
                      className={`guided-dialogue-turn ${isLineActive ? 'is-highlighted' : ''}`}
                    >
                      <span className="guided-speaker-tag">{line.speaker}</span>
                      <span className="guided-turn-text">
                        {renderWordsWithTaps(line.text, `dl-${lineIdx}`)}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : alignment && alignment.mode !== 'static-transcript' && alignment.segments.length > 0 ? (
              <p className="guided-transcript-text">
                {alignment.segments.map((seg, segIdx) => (
                  <span
                    key={`seg-${segIdx}`}
                    className={`guided-segment ${activeSegmentIdx === segIdx ? 'is-highlighted' : ''}`}
                  >
                    {renderWordsWithTaps(seg.text, `seg-${segIdx}`)}
                    {segIdx < alignment.segments.length - 1 ? ' ' : ''}
                  </span>
                ))}
              </p>
            ) : (
              <p className="guided-transcript-text">
                {renderWordsWithTaps(exercise.transcript, 'tr')}
              </p>
            )}

            {tappableMap.size > 0 && (
              <div className="guided-tap-hint">
                <Volume2 size={13} aria-hidden="true" />
                <span>
                  {isMsUi
                    ? 'Ketik perkataan bergaris untuk dengar sebutan.'
                    : 'Tap underlined words to hear individual pronunciation.'}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Comprehension Question Beneath Transcript */}
      <div className="guided-question-block">
        <p className="guided-question-text">{exercise.questionPrompt}</p>

        <div className="option-grid" role="radiogroup" aria-label="Listening comprehension choices">
          {exercise.options.map((opt, idx) => {
            const isSelected = selectedOption === opt.id;
            const isCorrectOpt = opt.id === exercise.correctOptionId;
            const stateClass = evaluated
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
                disabled={evaluated}
                className={`option-btn ${stateClass}`}
                onClick={() => onSelectOption(opt.id)}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                  <span className="option-key" aria-hidden="true">
                    {idx + 1}
                  </span>
                  <span>{opt.label}</span>
                </span>
                {evaluated && isCorrectOpt && (
                  <span className="option-state-icon" aria-hidden="true">
                    <CheckCircle2 size={17} />
                  </span>
                )}
                {evaluated && !isCorrectOpt && isSelected && (
                  <span className="option-state-icon" aria-hidden="true">
                    <AlertCircle size={17} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Post-submission Translation & Vocabulary Breakdown (never shown before submission) */}
      {evaluated && (
        <div className="guided-post-reveal">
          <div className="guided-translation-line">
            <strong>{isMsUi ? 'Terjemahan:' : 'Translation:'}</strong>{' '}
            <span>{exercise.transcriptTranslation}</span>
          </div>
          {exercise.vocabBreakdown && exercise.vocabBreakdown.length > 0 && (
            <div className="guided-vocab-chips">
              {exercise.vocabBreakdown.map((item) => (
                <span key={`${item.word}-${item.meaning}`} className="guided-vocab-chip">
                  <strong>{item.word}</strong> = {item.meaning}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
