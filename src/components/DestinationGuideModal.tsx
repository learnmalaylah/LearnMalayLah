import { Compass, MapPin, Utensils, X } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { getCourse } from '../curriculum';
import type { CourseDirection } from '../curriculum/types';
import {
  getLocalizedWorldCopy,
  type RoadmapSceneId,
  type RoadmapUnitWorld,
} from '../engine/roadmapWorlds';
import { AudioButton } from './AudioButton';
import { PassportStamp } from './PassportStamp';
import { RoadmapScenery } from './RoadmapScenery';

interface DestinationHighlight {
  localFoodsEn: string[];
  localFoodsMs: string[];
  culturalTipEn: string;
  culturalTipMs: string;
  phrases: Array<{ malay: string; english: string; audioId?: string }>;
}

const SCENE_HIGHLIGHTS: Record<RoadmapSceneId, DestinationHighlight> = {
  'kl-arrival': {
    localFoodsEn: ['Nasi Lemak', 'Teh Tarik', 'Satay Kajang'],
    localFoodsMs: ['Nasi Lemak', 'Teh Tarik', 'Sate Kajang'],
    culturalTipEn:
      'Kuala Lumpur connects Malaysia’s rail lines (LRT, MRT, KLIA Ekspres) with vibrant neighbourhoods like Kampung Baru, Bukit Bintang, and Brickfields.',
    culturalTipMs:
      'Kuala Lumpur menghubungkan laluan rel utama (LRT, MRT, KLIA Ekspres) dengan kawasan terkenal seperti Kampung Baru, Bukit Bintang, dan Brickfields.',
    phrases: [
      { malay: 'Selamat pagi!', english: 'Good morning!', audioId: 'ms-my-selamat-pagi' },
      { malay: 'Tumpang tanya, di mana stesen LRT?', english: 'Excuse me, where is the LRT station?', audioId: 'ms-my-tumpang-tanya-lrt' },
      { malay: 'Terima kasih.', english: 'Thank you.', audioId: 'ms-my-terima-kasih' },
    ],
  },
  'mamak-pasar': {
    localFoodsEn: ['Roti Canai', 'Mee Goreng Mamak', 'Apam Balik (Night Market)'],
    localFoodsMs: ['Roti Canai', 'Mi Goreng Mamak', 'Apam Balik (Pasar Malam)'],
    culturalTipEn:
      'Night markets ("pasar malam") rotate through Malaysian neighbourhoods weekly, offering freshly cooked street food, tropical fruit, and friendly banter.',
    culturalTipMs:
      'Pasar malam berlangsung mengikut hari di kawasan kejiranan Malaysia, menawarkan makanan segar, buah-buahan tempatan, dan suasana mesra.',
    phrases: [
      { malay: 'Teh tarik satu, kurang manis.', english: 'One teh tarik, less sweet.', audioId: 'ms-my-kurang-manis' },
      { malay: 'Berapa harga ini?', english: 'How much is this?', audioId: 'ms-my-berapa-harga-ini' },
      { malay: 'Boleh kira?', english: 'Could we get the bill?', audioId: 'ms-my-boleh-kira' },
    ],
  },
  'kehidupan-my': {
    localFoodsEn: ['Kopi O & Kaya Toast', 'Kuih Seri Muka', 'Nasi Campur'],
    localFoodsMs: ['Kopi O & Roti Bakar Kaya', 'Kuih Seri Muka', 'Nasi Campur'],
    culturalTipEn:
      'Malaysian neighbourhood life revolves around morning kopitiams, family meals, and welcoming neighbours with warm greetings.',
    culturalTipMs:
      'Kehidupan kejiranan di Malaysia berkisar pada sarapan di kopitiam, makan bersama keluarga, dan menyapa jiran dengan mesra.',
    phrases: [
      { malay: 'Sudah makan?', english: 'Have you eaten?', audioId: 'ms-my-sudah-makan' },
      { malay: 'Jom kita minum kopi!', english: "Let's grab coffee!", audioId: 'ms-my-jom-kita-minum-kopi' },
      { malay: 'Sila masuk.', english: 'Please come in.', audioId: 'ms-my-sila-masuk' },
    ],
  },
  'penang-heritage': {
    localFoodsEn: ['Char Kway Teow', 'Penang Asam Laksa', 'Cendol'],
    localFoodsMs: ['Char Kway Teow', 'Asam Laksa Pulau Pinang', 'Cendol'],
    culturalTipEn:
      'George Town in Penang is celebrated for its heritage shophouses, street murals, clan jetties, and some of Southeast Asia’s most beloved hawker food.',
    culturalTipMs:
      'George Town di Pulau Pinang terkenal dengan rumah kedai warisan, mural jalanan, jeti klan, dan makanan penjaja yang lazat.',
    phrases: [
      { malay: 'Makanan ini sangat sedap!', english: 'This food is very delicious!', audioId: 'ms-my-sedap-pedas' },
      { malay: 'Bungkus, ya.', english: 'Takeaway, please.', audioId: 'ms-my-bungkus' },
      { malay: 'Boleh jalan kaki ke sana?', english: 'Can I walk there?' },
    ],
  },
  'melaka-river': {
    localFoodsEn: ['Nyonya Laksa', 'Chicken Rice Balls', 'Kuih Nyonya'],
    localFoodsMs: ['Laksa Nyonya', 'Nasi Ayam Bebola', 'Kuih Nyonya'],
    culturalTipEn:
      'Melaka blends centuries of maritime trade history with Peranakan (Baba Nyonya) heritage, riverside walks, and Jonker Street evening markets.',
    culturalTipMs:
      'Melaka menggabungkan sejarah perdagangan maritim dengan warisan Peranakan (Baba Nyonya), persiaran sungai, dan pasar malam Jonker.',
    phrases: [
      { malay: 'Boleh kurang sikit?', english: 'Could you lower the price a little?', audioId: 'ms-my-boleh-kurang-sikit' },
      { malay: 'Jalan terus.', english: 'Go straight ahead.', audioId: 'ms-my-jalan-terus' },
      { malay: 'Jumpa lagi!', english: 'See you again!', audioId: 'ms-my-jumpa-lagi' },
    ],
  },
  'langkawi-coast': {
    localFoodsEn: ['Ikan Bakar (Grilled Fish)', 'Laksa Kedah', 'Air Kelapa Muda'],
    localFoodsMs: ['Ikan Bakar', 'Laksa Kedah', 'Air Kelapa Muda'],
    culturalTipEn:
      'Langkawi’s archipelago of 99 islands in Kedah is famous for limestone geoparks, calm beaches, mangrove rivers, and island hospitality.',
    culturalTipMs:
      'Kepulauan Langkawi di Kedah terkenal dengan geopark batu kapur, pantai indah, hutan paya bakau, dan layanan mesra penduduk pulau.',
    phrases: [
      { malay: 'Saya ada tempahan bilik.', english: 'I have a room reservation.', audioId: 'ms-my-tempahan-bilik' },
      { malay: 'Bila feri bertolak?', english: 'When does the ferry depart?', audioId: 'ms-my-bila-bertolak' },
      { malay: 'Hati-hati di jalan.', english: 'Travel safely.', audioId: 'ms-my-hati-hati' },
    ],
  },
  'cameron-highlands': {
    localFoodsEn: ['Highland Tea & Scones', 'Fresh Strawberries', 'Steamboat'],
    localFoodsMs: ['Teh Tanah Tinggi & Skon', 'Strawberi Segar', 'Stimbot'],
    culturalTipEn:
      'Nestled in Pahang’s cool hills, Cameron Highlands is known for terraced tea plantations, mossy forests, flower farms, and crisp evening weather.',
    culturalTipMs:
      'Terletak di kawasan tanah tinggi Pahang yang sejuk, Cameron Highlands terkenal dengan ladang teh, hutan berlumut, dan cuaca nyaman.',
    phrases: [
      { malay: 'Hujan lebat, bawa payung!', english: 'It is raining heavily, bring an umbrella!', audioId: 'ms-my-hujan-lebat' },
      { malay: 'Saya suka ini.', english: 'I like this.', audioId: 'ms-my-saya-suka-ini' },
      { malay: 'Boleh bayar guna kad?', english: 'Can I pay by card?', audioId: 'ms-my-boleh-bayar-kad' },
    ],
  },
  'sabah-kinabalu': {
    localFoodsEn: ['Hinava', 'Tuaran Mee', 'Sabah Tenom Coffee'],
    localFoodsMs: ['Hinava', 'Mi Tuaran', 'Kopi Tenom Sabah'],
    culturalTipEn:
      'Sabah ("Negeri di Bawah Bayu" — Land Below the Wind) is home to Mount Kinabalu, coral islands, and the joyful Pesta Kaamatan harvest festival.',
    culturalTipMs:
      'Sabah ("Negeri di Bawah Bayu") menjadi lokasi Gunung Kinabalu, pulau batu karang, serta sambutan Pesta Kaamatan yang meriah.',
    phrases: [
      { malay: 'Selamat Pesta Kaamatan!', english: 'Happy Harvest Festival!' },
      { malay: 'Boleh tolong saya?', english: 'Can you help me?', audioId: 'ms-my-boleh-tolong-saya' },
      { malay: 'Selamat jalan.', english: 'Safe travels.', audioId: 'ms-my-selamat-jalan' },
    ],
  },
  'sarawak-hornbill': {
    localFoodsEn: ['Laksa Sarawak', 'Kolo Mee', 'Kek Lapis Sarawak'],
    localFoodsMs: ['Laksa Sarawak', 'Mi Kolok', 'Kek Lapis Sarawak'],
    culturalTipEn:
      'Sarawak ("Bumi Kenyalang" — Land of the Hornbills) is celebrated for Kuching’s riverfront, rainforest national parks, rich indigenous heritage, and Hari Gawai.',
    culturalTipMs:
      'Sarawak ("Bumi Kenyalang") terkenal dengan Tebingan Kuching, taman negara hutan hujan, warisan etnik yang kaya, dan sambutan Hari Gawai.',
    phrases: [
      { malay: 'Selamat Hari Gawai!', english: 'Happy Gawai Dayak!' },
      { malay: 'Kita makan bersama.', english: 'Let us eat together.', audioId: 'ms-my-kita-makan-bersama' },
      { malay: 'Terima kasih atas jemputan.', english: 'Thank you for the invitation.', audioId: 'ms-my-terima-kasih-jemput' },
    ],
  },
};

export interface DestinationGuideModalProps {
  world: RoadmapUnitWorld;
  courseId: CourseDirection;
  earned: boolean;
  earnedAt?: number;
  onClose: () => void;
}

export function DestinationGuideModal({
  world,
  courseId,
  earned,
  earnedAt,
  onClose,
}: DestinationGuideModalProps) {
  const isMsUi = courseId === 'ms-to-en';
  const copy = getLocalizedWorldCopy(world, courseId);
  const highlight = SCENE_HIGHLIGHTS[world.sceneId] ?? SCENE_HIGHLIGHTS['kl-arrival'];

  const unitVocab = useMemo(() => {
    const course = getCourse(courseId);
    const unit = course.units.find((u) => u.order === world.unitOrder);
    if (!unit) return [];
    const seen = new Set<string>();
    const items = [];
    for (const lesson of unit.lessons) {
      for (const v of lesson.vocabulary) {
        if (seen.has(v.id)) continue;
        seen.add(v.id);
        items.push(v);
        if (items.length >= 4) return items;
      }
    }
    return items;
  }, [courseId, world.unitOrder]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="destination-guide-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1200,
        background: 'rgba(15, 23, 42, 0.62)',
        display: 'grid',
        placeItems: 'center',
        padding: '16px',
        overflowY: 'auto',
      }}
    >
      <div
        className="card-elevated animate-rise"
        style={{
          width: 'min(540px, 100%)',
          maxHeight: '90dvh',
          overflowY: 'auto',
          borderRadius: 'var(--radius-lg)',
          background: 'var(--bg-surface)',
        }}
      >
        {/* Scenery Banner */}
        <div
          style={{
            position: 'relative',
            background: world.bannerGradientLight,
            color: '#FFFFFF',
            padding: '16px 16px 12px',
            overflow: 'hidden',
          }}
        >
          <div style={{ opacity: 0.9, marginBottom: '6px' }}>
            <RoadmapScenery sceneId={world.sceneId} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
            <div>
              <div style={{ fontSize: '0.76rem', fontWeight: 700, opacity: 0.9, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <MapPin size={13} aria-hidden="true" />
                <span>
                  Unit {world.unitOrder} · {world.passportStamp.regionLabel}
                </span>
              </div>
              <h2 id="destination-guide-title" style={{ margin: '2px 0 0', fontSize: '1.25rem', color: '#FFFFFF' }}>
                {copy.destination}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={isMsUi ? 'Tutup panduan destinasi' : 'Close destination guide'}
              style={{
                minWidth: '44px',
                minHeight: '44px',
                borderRadius: '999px',
                border: '1px solid rgba(255,255,255,0.35)',
                background: 'rgba(15,23,42,0.28)',
                color: '#FFFFFF',
                display: 'inline-grid',
                placeItems: 'center',
                cursor: 'pointer',
              }}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div style={{ padding: '16px', display: 'grid', gap: '14px' }}>
          {/* Stamp & Cultural Snapshot */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <PassportStamp
              stamp={world.passportStamp}
              title={copy.stampTitle}
              motto={copy.stampMotto}
              earned={earned}
              earnedAt={earnedAt}
              size="sm"
            />
            <div style={{ flex: '1 1 200px', display: 'grid', gap: '4px' }}>
              <strong style={{ fontSize: '0.88rem' }}>
                {earned
                  ? isMsUi
                    ? 'Cop Destinasi Diperoleh'
                    : 'Destination Stamp Earned'
                  : isMsUi
                    ? 'Pratonton Destinasi'
                    : 'Destination Preview'}
              </strong>
              <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                {isMsUi ? highlight.culturalTipMs : highlight.culturalTipEn}
              </p>
            </div>
          </div>

          {/* Rimau Cultural Fact */}
          <div
            style={{
              padding: '10px 12px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-muted)',
              fontSize: '0.84rem',
              color: 'var(--text-secondary)',
            }}
          >
            <strong style={{ color: 'var(--text-primary)' }}>Rimau Tip:</strong> {copy.rimauFact}
          </div>

          {/* Local Food Highlights */}
          <div style={{ display: 'grid', gap: '6px' }}>
            <h3 style={{ fontSize: '0.9rem', margin: 0, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Utensils size={15} aria-hidden="true" style={{ color: 'var(--brand-primary-ink)' }} />
              <span>{isMsUi ? 'Makanan Tempatan Terkenal' : 'Local Food Highlights'}</span>
            </h3>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {(isMsUi ? highlight.localFoodsMs : highlight.localFoodsEn).map((food) => (
                <span key={food} className="badge badge-neutral" style={{ fontSize: '0.78rem' }}>
                  {food}
                </span>
              ))}
            </div>
          </div>

          {/* Useful Phrases */}
          <div style={{ display: 'grid', gap: '8px' }}>
            <h3 style={{ fontSize: '0.9rem', margin: 0 }}>
              {isMsUi ? 'Frasa Berguna di Sini' : 'Useful Phrases Here'}
            </h3>
            {highlight.phrases.map((p) => (
              <div
                key={p.malay}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  padding: '8px 10px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{p.malay}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{p.english}</div>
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

          {/* Unit Vocabulary Preview */}
          {unitVocab.length > 0 && (
            <div style={{ display: 'grid', gap: '6px' }}>
              <h3 style={{ fontSize: '0.9rem', margin: 0 }}>
                {isMsUi ? `Kosa Kata Unit ${world.unitOrder}` : `Unit ${world.unitOrder} Vocabulary`}
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '6px' }}>
                {unitVocab.map((v) => (
                  <div
                    key={v.id}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--bg-muted)',
                      fontSize: '0.82rem',
                    }}
                  >
                    <div style={{ fontWeight: 700 }}>{v.lemma}</div>
                    <div style={{ color: 'var(--text-secondary)' }}>{v.meaning}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Footer Actions */}
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
            <Link to="/phrasebook" className="btn btn-secondary btn-sm" onClick={onClose} style={{ minHeight: '44px' }}>
              <Compass size={15} aria-hidden="true" />
              <span>{isMsUi ? 'Buka Buku Frasa Penuh' : 'Open Full Phrasebook'}</span>
            </Link>
            <button type="button" className="btn btn-primary btn-sm" onClick={onClose} style={{ minHeight: '44px' }}>
              {isMsUi ? 'Tutup' : 'Close'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
