import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  CloudDownload,
  Download,
  Flag,
  Info,
  Palette,
  RotateCcw,
  Shield,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import { BetaFeedbackModal } from '../components/BetaFeedbackModal';
import { InstallAppModal } from '../components/InstallAppModal';
import { ToggleSwitch } from '../components/ToggleSwitch';
import { APP_VERSION_DISPLAY } from '../config/appMeta';
import { useAppState } from '../context/AppStateContext';
import { COURSES, getAllVocabulary, getPlayableLessons } from '../curriculum';
import { getStaticAudioCoverage } from '../curriculum/audioManifest';
import { getHapticSupport, triggerHaptic } from '../engine/haptics';
import {
  downloadChapterForOffline,
  downloadCourseForOffline,
  formatBytes,
  getOfflineStatus,
  removeOfflineAssets,
  type OfflineDownloadProgress,
  type OfflineStatusSnapshot,
} from '../engine/offlineAssets';
import { isRunningAsInstalledPwa } from '../engine/pwaInstall';
import { playSoundEffect } from '../engine/soundEffects';
import { getSpeechAvailability } from '../engine/speech';
import { getLocalDateKey } from '../engine/srs';
import {
  createVersionedBackupJson,
  inspectImportedBackupJson,
  type ParsedBackupResult,
} from '../storage/backup';
import type { ReducedMotionPreference, ThemePreference } from '../storage/types';

export function SettingsPage() {
  const { state, updateProfile, setActiveCourse, importStateJson, resetAllProgress } = useAppState();
  const isMsUi = state.profile.activeCourse === 'ms-to-en';
  const isInstalledPwa = isRunningAsInstalledPwa();
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  const [notice, setNotice] = useState<string | null>(null);
  const [installOpen, setInstallOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [pendingImport, setPendingImport] = useState<{
    rawJson: string;
    parsed: ParsedBackupResult;
    fileName: string;
  } | null>(null);
  const [confirmReplaceImport, setConfirmReplaceImport] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Offline course download state
  const [offlineStatus, setOfflineStatus] = useState<OfflineStatusSnapshot | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState<OfflineDownloadProgress | null>(null);
  const [offlineError, setOfflineError] = useState<string | null>(null);
  const downloadAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    let active = true;
    void getOfflineStatus().then((snap) => {
      if (active) setOfflineStatus(snap);
    });
    return () => {
      active = false;
      downloadAbortRef.current?.abort();
    };
  }, []);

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

  const handleLanguageChange = (nextCourse: 'en-to-ms' | 'ms-to-en') => {
    if (nextCourse === state.profile.activeCourse) return;
    setActiveCourse(nextCourse);
    setNotice(
      nextCourse === 'ms-to-en'
        ? 'Bahasa pembelajaran ditukar kepada English. Kemajuan Bahasa Melayu anda disimpan dengan selamat.'
        : 'Learning language switched to Malay. Your English course progress is safely preserved.',
    );
  };

  const handleStartOfflineDownload = async () => {
    if (isDownloading) return;
    setOfflineError(null);
    setIsDownloading(true);
    const controller = new AbortController();
    downloadAbortRef.current = controller;

    const result = await downloadCourseForOffline({
      signal: controller.signal,
      onProgress: (p) => setDownloadProgress(p),
    });

    downloadAbortRef.current = null;
    setIsDownloading(false);
    const updated = await getOfflineStatus();
    setOfflineStatus(updated);
    if (result.ok) {
      setNotice(
        `Offline course ready (${result.completed}/${result.total} assets, ${formatBytes(result.totalBytes)}).`,
      );
    } else if (result.error) {
      setOfflineError(result.error);
    }
  };

  const handleStartChapterDownload = async (chapterOrder: number) => {
    if (isDownloading) return;
    setOfflineError(null);
    setIsDownloading(true);
    const controller = new AbortController();
    downloadAbortRef.current = controller;

    const result = await downloadChapterForOffline(chapterOrder, {
      courseId: state.profile.activeCourse,
      signal: controller.signal,
      onProgress: (p) => setDownloadProgress(p),
    });

    downloadAbortRef.current = null;
    setIsDownloading(false);
    const updated = await getOfflineStatus();
    setOfflineStatus(updated);
    if (!result.ok && result.error) {
      setOfflineError(result.error);
    } else if (result.ok) {
      setNotice(`Chapter ${chapterOrder} audio (${result.completed} files) saved for offline use.`);
    }
  };

  const handlePauseOfflineDownload = () => {
    downloadAbortRef.current?.abort();
  };

  const handleRemoveOfflineAssets = async () => {
    await removeOfflineAssets();
    setDownloadProgress(null);
    setOfflineError(null);
    const updated = await getOfflineStatus();
    setOfflineStatus(updated);
    setNotice('Downloaded offline assets removed. Your learning progress was not affected.');
  };

  const handleExport = () => {
    const json = createVersionedBackupJson(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `learnmalaylah-progress-${getLocalDateKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice('Versioned progress backup exported to your device.');
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const rawJson = await file.text();
    const inspected = inspectImportedBackupJson(rawJson);
    if (!inspected.ok) {
      setPendingImport(null);
      setConfirmReplaceImport(false);
      setNotice(inspected.error);
      return;
    }

    setPendingImport({ rawJson, parsed: inspected, fileName: file.name });
    setConfirmReplaceImport(false);
  };

  const applyPendingImport = (mode: 'merge' | 'replace') => {
    if (!pendingImport) return;
    const ok = importStateJson(pendingImport.rawJson, mode);
    setPendingImport(null);
    setConfirmReplaceImport(false);
    setNotice(
      ok
        ? mode === 'merge'
          ? 'Backup merged safely with your existing progress (no duplicate XP or passport stamps).'
          : 'Progress restored cleanly from backup.'
        : 'Could not import backup file.',
    );
  };

  const handleReset = async () => {
    await resetAllProgress();
    setConfirmReset(false);
    setNotice('All local learning progress has been reset.');
  };

  const downloadPct = downloadProgress
    ? Math.round((downloadProgress.completed / Math.max(1, downloadProgress.total)) * 100)
    : offlineStatus
      ? Math.round(
          (offlineStatus.cachedAudioCount / Math.max(1, offlineStatus.totalAudioCount)) * 100,
        )
      : 0;

  return (
    <div
      className="container-narrow animate-rise"
      style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '16px' }}
    >
      <div>
        <h1 style={{ fontSize: 'clamp(1.45rem, 4.8vw, 1.8rem)', marginBottom: '4px' }}>
          {isMsUi ? 'Tetapan' : 'Settings'}
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          {isMsUi
            ? 'Bahasa pembelajaran, audio, paparan, muat turun luar talian dan sandaran kemajuan.'
            : 'Learning language, audio, appearance, offline downloads, and progress backup.'}
        </p>
      </div>

      {notice && (
        <div
          role="status"
          className="card card-padded"
          style={{
            background: 'var(--status-info-bg)',
            borderColor: 'var(--status-info-border)',
            color: 'var(--status-info-ink)',
            fontWeight: 600,
            fontSize: '0.9rem',
          }}
        >
          {notice}
        </div>
      )}

      {/* 1. LEARNING */}
      <section className="card card-padded" style={{ display: 'grid', gap: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <BookOpen size={18} aria-hidden="true" style={{ color: 'var(--brand-primary-ink)' }} />
          <h2 style={{ fontSize: '1.12rem' }}>{isMsUi ? 'Pembelajaran' : 'Learning'}</h2>
        </div>

        <div style={{ display: 'grid', gap: '8px' }}>
          <div className="settings-row-title">
            {isMsUi ? 'Bahasa Pembelajaran' : 'Learning Language'}
          </div>
          <p className="settings-row-desc" style={{ marginTop: 0 }}>
            {isMsUi
              ? 'Kemajuan, kosa kata dan cop pasport untuk kedua-dua kursus disimpan secara berasingan.'
              : 'Switching courses preserves your progress, vocabulary, and passport stamps in both languages.'}
          </p>
          <div className="btn-group-equal" role="group" aria-label="Learning language">
            <button
              type="button"
              id="settings-lang-en-ms"
              className={`btn ${state.profile.activeCourse === 'en-to-ms' ? 'btn-primary' : 'btn-secondary'}`}
              aria-pressed={state.profile.activeCourse === 'en-to-ms'}
              onClick={() => handleLanguageChange('en-to-ms')}
            >
              Malay
            </button>
            <button
              type="button"
              id="settings-lang-ms-en"
              className={`btn ${state.profile.activeCourse === 'ms-to-en' ? 'btn-primary' : 'btn-secondary'}`}
              aria-pressed={state.profile.activeCourse === 'ms-to-en'}
              onClick={() => handleLanguageChange('ms-to-en')}
            >
              English (BM)
            </button>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gap: '8px',
            paddingTop: '12px',
            borderTop: '1px solid var(--border-subtle)',
          }}
        >
          <div className="settings-row-title">
            {isMsUi ? 'Sasaran Harian' : 'Daily Learning Goal'}
          </div>
          <div className="btn-group-equal" role="group" aria-label="Daily learning goal">
            {([5, 10, 15] as const).map((min) => (
              <button
                key={min}
                type="button"
                className={`btn ${state.profile.dailyGoalMinutes === min ? 'btn-primary' : 'btn-secondary'}`}
                aria-pressed={state.profile.dailyGoalMinutes === min}
                onClick={() => updateProfile({ dailyGoalMinutes: min })}
              >
                {min} {isMsUi ? 'min / hari' : 'min / day'}
              </button>
            ))}
          </div>
        </div>

        <div className="settings-row">
          <div>
            <div className="settings-row-title">{isMsUi ? 'Rentetan Harian' : 'Daily Streak'}</div>
            <div className="settings-row-desc">
              {isMsUi
                ? 'Matikan bila-bila masa jika mahu belajar tanpa rentetan.'
                : 'Turn off anytime for streak-free learning.'}
            </div>
          </div>
          <ToggleSwitch
            ariaLabel="Daily streak on or off"
            checked={state.profile.streakEnabled}
            onChange={(checked) => updateProfile({ streakEnabled: checked })}
          />
        </div>
      </section>

      {/* 2. AUDIO & FEEDBACK */}
      <section className="card card-padded" style={{ display: 'grid', gap: '4px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
          <Volume2 size={18} aria-hidden="true" style={{ color: 'var(--brand-primary-ink)' }} />
          <h2 style={{ fontSize: '1.12rem' }}>
            {isMsUi ? 'Audio & Maklum Balas' : 'Audio & Feedback'}
          </h2>
        </div>

        <div className="settings-row">
          <div>
            <div className="settings-row-title">
              {isMsUi ? 'Sebutan Pelajaran' : 'Lesson Pronunciation'}
            </div>
            <div className="settings-row-desc">
              {isMsUi
                ? 'Mainkan audio sebutan Bahasa Melayu dan Bahasa Inggeris dalam pelajaran.'
                : 'Play spoken Malay and English audio in lessons and vocabulary.'}
            </div>
          </div>
          <ToggleSwitch
            ariaLabel="Lesson pronunciation on or off"
            checked={state.profile.audioEnabled}
            onChange={(checked) => updateProfile({ audioEnabled: checked })}
          />
        </div>

        <div className="settings-row">
          <div>
            <div className="settings-row-title">{isMsUi ? 'Kesan Bunyi' : 'Sound Effects'}</div>
            <div className="settings-row-desc">
              {isMsUi
                ? 'Bunyi lembut untuk jawapan betul, kombo dan sambutan.'
                : 'Gentle chimes for answers, combos, and celebrations.'}
            </div>
          </div>
          <ToggleSwitch
            ariaLabel="Sound effects on or off"
            checked={state.profile.sfxEnabled}
            onChange={(checked) => {
              updateProfile({ sfxEnabled: checked });
              if (checked) {
                playSoundEffect('correct', { enabled: true, volume: state.profile.sfxVolume });
              }
            }}
          />
        </div>

        <div
          style={{
            display: 'grid',
            gap: '8px',
            padding: '12px 0',
            borderTop: '1px solid var(--border-subtle)',
            opacity: state.profile.sfxEnabled ? 1 : 0.55,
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
            <label htmlFor="sfx-volume-slider" className="settings-row-title">
              {isMsUi ? 'Kelantangan Kesan Bunyi' : 'Sound Effect Volume'}:{' '}
              {Math.round(state.profile.sfxVolume * 100)}%
            </label>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={!state.profile.sfxEnabled}
              onClick={() =>
                playSoundEffect('correct', {
                  enabled: state.profile.sfxEnabled,
                  volume: state.profile.sfxVolume,
                })
              }
            >
              {isMsUi ? 'Uji Bunyi' : 'Test Chime'}
            </button>
          </div>
          <input
            id="sfx-volume-slider"
            type="range"
            min={0}
            max={100}
            step={5}
            disabled={!state.profile.sfxEnabled}
            value={Math.round(state.profile.sfxVolume * 100)}
            onChange={(e) => updateProfile({ sfxVolume: Number(e.target.value) / 100 })}
            style={{ width: '100%', accentColor: 'var(--brand-primary)', minHeight: '36px' }}
          />
        </div>

        <div className="settings-row">
          <div>
            <div className="settings-row-title">{isMsUi ? 'Getaran' : 'Vibration'}</div>
            <div className="settings-row-desc">{getHapticSupport().note}</div>
          </div>
          <ToggleSwitch
            ariaLabel="Vibration feedback on or off"
            checked={state.profile.hapticsEnabled}
            onChange={(checked) => {
              updateProfile({ hapticsEnabled: checked });
              if (checked) triggerHaptic('correct', true);
            }}
          />
        </div>
      </section>

      {/* 3. APPEARANCE */}
      <section className="card card-padded" style={{ display: 'grid', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Palette size={18} aria-hidden="true" style={{ color: 'var(--brand-primary-ink)' }} />
          <h2 style={{ fontSize: '1.12rem' }}>{isMsUi ? 'Paparan' : 'Appearance'}</h2>
        </div>

        <div style={{ display: 'grid', gap: '8px' }}>
          <div className="settings-row-title">{isMsUi ? 'Tema' : 'Theme'}</div>
          <div className="btn-group-equal" role="group" aria-label="Theme">
            {(['system', 'light', 'dark'] as ThemePreference[]).map((mode) => (
              <button
                key={mode}
                type="button"
                className={`btn ${state.profile.theme === mode ? 'btn-primary' : 'btn-secondary'}`}
                aria-pressed={state.profile.theme === mode}
                onClick={() => updateProfile({ theme: mode })}
              >
                {mode === 'system'
                  ? isMsUi
                    ? 'Sistem'
                    : 'System'
                  : mode === 'light'
                    ? isMsUi
                      ? 'Cerah'
                      : 'Light'
                    : isMsUi
                      ? 'Gelap'
                      : 'Dark'}
              </button>
            ))}
          </div>
        </div>

        <div className="settings-row">
          <div>
            <div className="settings-row-title">
              {isMsUi ? 'Animasi Rimau' : 'Rimau Animations'}
            </div>
            <div className="settings-row-desc">
              {isMsUi
                ? 'Reaksi lembut Rimau semasa belajar.'
                : 'Friendly waves and reactions while you learn.'}
            </div>
          </div>
          <ToggleSwitch
            ariaLabel="Mascot animations on or off"
            checked={state.profile.mascotAnimationsEnabled}
            onChange={(checked) => updateProfile({ mascotAnimationsEnabled: checked })}
          />
        </div>

        <div className="settings-row">
          <div>
            <div className="settings-row-title">
              {isMsUi ? 'Kesan Sambutan' : 'Celebration Effects'}
            </div>
            <div className="settings-row-desc">
              {isMsUi
                ? 'Konfeti dan animasi XP apabila mencapai pencapaian.'
                : 'Confetti and sparkles on streaks and completed lessons.'}
            </div>
          </div>
          <ToggleSwitch
            ariaLabel="Celebration effects on or off"
            checked={state.profile.celebrationsEnabled}
            onChange={(checked) => updateProfile({ celebrationsEnabled: checked })}
          />
        </div>

        <div
          style={{
            display: 'grid',
            gap: '8px',
            paddingTop: '12px',
            borderTop: '1px solid var(--border-subtle)',
          }}
        >
          <div className="settings-row-title">
            {isMsUi ? 'Kurangkan Gerakan' : 'Reduced Motion'}
          </div>
          <p className="settings-row-desc" style={{ marginTop: 0 }}>
            {isMsUi
              ? '“Sistem” mengikut tetapan kebolehcapaian peranti anda secara automatik.'
              : '“System” automatically follows your device’s motion preference.'}
          </p>
          <div className="btn-group-equal" role="group" aria-label="Reduced motion">
            {(['system', 'on', 'off'] as ReducedMotionPreference[]).map((mode) => (
              <button
                key={mode}
                type="button"
                className={`btn ${state.profile.reducedMotion === mode ? 'btn-primary' : 'btn-secondary'}`}
                aria-pressed={state.profile.reducedMotion === mode}
                onClick={() => updateProfile({ reducedMotion: mode })}
              >
                {mode === 'system' ? 'System' : mode === 'on' ? 'On (Calm)' : 'Off'}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 4. OFFLINE LEARNING */}
      <section
        id="offline-learning-section"
        className="card card-padded"
        style={{ display: 'grid', gap: '12px' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <CloudDownload size={18} aria-hidden="true" style={{ color: 'var(--brand-primary-ink)' }} />
          <h2 style={{ fontSize: '1.12rem' }}>
            {isMsUi ? 'Pembelajaran Luar Talian' : 'Offline Learning'}
          </h2>
        </div>

        <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
          {isMsUi
            ? `Muat turun kesemua ${curriculumSummary.playableCount} pelajaran dan ${curriculumSummary.audioCoverage.total} klip audio sebutan ke peranti anda supaya boleh belajar tanpa internet.`
            : `Download all ${curriculumSummary.playableCount} lessons and ${curriculumSummary.audioCoverage.total} pronunciation clips so you can learn without internet access.`}
        </p>

        <div
          style={{
            padding: '12px 14px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--bg-subtle)',
            display: 'grid',
            gap: '8px',
            fontSize: '0.86rem',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '8px',
              flexWrap: 'wrap',
            }}
          >
            <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              {offlineStatus?.isComplete && (
                <CheckCircle2 size={16} aria-hidden="true" style={{ color: 'var(--brand-primary-ink)' }} />
              )}
              <span>
                {isDownloading
                  ? `Downloading… ${downloadProgress?.completed ?? 0}/${downloadProgress?.total ?? offlineStatus?.totalAssets ?? curriculumSummary.audioCoverage.total + 5}`
                  : offlineStatus?.isComplete
                    ? 'Ready for offline learning'
                    : offlineStatus && offlineStatus.cachedAudioCount > 0
                      ? `Partially downloaded (${offlineStatus.cachedAudioCount}/${offlineStatus.totalAudioCount} audio clips)`
                      : 'Not downloaded yet'}
              </span>
            </strong>
            <span style={{ fontWeight: 700, color: 'var(--text-secondary)' }}>
              {offlineStatus ? formatBytes(offlineStatus.cachedBytes) : '0 KB'}
            </span>
          </div>

          <div className="progress-track" style={{ height: '7px' }}>
            <div className="progress-fill" style={{ width: `${downloadPct}%` }} />
          </div>

          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            {offlineStatus?.storageUsageBytes !== null &&
            offlineStatus?.storageUsageBytes !== undefined
              ? `App cache: ${formatBytes(offlineStatus.cachedBytes)} · Browser storage used: ${formatBytes(offlineStatus.storageUsageBytes)}`
              : 'Estimated full course download: ~2.6 MB audio + app shell.'}
          </div>

          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            Note: Mobile browsers may occasionally clear cached files if device storage runs low.
            Removing offline downloads never deletes your saved learning progress.
          </div>
        </div>

        {offlineError && (
          <p role="alert" style={{ fontSize: '0.85rem', color: 'var(--accent-hibiscus-ink)' }}>
            {offlineError}
          </p>
        )}

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {!isInstalledPwa && (
            <button
              type="button"
              id="settings-install-app-btn"
              className="btn btn-secondary"
              onClick={() => setInstallOpen(true)}
            >
              <Download size={17} aria-hidden="true" />
              <span>Install App</span>
            </button>
          )}

          {!isDownloading ? (
            <>
              <button
                type="button"
                id="offline-download-btn"
                className="btn btn-primary"
                disabled={offlineStatus !== null && !offlineStatus.supported}
                onClick={handleStartOfflineDownload}
              >
                <CloudDownload size={17} aria-hidden="true" />
                <span>
                  {offlineStatus?.isComplete
                    ? 'Check & Update Offline Files'
                    : offlineStatus && offlineStatus.cachedAudioCount > 0
                      ? 'Resume Offline Download'
                      : 'Download Lessons for Offline Use'}
                </span>
              </button>
              <button
                type="button"
                id="offline-download-ch1-btn"
                className="btn btn-secondary btn-sm"
                disabled={offlineStatus !== null && !offlineStatus.supported}
                onClick={() => handleStartChapterDownload(1)}
              >
                Download Chapter 1 Only
              </button>
              <button
                type="button"
                id="offline-download-ch2-btn"
                className="btn btn-secondary btn-sm"
                disabled={offlineStatus !== null && !offlineStatus.supported}
                onClick={() => handleStartChapterDownload(2)}
              >
                Download Chapter 2 Only
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handlePauseOfflineDownload}
            >
              Pause Download
            </button>
          )}

          {offlineStatus && offlineStatus.cachedAssets > 0 && !isDownloading && (
            <button
              type="button"
              id="offline-remove-btn"
              className="btn btn-secondary"
              onClick={handleRemoveOfflineAssets}
            >
              <Trash2 size={16} aria-hidden="true" />
              <span>Remove Downloaded Assets</span>
            </button>
          )}
        </div>
        <InstallAppModal open={installOpen} onClose={() => setInstallOpen(false)} />
      </section>

      {/* 5. PROGRESS & DATA */}
      <section className="card card-padded" style={{ display: 'grid', gap: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Shield size={18} aria-hidden="true" style={{ color: 'var(--brand-primary-ink)' }} />
          <h2 style={{ fontSize: '1.12rem' }}>
            {isMsUi ? 'Kemajuan & Data' : 'Progress & Data'}
          </h2>
        </div>

        <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
          {isMsUi
            ? 'Kemajuan anda disimpan pada peranti ini tanpa memerlukan akaun. Eksport sandaran JSON untuk memindahkan atau menyimpan kemajuan anda.'
            : 'Your progress is saved locally on this device with no account required. Export a JSON backup anytime to save or transfer your progress.'}
        </p>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            id="export-backup-btn"
            className="btn btn-secondary"
            onClick={handleExport}
          >
            <Download size={17} aria-hidden="true" />
            <span>Export Progress</span>
          </button>

          <button
            type="button"
            id="import-backup-btn"
            className="btn btn-secondary"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={17} aria-hidden="true" />
            <span>Import Progress</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="sr-only"
            aria-label="Import LearnMalayLah JSON progress backup"
          />
        </div>

        {pendingImport && (
          <div
            role="region"
            aria-label="Confirm progress backup import"
            style={{
              padding: '14px',
              borderRadius: 'var(--radius-md)',
              border: '1.5px solid var(--brand-primary)',
              background: 'var(--brand-primary-soft)',
              display: 'grid',
              gap: '10px',
            }}
          >
            <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>
              Ready to import “{pendingImport.fileName}”
            </div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Backup contains: <strong>{pendingImport.parsed.summary.xp} XP</strong> ·{' '}
              <strong>
                {pendingImport.parsed.summary.completedLessonsEnMs +
                  pendingImport.parsed.summary.completedLessonsMsEn}{' '}
                completed lessons
              </strong>{' '}
              · <strong>{pendingImport.parsed.summary.passportStampsCount} passport stamps</strong>.
            </div>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              <strong>Merge</strong> combines completed lessons, vocabulary, and stamps safely
              without duplicating XP. <strong>Replace</strong> overwrites your current device
              progress with the backup.
            </p>

            {!confirmReplaceImport ? (
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  id="confirm-import-merge"
                  className="btn btn-primary btn-sm"
                  onClick={() => applyPendingImport('merge')}
                >
                  Merge Progress
                </button>
                <button
                  type="button"
                  id="request-import-replace"
                  className="btn btn-danger btn-sm"
                  onClick={() => setConfirmReplaceImport(true)}
                >
                  Replace Existing
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setPendingImport(null)}
                >
                  Cancel
                </button>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: '8px' }}>
                <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--accent-hibiscus-ink)' }}>
                  Confirm replacing all current local progress with this backup?
                </span>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    id="confirm-import-replace"
                    className="btn btn-danger btn-sm"
                    onClick={() => applyPendingImport('replace')}
                  >
                    Yes, Replace Progress
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setConfirmReplaceImport(false)}
                  >
                    Back
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <div style={{ paddingTop: '12px', borderTop: '1px solid var(--border-subtle)' }}>
          {!confirmReset ? (
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => setConfirmReset(true)}
            >
              <RotateCcw size={16} aria-hidden="true" />
              <span>Reset Local Progress</span>
            </button>
          ) : (
            <div style={{ display: 'grid', gap: '10px' }}>
              <span
                style={{
                  fontSize: '0.88rem',
                  fontWeight: 600,
                  color: 'var(--accent-hibiscus-ink)',
                }}
              >
                Erase all local XP, streaks, vocabulary unlocks, and lesson progress?
              </span>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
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
            </div>
          )}
        </div>
      </section>

      {/* 6. ABOUT */}
      <section className="card card-padded" style={{ display: 'grid', gap: '12px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Info size={18} aria-hidden="true" style={{ color: 'var(--brand-primary-ink)' }} />
            <h2 style={{ fontSize: '1.12rem' }}>{isMsUi ? 'Tentang' : 'About'}</h2>
          </div>
          <span
            className="badge badge-neutral"
            style={{ fontSize: '0.74rem', fontWeight: 700 }}
          >
            {APP_VERSION_DISPLAY}
          </span>
        </div>

        <div style={{ display: 'grid', gap: '8px', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
          <p>
            <strong style={{ color: 'var(--text-primary)' }}>LearnMalayLah</strong> teaches
            authentic Malay (guided by Dewan Bahasa dan Pustaka usage alongside everyday Malaysian
            speech) and practical English.
          </p>
          <p>
            <strong style={{ color: 'var(--text-primary)' }}>Privacy:</strong> Guest mode stores
            progress locally on your device. No personal information or account is required.
          </p>
          <p>
            <strong style={{ color: 'var(--text-primary)' }}>Content status:</strong> Early
            curriculum lessons and pronunciation recordings are AI-assisted provisional content
            awaiting review by native Malaysian educators.
          </p>
          <p>
            <strong style={{ color: 'var(--text-primary)' }}>Acknowledgements:</strong> Built with
            open-source React, Vite, Lucide icons, and original LearnMalayLah illustrations &amp;
            Rimau mascot artwork.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            id="settings-beta-feedback-btn"
            className="btn btn-secondary"
            onClick={() => setFeedbackOpen(true)}
          >
            <Flag size={16} aria-hidden="true" />
            <span>
              {isMsUi ? 'Lapor Masalah / Maklum Balas' : 'Report a Problem / Send Feedback'}
            </span>
          </button>
          <Link to="/privacy" className="btn btn-secondary">
            <span>{isMsUi ? 'Dasar Privasi (Draf)' : 'Privacy Policy (Draft)'}</span>
          </Link>
          <Link to="/terms" className="btn btn-secondary">
            <span>{isMsUi ? 'Terma Penggunaan (Draf)' : 'Terms of Use (Draft)'}</span>
          </Link>
        </div>

        <details className="learn-more-details">
          <summary className="learn-more-summary">
            <span>Curriculum &amp; Audio Details</span>
            <ChevronDown size={18} aria-hidden="true" />
          </summary>
          <div className="learn-more-body">
            <div>
              <strong>Published lessons:</strong> {curriculumSummary.playableCount} lessons across{' '}
              {curriculumSummary.courseCount} courses ({curriculumSummary.pendingReview} awaiting
              native Malaysian educator review).
            </div>
            <div>
              <strong>Pronunciation audio:</strong> {curriculumSummary.audioCoverage.staticCount}/
              {curriculumSummary.audioCoverage.total} lesson &amp; vocabulary MP3 clips active (Kore
              for Malay · Aoede for English).
              {curriculumSummary.speech.bestMalayVoiceName && (
                <span style={{ display: 'block', marginTop: '2px' }}>
                  Browser fallback voice: {curriculumSummary.speech.bestMalayVoiceName}
                </span>
              )}
            </div>
            <div>
              <Link to="/audition" className="btn btn-secondary btn-sm">
                <Volume2 size={15} aria-hidden="true" />
                <span>Voice Audition Samples</span>
              </Link>
            </div>
          </div>
        </details>
      </section>

      <BetaFeedbackModal
        open={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
        context={{
          screen: 'Settings',
          courseId: state.profile.activeCourse,
        }}
        isMsUi={isMsUi}
      />
    </div>
  );
}
