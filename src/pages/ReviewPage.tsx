import {
  CheckCircle2,
  Eye,
  Lock,
  MessageCircle,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AudioButton } from '../components/AudioButton';
import { RealLifePracticeSession } from '../components/RealLifePracticeSession';
import { RegisterBadge } from '../components/RegisterBadge';
import { RimauMascot } from '../components/RimauMascot';
import { VocabIllustration } from '../components/VocabIllustration';
import { useAppState } from '../context/AppStateContext';
import { useOptionalAuth } from '../context/AuthContext';
import { getCourse, getVocabularyById } from '../curriculum';
import { inferIllustrationIdForVocab } from '../curriculum/illustrations';
import {
  getRealLifeScenariosForCourse,
  type RealLifeScenario,
} from '../curriculum/realLifeScenarios';
import { buildSmartReviewPlan } from '../engine/smartReview';
import { getDueReviewItems, type ReviewRating } from '../engine/srs';

type ReviewTab = 'smart' | 'real-life' | 'srs';

export function ReviewPage() {
  const { state, recordReviewRating, recordDailyQuestActivity } = useAppState();
  const auth = useOptionalAuth();
  const isAuthenticated = Boolean(auth?.user);
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as ReviewTab | null) ?? 'smart';
  const activeTab: ReviewTab =
    initialTab === 'real-life' || initialTab === 'srs' || initialTab === 'smart'
      ? initialTab
      : 'smart';

  const [revealed, setRevealed] = useState(false);
  const [smartIdx, setSmartIdx] = useState(0);
  const [smartRevealed, setSmartRevealed] = useState(false);
  const [activeScenario, setActiveScenario] = useState<RealLifeScenario | null>(null);

  const isMsUi = state.profile.activeCourse === 'ms-to-en';

  const setTab = (tab: ReviewTab) => {
    setSearchParams({ tab }, { replace: true });
  };

  const unit1VocabIds = useMemo(() => {
    const course = getCourse(state.profile.activeCourse);
    const unit1 = course.units.find((u) => u.order === 1);
    const ids = new Set<string>();
    if (unit1) {
      for (const lesson of unit1.lessons) {
        for (const vocab of lesson.vocabulary) {
          ids.add(vocab.id);
        }
      }
    }
    return ids;
  }, [state.profile.activeCourse]);

  const smartPlan = useMemo(
    () =>
      buildSmartReviewPlan(state.progress, state.profile.activeCourse, {
        isAuthenticated,
        maxCards: 8,
      }),
    [isAuthenticated, state.profile.activeCourse, state.progress],
  );

  const scenarios = useMemo(
    () => getRealLifeScenariosForCourse(state.profile.activeCourse),
    [state.profile.activeCourse],
  );

  const allDueItems = getDueReviewItems(state.progress.reviewItems, state.profile.activeCourse);
  const dueItems = isAuthenticated
    ? allDueItems
    : allDueItems.filter((item) => unit1VocabIds.has(item.itemId));
  const lockedLaterUnitDueCount = allDueItems.length - dueItems.length;

  const totalEnrolled = Object.values(state.progress.reviewItems).filter(
    (item) => item.courseId === state.profile.activeCourse,
  ).length;

  const currentRecord = dueItems[0];
  const currentVocab = currentRecord ? getVocabularyById(currentRecord.itemId) : undefined;
  const currentSmartCard = smartPlan.cards[smartIdx];

  const handleRate = (rating: ReviewRating) => {
    if (!currentRecord) return;
    recordReviewRating(currentRecord.itemId, rating);
    setRevealed(false);
  };

  const handleSmartRate = (rating: ReviewRating) => {
    if (!currentSmartCard) return;
    if (currentSmartCard.reviewRecord) {
      recordReviewRating(currentSmartCard.vocab.id, rating);
    } else {
      recordDailyQuestActivity({ vocabPractised: 1, mistakesReviewed: 1 });
    }
    setSmartRevealed(false);
    setSmartIdx((prev) => prev + 1);
  };

  if (activeScenario) {
    return (
      <div className="container-narrow animate-rise">
        <RealLifePracticeSession
          scenario={activeScenario}
          onExit={() => setActiveScenario(null)}
        />
      </div>
    );
  }

  return (
    <div className="container-narrow animate-rise">
      <div style={{ marginBottom: '14px' }}>
        <h1 style={{ fontSize: 'clamp(1.45rem, 4.8vw, 1.8rem)', marginBottom: '4px' }}>
          {isMsUi ? 'Ulang Kaji & Latihan Situasi' : 'Review & Real-Life Practice'}
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: 0 }}>
          {isMsUi
            ? 'Ulang kaji pintar, perbualan situasi sebenar Malaysia, dan dek ingatan berjadual.'
            : 'Personalized Smart Review, branching Malaysian conversations, and spaced-repetition recall.'}
        </p>
      </div>

      {/* Mode Switcher Tabs */}
      <div
        role="tablist"
        aria-label="Review sections"
        style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'smart'}
          className={`btn btn-sm ${activeTab === 'smart' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setTab('smart')}
          style={{ minHeight: '42px' }}
        >
          <Sparkles size={15} aria-hidden="true" />
          <span>{isMsUi ? 'Ulang Kaji Pintar' : 'Smart Review'} ({smartPlan.cards.length})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'real-life'}
          className={`btn btn-sm ${activeTab === 'real-life' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setTab('real-life')}
          style={{ minHeight: '42px' }}
        >
          <MessageCircle size={15} aria-hidden="true" />
          <span>{isMsUi ? 'Situasi Sebenar' : 'Real-Life Practice'} ({scenarios.length})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'srs'}
          className={`btn btn-sm ${activeTab === 'srs' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setTab('srs')}
          style={{ minHeight: '42px' }}
        >
          <RefreshCw size={15} aria-hidden="true" />
          <span>{isMsUi ? 'Kad SRS' : 'SRS Deck'} ({dueItems.length})</span>
        </button>
      </div>

      {/* TAB 1: PERSONALIZED SMART REVIEW */}
      {activeTab === 'smart' && (
        <div style={{ display: 'grid', gap: '14px' }} data-testid="smart-review-panel">
          {currentSmartCard ? (
            <section className="card-elevated card-padded" style={{ display: 'grid', gap: '14px', textAlign: 'center' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span className="badge badge-culture">
                  <Sparkles size={13} aria-hidden="true" />
                  <span>{isMsUi ? currentSmartCard.reasonLabelMs : currentSmartCard.reasonLabelEn}</span>
                </span>
                <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', fontWeight: 700 }}>
                  {smartIdx + 1} / {smartPlan.cards.length}
                </span>
              </div>

              {(() => {
                const illId =
                  currentSmartCard.vocab.illustrationId ??
                  inferIllustrationIdForVocab(currentSmartCard.vocab.lemma, currentSmartCard.vocab.meaning);
                return illId ? (
                  <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <VocabIllustration illustrationId={illId} size={76} />
                  </div>
                ) : null;
              })()}

              <div>
                <h2 style={{ fontSize: '1.6rem', margin: '0 0 6px' }}>{currentSmartCard.vocab.lemma}</h2>
                <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <RegisterBadge register={currentSmartCard.vocab.register} />
                  <AudioButton
                    audioId={currentSmartCard.vocab.audioId}
                    text={currentSmartCard.vocab.audioText || currentSmartCard.vocab.lemma}
                    lang={currentSmartCard.vocab.courseId === 'en-to-ms' ? 'ms-MY' : 'en-US'}
                    showSlow
                    label="Listen"
                  />
                </div>
              </div>

              {!smartRevealed ? (
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  onClick={() => setSmartRevealed(true)}
                >
                  <Eye size={16} aria-hidden="true" />
                  <span>{isMsUi ? 'Tunjukkan Maksud' : 'Reveal Meaning'}</span>
                </button>
              ) : (
                <div style={{ display: 'grid', gap: '12px' }}>
                  <div className="card" style={{ padding: '12px', background: 'var(--bg-elevated)' }}>
                    <strong style={{ fontSize: '1.12rem', display: 'block' }}>{currentSmartCard.vocab.meaning}</strong>
                    {currentSmartCard.vocab.exampleSentence && (
                      <p style={{ margin: '6px 0 0', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                        {currentSmartCard.vocab.exampleSentence}
                      </p>
                    )}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '8px' }}>
                    {(['again', 'hard', 'good', 'easy'] as ReviewRating[]).map((rating) => (
                      <button
                        key={rating}
                        type="button"
                        className={`btn btn-sm ${rating === 'good' || rating === 'easy' ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => handleSmartRate(rating)}
                        style={{ minHeight: '44px', textTransform: 'capitalize' }}
                      >
                        {rating}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>
          ) : (
            <section className="card-elevated card-padded" style={{ textAlign: 'center', display: 'grid', gap: '12px', justifyItems: 'center' }}>
              <RimauMascot
                size="sm"
                mood={smartPlan.cards.length > 0 ? 'cheering' : 'curious'}
                speech={
                  smartPlan.cards.length > 0
                    ? isMsUi
                      ? 'Syabas! Sesi ulang kaji pintar anda selesai.'
                      : 'Syabas! You finished your Smart Review session!'
                    : isMsUi
                      ? 'Lengkapkan 1 pelajaran atau cuba perbualan situasi sebenar untuk membina dek ulang kaji pintar anda.'
                      : 'Complete a lesson or try a Real-Life Conversation to start building your personalized Smart Review deck.'
                }
              />
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center' }}>
                {smartPlan.cards.length > 0 && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setSmartIdx(0);
                      setSmartRevealed(false);
                    }}
                  >
                    <RefreshCw size={15} aria-hidden="true" />
                    <span>{isMsUi ? 'Ulang Semula' : 'Practise Again'}</span>
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setTab('real-life')}
                >
                  <MessageCircle size={15} aria-hidden="true" />
                  <span>{isMsUi ? 'Cuba Situasi Sebenar' : 'Try Real-Life Practice'}</span>
                </button>
              </div>
            </section>
          )}

          {smartPlan.topicSuggestions.length > 0 && (
            <section className="card card-padded" style={{ display: 'grid', gap: '10px' }}>
              <h2 style={{ fontSize: '1rem', margin: 0 }}>
                {isMsUi ? 'Topik Disyorkan untuk Pengukuhan' : 'Topics Ready for Reinforcement'}
              </h2>
              <div style={{ display: 'grid', gap: '8px' }}>
                {smartPlan.topicSuggestions.map((t) => (
                  <Link
                    key={t.lessonId}
                    to={`/lesson/${state.profile.activeCourse}/${t.lessonId}`}
                    className="btn btn-secondary"
                    style={{ justifyContent: 'space-between', height: 'auto', padding: '10px 14px', textAlign: 'left' }}
                  >
                    <span>
                      <strong>U{t.unitOrder} · {t.lessonTitle}</strong>
                      <span style={{ display: 'block', fontSize: '0.78rem', opacity: 0.8 }}>
                        {isMsUi ? t.reasonMs : t.reasonEn}
                      </span>
                    </span>
                    <span className="badge badge-neutral">{t.bestScore}%</span>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* TAB 2: INTERACTIVE REAL-LIFE CONVERSATIONS (6 SCENARIOS PER COURSE) */}
      {activeTab === 'real-life' && (
        <section style={{ display: 'grid', gap: '12px' }} data-testid="real-life-list">
          <div className="card card-padded" style={{ display: 'flex', alignItems: 'center', gap: '12px', background: 'var(--bg-elevated)' }}>
            <RimauMascot size="sm" mood="encouraging" />
            <div>
              <strong style={{ fontSize: '0.96rem', display: 'block' }}>
                {isMsUi ? 'Latihan Perbualan Situasi Sebenar' : 'Interactive Malaysian Conversations'}
              </strong>
              <p style={{ margin: '2px 0 0', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                {isMsUi
                  ? 'Pilih jawapan bercabang, dengar audio semula jadi, taip balasan, dan berlatih bertutur secara pilihan.'
                  : 'Branching everyday Malaysian dialogues with normal & slow audio, typing feedback, and optional speaking.'}
              </p>
            </div>
          </div>

          <div style={{ display: 'grid', gap: '10px' }}>
            {scenarios.map((sc) => {
              const lockedForGuest = !isAuthenticated && !sc.guestAccessible;
              const doneRec = state.progress.completedScenarios?.[sc.id];
              return (
                <div
                  key={sc.id}
                  className="card card-padded"
                  data-testid={`scenario-card-${sc.id}`}
                  style={{ display: 'grid', gap: '8px' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px', flexWrap: 'wrap' }}>
                    <div>
                      <span style={{ fontSize: '0.76rem', color: 'var(--brand-primary-ink)', fontWeight: 700 }}>
                        {sc.locationLabel} · ~{sc.estimatedMinutes} min
                      </span>
                      <h2 style={{ fontSize: '1.05rem', margin: '2px 0 4px' }}>{sc.title}</h2>
                      <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        {sc.subtitle}
                      </p>
                    </div>
                    {doneRec && (
                      <span className="badge badge-standard">
                        <CheckCircle2 size={13} aria-hidden="true" />
                        <span>{doneRec.bestAccuracy}%</span>
                      </span>
                    )}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                      {sc.characterName} · {sc.characterRole}
                    </span>
                    {lockedForGuest ? (
                      <Link to="/auth" className="btn btn-secondary btn-sm">
                        <Lock size={14} aria-hidden="true" />
                        <span>{isMsUi ? 'Log masuk percuma' : 'Sign in free to unlock'}</span>
                      </Link>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => setActiveScenario(sc)}
                      >
                        <MessageCircle size={14} aria-hidden="true" />
                        <span>{doneRec ? (isMsUi ? 'Latih Semula' : 'Practise Again') : (isMsUi ? 'Mula Perbualan' : 'Start Conversation')}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 3: CLASSIC SPACED-REPETITION DECK */}
      {activeTab === 'srs' && (
        <div style={{ display: 'grid', gap: '14px' }}>
          {lockedLaterUnitDueCount > 0 && !isAuthenticated && (
            <div className="card card-padded" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.86rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <Lock size={15} aria-hidden="true" />
                <span>{lockedLaterUnitDueCount} Unit 2+ review card(s) unlock when you sign in.</span>
              </span>
              <Link to="/auth" className="btn btn-secondary btn-sm">Sign in</Link>
            </div>
          )}

          {currentVocab && currentRecord ? (
            <section className="card-elevated card-padded" style={{ display: 'grid', gap: '14px', textAlign: 'center' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                <span>Due now: {dueItems.length}</span>
                <span>Enrolled: {totalEnrolled}</span>
              </div>
              {(() => {
                const illId =
                  currentVocab.illustrationId ??
                  inferIllustrationIdForVocab(currentVocab.lemma, currentVocab.meaning);
                return illId ? (
                  <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <VocabIllustration illustrationId={illId} size={72} />
                  </div>
                ) : null;
              })()}
              <h2 style={{ fontSize: '1.6rem', margin: 0 }}>{currentVocab.lemma}</h2>
              <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <RegisterBadge register={currentVocab.register} />
                <AudioButton
                  audioId={currentVocab.audioId}
                  text={currentVocab.audioText || currentVocab.lemma}
                  lang={currentVocab.courseId === 'en-to-ms' ? 'ms-MY' : 'en-US'}
                  showSlow
                  label="Listen"
                />
              </div>

              {!revealed ? (
                <button type="button" className="btn btn-primary btn-lg" onClick={() => setRevealed(true)}>
                  <Eye size={16} aria-hidden="true" />
                  <span>Show Answer</span>
                </button>
              ) : (
                <div style={{ display: 'grid', gap: '12px' }}>
                  <div className="card" style={{ padding: '12px', background: 'var(--bg-elevated)' }}>
                    <strong style={{ fontSize: '1.12rem' }}>{currentVocab.meaning}</strong>
                    {currentVocab.exampleSentence && (
                      <p style={{ margin: '6px 0 0', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        {currentVocab.exampleSentence}
                      </p>
                    )}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '8px' }}>
                    {(['again', 'hard', 'good', 'easy'] as ReviewRating[]).map((r) => (
                      <button
                        key={r}
                        type="button"
                        className={`btn btn-sm ${r === 'good' || r === 'easy' ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => handleRate(r)}
                        style={{ minHeight: '44px', textTransform: 'capitalize' }}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>
          ) : (
            <section className="card-elevated card-padded" style={{ textAlign: 'center', display: 'grid', gap: '12px', justifyItems: 'center' }}>
              <RimauMascot
                size="sm"
                mood="thumbs-up"
                speech="All caught up on scheduled cards! Try Smart Review or a Real-Life Conversation next."
              />
              <Link to="/learn" className="btn btn-primary">Back to Learn</Link>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
