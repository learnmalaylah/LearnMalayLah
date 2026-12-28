import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Download,
  Flag,
  Search,
  Volume2,
} from 'lucide-react';
import { AudioButton } from '../components/AudioButton';
import { getAudioAlignment } from '../curriculum/audioAlignments';
import audioAuditReport from '../curriculum/audioAuditReport.json';

interface AuditedClip {
  audioId: string;
  lang: 'ms-MY' | 'en-US';
  expectedSpokenText: string;
  lockedText: string | null;
  detectedTranscript: string | null;
  speaker: string;
  src: string;
  durationSec: number | null;
  bytes: number;
  lessons: string[];
  status: 'ok' | 'suspicious' | 'mismatch';
  flags: string[];
  humanReviewStatus: string;
}

type ManualDecision = 'approved' | 'flagged';
type FilterMode = 'all' | 'issues' | 'manual-flagged' | 'manual-approved' | 'pending';

const REVIEW_STORAGE_KEY = 'learnmalaylah_audio_review_decisions_v1';

function loadManualDecisions(): Record<string, ManualDecision> {
  try {
    const raw = window.localStorage.getItem(REVIEW_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, ManualDecision>;
  } catch {
    return {};
  }
}

function saveManualDecisions(next: Record<string, ManualDecision>) {
  try {
    window.localStorage.setItem(REVIEW_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

export default function AudioReviewPage() {
  const clips = audioAuditReport.clips as AuditedClip[];
  const [filter, setFilter] = useState<FilterMode>('all');
  const [query, setQuery] = useState('');
  const [langFilter, setLangFilter] = useState<'all' | 'ms-MY' | 'en-US'>('all');
  const [decisions, setDecisions] = useState<Record<string, ManualDecision>>(() =>
    typeof window !== 'undefined' ? loadManualDecisions() : {},
  );

  const setDecision = (audioId: string, decision: ManualDecision | null) => {
    setDecisions((prev) => {
      const next = { ...prev };
      if (decision === null) delete next[audioId];
      else next[audioId] = decision;
      saveManualDecisions(next);
      return next;
    });
  };

  const counts = useMemo(() => {
    const autoIssues = clips.filter((c) => c.status !== 'ok').length;
    const manualFlagged = clips.filter((c) => decisions[c.audioId] === 'flagged').length;
    const manualApproved = clips.filter((c) => decisions[c.audioId] === 'approved').length;
    return {
      total: clips.length,
      autoIssues,
      manualFlagged,
      manualApproved,
      pending: clips.length - manualApproved,
    };
  }, [clips, decisions]);

  const filteredClips = useMemo(() => {
    const q = query.trim().toLowerCase();
    return clips.filter((clip) => {
      if (langFilter !== 'all' && clip.lang !== langFilter) return false;
      const decision = decisions[clip.audioId];
      if (filter === 'issues' && clip.status === 'ok' && decision !== 'flagged') return false;
      if (filter === 'manual-flagged' && decision !== 'flagged') return false;
      if (filter === 'manual-approved' && decision !== 'approved') return false;
      if (filter === 'pending' && decision === 'approved') return false;
      if (!q) return true;
      return (
        clip.audioId.toLowerCase().includes(q) ||
        clip.expectedSpokenText.toLowerCase().includes(q) ||
        (clip.detectedTranscript ?? '').toLowerCase().includes(q) ||
        clip.lessons.some((l) => l.toLowerCase().includes(q))
      );
    });
  }, [clips, decisions, filter, langFilter, query]);

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      auditGeneratedAt: audioAuditReport.generatedAt,
      transcriptionModel: audioAuditReport.transcriptionModel,
      decisions,
      flaggedClips: clips
        .filter((c) => decisions[c.audioId] === 'flagged' || c.status !== 'ok')
        .map((c) => ({
          audioId: c.audioId,
          lang: c.lang,
          expectedSpokenText: c.expectedSpokenText,
          detectedTranscript: c.detectedTranscript,
          autoFlags: c.flags,
          manualDecision: decisions[c.audioId] ?? null,
        })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `learnmalaylah-audio-review-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg-canvas)', paddingBottom: '48px' }}>
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 20,
          background: 'color-mix(in srgb, var(--bg-surface) 94%, transparent)',
          backdropFilter: 'blur(8px)',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <div
          className="container"
          style={{
            minHeight: '56px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            flexWrap: 'wrap',
            paddingBlock: '8px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Link to="/settings" className="btn btn-secondary" style={{ minHeight: '40px', padding: '6px 12px' }}>
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Settings</span>
            </Link>
            <div>
              <h1 style={{ fontSize: '1.05rem', lineHeight: 1.2 }}>
                Audio Review Lab (Developer QA)
              </h1>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                {counts.total} clips · {counts.autoIssues} auto-flagged · {counts.manualApproved} approved · {counts.manualFlagged} flagged
              </p>
            </div>
          </div>

          <button type="button" className="btn btn-secondary" onClick={handleExport}>
            <Download size={16} aria-hidden="true" />
            <span>Export Review JSON</span>
          </button>
        </div>
      </header>

      <main className="container" style={{ paddingTop: '18px', display: 'grid', gap: '14px' }}>
        <section
          className="card card-padded"
          style={{
            display: 'grid',
            gap: '8px',
            borderColor: 'color-mix(in srgb, var(--brand-primary) 35%, var(--border-subtle))',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '0.9rem' }}>
            <Volume2 size={18} style={{ color: 'var(--brand-primary-ink)' }} aria-hidden="true" />
            <span>Exact Spoken-Content QA · {audioAuditReport.transcriptionModel ?? 'Structural audit'}</span>
          </div>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
            {audioAuditReport.disclaimer}
          </p>
        </section>

        {/* Search & Filter Controls */}
        <section className="card card-padded" style={{ display: 'grid', gap: '10px' }}>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: '1 1 220px' }}>
              <Search
                size={16}
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                }}
              />
              <input
                type="search"
                className="text-input"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter by word, audio ID, transcript, or lesson..."
                aria-label="Filter audio clips"
                style={{ paddingLeft: '36px', minHeight: '44px' }}
              />
            </div>

            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {(['all', 'ms-MY', 'en-US'] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  className={`btn ${langFilter === lang ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ minHeight: '44px', padding: '0 12px' }}
                  onClick={() => setLangFilter(lang)}
                >
                  {lang === 'all' ? 'All Languages' : lang}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {(
              [
                ['all', `All (${counts.total})`],
                ['issues', `Suspicious / Flagged (${counts.autoIssues + counts.manualFlagged})`],
                ['pending', `Pending Human Review (${counts.pending})`],
                ['manual-approved', `Approved (${counts.manualApproved})`],
                ['manual-flagged', `Flagged for Fix (${counts.manualFlagged})`],
              ] as [FilterMode, string][]
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                className={`btn ${filter === mode ? 'btn-primary' : 'btn-secondary'}`}
                style={{ minHeight: '40px', padding: '0 12px', fontSize: '0.84rem' }}
                onClick={() => setFilter(mode)}
              >
                {label}
              </button>
            ))}
          </div>
        </section>

        {/* Clips List */}
        <section style={{ display: 'grid', gap: '10px' }} aria-label="Audited audio clips">
          {filteredClips.length === 0 ? (
            <div className="card card-padded" style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
              No clips match the current filter.
            </div>
          ) : (
            filteredClips.map((clip) => {
              const decision = decisions[clip.audioId];
              const isIssue = clip.status !== 'ok' || decision === 'flagged';
              const align = getAudioAlignment(clip.audioId);
              return (
                <article
                  key={clip.audioId}
                  className="card card-padded"
                  style={{
                    display: 'grid',
                    gap: '10px',
                    borderColor: isIssue
                      ? 'var(--status-error-ink)'
                      : decision === 'approved'
                        ? 'var(--status-success-ink)'
                        : 'var(--border-subtle)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: '10px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ display: 'grid', gap: '4px', minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: '1rem' }}>{clip.expectedSpokenText}</strong>
                        <span className="badge badge-neutral">{clip.lang}</span>
                        <span className="badge badge-neutral">{clip.speaker}</span>
                        {clip.durationSec !== null && (
                          <span className="badge badge-neutral">{clip.durationSec}s</span>
                        )}
                        {align && (
                          <span
                            className="badge"
                            style={{
                              background:
                                align.mode === 'verified-phrase'
                                  ? '#E0F2FE'
                                  : 'var(--bg-subtle)',
                              color:
                                align.mode === 'verified-phrase'
                                  ? '#0369A1'
                                  : 'var(--text-secondary)',
                            }}
                          >
                            {align.mode === 'verified-phrase'
                              ? `Phrase Sync (${align.segments.length})`
                              : 'Static Transcript'}
                          </span>
                        )}
                        {clip.status !== 'ok' && (
                          <span
                            className="badge"
                            style={{ background: 'var(--status-error-bg)', color: 'var(--status-error-ink)' }}
                          >
                            <AlertTriangle size={12} aria-hidden="true" />
                            {clip.flags.join(', ')}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                        <strong>Detected transcript:</strong>{' '}
                        {clip.detectedTranscript ? `“${clip.detectedTranscript}”` : 'Not transcribed'}
                      </div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                        <code>{clip.audioId}</code>
                        {clip.lessons.length > 0 ? ` · Lessons: ${clip.lessons.join(', ')}` : ''}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                      <AudioButton
                        audioId={clip.audioId}
                        text={clip.expectedSpokenText}
                        lang={clip.lang}
                        compact
                        showSlow
                        label="Listen"
                      />
                      <button
                        type="button"
                        className={`btn ${decision === 'approved' ? 'btn-primary' : 'btn-secondary'}`}
                        style={{ minHeight: '44px', padding: '0 12px' }}
                        onClick={() =>
                          setDecision(clip.audioId, decision === 'approved' ? null : 'approved')
                        }
                      >
                        <CheckCircle2 size={15} aria-hidden="true" />
                        <span>{decision === 'approved' ? 'Approved' : 'Approve'}</span>
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{
                          minHeight: '44px',
                          padding: '0 12px',
                          borderColor: decision === 'flagged' ? 'var(--status-error-ink)' : undefined,
                          color: decision === 'flagged' ? 'var(--status-error-ink)' : undefined,
                        }}
                        onClick={() =>
                          setDecision(clip.audioId, decision === 'flagged' ? null : 'flagged')
                        }
                      >
                        <Flag size={15} aria-hidden="true" />
                        <span>{decision === 'flagged' ? 'Flagged' : 'Flag'}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </section>
      </main>
    </div>
  );
}
