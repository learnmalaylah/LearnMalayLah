import { ArrowLeft, Shield } from 'lucide-react';
import { Link } from 'react-router-dom';
import { APP_VERSION_DISPLAY } from '../config/appMeta';

export function PrivacyPage() {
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
          className="container-narrow"
          style={{
            minHeight: '56px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
          }}
        >
          <Link to="/settings" className="btn btn-secondary" style={{ minHeight: '44px', padding: '0 14px' }}>
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Back</span>
          </Link>
          <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)' }}>
            {APP_VERSION_DISPLAY}
          </span>
        </div>
      </header>

      <main className="container-narrow" style={{ paddingTop: '20px', display: 'grid', gap: '16px' }}>
        <div className="card-elevated card-padded" style={{ display: 'grid', gap: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Shield size={20} aria-hidden="true" style={{ color: 'var(--brand-primary-ink)' }} />
            <h1 style={{ fontSize: '1.35rem' }}>Privacy Policy (Draft)</h1>
          </div>

          <div
            role="note"
            style={{
              padding: '10px 12px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--status-info-bg)',
              color: 'var(--status-info-ink)',
              fontSize: '0.84rem',
              lineHeight: 1.45,
            }}
          >
            <strong>Draft — Pending Owner Review:</strong> This privacy notice describes
            LearnMalayLah’s current Private Beta technical behavior in plain language. It has not
            yet been reviewed by legal counsel and will be finalized by the project owner prior to
            public launch.
          </div>

          <section style={{ display: 'grid', gap: '6px' }}>
            <h2 style={{ fontSize: '1.02rem' }}>1. Local-First Learning Progress</h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              LearnMalayLah runs in local-first guest mode. Your learning progress — including
              selected course, daily goal, XP, streaks, completed lessons, unlocked vocabulary,
              spaced-repetition review schedule, Travel Passport stamps, and audio/appearance
              preferences — is stored locally on your own device using browser IndexedDB (with a
              localStorage backup). This data is not uploaded to a LearnMalayLah server.
            </p>
          </section>

          <section style={{ display: 'grid', gap: '6px' }}>
            <h2 style={{ fontSize: '1.02rem' }}>2. Optional Accounts, Cloud Sync &amp; Leaderboards</h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              Guest mode requires no registration and stores all data locally. If you optionally
              create an account (via Firebase Authentication with Google or email/password), your
              learning progress and heart balance may sync to LearnMalayLah’s Cloudflare D1 database
              so you can resume across devices. Private email addresses are never displayed on
              public profiles or leaderboards. Public weekly leaderboard participation is strictly
              opt-in, requires a chosen display username and 13+ confirmation, and can be disabled
              at any time from Profile. Live third-party advertising networks remain disabled during
              Private Beta, and LearnMalayLah never displays personalized ads to minors.
            </p>
          </section>

          <section style={{ display: 'grid', gap: '6px' }}>
            <h2 style={{ fontSize: '1.02rem' }}>3. Offline Downloads &amp; Browser Cache</h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              If you choose to tap <strong>Download for Offline Learning</strong> in Settings, your
              browser downloads the app shell and pre-generated MP3 pronunciation recordings into
              local browser Cache Storage so lessons can work without internet access. Mobile
              browsers may occasionally evict cached files if device storage runs low.
            </p>
          </section>

          <section style={{ display: 'grid', gap: '6px' }}>
            <h2 style={{ fontSize: '1.02rem' }}>4. Hosting &amp; External Services</h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              The static web application and audio files are delivered via Cloudflare’s hosting
              infrastructure, which processes standard technical connection metadata (such as IP
              address and requested asset paths) necessary to serve the website securely. No live AI
              APIs are called while you take lessons. If you voluntarily open an optional external
              feedback link (such as GitHub Issues), that external service’s own privacy policy
              applies.
            </p>
          </section>

          <section style={{ display: 'grid', gap: '6px' }}>
            <h2 style={{ fontSize: '1.02rem' }}>5. How to Export or Clear Your Data</h2>
            <ul
              style={{
                margin: 0,
                paddingLeft: '20px',
                display: 'grid',
                gap: '6px',
                fontSize: '0.9rem',
                color: 'var(--text-secondary)',
                lineHeight: 1.5,
              }}
            >
              <li>
                <strong>Export a copy:</strong> Open <strong>Settings → Progress &amp; Data → Export Progress</strong> to save a local JSON backup file.
              </li>
              <li>
                <strong>Remove offline downloads:</strong> Open <strong>Settings → Offline Learning → Remove Downloaded Assets</strong> (this preserves your learning progress).
              </li>
              <li>
                <strong>Erase learning progress:</strong> Open <strong>Settings → Progress &amp; Data → Reset Local Progress</strong>, or clear site data for LearnMalayLah in your browser settings.
              </li>
            </ul>
          </section>

          <div style={{ paddingTop: '8px', borderTop: '1px solid var(--border-subtle)', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <Link to="/terms" className="btn btn-secondary btn-sm">
              Read Draft Terms of Use
            </Link>
            <Link to="/settings" className="btn btn-primary btn-sm">
              Go to Settings
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
