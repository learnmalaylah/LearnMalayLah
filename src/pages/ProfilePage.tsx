import {
  Award,
  BookMarked,
  CheckCircle2,
  Cloud,
  CloudOff,
  Compass,
  Download,
  Edit3,
  Flame,
  LogIn,
  LogOut,
  RefreshCw,
  Settings,
  Shield,
  Sparkles,
  Stamp,
  Trash2,
  Trophy,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AVATAR_OPTIONS } from '../components/avatarOptions';
import { DestinationGuideModal } from '../components/DestinationGuideModal';
import { HeartsIndicator } from '../components/HeartsIndicator';
import { LearnerAvatar } from '../components/LearnerAvatar';
import { PassportStamp } from '../components/PassportStamp';
import { RimauMascot } from '../components/RimauMascot';
import { useAppState } from '../context/AppStateContext';
import { useAuth } from '../context/AuthContext';
import { getCourse, getPlayableLessons } from '../curriculum';
import {
  CEFR_HONEST_DISCLAIMER_EN,
  CEFR_HONEST_DISCLAIMER_MS,
  getLocalizedChapterCopy,
} from '../curriculum/chapters';
import { ACHIEVEMENTS } from '../engine/achievements';
import { computeCourseProgression } from '../engine/progression';
import {
  ACTIVE_ROADMAP_WORLDS,
  getLocalizedWorldCopy,
  type RoadmapUnitWorld,
} from '../engine/roadmapWorlds';
import { getUnlockedVocabularyCollection } from '../engine/vocabulary';
import { getMalaysiaWeeklyWindow } from '../engine/weeklyWindow';
import { createVersionedBackupJson } from '../storage/backup';
import type { AvatarId } from '../storage/types';

export function ProfilePage() {
  const { state, featureFlags } = useAppState();
  const {
    user,
    syncStatus,
    lastSyncedAt,
    syncError,
    signOut,
    deleteAccount,
    syncNow,
    savePublicProfile,
  } = useAuth();

  const isMsUi = state.profile.activeCourse === 'ms-to-en';
  const activeCourse = getCourse(state.profile.activeCourse);
  const progression = computeCourseProgression(activeCourse.id, state.progress, { isAuthenticated: Boolean(user) });
  const vocabCollection = getUnlockedVocabularyCollection(activeCourse.id, state.progress.lessons);
  const weekly = getMalaysiaWeeklyWindow();
  const weeklyXp =
    state.progress.weeklyXpWeekKey === weekly.weekKey ? (state.progress.weeklyXp ?? 0) : 0;
  const pendingEvents = state.progress.syncQueue.filter((e) => e.syncedAt === null).length;

  const [editing, setEditing] = useState(false);
  const [draftUsername, setDraftUsername] = useState(state.profile.username ?? '');
  const [draftAvatar, setDraftAvatar] = useState<AvatarId>(state.profile.avatarId ?? 'rimau-classic');
  const [draftAge13, setDraftAge13] = useState(Boolean(state.profile.ageConfirmed13Plus));
  const [draftOptIn, setDraftOptIn] = useState(Boolean(state.profile.leaderboardOptIn));
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [activeGuideWorld, setActiveGuideWorld] = useState<RoadmapUnitWorld | null>(null);
  const placementRec = state.progress.placementRecommendations?.[activeCourse.id];

  const handleSaveProfile = async () => {
    const trimmed = draftUsername.trim();
    if (trimmed && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setProfileMsg('Please choose a public display name rather than an email address.');
      return;
    }
    const safeOptIn = draftOptIn && draftAge13 && trimmed.length >= 2;
    await savePublicProfile({
      username: trimmed.slice(0, 24),
      avatarId: draftAvatar,
      ageConfirmed13Plus: draftAge13,
      leaderboardOptIn: safeOptIn,
    });
    setEditing(false);
    setProfileMsg(
      draftOptIn && !safeOptIn
        ? 'Profile saved. To join the weekly leaderboard, set a username (2+ chars) and confirm you are 13+.'
        : isMsUi
          ? 'Profil berjaya dikemas kini.'
          : 'Profile updated.',
    );
  };

  const handleExport = () => {
    const json = createVersionedBackupJson(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `learnmalaylah-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteAccount = async () => {
    const res = await deleteAccount();
    setConfirmDelete(false);
    if (res.ok) {
      setProfileMsg('Your account and cloud data have been deleted.');
    } else if (res.error) {
      setProfileMsg(res.error);
    }
  };

  const accountTypeLabel = !user
    ? isMsUi
      ? 'Mod Tetamu (Tempatan)'
      : 'Guest Mode (Local)'
    : user.isDevPreview
      ? 'Local Preview Account'
      : user.mode === 'google'
        ? 'Google Account'
        : 'Email Account';

  const totalPlayableBoth =
    getPlayableLessons('en-to-ms').length + getPlayableLessons('ms-to-en').length;

  return (
    <div className="container-narrow animate-rise" style={{ paddingTop: '18px', paddingBottom: '28px', display: 'grid', gap: '14px' }}>
      {/* Header Card */}
      <section className="card-elevated card-padded" style={{ display: 'grid', gap: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: '1 1 180px' }}>
            <LearnerAvatar avatarId={state.profile.avatarId} size={56} />
            <div style={{ minWidth: 0 }}>
              <h1 style={{ fontSize: '1.25rem', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {state.profile.username || (isMsUi ? 'Pelajar Rimau' : 'Rimau Learner')}
              </h1>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginTop: '4px' }}>
                <span className="badge badge-neutral" style={{ fontSize: '0.74rem' }}>
                  {accountTypeLabel}
                </span>
                <span className="badge badge-formal" style={{ fontSize: '0.74rem' }}>
                  {isMsUi ? 'Bahasa Inggeris' : 'Malay'}
                </span>
              </div>
            </div>
          </div>
          <HeartsIndicator compact />
        </div>

        {/* Cloud Sync Status Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            padding: '10px 12px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--bg-muted)',
            fontSize: '0.82rem',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)' }}>
            {syncStatus === 'synced' ? (
              <Cloud size={15} aria-hidden="true" style={{ color: 'var(--brand-primary-ink)' }} />
            ) : (
              <CloudOff size={15} aria-hidden="true" />
            )}
            <span>
              {syncStatus === 'synced'
                ? `Synced${lastSyncedAt ? ` · ${new Date(lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}`
                : syncStatus === 'syncing'
                  ? 'Syncing...'
                  : syncStatus === 'pending'
                    ? `${pendingEvents} change${pendingEvents === 1 ? '' : 's'} queued offline`
                    : syncStatus === 'error'
                      ? syncError ?? 'Sync error'
                      : 'Saved locally on this device'}
            </span>
          </span>
          {user && featureFlags.cloudSyncEnabled && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => void syncNow()}
              style={{ minHeight: '36px', padding: '0 10px' }}
            >
              <RefreshCw size={14} aria-hidden="true" />
              <span>Sync</span>
            </button>
          )}
        </div>

        {profileMsg && (
          <div
            role="status"
            style={{
              padding: '10px 12px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--status-info-bg)',
              color: 'var(--status-info-ink)',
              fontSize: '0.84rem',
              fontWeight: 600,
            }}
          >
            {profileMsg}
          </div>
        )}

        {/* Quick Action Buttons */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 125px), 1fr))', gap: '8px' }}>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ minHeight: '44px' }}
            onClick={() => {
              setDraftUsername(state.profile.username ?? '');
              setDraftAvatar(state.profile.avatarId ?? 'rimau-classic');
              setDraftAge13(Boolean(state.profile.ageConfirmed13Plus));
              setDraftOptIn(Boolean(state.profile.leaderboardOptIn));
              setEditing((prev) => !prev);
            }}
            id="profile-edit-btn"
          >
            <Edit3 size={16} aria-hidden="true" />
            <span>{isMsUi ? 'Sunting Profil' : 'Edit Profile'}</span>
          </button>

          <Link to="/settings" className="btn btn-secondary" style={{ minHeight: '44px' }}>
            <Settings size={16} aria-hidden="true" />
            <span>{isMsUi ? 'Tetapan Umum' : 'Settings'}</span>
          </Link>
          {featureFlags.publicLeaderboardEnabled && (
            <Link to="/leaderboard" className="btn btn-primary" style={{ minHeight: '44px' }} id="profile-leaderboard-link">
              <Trophy size={16} aria-hidden="true" />
              <span>{isMsUi ? 'Papan Pendahulu' : 'Leaderboard'}</span>
            </Link>
          )}
        </div>
      </section>

      {/* Inline Edit Profile Drawer */}
      {editing && (
        <section className="card card-padded" style={{ display: 'grid', gap: '12px' }} aria-label="Edit profile">
          <h2 style={{ fontSize: '1.05rem', margin: 0 }}>
            {isMsUi ? 'Sunting Profil Awam' : 'Edit Public Profile'}
          </h2>
          <label style={{ display: 'grid', gap: '6px', fontSize: '0.86rem', fontWeight: 700 }}>
            <span>{isMsUi ? 'Nama Paparan (bukan e-mel)' : 'Public Username (never your email)'}</span>
            <input
              type="text"
              maxLength={24}
              value={draftUsername}
              onChange={(e) => setDraftUsername(e.target.value)}
              placeholder="e.g. RimauFanMY"
              className="text-input"
              style={{ minHeight: '44px' }}
              id="profile-username-input"
            />
          </label>

          <div style={{ display: 'grid', gap: '6px' }}>
            <span style={{ fontSize: '0.86rem', fontWeight: 700 }}>
              {isMsUi ? 'Pilih Avatar' : 'Choose Avatar'}
            </span>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {AVATAR_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDraftAvatar(opt.id)}
                  aria-label={opt.label}
                  aria-pressed={draftAvatar === opt.id}
                  style={{
                    padding: '6px',
                    borderRadius: 'var(--radius-md)',
                    border:
                      draftAvatar === opt.id
                        ? '2px solid var(--brand-primary)'
                        : '1.5px solid var(--border-subtle)',
                    background:
                      draftAvatar === opt.id
                        ? 'color-mix(in srgb, var(--brand-primary) 10%, var(--bg-surface))'
                        : 'var(--bg-surface)',
                    cursor: 'pointer',
                  }}
                >
                  <LearnerAvatar avatarId={opt.id} size={40} />
                </button>
              ))}
            </div>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.85rem', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={draftAge13}
              onChange={(e) => setDraftAge13(e.target.checked)}
              style={{ width: '20px', height: '20px' }}
            />
            <span>I confirm I am at least 13 years old (required for public leaderboard participation).</span>
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.85rem', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={draftOptIn}
              onChange={(e) => setDraftOptIn(e.target.checked)}
              style={{ width: '20px', height: '20px' }}
            />
            <span>Show my public username, avatar, and weekly XP on the Weekly Leaderboard.</span>
          </label>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              className="btn btn-primary"
              style={{ minHeight: '44px', flex: 1 }}
              onClick={() => void handleSaveProfile()}
              id="profile-save-btn"
            >
              <CheckCircle2 size={16} aria-hidden="true" />
              <span>{isMsUi ? 'Simpan' : 'Save Changes'}</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ minHeight: '44px' }}
              onClick={() => setEditing(false)}
            >
              {isMsUi ? 'Batal' : 'Cancel'}
            </button>
          </div>
        </section>
      )}

      {/* Friendly Guest Sign-Up Invitation */}
      {!user && featureFlags.accountsEnabled && (
        <section
          className="card card-padded"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap',
            borderColor: 'var(--brand-primary)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: '1 1 220px' }}>
            <RimauMascot size="sm" mood="waving" />
            <div>
              <strong style={{ fontSize: '0.96rem' }}>
                {isMsUi ? 'Lindungi Kemajuan Anda' : 'Protect Your Progress'}
              </strong>
              <p style={{ margin: '2px 0 0', fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
                {isMsUi
                  ? 'Cipta akaun percuma untuk sandaran awan dan papan pendahulu mingguan.'
                  : 'Create a free account to back up your streak, XP, and passport stamps across devices.'}
              </p>
            </div>
          </div>
          <Link to="/auth" className="btn btn-primary" style={{ minHeight: '44px' }} id="profile-signin-cta">
            <LogIn size={16} aria-hidden="true" />
            <span>{isMsUi ? 'Log Masuk / Daftar' : 'Sign In / Create Account'}</span>
          </Link>
        </section>
      )}

      {/* Stats Grid */}
      <section
        aria-label="Learner statistics"
        style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 125px), 1fr))', gap: '10px' }}
      >
        <div className="card card-padded" style={{ display: 'grid', gap: '4px', minWidth: 0 }}>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
            <Flame size={14} aria-hidden="true" style={{ color: 'var(--accent-hibiscus-ink)' }} />
            {isMsUi ? 'Streak Semasa / Terpanjang' : 'Current / Best Streak'}
          </span>
          <strong style={{ fontSize: '1.2rem' }}>
            {state.progress.streak.current}d / {state.progress.streak.longest}d
          </strong>
        </div>

        <div className="card card-padded" style={{ display: 'grid', gap: '4px' }}>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
            <Sparkles size={14} aria-hidden="true" style={{ color: 'var(--brand-gold-ink)' }} />
            {isMsUi ? 'Jumlah XP / Mingguan' : 'Total XP / This Week'}
          </span>
          <strong style={{ fontSize: '1.2rem' }}>
            {state.progress.xp} / {weeklyXp} XP
          </strong>
        </div>

        <div className="card card-padded" style={{ display: 'grid', gap: '4px' }}>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
            <Award size={14} aria-hidden="true" style={{ color: 'var(--brand-primary-ink)' }} />
            {isMsUi ? 'Pelajaran Selesai' : 'Lessons Completed'}
          </span>
          <strong style={{ fontSize: '1.2rem' }}>
            {progression.completedLessonsCount}/{progression.totalPlayableCount}
          </strong>
          <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
            {totalPlayableBoth} total across both courses
          </span>
        </div>

        <div className="card card-padded" style={{ display: 'grid', gap: '4px' }}>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
            <BookMarked size={14} aria-hidden="true" style={{ color: 'var(--brand-primary-ink)' }} />
            {isMsUi ? 'Kosa Kata Dipelajari' : 'Words Collected'}
          </span>
          <strong style={{ fontSize: '1.2rem' }}>
            {vocabCollection.unlockedCount}/{vocabCollection.totalCourseWords}
          </strong>
        </div>
      </section>

      {/* Optional Placement Check & Travel Companion */}
      <section className="card card-padded" style={{ display: 'grid', gap: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
          <div>
            <h2 style={{ fontSize: '0.98rem', margin: 0, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Compass size={16} aria-hidden="true" style={{ color: 'var(--brand-primary-ink)' }} />
              <span>{isMsUi ? 'Semakan Penempatan & Panduan Perjalanan' : 'Placement Check & Travel Companion'}</span>
            </h2>
            <p style={{ margin: '3px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              {placementRec
                ? isMsUi
                  ? `Cadangan terakhir: Unit ${placementRec.recommendedUnitOrder} (${placementRec.scorePercent}%) — bukan peperiksaan CEFR.`
                  : `Latest recommendation: Unit ${placementRec.recommendedUnitOrder} (${placementRec.scorePercent}%) — learning recommendation only, not a CEFR exam.`
                : isMsUi
                  ? 'Cuba semakan pilihan 2 minit atau buka Buku Frasa & Budaya Malaysia luar talian.'
                  : 'Take an optional 2-minute placement check or open the Offline Travel Phrasebook & Culture cards.'}
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <Link
              to={`/placement?course=${activeCourse.id}`}
              id="profile-placement-cta"
              className="btn btn-secondary btn-sm"
              style={{ minHeight: '42px' }}
            >
              {placementRec
                ? isMsUi
                  ? 'Semak Semula'
                  : 'Retake Placement'
                : isMsUi
                  ? 'Semakan Penempatan'
                  : 'Placement Check'}
            </Link>
            <Link
              to="/phrasebook"
              id="profile-phrasebook-cta"
              className="btn btn-secondary btn-sm"
              style={{ minHeight: '42px' }}
            >
              {isMsUi ? 'Buku Frasa & Budaya' : 'Phrasebook & Culture'}
            </Link>
          </div>
        </div>
      </section>

      {/* Malaysian Travel Passport */}
      <section className="card card-padded" style={{ display: 'grid', gap: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 style={{ fontSize: '1.05rem', margin: 0, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <Stamp size={17} aria-hidden="true" style={{ color: 'var(--brand-primary-ink)' }} />
            <span>{isMsUi ? 'Pasport Kembara Malaysia' : 'Malaysian Travel Passport'}</span>
          </h2>
          <span className="badge badge-neutral">
            {activeCourse.units.filter((unit) => state.progress.passportStamps?.[unit.id]).length}/{activeCourse.units.length} {isMsUi ? 'cop' : 'stamps'}
          </span>
        </div>
        <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
          {isMsUi
            ? 'Lengkapkan unit untuk mendapatkan cop destinasi. Ketik mana-mana destinasi untuk membuka Panduan Destinasi.'
            : 'Finish a unit to earn its destination stamp. Tap any destination to explore its Destination Guide.'}
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(120px, 100%), 1fr))', gap: '10px' }}>
          {ACTIVE_ROADMAP_WORLDS.map((world) => {
            const unit = activeCourse.units.find((u) => u.order === world.unitOrder);
            const stamp = unit ? state.progress.passportStamps?.[unit.id] : undefined;
            const copy = getLocalizedWorldCopy(world, activeCourse.id);
            return (
              <button
                key={world.unitOrder}
                type="button"
                onClick={() => setActiveGuideWorld(world)}
                aria-label={`${isMsUi ? 'Buka panduan destinasi' : 'Open destination guide for'} ${copy.destination}`}
                style={{
                  display: 'grid',
                  justifyItems: 'center',
                  gap: '6px',
                  padding: '10px 8px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-muted)',
                  border: '1px solid var(--border-subtle)',
                  textAlign: 'center',
                  cursor: 'pointer',
                  color: 'inherit',
                }}
              >
                <PassportStamp
                  stamp={world.passportStamp}
                  title={copy.stampTitle}
                  motto={copy.stampMotto}
                  earned={Boolean(stamp)}
                  earnedAt={stamp?.earnedAt}
                  size="sm"
                />
                <span style={{ fontSize: '0.78rem', fontWeight: 700 }}>{copy.destination}</span>
                <span style={{ fontSize: '0.7rem', color: 'var(--brand-primary-ink)', fontWeight: 600 }}>
                  {isMsUi ? 'Panduan →' : 'Guide →'}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {activeGuideWorld && (
        <DestinationGuideModal
          world={activeGuideWorld}
          courseId={activeCourse.id}
          earned={Boolean(
            activeCourse.units.find((u) => u.order === activeGuideWorld.unitOrder) &&
              state.progress.passportStamps?.[
                activeCourse.units.find((u) => u.order === activeGuideWorld.unitOrder)!.id
              ],
          )}
          earnedAt={
            activeCourse.units.find((u) => u.order === activeGuideWorld.unitOrder)
              ? state.progress.passportStamps?.[
                  activeCourse.units.find((u) => u.order === activeGuideWorld.unitOrder)!.id
                ]?.earnedAt
              : undefined
          }
          onClose={() => setActiveGuideWorld(null)}
        />
      )}

      <section className="card card-padded" id="mastery-seals">
          {/* Chapter-Level Travel Passport Achievements */}
          <div style={{ marginBottom: '14px' }}>
            <h2 style={{ fontSize: '1.05rem', marginBottom: '6px' }}>
              {isMsUi ? 'Cop Penguasaan Bab (Sasaran CEFR)' : 'Chapter mastery seals'}
            </h2>
            <p>{isMsUi ? 'Lengkapkan semua pelajaran dalam bab, termasuk cabaran terakhir, untuk memperoleh meterai.' : 'Finish every lesson in a chapter, including its final challenge, to earn its seal.'}</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))', gap: '8px' }}>
              {progression.chapters.map((chStatus) => {
                const copy = getLocalizedChapterCopy(chStatus.chapter, activeCourse.id);
                return (
                  <div
                    key={chStatus.chapter.id}
                    data-chapter-seal={chStatus.chapter.id}
                    style={{
                      padding: '10px',
                      borderRadius: '10px',
                      border: `1.5px solid ${chStatus.isCompleted ? chStatus.chapter.accentColor : 'var(--border-subtle)'}`,
                      background: chStatus.isCompleted ? 'var(--brand-primary-soft)' : 'var(--bg-subtle)',
                      opacity: chStatus.isPublished ? 1 : 0.72,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                      <span style={{ fontSize: '0.72rem', fontWeight: 700, color: "var(--brand-primary-ink)" }}>
                        {chStatus.chapter.passportAchievement.code}
                      </span>
                      <span className="badge badge-neutral" style={{ fontSize: '0.68rem' }}>
                        {chStatus.chapter.cefrTarget}
                      </span>
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '0.82rem' }}>{copy.passportTitle}</div>
                    <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      {chStatus.isCompleted
                        ? isMsUi
                          ? 'Diperoleh!'
                          : 'Earned!'
                        : chStatus.isPublished
                          ? `${chStatus.completedUnitsCount}/${chStatus.totalUnitsCount} ${isMsUi ? 'unit' : 'units'}`
                          : isMsUi
                            ? 'Akan Datang'
                            : 'Coming Soon'}
                    </div>
                  </div>
                );
              })}
            </div>
            <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '6px' }}>
              {isMsUi ? CEFR_HONEST_DISCLAIMER_MS : CEFR_HONEST_DISCLAIMER_EN}
            </p>
          </div>
      </section>

      {/* Achievements Summary */}
      <section className="card card-padded" style={{ display: 'grid', gap: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 style={{ fontSize: '1.05rem', margin: 0, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <Award size={17} aria-hidden="true" style={{ color: 'var(--brand-gold-ink)' }} />
            <span>{isMsUi ? 'Pencapaian' : 'Achievements'}</span>
          </h2>
          <span className="badge badge-neutral">
            {state.progress.achievements.length}/{ACHIEVEMENTS.length}
          </span>
        </div>
        <ul className="profile-rewards">
          {ACHIEVEMENTS.map((ach) => {
            const earned = state.progress.achievements.includes(ach.id);
            return (
              <li key={ach.id}>
                <Award size={22} aria-hidden="true" />
                <div><strong>{isMsUi ? ach.malaySubtitle : ach.title}</strong>
                  <p>{isMsUi ? ach.descriptionMs : ach.description}</p>
                </div>
                <span>{earned ? (isMsUi ? 'Diperoleh' : 'Earned') : (isMsUi ? 'Belum lagi' : 'In progress')}</span>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Account & Data Management */}
      <section className="card card-padded" style={{ display: 'grid', gap: '10px' }}>
        <h2 style={{ fontSize: '1.05rem', margin: 0 }}>
          {isMsUi ? 'Akaun, Privasi & Data' : 'Account, Privacy & Data'}
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '8px' }}>
          <Link to="/privacy" className="btn btn-secondary" style={{ minHeight: '44px' }}>
            <Shield size={16} aria-hidden="true" />
            <span>{isMsUi ? 'Privasi & Terma' : 'Privacy & Terms'}</span>
          </Link>
          <button type="button" className="btn btn-secondary" style={{ minHeight: '44px' }} onClick={handleExport}>
            <Download size={16} aria-hidden="true" />
            <span>{isMsUi ? 'Eksport Data' : 'Export Data'}</span>
          </button>
          {user && (
            <button
              type="button"
              className="btn btn-secondary"
              style={{ minHeight: '44px' }}
              onClick={() => void signOut()}
              id="profile-signout-btn"
            >
              <LogOut size={16} aria-hidden="true" />
              <span>{isMsUi ? 'Log Keluar' : 'Sign Out'}</span>
            </button>
          )}
        </div>

        {user && (
          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '10px' }}>
            {!confirmDelete ? (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ color: 'var(--accent-hibiscus-ink)', minHeight: '44px' }}
                onClick={() => setConfirmDelete(true)}
                id="profile-delete-account-btn"
              >
                <Trash2 size={15} aria-hidden="true" />
                <span>{isMsUi ? 'Padam Akaun' : 'Delete Account'}</span>
              </button>
            ) : (
              <div style={{ display: 'grid', gap: '8px', padding: '10px', borderRadius: 'var(--radius-sm)', background: 'var(--status-warning-bg)' }}>
                <strong style={{ fontSize: '0.86rem', color: 'var(--status-warning-ink)' }}>
                  Permanently delete your account, cloud progress, and leaderboard entries?
                </strong>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    style={{ background: 'var(--accent-hibiscus)', borderColor: 'var(--accent-hibiscus)', minHeight: '40px' }}
                    onClick={() => void handleDeleteAccount()}
                  >
                    Yes, Delete Account
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ minHeight: '40px' }}
                    onClick={() => setConfirmDelete(false)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
