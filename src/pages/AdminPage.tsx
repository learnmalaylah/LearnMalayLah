import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Download,
  Heart,
  Lock,
  MessageSquare,
  Mic,
  RefreshCw,
  Save,
  Settings,
  ShieldCheck,
  Users,
  Volume2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AudioButton } from '../components/AudioButton';
import { RimauMascot } from '../components/RimauMascot';
import { APP_BUILD_TIME, APP_VERSION_DISPLAY } from '../config/appMeta';
import { useAuth } from '../context/AuthContext';
import { COURSE_LIST } from '../curriculum';
import { STATIC_AUDIO_MANIFEST } from '../curriculum/audioManifest';
import { CHAPTER_DEFINITIONS, type ChapterId } from '../curriculum/chapters';
import type { CourseDirection } from '../curriculum/types';
import {
  exportCoursesToCsv,
  exportCurriculumJsonBackup,
  generateCurriculumCsvTemplate,
  getChapterIdForUnitOrder,
  validateCurriculumCsv,
  type CsvImportValidationResult,
} from '../engine/curriculumImport';
import {
  apiFetchJson,
  fetchAudioOverridesMap,
  type RuntimeConfig,
} from '../engine/platformApi';
import { setRuntimeAudioOverrides } from '../engine/speech';
import type { SpeakingAnalyticsReport } from '../../workers/speaking-api/src/adaptiveQuota';

type AdminTab = 'overview' | 'users' | 'curriculum' | 'audio' | 'hearts-ads' | 'ai-settings' | 'feedback';

interface OverviewInsights {
  lessonStarts7d: number;
  lessonCompletions7d: number;
  heartRecoveries7d: number;
  adPreviewClaims7d: number;
  dailyQuestParticipants: number;
  dailyQuestsClaimed: number;
  commonlyMissedExercises: Array<{
    exerciseId: string;
    lessonId: string;
    category: string;
    count: number;
  }>;
  difficultTopics: Array<{ topic: string; count: number }>;
  feedbackTrends: Array<{ category: string; total: number; open: number }>;
}

interface OverviewResponse {
  ownerUid: string;
  metrics: {
    totalRegisteredUsers: number;
    dailyActiveUsers: number;
    weeklyActiveUsers: number;
    newRegistrations7d: number;
    openFeedbackReports: number;
    rewardedAdClaimsToday: number;
  };
  insights?: OverviewInsights;
  analytics: Array<{ date_key: string; event_name: string; total: number }>;
  config: RuntimeConfig;
}

interface AdminUserRow {
  uid: string;
  username: string;
  active_course: string;
  entitlement_tier: string;
  unlimited_hearts: number;
  ad_free: number;
  total_xp: number | null;
  streak_current: number | null;
  moderation_status: string;
  updated_at: number;
}

interface FeedbackRow {
  id: string;
  category: string;
  status: string;
  priority: string;
  app_version: string;
  lesson_id: string;
  exercise_id: string;
  device_category: string;
  description: string;
  internal_notes: string;
  created_at: number;
}

interface ReleaseRow {
  version: number;
  status: string;
  label: string;
  created_by: string;
  created_at: number;
  published_at: number | null;
}

interface AuditRow {
  id: string;
  actor_uid: string;
  action: string;
  target_id: string | null;
  created_at: number;
}

export default function AdminPage() {
  const { user, isAuthReady } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);
  const [authStatus, setAuthStatus] = useState<'loading' | 'authorized' | 'unauthenticated' | 'forbidden'>('loading');
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [configDraft, setConfigDraft] = useState<RuntimeConfig | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [userQuery, setUserQuery] = useState('');
  const [feedback, setFeedback] = useState<FeedbackRow[]>([]);
  const [feedbackFilter, setFeedbackFilter] = useState('');
  const [releases, setReleases] = useState<ReleaseRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditRow[]>([]);
  const [audioStatuses, setAudioStatuses] = useState<Record<string, string>>({});
  const [audioOverrides, setAudioOverrides] = useState<Record<string, number>>({});
  const [audioSearch, setAudioSearch] = useState('');
  const [speakingAnalytics, setSpeakingAnalytics] = useState<SpeakingAnalyticsReport | null>(null);
  const [speakingAnalyticsError, setSpeakingAnalyticsError] = useState<string | null>(null);
  const [speakingHistoryRange, setSpeakingHistoryRange] = useState<'7d' | '30d'>('7d');

  // Curriculum CSV editor & export filter state
  const [csvText, setCsvText] = useState(() => generateCurriculumCsvTemplate());
  const [draftLabel, setDraftLabel] = useState('Custom Release Draft');
  const [csvValidation, setCsvValidation] = useState<CsvImportValidationResult | null>(null);
  const [exportCourseFilter, setExportCourseFilter] = useState<'all' | CourseDirection>('all');
  const [exportChapterFilter, setExportChapterFilter] = useState<'all' | ChapterId>('all');
  const [exportUnitFilter, setExportUnitFilter] = useState<'all' | string>('all');

  const loadAdminOverview = useCallback(async () => {
    if (!user) {
      setAuthStatus('unauthenticated');
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorBanner(null);
    const res = await apiFetchJson<OverviewResponse>('/api/admin/overview', { requireAuth: true });
    if (res.status === 401) {
      setAuthStatus('unauthenticated');
    } else if (res.status === 403) {
      setAuthStatus('forbidden');
    } else if (res.ok && res.data) {
      setAuthStatus('authorized');
      setOverview(res.data);
      setConfigDraft(res.data.config);
    } else {
      setErrorBanner(res.error ?? 'Could not load owner dashboard.');
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    if (!isAuthReady) return;
    let active = true;
    void Promise.resolve().then(() => {
      if (active) void loadAdminOverview();
    });
    return () => {
      active = false;
    };
  }, [isAuthReady, loadAdminOverview]);

  const loadSpeakingAnalytics = useCallback(async () => {
    setSpeakingAnalyticsError(null);
    const res = await apiFetchJson<{
      available: boolean;
      analytics: SpeakingAnalyticsReport | null;
      error?: string;
    }>('/api/admin/speaking-analytics', { requireAuth: true });
    if (res.ok && res.data?.available && res.data.analytics) {
      setSpeakingAnalytics(res.data.analytics);
    } else {
      setSpeakingAnalytics(null);
      setSpeakingAnalyticsError(
        res.data?.error ?? res.error ?? 'Live AI Speaking worker analytics unavailable.',
      );
    }
  }, []);

  const loadTabData = useCallback(
    async (tab: AdminTab) => {
      if (authStatus !== 'authorized') return;
      if (tab === 'users') {
        const [uRes, aRes] = await Promise.all([
          apiFetchJson<{ users: AdminUserRow[] }>(`/api/admin/users?q=${encodeURIComponent(userQuery)}`, { requireAuth: true }),
          apiFetchJson<{ logs: AuditRow[] }>('/api/admin/audit', { requireAuth: true }),
        ]);
        if (uRes.ok && uRes.data) setUsers(uRes.data.users);
        if (aRes.ok && aRes.data) setAuditLogs(aRes.data.logs);
      } else if (tab === 'feedback') {
        const fRes = await apiFetchJson<{ reports: FeedbackRow[] }>(
          `/api/admin/feedback?status=${encodeURIComponent(feedbackFilter)}`,
          { requireAuth: true },
        );
        if (fRes.ok && fRes.data) setFeedback(fRes.data.reports);
      } else if (tab === 'curriculum') {
        const cRes = await apiFetchJson<{ releases: ReleaseRow[] }>('/api/admin/curriculum', { requireAuth: true });
        if (cRes.ok && cRes.data) setReleases(cRes.data.releases);
      } else if (tab === 'audio') {
        const [auRes, ovMap] = await Promise.all([
          apiFetchJson<{ statuses: Array<{ audio_id: string; status: string }> }>(
            '/api/admin/audio',
            { requireAuth: true },
          ),
          fetchAudioOverridesMap(),
        ]);
        if (auRes.ok && auRes.data) {
          setAudioStatuses(Object.fromEntries(auRes.data.statuses.map((s) => [s.audio_id, s.status])));
        }
        setAudioOverrides(ovMap);
        setRuntimeAudioOverrides(ovMap);
      } else if (tab === 'ai-settings') {
        await loadSpeakingAnalytics();
      }
    },
    [authStatus, feedbackFilter, loadSpeakingAnalytics, userQuery],
  );

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) void loadTabData(activeTab);
    });
    return () => {
      active = false;
    };
  }, [activeTab, loadTabData]);

  const audioClipList = useMemo(() => {
    const q = audioSearch.trim().toLowerCase();
    return Object.values(STATIC_AUDIO_MANIFEST)
      .filter((a) => !q || a.audioId.toLowerCase().includes(q) || a.speaker.toLowerCase().includes(q))
      .slice(0, 60);
  }, [audioSearch]);

  const saveRuntimeConfig = async (overrideDraft?: RuntimeConfig) => {
    const payload = overrideDraft ?? configDraft;
    if (!payload) return;
    setStatusBanner(null);
    setErrorBanner(null);
    const res = await apiFetchJson<{ ok: boolean; config: RuntimeConfig; speakingSyncOk?: boolean }>('/api/admin/config', {
      method: 'PUT',
      requireAuth: true,
      body: payload,
    });
    if (res.ok && res.data) {
      setConfigDraft(res.data.config);
      setOverview((prev) => (prev ? { ...prev, config: res.data!.config } : prev));
      setStatusBanner(
        `Saved runtime configuration (v${res.data.config.version}) live${res.data.speakingSyncOk ? ' and synced immediately to AI Speaking guard' : ''}.`,
      );
      if (activeTab === 'ai-settings') {
        void loadSpeakingAnalytics();
      }
    } else {
      setErrorBanner(res.error ?? 'Failed to save runtime configuration.');
    }
  };

  const handleImmediateSpeakingKillSwitch = async () => {
    if (!configDraft) return;
    if (!window.confirm('Immediately disable AI speaking for all learners? Typed and Skip fallbacks remain active.')) {
      return;
    }
    const nextDraft: RuntimeConfig = {
      ...configDraft,
      aiSpeaking: {
        ...configDraft.aiSpeaking,
        emergencyDisable: true,
      },
    };
    setConfigDraft(nextDraft);
    await saveRuntimeConfig(nextDraft);
  };

  const handleToggleModeration = async (target: AdminUserRow) => {
    const nextStatus = target.moderation_status === 'suspended' ? 'active' : 'suspended';
    if (!window.confirm(`Confirm setting account ${target.username || target.uid} to "${nextStatus}"? Progress is preserved.`)) {
      return;
    }
    const res = await apiFetchJson(`/api/admin/users/${encodeURIComponent(target.uid)}/moderation`, {
      method: 'POST',
      requireAuth: true,
      body: { status: nextStatus, confirm: true, reason: 'Owner dashboard moderation action' },
    });
    if (res.ok) {
      setStatusBanner(`Updated ${target.username || target.uid} status to ${nextStatus}.`);
      void loadTabData('users');
    } else {
      setErrorBanner(res.error ?? 'Moderation update failed.');
    }
  };

  const handleToggleEntitlement = async (target: AdminUserRow) => {
    const nextTier = target.entitlement_tier === 'premium-preview' ? 'free' : 'premium-preview';
    const res = await apiFetchJson(`/api/admin/users/${encodeURIComponent(target.uid)}/entitlements`, {
      method: 'POST',
      requireAuth: true,
      body: {
        tier: nextTier,
        unlimitedHearts: nextTier === 'premium-preview',
        adFree: nextTier === 'premium-preview',
      },
    });
    if (res.ok) {
      setStatusBanner(`Updated ${target.username || target.uid} tier to ${nextTier} (zero billing).`);
      void loadTabData('users');
    } else {
      setErrorBanner(res.error ?? 'Entitlement update failed.');
    }
  };

  const handleFeedbackStatus = async (report: FeedbackRow, status: string) => {
    const res = await apiFetchJson(`/api/admin/feedback/${encodeURIComponent(report.id)}`, {
      method: 'PATCH',
      requireAuth: true,
      body: { status, priority: report.priority, internalNotes: report.internal_notes },
    });
    if (res.ok) {
      setStatusBanner(`Feedback ${report.id} marked ${status}.`);
      void loadTabData('feedback');
    }
  };

  const handleDownloadTemplate = () => {
    const blob = new Blob([generateCurriculumCsvTemplate()], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'learnmalaylah-curriculum-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDryRunValidate = () => {
    const result = validateCurriculumCsv(csvText);
    setCsvValidation(result);
  };

  const handleSaveCurriculumDraft = async () => {
    const result = validateCurriculumCsv(csvText);
    setCsvValidation(result);
    if (!result.valid) {
      setErrorBanner('Fix CSV validation errors before saving a draft release.');
      return;
    }
    const res = await apiFetchJson('/api/admin/curriculum/draft', {
      method: 'POST',
      requireAuth: true,
      body: { label: draftLabel, payload: { rows: result.rows } },
    });
    if (res.ok) {
      setStatusBanner(`Saved versioned draft "${draftLabel}" (${result.summary.totalRows} exercises).`);
      void loadTabData('curriculum');
    } else {
      setErrorBanner(res.error ?? 'Could not save curriculum draft.');
    }
  };

  const handlePublishRelease = async (version: number) => {
    if (!window.confirm(`Publish curriculum release v${version}? Learners fall back safely to bundled lessons if offline.`)) {
      return;
    }
    const res = await apiFetchJson('/api/admin/curriculum/publish', {
      method: 'POST',
      requireAuth: true,
      body: { version },
    });
    if (res.ok) {
      setStatusBanner(`Published curriculum release v${version}.`);
      void loadTabData('curriculum');
    }
  };

  const handleMarkAudioReviewed = async (audioId: string, nextStatus: string) => {
    const res = await apiFetchJson(`/api/admin/audio/${encodeURIComponent(audioId)}`, {
      method: 'PUT',
      requireAuth: true,
      body: { status: nextStatus, notes: '' },
    });
    if (res.ok) {
      setAudioStatuses((prev) => ({ ...prev, [audioId]: nextStatus }));
    }
  };

  const missingAudioIds = useMemo(() => {
    const missing = new Set<string>();
    for (const course of COURSE_LIST) {
      for (const unit of course.units) {
        for (const lesson of unit.lessons) {
          for (const v of lesson.vocabulary) {
            if (v.audioId && !STATIC_AUDIO_MANIFEST[v.audioId] && !audioOverrides[v.audioId]) {
              missing.add(v.audioId);
            }
          }
          for (const ex of lesson.exercises) {
            const aid = 'audioId' in ex ? ex.audioId : undefined;
            if (aid && !STATIC_AUDIO_MANIFEST[aid] && !audioOverrides[aid]) {
              missing.add(aid);
            }
          }
        }
      }
    }
    return Array.from(missing);
  }, [audioOverrides]);

  const availableExportUnits = useMemo(() => {
    const list: Array<{ id: string; label: string }> = [];
    for (const course of COURSE_LIST) {
      if (exportCourseFilter !== 'all' && course.id !== exportCourseFilter) continue;
      for (const unit of course.units) {
        const ch = getChapterIdForUnitOrder(unit.order);
        if (exportChapterFilter !== 'all' && ch !== exportChapterFilter) continue;
        list.push({
          id: unit.id,
          label: `[${course.id}] Unit ${unit.order}: ${unit.title}`,
        });
      }
    }
    return list;
  }, [exportCourseFilter, exportChapterFilter]);

  const effectiveUnitFilter = useMemo(() => {
    if (exportUnitFilter === 'all') return 'all';
    return availableExportUnits.some((u) => u.id === exportUnitFilter) ? exportUnitFilter : 'all';
  }, [availableExportUnits, exportUnitFilter]);

  const handleExportFilteredCsv = () => {
    const result = exportCoursesToCsv(COURSE_LIST, {
      courseId: exportCourseFilter,
      chapterId: exportChapterFilter,
      unitId: effectiveUnitFilter,
    });
    const scopeSlug = [
      exportCourseFilter === 'all' ? 'all-courses' : exportCourseFilter,
      exportChapterFilter === 'all' ? 'all-chapters' : exportChapterFilter,
      effectiveUnitFilter === 'all' ? 'all-units' : effectiveUnitFilter,
    ].join('_');
    const blob = new Blob([result.csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `learnmalaylah-curriculum_${scopeSlug}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusBanner(
      `Exported ${result.exerciseCount} exercises across ${result.lessonCount} lessons (${result.unitCount} unit entries) to CSV.`,
    );
  };

  const handleExportJsonBackup = () => {
    const backup = exportCurriculumJsonBackup(COURSE_LIST, {
      courseId: exportCourseFilter,
      chapterId: exportChapterFilter,
      unitId: effectiveUnitFilter,
    });
    const scopeSlug = [
      exportCourseFilter === 'all' ? 'all-courses' : exportCourseFilter,
      exportChapterFilter === 'all' ? 'all-chapters' : exportChapterFilter,
      effectiveUnitFilter === 'all' ? 'all-units' : effectiveUnitFilter,
    ].join('_');
    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `learnmalaylah-curriculum-backup_${scopeSlug}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusBanner(
      `Downloaded lossless JSON backup (${backup.summary.lessons} lessons, ${backup.summary.exercises} exercises, ${backup.summary.vocabulary} vocab, ${backup.summary.readingLessons} reading, ${backup.summary.listeningLessons} listening, ${backup.summary.speakingExercises} speaking).`,
    );
  };

  const handleUploadAudioOverride = async (audioId: string, file: File | null) => {
    if (!file) return;
    setStatusBanner(null);
    setErrorBanner(null);
    if (file.size > 131_072) {
      setErrorBanner(`"${file.name}" is ${(file.size / 1024).toFixed(1)} KB — max allowed is 128 KB.`);
      return;
    }
    const allowedMimes = new Set([
      'audio/mpeg',
      'audio/mp3',
      'audio/mp4',
      'audio/x-m4a',
      'audio/wav',
      'audio/webm',
      'audio/ogg',
    ]);
    const mimeType = (file.type || 'audio/mpeg').toLowerCase();
    if (!allowedMimes.has(mimeType)) {
      setErrorBanner(`Unsupported audio type "${mimeType}". Use MP3, M4A, WAV, WebM, or OGG.`);
      return;
    }
    const buf = await file.arrayBuffer();
    const bytes = new Uint8Array(buf);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 1) {
      binary += String.fromCharCode(bytes[i]);
    }
    const dataBase64 = btoa(binary);
    const res = await apiFetchJson<{ ok: boolean; updatedAt: number }>(
      `/api/admin/audio/${encodeURIComponent(audioId)}/override`,
      {
        method: 'PUT',
        requireAuth: true,
        body: { mimeType, dataBase64 },
      },
    );
    if (res.ok && res.data) {
      const next = { ...audioOverrides, [audioId]: res.data.updatedAt };
      setAudioOverrides(next);
      setRuntimeAudioOverrides(next);
      setStatusBanner(`Uploaded replacement recording for "${audioId}" (${(file.size / 1024).toFixed(1)} KB). Live immediately.`);
    } else {
      setErrorBanner(res.error ?? 'Failed to upload replacement audio.');
    }
  };

  const handleRevertAudioOverride = async (audioId: string) => {
    const res = await apiFetchJson(`/api/admin/audio/${encodeURIComponent(audioId)}/override`, {
      method: 'DELETE',
      requireAuth: true,
    });
    if (res.ok) {
      const next = { ...audioOverrides };
      delete next[audioId];
      setAudioOverrides(next);
      setRuntimeAudioOverrides(next);
      setStatusBanner(`Reverted "${audioId}" back to bundled default MP3.`);
    }
  };

  // Unauthenticated or unauthorized gates
  if (!isAuthReady || loading) {
    return (
      <main className="container-narrow" style={{ padding: '48px 16px', textAlign: 'center' }}>
        <p style={{ color: 'var(--text-secondary)' }}>Verifying owner administrator session…</p>
      </main>
    );
  }

  if (authStatus === 'unauthenticated') {
    return (
      <main className="container-narrow" style={{ padding: '48px 16px' }}>
        <div className="card-elevated card-padded" style={{ textAlign: 'center', display: 'grid', gap: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <RimauMascot size="sm" mood="thinking" />
          </div>
          <h1 style={{ fontSize: '1.4rem', margin: 0 }}>Owner Administration</h1>
          <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
            Sign in with your authorized LearnMalayLah owner account to access private controls.
          </p>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/auth?mode=signin&returnTo=%2Fadmin" className="btn btn-primary">
              Sign in as Owner
            </Link>
            <Link to="/learn" className="btn btn-secondary">
              Back to App
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (authStatus === 'forbidden') {
    return (
      <main className="container-narrow" style={{ padding: '48px 16px' }}>
        <div className="card-elevated card-padded" style={{ display: 'grid', gap: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Lock size={22} style={{ color: 'var(--error)' }} />
            <h1 style={{ fontSize: '1.35rem', margin: 0 }}>Owner Authorization Required (403)</h1>
          </div>
          <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
            Admin endpoints fail closed unless your Firebase UID is listed in the server-side{' '}
            <code>OWNER_ADMIN_UIDS</code> Cloudflare Wrangler secret.
          </p>
          {user?.uid && (
            <div className="card" style={{ padding: '12px', background: 'var(--bg-subtle)', fontSize: '0.84rem' }}>
              <div><strong>Your signed-in Firebase UID:</strong> <code>{user.uid}</code></div>
              <div style={{ marginTop: '6px' }}>
                One-time authorization command: <code>npx wrangler secret put OWNER_ADMIN_UIDS</code>
              </div>
            </div>
          )}
          <div>
            <Link to="/learn" className="btn btn-secondary">Back to Dashboard</Link>
          </div>
        </div>
      </main>
    );
  }

  const tabs: Array<{ id: AdminTab; label: string; icon: typeof BarChart3 }> = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'users', label: 'Users & Audit', icon: Users },
    { id: 'curriculum', label: 'Curriculum Editor', icon: BookOpen },
    { id: 'audio', label: 'Audio Manager', icon: Volume2 },
    { id: 'hearts-ads', label: 'Hearts & Ads', icon: Heart },
    { id: 'ai-settings', label: 'AI & Settings', icon: Mic },
    { id: 'feedback', label: 'Feedback Inbox', icon: MessageSquare },
  ];

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg-canvas)', paddingBottom: '48px' }}>
      <header style={{ background: 'var(--bg-surface)', borderBottom: '1px solid var(--border-subtle)', padding: '12px 16px' }}>
        <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <ShieldCheck size={22} style={{ color: 'var(--brand-primary)' }} />
            <div>
              <h1 style={{ fontSize: '1.15rem', margin: 0 }}>LearnMalayLah Owner Admin</h1>
              <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                {APP_VERSION_DISPLAY} · Built {APP_BUILD_TIME.slice(0, 16).replace('T', ' ')} UTC
              </span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => void loadAdminOverview()}>
              <RefreshCw size={14} /> Refresh
            </button>
            <Link to="/learn" className="btn btn-ghost btn-sm">Back to App</Link>
          </div>
        </div>
      </header>

      <main className="container" style={{ paddingTop: '18px', display: 'grid', gap: '16px' }}>
        {/* Navigation Tabs */}
        <nav aria-label="Admin sections" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                className={`btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setActiveTab(t.id)}
              >
                <Icon size={15} aria-hidden="true" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </nav>

        {statusBanner && (
          <div className="card card-padded" role="status" style={{ borderColor: 'var(--success)', background: 'var(--success-soft)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CheckCircle2 size={18} style={{ color: 'var(--success)' }} />
            <span>{statusBanner}</span>
          </div>
        )}
        {errorBanner && (
          <div className="card card-padded" role="alert" style={{ borderColor: 'var(--error)', background: 'var(--error-soft)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertTriangle size={18} style={{ color: 'var(--error)' }} />
            <span>{errorBanner}</span>
          </div>
        )}

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && overview && (
          <section style={{ display: 'grid', gap: '16px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px' }}>
              {[
                { label: 'Registered Users', value: overview.metrics.totalRegisteredUsers },
                { label: 'Daily Active (24h)', value: overview.metrics.dailyActiveUsers },
                { label: 'Weekly Active (7d)', value: overview.metrics.weeklyActiveUsers },
                { label: 'New Users (7d)', value: overview.metrics.newRegistrations7d },
                { label: 'Open Feedback', value: overview.metrics.openFeedbackReports },
                { label: 'Ad Claims Today', value: overview.metrics.rewardedAdClaimsToday },
              ].map((m) => (
                <div key={m.label} className="card card-padded">
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{m.label}</div>
                  <div style={{ fontSize: '1.65rem', fontWeight: 800, marginTop: '4px' }}>{m.value}</div>
                </div>
              ))}
            </div>

            <div className="card card-padded" style={{ display: 'grid', gap: '10px' }}>
              <h2 style={{ fontSize: '1.05rem', margin: 0 }}>Live Runtime Status (Config v{overview.config.version})</h2>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', fontSize: '0.84rem' }}>
                <span className="badge badge-neutral">Published Courses: {COURSE_LIST.length}</span>
                <span className="badge badge-neutral">Audio Clips: {Object.keys(STATIC_AUDIO_MANIFEST).length}</span>
                <span className="badge badge-neutral">
                  Live Ads: {overview.config.advertising.liveRewardedAdsEnabled ? 'ON' : 'OFF (Private Beta)'}
                </span>
                <span className="badge badge-neutral">
                  Google AI Speaking:{' '}
                  {overview.config.aiSpeaking.emergencyDisable
                    ? 'EMERGENCY PAUSED'
                    : overview.config.aiSpeaking.enabled
                      ? `ON (${overview.config.aiSpeaking.adaptiveEnabled ? 'Adaptive' : 'Manual'}, max ${overview.config.aiSpeaking.maxUserAttemptsPerDay}/day)`
                      : 'OFF'}
                </span>
                <span className="badge badge-neutral">
                  Maintenance: {overview.config.appSettings.maintenanceMode ? 'ON' : 'OFF'}
                </span>
              </div>
            </div>

            {/* Privacy-Conscious Learning & Beta Insights */}
            {overview.insights && (
              <div className="card card-padded" style={{ display: 'grid', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                  <h2 style={{ fontSize: '1.05rem', margin: 0 }}>Learning &amp; Private Beta Insights</h2>
                  <span className="badge badge-neutral" style={{ fontSize: '0.74rem' }}>
                    Aggregated only · Zero PII · No recordings stored
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px' }}>
                  {[
                    { label: 'Lesson Starts (7d)', value: overview.insights.lessonStarts7d },
                    { label: 'Lesson Completions', value: overview.insights.lessonCompletions7d },
                    { label: 'Daily Quest Learners', value: overview.insights.dailyQuestParticipants },
                    { label: 'Daily Quests Claimed', value: overview.insights.dailyQuestsClaimed },
                    { label: 'Heart Recoveries (7d)', value: overview.insights.heartRecoveries7d },
                    { label: 'Ad Previews Claimed (7d)', value: overview.insights.adPreviewClaims7d },
                  ].map((item) => (
                    <div
                      key={item.label}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--bg-muted)',
                      }}
                    >
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>{item.label}</div>
                      <div style={{ fontSize: '1.3rem', fontWeight: 800, marginTop: '2px' }}>{item.value}</div>
                    </div>
                  ))}
                </div>

                {/* Difficult Topics & Beta Feedback Trends */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
                  <div style={{ display: 'grid', gap: '6px' }}>
                    <strong style={{ fontSize: '0.88rem' }}>Difficult Vocabulary &amp; Grammar Topics</strong>
                    {overview.insights.difficultTopics.length === 0 ? (
                      <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        No aggregated mistake topics recorded yet.
                      </p>
                    ) : (
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        {overview.insights.difficultTopics.map((t) => (
                          <span key={t.topic} className="badge badge-neutral" style={{ fontSize: '0.78rem' }}>
                            {t.topic}: {t.count}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'grid', gap: '6px' }}>
                    <strong style={{ fontSize: '0.88rem' }}>Beta Feedback Trends</strong>
                    {overview.insights.feedbackTrends.length === 0 ? (
                      <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        No beta feedback reports yet.
                      </p>
                    ) : (
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        {overview.insights.feedbackTrends.map((f) => (
                          <span key={f.category} className="badge badge-neutral" style={{ fontSize: '0.78rem' }}>
                            {f.category}: {f.total} ({f.open} open)
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Commonly Missed Exercises */}
                {overview.insights.commonlyMissedExercises.length > 0 && (
                  <div style={{ display: 'grid', gap: '6px' }}>
                    <strong style={{ fontSize: '0.88rem' }}>Commonly Missed Exercises</strong>
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                        <thead>
                          <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-subtle)' }}>
                            <th style={{ padding: '5px' }}>Exercise ID</th>
                            <th style={{ padding: '5px' }}>Lesson</th>
                            <th style={{ padding: '5px' }}>Category</th>
                            <th style={{ padding: '5px' }}>Misses</th>
                          </tr>
                        </thead>
                        <tbody>
                          {overview.insights.commonlyMissedExercises.map((ex) => (
                            <tr key={ex.exerciseId} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                              <td style={{ padding: '5px' }}><code>{ex.exerciseId}</code></td>
                              <td style={{ padding: '5px' }}><code>{ex.lessonId || '—'}</code></td>
                              <td style={{ padding: '5px' }}>{ex.category}</td>
                              <td style={{ padding: '5px', fontWeight: 700 }}>{ex.count}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="card card-padded" style={{ display: 'grid', gap: '10px' }}>
              <h2 style={{ fontSize: '1.05rem', margin: 0 }}>Recent Aggregated Learning Events (No PII)</h2>
              {overview.analytics.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', margin: 0 }}>No analytics events recorded yet.</p>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
                    <thead>
                      <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-subtle)' }}>
                        <th style={{ padding: '6px' }}>Date</th>
                        <th style={{ padding: '6px' }}>Event</th>
                        <th style={{ padding: '6px' }}>Count</th>
                      </tr>
                    </thead>
                    <tbody>
                      {overview.analytics.map((a, idx) => (
                        <tr key={`${a.date_key}-${a.event_name}-${idx}`} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                          <td style={{ padding: '6px' }}>{a.date_key}</td>
                          <td style={{ padding: '6px' }}><code>{a.event_name}</code></td>
                          <td style={{ padding: '6px', fontWeight: 700 }}>{a.total}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}

        {/* TAB 2: USERS & AUDIT */}
        {activeTab === 'users' && (
          <section style={{ display: 'grid', gap: '16px' }}>
            <div className="card card-padded" style={{ display: 'grid', gap: '12px' }}>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <input
                  type="search"
                  placeholder="Search by username or UID…"
                  value={userQuery}
                  onChange={(e) => setUserQuery(e.target.value)}
                  className="auth-input"
                  style={{ maxWidth: '320px', minHeight: '42px' }}
                />
                <button type="button" className="btn btn-primary btn-sm" onClick={() => void loadTabData('users')}>
                  Search
                </button>
              </div>
              {users.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', margin: 0 }}>No matching registered users found.</p>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                    <thead>
                      <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-subtle)' }}>
                        <th style={{ padding: '6px' }}>Learner</th>
                        <th style={{ padding: '6px' }}>XP / Streak</th>
                        <th style={{ padding: '6px' }}>Tier</th>
                        <th style={{ padding: '6px' }}>Status</th>
                        <th style={{ padding: '6px' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((u) => (
                        <tr key={u.uid} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                          <td style={{ padding: '6px' }}>
                            <strong>{u.username || '(no handle)'}</strong>
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{u.uid.slice(0, 14)}…</div>
                          </td>
                          <td style={{ padding: '6px' }}>{u.total_xp ?? 0} XP · {u.streak_current ?? 0}d</td>
                          <td style={{ padding: '6px' }}>{u.entitlement_tier}</td>
                          <td style={{ padding: '6px' }}>{u.moderation_status}</td>
                          <td style={{ padding: '6px', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => void handleToggleEntitlement(u)}>
                              Toggle Preview Tier
                            </button>
                            <button type="button" className="btn btn-ghost btn-sm" onClick={() => void handleToggleModeration(u)}>
                              {u.moderation_status === 'suspended' ? 'Restore' : 'Suspend'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="card card-padded" style={{ display: 'grid', gap: '8px' }}>
              <h2 style={{ fontSize: '1.05rem', margin: 0 }}>Recent Owner Audit Logs</h2>
              {auditLogs.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', margin: 0 }}>No admin audit entries yet.</p>
              ) : (
                auditLogs.slice(0, 15).map((l) => (
                  <div key={l.id} style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    <code>{new Date(l.created_at).toISOString().slice(0, 19).replace('T', ' ')}</code> ·{' '}
                    <strong>{l.action}</strong> {l.target_id ? `(${l.target_id})` : ''}
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        {/* TAB 3: VISUAL CURRICULUM EDITOR & CSV IMPORT */}
        {activeTab === 'curriculum' && (
          <section style={{ display: 'grid', gap: '16px' }}>
            <div className="card card-padded" style={{ display: 'grid', gap: '10px' }}>
              <h2 style={{ fontSize: '1.08rem', margin: 0 }}>5-Chapter Course Architecture (A1 → A2 → B1)</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '8px' }}>
                {CHAPTER_DEFINITIONS.map((ch) => (
                  <div key={ch.id} style={{ padding: '10px', borderRadius: '10px', border: '1px solid var(--border-subtle)', background: 'var(--bg-subtle)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                      <strong style={{ fontSize: '0.85rem' }}>Ch {ch.order}: {ch.titleEn}</strong>
                      <span className="badge badge-neutral" style={{ fontSize: '0.68rem' }}>
                        {ch.status === 'published' ? 'Published' : 'Coming Soon'}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                      Units {ch.unitStart}–{ch.unitEnd} · {ch.cefrTarget}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="card card-padded" style={{ display: 'grid', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '8px' }}>
                <div>
                  <h2 style={{ fontSize: '1.08rem', margin: 0 }}>Curriculum Export, Lossless JSON Backup &amp; CSV Importer</h2>
                  <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: '2px 0 0' }}>
                    Export all 20 published units (and future Chapters 3–5 automatically) by course, chapter, or unit.
                    Advanced exercises (<code>multiple-choice</code>, <code>guided-listening</code>, <code>word-match</code>, <code>picture-choice</code>, <code>speaking</code>, etc.) are tagged <code>code-managed-preserved</code> and never silently converted or deleted on CSV import.
                  </p>
                </div>
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleDownloadTemplate}>
                  <Download size={14} /> CSV Template
                </button>
              </div>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', padding: '10px', borderRadius: '10px', background: 'var(--bg-subtle)', border: '1px solid var(--border-subtle)' }}>
                <label style={{ display: 'grid', gap: '4px', fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                  Course
                  <select
                    aria-label="Filter export by course"
                    value={exportCourseFilter}
                    onChange={(e) => {
                      setExportCourseFilter(e.target.value as 'all' | CourseDirection);
                      setExportUnitFilter('all');
                    }}
                    className="auth-input"
                    style={{ minHeight: '38px', fontSize: '0.82rem' }}
                  >
                    <option value="all">All Courses (EN→MS + MS→EN)</option>
                    <option value="en-to-ms">English → Malay (en-to-ms)</option>
                    <option value="ms-to-en">Malay → English (ms-to-en)</option>
                  </select>
                </label>

                <label style={{ display: 'grid', gap: '4px', fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                  Chapter
                  <select
                    aria-label="Filter export by chapter"
                    value={exportChapterFilter}
                    onChange={(e) => {
                      setExportChapterFilter(e.target.value as 'all' | ChapterId);
                      setExportUnitFilter('all');
                    }}
                    className="auth-input"
                    style={{ minHeight: '38px', fontSize: '0.82rem' }}
                  >
                    <option value="all">All Chapters (Auto Ch 1–5)</option>
                    {CHAPTER_DEFINITIONS.map((ch) => (
                      <option key={ch.id} value={ch.id}>
                        Ch {ch.order}: {ch.titleEn} (Units {ch.unitStart}–{ch.unitEnd})
                      </option>
                    ))}
                  </select>
                </label>

                <label style={{ display: 'grid', gap: '4px', fontSize: '0.76rem', color: 'var(--text-secondary)', minWidth: '200px', flex: '1 1 200px' }}>
                  Unit
                  <select
                    aria-label="Filter export by unit"
                    value={effectiveUnitFilter}
                    onChange={(e) => setExportUnitFilter(e.target.value)}
                    className="auth-input"
                    style={{ minHeight: '38px', fontSize: '0.82rem' }}
                  >
                    <option value="all">All matching units ({availableExportUnits.length})</option>
                    {availableExportUnits.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.label}
                      </option>
                    ))}
                  </select>
                </label>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignSelf: 'flex-end' }}>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={handleExportFilteredCsv}>
                    <Download size={14} /> Export CSV
                  </button>
                  <button type="button" className="btn btn-primary btn-sm" onClick={handleExportJsonBackup}>
                    <Download size={14} /> Lossless JSON Backup
                  </button>
                </div>
              </div>

              <input
                type="text"
                value={draftLabel}
                onChange={(e) => setDraftLabel(e.target.value)}
                placeholder="Release label (e.g. Unit 4 Draft v1)"
                className="auth-input"
                style={{ maxWidth: '360px', minHeight: '42px' }}
              />
              <textarea
                rows={8}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                style={{ width: '100%', fontFamily: 'monospace', fontSize: '0.8rem', padding: '10px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-default)', background: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
              />
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-secondary" onClick={handleDryRunValidate}>
                  Dry-Run Validate
                </button>
                <button type="button" className="btn btn-primary" onClick={() => void handleSaveCurriculumDraft()}>
                  <Save size={15} /> Save Versioned Draft
                </button>
              </div>

              {csvValidation && (
                <div className="card" style={{ padding: '12px', background: csvValidation.valid ? 'var(--success-soft)' : 'var(--error-soft)', display: 'grid', gap: '6px' }}>
                  <strong>
                    {csvValidation.valid
                      ? `Valid: ${csvValidation.summary.totalRows} exercise(s) across ${csvValidation.summary.uniqueLessons} lesson(s) (${csvValidation.summary.csvEditableRows} CSV-editable, ${csvValidation.summary.codeManagedRows} code-managed preserved).`
                      : `Found ${csvValidation.errors.length} validation error(s):`}
                  </strong>
                  {csvValidation.errors.map((e, i) => (
                    <div key={i} style={{ fontSize: '0.82rem' }}>
                      Row {e.rowNumber}: {e.message}
                    </div>
                  ))}
                  {csvValidation.codeManagedWarnings.length > 0 && (
                    <div style={{ fontSize: '0.8rem', padding: '8px', borderRadius: '8px', background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)' }}>
                      <strong>Code-Managed Exercises Preserved ({csvValidation.codeManagedWarnings.length}):</strong>
                      <div style={{ color: 'var(--text-secondary)', marginTop: '2px' }}>
                        These advanced exercise types keep their exact structure and require TypeScript code edits for structural changes (options, pairs, transcripts, audio-to-picture, or speaking rules). Only prompt/explanation/audioId text updates apply to existing IDs.
                      </div>
                      {csvValidation.codeManagedWarnings.slice(0, 5).map((w, i) => (
                        <div key={i} style={{ marginTop: '3px', fontFamily: 'monospace', fontSize: '0.75rem' }}>
                          Row {w.rowNumber} ({w.exerciseId} · {w.exerciseType})
                        </div>
                      ))}
                      {csvValidation.codeManagedWarnings.length > 5 && (
                        <div style={{ marginTop: '3px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          …and {csvValidation.codeManagedWarnings.length - 5} more code-managed row(s).
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="card card-padded" style={{ display: 'grid', gap: '10px' }}>
              <h2 style={{ fontSize: '1.05rem', margin: 0 }}>Versioned Curriculum Releases</h2>
              {releases.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', margin: 0 }}>
                  No custom releases saved yet — learners are using the verified bundled curriculum (48 lessons, 294 exercises).
                </p>
              ) : (
                releases.map((r) => (
                  <div key={r.version} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', padding: '8px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                    <div>
                      <strong>v{r.version} — {r.label}</strong>{' '}
                      <span className="badge badge-neutral">{r.status}</span>
                    </div>
                    {r.status !== 'published' && (
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => void handlePublishRelease(r.version)}>
                        Publish / Rollback to v{r.version}
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        {/* TAB 4: AUDIO MANAGER */}
        {activeTab === 'audio' && (
          <section className="card card-padded" style={{ display: 'grid', gap: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <div>
                <h2 style={{ fontSize: '1.08rem', margin: 0 }}>Audio Quality &amp; Replacement Manager ({Object.keys(STATIC_AUDIO_MANIFEST).length} clips)</h2>
                <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: missingAudioIds.length > 0 ? 'var(--accent-hibiscus-ink)' : 'var(--brand-primary-ink)' }}>
                  {missingAudioIds.length === 0
                    ? `0 missing audio references detected · ${Object.keys(audioOverrides).length} custom owner replacement(s) active`
                    : `${missingAudioIds.length} missing audio reference(s): ${missingAudioIds.slice(0, 5).join(', ')}`}
                </p>
              </div>
              <input
                type="search"
                placeholder="Filter by audio ID or phrase…"
                value={audioSearch}
                onChange={(e) => setAudioSearch(e.target.value)}
                className="auth-input"
                style={{ maxWidth: '280px', minHeight: '42px' }}
              />
            </div>
            <div style={{ display: 'grid', gap: '8px' }}>
              {audioClipList.map((clip) => {
                const review = audioStatuses[clip.audioId] ?? 'unreviewed';
                const hasOverride = Boolean(audioOverrides[clip.audioId]);
                return (
                  <div key={clip.audioId} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap', padding: '8px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                    <div style={{ minWidth: '200px', flex: 1 }}>
                      <strong>{clip.audioId}</strong>{' '}
                      {hasOverride && <span className="badge badge-formal" style={{ fontSize: '0.68rem' }}>Custom Upload</span>}
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                        {clip.lang} · {clip.speaker} · Status: <strong>{review}</strong>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <AudioButton audioId={clip.audioId} text={clip.audioId} lang={clip.lang} showSlow compact />
                      <label className="btn btn-ghost btn-sm" style={{ cursor: 'pointer', margin: 0 }}>
                        Replace (≤128KB)
                        <input
                          type="file"
                          accept="audio/mpeg,audio/mp4,audio/wav,audio/webm,audio/ogg,.mp3,.m4a,.wav,.webm,.ogg"
                          style={{ display: 'none' }}
                          onChange={(e) => {
                            const f = e.target.files?.[0] ?? null;
                            void handleUploadAudioOverride(clip.audioId, f);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      {hasOverride && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => void handleRevertAudioOverride(clip.audioId)}
                        >
                          Revert
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => void handleMarkAudioReviewed(clip.audioId, review === 'reviewed' ? 'needs-fix' : 'reviewed')}
                      >
                        {review === 'reviewed' ? 'Flag fix' : 'Mark reviewed'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* TAB 5: HEARTS & REWARDED ADS */}
        {activeTab === 'hearts-ads' && configDraft && (
          <section className="card card-padded" style={{ display: 'grid', gap: '16px' }}>
            <h2 style={{ fontSize: '1.08rem', margin: 0 }}>Hearts &amp; Rewarded Advertising Configuration</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
              <label style={{ display: 'grid', gap: '4px', fontSize: '0.86rem' }}>
                <span>Max Hearts (1–10)</span>
                <input type="number" min={1} max={10} className="auth-input" value={configDraft.hearts.maxHearts}
                  onChange={(e) => setConfigDraft({ ...configDraft, hearts: { ...configDraft.hearts, maxHearts: Number(e.target.value) } })} />
              </label>
              <label style={{ display: 'grid', gap: '4px', fontSize: '0.86rem' }}>
                <span>Auto-Refill Interval (min, 15–180)</span>
                <input type="number" min={15} max={180} className="auth-input" value={configDraft.hearts.autoRefillMinutes}
                  onChange={(e) => setConfigDraft({ ...configDraft, hearts: { ...configDraft.hearts, autoRefillMinutes: Number(e.target.value) } })} />
              </label>
              <label style={{ display: 'grid', gap: '4px', fontSize: '0.86rem' }}>
                <span>Practice Refill Reward (1–5)</span>
                <input type="number" min={1} max={5} className="auth-input" value={configDraft.hearts.practiceRefillReward}
                  onChange={(e) => setConfigDraft({ ...configDraft, hearts: { ...configDraft.hearts, practiceRefillReward: Number(e.target.value) } })} />
              </label>
              <label style={{ display: 'grid', gap: '4px', fontSize: '0.86rem' }}>
                <span>Rewarded Ad Hearts (1–5)</span>
                <input type="number" min={1} max={5} className="auth-input" value={configDraft.advertising.heartsPerReward}
                  onChange={(e) => setConfigDraft({ ...configDraft, advertising: { ...configDraft.advertising, heartsPerReward: Number(e.target.value) } })} />
              </label>
              <label style={{ display: 'grid', gap: '4px', fontSize: '0.86rem' }}>
                <span>Daily Rewarded Ad Limit (0–10)</span>
                <input type="number" min={0} max={10} className="auth-input" value={configDraft.advertising.dailyRewardLimit}
                  onChange={(e) => setConfigDraft({ ...configDraft, advertising: { ...configDraft.advertising, dailyRewardLimit: Number(e.target.value) } })} />
              </label>
              <label style={{ display: 'grid', gap: '4px', fontSize: '0.86rem' }}>
                <span>Google Ad Manager Approval Status</span>
                <select className="auth-input" value={configDraft.advertising.approvalStatus}
                  onChange={(e) => setConfigDraft({ ...configDraft, advertising: { ...configDraft.advertising, approvalStatus: e.target.value as RuntimeConfig['advertising']['approvalStatus'] } })}>
                  <option value="not-submitted">Not Submitted (Private Beta)</option>
                  <option value="pending-review">Pending Review</option>
                  <option value="domain-blocked">workers.dev Domain Blocked (Future Custom Domain)</option>
                  <option value="approved">Approved</option>
                </select>
              </label>
              <label style={{ display: 'grid', gap: '4px', fontSize: '0.86rem' }}>
                <span>GAM Network Code (digits only)</span>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={20}
                  placeholder="e.g. 22639388115"
                  className="auth-input"
                  value={configDraft.advertising.gamNetworkCode ?? ''}
                  onChange={(e) =>
                    setConfigDraft({
                      ...configDraft,
                      advertising: { ...configDraft.advertising, gamNetworkCode: e.target.value },
                    })
                  }
                />
              </label>
              <label style={{ display: 'grid', gap: '4px', fontSize: '0.86rem' }}>
                <span>GAM Rewarded Ad Unit Path</span>
                <input
                  type="text"
                  maxLength={120}
                  placeholder="/12345678/learnmalaylah_hearts_rewarded"
                  className="auth-input"
                  value={configDraft.advertising.gamRewardedAdUnitPath ?? ''}
                  onChange={(e) =>
                    setConfigDraft({
                      ...configDraft,
                      advertising: { ...configDraft.advertising, gamRewardedAdUnitPath: e.target.value },
                    })
                  }
                />
              </label>
              <label style={{ display: 'grid', gap: '4px', fontSize: '0.86rem' }}>
                <span>Publisher Verification Tag (optional)</span>
                <input
                  type="text"
                  maxLength={100}
                  placeholder="pub-0000000000000000"
                  className="auth-input"
                  value={configDraft.advertising.publisherVerificationTag ?? ''}
                  onChange={(e) =>
                    setConfigDraft({
                      ...configDraft,
                      advertising: { ...configDraft.advertising, publisherVerificationTag: e.target.value },
                    })
                  }
                />
              </label>
            </div>
            <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', fontSize: '0.9rem' }}>
              <label><input type="checkbox" checked={configDraft.hearts.enabled} onChange={(e) => setConfigDraft({ ...configDraft, hearts: { ...configDraft.hearts, enabled: e.target.checked } })} /> Hearts System Enabled</label>
              <label><input type="checkbox" checked={configDraft.advertising.testAdsEnabled} onChange={(e) => setConfigDraft({ ...configDraft, advertising: { ...configDraft.advertising, testAdsEnabled: e.target.checked } })} /> Demo/Test Ads Enabled</label>
              <label><input type="checkbox" checked={configDraft.advertising.liveRewardedAdsEnabled} onChange={(e) => setConfigDraft({ ...configDraft, advertising: { ...configDraft.advertising, liveRewardedAdsEnabled: e.target.checked } })} /> Live Rewarded Ads (Keep OFF in Private Beta)</label>
              <label><input type="checkbox" checked={configDraft.advertising.nonPersonalizedAdsDefault ?? true} onChange={(e) => setConfigDraft({ ...configDraft, advertising: { ...configDraft.advertising, nonPersonalizedAdsDefault: e.target.checked } })} /> Non-Personalized Ads Default</label>
              <label><input type="checkbox" checked={configDraft.advertising.underAgeRestricted ?? true} onChange={(e) => setConfigDraft({ ...configDraft, advertising: { ...configDraft.advertising, underAgeRestricted: e.target.checked } })} /> Under-Age / Child-Directed Safe Treatment</label>
              <label><input type="checkbox" checked={configDraft.advertising.emergencyDisable} onChange={(e) => setConfigDraft({ ...configDraft, advertising: { ...configDraft.advertising, emergencyDisable: e.target.checked } })} /> Emergency Kill Switch (Ads)</label>
            </div>
            <div>
              <button type="button" className="btn btn-primary" onClick={() => void saveRuntimeConfig()}>
                <Save size={15} /> Save Hearts &amp; Ads Config
              </button>
            </div>
          </section>
        )}

        {/* TAB 6: AI SPEAKING ANALYTICS, ADAPTIVE QUOTA & APP SETTINGS */}
        {activeTab === 'ai-settings' && configDraft && (
          <div style={{ display: 'grid', gap: '16px' }}>
            {/* AI Speaking Live Analytics & Tomorrow Forecast */}
            <section className="card card-padded" style={{ display: 'grid', gap: '14px' }} data-testid="admin-speaking-analytics">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                <div>
                  <h2 style={{ fontSize: '1.08rem', margin: 0 }}>
                    <Mic size={18} style={{ verticalAlign: '-3px', marginRight: '6px' }} />
                    AI Speaking Analytics &amp; Adaptive Free-Tier Quota
                  </h2>
                  <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    Google Sign-In learners only · Aggregated counters only (zero recordings or transcripts stored).
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => void loadSpeakingAnalytics()}>
                    <RefreshCw size={14} /> Refresh Analytics
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ borderColor: 'var(--status-error-border)', color: 'var(--status-error-ink)' }}
                    onClick={() => void handleImmediateSpeakingKillSwitch()}
                  >
                    <AlertTriangle size={14} /> Emergency Disable Now
                  </button>
                </div>
              </div>

              {speakingAnalyticsError && (
                <div className="card" style={{ padding: '10px 12px', borderColor: 'var(--brand-gold)', fontSize: '0.85rem' }}>
                  {speakingAnalyticsError}
                </div>
              )}

              {speakingAnalytics && (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px' }}>
                    {[
                      { label: 'Unique Users Today', value: speakingAnalytics.today.uniqueUsers },
                      { label: 'Total Attempts Today', value: speakingAnalytics.today.totalAttempts },
                      {
                        label: 'Accepted / Rejected',
                        value: `${speakingAnalytics.today.acceptedRequests} / ${speakingAnalytics.today.rejectedRequests}`,
                      },
                      {
                        label: 'Actual / Est. Neurons',
                        value: `${speakingAnalytics.today.actualNeurons} / ${speakingAnalytics.today.estimatedNeurons}`,
                      },
                      {
                        label: 'Remaining Daily Budget',
                        value: `${speakingAnalytics.today.remainingBudgetNeurons} / ${speakingAnalytics.today.globalDailyBudget}`,
                      },
                      {
                        label: 'Active Allowance Today',
                        value: `${speakingAnalytics.today.effectiveAllowanceToday} / user`,
                      },
                    ].map((kpi) => (
                      <div key={kpi.label} className="card" style={{ padding: '10px 12px' }}>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>{kpi.label}</div>
                        <div style={{ fontSize: '1.2rem', fontWeight: 800, marginTop: '4px' }}>{kpi.value}</div>
                      </div>
                    ))}
                  </div>

                  {/* Tomorrow Adaptive Forecast & Recommendation */}
                  <div
                    className="card"
                    style={{
                      padding: '12px 14px',
                      display: 'grid',
                      gap: '6px',
                      borderColor: 'var(--brand-primary)',
                      background: 'var(--brand-primary-soft)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                      <strong style={{ fontSize: '0.94rem' }}>
                        Tomorrow&apos;s Adaptive Recommendation: {speakingAnalytics.forecastTomorrow.recommendedAllowance}{' '}
                        attempt{speakingAnalytics.forecastTomorrow.recommendedAllowance === 1 ? '' : 's'} / Google user
                      </strong>
                      <span className="badge badge-neutral">
                        {speakingAnalytics.forecastTomorrow.adaptiveEnabled ? 'Adaptive ON' : 'Manual Mode'} ·{' '}
                        {Math.round(speakingAnalytics.today.reserveRatio * 100)}% Free-Tier Reserve
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-primary)' }}>
                      {speakingAnalytics.forecastTomorrow.reason}
                    </p>
                    <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      <span>Predicted Users Tomorrow: <strong>{speakingAnalytics.forecastTomorrow.predictedUsersTomorrow}</strong></span>
                      <span>Forecast @ 1/day: <strong>{speakingAnalytics.forecastTomorrow.predictedAttemptsAt1} calls (~{Math.round(speakingAnalytics.forecastTomorrow.predictedNeuronsAt1)} Neurons)</strong></span>
                      <span>Forecast @ 2/day: <strong>{speakingAnalytics.forecastTomorrow.predictedAttemptsAt2} calls (~{Math.round(speakingAnalytics.forecastTomorrow.predictedNeuronsAt2)} Neurons)</strong></span>
                      <span>7d Avg Duration: <strong>{speakingAnalytics.forecastTomorrow.rolling7dAvgDurationSec}s</strong></span>
                      <span>7d Denied Demand: <strong>{speakingAnalytics.forecastTomorrow.rolling7dDeniedDemand}</strong></span>
                    </div>
                  </div>

                  {/* 7-Day & 30-Day Usage History */}
                  <div style={{ display: 'grid', gap: '8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                      <strong style={{ fontSize: '0.92rem' }}>Usage History ({speakingHistoryRange === '7d' ? 'Last 7 Days' : 'Last 30 Days'})</strong>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          type="button"
                          className={`btn btn-sm ${speakingHistoryRange === '7d' ? 'btn-primary' : 'btn-secondary'}`}
                          onClick={() => setSpeakingHistoryRange('7d')}
                        >
                          7 Days
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${speakingHistoryRange === '30d' ? 'btn-primary' : 'btn-secondary'}`}
                          onClick={() => setSpeakingHistoryRange('30d')}
                        >
                          30 Days
                        </button>
                      </div>
                    </div>
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                        <thead>
                          <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-secondary)' }}>
                            <th style={{ padding: '6px 8px' }}>UTC Date</th>
                            <th style={{ padding: '6px 8px' }}>Users</th>
                            <th style={{ padding: '6px 8px' }}>Accepted</th>
                            <th style={{ padding: '6px 8px' }}>Rejected</th>
                            <th style={{ padding: '6px 8px' }}>Denied Demand</th>
                            <th style={{ padding: '6px 8px' }}>Avg Sec</th>
                            <th style={{ padding: '6px 8px' }}>Actual / Est Neurons</th>
                            <th style={{ padding: '6px 8px' }}>Limit</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(speakingHistoryRange === '7d'
                            ? speakingAnalytics.history7d
                            : speakingAnalytics.history30d
                          )
                            .slice()
                            .reverse()
                            .map((row) => (
                              <tr key={row.utcDay} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                                <td style={{ padding: '6px 8px', fontWeight: 600 }}>{row.utcDay}</td>
                                <td style={{ padding: '6px 8px' }}>{row.uniqueUsers}</td>
                                <td style={{ padding: '6px 8px' }}>{row.acceptedRequests}</td>
                                <td style={{ padding: '6px 8px' }}>{row.rejectedRequests}</td>
                                <td style={{ padding: '6px 8px' }}>{row.deniedDemandAttempts}</td>
                                <td style={{ padding: '6px 8px' }}>{row.avgDurationSec}s</td>
                                <td style={{ padding: '6px 8px' }}>{row.actualNeurons} / {row.estimatedNeurons}</td>
                                <td style={{ padding: '6px 8px' }}>
                                  {row.announcedAllowance}/day{row.globalCutoffTriggered ? ' (Cutoff)' : ''}
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </section>

            {/* Manual Owner Controls & App Settings */}
            <section className="card card-padded" style={{ display: 'grid', gap: '16px' }}>
              <h2 style={{ fontSize: '1.08rem', margin: 0 }}>
                <Settings size={18} style={{ verticalAlign: '-3px', marginRight: '6px' }} />
                AI Speaking Controls (Hard AED 0 Ceilings) &amp; App Settings
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
                <label style={{ display: 'grid', gap: '4px', fontSize: '0.86rem' }}>
                  <span>Public Daily Speaking Allowance (0–3)</span>
                  <input
                    type="number"
                    min={0}
                    max={3}
                    className="auth-input"
                    value={configDraft.aiSpeaking.maxUserAttemptsPerDay}
                    onChange={(e) =>
                      setConfigDraft({
                        ...configDraft,
                        aiSpeaking: {
                          ...configDraft.aiSpeaking,
                          maxUserAttemptsPerDay: Math.max(0, Math.min(3, Number(e.target.value))),
                        },
                      })
                    }
                  />
                </label>
                <label style={{ display: 'grid', gap: '4px', fontSize: '0.86rem' }}>
                  <span>Private-Beta Allowance (0–10 · auto-granted to all Google users while Private Beta Mode is ON)</span>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    className="auth-input"
                    value={configDraft.aiSpeaking.betaAttemptsPerDay ?? 10}
                    onChange={(e) =>
                      setConfigDraft({
                        ...configDraft,
                        aiSpeaking: {
                          ...configDraft.aiSpeaking,
                          betaAttemptsPerDay: Math.max(0, Math.min(10, Number(e.target.value))),
                        },
                      })
                    }
                  />
                </label>
                <label style={{ display: 'grid', gap: '4px', fontSize: '0.86rem' }}>
                  <span>Verified Owner Testing Allowance (0–30)</span>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    className="auth-input"
                    value={configDraft.aiSpeaking.ownerAttemptsPerDay ?? 30}
                    onChange={(e) =>
                      setConfigDraft({
                        ...configDraft,
                        aiSpeaking: {
                          ...configDraft.aiSpeaking,
                          ownerAttemptsPerDay: Math.max(0, Math.min(30, Number(e.target.value))),
                        },
                      })
                    }
                  />
                </label>
                <label style={{ display: 'grid', gap: '4px', fontSize: '0.86rem' }}>
                  <span>Global Daily Neuron Cap (500–8000 · ≥20% Reserve)</span>
                  <input
                    type="number"
                    min={500}
                    max={8000}
                    className="auth-input"
                    value={configDraft.aiSpeaking.globalDailyNeuronBudget}
                    onChange={(e) =>
                      setConfigDraft({
                        ...configDraft,
                        aiSpeaking: {
                          ...configDraft.aiSpeaking,
                          globalDailyNeuronBudget: Number(e.target.value),
                        },
                      })
                    }
                  />
                </label>
              </div>
              <label style={{ display: 'grid', gap: '4px', fontSize: '0.86rem' }}>
                <span>Global App Announcement Banner (optional)</span>
                <input
                  type="text"
                  maxLength={280}
                  className="auth-input"
                  placeholder="Leave blank for no banner"
                  value={configDraft.appSettings.announcement}
                  onChange={(e) =>
                    setConfigDraft({
                      ...configDraft,
                      appSettings: { ...configDraft.appSettings, announcement: e.target.value },
                    })
                  }
                />
              </label>
              <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', fontSize: '0.9rem' }}>
                <label>
                  <input
                    type="checkbox"
                    checked={configDraft.aiSpeaking.enabled}
                    onChange={(e) =>
                      setConfigDraft({
                        ...configDraft,
                        aiSpeaking: { ...configDraft.aiSpeaking, enabled: e.target.checked },
                      })
                    }
                  />{' '}
                  Google Sign-In AI Speaking Enabled
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={configDraft.aiSpeaking.adaptiveEnabled ?? true}
                    onChange={(e) =>
                      setConfigDraft({
                        ...configDraft,
                        aiSpeaking: { ...configDraft.aiSpeaking, adaptiveEnabled: e.target.checked },
                      })
                    }
                  />{' '}
                  Adaptive Daily Quota Enabled (0–2 auto-adjust)
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={configDraft.aiSpeaking.emergencyDisable}
                    onChange={(e) =>
                      setConfigDraft({
                        ...configDraft,
                        aiSpeaking: { ...configDraft.aiSpeaking, emergencyDisable: e.target.checked },
                      })
                    }
                  />{' '}
                  Emergency Kill Switch (AI)
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={configDraft.appSettings.maintenanceMode}
                    onChange={(e) =>
                      setConfigDraft({
                        ...configDraft,
                        appSettings: { ...configDraft.appSettings, maintenanceMode: e.target.checked },
                      })
                    }
                  />{' '}
                  Maintenance Mode
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={configDraft.appSettings.leaderboardsEnabled}
                    onChange={(e) =>
                      setConfigDraft({
                        ...configDraft,
                        appSettings: { ...configDraft.appSettings, leaderboardsEnabled: e.target.checked },
                      })
                    }
                  />{' '}
                  Leaderboards
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={configDraft.appSettings.friendsEnabled}
                    onChange={(e) =>
                      setConfigDraft({
                        ...configDraft,
                        appSettings: { ...configDraft.appSettings, friendsEnabled: e.target.checked },
                      })
                    }
                  />{' '}
                  Friends
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={configDraft.appSettings.notificationsEnabled}
                    onChange={(e) =>
                      setConfigDraft({
                        ...configDraft,
                        appSettings: { ...configDraft.appSettings, notificationsEnabled: e.target.checked },
                      })
                    }
                  />{' '}
                  Notifications
                </label>
              </div>
              <div>
                <button type="button" className="btn btn-primary" onClick={() => void saveRuntimeConfig()}>
                  <Save size={15} /> Save AI &amp; App Settings
                </button>
              </div>
            </section>
          </div>
        )}

        {/* TAB 7: PRIVATE FEEDBACK INBOX */}
        {activeTab === 'feedback' && (
          <section className="card card-padded" style={{ display: 'grid', gap: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <h2 style={{ fontSize: '1.08rem', margin: 0 }}>Private Feedback Inbox</h2>
              <select className="auth-input" style={{ maxWidth: '200px', minHeight: '42px' }} value={feedbackFilter} onChange={(e) => setFeedbackFilter(e.target.value)}>
                <option value="">All Statuses</option>
                <option value="new">New</option>
                <option value="investigating">Investigating</option>
                <option value="resolved">Resolved</option>
                <option value="dismissed">Dismissed</option>
              </select>
            </div>
            {feedback.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', margin: 0 }}>No feedback reports match this filter.</p>
            ) : (
              feedback.map((r) => (
                <div key={r.id} className="card" style={{ padding: '12px', display: 'grid', gap: '6px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap', fontSize: '0.82rem' }}>
                    <span>
                      <strong>{r.category}</strong> · {r.lesson_id || 'General'} {r.exercise_id ? `(${r.exercise_id})` : ''} · {r.device_category}
                    </span>
                    <span className="badge badge-neutral">{r.status}</span>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.9rem' }}>{r.description}</p>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {(['investigating', 'resolved', 'dismissed'] as const).map((st) => (
                      <button key={st} type="button" className="btn btn-secondary btn-sm" onClick={() => void handleFeedbackStatus(r, st)}>
                        Mark {st}
                      </button>
                    ))}
                  </div>
                </div>
              ))
            )}
          </section>
        )}
      </main>
    </div>
  );
}
