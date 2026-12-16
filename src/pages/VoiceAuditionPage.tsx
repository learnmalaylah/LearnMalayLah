import { ArrowLeft, Check, Moon, Play, Square, Sun, Turtle, Volume2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AUDITION_MODEL, AUDITION_SAMPLES, type AuditionSample } from '../audio/auditionSamples';
import { BrandLogo } from '../components/BrandLogo';
import { useAppState } from '../context/AppStateContext';

interface PhraseGroup {
  id: string;
  lang: 'ms-MY' | 'en-US';
  category: string;
  text: string;
  translation: string;
  clips: AuditionSample[];
}

export default function VoiceAuditionPage() {
  const { resolvedTheme, updateProfile } = useAppState();
  const [activeTab, setActiveTab] = useState<'ms-MY' | 'en-US'>('ms-MY');
  const [playingSlug, setPlayingSlug] = useState<string | null>(null);
  const [playbackRate, setPlaybackRate] = useState<number>(1.0);
  const [preferredMs, setPreferredMs] = useState<string>('Kore');
  const [preferredEn, setPreferredEn] = useState<string>('Aoede');
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const audioMapRef = useRef<Record<string, HTMLAudioElement | null>>({});

  useEffect(() => {
    const map = audioMapRef.current;
    return () => {
      Object.values(map).forEach((el) => {
        if (el) el.pause();
      });
    };
  }, []);

  useEffect(() => {
    for (const clip of AUDITION_SAMPLES) {
      const el = audioMapRef.current[clip.slug];
      if (el) {
        el.playbackRate = clip.slow ? 1.0 : playbackRate;
      }
    }
  }, [playbackRate, activeTab]);

  const groups = useMemo<PhraseGroup[]>(() => {
    const map = new Map<string, PhraseGroup>();
    for (const clip of AUDITION_SAMPLES) {
      if (clip.lang !== activeTab) continue;
      const existing = map.get(clip.id);
      if (existing) {
        existing.clips.push(clip);
      } else {
        map.set(clip.id, {
          id: clip.id,
          lang: clip.lang,
          category: clip.category,
          text: clip.text,
          translation: clip.translation,
          clips: [clip],
        });
      }
    }
    return Array.from(map.values());
  }, [activeTab]);

  const stopAllExcept = (keepSlug?: string) => {
    Object.entries(audioMapRef.current).forEach(([slug, el]) => {
      if (el && slug !== keepSlug) {
        el.pause();
        el.currentTime = 0;
      }
    });
    if (!keepSlug) {
      setPlayingSlug(null);
    }
  };

  const stopCurrent = () => {
    stopAllExcept();
    setPlaybackError(null);
  };

  const playClip = (clip: AuditionSample) => {
    setPlaybackError(null);
    const el = audioMapRef.current[clip.slug];
    if (!el) return;

    if (playingSlug === clip.slug && !el.paused) {
      el.pause();
      el.currentTime = 0;
      setPlayingSlug(null);
      return;
    }

    stopAllExcept(clip.slug);
    el.currentTime = 0;
    el.playbackRate = clip.slow ? 1.0 : playbackRate;
    setPlayingSlug(clip.slug);
    void el.play().catch((err: unknown) => {
      setPlayingSlug(null);
      setPlaybackError(
        err instanceof Error
          ? `Audio playback blocked or failed: ${err.message}`
          : 'Audio playback could not start. Click the play icon on the audio bar directly.',
      );
    });
  };

  const totalKb = Math.round(AUDITION_SAMPLES.reduce((sum, s) => sum + s.bytes, 0) / 1024);

  return (
    <div style={{ minHeight: '100dvh', paddingBottom: '48px' }}>
      <header className="app-header">
        <div className="container app-header-inner">
          <Link to="/" className="brand-lockup" aria-label="LearnMalayLah Home">
            <BrandLogo size={34} />
            <span>LearnMalayLah</span>
          </Link>

          <div className="header-actions">
            <Link to="/learn" className="btn btn-ghost btn-sm">
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Dashboard</span>
            </Link>
            <button
              type="button"
              className="icon-btn"
              onClick={() => updateProfile({ theme: resolvedTheme === 'dark' ? 'light' : 'dark' })}
              aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {resolvedTheme === 'dark' ? (
                <Sun size={18} aria-hidden="true" />
              ) : (
                <Moon size={18} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="container-narrow animate-rise" style={{ paddingTop: '20px', display: 'grid', gap: '16px' }}>
        <section className="card-elevated card-padded" style={{ display: 'grid', gap: '12px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
            <span className="badge badge-standard">Voice Audition</span>
            <span className="badge badge-neutral">{AUDITION_MODEL} · Free Tier</span>
            <span className="badge badge-neutral">
              {AUDITION_SAMPLES.length} MP3 clips · {totalKb} KB total
            </span>
          </div>

          <div>
            <h1 style={{ fontSize: 'clamp(1.4rem, 4.5vw, 1.85rem)', marginBottom: '6px' }}>
              Compare Malaysian Malay &amp; English Voices
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
              Listen to each voice side by side, test normal vs. slow speed, and pick your preferred
              voices before generating the full lesson audio library.
            </p>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '10px',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div className="course-switcher" role="tablist" aria-label="Audition language">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'ms-MY'}
                className={`course-switcher-btn ${activeTab === 'ms-MY' ? 'active' : ''}`}
                onClick={() => {
                  stopCurrent();
                  setActiveTab('ms-MY');
                }}
              >
                Malaysian Malay (3 voices)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'en-US'}
                className={`course-switcher-btn ${activeTab === 'en-US' ? 'active' : ''}`}
                onClick={() => {
                  stopCurrent();
                  setActiveTab('en-US');
                }}
              >
                English (2 voices)
              </button>
            </div>

            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                Speed:
              </span>
              <button
                type="button"
                className={`btn btn-sm ${playbackRate === 1.0 ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setPlaybackRate(1.0)}
              >
                1.0× Normal
              </button>
              <button
                type="button"
                className={`btn btn-sm ${playbackRate === 0.75 ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setPlaybackRate(0.75)}
              >
                <Turtle size={14} aria-hidden="true" />
                <span>0.75× Slow</span>
              </button>
            </div>
          </div>
          {playbackError && (
            <div
              role="alert"
              style={{
                padding: '10px 12px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--status-error-bg)',
                border: '1px solid var(--status-error-border)',
                color: 'var(--status-error-ink)',
                fontSize: '0.86rem',
                fontWeight: 600,
              }}
            >
              {playbackError}
            </div>
          )}
        </section>

        {groups.map((group) => (
          <section key={group.id} className="card card-padded" style={{ display: 'grid', gap: '12px' }}>
            <div>
              <span className="badge badge-conversational" style={{ marginBottom: '6px' }}>
                {group.category}
              </span>
              <h2 style={{ fontSize: '1.22rem', marginBottom: '3px' }}>“{group.text}”</h2>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                {group.translation}
              </p>
            </div>

            <div style={{ display: 'grid', gap: '10px' }}>
              {group.clips.map((clip) => {
                const isPlaying = playingSlug === clip.slug;
                const isPreferred =
                  clip.lang === 'ms-MY'
                    ? preferredMs === clip.voiceId && !clip.slow
                    : preferredEn === clip.voiceId;

                return (
                  <div
                    key={clip.slug}
                    style={{
                      padding: '12px 14px',
                      borderRadius: 'var(--radius-md)',
                      border: isPlaying
                        ? '2px solid var(--brand-primary)'
                        : '1px solid var(--border-subtle)',
                      background: isPlaying ? 'var(--brand-primary-soft)' : 'var(--bg-elevated)',
                      display: 'grid',
                      gap: '10px',
                    }}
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
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                          <Volume2
                            size={15}
                            aria-hidden="true"
                            style={{
                              verticalAlign: '-2px',
                              marginRight: '6px',
                              color: 'var(--brand-primary-ink)',
                            }}
                          />
                          {clip.voiceLabel}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {(clip.bytes / 1024).toFixed(1)} KB MP3 · 48 kbps mono
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className={`btn btn-sm ${isPlaying ? 'btn-primary' : 'btn-secondary'}`}
                          onClick={() => playClip(clip)}
                        >
                          {isPlaying ? (
                            <Square size={14} aria-hidden="true" />
                          ) : (
                            <Play size={14} aria-hidden="true" />
                          )}
                          <span>{isPlaying ? 'Stop' : 'Play'}</span>
                        </button>

                        {!clip.slow && (
                          <button
                            type="button"
                            className={`btn btn-sm ${isPreferred ? 'btn-gold' : 'btn-ghost'}`}
                            onClick={() =>
                              clip.lang === 'ms-MY'
                                ? setPreferredMs(clip.voiceId)
                                : setPreferredEn(clip.voiceId)
                            }
                          >
                            {isPreferred && <Check size={14} aria-hidden="true" />}
                            <span>{isPreferred ? 'Selected' : 'Pick Voice'}</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <audio
                      ref={(node) => {
                        audioMapRef.current[clip.slug] = node;
                      }}
                      controls
                      preload="auto"
                      src={clip.dataUri}
                      onPlay={(e) => {
                        setPlaybackError(null);
                        stopAllExcept(clip.slug);
                        e.currentTarget.playbackRate = clip.slow ? 1.0 : playbackRate;
                        setPlayingSlug(clip.slug);
                      }}
                      onPause={() => {
                        setPlayingSlug((prev) => (prev === clip.slug ? null : prev));
                      }}
                      onEnded={() => {
                        setPlayingSlug((prev) => (prev === clip.slug ? null : prev));
                      }}
                      onError={() => {
                        setPlayingSlug((prev) => (prev === clip.slug ? null : prev));
                        setPlaybackError(`Failed to decode audio clip "${clip.voiceLabel}".`);
                      }}
                      style={{ width: '100%', height: '36px' }}
                      aria-label={`${clip.voiceLabel}: ${clip.text}`}
                    />
                  </div>
                );
              })}
            </div>
          </section>
        ))}

        <section
          className="card card-padded"
          style={{
            background: 'var(--status-info-bg)',
            borderColor: 'var(--status-info-border)',
            display: 'grid',
            gap: '6px',
          }}
        >
          <h2 style={{ fontSize: '1.05rem', color: 'var(--status-info-ink)' }}>
            Your Current Voice Selection
          </h2>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>
            Malaysian Malay (<code>ms-MY</code>): <strong>{preferredMs}</strong> · English (
            <code>en-US</code>): <strong>{preferredEn}</strong>
          </p>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            No full curriculum audio has been generated yet. Once you tell me which voices you
            approve (or if you prefer testing Azure Neural Malay voices as well), I can run the
            automated sync for the full curriculum.
          </p>
        </section>
      </main>
    </div>
  );
}
