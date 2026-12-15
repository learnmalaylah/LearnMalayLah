import { CheckCircle2, Eye, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AudioButton } from '../components/AudioButton';
import { RegisterBadge } from '../components/RegisterBadge';
import { RimauMascot } from '../components/RimauMascot';
import { useAppState } from '../context/AppStateContext';
import { getVocabularyById } from '../curriculum';
import { getDueReviewItems, type ReviewRating } from '../engine/srs';

export function ReviewPage() {
  const { state, recordReviewRating } = useAppState();
  const [revealed, setRevealed] = useState(false);

  const dueItems = getDueReviewItems(state.progress.reviewItems, state.profile.activeCourse);
  const totalEnrolled = Object.values(state.progress.reviewItems).filter(
    (item) => item.courseId === state.profile.activeCourse,
  ).length;

  const currentRecord = dueItems[0];
  const currentVocab = currentRecord ? getVocabularyById(currentRecord.itemId) : undefined;

  const handleRate = (rating: ReviewRating) => {
    if (!currentRecord) return;
    recordReviewRating(currentRecord.itemId, rating);
    setRevealed(false);
  };

  return (
    <div className="container-narrow animate-rise">
      <div style={{ marginBottom: '22px' }}>
        <h1 style={{ fontSize: '1.85rem', marginBottom: '6px' }}>Spaced-Repetition Review</h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Active retrieval strengthens long-term memory. Rate how easily you recalled each phrase so
          we schedule the next review automatically.
        </p>
      </div>

      {!currentVocab ? (
        <div className="card-elevated card-padded" style={{ textAlign: 'center', padding: '36px 24px' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '18px' }}>
            <RimauMascot size="md" />
          </div>
          {totalEnrolled === 0 ? (
            <>
              <h2 style={{ fontSize: '1.35rem', marginBottom: '8px' }}>
                Your review deck is ready to grow
              </h2>
              <p style={{ color: 'var(--text-secondary)', maxWidth: '46ch', margin: '0 auto 20px' }}>
                Complete any lesson in your active course to unlock its key phrases for spaced
                repetition.
              </p>
              <Link to="/learn" className="btn btn-primary">
                Go to Lessons
              </Link>
            </>
          ) : (
            <>
              <span
                className="badge badge-standard"
                style={{ marginBottom: '12px', display: 'inline-flex' }}
              >
                <CheckCircle2 size={14} aria-hidden="true" />
                All Caught Up
              </span>
              <h2 style={{ fontSize: '1.35rem', marginBottom: '8px' }}>
                Great work! No cards due right now.
              </h2>
              <p style={{ color: 'var(--text-secondary)', maxWidth: '46ch', margin: '0 auto 20px' }}>
                You have {totalEnrolled} phrases scheduled in your active course deck. Come back
                later or explore the Phrase Reference.
              </p>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
                <Link to="/learn" className="btn btn-primary">
                  Continue Learning
                </Link>
                <Link to="/reference" className="btn btn-secondary">
                  Browse Reference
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
              gap: '10px',
              marginBottom: '18px',
              flexWrap: 'wrap',
            }}
          >
            <RegisterBadge register={currentVocab.register} />
            <span className="badge badge-neutral">
              <RefreshCw size={13} aria-hidden="true" />
              {dueItems.length} due
            </span>
          </div>

          <div style={{ textAlign: 'center', padding: '18px 8px 24px' }}>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
              Recall the meaning and register:
            </p>
            <h2 style={{ fontSize: '2rem', marginBottom: '14px' }}>{currentVocab.lemma}</h2>
            <AudioButton
              text={currentVocab.audioText}
              lang={currentVocab.audioLang}
              showSlow
              compact
              label="Preview Audio"
            />
          </div>

          {!revealed ? (
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '8px' }}>
              <button
                type="button"
                id="reveal-review-btn"
                className="btn btn-primary btn-lg"
                onClick={() => setRevealed(true)}
              >
                <Eye size={18} aria-hidden="true" />
                <span>Show Answer &amp; Register Notes</span>
              </button>
            </div>
          ) : (
            <div className="animate-rise">
              <div
                style={{
                  padding: '18px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-subtle)',
                  marginBottom: '20px',
                  display: 'grid',
                  gap: '10px',
                }}
              >
                <div>
                  <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                    MEANING
                  </span>
                  <p style={{ fontSize: '1.2rem', fontWeight: 700 }}>{currentVocab.meaning}</p>
                </div>
                <div style={{ display: 'grid', gap: '4px', fontSize: '0.9rem' }}>
                  <div>
                    <strong>Standard:</strong> {currentVocab.standardForm}
                  </div>
                  <div>
                    <strong>Conversational:</strong> {currentVocab.conversationalForms.join(' · ')}
                  </div>
                  <div>
                    <strong>Example:</strong> {currentVocab.exampleSentence} —{' '}
                    <em>{currentVocab.exampleTranslation}</em>
                  </div>
                  {currentVocab.malayVsIndonesianNote && (
                    <div style={{ color: 'var(--accent-hibiscus-ink)', fontWeight: 500 }}>
                      Malaysia vs Indonesia: {currentVocab.malayVsIndonesianNote}
                    </div>
                  )}
                </div>
              </div>

              <p
                style={{
                  textAlign: 'center',
                  fontSize: '0.86rem',
                  color: 'var(--text-secondary)',
                  marginBottom: '12px',
                }}
              >
                How well did you recall this?
              </p>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
                  gap: '10px',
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
