import { CheckCircle2, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { RimauMascot } from '../components/RimauMascot';

/**
 * Stage 8 — Future Premium Subscription Readiness Preview.
 * Strictly informational placeholder — NEVER charges money or activates live billing.
 */
export default function PremiumPreviewPage() {
  return (
    <main className="container-narrow animate-rise" style={{ padding: '24px 16px 48px', display: 'grid', gap: '18px' }}>
      <div className="card-elevated card-padded" style={{ textAlign: 'center', display: 'grid', gap: '12px' }}>
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <RimauMascot size="md" mood="waving" />
        </div>
        <span className="badge badge-formal" style={{ margin: '0 auto' }}>
          <Sparkles size={13} aria-hidden="true" /> Free During Private Beta
        </span>
        <h1 style={{ fontSize: '1.55rem', margin: 0 }}>LearnMalayLah Plans (Preview)</h1>
        <p style={{ color: 'var(--text-secondary)', maxWidth: '46ch', margin: '0 auto' }}>
          LearnMalayLah is 100% free during Private Beta. No payments, subscriptions, or credit
          cards are accepted at this stage.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '14px' }}>
        <section className="card card-padded" style={{ display: 'grid', gap: '10px' }}>
          <h2 style={{ fontSize: '1.15rem', margin: 0 }}>Free Tier (Active Now)</h2>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '8px', fontSize: '0.9rem' }}>
            {[
              'All published Malay & English units',
              '5 hearts with 60-min auto-refill & free practice',
              'Spaced repetition review & offline downloads',
              'Malaysian Travel Passport & weekly leaderboard',
            ].map((item) => (
              <li key={item} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <CheckCircle2 size={16} style={{ color: 'var(--brand-primary)', flexShrink: 0 }} />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="card card-padded" style={{ display: 'grid', gap: '10px', opacity: 0.9 }}>
          <h2 style={{ fontSize: '1.15rem', margin: 0 }}>Future Premium (Not Yet Available)</h2>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '8px', fontSize: '0.9rem' }}>
            {[
              'Ad-free experience once rewarded ads launch',
              'Potential unlimited hearts',
              'Extended learning statistics & review insights',
              'Placeholder only — pricing and launch TBD',
            ].map((item) => (
              <li key={item} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <Sparkles size={16} style={{ color: 'var(--brand-gold-ink)', flexShrink: 0 }} />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div style={{ textAlign: 'center' }}>
        <Link to="/learn" className="btn btn-primary">Back to Learning Dashboard</Link>
      </div>
    </main>
  );
}
