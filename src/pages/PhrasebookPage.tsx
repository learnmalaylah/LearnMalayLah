import {
  ArrowLeft,
  CheckCircle2,
  Compass,
  Download,
  Heart,
  Info,
  Search,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AudioButton } from '../components/AudioButton';
import { RegisterBadge } from '../components/RegisterBadge';
import { VocabIllustration } from '../components/VocabIllustration';
import { useAppState } from '../context/AppStateContext';
import { STATIC_AUDIO_MANIFEST } from '../curriculum/audioManifest';
import { MALAYSIAN_CULTURE_CARDS } from '../curriculum/cultureCards';
import {
  PHRASEBOOK_CATEGORIES,
  TRAVEL_PHRASES,
  type PhrasebookCategoryId,
} from '../curriculum/travelPhrasebook';
import { AUDIO_CACHE_NAME } from '../engine/offlineAssets';

type CompanionTab = 'phrasebook' | 'culture';

export function PhrasebookPage({ initialTab = 'phrasebook' }: { initialTab?: CompanionTab }) {
  const { state, toggleFavouritePhrase } = useAppState();
  const [searchParams, setSearchParams] = useSearchParams();
  const isMsUi = state.profile.activeCourse === 'ms-to-en';

  const tabParam = searchParams.get('tab');
  const activeTab: CompanionTab =
    tabParam === 'culture' || tabParam === 'phrasebook' ? tabParam : initialTab;

  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<PhrasebookCategoryId | 'all' | 'favourites'>('all');
  const [offlineState, setOfflineState] = useState<'idle' | 'downloading' | 'ready' | 'unsupported' | 'error'>(
    () => (typeof window === 'undefined' || !('caches' in window) ? 'unsupported' : 'idle'),
  );
  const [offlineProgress, setOfflineProgress] = useState<{ done: number; total: number }>({ done: 0, total: 0 });
  const [offlineMessage, setOfflineMessage] = useState<string | null>(null);

  const favouriteIds = useMemo(
    () => new Set(state.progress.favouritePhraseIds ?? []),
    [state.progress.favouritePhraseIds],
  );

  // Collect unique bundled audio URLs referenced by the phrasebook + culture cards
  const phrasebookAudioUrls = useMemo(() => {
    const urls = new Set<string>();
    const addId = (audioId?: string) => {
      if (!audioId) return;
      const entry = STATIC_AUDIO_MANIFEST[audioId];
      if (entry?.src) urls.add(entry.src.replace(/^\.\//, '/'));
    };
    TRAVEL_PHRASES.forEach((p) => addId(p.audioId));
    MALAYSIAN_CULTURE_CARDS.forEach((c) => c.phrases.forEach((p) => addId(p.audioId)));
    return Array.from(urls);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !('caches' in window)) return;
    let cancelled = false;
    void (async () => {
      try {
        const cache = await window.caches.open(AUDIO_CACHE_NAME);
        let hits = 0;
        for (const url of phrasebookAudioUrls) {
          const match = await cache.match(url);
          if (match) hits += 1;
        }
        if (!cancelled && hits > 0 && hits >= phrasebookAudioUrls.length) {
          setOfflineState('ready');
          setOfflineProgress({ done: hits, total: phrasebookAudioUrls.length });
        }
      } catch {
        // Non-fatal in private browsing or restricted environments
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [phrasebookAudioUrls]);

  const handleDownloadOffline = async () => {
    if (typeof window === 'undefined' || !('caches' in window)) {
      setOfflineState('unsupported');
      setOfflineMessage(
        isMsUi
          ? 'Pelayar ini tidak menyokong simpanan cache luar talian. Teks buku frasa masih boleh dibaca apabila halaman dimuatkan.'
          : 'This browser does not support offline Cache Storage. Phrase text still works once loaded.',
      );
      return;
    }
    setOfflineState('downloading');
    setOfflineMessage(null);
    setOfflineProgress({ done: 0, total: phrasebookAudioUrls.length });

    try {
      const cache = await window.caches.open(AUDIO_CACHE_NAME);
      let done = 0;
      let failed = 0;
      for (const url of phrasebookAudioUrls) {
        try {
          const existing = await cache.match(url);
          if (!existing) {
            const resp = await fetch(url);
            if (resp.ok) {
              await cache.put(url, resp.clone());
            } else {
              failed += 1;
            }
          }
        } catch {
          failed += 1;
        }
        done += 1;
        setOfflineProgress({ done, total: phrasebookAudioUrls.length });
      }
      if (failed === 0) {
        setOfflineState('ready');
        setOfflineMessage(
          isMsUi
            ? `${done} klip audio buku frasa sedia untuk kegunaan luar talian pada peranti ini.`
            : `${done} bundled phrasebook audio clips are cached on this device for offline travel.`,
        );
      } else {
        setOfflineState('error');
        setOfflineMessage(
          isMsUi
            ? `${done - failed} daripada ${done} klip berjaya disimpan. Cuba lagi apabila sambungan stabil.`
            : `Saved ${done - failed} of ${done} clips. Retry when you have a stable connection.`,
        );
      }
    } catch {
      setOfflineState('error');
      setOfflineMessage(
        isMsUi
          ? 'Simpanan luar talian tidak dapat dilengkapkan buat masa ini.'
          : 'Offline download could not be completed right now.',
      );
    }
  };

  const filteredPhrases = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TRAVEL_PHRASES.filter((phrase) => {
      if (selectedCategory === 'favourites' && !favouriteIds.has(phrase.id)) return false;
      if (
        selectedCategory !== 'all' &&
        selectedCategory !== 'favourites' &&
        phrase.category !== selectedCategory
      ) {
        return false;
      }
      if (!q) return true;
      return (
        phrase.malay.toLowerCase().includes(q) ||
        phrase.english.toLowerCase().includes(q) ||
        phrase.pronunciationHint.toLowerCase().includes(q) ||
        phrase.usageNote.toLowerCase().includes(q)
      );
    });
  }, [query, selectedCategory, favouriteIds]);

  const setTab = (next: CompanionTab) => {
    setSearchParams({ tab: next }, { replace: true });
  };

  return (
    <div className="container-narrow animate-rise" style={{ paddingBlock: '18px 36px', display: 'grid', gap: '16px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: 'clamp(1.4rem, 4.5vw, 1.8rem)', margin: '0 0 4px' }}>
            {activeTab === 'phrasebook'
              ? isMsUi
                ? 'Buku Frasa Perjalanan Malaysia'
                : 'Malaysia Travel Phrasebook'
              : isMsUi
                ? 'Budaya & Adab Malaysia'
                : 'Malaysian Culture & Etiquette'}
          </h1>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            {activeTab === 'phrasebook'
              ? isMsUi
                ? `${TRAVEL_PHRASES.length} frasa harian bahasa Melayu Malaysia dengan audio normal & perlahan — percuma tanpa akaun.`
                : `${TRAVEL_PHRASES.length} practical Malaysian Malay phrases with normal & slow audio — free to use without an account.`
              : isMsUi
                ? 'Panduan ringkas budaya, perayaan, dan adab sopan masyarakat berbilang kaum di Malaysia.'
                : 'Short, respectful guides to Malaysian customs, festivals, food, and everyday expressions.'}
          </p>
        </div>
        <Link to="/learn" className="btn btn-secondary btn-sm" style={{ minHeight: '40px' }}>
          <ArrowLeft size={15} aria-hidden="true" />
          <span>{isMsUi ? 'Ke Pelajaran' : 'Back to Learn'}</span>
        </Link>
      </div>

      {/* Tab Switcher */}
      <div
        role="tablist"
        aria-label="Travel and culture companion sections"
        style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}
      >
        <button
          type="button"
          role="tab"
          id="tab-phrasebook"
          aria-selected={activeTab === 'phrasebook'}
          className={`btn ${activeTab === 'phrasebook' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setTab('phrasebook')}
          style={{ minHeight: '44px' }}
        >
          <Compass size={16} aria-hidden="true" />
          <span>
            {isMsUi ? 'Buku Frasa' : 'Phrasebook'} ({TRAVEL_PHRASES.length})
          </span>
        </button>
        <button
          type="button"
          role="tab"
          id="tab-culture"
          aria-selected={activeTab === 'culture'}
          className={`btn ${activeTab === 'culture' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setTab('culture')}
          style={{ minHeight: '44px' }}
        >
          <Sparkles size={16} aria-hidden="true" />
          <span>
            {isMsUi ? 'Budaya & Adab' : 'Culture & Etiquette'} ({MALAYSIAN_CULTURE_CARDS.length})
          </span>
        </button>
      </div>

      {/* Offline Download Banner (Honest & Clear) */}
      <section className="card card-padded" style={{ display: 'grid', gap: '10px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', flex: '1 1 220px' }}>
            <WifiOff
              size={18}
              aria-hidden="true"
              style={{ color: 'var(--brand-primary-ink)', flexShrink: 0, marginTop: '2px' }}
            />
            <div>
              <strong style={{ display: 'block', fontSize: '0.92rem' }}>
                {isMsUi ? 'Sedia untuk Perjalanan Luar Talian' : 'Offline Travel Access'}
              </strong>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                {isMsUi
                  ? `Semua ${TRAVEL_PHRASES.length} frasa teks disimpan bersama aplikasi. Muat turun ${phrasebookAudioUrls.length} klip audio MP3 ke peranti ini untuk main balik tanpa internet.`
                  : `All ${TRAVEL_PHRASES.length} phrases are bundled in the app. Download the ${phrasebookAudioUrls.length} bundled MP3 clips to this device for offline audio playback.`}
              </span>
            </div>
          </div>

          <button
            type="button"
            id="phrasebook-offline-download-btn"
            className="btn btn-secondary btn-sm"
            disabled={offlineState === 'downloading' || offlineState === 'unsupported'}
            onClick={() => void handleDownloadOffline()}
            style={{ minHeight: '44px' }}
          >
            {offlineState === 'ready' ? (
              <>
                <CheckCircle2 size={16} aria-hidden="true" style={{ color: 'var(--brand-primary-ink)' }} />
                <span>{isMsUi ? 'Audio Disimpan' : 'Audio Cached'}</span>
              </>
            ) : offlineState === 'downloading' ? (
              <span>
                {isMsUi ? 'Memuat turun' : 'Downloading'} {offlineProgress.done}/{offlineProgress.total}…
              </span>
            ) : (
              <>
                <Download size={16} aria-hidden="true" />
                <span>{isMsUi ? 'Simpan Audio Luar Talian' : 'Save Audio Offline'}</span>
              </>
            )}
          </button>
        </div>

        {offlineMessage && (
          <div role="status" style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            {offlineMessage}
          </div>
        )}
      </section>

      {activeTab === 'phrasebook' ? (
        <>
          {/* Search Input */}
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <Search
              size={18}
              aria-hidden="true"
              style={{ position: 'absolute', left: '14px', color: 'var(--text-muted)' }}
            />
            <label htmlFor="phrasebook-search" className="sr-only">
              {isMsUi ? 'Cari frasa perjalanan' : 'Search travel phrases'}
            </label>
            <input
              id="phrasebook-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                isMsUi
                  ? 'Cari dalam bahasa Melayu atau Inggeris (cth. teh tarik, tandas, harga)...'
                  : 'Search in Malay or English (e.g. teh tarik, restroom, price)...'
              }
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

          {/* Category Filter Chips */}
          <div
            role="group"
            aria-label="Phrasebook categories"
            style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}
          >
            <button
              type="button"
              className={`btn btn-sm ${selectedCategory === 'all' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setSelectedCategory('all')}
              style={{ minHeight: '40px' }}
            >
              {isMsUi ? 'Semua' : 'All'} ({TRAVEL_PHRASES.length})
            </button>
            <button
              type="button"
              id="phrasebook-filter-favourites"
              className={`btn btn-sm ${selectedCategory === 'favourites' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setSelectedCategory('favourites')}
              style={{ minHeight: '40px' }}
            >
              <Heart size={14} aria-hidden="true" />
              <span>
                {isMsUi ? 'Kegemaran' : 'Favourites'} ({favouriteIds.size})
              </span>
            </button>
            {PHRASEBOOK_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`btn btn-sm ${selectedCategory === cat.id ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setSelectedCategory(cat.id)}
                style={{ minHeight: '40px' }}
              >
                {isMsUi ? cat.labelMs : cat.labelEn}
              </button>
            ))}
          </div>

          {/* Phrase List */}
          {filteredPhrases.length === 0 ? (
            <div className="card card-padded" style={{ textAlign: 'center' }}>
              <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
                {selectedCategory === 'favourites'
                  ? isMsUi
                    ? 'Belum ada frasa kegemaran. Ketik ikon hati untuk menyimpan frasa penting.'
                    : 'No favourite phrases saved yet. Tap the heart button on any phrase to save it for quick access.'
                  : isMsUi
                    ? `Tiada frasa sepadan dengan “${query}”.`
                    : `No phrases match “${query}”.`}
              </p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '10px' }}>
              {filteredPhrases.map((phrase) => {
                const isFav = favouriteIds.has(phrase.id);
                return (
                  <article
                    key={phrase.id}
                    className="card card-padded"
                    style={{ display: 'grid', gap: '8px' }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        gap: '10px',
                      }}
                    >
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                          {phrase.malay}
                        </div>
                        <div style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                          {phrase.english}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '3px' }}>
                          {isMsUi ? 'Sebutan:' : 'Say:'} <em>{phrase.pronunciationHint}</em>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          aria-label={isFav ? `Remove ${phrase.malay} from favourites` : `Save ${phrase.malay} to favourites`}
                          aria-pressed={isFav}
                          onClick={() => toggleFavouritePhrase(phrase.id)}
                          style={{
                            minWidth: '44px',
                            minHeight: '44px',
                            padding: '0 8px',
                            color: isFav ? 'var(--error)' : 'var(--text-muted)',
                          }}
                        >
                          <Heart size={18} fill={isFav ? 'currentColor' : 'none'} aria-hidden="true" />
                        </button>
                        <AudioButton
                          audioId={phrase.audioId}
                          text={phrase.malay}
                          lang="ms-MY"
                          showSlow
                          compact
                          label={isMsUi ? 'Dengar' : 'Listen'}
                        />
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '8px',
                        flexWrap: 'wrap',
                        paddingTop: '6px',
                        borderTop: '1px solid var(--border-subtle)',
                        fontSize: '0.8rem',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <span>{phrase.usageNote}</span>
                      <RegisterBadge register={phrase.register} />
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      ) : (
        /* Culture & Etiquette Cards */
        <div style={{ display: 'grid', gap: '14px' }}>
          {MALAYSIAN_CULTURE_CARDS.map((card) => (
            <article
              key={card.id}
              className="card-elevated card-padded"
              style={{ display: 'grid', gap: '12px' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <VocabIllustration illustrationId={card.illustrationId} size={56} />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <span className="badge badge-neutral" style={{ fontSize: '0.72rem', marginBottom: '4px' }}>
                    {card.regionTag}
                  </span>
                  <h2 style={{ fontSize: '1.12rem', margin: 0 }}>
                    {isMsUi ? card.titleMs : card.titleEn}
                  </h2>
                </div>
              </div>

              <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.55, color: 'var(--text-secondary)' }}>
                {isMsUi ? card.summaryMs : card.summaryEn}
              </p>

              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-muted)',
                  display: 'grid',
                  gap: '6px',
                }}
              >
                <strong style={{ fontSize: '0.82rem', color: 'var(--text-primary)' }}>
                  {isMsUi ? 'Tip Adab & Budaya:' : 'Respectful Etiquette Tips:'}
                </strong>
                <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '0.84rem', color: 'var(--text-secondary)', display: 'grid', gap: '4px' }}>
                  {(isMsUi ? card.etiquetteTipsMs : card.etiquetteTipsEn).map((tip, idx) => (
                    <li key={idx}>{tip}</li>
                  ))}
                </ul>
              </div>

              <div style={{ display: 'grid', gap: '8px' }}>
                <strong style={{ fontSize: '0.82rem', color: 'var(--text-primary)' }}>
                  {isMsUi ? 'Frasa Berkaitan:' : 'Useful Phrases:'}
                </strong>
                {card.phrases.map((p) => (
                  <div
                    key={`${card.id}-${p.malay}`}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                      padding: '8px 10px',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border-subtle)',
                      background: 'var(--bg-surface)',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{p.malay}</div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                        {p.english} · <span>{p.note}</span>
                      </div>
                    </div>
                    <AudioButton
                      audioId={p.audioId}
                      text={p.malay}
                      lang="ms-MY"
                      showSlow
                      compact
                      label={isMsUi ? 'Dengar' : 'Listen'}
                    />
                  </div>
                ))}
              </div>
            </article>
          ))}

          <div
            role="note"
            style={{
              padding: '10px 12px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-muted)',
              fontSize: '0.78rem',
              color: 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '8px',
            }}
          >
            <Info size={15} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>
              {isMsUi
                ? 'Nota budaya dan frasa ini disediakan dengan penuh hormat terhadap kepelbagaian Malaysia dan sedang menunggu semakan pendidik tempatan.'
                : 'These cultural notes and phrases are authored respectfully for Malaysia’s diversity and remain queued for native Malaysian educator review.'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
