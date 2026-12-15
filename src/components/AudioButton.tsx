import { Turtle, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { useAppState } from '../context/AppStateContext';
import { speakText } from '../engine/speech';

interface AudioButtonProps {
  text: string;
  lang: 'ms-MY' | 'en-US';
  showSlow?: boolean;
  compact?: boolean;
  label?: string;
}

export function AudioButton({
  text,
  lang,
  showSlow = false,
  compact = false,
  label = 'Listen',
}: AudioButtonProps) {
  const { state } = useAppState();
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handlePlay = (rate: number) => {
    if (!state.profile.audioEnabled) {
      setStatusMessage('Audio preview is muted in Settings.');
      return;
    }
    const ok = speakText(text, lang, rate);
    if (!ok) {
      setStatusMessage('Device speech preview is unavailable in this browser — use the text transcript.');
    } else {
      setStatusMessage(null);
    }
  };

  return (
    <div style={{ display: 'inline-flex', flexDirection: 'column', gap: '6px' }}>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <button
          type="button"
          className={`btn btn-secondary ${compact ? 'btn-sm' : ''}`}
          onClick={() => handlePlay(state.profile.speechRate)}
          aria-label={`Play device audio preview: ${text}`}
        >
          <Volume2 size={18} aria-hidden="true" />
          <span>{label}</span>
        </button>
        {showSlow && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => handlePlay(0.68)}
            aria-label={`Play slow device audio preview: ${text}`}
          >
            <Turtle size={16} aria-hidden="true" />
            <span>Slow</span>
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
