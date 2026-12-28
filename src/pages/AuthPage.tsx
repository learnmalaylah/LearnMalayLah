import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  LogOut,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo';
import { RimauMascot } from '../components/RimauMascot';
import { ThemeToggleButton } from '../components/ThemeToggleButton';
import { useAppState } from '../context/AppStateContext';
import { useAuth } from '../context/AuthContext';
import './AuthPage.css';

type AuthMode = 'signin' | 'register';

function GoogleLogo() {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

function getSafeReturnPath(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return '/learn';
  return raw;
}

export function AuthPage() {
  const { state, updateProfile } = useAppState();
  const {
    user,
    isFirebaseConfigured,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    resetPassword,
    signOut,
  } = useAuth();

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialMode: AuthMode = searchParams.get('mode') === 'register' ? 'register' : 'signin';
  const returnTo = useMemo(() => getSafeReturnPath(searchParams.get('returnTo')), [searchParams]);
  const fromOnboarding = searchParams.get('from') === 'onboarding';

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [showForgotInline, setShowForgotInline] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [resetEmail, setResetEmail] = useState('');
  const [busyAction, setBusyAction] = useState<'google' | 'submit' | 'reset' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // If user returns from a Google redirect sign-in during onboarding or with returnTo, route directly in
  useEffect(() => {
    if (!user) return;
    if (!state.profile.onboardingCompleted) {
      updateProfile({ onboardingCompleted: true });
    }
    if (fromOnboarding || searchParams.get('returnTo')) {
      navigate(returnTo, { replace: true });
    }
  }, [fromOnboarding, navigate, returnTo, searchParams, state.profile.onboardingCompleted, updateProfile, user]);

  const clearMessages = () => {
    setError(null);
    setNotice(null);
  };

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setShowForgotInline(false);
    clearMessages();
  };

  const handleGoogleSignIn = async () => {
    clearMessages();
    setBusyAction('google');
    const result = await signInWithGoogle();
    setBusyAction(null);
    if (result.ok) {
      if (result.user) {
        updateProfile({ onboardingCompleted: true });
        navigate(returnTo, { replace: true });
      }
      return;
    }
    setError(result.error ?? 'Could not sign in with Google. Please try again.');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    clearMessages();

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (mode === 'register' && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setBusyAction('submit');
    const result =
      mode === 'signin'
        ? await signInWithEmail(trimmedEmail, password)
        : await registerWithEmail(trimmedEmail, password);
    setBusyAction(null);

    if (result.ok) {
      updateProfile({ onboardingCompleted: true });
      navigate(returnTo, { replace: true });
      return;
    }
    setError(result.error ?? 'Authentication failed. Please check your details and try again.');
  };

  const handleInlineReset = async (e: FormEvent) => {
    e.preventDefault();
    clearMessages();
    const target = (resetEmail || email).trim();
    if (!target || !target.includes('@')) {
      setError('Enter the email address for your account first.');
      return;
    }
    setBusyAction('reset');
    const result = await resetPassword(target);
    setBusyAction(null);
    if (result.ok) {
      setNotice(`Password reset link sent to ${target}. Check your inbox or spam folder.`);
      setShowForgotInline(false);
      return;
    }
    setError(result.error ?? 'Could not send reset email right now.');
  };

  const isBusy = busyAction !== null;

  return (
    <div className="auth-shell">
      <header className="auth-topbar">
        <div className="auth-topbar-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Link
              to={fromOnboarding ? '/onboarding' : '/learn'}
              className="btn btn-ghost btn-sm"
              style={{ minHeight: '44px', padding: '0 10px' }}
              aria-label="Go back"
            >
              <ArrowLeft size={18} aria-hidden="true" />
              <span>Back</span>
            </Link>
            <Link to="/" className="brand-lockup">
              <BrandLogo size={30} />
              <span>LearnMalayLah</span>
            </Link>
          </div>

          <ThemeToggleButton id="auth-theme-toggle" />
        </div>
      </header>

      <main className="auth-main">
        <div className="auth-layout">
          {/* Desktop Brand Panel */}
          <aside className="auth-brand-panel" aria-label="LearnMalayLah overview">
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <RimauMascot size="md" mood="waving" priority />
              <div>
                <h2 style={{ fontSize: '1.45rem', marginBottom: '4px' }}>
                  Learn Malay with Rimau
                </h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem', margin: 0 }}>
                  Free account. Keep every XP, streak, and vocabulary word safe across devices.
                </p>
              </div>
            </div>

            <ul className="auth-brand-highlights">
              <li>
                <CheckCircle2 size={18} style={{ color: 'var(--brand-primary)', flexShrink: 0 }} aria-hidden="true" />
                <span>Unlock Unit 2 and every upcoming Malay &amp; English unit free</span>
              </li>
              <li>
                <Sparkles size={18} style={{ color: 'var(--brand-primary)', flexShrink: 0 }} aria-hidden="true" />
                <span>All guest progress from Unit 1 transfers automatically</span>
              </li>
              <li>
                <ShieldCheck size={18} style={{ color: 'var(--brand-primary)', flexShrink: 0 }} aria-hidden="true" />
                <span>Private by design — no ads, no spam, works offline</span>
              </li>
            </ul>
          </aside>

          {/* Main Auth Card */}
          <section className="auth-card animate-rise" aria-label="Account authentication">
            {user ? (
              <div style={{ display: 'grid', gap: '16px', textAlign: 'center' }}>
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  <RimauMascot size="md" mood="cheering" />
                </div>
                <div>
                  <h1 style={{ fontSize: '1.35rem', marginBottom: '4px' }}>You are signed in</h1>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', margin: 0 }}>
                    {user.email ?? user.displayName ?? 'LearnMalayLah account'}
                  </p>
                </div>

                <div style={{ display: 'grid', gap: '10px' }}>
                  <Link to="/learn" className="btn btn-primary btn-lg btn-block">
                    <span>Continue Learning</span>
                    <ArrowRight size={18} aria-hidden="true" />
                  </Link>
                  <button
                    type="button"
                    className="btn btn-secondary btn-block"
                    onClick={() => void signOut()}
                  >
                    <LogOut size={16} aria-hidden="true" />
                    <span>Sign out</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="auth-card-header">
                  <div className="auth-card-mascot-mobile">
                    <RimauMascot size="sm" mood={mode === 'register' ? 'thumbs-up' : 'waving'} />
                  </div>
                  <div>
                    <h1 style={{ fontSize: 'clamp(1.32rem, 4.5vw, 1.55rem)', marginBottom: '2px' }}>
                      {mode === 'signin' ? 'Welcome back' : 'Create your free account'}
                    </h1>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: 0 }}>
                      {mode === 'signin'
                        ? 'Sign in to continue your Malay journey.'
                        : 'Save your progress and unlock all units — free forever.'}
                    </p>
                  </div>
                </div>

                <div className="auth-mode-switch" role="tablist" aria-label="Sign in or create account">
                  <button
                    type="button"
                    id="auth-tab-signin"
                    role="tab"
                    aria-selected={mode === 'signin'}
                    className={`auth-mode-btn ${mode === 'signin' ? 'is-active' : ''}`}
                    onClick={() => switchMode('signin')}
                  >
                    Sign in
                  </button>
                  <button
                    type="button"
                    id="auth-tab-register"
                    role="tab"
                    aria-selected={mode === 'register'}
                    className={`auth-mode-btn ${mode === 'register' ? 'is-active' : ''}`}
                    onClick={() => switchMode('register')}
                  >
                    Create account
                  </button>
                </div>

                {error && (
                  <div className="auth-alert is-error" role="alert">
                    <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '1px' }} aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                )}

                {notice && (
                  <div className="auth-alert is-success" role="status">
                    <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: '1px' }} aria-hidden="true" />
                    <span>{notice}</span>
                  </div>
                )}

                {!isFirebaseConfigured && (
                  <div className="auth-alert is-error" role="status">
                    <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '1px' }} aria-hidden="true" />
                    <span>Sign-in is temporarily unavailable in this preview build.</span>
                  </div>
                )}

                <button
                  type="button"
                  id="auth-google-btn"
                  className="auth-google-btn"
                  onClick={() => void handleGoogleSignIn()}
                  disabled={isBusy || !isFirebaseConfigured}
                >
                  {busyAction === 'google' ? (
                    <Loader2 size={18} className="spin" aria-hidden="true" />
                  ) : (
                    <GoogleLogo />
                  )}
                  <span>
                    {busyAction === 'google' ? 'Connecting to Google…' : 'Continue with Google'}
                  </span>
                </button>

                <div className="auth-divider">or continue with email</div>

                {showForgotInline && mode === 'signin' ? (
                  <form className="auth-inline-reset" onSubmit={(e) => void handleInlineReset(e)}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <strong style={{ fontSize: '0.94rem' }}>Reset your password</strong>
                      <button
                        type="button"
                        className="auth-link-btn"
                        onClick={() => {
                          setShowForgotInline(false);
                          clearMessages();
                        }}
                      >
                        Back to sign in
                      </button>
                    </div>
                    <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      We will email you a link to choose a new password.
                    </p>
                    <div className="auth-field">
                      <label htmlFor="auth-reset-email" className="auth-label">
                        Email
                      </label>
                      <input
                        id="auth-reset-email"
                        type="email"
                        autoComplete="email"
                        inputMode="email"
                        className="auth-input"
                        placeholder="you@example.com"
                        value={resetEmail || email}
                        onChange={(e) => setResetEmail(e.target.value)}
                        required
                      />
                    </div>
                    <button
                      type="submit"
                      id="auth-reset-submit"
                      className="btn btn-primary btn-lg auth-submit-btn"
                      disabled={isBusy || !isFirebaseConfigured}
                    >
                      {busyAction === 'reset' ? 'Sending reset link…' : 'Send reset link'}
                    </button>
                  </form>
                ) : (
                  <form className="auth-form" onSubmit={(e) => void handleSubmit(e)} noValidate>
                    <div className="auth-field">
                      <label htmlFor="auth-email" className="auth-label">
                        Email
                      </label>
                      <input
                        id="auth-email"
                        type="email"
                        autoComplete="email"
                        inputMode="email"
                        className="auth-input"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />
                    </div>

                    <div className="auth-field">
                      <div className="auth-field-header">
                        <label htmlFor="auth-password" className="auth-label">
                          Password
                        </label>
                        {mode === 'signin' && (
                          <button
                            type="button"
                            id="auth-forgot-link"
                            className="auth-link-btn"
                            onClick={() => {
                              setResetEmail(email);
                              setShowForgotInline(true);
                              clearMessages();
                            }}
                          >
                            Forgot password?
                          </button>
                        )}
                      </div>
                      <div className="auth-input-wrap">
                        <input
                          id="auth-password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                          className="auth-input has-trailing"
                          placeholder={mode === 'register' ? 'At least 6 characters' : 'Enter your password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          required
                          minLength={6}
                        />
                        <button
                          type="button"
                          className="auth-pw-toggle"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          aria-pressed={showPassword}
                        >
                          {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                        </button>
                      </div>
                    </div>

                    {mode === 'register' && (
                      <div className="auth-field">
                        <label htmlFor="auth-confirm-password" className="auth-label">
                          Confirm password
                        </label>
                        <div className="auth-input-wrap">
                          <input
                            id="auth-confirm-password"
                            type={showConfirmPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            className="auth-input has-trailing"
                            placeholder="Re-enter your password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            required
                            minLength={6}
                          />
                          <button
                            type="button"
                            className="auth-pw-toggle"
                            onClick={() => setShowConfirmPassword((prev) => !prev)}
                            aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                            aria-pressed={showConfirmPassword}
                          >
                            {showConfirmPassword ? (
                              <EyeOff size={18} aria-hidden="true" />
                            ) : (
                              <Eye size={18} aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </div>
                    )}

                    <button
                      type="submit"
                      id="auth-submit-btn"
                      className="btn btn-primary btn-lg auth-submit-btn"
                      disabled={isBusy || !isFirebaseConfigured}
                    >
                      {busyAction === 'submit'
                        ? mode === 'signin'
                          ? 'Signing in…'
                          : 'Creating account…'
                        : mode === 'signin'
                          ? 'Sign in'
                          : 'Create free account'}
                    </button>
                  </form>
                )}

                <p className="auth-footer-note">
                  {mode === 'signin' ? (
                    <>
                      New to LearnMalayLah?{' '}
                      <button
                        type="button"
                        className="auth-link-btn"
                        onClick={() => switchMode('register')}
                      >
                        Create a free account
                      </button>
                    </>
                  ) : (
                    <>
                      Already have an account?{' '}
                      <button
                        type="button"
                        className="auth-link-btn"
                        onClick={() => switchMode('signin')}
                      >
                        Sign in
                      </button>
                    </>
                  )}
                </p>
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
