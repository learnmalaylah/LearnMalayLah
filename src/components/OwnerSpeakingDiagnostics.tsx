/**
 * Owner-Only Speaking Diagnostic Panel.
 *
 * Strictly gated via server-verified `/api/admin/overview` (returns 403 for all non-owners,
 * so regular learners & guests never see this panel).
 *
 * Privacy & Security:
 *  - NEVER displays raw Firebase ID tokens, credentials, email addresses, UIDs, or PII.
 *  - Shows only active lesson ID, speaking exercise count, build flags, auth eligibility,
 *    runtime configuration, and quota status.
 */

import { Bug, ChevronDown, ChevronUp, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { SpeakingBetaAccess } from '../ai/speech/useSpeakingBetaAccess';
import { APP_VERSION_DISPLAY } from '../config/appMeta';
import { useOptionalAuth } from '../context/AuthContext';
import { apiFetchJson } from '../engine/platformApi';

const ownerCheckCache = new Map<string, boolean>();

interface OwnerSpeakingDiagnosticsProps {
  lessonId: string;
  lessonTitle: string;
  courseId: string;
  speakingExerciseCount: number;
  queuedSpeakingCount: number;
  phase: 'intro' | 'playing' | 'summary';
  speakingAccess: SpeakingBetaAccess;
  /** Optional override for isolated unit tests */
  forceOwnerForTest?: boolean;
}

export function OwnerSpeakingDiagnostics({
  lessonId,
  lessonTitle,
  courseId,
  speakingExerciseCount,
  queuedSpeakingCount,
  phase,
  speakingAccess,
  forceOwnerForTest = false,
}: OwnerSpeakingDiagnosticsProps) {
  const auth = useOptionalAuth();
  const uid = auth?.user?.uid ?? null;
  const [verifiedOwner, setVerifiedOwner] = useState<boolean>(
    forceOwnerForTest || (uid ? ownerCheckCache.get(uid) === true : false),
  );
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (forceOwnerForTest) {
      return;
    }
    if (!uid) {
      return;
    }
    if (ownerCheckCache.has(uid)) {
      return;
    }
    let active = true;
    void apiFetchJson('/api/admin/overview', { requireAuth: true })
      .then((res) => {
        const ok = res.ok;
        ownerCheckCache.set(uid, ok);
        if (active && ok) setVerifiedOwner(true);
      })
      .catch(() => {
        ownerCheckCache.set(uid, false);
      });
    return () => {
      active = false;
    };
  }, [forceOwnerForTest, uid]);

  const isOwner = forceOwnerForTest || (Boolean(uid) && (verifiedOwner || ownerCheckCache.get(uid ?? '') === true));
  if (!isOwner) return null;

  const d = speakingAccess.diagnostics;
  const q = speakingAccess.quota;

  return (
    <aside
      data-testid="owner-speaking-diagnostics"
      style={{
        margin: '10px auto 0',
        maxWidth: '640px',
        width: '100%',
        borderRadius: '12px',
        border: '1px dashed var(--brand-primary)',
        background: 'var(--bg-surface)',
        padding: '8px 12px',
        fontSize: '0.78rem',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: 'none',
            border: 'none',
            padding: 0,
            color: 'var(--brand-primary-ink)',
            fontWeight: 700,
            cursor: 'pointer',
            fontSize: '0.8rem',
          }}
        >
          <Bug size={14} aria-hidden="true" />
          <span>
            Owner Speaking Diagnostics · {lessonId} ({speakingExerciseCount} spk / {queuedSpeakingCount} queued)
          </span>
          {expanded ? <ChevronUp size={14} aria-hidden="true" /> : <ChevronDown size={14} aria-hidden="true" />}
        </button>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => void speakingAccess.refreshQuota()}
          style={{ minHeight: '30px', padding: '2px 8px', fontSize: '0.74rem' }}
        >
          <RefreshCw size={12} aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      {expanded && (
        <dl
          style={{
            display: 'grid',
            gridTemplateColumns: 'auto 1fr',
            gap: '4px 12px',
            margin: '8px 0 0',
            paddingTop: '8px',
            borderTop: '1px solid var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
        >
          <dt style={{ fontWeight: 700 }}>Build</dt>
          <dd style={{ margin: 0 }}>{APP_VERSION_DISPLAY}</dd>

          <dt style={{ fontWeight: 700 }}>Active Lesson</dt>
          <dd style={{ margin: 0 }}>
            <code>{lessonId}</code> ({courseId}, {phase}) — {lessonTitle}
          </dd>

          <dt style={{ fontWeight: 700 }}>Speaking Count</dt>
          <dd style={{ margin: 0 }}>
            {speakingExerciseCount} defined for lesson · {queuedSpeakingCount} in active queue
          </dd>

          <dt style={{ fontWeight: 700 }}>Build Flags</dt>
          <dd style={{ margin: 0 }}>
            enabled={String(d.buildSpeakingEnabled)} · apiUrl={d.apiUrl}
          </dd>

          <dt style={{ fontWeight: 700 }}>Auth Eligibility</dt>
          <dd style={{ margin: 0 }}>
            signedIn={String(d.isAuthenticated)} · providerMode={d.authMode} · googleEligible={String(d.isGoogleUser)} · authorized={String(speakingAccess.authorized)}
          </dd>

          <dt style={{ fontWeight: 700 }}>Runtime Config</dt>
          <dd style={{ margin: 0 }}>
            enabled={String(d.runtimeEnabled)} · emergencyDisable={String(d.runtimeEmergencyDisabled)} · maxPerDay={String(d.runtimeMaxUserAttemptsPerDay)} · neuronCap={String(d.runtimeGlobalNeuronBudget)}
          </dd>

          <dt style={{ fontWeight: 700 }}>Quota Status</dt>
          <dd style={{ margin: 0 }}>
            status={d.quotaStatus}
            {q
              ? ` · remaining=${q.userAttemptsRemaining}/${q.userAttemptsLimit} · globalCutoff=${String(q.globalCutoffActive)}`
              : ''}
            {d.lastErrorCode ? ` · lastError=${d.lastErrorCode}` : ''}
          </dd>
        </dl>
      )}
    </aside>
  );
}
