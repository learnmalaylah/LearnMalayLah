import { Download, Info, RotateCcw, Shield, Upload, Volume2 } from 'lucide-react';
import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAppState } from '../context/AppStateContext';
import { COURSES, getAllVocabulary, getPlayableLessons } from '../curriculum';
import { getStaticAudioCoverage } from '../curriculum/audioManifest';
import { getSpeechAvailability } from '../engine/speech';
import { getLocalDateKey } from '../engine/srs';
import { serializeGuestState } from '../storage/db';
import type { ThemePreference } from '../storage/types';

export function SettingsPage() {
  const { state, updateProfile, importStateJson, resetAllProgress } = useAppState();
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const curriculumSummary = useMemo(() => {
    const playable = [
      ...getPlayableLessons('en-to-ms'),
      ...getPlayableLessons('ms-to-en'),
    ];
    const pendingReview = playable.filter((l) => l.reviewStatus === 'REVIEW_REQUIRED').length;
    const allVocab = [...getAllVocabulary('en-to-ms'), ...getAllVocabulary('ms-to-en')];
    const exerciseAudioIds = playable.flatMap((lesson) =>
      lesson.exercises
        .map((ex) => ('audioId' in ex ? ex.audioId : undefined))
        .filter((id): id is string => Boolean(id)),
    );
    const audioCoverage = getStaticAudioCoverage([
      ...allVocab.map((v) => v.audioId),
      ...exerciseAudioIds,
    ]);
    const speech = getSpeechAvailability();
    return {
      courseCount: Object.keys(COURSES).length,
      playableCount: playable.length,
      pendingReview,
      audioCoverage,
      speech,
    };
  }, []);

  const handleExport = () => {
    const json = serializeGuestState(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `learnmalaylah-backup-${getLocalDateKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice('Backup JSON exported to your device.');
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const ok = importStateJson(text);
    setNotice(
      ok
        ? 'Guest progress restored successfully from backup.'
        : 'Could not import that file — please select a valid LearnMalayLah JSON backup.',
    );
    e.target.value = '';
  };

  const handleReset = async () => {
    await resetAllProgress();
    setConfirmReset(false);
    setNotice('All local guest progress has been reset.');
  };

  return (
    <div className="container-narrow animate-rise">
      <div style={{ marginBottom: '18px' }}>
        <h1 style={{ fontSize: 'clamp(1.45rem, 4.8vw, 1.8rem)', marginBottom: '4px' }}>Settings</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          Theme, course direction, audio playback, local backups, and curriculum status.
        </p>
      </div>

      {notice && (
        <div
          role="status"
          className="card card-padded"
          style={{
            marginBottom: '16px',
            background: 'var(--status-info-bg)',
            borderColor: 'var(--status-info-border)',
            color: 'var(--status-info-ink)',
            fontWeight: 600,
          }}
        >
          {notice}
        </div>
      )}

      <div style={{ display: 'grid', gap: '16px' }}>
        {/* Appearance & Learning Preferences */}
        <section className="card card-padded" style={{ display: 'grid', gap: '16px' }}>
          <h2 style={{ fontSize: '1.15rem' }}>Preferences</h2>

          <div>
            <p style={{ fontWeight: 600, marginBottom: '8px', fontSize: '0.92rem' }}>Theme</p>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {(['system', 'light', 'dark'] as ThemePreference[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  className={`btn btn-sm ${state.profile.theme === mode ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => updateProfile({ theme: mode })}
                >
                  {mode[0].toUpperCase() + mode.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p style={{ fontWeight: 600, marginBottom: '8px', fontSize: '0.92rem' }}>
              Active Course
            </p>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`btn btn-sm ${state.profile.activeCourse === 'en-to-ms' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => updateProfile({ activeCourse: 'en-to-ms' })}
              >
                English → Malaysian Malay
              </button>
              <button
                type="button"
                className={`btn btn-sm ${state.profile.activeCourse === 'ms-to-en' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => updateProfile({ activeCourse: 'ms-to-en' })}
              >
                Malay → English
              </button>
            </div>
          </div>

          <div>
            <p style={{ fontWeight: 600, marginBottom: '8px', fontSize: '0.92rem' }}>
              Daily Learning Goal
            </p>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {([5, 10, 15] as const).map((min) => (
                <button
                  key={min}
                  type="button"
                  className={`btn btn-sm ${state.profile.dailyGoalMinutes === min ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => updateProfile({ dailyGoalMinutes: min })}
                >
                  {min} min / day
                </button>
              ))}
            </div>
          </div>

          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              padding: '10px 0',
              borderTop: '1px solid var(--border-subtle)',
            }}
          >
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>Daily Streak</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                Turn off anytime for streak-free learning.
              </div>
            </div>
            <input
              type="checkbox"
              checked={state.profile.streakEnabled}
              onChange={(e) => updateProfile({ streakEnabled: e.target.checked })}
              style={{ width: '22px', height: '22px', accentColor: 'var(--brand-primary)' }}
            />
          </label>

          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              padding: '10px 0',
              borderTop: '1px solid var(--border-subtle)',
            }}
          >
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>Lesson Audio Playback</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                Plays prerecorded clips when available, with automatic browser voice fallback.
              </div>
            </div>
            <input
              type="checkbox"
              checked={state.profile.audioEnabled}
              onChange={(e) => updateProfile({ audioEnabled: e.target.checked })}
              style={{ width: '22px', height: '22px', accentColor: 'var(--brand-primary)' }}
            />
          </label>
        </section>

        {/* Local Guest Mode & Backup */}
        <section className="card card-padded" style={{ display: 'grid', gap: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Shield size={19} aria-hidden="true" style={{ color: 'var(--brand-primary-ink)' }} />
            <h2 style={{ fontSize: '1.15rem' }}>Guest Mode &amp; Local Backup</h2>
          </div>
          <p style={{ fontSize: '0.89rem', color: 'var(--text-secondary)' }}>
            Your progress saves locally on this device via IndexedDB — no account required and zero
            personal data sent to external servers.
          </p>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              type="button"
              id="export-backup-btn"
              className="btn btn-secondary btn-sm"
              onClick={handleExport}
            >
              <Download size={16} aria-hidden="true" />
              <span>Export JSON Backup</span>
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={16} aria-hidden="true" />
              <span>Import Backup</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportFile}
              className="sr-only"
              aria-label="Import LearnMalayLah JSON backup file"
            />
          </div>

          <div style={{ paddingTop: '12px', borderTop: '1px solid var(--border-subtle)' }}>
            {!confirmReset ? (
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => setConfirmReset(true)}
              >
                <RotateCcw size={15} aria-hidden="true" />
                <span>Reset Local Progress</span>
              </button>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <span
                  style={{
                    fontSize: '0.86rem',
                    fontWeight: 600,
                    color: 'var(--accent-hibiscus-ink)',
                  }}
                >
                  Erase all local XP, streaks, and lesson progress?
                </span>
                <button type="button" className="btn btn-danger btn-sm" onClick={handleReset}>
                  Yes, Reset Everything
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setConfirmReset(false)}
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Curriculum & Audio Transparency Status */}
        <section className="card card-padded" style={{ display: 'grid', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Info size={18} aria-hidden="true" style={{ color: 'var(--brand-primary-ink)' }} />
            <h2 style={{ fontSize: '1.15rem' }}>Curriculum &amp; Audio Status</h2>
          </div>

          <div
            style={{
              padding: '12px 14px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-subtle)',
              fontSize: '0.86rem',
              display: 'grid',
              gap: '8px',
            }}
          >
            <div>
              <strong>Curriculum review:</strong> {curriculumSummary.playableCount} starter lessons
              active ({curriculumSummary.pendingReview} currently draft content awaiting native
              Malaysian educator review — not yet professionally certified).
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '7px' }}>
              <Volume2
                size={16}
                aria-hidden="true"
                style={{ flexShrink: 0, marginTop: '2px', color: 'var(--brand-primary-ink)' }}
              />
              <div>
                <strong>Audio engine:</strong>{' '}
                {curriculumSummary.audioCoverage.staticCount > 0
                  ? `${curriculumSummary.audioCoverage.staticCount}/${curriculumSummary.audioCoverage.total} lesson & vocabulary MP3 clips active (Kore for Malay · Aoede for English).`
                  : 'Currently using your browser’s best available speech voice as a fallback until native Malaysian studio recordings or approved neural clips are added.'}
                {curriculumSummary.speech.bestMalayVoiceName && (
                  <span style={{ display: 'block', color: 'var(--text-secondary)', marginTop: '2px' }}>
                    Detected Malay voice: {curriculumSummary.speech.bestMalayVoiceName}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <Link to="/audition" className="btn btn-secondary btn-sm">
              <Volume2 size={15} aria-hidden="true" />
              <span>Open Voice Audition (12 AI samples)</span>
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
