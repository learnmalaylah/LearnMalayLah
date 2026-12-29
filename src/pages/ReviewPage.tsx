import { CheckCircle2, Eye, Lock, RefreshCw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AudioButton } from '../components/AudioButton';
import { RegisterBadge } from '../components/RegisterBadge';
import { RimauMascot } from '../components/RimauMascot';
import { useAppState } from '../context/AppStateContext';
import { useOptionalAuth } from '../context/AuthContext';
import { getCourse, getVocabularyById } from '../curriculum';
import { getDueReviewItems, type ReviewRating } from '../engine/srs';

export function ReviewPage() {
  const { state, recordReviewRating } = useAppState();
  const auth = useOptionalAuth();
  const isAuthenticated = Boolean(auth?.user);
  const [revealed, setRevealed] = useState(false);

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

  const allDueItems = getDueReviewItems(state.progress.reviewItems, state.profile.activeCourse);
  const dueItems = isAuthenticated
    ? allDueItems
    : allDueItems.filter((item) => unit1VocabIds.has(item.itemId));
  const lockedLaterUnitDueCount = allDueItems.length - dueItems.length;

  const totalEnrolled = Object.values(state.progress.reviewItems).filter(
    (item) => item.courseId === state.profile.activeCourse,
  ).length;

  const weakVocabItems = useMemo(() => {
    const mistakeIds = state.progress.recentMistakeVocabIds ?? [];
    const lowEaseIds = Object.values(state.progress.reviewItems)
      .filter((item) => item.courseId === state.profile.activeCourse && (item.lastResult === 'again' || item.lastResult === 'hard' || item.ease < 2.2))
      .map((item) => item.itemId);
    const merged = Array.from(new Set([...mistakeIds, ...lowEaseIds]))
      .filter((id) => isAuthenticated || unit1VocabIds.has(id))
      .map((id) => getVocabularyById(id))
      .filter((v): v is NonNullable<typeof v> => Boolean(v));
    return merged.slice(0, 8);
  }, [isAuthenticated, state.profile.activeCourse, state.progress.recentMistakeVocabIds, state.progress.reviewItems, unit1VocabIds]);

  const completedSpecialLessons = useMemo(() => {
    const course = getCourse(state.profile.activeCourse);
    const out: Array<{ id: string; title: string; kind: 'grammar' | 'listening' | 'reading'; unitOrder: number }> = [];
    for (const unit of course.units) {
      if (!isAuthenticated && unit.order > 1) continue;
      for (const lesson of unit.lessons) {
        const rec = state.progress.lessons[lesson.id];
        if (
          rec &&
          (rec.status === 'completed' || rec.status === 'mastered') &&
          (lesson.lessonKind === 'grammar' || lesson.lessonKind === 'listening' || lesson.lessonKind === 'reading')
        ) {
          out.push({ id: lesson.id, title: lesson.title, kind: lesson.lessonKind, unitOrder: unit.order });
        }
      }
    }
    return out.slice(0, 9);
  }, [isAuthenticated, state.profile.activeCourse, state.progress.lessons]);

  const currentRecord = dueItems[0];
  const currentVocab = currentRecord ? getVocabularyById(currentRecord.itemId) : undefined;

  const handleRate = (rating: ReviewRating) => {
    if (!currentRecord) return;
    recordReviewRating(currentRecord.itemId, rating);
    setRevealed(false);
  };

  return (
    <div className="container-narrow animate-rise">
      <div style={{ marginBottom: '16px' }}>
        <h1 style={{ fontSize: 'clamp(1.45rem, 4.8vw, 1.8rem)', marginBottom: '4px' }}>Review</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          Quick active recall, weak-word drills, and grammar, reading &amp; listening replay.
        </p>
      </div>

      {weakVocabItems.length > 0 && (
        <section className="card card-padded" style={{ marginBottom: '14px', display: 'grid', gap: '10px' }} aria-label="Weak words and recent mistakes">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
            <h2 style={{ fontSize: '1rem', margin: 0 }}>Weak Words &amp; Recent Mistakes ({weakVocabItems.length})</h2>
            <Link to="/practice-hearts" className="btn btn-secondary btn-sm">Practice Drill</Link>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {weakVocabItems.map((item) => (
              <span key={item.id} className="badge badge-neutral" style={{ fontSize: '0.82rem', padding: '5px 10px' }}>
                <strong>{item.lemma}</strong> — {item.meaning}
              </span>
            ))}
          </div>
        </section>
      )}

      {completedSpecialLessons.length > 0 && (
        <section className="card card-padded" style={{ marginBottom: '14px', display: 'grid', gap: '8px' }} aria-label="Grammar, reading and listening replay">
          <h2 style={{ fontSize: '1rem', margin: 0 }}>Quick Grammar, Reading &amp; Listening Replay</h2>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {completedSpecialLessons.map((l) => (
              <Link
                key={l.id}
                to={`/lesson/${state.profile.activeCourse}/${l.id}`}
                className="btn btn-secondary btn-sm"
              >
                U{l.unitOrder} · {l.kind === 'grammar' ? 'Grammar' : l.kind === 'reading' ? 'Read' : 'Listen'}: {l.title}
              </Link>
            ))}
          </div>
        </section>
      )}

      {!isAuthenticated && lockedLaterUnitDueCount > 0 && (
        <div
          className="card card-padded"
          style={{
            marginBottom: '14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap',
            background: 'var(--brand-primary-soft)',
            borderColor: 'var(--brand-primary)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.88rem' }}>
            <Lock size={16} style={{ color: 'var(--brand-primary-ink)', flexShrink: 0 }} aria-hidden="true" />
            <span>
              <strong>{lockedLaterUnitDueCount}</strong> saved Unit 2+ phrase
              {lockedLaterUnitDueCount === 1 ? '' : 's'} waiting — create a free account to review all units.
            </span>
          </div>
          <Link to="/auth?mode=register&returnTo=%2Freview" className="btn btn-primary btn-sm">
            Create free account
          </Link>
        </div>
      )}

      {!currentVocab ? (
        <div
          className="card-elevated card-padded"
          style={{ textAlign: 'center', padding: '28px 18px' }}
        >
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '14px' }}>
            <RimauMascot size="md" priority />
          </div>
          {totalEnrolled === 0 ? (
            <>
              <h2 style={{ fontSize: '1.25rem', marginBottom: '8px' }}>
                Your review deck is ready
              </h2>
              <p
                style={{
                  color: 'var(--text-secondary)',
                  fontSize: '0.92rem',
                  maxWidth: '42ch',
                  margin: '0 auto 18px',
                }}
              >
                Finish any lesson to automatically add its key phrases here for spaced review.
              </p>
              <Link to="/learn" className="btn btn-primary btn-lg">
                Start a Lesson
              </Link>
            </>
          ) : (
            <>
              <span
                className="badge badge-standard"
                style={{ marginBottom: '10px', display: 'inline-flex' }}
              >
                <CheckCircle2 size={14} aria-hidden="true" />
                All Caught Up
              </span>
              <h2 style={{ fontSize: '1.25rem', marginBottom: '8px' }}>
                No cards due right now
              </h2>
              <p
                style={{
                  color: 'var(--text-secondary)',
                  fontSize: '0.92rem',
                  maxWidth: '42ch',
                  margin: '0 auto 18px',
                }}
              >
                {totalEnrolled} phrases scheduled in your active deck. Continue your lessons or
                browse the phrase reference anytime.
              </p>
              <div
                style={{
                  display: 'flex',
                  gap: '10px',
                  justifyContent: 'center',
                  flexWrap: 'wrap',
                }}
              >
                <Link to="/learn" className="btn btn-primary">
                  Continue Learning
                </Link>
                <Link to="/vocabulary" className="btn btn-secondary">
                  {state.profile.activeCourse === 'ms-to-en' ? 'Kosa Kata Saya' : 'My Vocabulary'}
                </Link>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="card-elevated card-padded">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '14px',
              flexWrap: 'wrap',
            }}
          >
            <RegisterBadge register={currentVocab.register} />
            <span className="badge badge-neutral">
              <RefreshCw size={13} aria-hidden="true" />
              {dueItems.length} left
            </span>
          </div>

          <div style={{ textAlign: 'center', padding: '14px 4px 20px' }}>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginBottom: '6px' }}>
              Recall the meaning and when to use it:
            </p>
            <h2 style={{ fontSize: 'clamp(1.6rem, 6vw, 2rem)', marginBottom: '14px' }}>
              {currentVocab.lemma}
            </h2>
            <AudioButton
              audioId={currentVocab.audioId}
              text={currentVocab.audioText}
              lang={currentVocab.audioLang}
              showSlow
              compact
              label="Listen"
            />
          </div>

          {!revealed ? (
            <button
              type="button"
              id="reveal-review-btn"
              className="btn btn-primary btn-lg btn-block"
              onClick={() => setRevealed(true)}
            >
              <Eye size={18} aria-hidden="true" />
              <span>Show Answer</span>
            </button>
          ) : (
            <div className="animate-rise">
              <div
                style={{
                  padding: '15px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-subtle)',
                  marginBottom: '18px',
                  display: 'grid',
                  gap: '8px',
                }}
              >
                <div>
                  <span
                    style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)' }}
                  >
                    MEANING
                  </span>
                  <p style={{ fontSize: '1.16rem', fontWeight: 700 }}>{currentVocab.meaning}</p>
                </div>
                <div style={{ display: 'grid', gap: '4px', fontSize: '0.88rem' }}>
                  <div>
                    <strong style={{ color: 'var(--reg-standard-ink)' }}>Standard:</strong>{' '}
                    {currentVocab.standardForm}
                  </div>
                  <div>
                    <strong style={{ color: 'var(--reg-conv-ink)' }}>Everyday:</strong>{' '}
                    {currentVocab.conversationalForms.join(' · ')}
                  </div>
                  <div>
                    <strong>Example:</strong> {currentVocab.exampleSentence} —{' '}
                    <em>{currentVocab.exampleTranslation}</em>
                  </div>
                  {currentVocab.usageTip && (
                    <div style={{ color: 'var(--text-secondary)', marginTop: '2px' }}>
                      <strong>Tip:</strong> {currentVocab.usageTip}
                    </div>
                  )}
                </div>
              </div>

              <p
                style={{
                  textAlign: 'center',
                  fontSize: '0.84rem',
                  color: 'var(--text-secondary)',
                  marginBottom: '10px',
                }}
              >
                How easy was it to recall?
              </p>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                  gap: '8px',
                }}
              >
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => handleRate('again')}
                >
                  Again (10m)
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => handleRate('hard')}
                >
                  Hard (1d)
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => handleRate('good')}
                >
                  Good (1–3d)
                </button>
                <button
                  type="button"
                  className="btn btn-gold"
                  onClick={() => handleRate('easy')}
                >
                  Easy (4d+)
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
