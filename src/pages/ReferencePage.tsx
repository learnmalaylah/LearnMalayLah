import { ArrowRight, BookMarked, ChevronDown, ChevronUp, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AudioButton } from '../components/AudioButton';
import { RegisterBadge } from '../components/RegisterBadge';
import { RimauMascot } from '../components/RimauMascot';
import { VocabIllustration } from '../components/VocabIllustration';
import { useAppState } from '../context/AppStateContext';
import { getUnlockedVocabularyCollection } from '../engine/vocabulary';

/**
 * Personal "My Vocabulary" collection (replaces the unrestricted Reference dictionary).
 * Only displays words unlocked by completing their associated lessons in the active course.
 */
export function ReferencePage() {
  const { state } = useAppState();
  const isMsUi = state.profile.activeCourse === 'ms-to-en';
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const collection = useMemo(
    () => getUnlockedVocabularyCollection(state.profile.activeCourse, state.progress.lessons),
    [state.profile.activeCourse, state.progress.lessons],
  );

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return collection.groups
      .map((group) => ({
        ...group,
        entries: group.entries.filter(({ item }) => {
          if (!q) return true;
          return (
            item.lemma.toLowerCase().includes(q) ||
            item.meaning.toLowerCase().includes(q) ||
            item.standardForm.toLowerCase().includes(q) ||
            item.conversationalForms.some((f) => f.toLowerCase().includes(q))
          );
        }),
      }))
      .filter((group) => group.entries.length > 0);
  }, [collection.groups, query]);

  const progressPct =
    collection.totalCourseWords > 0
      ? Math.round((collection.unlockedCount / collection.totalCourseWords) * 100)
      : 0;

  return (
    <div className="container-narrow animate-rise" style={{ display: 'grid', gap: '16px' }}>
      <div>
        <h1 style={{ fontSize: 'clamp(1.45rem, 4.8vw, 1.8rem)', marginBottom: '4px' }}>
          {isMsUi ? 'Kosa Kata Saya' : 'My Vocabulary'}
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          {isMsUi
            ? 'Perkataan yang anda kumpulkan selepas menamatkan pelajaran.'
            : 'Words and phrases you unlock as you complete lessons.'}
        </p>
      </div>

      {/* Collection Progress */}
      <section className="card card-padded" style={{ display: 'grid', gap: '10px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            flexWrap: 'wrap',
          }}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              fontWeight: 700,
              fontSize: '0.96rem',
            }}
          >
            <BookMarked size={18} aria-hidden="true" style={{ color: 'var(--brand-primary-ink)' }} />
            <span>
              {collection.unlockedCount} / {collection.totalCourseWords}{' '}
              {isMsUi ? 'perkataan dikumpul' : 'words collected'}
            </span>
          </span>
          <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
            {progressPct}%
          </span>
        </div>
        <div
          className="progress-track"
          style={{ height: '8px' }}
          aria-label={`Vocabulary collection ${progressPct}% complete`}
        >
          <div className="progress-fill" style={{ width: `${progressPct}%` }} />
        </div>
      </section>

      {collection.unlockedCount === 0 ? (
        <section
          className="card-elevated card-padded"
          style={{ textAlign: 'center', padding: '28px 18px', display: 'grid', gap: '14px' }}
        >
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <RimauMascot size="md" mood="waving" priority />
          </div>
          <div style={{ display: 'grid', gap: '6px' }}>
            <h2 style={{ fontSize: '1.25rem' }}>
              {isMsUi ? 'Koleksi kosa kata anda sedia bermula' : 'Your word collection starts here'}
            </h2>
            <p
              style={{
                color: 'var(--text-secondary)',
                fontSize: '0.92rem',
                maxWidth: '42ch',
                margin: '0 auto',
              }}
            >
              {isMsUi
                ? 'Tamatkan pelajaran pertama anda untuk membuka kunci dan mengumpul perkataan baru di sini.'
                : 'Complete your first lesson to unlock words here with audio, examples, and everyday tips.'}
            </p>
          </div>
          <div>
            <Link to="/learn" className="btn btn-primary btn-lg" id="vocab-empty-start-cta">
              <span>{isMsUi ? 'Mula Belajar' : 'Start Learning'}</span>
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>
        </section>
      ) : (
        <>
          {/* Search Unlocked Vocabulary Only */}
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <Search
              size={18}
              aria-hidden="true"
              style={{ position: 'absolute', left: '14px', color: 'var(--text-muted)' }}
            />
            <label htmlFor="vocabulary-search" className="sr-only">
              {isMsUi ? 'Cari kosa kata yang dibuka' : 'Search unlocked vocabulary'}
            </label>
            <input
              id="vocabulary-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isMsUi ? 'Cari perkataan anda...' : 'Search your unlocked words...'}
              style={{
                width: '100%',
                minHeight: '46px',
                padding: '10px 14px 10px 42px',
                borderRadius: 'var(--radius-pill)',
                border: '1.5px solid var(--border-subtle)',
                background: 'var(--bg-surface)',
              }}
            />
          </div>

          {filteredGroups.length === 0 ? (
            <div className="card card-padded" style={{ textAlign: 'center' }}>
              <p style={{ color: 'var(--text-secondary)' }}>
                {isMsUi
                  ? `Tiada perkataan yang dibuka sepadan dengan “${query}”.`
                  : `No unlocked words match “${query}”.`}
              </p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '18px' }}>
              {filteredGroups.map((group) => (
                <section key={group.unitId} style={{ display: 'grid', gap: '10px' }}>
                  <h2
                    style={{
                      fontSize: '0.92rem',
                      fontWeight: 700,
                      color: 'var(--text-secondary)',
                      paddingLeft: '4px',
                    }}
                  >
                    Unit {group.unitOrder} · {group.unitTitle}
                  </h2>

                  <div style={{ display: 'grid', gap: '10px' }}>
                    {group.entries.map(({ item, lessonOrder, lessonTitle }) => {
                      const isExpanded = expandedId === item.id;
                      return (
                        <article key={item.id} className="card vocab-row-card">
                          <div className="vocab-row-main">
                            <button
                              type="button"
                              className="vocab-row-trigger"
                              aria-expanded={isExpanded}
                              onClick={() => setExpandedId(isExpanded ? null : item.id)}
                            >
                              <div style={{ textAlign: 'left', minWidth: 0 }}>
                                <div className="vocab-row-lemma">{item.lemma}</div>
                                <div className="vocab-row-meaning">{item.meaning}</div>
                              </div>
                              <span className="vocab-row-chevron" aria-hidden="true">
                                {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                              </span>
                            </button>

                            <div className="vocab-row-audio">
                              <AudioButton
                                audioId={item.audioId}
                                text={item.audioText}
                                lang={item.audioLang}
                                showSlow
                                compact
                                label={isMsUi ? 'Dengar' : 'Listen'}
                              />
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="vocab-row-details animate-rise">
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  gap: '10px',
                                  flexWrap: 'wrap',
                                }}
                              >
                                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                  <RegisterBadge register={item.register} />
                                  <span className="badge badge-neutral">
                                    {isMsUi ? 'Pelajaran' : 'Lesson'} {lessonOrder} · {lessonTitle}
                                  </span>
                                </div>
                                {item.illustrationId && (
                                  <VocabIllustration illustrationId={item.illustrationId} size={46} />
                                )}
                              </div>

                              <div className="vocab-detail-grid">
                                <div>
                                  <strong style={{ color: 'var(--reg-standard-ink)' }}>
                                    {isMsUi ? 'Rasmi / Standard:' : 'Standard:'}
                                  </strong>{' '}
                                  {item.standardForm}
                                </div>
                                <div>
                                  <strong style={{ color: 'var(--reg-conv-ink)' }}>
                                    {isMsUi ? 'Harian:' : 'Everyday:'}
                                  </strong>{' '}
                                  {item.conversationalForms.join(' · ')}
                                </div>
                                <div>
                                  <strong>{isMsUi ? 'Contoh:' : 'Example:'}</strong>{' '}
                                  {item.exampleSentence}{' '}
                                  <span style={{ color: 'var(--text-secondary)' }}>
                                    ({item.exampleTranslation})
                                  </span>
                                </div>
                                {item.usageTip && (
                                  <div style={{ color: 'var(--text-secondary)' }}>
                                    <strong>{isMsUi ? 'Tip:' : 'Tip:'}</strong> {item.usageTip}
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
