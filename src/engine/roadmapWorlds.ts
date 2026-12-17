import type { CourseDirection } from '../curriculum/types';

export type RoadmapSceneId =
  | 'kl-arrival'
  | 'mamak-pasar'
  | 'kehidupan-my'
  | 'penang-heritage'
  | 'melaka-river'
  | 'langkawi-coast'
  | 'cameron-highlands'
  | 'sabah-kinabalu'
  | 'sarawak-hornbill';

export interface StampColorPalette {
  /** Primary vibrant ink / emblem color */
  primary: string;
  /** Secondary accent color (rims, highlights, secondary emblem details) */
  secondary: string;
  /** Warm metallic or tertiary highlight */
  highlight: string;
  /** Soft light-mode badge fill */
  surfaceLight: string;
  /** Soft dark-mode badge fill */
  surfaceDark: string;
  /** Outer glow / border tint */
  borderTint: string;
}

export interface PassportStampDefinition {
  stampId: string;
  unitOrder: number;
  sceneId: RoadmapSceneId;
  code: string;
  titleEn: string;
  titleMs: string;
  regionLabel: string;
  mottoEn: string;
  mottoMs: string;
  accentColor: string;
  palette: StampColorPalette;
}

export interface RoadmapUnitWorld {
  unitOrder: number;
  sceneId: RoadmapSceneId;
  destinationEn: string;
  destinationMs: string;
  subtitleEn: string;
  subtitleMs: string;
  culturalConnectionEn: string;
  culturalConnectionMs: string;
  rimauFactEn: string;
  rimauFactMs: string;
  bannerGradientLight: string;
  bannerGradientDark: string;
  zoneBgLight: string;
  zoneBgDark: string;
  trailDoneStart: string;
  trailDoneEnd: string;
  accentColor: string;
  passportStamp: PassportStampDefinition;
}

export interface FutureDestinationWorld {
  id: RoadmapSceneId;
  name: string;
  malayName: string;
  teaserEn: string;
  teaserMs: string;
  accentColor: string;
}

export const ACTIVE_ROADMAP_WORLDS: RoadmapUnitWorld[] = [
  {
    unitOrder: 1,
    sceneId: 'kl-arrival',
    destinationEn: 'Selamat Datang!',
    destinationMs: 'Selamat Datang ke Malaysia!',
    subtitleEn: 'KL Arrival · Twin Towers & Kampung Welcome',
    subtitleMs: 'Ketibaan KL · Menara Berkembar & Kampung',
    culturalConnectionEn: 'Greetings, introductions, everyday words, simple questions & numbers 1–10',
    culturalConnectionMs: 'Ucapan sopan, perkenalan, perkataan harian, soalan mudah & nombor 1–10',
    rimauFactEn: 'In Malaysia, greeting someone with a warm smile and "Selamat pagi" opens every door!',
    rimauFactMs: 'Mulakan perbualan Inggeris dengan "Good morning" atau "Excuse me" supaya sentiasa sopan!',
    // Emerald Green & Golden Yellow
    bannerGradientLight: 'linear-gradient(135deg, #047857 0%, #059669 52%, #D97706 100%)',
    bannerGradientDark: 'linear-gradient(135deg, #064E3B 0%, #047857 58%, #B45309 100%)',
    zoneBgLight:
      'linear-gradient(180deg, rgba(16, 185, 129, 0.08) 0%, rgba(251, 191, 36, 0.07) 100%)',
    zoneBgDark:
      'linear-gradient(180deg, rgba(16, 185, 129, 0.11) 0%, rgba(245, 158, 11, 0.07) 100%)',
    trailDoneStart: '#10B981',
    trailDoneEnd: '#F59E0B',
    accentColor: '#059669',
    passportStamp: {
      stampId: 'stamp-u1-selamat-datang',
      unitOrder: 1,
      sceneId: 'kl-arrival',
      code: 'MY-KUL-01',
      titleEn: 'KL Arrival Gate',
      titleMs: 'Pintu Ketibaan KL',
      regionLabel: 'Kuala Lumpur',
      mottoEn: 'First Week Explorer',
      mottoMs: 'Peneroka Minggu Pertama',
      accentColor: '#059669',
      palette: {
        primary: '#059669',
        secondary: '#F59E0B',
        highlight: '#FDE047',
        surfaceLight: '#ECFDF5',
        surfaceDark: '#0B3529',
        borderTint: '#34D399',
      },
    },
  },
  {
    unitOrder: 2,
    sceneId: 'mamak-pasar',
    destinationEn: 'Makan & Jalan-Jalan',
    destinationMs: 'Makan & Jalan-Jalan',
    subtitleEn: 'Mamak Stalls · Pasar Malam & Local Streets',
    subtitleMs: 'Restoran Mamak · Pasar Malam & Kedai',
    culturalConnectionEn: 'Ringgit prices, Malaysian food & drinks, mamak ordering, shopping & directions',
    culturalConnectionMs: 'Harga Ringgit, makanan & minuman, pesanan di kafe, beli-belah & arah',
    rimauFactEn: 'At a mamak stall, "Teh tarik kurang manis" means pulled milk tea with less sugar — a local classic!',
    rimauFactMs: 'Di kafe antarabangsa, "Less sugar, for takeaway please" ialah padanan tepat bagi kurang manis & bungkus!',
    // Warm Orange, Hibiscus Red & Amber
    bannerGradientLight: 'linear-gradient(135deg, #B91C1C 0%, #EA580C 52%, #F59E0B 100%)',
    bannerGradientDark: 'linear-gradient(135deg, #7F1D1D 0%, #C2410C 55%, #D97706 100%)',
    zoneBgLight:
      'linear-gradient(180deg, rgba(234, 88, 12, 0.08) 0%, rgba(220, 38, 38, 0.05) 100%)',
    zoneBgDark:
      'linear-gradient(180deg, rgba(234, 88, 12, 0.12) 0%, rgba(220, 38, 38, 0.08) 100%)',
    trailDoneStart: '#EA580C',
    trailDoneEnd: '#F59E0B',
    accentColor: '#EA580C',
    passportStamp: {
      stampId: 'stamp-u2-makan-jalan',
      unitOrder: 2,
      sceneId: 'mamak-pasar',
      code: 'MY-MKM-02',
      titleEn: 'Mamak & Pasar Malam',
      titleMs: 'Mamak & Pasar Malam',
      regionLabel: 'Pasar · Mamak',
      mottoEn: 'Savvy Local Foodie',
      mottoMs: 'Pakar Pesanan & Arah',
      accentColor: '#EA580C',
      palette: {
        primary: '#EA580C',
        secondary: '#DC2626',
        highlight: '#FBBF24',
        surfaceLight: '#FFF7ED',
        surfaceDark: '#43190B',
        borderTint: '#FB923C',
      },
    },
  },
  {
    unitOrder: 3,
    sceneId: 'kehidupan-my',
    destinationEn: 'Kehidupan di Malaysia',
    destinationMs: 'Kehidupan di Malaysia',
    subtitleEn: 'LRT Transit · Family Homes & Neighbourhood Parks',
    subtitleMs: 'Transit LRT · Keluarga & Taman Komuniti',
    culturalConnectionEn: 'Public transport, family & friends, time, daily routines & real Malaysian conversations',
    culturalConnectionMs: 'Pengangkutan, keluarga & rakan, masa, rutin harian & perbualan santai',
    rimauFactEn: 'Malaysians often greet friends with "Dah makan?" ("Have you eaten yet?") — it is a warm way of showing care!',
    rimauFactMs: 'Ungkapan "Sounds good!" dan "Take care!" menjadikan Bahasa Inggeris harian anda kedengaran mesra!',
    // Tropical Blue, Teal & Green
    bannerGradientLight: 'linear-gradient(135deg, #0369A1 0%, #0D9488 54%, #10B981 100%)',
    bannerGradientDark: 'linear-gradient(135deg, #0C4A6E 0%, #115E59 56%, #047857 100%)',
    zoneBgLight:
      'linear-gradient(180deg, rgba(2, 132, 199, 0.08) 0%, rgba(16, 185, 129, 0.07) 100%)',
    zoneBgDark:
      'linear-gradient(180deg, rgba(2, 132, 199, 0.12) 0%, rgba(13, 148, 136, 0.09) 100%)',
    trailDoneStart: '#0284C7',
    trailDoneEnd: '#10B981',
    accentColor: '#0284C7',
    passportStamp: {
      stampId: 'stamp-u3-kehidupan-my',
      unitOrder: 3,
      sceneId: 'kehidupan-my',
      code: 'MY-LRT-03',
      titleEn: 'Malaysian Local',
      titleMs: 'Warga Malaysia Yakin',
      regionLabel: 'Komuniti MY',
      mottoEn: 'Everyday Conversation Ready',
      mottoMs: 'Sedia Berbual Setiap Hari',
      accentColor: '#0284C7',
      palette: {
        primary: '#0284C7',
        secondary: '#0D9488',
        highlight: '#34D399',
        surfaceLight: '#F0F9FF',
        surfaceDark: '#0A3142',
        borderTint: '#38BDF8',
      },
    },
  },
];

export const FUTURE_MALAYSIAN_DESTINATIONS: FutureDestinationWorld[] = [
  {
    id: 'penang-heritage',
    name: 'Penang',
    malayName: 'Pulau Pinang',
    teaserEn: 'George Town heritage lanes & hawker banter',
    teaserMs: 'Warisan George Town & perbualan santai',
    accentColor: '#0E7490',
  },
  {
    id: 'melaka-river',
    name: 'Melaka',
    malayName: 'Melaka',
    teaserEn: 'Historic riverfront stories & cultural etiquette',
    teaserMs: 'Sungai Melaka & adab budaya Malaysia',
    accentColor: '#DC2626',
  },
  {
    id: 'langkawi-coast',
    name: 'Langkawi',
    malayName: 'Langkawi',
    teaserEn: 'Island travel, weather & weekend plans',
    teaserMs: 'Percutian pulau, cuaca & rancangan hujung minggu',
    accentColor: '#0284C7',
  },
  {
    id: 'cameron-highlands',
    name: 'Cameron Highlands',
    malayName: 'Tanah Tinggi Cameron',
    teaserEn: 'Cool tea hills, nature & describing feelings',
    teaserMs: 'Ladang teh, alam semula jadi & perasaan',
    accentColor: '#16A34A',
  },
  {
    id: 'sabah-kinabalu',
    name: 'Sabah',
    malayName: 'Sabah',
    teaserEn: 'Mount Kinabalu adventures & outdoor travel',
    teaserMs: 'Gunung Kinabalu & pengembaraan luar',
    accentColor: '#4F46E5',
  },
  {
    id: 'sarawak-hornbill',
    name: 'Sarawak',
    malayName: 'Sarawak',
    teaserEn: 'Kuching waterfront, festivals & community life',
    teaserMs: 'Tebingan Kuching, perayaan & komuniti',
    accentColor: '#D97706',
  },
];

export function getRoadmapWorldForUnit(unitOrder: number): RoadmapUnitWorld {
  return (
    ACTIVE_ROADMAP_WORLDS.find((w) => w.unitOrder === unitOrder) ?? ACTIVE_ROADMAP_WORLDS[0]
  );
}

export function getLocalizedWorldCopy(world: RoadmapUnitWorld, courseId: CourseDirection) {
  const isMsUi = courseId === 'ms-to-en';
  return {
    destination: isMsUi ? world.destinationMs : world.destinationEn,
    subtitle: isMsUi ? world.subtitleMs : world.subtitleEn,
    culturalConnection: isMsUi ? world.culturalConnectionMs : world.culturalConnectionEn,
    rimauFact: isMsUi ? world.rimauFactMs : world.rimauFactEn,
    stampTitle: isMsUi ? world.passportStamp.titleMs : world.passportStamp.titleEn,
    stampMotto: isMsUi ? world.passportStamp.mottoMs : world.passportStamp.mottoEn,
  };
}
