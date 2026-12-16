import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AudioButton } from '../components/AudioButton';
import { RegisterBadge } from '../components/RegisterBadge';
import { VocabIllustration } from '../components/VocabIllustration';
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
          flexDirection: 'column',
          gap: '12px',
          marginBottom: '16px',
        }}
      >
        <div>
          <h1 style={{ fontSize: 'clamp(1.45rem, 4.8vw, 1.85rem)', marginBottom: '4px' }}>
            Phrasebook &amp; Register Guide
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', maxWidth: '60ch' }}>
            Compare <strong>Standard (DBP)</strong> and <strong>Everyday</strong> Malaysian forms
            side by side with practical usage tips.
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
          marginBottom: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        <div
          style={{
            position: 'relative',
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
            placeholder="Search phrase or meaning..."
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
                    : 'Everyday'}
            </button>
          ))}
        </div>
      </div>

      {/* Vocabulary Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '14px',
        }}
      >
        {filtered.map((item) => (
          <article
            key={item.id}
            className="card card-padded"
            style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}
          >
            <div>
              <RegisterBadge register={item.register} />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
              <div>
                <h2 style={{ fontSize: '1.22rem', marginBottom: '2px' }}>{item.lemma}</h2>
                <p style={{ color: 'var(--text-secondary)', fontWeight: 600, fontSize: '0.94rem' }}>
                  {item.meaning}
                </p>
              </div>
              {item.illustrationId && <VocabIllustration illustrationId={item.illustrationId} size={48} />}
            </div>

            <div
              style={{
                padding: '11px 12px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-subtle)',
                fontSize: '0.86rem',
                display: 'grid',
                gap: '5px',
              }}
            >
              <div>
                <strong style={{ color: 'var(--reg-standard-ink)' }}>Standard:</strong>{' '}
                {item.standardForm}
              </div>
              <div>
                <strong style={{ color: 'var(--reg-conv-ink)' }}>Everyday:</strong>{' '}
                {item.conversationalForms.join(' · ')}
              </div>
              <div>
                <strong>Example:</strong> {item.exampleSentence}{' '}
                <span style={{ color: 'var(--text-secondary)' }}>({item.exampleTranslation})</span>
              </div>
            </div>

            {item.usageTip && (
              <p
                style={{
                  fontSize: '0.83rem',
                  color: 'var(--text-secondary)',
                  padding: '8px 10px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <strong>Usage tip:</strong> {item.usageTip}
              </p>
            )}

            <div style={{ marginTop: 'auto', paddingTop: '4px' }}>
              <AudioButton
                audioId={item.audioId}
                text={item.audioText}
                lang={item.audioLang}
                showSlow
                compact
                label="Listen"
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
