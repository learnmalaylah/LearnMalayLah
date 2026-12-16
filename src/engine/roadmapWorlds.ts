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
  /** Primary & secondary gradient accents harmonized with Malaysian green/gold palette */
  bannerGradientLight: string;
  bannerGradientDark: string;
  zoneTintLight: string;
  zoneTintDark: string;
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
    bannerGradientLight: 'linear-gradient(135deg, #0D5C43 0%, #147B5B 55%, #1D8E69 100%)',
    bannerGradientDark: 'linear-gradient(135deg, #0A3E2D 0%, #115841 55%, #176D52 100%)',
    zoneTintLight: 'rgba(15, 107, 79, 0.055)',
    zoneTintDark: 'rgba(63, 189, 146, 0.065)',
    accentColor: '#0F6B4F',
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
      accentColor: '#0F6B4F',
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
    bannerGradientLight: 'linear-gradient(135deg, #9A4A10 0%, #BD6319 55%, #CE7B22 100%)',
    bannerGradientDark: 'linear-gradient(135deg, #622F0A 0%, #834210 55%, #9B5416 100%)',
    zoneTintLight: 'rgba(199, 125, 26, 0.065)',
    zoneTintDark: 'rgba(232, 168, 56, 0.07)',
    accentColor: '#B45309',
    passportStamp: {
      stampId: 'stamp-u2-makan-jalan',
      unitOrder: 2,
      sceneId: 'mamak-pasar',
      code: 'MY-MKM-02',
      titleEn: 'Mamak & Pasar Malam',
      titleMs: 'Mamak & Pasar Malam',
      regionLabel: 'Jalan Alor · Pasar',
      mottoEn: 'Savvy Local Foodie',
      mottoMs: 'Pakar Pesanan & Arah',
      accentColor: '#B45309',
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
    bannerGradientLight: 'linear-gradient(135deg, #134E6F 0%, #1A6A8F 55%, #0F766E 100%)',
    bannerGradientDark: 'linear-gradient(135deg, #0D354D 0%, #144B66 55%, #0E5450 100%)',
    zoneTintLight: 'rgba(19, 78, 111, 0.055)',
    zoneTintDark: 'rgba(56, 189, 248, 0.065)',
    accentColor: '#0F766E',
    passportStamp: {
      stampId: 'stamp-u3-kehidupan-my',
      unitOrder: 3,
      sceneId: 'kehidupan-my',
      code: 'MY-LRT-03',
      titleEn: 'Malaysian Local',
      titleMs: 'Warga Malaysia Yakin',
      regionLabel: 'Komuniti Malaysia',
      mottoEn: 'Everyday Conversation Ready',
      mottoMs: 'Sedia Berbual Setiap Hari',
      accentColor: '#0F766E',
    },
  },
];

/**
 * Extensible architecture for upcoming Malaysian regional worlds
 * (visual roadmap preview only — no additional lessons added in this sprint).
 */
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
    accentColor: '#B91C1C',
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
    accentColor: '#15803D',
  },
  {
    id: 'sabah-kinabalu',
    name: 'Sabah',
    malayName: 'Sabah',
    teaserEn: 'Mount Kinabalu adventures & outdoor travel',
    teaserMs: 'Gunung Kinabalu & pengembaraan luar',
    accentColor: '#4338CA',
  },
  {
    id: 'sarawak-hornbill',
    name: 'Sarawak',
    malayName: 'Sarawak',
    teaserEn: 'Kuching waterfront, festivals & community life',
    teaserMs: 'Tebingan Kuching, perayaan & komuniti',
    accentColor: '#B45309',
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
