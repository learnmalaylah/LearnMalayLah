import { Square, Turtle, Volume2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAppState } from '../context/AppStateContext';
import { playLessonAudio, stopSpeech } from '../engine/speech';

interface AudioButtonProps {
  audioId?: string;
  text: string;
  lang: 'ms-MY' | 'en-US';
  showSlow?: boolean;
  compact?: boolean;
  label?: string;
}

export function AudioButton({
  audioId,
  text,
  lang,
  showSlow = false,
  compact = false,
  label = 'Listen',
}: AudioButtonProps) {
  const { state } = useAppState();
  const [playingMode, setPlayingMode] = useState<'normal' | 'slow' | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, [text, audioId]);

  const handlePlay = (mode: 'normal' | 'slow') => {
    if (playingMode === mode) {
      stopSpeech();
      setPlayingMode(null);
      return;
    }

    if (!state.profile.audioEnabled) {
      setStatusMessage('Audio is muted in Settings.');
      return;
    }

    const result = playLessonAudio({
      audioId,
      text,
      lang,
      rate: state.profile.speechRate,
      slow: mode === 'slow',
      onStart: () => setPlayingMode(mode),
      onEnd: () => setPlayingMode(null),
    });

    if (!result.ok) {
      setPlayingMode(null);
      setStatusMessage(
        result.source === 'pending-recording'
          ? 'Kore/Aoede audio queued (free-tier batch) — read transcript above.'
          : 'Audio unavailable in this browser — use the text transcript.',
      );
    } else {
      setStatusMessage(null);
    }
  };

  const isNormalPlaying = playingMode === 'normal';
  const isSlowPlaying = playingMode === 'slow';

  return (
    <div style={{ display: 'inline-flex', flexDirection: 'column', gap: '6px' }}>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <button
          type="button"
          className={`btn ${isNormalPlaying ? 'btn-primary' : 'btn-secondary'} ${compact ? 'btn-sm' : ''}`}
          onClick={() => handlePlay('normal')}
          aria-label={isNormalPlaying ? `Stop audio: ${text}` : `Play audio: ${text}`}
          aria-pressed={isNormalPlaying}
        >
          {isNormalPlaying ? (
            <Square size={15} aria-hidden="true" />
          ) : (
            <Volume2 size={18} aria-hidden="true" />
          )}
          <span>{isNormalPlaying ? 'Stop' : label}</span>
        </button>

        {showSlow && (
          <button
            type="button"
            className={`btn ${isSlowPlaying ? 'btn-primary' : 'btn-secondary'} btn-sm`}
            onClick={() => handlePlay('slow')}
            aria-label={isSlowPlaying ? `Stop slow audio: ${text}` : `Play slow audio: ${text}`}
            aria-pressed={isSlowPlaying}
          >
            {isSlowPlaying ? (
              <Square size={14} aria-hidden="true" />
            ) : (
              <Turtle size={16} aria-hidden="true" />
            )}
            <span>{isSlowPlaying ? 'Stop' : 'Slow'}</span>
          </button>
        )}
      </div>

      {statusMessage && (
        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }} role="status">
          {statusMessage}
        </span>
      )}
    </div>
  );
}
