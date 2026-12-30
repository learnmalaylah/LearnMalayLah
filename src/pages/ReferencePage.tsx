import {
  ArrowRight,
  BookMarked,
  ChevronDown,
  ChevronUp,
  Compass,
  Download,
  FolderPlus,
  Heart,
  Layers,
  RotateCw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AudioButton } from '../components/AudioButton';
import { RegisterBadge } from '../components/RegisterBadge';
import { RimauMascot } from '../components/RimauMascot';
import { VocabIllustration } from '../components/VocabIllustration';
import { useAppState } from '../context/AppStateContext';
import { inferIllustrationIdForVocab } from '../curriculum/illustrations';
import type { VocabularyEntry } from '../curriculum/types';
import { getUnlockedVocabularyCollection } from '../engine/vocabulary';

type FilterMode = 'all' | 'favourites' | 'difficult' | 'standard' | 'conversational' | `col:${string}`;

function escapeCsvCell(value: string): string {
  const safe = value.replace(/"/g, '""');
  return /[",\n\r]/.test(safe) ? `"${safe}"` : safe;
}

/**
 * Personal Vocabulary Notebook ("My Vocabulary"):
 * Displays words unlocked by completing lessons in the active course, extended with:
 * - Saved/favourite words & personal collections
 * - Search, difficulty, register, and collection filters
 * - Illustrated flashcards with normal & slow audio
 * - Direct link to practise difficult words in Smart Review (reuses SM-2)
 * - Safe JSON / CSV export of the learner's own vocabulary
 */
export function ReferencePage() {
  const {
    state,
    toggleFavouriteVocab,
    createVocabCollection,
    toggleVocabInCollection,
    deleteVocabCollection,
  } = useAppState();
  const isMsUi = state.profile.activeCourse === 'ms-to-en';
  const [query, setQuery] = useState('');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [newCollectionName, setNewCollectionName] = useState('');
  const [showCollectionsPanel, setShowCollectionsPanel] = useState(false);
  const [flashcardMode, setFlashcardMode] = useState(false);
  const [flashcardIndex, setFlashcardIndex] = useState(0);
  const [flashcardFlipped, setFlashcardFlipped] = useState(false);

  const collection = useMemo(
    () => getUnlockedVocabularyCollection(state.profile.activeCourse, state.progress.lessons),
    [state.profile.activeCourse, state.progress.lessons],
  );

  const favouriteSet = useMemo(
    () => new Set(state.progress.favouriteVocabIds ?? []),
    [state.progress.favouriteVocabIds],
  );

  const difficultSet = useMemo(() => {
    const ids = new Set<string>(state.progress.recentMistakeVocabIds ?? []);
    for (const m of state.progress.mistakeHistory ?? []) {
      if (m.vocabId) ids.add(m.vocabId);
    }
    for (const [itemId, rec] of Object.entries(state.progress.reviewItems)) {
      if (rec.lastResult === 'again' || rec.lastResult === 'hard' || rec.ease < 2.2) {
        ids.add(itemId);
      }
    }
    return ids;
  }, [state.progress.recentMistakeVocabIds, state.progress.mistakeHistory, state.progress.reviewItems]);

  const personalCollections = useMemo(
    () => state.progress.vocabCollections ?? [],
    [state.progress.vocabCollections],
  );

  const activeCollectionIds = useMemo(() => {
    if (!filterMode.startsWith('col:')) return null;
    const colId = filterMode.slice(4);
    const found = personalCollections.find((c) => c.id === colId);
    return new Set(found?.vocabIds ?? []);
  }, [filterMode, personalCollections]);

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return collection.groups
      .map((group) => ({
        ...group,
        entries: group.entries.filter(({ item }) => {
          if (filterMode === 'favourites' && !favouriteSet.has(item.id)) return false;
          if (filterMode === 'difficult' && !difficultSet.has(item.id)) return false;
          if (filterMode === 'standard' && item.register !== 'standard' && item.register !== 'both') {
            return false;
          }
          if (
            filterMode === 'conversational' &&
            item.register !== 'conversational' &&
            item.register !== 'slang'
          ) {
            return false;
          }
          if (activeCollectionIds && !activeCollectionIds.has(item.id)) return false;

          if (!q) return true;
          return (
            item.lemma.toLowerCase().includes(q) ||
            item.meaning.toLowerCase().includes(q) ||
            item.standardForm.toLowerCase().includes(q) ||
            item.conversationalForms.some((f) => f.toLowerCase().includes(q)) ||
            item.tags.some((t) => t.toLowerCase().includes(q))
          );
        }),
      }))
      .filter((group) => group.entries.length > 0);
  }, [collection.groups, query, filterMode, favouriteSet, difficultSet, activeCollectionIds]);

  const flatFilteredItems: VocabularyEntry[] = useMemo(
    () => filteredGroups.flatMap((g) => g.entries.map((e) => e.item)),
    [filteredGroups],
  );

  const difficultCount = useMemo(() => {
    let count = 0;
    for (const g of collection.groups) {
      for (const e of g.entries) {
        if (difficultSet.has(e.item.id)) count += 1;
      }
    }
    return count;
  }, [collection.groups, difficultSet]);

  const progressPct =
    collection.totalCourseWords > 0
      ? Math.round((collection.unlockedCount / collection.totalCourseWords) * 100)
      : 0;

  const handleCreateCollection = (e: React.FormEvent) => {
    e.preventDefault();
    const createdId = createVocabCollection(newCollectionName);
    if (createdId) {
      setNewCollectionName('');
    }
  };

  const handleExport = (format: 'json' | 'csv') => {
    const itemsToExport = flatFilteredItems;
    const dateStamp = new Date().toISOString().slice(0, 10);

    if (format === 'json') {
      const payload = {
        exportedAt: new Date().toISOString(),
        courseId: state.profile.activeCourse,
        wordCount: itemsToExport.length,
        words: itemsToExport.map((w) => ({
          id: w.id,
          lemma: w.lemma,
          meaning: w.meaning,
          register: w.register,
          standardForm: w.standardForm,
          conversationalForms: w.conversationalForms,
          exampleSentence: w.exampleSentence,
          exampleTranslation: w.exampleTranslation,
          favourite: favouriteSet.has(w.id),
        })),
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `learnmalaylah-vocabulary-${dateStamp}.json`;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }

    const header = ['Word', 'Meaning', 'Register', 'Standard', 'Everyday', 'Example', 'Example Translation', 'Favourite'];
    const rows = itemsToExport.map((w) => [
      escapeCsvCell(w.lemma),
      escapeCsvCell(w.meaning),
      escapeCsvCell(w.register),
      escapeCsvCell(w.standardForm),
      escapeCsvCell(w.conversationalForms.join(' / ')),
      escapeCsvCell(w.exampleSentence),
      escapeCsvCell(w.exampleTranslation),
      favouriteSet.has(w.id) ? 'Yes' : 'No',
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `learnmalaylah-vocabulary-${dateStamp}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeFlashcard =
    flatFilteredItems.length > 0 ? flatFilteredItems[flashcardIndex % flatFilteredItems.length] : null;
  const activeFlashcardIllustration = activeFlashcard
    ? activeFlashcard.illustrationId ??
      inferIllustrationIdForVocab(activeFlashcard.lemma, activeFlashcard.meaning)
    : undefined;

  return (
    <div className="container-narrow animate-rise" style={{ display: 'grid', gap: '16px', paddingBottom: '28px' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: 'clamp(1.45rem, 4.8vw, 1.8rem)', marginBottom: '4px' }}>
            {isMsUi ? 'Buku Nota Kosa Kata' : 'Personal Vocabulary Notebook'}
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: 0 }}>
            {isMsUi
              ? 'Perkataan yang dibuka, kegemaran, koleksi peribadi, kad imbas, dan eksport luar talian.'
              : 'Your unlocked words, favourites, custom collections, illustrated flashcards, and offline export.'}
          </p>
        </div>
        <Link to="/phrasebook" className="btn btn-secondary btn-sm" style={{ minHeight: '42px' }}>
          <Compass size={16} aria-hidden="true" />
          <span>{isMsUi ? 'Buku Frasa & Budaya' : 'Travel Phrasebook'}</span>
        </Link>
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

        {/* Notebook Quick Actions */}
        {collection.unlockedCount > 0 && (
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', paddingTop: '4px' }}>
            <button
              type="button"
              id="vocab-flashcard-toggle"
              className={`btn btn-sm ${flashcardMode ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => {
                setFlashcardMode((v) => !v);
                setFlashcardIndex(0);
                setFlashcardFlipped(false);
              }}
              style={{ minHeight: '40px' }}
            >
              <Layers size={15} aria-hidden="true" />
              <span>{flashcardMode ? (isMsUi ? 'Tutup Kad Imbas' : 'List View') : (isMsUi ? 'Kad Imbas Bergambar' : 'Illustrated Flashcards')}</span>
            </button>

            <Link
              to="/review"
              id="vocab-practise-difficult-cta"
              className="btn btn-secondary btn-sm"
              style={{ minHeight: '40px' }}
            >
              <Sparkles size={15} aria-hidden="true" />
              <span>
                {isMsUi ? 'Latih Perkataan Sukar' : 'Practise Difficult Words'}
                {difficultCount > 0 ? ` (${difficultCount})` : ''}
              </span>
            </Link>

            <button
              type="button"
              id="vocab-collections-toggle"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowCollectionsPanel((v) => !v)}
              style={{ minHeight: '40px' }}
            >
              <FolderPlus size={15} aria-hidden="true" />
              <span>
                {isMsUi ? 'Koleksi' : 'Collections'} ({personalCollections.length})
              </span>
            </button>

            <button
              type="button"
              id="vocab-export-csv"
              className="btn btn-ghost btn-sm"
              onClick={() => handleExport('csv')}
              disabled={flatFilteredItems.length === 0}
              style={{ minHeight: '40px' }}
            >
              <Download size={15} aria-hidden="true" />
              <span>CSV</span>
            </button>

            <button
              type="button"
              id="vocab-export-json"
              className="btn btn-ghost btn-sm"
              onClick={() => handleExport('json')}
              disabled={flatFilteredItems.length === 0}
              style={{ minHeight: '40px' }}
            >
              <Download size={15} aria-hidden="true" />
              <span>JSON</span>
            </button>
          </div>
        )}
      </section>

      {/* Personal Collections Manager */}
      {showCollectionsPanel && collection.unlockedCount > 0 && (
        <section className="card card-padded animate-rise" style={{ display: 'grid', gap: '10px' }}>
          <h2 style={{ fontSize: '0.96rem', margin: 0 }}>
            {isMsUi ? 'Koleksi Peribadi Saya' : 'My Personal Collections'}
          </h2>
          <form onSubmit={handleCreateCollection} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <label htmlFor="new-vocab-collection-input" className="sr-only">
              {isMsUi ? 'Nama koleksi baru' : 'New collection name'}
            </label>
            <input
              id="new-vocab-collection-input"
              type="text"
              value={newCollectionName}
              onChange={(e) => setNewCollectionName(e.target.value)}
              maxLength={48}
              placeholder={isMsUi ? 'cth. Makanan Mamak, Perjalanan KL...' : 'e.g. Mamak Food, KL Trip...'}
              style={{
                flex: '1 1 180px',
                minHeight: '44px',
                padding: '8px 12px',
                borderRadius: 'var(--radius-sm)',
                border: '1.5px solid var(--border-subtle)',
                background: 'var(--bg-surface)',
              }}
            />
            <button
              type="submit"
              id="create-vocab-collection-btn"
              className="btn btn-primary btn-sm"
              disabled={!newCollectionName.trim()}
              style={{ minHeight: '44px' }}
            >
              {isMsUi ? 'Cipta Koleksi' : 'Create'}
            </button>
          </form>

          {personalCollections.length > 0 && (
            <div style={{ display: 'grid', gap: '6px' }}>
              {personalCollections.map((col) => (
                <div
                  key={col.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                    padding: '8px 10px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-muted)',
                  }}
                >
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setFilterMode(`col:${col.id}`)}
                    style={{ justifyContent: 'flex-start', flex: 1, minHeight: '38px' }}
                  >
                    <strong>{col.name}</strong> ({col.vocabIds.length})
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    aria-label={`Delete collection ${col.name}`}
                    onClick={() => {
                      if (filterMode === `col:${col.id}`) setFilterMode('all');
                      deleteVocabCollection(col.id);
                    }}
                    style={{ minWidth: '40px', minHeight: '40px', color: 'var(--error)' }}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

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
                ? 'Tamatkan pelajaran pertama anda untuk membuka kunci perkataan, kad imbas, dan koleksi peribadi. Anda juga boleh meneroka Buku Frasa Perjalanan sekarang.'
                : 'Complete your first lesson to unlock words, illustrated flashcards, and personal collections. You can also explore the Offline Travel Phrasebook right away.'}
            </p>
          </div>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/learn" className="btn btn-primary btn-lg" id="vocab-empty-start-cta">
              <span>{isMsUi ? 'Mula Belajar' : 'Start Learning'}</span>
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link to="/phrasebook" className="btn btn-secondary btn-lg">
              <Compass size={18} aria-hidden="true" />
              <span>{isMsUi ? 'Buku Frasa Perjalanan' : 'Travel Phrasebook'}</span>
            </Link>
          </div>
        </section>
      ) : (
        <>
          {/* Search Unlocked Vocabulary */}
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

          {/* Filter Chips */}
          <div role="group" aria-label="Vocabulary filters" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn btn-sm ${filterMode === 'all' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilterMode('all')}
              style={{ minHeight: '40px' }}
            >
              {isMsUi ? 'Semua' : 'All'} ({collection.unlockedCount})
            </button>
            <button
              type="button"
              id="vocab-filter-favourites"
              className={`btn btn-sm ${filterMode === 'favourites' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilterMode('favourites')}
              style={{ minHeight: '40px' }}
            >
              <Heart size={14} aria-hidden="true" />
              <span>
                {isMsUi ? 'Kegemaran' : 'Saved'} ({favouriteSet.size})
              </span>
            </button>
            <button
              type="button"
              id="vocab-filter-difficult"
              className={`btn btn-sm ${filterMode === 'difficult' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilterMode('difficult')}
              style={{ minHeight: '40px' }}
            >
              {isMsUi ? 'Sukar' : 'Difficult'} ({difficultCount})
            </button>
            <button
              type="button"
              className={`btn btn-sm ${filterMode === 'standard' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilterMode('standard')}
              style={{ minHeight: '40px' }}
            >
              {isMsUi ? 'Standard' : 'Standard'}
            </button>
            <button
              type="button"
              className={`btn btn-sm ${filterMode === 'conversational' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilterMode('conversational')}
              style={{ minHeight: '40px' }}
            >
              {isMsUi ? 'Harian' : 'Everyday'}
            </button>
            {personalCollections.map((col) => (
              <button
                key={col.id}
                type="button"
                className={`btn btn-sm ${filterMode === `col:${col.id}` ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setFilterMode(`col:${col.id}`)}
                style={{ minHeight: '40px' }}
              >
                {col.name} ({col.vocabIds.length})
              </button>
            ))}
          </div>

          {/* Illustrated Flashcards View */}
          {flashcardMode && activeFlashcard ? (
            <section className="card-elevated card-padded animate-rise" style={{ display: 'grid', gap: '14px', textAlign: 'center' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="badge badge-neutral">
                  {(flashcardIndex % flatFilteredItems.length) + 1} / {flatFilteredItems.length}
                </span>
                <RegisterBadge register={activeFlashcard.register} />
              </div>

              {activeFlashcardIllustration && (
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  <VocabIllustration illustrationId={activeFlashcardIllustration} size={84} />
                </div>
              )}

              <div style={{ display: 'grid', gap: '6px', minHeight: '76px', alignContent: 'center' }}>
                <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>{activeFlashcard.lemma}</div>
                {flashcardFlipped ? (
                  <div className="animate-rise" style={{ display: 'grid', gap: '4px' }}>
                    <div style={{ fontSize: '1.08rem', fontWeight: 700, color: 'var(--brand-primary-ink)' }}>
                      {activeFlashcard.meaning}
                    </div>
                    <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                      “{activeFlashcard.exampleSentence}” — {activeFlashcard.exampleTranslation}
                    </div>
                  </div>
                ) : (
                  <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                    {isMsUi ? 'Ketik untuk lihat makna & contoh' : 'Tap Reveal to check meaning & example'}
                  </p>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <AudioButton
                  audioId={activeFlashcard.audioId}
                  text={activeFlashcard.audioText}
                  lang={activeFlashcard.audioLang}
                  showSlow
                  label={isMsUi ? 'Dengar' : 'Listen'}
                />
                <button
                  type="button"
                  id="vocab-flashcard-flip"
                  className="btn btn-secondary"
                  onClick={() => setFlashcardFlipped((f) => !f)}
                  style={{ minHeight: '44px' }}
                >
                  <RotateCw size={16} aria-hidden="true" />
                  <span>{flashcardFlipped ? (isMsUi ? 'Sembunyi' : 'Hide') : (isMsUi ? 'Dedah Makna' : 'Reveal Meaning')}</span>
                </button>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setFlashcardFlipped(false);
                    setFlashcardIndex((i) => (i - 1 + flatFilteredItems.length) % flatFilteredItems.length);
                  }}
                >
                  {isMsUi ? 'Sebelum' : 'Previous'}
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    setFlashcardFlipped(false);
                    setFlashcardIndex((i) => (i + 1) % flatFilteredItems.length);
                  }}
                >
                  {isMsUi ? 'Seterusnya' : 'Next Card'}
                </button>
              </div>
            </section>
          ) : filteredGroups.length === 0 ? (
            <div className="card card-padded" style={{ textAlign: 'center' }}>
              <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
                {query
                  ? isMsUi
                    ? `Tiada perkataan yang dibuka sepadan dengan “${query}”.`
                    : `No unlocked words match “${query}”.`
                  : isMsUi
                    ? 'Tiada perkataan dalam penapis ini lagi.'
                    : 'No words in this filter yet.'}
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
                      const isFav = favouriteSet.has(item.id);
                      const resolvedIllustration =
                        item.illustrationId ?? inferIllustrationIdForVocab(item.lemma, item.meaning);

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

                            <div className="vocab-row-audio" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                aria-label={isFav ? `Remove ${item.lemma} from saved words` : `Save ${item.lemma}`}
                                aria-pressed={isFav}
                                onClick={() => toggleFavouriteVocab(item.id)}
                                style={{
                                  minWidth: '44px',
                                  minHeight: '44px',
                                  padding: '0 8px',
                                  color: isFav ? 'var(--error)' : 'var(--text-muted)',
                                }}
                              >
                                <Heart size={17} fill={isFav ? 'currentColor' : 'none'} aria-hidden="true" />
                              </button>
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
                                {resolvedIllustration && (
                                  <VocabIllustration illustrationId={resolvedIllustration} size={46} />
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
                                  {item.conversationalForms.length > 0
                                    ? item.conversationalForms.join(' / ')
                                    : item.standardForm}
                                </div>
                              </div>

                              <div
                                style={{
                                  padding: '10px 12px',
                                  borderRadius: 'var(--radius-sm)',
                                  background: 'var(--bg-muted)',
                                  fontSize: '0.88rem',
                                }}
                              >
                                <div style={{ fontWeight: 700 }}>{item.exampleSentence}</div>
                                <div style={{ color: 'var(--text-secondary)', marginTop: '2px' }}>
                                  {item.exampleTranslation}
                                </div>
                              </div>

                              {item.usageTip && (
                                <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: 0 }}>
                                  {item.usageTip}
                                </p>
                              )}

                              {personalCollections.length > 0 && (
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                                    {isMsUi ? 'Koleksi:' : 'Collections:'}
                                  </span>
                                  {personalCollections.map((col) => {
                                    const inCol = col.vocabIds.includes(item.id);
                                    return (
                                      <button
                                        key={col.id}
                                        type="button"
                                        className={`btn btn-sm ${inCol ? 'btn-primary' : 'btn-secondary'}`}
                                        onClick={() => toggleVocabInCollection(col.id, item.id)}
                                        style={{ minHeight: '34px', padding: '0 10px', fontSize: '0.76rem' }}
                                      >
                                        {inCol ? '✓ ' : '+ '}
                                        {col.name}
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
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
