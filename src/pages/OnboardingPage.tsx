import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { RimauMascot } from '../components/RimauMascot';
import { useAppState } from '../context/AppStateContext';
import { getPlayableLessons } from '../curriculum';
import type { CourseDirection } from '../curriculum/types';
import type { ExperienceLevel, LearningGoal } from '../storage/types';

const GOAL_OPTIONS: { id: LearningGoal; title: string; subtitle: string; defaultCourse: CourseDirection }[] = [
  {
    id: 'living-in-malaysia',
    title: 'I live in Malaysia',
    subtitle: 'Understand neighbours, colleagues, mamak orders, and everyday conversations.',
    defaultCourse: 'en-to-ms',
  },
  {
    id: 'moving-soon',
    title: "I'm moving or studying in Malaysia",
    subtitle: 'Prepare for your first weeks with practical Malaysian Malay.',
    defaultCourse: 'en-to-ms',
  },
  {
    id: 'family-partner',
    title: 'Family, partner, or heritage',
    subtitle: 'Connect warmly with Malaysian loved ones and cultural expressions.',
    defaultCourse: 'en-to-ms',
  },
  {
    id: 'travel',
    title: 'Visiting Malaysia',
    subtitle: 'Greet locals politely, order food, and get around with confidence.',
    defaultCourse: 'en-to-ms',
  },
  {
    id: 'improve-english',
    title: 'Belajar Bahasa Inggeris (BM → EN)',
    subtitle: 'Tingkatkan keyakinan Bahasa Inggeris harian dengan penerangan Bahasa Melayu.',
    defaultCourse: 'ms-to-en',
  },
];

const LEVEL_OPTIONS: { id: ExperienceLevel; title: string; subtitle: string }[] = [
  {
    id: 'brand-new',
    title: 'Brand new',
    subtitle: 'Starting from greetings and essential first phrases.',
  },
  {
    id: 'know-basics',
    title: 'Know a few words',
    subtitle: 'Recognize "Terima kasih" or "Makan", ready to build natural sentences.',
  },
  {
    id: 'conversational',
    title: 'Bridge textbook to real life',
    subtitle: 'Studied formal basics before and want natural Malaysian register switching.',
  },
];

const DAILY_GOALS: { minutes: 5 | 10 | 15; label: string; desc: string }[] = [
  { minutes: 5, label: '5 min / day', desc: 'Light & steady — 1 quick lesson' },
  { minutes: 10, label: '10 min / day', desc: 'Recommended — 1 lesson + quick review' },
  { minutes: 15, label: '15 min / day', desc: 'Focused — rapid everyday confidence' },
];

export function OnboardingPage() {
  const { state, updateProfile } = useAppState();
  const navigate = useNavigate();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [course, setCourse] = useState<CourseDirection>(state.profile.activeCourse);
  const [goal, setGoal] = useState<LearningGoal>(state.profile.learningGoal);
  const [level, setLevel] = useState<ExperienceLevel>(state.profile.experienceLevel);
  const [dailyMinutes, setDailyMinutes] = useState<5 | 10 | 15>(state.profile.dailyGoalMinutes);

  const handleFinish = (goDirectlyToLesson: boolean) => {
    updateProfile({
      onboardingCompleted: true,
      activeCourse: course,
      learningGoal: goal,
      experienceLevel: level,
      dailyGoalMinutes: dailyMinutes,
    });

    if (goDirectlyToLesson) {
      const firstLesson = getPlayableLessons(course)[0];
      if (firstLesson) {
        navigate(`/lesson/${course}/${firstLesson.id}`);
        return;
      }
    }
    navigate('/learn');
  };

  return (
    <div
      style={{
        minHeight: '100dvh',
        padding: 'calc(16px + env(safe-area-inset-top, 0px)) 0 calc(40px + env(safe-area-inset-bottom, 0px))',
      }}
    >
      <div className="container-narrow">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '14px',
            gap: '12px',
          }}
        >
          <Link to="/" className="btn btn-ghost btn-sm">
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Home</span>
          </Link>
          <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
            Step {step} of 3
          </span>
        </div>

        <div className="progress-track" style={{ marginBottom: '18px' }}>
          <div className="progress-fill" style={{ width: `${(step / 3) * 100}%` }} />
        </div>

        <div style={{ marginBottom: '16px' }}>
          <RimauMascot
            size="xs"
            mood={step === 1 ? 'waving' : step === 2 ? 'thinking' : 'thumbs-up'}
            priority
            speech={
              step === 1
                ? 'Welcome! Tell me why you are learning so I can pick the best starting track.'
                : step === 2
                  ? 'No pressure here — every lesson explains both formal and everyday forms clearly.'
                  : 'Pick a realistic daily pace. Your progress saves locally in guest mode right away.'
            }
          />
        </div>

        <div className="card-elevated card-padded animate-rise">
          {step === 1 && (
            <div>
              <h1 style={{ fontSize: '1.65rem', marginBottom: '8px' }}>
                What brings you to LearnMalayLah?
              </h1>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '20px' }}>
                Choose your primary motivation and course direction.
              </p>

              <div className="course-switcher" style={{ marginBottom: '18px' }}>
                <button
                  type="button"
                  className={`course-switcher-btn ${course === 'en-to-ms' ? 'active' : ''}`}
                  onClick={() => setCourse('en-to-ms')}
                >
                  English → Malay
                </button>
                <button
                  type="button"
                  className={`course-switcher-btn ${course === 'ms-to-en' ? 'active' : ''}`}
                  onClick={() => setCourse('ms-to-en')}
                >
                  BM → English
                </button>
              </div>

              <div style={{ display: 'grid', gap: '10px' }}>
                {GOAL_OPTIONS.map((opt) => {
                  const selected = goal === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setGoal(opt.id);
                        setCourse(opt.defaultCourse);
                      }}
                      style={{
                        textAlign: 'left',
                        padding: '15px 16px',
                        borderRadius: 'var(--radius-md)',
                        border: selected
                          ? '2px solid var(--brand-primary)'
                          : '1.5px solid var(--border-subtle)',
                        background: selected ? 'var(--brand-primary-soft)' : 'var(--bg-surface)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '12px',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, marginBottom: '2px' }}>{opt.title}</div>
                        <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                          {opt.subtitle}
                        </div>
                      </div>
                      {selected && (
                        <Check
                          size={20}
                          aria-hidden="true"
                          style={{ color: 'var(--brand-primary-ink)', flexShrink: 0 }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button
                  type="button"
                  id="onboarding-next-1"
                  className="btn btn-primary"
                  onClick={() => setStep(2)}
                >
                  <span>Continue</span>
                  <ArrowRight size={17} aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <h1 style={{ fontSize: '1.65rem', marginBottom: '8px' }}>
                How much {course === 'en-to-ms' ? 'Malaysian Malay' : 'English'} do you know?
              </h1>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '20px' }}>
                We tailor hints and pacing — you can always jump ahead or revisit earlier lessons.
              </p>

              <div style={{ display: 'grid', gap: '10px' }}>
                {LEVEL_OPTIONS.map((opt) => {
                  const selected = level === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setLevel(opt.id)}
                      style={{
                        textAlign: 'left',
                        padding: '16px',
                        borderRadius: 'var(--radius-md)',
                        border: selected
                          ? '2px solid var(--brand-primary)'
                          : '1.5px solid var(--border-subtle)',
                        background: selected ? 'var(--brand-primary-soft)' : 'var(--bg-surface)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '12px',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, marginBottom: '3px' }}>{opt.title}</div>
                        <div style={{ fontSize: '0.87rem', color: 'var(--text-secondary)' }}>
                          {opt.subtitle}
                        </div>
                      </div>
                      {selected && (
                        <Check
                          size={20}
                          aria-hidden="true"
                          style={{ color: 'var(--brand-primary-ink)', flexShrink: 0 }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginTop: '24px',
                  gap: '12px',
                }}
              >
                <button type="button" className="btn btn-secondary" onClick={() => setStep(1)}>
                  Back
                </button>
                <button
                  type="button"
                  id="onboarding-next-2"
                  className="btn btn-primary"
                  onClick={() => setStep(3)}
                >
                  <span>Continue</span>
                  <ArrowRight size={17} aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <h1 style={{ fontSize: '1.65rem', marginBottom: '8px' }}>
                Pick a comfortable daily goal
              </h1>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '20px' }}>
                Short, consistent sessions beat marathon cramming. You can change this anytime in
                Settings.
              </p>

              <div style={{ display: 'grid', gap: '10px' }}>
                {DAILY_GOALS.map((opt) => {
                  const selected = dailyMinutes === opt.minutes;
                  return (
                    <button
                      key={opt.minutes}
                      type="button"
                      onClick={() => setDailyMinutes(opt.minutes)}
                      style={{
                        textAlign: 'left',
                        padding: '16px',
                        borderRadius: 'var(--radius-md)',
                        border: selected
                          ? '2px solid var(--brand-primary)'
                          : '1.5px solid var(--border-subtle)',
                        background: selected ? 'var(--brand-primary-soft)' : 'var(--bg-surface)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '12px',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, marginBottom: '2px' }}>{opt.label}</div>
                        <div style={{ fontSize: '0.87rem', color: 'var(--text-secondary)' }}>
                          {opt.desc}
                        </div>
                      </div>
                      {selected && (
                        <Check
                          size={20}
                          aria-hidden="true"
                          style={{ color: 'var(--brand-primary-ink)', flexShrink: 0 }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginTop: '24px',
                  gap: '12px',
                  flexWrap: 'wrap',
                }}
              >
                <button type="button" className="btn btn-secondary" onClick={() => setStep(2)}>
                  Back
                </button>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => handleFinish(false)}
                  >
                    Open Dashboard
                  </button>
                  <button
                    type="button"
                    id="onboarding-start-lesson"
                    className="btn btn-primary"
                    onClick={() => handleFinish(true)}
                  >
                    <span>Start Lesson 1 Now</span>
                    <ArrowRight size={17} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
