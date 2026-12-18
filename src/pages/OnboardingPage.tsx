import { ArrowLeft, ArrowRight, Check, Download } from 'lucide-react';
import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo';
import { InstallAppModal } from '../components/InstallAppModal';
import { RimauMascot } from '../components/RimauMascot';
import { useAppState } from '../context/AppStateContext';
import type { CourseDirection } from '../curriculum/types';
import { isRunningAsInstalledPwa } from '../engine/pwaInstall';

const DAILY_GOALS: { minutes: 5 | 10 | 15; enLabel: string; msLabel: string }[] = [
  { minutes: 5, enLabel: '5 min / day', msLabel: '5 min / hari' },
  { minutes: 10, enLabel: '10 min / day', msLabel: '10 min / hari' },
  { minutes: 15, enLabel: '15 min / day', msLabel: '15 min / hari' },
];

export function OnboardingPage() {
  const { state, isHydrated, updateProfile } = useAppState();
  const navigate = useNavigate();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [course, setCourse] = useState<CourseDirection>(state.profile.activeCourse);
  const [dailyMinutes, setDailyMinutes] = useState<5 | 10 | 15>(state.profile.dailyGoalMinutes);
  const [installOpen, setInstallOpen] = useState(false);

  const isReturning =
    state.profile.onboardingCompleted || Object.keys(state.progress.lessons).length > 0;
  const isInstalledPwa = isRunningAsInstalledPwa();

  if (isHydrated && isReturning) {
    return <Navigate to="/learn" replace />;
  }

  const isMsSelected = course === 'ms-to-en';

  const handleStartLearning = () => {
    updateProfile({
      onboardingCompleted: true,
      activeCourse: course,
      learningGoal: course === 'ms-to-en' ? 'improve-english' : 'living-in-malaysia',
      dailyGoalMinutes: dailyMinutes,
    });
    navigate('/learn', { replace: true });
  };

  return (
    <div
      style={{
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        padding:
          'calc(20px + env(safe-area-inset-top, 0px)) 0 calc(32px + env(safe-area-inset-bottom, 0px))',
      }}
    >
      <div className="container-narrow">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '16px',
            gap: '12px',
          }}
        >
          <div className="brand-lockup">
            <BrandLogo size={32} />
            <span>LearnMalayLah</span>
          </div>
          <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
            {step} / 3
          </span>
        </div>

        <div className="progress-track" style={{ marginBottom: '20px' }}>
          <div className="progress-fill" style={{ width: `${(step / 3) * 100}%` }} />
        </div>

        <div className="card-elevated card-padded animate-rise">
          {step === 1 && (
            <div style={{ textAlign: 'center', display: 'grid', gap: '16px', padding: '10px 4px' }}>
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <RimauMascot size="md" mood="waving" priority />
              </div>

              <div style={{ display: 'grid', gap: '8px' }}>
                <h1 style={{ fontSize: 'clamp(1.6rem, 6vw, 2.1rem)' }}>
                  Selamat datang to LearnMalayLah!
                </h1>
                <p
                  style={{
                    color: 'var(--text-secondary)',
                    fontSize: '0.96rem',
                    maxWidth: '42ch',
                    margin: '0 auto',
                  }}
                >
                  Short, friendly lessons for real everyday conversations in Malaysia.
                </p>
              </div>

              <div style={{ display: 'grid', gap: '10px' }}>
                <button
                  type="button"
                  id="onboarding-get-started"
                  className="btn btn-primary btn-lg btn-block"
                  onClick={() => setStep(2)}
                >
                  <span>Get Started</span>
                  <ArrowRight size={19} aria-hidden="true" />
                </button>

                {!isInstalledPwa && (
                  <button
                    type="button"
                    id="onboarding-download-app-btn"
                    className="btn btn-secondary btn-lg btn-block"
                    onClick={() => setInstallOpen(true)}
                  >
                    <Download size={18} aria-hidden="true" />
                    <span>Download App</span>
                  </button>
                )}

                <p style={{ fontSize: '0.83rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                  Free • Learn offline • No account required
                </p>
              </div>
            </div>
          )}
          <InstallAppModal open={installOpen} onClose={() => setInstallOpen(false)} />

          {step === 2 && (
            <div style={{ display: 'grid', gap: '18px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <RimauMascot size="xs" mood="thinking" priority />
                <div>
                  <h1 style={{ fontSize: 'clamp(1.35rem, 5vw, 1.7rem)', marginBottom: '4px' }}>
                    What language would you like to learn?
                  </h1>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                    You can switch anytime later in Settings.
                  </p>
                </div>
              </div>

              <div style={{ display: 'grid', gap: '12px' }}>
                <button
                  type="button"
                  id="onboarding-lang-ms"
                  className={`onboarding-choice-card ${course === 'en-to-ms' ? 'is-selected' : ''}`}
                  aria-pressed={course === 'en-to-ms'}
                  onClick={() => {
                    setCourse('en-to-ms');
                    setStep(3);
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '1.12rem', marginBottom: '4px' }}>
                      Malaysian Malay
                    </div>
                    <div style={{ fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
                      Learn Malay from English.
                    </div>
                  </div>
                  <ArrowRight
                    size={20}
                    aria-hidden="true"
                    style={{ color: 'var(--brand-primary-ink)', flexShrink: 0 }}
                  />
                </button>

                <button
                  type="button"
                  id="onboarding-lang-en"
                  className={`onboarding-choice-card ${course === 'ms-to-en' ? 'is-selected' : ''}`}
                  aria-pressed={course === 'ms-to-en'}
                  onClick={() => {
                    setCourse('ms-to-en');
                    setStep(3);
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '1.12rem', marginBottom: '4px' }}>
                      English
                    </div>
                    <div style={{ fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
                      Belajar bahasa Inggeris daripada Bahasa Melayu.
                    </div>
                  </div>
                  <ArrowRight
                    size={20}
                    aria-hidden="true"
                    style={{ color: 'var(--brand-primary-ink)', flexShrink: 0 }}
                  />
                </button>
              </div>

              <div>
                <button type="button" className="btn btn-secondary" onClick={() => setStep(1)}>
                  <ArrowLeft size={17} aria-hidden="true" />
                  <span>Back</span>
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div style={{ display: 'grid', gap: '18px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <RimauMascot size="xs" mood="thumbs-up" priority />
                <div>
                  <h1 style={{ fontSize: 'clamp(1.35rem, 5vw, 1.7rem)', marginBottom: '4px' }}>
                    {isMsSelected ? 'Sedia untuk belajar English!' : 'Ready to learn Malaysian Malay!'}
                  </h1>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                    {isMsSelected
                      ? 'Kursus dipilih: English (daripada Bahasa Melayu). Pilih sasaran harian anda (pilihan):'
                      : 'Selected course: Malaysian Malay (from English). Choose a daily goal (optional):'}
                  </p>
                </div>
              </div>

              <div className="btn-group-equal" role="group" aria-label="Daily learning goal">
                {DAILY_GOALS.map((opt) => {
                  const selected = dailyMinutes === opt.minutes;
                  return (
                    <button
                      key={opt.minutes}
                      type="button"
                      className={`btn ${selected ? 'btn-primary' : 'btn-secondary'}`}
                      aria-pressed={selected}
                      onClick={() => setDailyMinutes(opt.minutes)}
                    >
                      {selected && <Check size={16} aria-hidden="true" />}
                      <span>{isMsSelected ? opt.msLabel : opt.enLabel}</span>
                    </button>
                  );
                })}
              </div>

              <div style={{ display: 'grid', gap: '10px', marginTop: '4px' }}>
                <button
                  type="button"
                  id="onboarding-start-learning"
                  className="btn btn-primary btn-lg btn-block"
                  onClick={handleStartLearning}
                >
                  <span>{isMsSelected ? 'Mula Belajar' : 'Start Learning'}</span>
                  <ArrowRight size={19} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-block"
                  onClick={() => setStep(2)}
                >
                  <ArrowLeft size={17} aria-hidden="true" />
                  <span>{isMsSelected ? 'Tukar Bahasa' : 'Change Language'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
