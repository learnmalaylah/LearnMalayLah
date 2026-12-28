import { ArrowLeft, CheckCircle2, KeyRound, Mail, ShieldCheck, UserCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { RimauMascot } from '../components/RimauMascot';
import { useAppState } from '../context/AppStateContext';
import { useAuth } from '../context/AuthContext';

export function AuthPage() {
  const navigate = useNavigate();
  const { state, featureFlags } = useAppState();
  const {
    user,
    isFirebaseConfigured,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    resetPassword,
  } = useAuth();

  const isMsUi = state.profile.activeCourse === 'ms-to-en';
  const [tab, setTab] = useState<'signin' | 'register' | 'reset'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (user) {
    return (
      <div className="container-narrow" style={{ paddingTop: '24px', paddingBottom: '48px' }}>
        <div className="card-elevated card-padded" style={{ display: 'grid', gap: '14px', textAlign: 'center', justifyItems: 'center' }}>
          <RimauMascot size="sm" mood="cheering" />
          <h1 style={{ fontSize: '1.3rem', margin: 0 }}>
            {isMsUi ? 'Anda sudah log masuk!' : 'You are signed in!'}
          </h1>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            {isMsUi
              ? 'Kemajuan pembelajaran anda disimpan dengan selamat.'
              : 'Your learning progress is safely linked to your account.'}
          </p>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' }}>
            <Link to="/profile" className="btn btn-primary" style={{ minHeight: '44px' }}>
              {isMsUi ? 'Lihat Profil' : 'Go to Profile'}
            </Link>
            <Link to="/learn" className="btn btn-secondary" style={{ minHeight: '44px' }}>
              {isMsUi ? 'Teruskan Belajar' : 'Continue Learning'}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleGoogle = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    const res = await signInWithGoogle();
    setBusy(false);
    if (res.ok) {
      if (res.user) {
        navigate('/profile');
      } else if (res.message) {
        setNotice(res.message);
      }
    } else if (res.error) {
      setError(res.error);
    }
  };

  const handleEmailSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);

    const res =
      tab === 'register'
        ? await registerWithEmail(email, password)
        : tab === 'reset'
          ? await resetPassword(email)
          : await signInWithEmail(email, password);

    setBusy(false);
    if (!res.ok) {
      setError(res.error ?? 'Authentication failed.');
      return;
    }

    if (tab === 'reset') {
      setNotice(res.message ?? 'Password reset instructions sent.');
      return;
    }

    if (res.user) {
      navigate('/profile');
    } else if (res.message) {
      setNotice(res.message);
    }
  };

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg-canvas)', paddingBottom: '48px' }}>
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 20,
          background: 'color-mix(in srgb, var(--bg-surface) 94%, transparent)',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <div
          className="container-narrow"
          style={{ minHeight: '56px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
        >
          <Link to="/profile" className="btn btn-secondary" style={{ minHeight: '44px', padding: '0 14px' }}>
            <ArrowLeft size={16} aria-hidden="true" />
            <span>{isMsUi ? 'Kembali' : 'Back'}</span>
          </Link>
          <span style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            LearnMalayLah
          </span>
        </div>
      </header>

      <main className="container-narrow" style={{ paddingTop: '20px', display: 'grid', gap: '16px' }}>
        <div className="card-elevated card-padded" style={{ display: 'grid', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <RimauMascot size="sm" mood="waving" />
            <div style={{ display: 'grid', gap: '4px' }}>
              <h1 style={{ fontSize: '1.3rem', margin: 0 }}>
                {isMsUi ? 'Simpan Kemajuan Anda' : 'Save & Sync Your Progress'}
              </h1>
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                {isMsUi
                  ? 'Log masuk untuk sandaran awan, papan pendahulu mingguan, dan akses pelbagai peranti.'
                  : 'Sign in for cloud backup, cross-device sync, and optional weekly leaderboards.'}
              </p>
            </div>
          </div>

          {!isFirebaseConfigured && (
            <div
              role="note"
              style={{
                padding: '10px 12px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--status-info-bg)',
                color: 'var(--status-info-ink)',
                fontSize: '0.82rem',
                lineHeight: 1.45,
              }}
            >
              <strong>Local Beta Preview Mode:</strong> Firebase Auth credentials are not configured
              in this environment yet. Signing in below uses a local preview account to test guest
              migration and profile features without connecting to live Firebase servers.
            </div>
          )}

          {error && (
            <div
              role="alert"
              style={{
                padding: '10px 12px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--status-warning-bg)',
                color: 'var(--status-warning-ink)',
                fontSize: '0.86rem',
                fontWeight: 600,
              }}
            >
              {error}
            </div>
          )}

          {notice && (
            <div
              role="status"
              style={{
                padding: '10px 12px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--status-success-bg)',
                color: 'var(--status-success-ink)',
                fontSize: '0.86rem',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <CheckCircle2 size={16} aria-hidden="true" />
              <span>{notice}</span>
            </div>
          )}

          {featureFlags.googleAuthEnabled && (
            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={() => void handleGoogle()}
              disabled={busy}
              id="auth-google-btn"
              style={{ width: '100%' }}
            >
              <UserCheck size={18} aria-hidden="true" />
              <span>{isMsUi ? 'Teruskan dengan Google' : 'Continue with Google'}</span>
            </button>
          )}

          {featureFlags.emailAuthEnabled && (
            <>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: '6px',
                  padding: '4px',
                  background: 'var(--bg-muted)',
                  borderRadius: 'var(--radius-md)',
                }}
                role="tablist"
                aria-label="Email authentication mode"
              >
                {(['signin', 'register', 'reset'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    role="tab"
                    aria-selected={tab === mode}
                    onClick={() => {
                      setTab(mode);
                      setError(null);
                      setNotice(null);
                    }}
                    className={tab === mode ? 'btn btn-secondary btn-sm' : 'btn btn-ghost btn-sm'}
                    style={{
                      minHeight: '40px',
                      background: tab === mode ? 'var(--bg-surface)' : 'transparent',
                      fontSize: '0.82rem',
                    }}
                  >
                    {mode === 'signin'
                      ? isMsUi
                        ? 'Log Masuk'
                        : 'Sign In'
                      : mode === 'register'
                        ? isMsUi
                          ? 'Daftar'
                          : 'Register'
                        : isMsUi
                          ? 'Set Semula'
                          : 'Reset'}
                  </button>
                ))}
              </div>

              <form onSubmit={(e) => void handleEmailSubmit(e)} style={{ display: 'grid', gap: '12px' }}>
                <label style={{ display: 'grid', gap: '6px', fontSize: '0.88rem', fontWeight: 700 }}>
                  <span>
                    <Mail size={14} aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: '6px' }} />
                    {isMsUi ? 'Alamat E-mel' : 'Email Address'}
                  </span>
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="text-input"
                    style={{ minHeight: '46px' }}
                    id="auth-email-input"
                  />
                </label>

                {tab !== 'reset' && (
                  <label style={{ display: 'grid', gap: '6px', fontSize: '0.88rem', fontWeight: 700 }}>
                    <span>
                      <KeyRound size={14} aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: '6px' }} />
                      {isMsUi ? 'Kata Laluan' : 'Password'}
                    </span>
                    <input
                      type="password"
                      required
                      minLength={8}
                      autoComplete={tab === 'register' ? 'new-password' : 'current-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={tab === 'register' ? 'Minimum 8 characters' : 'Your password'}
                      className="text-input"
                      style={{ minHeight: '46px' }}
                      id="auth-password-input"
                    />
                  </label>
                )}

                <button
                  type="submit"
                  className="btn btn-secondary btn-lg"
                  disabled={busy}
                  id="auth-email-submit-btn"
                  style={{ width: '100%' }}
                >
                  {tab === 'register'
                    ? isMsUi
                      ? 'Cipta Akaun E-mel'
                      : 'Create Email Account'
                    : tab === 'reset'
                      ? isMsUi
                        ? 'Hantar Pautan Set Semula'
                        : 'Send Password Reset Link'
                      : isMsUi
                        ? 'Log Masuk dengan E-mel'
                        : 'Sign In with Email'}
                </button>
              </form>
            </>
          )}

          <div
            style={{
              borderTop: '1px solid var(--border-subtle)',
              paddingTop: '12px',
              display: 'grid',
              gap: '8px',
            }}
          >
            <Link
              to="/learn"
              className="btn btn-ghost"
              style={{ width: '100%', minHeight: '44px' }}
              id="auth-continue-guest-btn"
            >
              {isMsUi ? 'Teruskan sebagai Tetamu (Tiada akaun diperlukan)' : 'Continue as Guest (No account required)'}
            </Link>
            <p
              style={{
                margin: 0,
                fontSize: '0.78rem',
                color: 'var(--text-muted)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
              }}
            >
              <ShieldCheck size={14} aria-hidden="true" />
              <span>
                Your existing guest progress is backed up locally before merging. Private emails are
                never shown publicly.
              </span>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
