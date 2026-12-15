import { Download, RotateCcw, Shield, Upload } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { useAppState } from '../context/AppStateContext';
import { getLocalDateKey } from '../engine/srs';
import { serializeGuestState } from '../storage/db';
import type { ThemePreference } from '../storage/types';

export function SettingsPage() {
  const { state, updateProfile, importStateJson, resetAllProgress } = useAppState();
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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
      <div style={{ marginBottom: '22px' }}>
        <h1 style={{ fontSize: '1.85rem', marginBottom: '6px' }}>Settings &amp; Local Data</h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Customize appearance, course preferences, provisional audio playback, and local backups.
        </p>
      </div>

      {notice && (
        <div
          role="status"
          className="card card-padded"
          style={{
            marginBottom: '18px',
            background: 'var(--status-info-bg)',
            borderColor: 'var(--status-info-border)',
            color: 'var(--status-info-ink)',
            fontWeight: 600,
          }}
        >
          {notice}
        </div>
      )}

      <div style={{ display: 'grid', gap: '18px' }}>
        {/* Appearance & Learning Preferences */}
        <section className="card card-padded" style={{ display: 'grid', gap: '18px' }}>
          <h2 style={{ fontSize: '1.2rem' }}>Preferences</h2>

          <div>
            <p style={{ fontWeight: 600, marginBottom: '8px', fontSize: '0.93rem' }}>Theme</p>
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
            <p style={{ fontWeight: 600, marginBottom: '8px', fontSize: '0.93rem' }}>
              Active Course Direction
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
            <p style={{ fontWeight: 600, marginBottom: '8px', fontSize: '0.93rem' }}>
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
              <div style={{ fontWeight: 600, fontSize: '0.94rem' }}>Optional Daily Streak</div>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                Disable anytime if you prefer streak-free learning.
              </div>
            </div>
            <input
              type="checkbox"
              checked={state.profile.streakEnabled}
              onChange={(e) => updateProfile({ streakEnabled: e.target.checked })}
              style={{ width: '20px', height: '20px', accentColor: 'var(--brand-primary)' }}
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
              <div style={{ fontWeight: 600, fontSize: '0.94rem' }}>
                Device Audio Preview (Provisional TTS)
              </div>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                Uses your browser&apos;s built-in speech engine until native Malaysian recordings are
                added.
              </div>
            </div>
            <input
              type="checkbox"
              checked={state.profile.audioEnabled}
              onChange={(e) => updateProfile({ audioEnabled: e.target.checked })}
              style={{ width: '20px', height: '20px', accentColor: 'var(--brand-primary)' }}
            />
          </label>
        </section>

        {/* Local Guest Mode & Backup */}
        <section className="card card-padded" style={{ display: 'grid', gap: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Shield size={19} aria-hidden="true" style={{ color: 'var(--brand-primary-ink)' }} />
            <h2 style={{ fontSize: '1.2rem' }}>Guest Mode &amp; Local Backup</h2>
          </div>
          <p style={{ fontSize: '0.91rem', color: 'var(--text-secondary)' }}>
            LearnMalayLah stores your progress locally on this device using IndexedDB — no account
            required and no personal data sent to external servers. Optional cloud sync is planned
            for Milestone 5.
          </p>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button type="button" id="export-backup-btn" className="btn btn-secondary" onClick={handleExport}>
              <Download size={16} aria-hidden="true" />
              <span>Export JSON Backup</span>
            </button>

            <button
              type="button"
              className="btn btn-secondary"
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
                <span>Reset Local Guest Progress</span>
              </button>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--accent-hibiscus-ink)' }}>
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
      </div>
    </div>
  );
}
