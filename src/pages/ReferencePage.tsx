import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AudioButton } from '../components/AudioButton';
import { ProvisionalBadge, RegisterBadge } from '../components/RegisterBadge';
import { useAppState } from '../context/AppStateContext';
import { getAllVocabulary } from '../curriculum';
import type { RegisterType } from '../curriculum/types';

export function ReferencePage() {
  const { state, setActiveCourse } = useAppState();
  const [query, setQuery] = useState('');
  const [registerFilter, setRegisterFilter] = useState<'all' | RegisterType>('all');

  const entries = useMemo(
    () => getAllVocabulary(state.profile.activeCourse),
    [state.profile.activeCourse],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((item) => {
      if (registerFilter !== 'all' && item.register !== registerFilter) return false;
      if (!q) return true;
      return (
        item.lemma.toLowerCase().includes(q) ||
        item.meaning.toLowerCase().includes(q) ||
        item.standardForm.toLowerCase().includes(q) ||
        item.conversationalForms.some((f) => f.toLowerCase().includes(q))
      );
    });
  }, [entries, query, registerFilter]);

  return (
    <div className="container animate-rise">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '14px',
          flexWrap: 'wrap',
          marginBottom: '20px',
        }}
      >
        <div>
          <h1 style={{ fontSize: '1.85rem', marginBottom: '6px' }}>
            Phrasebook &amp; Register Guide
          </h1>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '62ch' }}>
            Compare <strong>Standard (DBP)</strong> and <strong>Everyday Conversational</strong>{' '}
            forms side by side, with Malaysian cultural and Indonesian contrast notes.
          </p>
        </div>

        <div className="course-switcher" role="group" aria-label="Course reference filter">
          <button
            type="button"
            className={`course-switcher-btn ${state.profile.activeCourse === 'en-to-ms' ? 'active' : ''}`}
            onClick={() => setActiveCourse('en-to-ms')}
          >
            English → Malay
          </button>
          <button
            type="button"
            className={`course-switcher-btn ${state.profile.activeCourse === 'ms-to-en' ? 'active' : ''}`}
            onClick={() => setActiveCourse('ms-to-en')}
          >
            Malay → English
          </button>
        </div>
      </div>

      {/* Search & Register Filters */}
      <div
        className="card card-padded"
        style={{
          marginBottom: '20px',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '12px',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div
          style={{
            position: 'relative',
            flex: '1 1 260px',
            display: 'flex',
            alignItems: 'center',
          }}
        >
          <Search
            size={17}
            aria-hidden="true"
            style={{ position: 'absolute', left: '14px', color: 'var(--text-muted)' }}
          />
          <label htmlFor="reference-search" className="sr-only">
            Search phrases
          </label>
          <input
            id="reference-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search phrase, meaning, or everyday form..."
            style={{
              width: '100%',
              minHeight: '44px',
              padding: '10px 14px 10px 40px',
              borderRadius: 'var(--radius-pill)',
              border: '1.5px solid var(--border-subtle)',
              background: 'var(--bg-canvas)',
            }}
          />
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {(['all', 'both', 'standard', 'conversational'] as const).map((reg) => (
            <button
              key={reg}
              type="button"
              className={`btn btn-sm ${registerFilter === reg ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setRegisterFilter(reg)}
            >
              {reg === 'all'
                ? 'All'
                : reg === 'both'
                  ? 'Formal & Everyday'
                  : reg === 'standard'
                    ? 'Standard'
                    : 'Conversational'}
            </button>
          ))}
        </div>
      </div>

      {/* Vocabulary Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
          gap: '16px',
        }}
      >
        {filtered.map((item) => (
          <article
            key={item.id}
            className="card card-padded"
            style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: '8px',
                flexWrap: 'wrap',
              }}
            >
              <RegisterBadge register={item.register} />
              <ProvisionalBadge status={item.reviewStatus} />
            </div>

            <div>
              <h2 style={{ fontSize: '1.28rem', marginBottom: '4px' }}>{item.lemma}</h2>
              <p style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>{item.meaning}</p>
            </div>

            <div
              style={{
                padding: '12px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-subtle)',
                fontSize: '0.88rem',
                display: 'grid',
                gap: '6px',
              }}
            >
              <div>
                <strong style={{ color: 'var(--reg-standard-ink)' }}>Standard:</strong>{' '}
                {item.standardForm}
              </div>
              <div>
                <strong style={{ color: 'var(--reg-conv-ink)' }}>Conversational:</strong>{' '}
                {item.conversationalForms.join(' · ')}
              </div>
              <div>
                <strong>Example:</strong> {item.exampleSentence}{' '}
                <span style={{ color: 'var(--text-secondary)' }}>({item.exampleTranslation})</span>
              </div>
            </div>

            {item.malayVsIndonesianNote && (
              <p
                style={{
                  fontSize: '0.84rem',
                  color: 'var(--accent-hibiscus-ink)',
                  background: 'var(--accent-hibiscus-soft)',
                  padding: '9px 12px',
                  borderRadius: 'var(--radius-sm)',
                }}
              >
                <strong>Malaysia vs Indonesia:</strong> {item.malayVsIndonesianNote}
              </p>
            )}

            <div style={{ marginTop: 'auto', paddingTop: '4px' }}>
              <AudioButton
                text={item.audioText}
                lang={item.audioLang}
                compact
                label="Preview Audio"
              />
            </div>
          </article>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="card card-padded" style={{ textAlign: 'center', marginTop: '12px' }}>
          <p style={{ color: 'var(--text-secondary)' }}>No phrases match “{query}”.</p>
        </div>
      )}
    </div>
  );
}
