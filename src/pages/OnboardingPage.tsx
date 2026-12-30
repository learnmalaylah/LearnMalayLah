import { ArrowLeft, ArrowRight, CheckCircle2, Globe2, LogIn, Mail, User, UserPlus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo';
import { RimauMascot } from '../components/RimauMascot';
import { ThemeToggleButton } from '../components/ThemeToggleButton';
import { useAppState } from '../context/AppStateContext';
import { useOptionalAuth } from '../context/AuthContext';
import type { CourseDirection } from '../curriculum/types';

import './OnboardingPage.css';

type OnboardingStep = 1 | 2 | 3;

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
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

/**
 * First-time mobile-friendly 3-step onboarding:
 *  1. Welcome to LearnMalayLah
 *  2. Choose which language to learn (Malay or English)
 *  3. Choose how to continue:
 *     - Continue with Google
 *     - Create an account with email
 *     - Sign in to an existing account
 *     - Continue as guest (Unit 1 free)
 *
 * Returning authenticated users or learners with completed onboarding go straight to /learn.
 */
export function OnboardingPage() {
  const { state, isHydrated, updateProfile } = useAppState();
  const auth = useOptionalAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState<OnboardingStep>(1);
  const [course, setCourse] = useState<CourseDirection>(state.profile.activeCourse);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const isReturningLearner =
    Boolean(auth?.user) ||
    state.profile.onboardingCompleted ||
    Object.keys(state.progress.lessons).length > 0;

  useEffect(() => {
    if (!isHydrated) return;
    if (auth?.user) {
      if (!state.profile.onboardingCompleted) {
        updateProfile({ onboardingCompleted: true });
      }
      navigate('/learn', { replace: true });
      return;
    }
    if (isReturningLearner) {
      navigate('/learn', { replace: true });
    }
  }, [auth?.user, isHydrated, isReturningLearner, navigate, state.profile.onboardingCompleted, updateProfile]);

  const isMsSelected = course === 'ms-to-en';

  const handleGoogleContinue = async () => {
    setAuthError(null);
    updateProfile({ activeCourse: course });
    if (!auth) {
      setAuthError('Sign-in service is still loading. Please try again in a moment.');
      return;
    }
    setGoogleBusy(true);
    const result = await auth.signInWithGoogle();
    setGoogleBusy(false);
    if (result.ok) {
      if (result.user) {
        updateProfile({ activeCourse: course, onboardingCompleted: true });
        navigate('/learn', { replace: true });
      }
      // If mobile redirect was initiated, Firebase redirects and returns signed-in.
      return;
    }
    setAuthError(result.error ?? 'Google sign-in could not be completed. Please try again or use email.');
  };

  const handleEmailAuth = (mode: 'register' | 'signin') => {
    updateProfile({ activeCourse: course });
    navigate(`/auth?mode=${mode}&from=onboarding&returnTo=%2Flearn`);
  };

  const handleContinueAsGuest = () => {
    updateProfile({
      activeCourse: course,
      onboardingCompleted: true,
    });
    navigate('/learn', { replace: true });
  };

  useEffect(() => {
    document.querySelector<HTMLElement>('.onboarding-step h1')?.focus();
  }, [step]);

  return (
    <div className="onboarding-shell">
      <header
        style={{
          paddingBlock: '12px',
          borderBottom: '1px solid var(--border-subtle)',
          background: 'var(--bg-surface)',
        }}
      >
        <div
          className="container-narrow"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}
        >
          <div className="brand-lockup">
            <BrandLogo size={32} />
            <span>LearnMalayLah</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ThemeToggleButton id="onboarding-theme-toggle" />
            <span
              className="badge badge-neutral"
              aria-label={`Step ${step} of 3`}
              style={{ fontWeight: 700, fontSize: '0.78rem', whiteSpace: 'nowrap' }}
            >
              {step} / 3
            </span>
          </div>
        </div>
      </header>

      <main className="container-narrow onboarding-main">
        <div
          className="progress-track"
          style={{ marginBottom: '18px' }}
          role="progressbar"
          aria-valuenow={step}
          aria-valuemin={1}
          aria-valuemax={3}
          aria-label="Onboarding progress"
        >
          <div className="progress-fill" style={{ width: `${(step / 3) * 100}%` }} />
        </div>

        {/* STEP 1: Welcome */}
        {step === 1 && (
          <section className="onboarding-step animate-rise">
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <RimauMascot size="lg" mood="waving" priority />
            </div>

            <div style={{ display: 'grid', gap: '8px' }}>
              <h1 tabIndex={-1} style={{ fontSize: 'clamp(1.5rem, 5vw, 2rem)' }}>
                Welcome to LearnMalayLah!
              </h1>
              <p style={{ color: 'var(--text-secondary)', maxWidth: '42ch', margin: '0 auto' }}>
                Meet <strong>Rimau</strong>, your friendly guide to real everyday Malay — short
                lessons, clear pronunciation, and progress you can take offline.
              </p>
            </div>

            <button
              type="button"
              id="onboarding-step1-next"
              className="btn btn-primary btn-lg btn-block"
              onClick={() => setStep(2)}
            >
              <span>Continue</span>
              <ArrowRight size={19} aria-hidden="true" />
            </button>
          </section>
        )}

        {/* STEP 2: Language Choice */}
        {step === 2 && (
          <section className="onboarding-step animate-rise">
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <RimauMascot size="sm" mood="thinking" />
              <div>
                <h1 tabIndex={-1} style={{ fontSize: 'clamp(1.3rem, 4.5vw, 1.65rem)' }}>
                  Which language do you want to learn?
                </h1>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                  You can switch anytime in Settings.
                </p>
              </div>
            </div>

            <div style={{ display: 'grid', gap: '12px' }} role="radiogroup"
              onKeyDown={(event) => {
                if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return;
                event.preventDefault();
                const next = course === 'en-to-ms' ? 'ms-to-en' : 'en-to-ms';
                setCourse(next);
                const radios = event.currentTarget.querySelectorAll('button');
                radios[next === 'en-to-ms' ? 0 : 1]?.focus();
              }} aria-label="Choose course">
              <button
                type="button"
                id="onboarding-course-en-ms"
                role="radio"
                aria-checked={course === 'en-to-ms'}
                tabIndex={course === 'en-to-ms' ? 0 : -1}
                className={`option-tile ${course === 'en-to-ms' ? 'is-selected' : ''}`}
                onClick={() => setCourse('en-to-ms')}
                style={{ padding: '16px' }}
              >
                <span className="option-tile-key" aria-hidden="true">
                  <Globe2 size={16} />
                </span>
                <span style={{ flex: 1, textAlign: 'left' }}>
                  <strong style={{ display: 'block', fontSize: '1.05rem', color: 'var(--text-primary)' }}>
                    Malay
                  </strong>
                  <span style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                    English → Malay (Standard &amp; everyday)
                  </span>
                </span>
                {course === 'en-to-ms' && (
                  <CheckCircle2 size={20} style={{ color: 'var(--brand-primary)' }} aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                id="onboarding-course-ms-en"
                role="radio"
                aria-checked={course === 'ms-to-en'}
                tabIndex={course === 'ms-to-en' ? 0 : -1}
                className={`option-tile ${course === 'ms-to-en' ? 'is-selected' : ''}`}
                onClick={() => setCourse('ms-to-en')}
                style={{ padding: '16px' }}
              >
                <span className="option-tile-key" aria-hidden="true">
                  <Globe2 size={16} />
                </span>
                <span style={{ flex: 1, textAlign: 'left' }}>
                  <strong style={{ display: 'block', fontSize: '1.05rem', color: 'var(--text-primary)' }}>
                    English (untuk penutur BM)
                  </strong>
                  <span style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                    Bahasa Melayu → Bahasa Inggeris harian
                  </span>
                </span>
                {course === 'ms-to-en' && (
                  <CheckCircle2 size={20} style={{ color: 'var(--brand-primary)' }} aria-hidden="true" />
                )}
              </button>
            </div>

            <div style={{ textAlign: 'center' }}>
              <button
                type="button"
                id="onboarding-placement-btn"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  updateProfile({ activeCourse: course });
                  navigate(`/placement?course=${course}&from=onboarding`);
                }}
                style={{ minHeight: '44px', fontSize: '0.86rem' }}
              >
                {course === 'ms-to-en'
                  ? 'Sudah tahu sedikit? Cuba semakan penempatan pilihan (~2 min)'
                  : 'Already know some Malay? Take an optional 2-min placement check'}
              </button>
            </div>

            <div className="onboarding-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setStep(1)}
              >
                <ArrowLeft size={17} aria-hidden="true" />
                <span>Back</span>
              </button>
              <button
                type="button"
                id="onboarding-step2-next"
                className="btn btn-primary btn-lg"
                style={{ flex: 1 }}
                onClick={() => setStep(3)}
              >
                <span>Continue</span>
                <ArrowRight size={19} aria-hidden="true" />
              </button>
            </div>
          </section>
        )}

        {/* STEP 3: Choose how to continue (Account or Guest) */}
        {step === 3 && (
          <section className="onboarding-step animate-rise">
            <div style={{ textAlign: 'center', display: 'grid', gap: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <RimauMascot size="md" mood="cheering" />
              </div>
              <h1 tabIndex={-1} style={{ fontSize: 'clamp(1.3rem, 4.5vw, 1.65rem)' }}>
                {isMsSelected ? 'Pilih cara untuk teruskan' : 'Choose how to continue'}
              </h1>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', maxWidth: '40ch', margin: '0 auto' }}>
                {isMsSelected
                  ? 'Cuba Unit 1 sebagai tetamu. Akaun percuma menyimpan kemajuan dan membolehkan anda belajar dalam unit seterusnya.'
                  : 'Try Unit 1 as a guest. A free account saves your progress across devices and gives you access to later units.'}
              </p>
            </div>

            {authError && (
              <div
                role="alert"
                style={{
                  padding: '11px 14px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--error-soft)',
                  border: '1px solid var(--error)',
                  color: 'var(--error)',
                  fontSize: '0.86rem',
                  fontWeight: 600,
                }}
              >
                {authError}
              </div>
            )}

            <div className="onboarding-accounts">
              <button
                type="button"
                id="onboarding-google-btn"
                className="btn btn-lg btn-block"
                onClick={() => void handleGoogleContinue()}
                disabled={googleBusy}
                style={{
                  background: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  border: '1.5px solid var(--border-strong)',
                  boxShadow: 'var(--shadow-sm)',
                  justifyContent: 'center',
                  gap: '10px',
                }}
              >
                <GoogleMark />
                <span>{googleBusy ? 'Connecting to Google…' : 'Continue with Google'}</span>
              </button>

              <button
                type="button"
                id="onboarding-email-register-btn"
                className="btn btn-primary btn-lg btn-block"
                onClick={() => handleEmailAuth('register')}
              >
                <UserPlus size={18} aria-hidden="true" />
                <span>Create an account with email</span>
              </button>

              <button
                type="button"
                id="onboarding-email-signin-btn"
                className="btn btn-secondary btn-lg btn-block"
                onClick={() => handleEmailAuth('signin')}
              >
                <LogIn size={18} aria-hidden="true" />
                <span>Sign in to an existing account</span>
              </button>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                color: 'var(--text-muted)',
                fontSize: '0.8rem',
              }}
            >
              <span style={{ flex: 1, height: '1px', background: 'var(--border-subtle)' }} />
              <span>or</span>
              <span style={{ flex: 1, height: '1px', background: 'var(--border-subtle)' }} />
            </div>

            <div style={{ display: 'grid', gap: '6px' }}>
              <button
                type="button"
                id="onboarding-guest-btn"
                className="btn btn-ghost btn-block"
                onClick={handleContinueAsGuest}
                style={{ minHeight: '46px' }}
              >
                <User size={17} aria-hidden="true" />
                <span>Continue as guest</span>
              </button>

            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-start', paddingTop: '2px' }}>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setStep(2)}
              >
                <ArrowLeft size={16} aria-hidden="true" />
                <span>Back</span>
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

// Keep Mail imported only if used; avoid unused-import lint warning.
void Mail;
