import { Wrench, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { applyPublishedCurriculumOverlay } from '../curriculum';
import type { ImportedLessonRow } from '../engine/curriculumImport';
import {
  fetchAudioOverridesMap,
  fetchPublishedCurriculumRelease,
  fetchPublicRuntimeConfig,
  type RuntimeConfig,
} from '../engine/platformApi';
import { setRuntimeAudioOverrides } from '../engine/speech';
import { RimauMascot } from './RimauMascot';

const MAINTENANCE_EXEMPT_PATHS = new Set(['/admin', '/auth', '/privacy', '/terms']);

/**
 * One-shot boot hydrator for owner-published runtime config, custom curriculum releases,
 * and replacement audio overrides. Zero background polling to preserve Cloudflare D1 free tier.
 */
export function PlatformRuntimeHydrator() {
  const location = useLocation();
  const [config, setConfig] = useState<RuntimeConfig | null>(null);
  const [dismissedAnnouncement, setDismissedAnnouncement] = useState(false);

  useEffect(() => {
    if (import.meta.env.MODE === 'test') return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;

    let active = true;
    void Promise.all([
      fetchPublicRuntimeConfig().catch(() => null),
      fetchPublishedCurriculumRelease().catch(() => null),
      fetchAudioOverridesMap().catch(() => ({})),
    ]).then(([cfg, release, overrides]) => {
      if (!active) return;
      if (cfg) setConfig(cfg);
      if (release?.payload && Array.isArray(release.payload.rows)) {
        applyPublishedCurriculumOverlay(
          release.payload.rows as ImportedLessonRow[],
          release.version,
        );
      }
      if (overrides && Object.keys(overrides).length > 0) {
        setRuntimeAudioOverrides(overrides);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  if (!config) return null;

  const isExempt = MAINTENANCE_EXEMPT_PATHS.has(location.pathname);

  if (config.appSettings.maintenanceMode && !isExempt) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Scheduled maintenance"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 120,
          background: 'var(--bg-canvas)',
          display: 'grid',
          placeItems: 'center',
          padding: '24px',
        }}
      >
        <div
          className="card-elevated card-padded"
          style={{ maxWidth: '420px', width: '100%', textAlign: 'center', display: 'grid', gap: '14px', justifyItems: 'center' }}
        >
          <RimauMascot size="md" mood="idle" />
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--brand-primary-ink)', fontWeight: 800 }}>
            <Wrench size={18} aria-hidden="true" />
            <span>LearnMalayLah Maintenance</span>
          </div>
          <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            {config.appSettings.announcement ||
              'Rimau is tidying up lessons right now. Your saved progress is safe — please check back in a few minutes.'}
          </p>
          <Link to="/admin" className="btn btn-ghost btn-sm" style={{ minHeight: '40px' }}>
            Owner Admin Access
          </Link>
        </div>
      </div>
    );
  }

  if (config.appSettings.announcement && !dismissedAnnouncement && !isExempt) {
    return (
      <div
        role="status"
        style={{
          position: 'fixed',
          top: '8px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 70,
          width: 'min(92vw, 520px)',
          padding: '8px 12px',
          borderRadius: 'var(--radius-md)',
          background: 'var(--status-info-bg)',
          color: 'var(--status-info-ink)',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-md)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          fontSize: '0.82rem',
          fontWeight: 600,
        }}
      >
        <span>{config.appSettings.announcement}</span>
        <button
          type="button"
          className="icon-btn"
          aria-label="Dismiss announcement"
          onClick={() => setDismissedAnnouncement(true)}
          style={{ minWidth: '32px', minHeight: '32px' }}
        >
          <X size={14} aria-hidden="true" />
        </button>
      </div>
    );
  }

  return null;
}
