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
  {
    unitOrder: 4,
    sceneId: 'penang-heritage',
    destinationEn: 'Rumah & Kehidupan Harian',
    destinationMs: 'Rumah & Kehidupan Harian',
    subtitleEn: 'Ipoh & Penang Heritage Home · Rooms & Routines',
    subtitleMs: 'Rumah Warisan Ipoh & Pulau Pinang · Rutin Harian',
    culturalConnectionEn: 'Rooms, household objects, daily chores, ini/itu & describing things clearly',
    culturalConnectionMs: 'Bilik, barangan rumah, kerja harian, this/that & kata sifat harian',
    rimauFactEn: 'In Malaysian homes, always take off your shoes at the doorway and greet elders warmly!',
    rimauFactMs: 'Dalam Bahasa Inggeris, kata sifat datang sebelum kata nama: "clean room", bukan "room clean"!',
    bannerGradientLight: 'linear-gradient(135deg, #0E7490 0%, #0891B2 54%, #14B8A6 100%)',
    bannerGradientDark: 'linear-gradient(135deg, #164E63 0%, #0E7490 56%, #0F766E 100%)',
    zoneBgLight: 'linear-gradient(180deg, rgba(14, 116, 144, 0.08) 0%, rgba(20, 184, 166, 0.06) 100%)',
    zoneBgDark: 'linear-gradient(180deg, rgba(14, 116, 144, 0.12) 0%, rgba(20, 184, 166, 0.08) 100%)',
    trailDoneStart: '#0891B2',
    trailDoneEnd: '#14B8A6',
    accentColor: '#0E7490',
    passportStamp: {
      stampId: 'stamp-u4-rumah-harian',
      unitOrder: 4,
      sceneId: 'penang-heritage',
      code: 'MY-PEN-04',
      titleEn: 'Heritage Home Host',
      titleMs: 'Tuan Rumah Mesra',
      regionLabel: 'Ipoh · Penang',
      mottoEn: 'Warm Malaysian Hospitality',
      mottoMs: 'Kemesraan Rumah Malaysia',
      accentColor: '#0E7490',
      palette: {
        primary: '#0E7490',
        secondary: '#14B8A6',
        highlight: '#67E8F9',
        surfaceLight: '#ECFEFF',
        surfaceDark: '#0B3340',
        borderTint: '#22D3EE',
      },
    },
  },
  {
    unitOrder: 5,
    sceneId: 'melaka-river',
    destinationEn: 'Di Pasar & Kedai',
    destinationMs: 'Di Pasar & Kedai',
    subtitleEn: 'Pasar Malam & Melaka Shops · Quantities & Prices',
    subtitleMs: 'Pasar Malam & Kedai Melaka · Kuantiti & Harga',
    culturalConnectionEn: 'Shopping, quantities, classifiers (penjodoh bilangan), comparisons & polite bargaining',
    culturalConnectionMs: 'Membeli-belah, kuantiti, perbandingan & perbualan kedai yang sopan',
    rimauFactEn: 'At a pasar malam, "Boleh kurang sikit?" with a friendly smile is the classic polite way to ask for a discount!',
    rimauFactMs: 'Gunakan "How much" untuk harga/benda tak boleh dikira dan "How many" untuk benda boleh dikira!',
    bannerGradientLight: 'linear-gradient(135deg, #B91C1C 0%, #EA580C 55%, #F59E0B 100%)',
    bannerGradientDark: 'linear-gradient(135deg, #7F1D1D 0%, #9A3412 56%, #B45309 100%)',
    zoneBgLight: 'linear-gradient(180deg, rgba(234, 88, 12, 0.08) 0%, rgba(245, 158, 11, 0.06) 100%)',
    zoneBgDark: 'linear-gradient(180deg, rgba(234, 88, 12, 0.12) 0%, rgba(245, 158, 11, 0.08) 100%)',
    trailDoneStart: '#EA580C',
    trailDoneEnd: '#F59E0B',
    accentColor: '#EA580C',
    passportStamp: {
      stampId: 'stamp-u5-pasar-kedai',
      unitOrder: 5,
      sceneId: 'melaka-river',
      code: 'MY-MLK-05',
      titleEn: 'Pasar Malam Pro',
      titleMs: 'Jaguh Pasar Malam',
      regionLabel: 'Melaka · Pasar',
      mottoEn: 'Smart Shopper in Malaysia',
      mottoMs: 'Pembeli Bijak Malaysia',
      accentColor: '#EA580C',
      palette: {
        primary: '#EA580C',
        secondary: '#F59E0B',
        highlight: '#FDE68A',
        surfaceLight: '#FFF7ED',
        surfaceDark: '#3B1D0A',
        borderTint: '#FB923C',
      },
    },
  },
  {
    unitOrder: 6,
    sceneId: 'cameron-highlands',
    destinationEn: 'Kawan & Perasaan',
    destinationMs: 'Kawan & Perasaan',
    subtitleEn: 'Cameron Highlands Tea Hills · Friends & Feelings',
    subtitleMs: 'Tanah Tinggi Cameron · Kawan & Perasaan',
    culturalConnectionEn: 'Emotions, bukan vs tidak vs tak, describing friends, invitations & preferences',
    culturalConnectionMs: 'Perasaan, do/does/don\'t, menggambarkan kawan, jemputan & pilihan',
    rimauFactEn: 'Use "bukan" before nouns ("Bukan saya") and "tidak / tak" before verbs and adjectives ("Tak penat")!',
    rimauFactMs: 'Dalam Bahasa Inggeris, gunakan "don\'t" dengan I/you/we/they dan "doesn\'t" dengan he/she/it!',
    bannerGradientLight: 'linear-gradient(135deg, #15803D 0%, #16A34A 54%, #65A30D 100%)',
    bannerGradientDark: 'linear-gradient(135deg, #14532D 0%, #166534 56%, #3F6212 100%)',
    zoneBgLight: 'linear-gradient(180deg, rgba(22, 163, 74, 0.08) 0%, rgba(101, 163, 13, 0.06) 100%)',
    zoneBgDark: 'linear-gradient(180deg, rgba(22, 163, 74, 0.12) 0%, rgba(101, 163, 13, 0.08) 100%)',
    trailDoneStart: '#16A34A',
    trailDoneEnd: '#84CC16',
    accentColor: '#16A34A',
    passportStamp: {
      stampId: 'stamp-u6-kawan-perasaan',
      unitOrder: 6,
      sceneId: 'cameron-highlands',
      code: 'MY-CAM-06',
      titleEn: 'Highland Friend',
      titleMs: 'Sahabat Tanah Tinggi',
      regionLabel: 'Cameron Highlands',
      mottoEn: 'Warm Friendships & Feelings',
      mottoMs: 'Persahabatan & Perasaan',
      accentColor: '#16A34A',
      palette: {
        primary: '#16A34A',
        secondary: '#65A30D',
        highlight: '#BEF264',
        surfaceLight: '#F0FDF4',
        surfaceDark: '#0F2E1A',
        borderTint: '#4ADE80',
      },
    },
  },
  {
    unitOrder: 7,
    sceneId: 'langkawi-coast',
    destinationEn: 'Mengembara di Malaysia',
    destinationMs: 'Mengembara di Malaysia',
    subtitleEn: 'Langkawi Coast & KLIA · Hotels, Flights & Travel',
    subtitleMs: 'Pantai Langkawi & KLIA · Hotel & Pengembaraan',
    culturalConnectionEn: 'Hotel check-in, airports, question words (apa/mana/bila/berapa/siapa) & asking for help',
    culturalConnectionMs: 'Daftar masuk hotel, lapangan terbang, soalan Wh & meminta bantuan dengan sopan',
    rimauFactEn: 'Starting a travel question with "Maaf, tumpang tanya..." immediately makes locals happy to help!',
    rimauFactMs: 'Gunakan "Could you help me..." atau "Where is the gate?" semasa mengembara di luar negara!',
    bannerGradientLight: 'linear-gradient(135deg, #0369A1 0%, #0284C7 54%, #38BDF8 100%)',
    bannerGradientDark: 'linear-gradient(135deg, #0C4A6E 0%, #075985 56%, #0369A1 100%)',
    zoneBgLight: 'linear-gradient(180deg, rgba(2, 132, 199, 0.08) 0%, rgba(56, 189, 248, 0.06) 100%)',
    zoneBgDark: 'linear-gradient(180deg, rgba(2, 132, 199, 0.12) 0%, rgba(56, 189, 248, 0.08) 100%)',
    trailDoneStart: '#0284C7',
    trailDoneEnd: '#38BDF8',
    accentColor: '#0284C7',
    passportStamp: {
      stampId: 'stamp-u7-mengembara',
      unitOrder: 7,
      sceneId: 'langkawi-coast',
      code: 'MY-LGK-07',
      titleEn: 'Langkawi Explorer',
      titleMs: 'Pengembara Langkawi',
      regionLabel: 'Langkawi · KLIA',
      mottoEn: 'Confident Island Traveler',
      mottoMs: 'Pengembara Yakin',
      accentColor: '#0284C7',
      palette: {
        primary: '#0284C7',
        secondary: '#38BDF8',
        highlight: '#BAE6FD',
        surfaceLight: '#F0F9FF',
        surfaceDark: '#092B3E',
        borderTint: '#38BDF8',
      },
    },
  },
  {
    unitOrder: 8,
    sceneId: 'kl-arrival',
    destinationEn: 'Belajar & Bekerja',
    destinationMs: 'Belajar & Bekerja',
    subtitleEn: 'Cyberjaya & Putrajaya · Study, Work & Time',
    subtitleMs: 'Cyberjaya & Putrajaya · Belajar, Kerja & Masa',
    culturalConnectionEn: 'Occupations, schedules, time markers (sudah/sedang/akan) & polite workplace Malay',
    culturalConnectionMs: 'Kerjaya, jadual, kala masa (past/present/future) & komunikasi kerja',
    rimauFactEn: 'Malay verbs never change for tense! Just add "sudah" (already), "sedang" (in progress), or "akan" (will).',
    rimauFactMs: 'Dalam Bahasa Inggeris, kata kerja berubah mengikut masa: worked (lalu), working (sedang), will work (akan).',
    bannerGradientLight: 'linear-gradient(135deg, #4338CA 0%, #6366F1 54%, #8B5CF6 100%)',
    bannerGradientDark: 'linear-gradient(135deg, #312E81 0%, #3730A3 56%, #5B21B6 100%)',
    zoneBgLight: 'linear-gradient(180deg, rgba(99, 102, 241, 0.08) 0%, rgba(139, 92, 246, 0.06) 100%)',
    zoneBgDark: 'linear-gradient(180deg, rgba(99, 102, 241, 0.12) 0%, rgba(139, 92, 246, 0.08) 100%)',
    trailDoneStart: '#6366F1',
    trailDoneEnd: '#8B5CF6',
    accentColor: '#4F46E5',
    passportStamp: {
      stampId: 'stamp-u8-belajar-bekerja',
      unitOrder: 8,
      sceneId: 'kl-arrival',
      code: 'MY-CYB-08',
      titleEn: 'Work & Study Pro',
      titleMs: 'Profesional Muda',
      regionLabel: 'Putrajaya · Cyberjaya',
      mottoEn: 'Ready for Campus & Office',
      mottoMs: 'Sedia di Kampus & Pejabat',
      accentColor: '#4F46E5',
      palette: {
        primary: '#4F46E5',
        secondary: '#8B5CF6',
        highlight: '#C4B5FD',
        surfaceLight: '#EEF2FF',
        surfaceDark: '#1E1B4B',
        borderTint: '#818CF8',
      },
    },
  },
  {
    unitOrder: 9,
    sceneId: 'sarawak-hornbill',
    destinationEn: 'Budaya & Perayaan',
    destinationMs: 'Budaya & Perayaan',
    subtitleEn: 'Kuching Sarawak & Cultural Festivals',
    subtitleMs: 'Kuching Sarawak & Perayaan Malaysia',
    culturalConnectionEn: 'Malaysian celebrations, etiquette, traditional dishes, reduplication & ber-/meN- prefixes',
    culturalConnectionMs: 'Perayaan Malaysia, adab melawat, makanan tradisi & ungkapan budaya',
    rimauFactEn: 'Malaysia celebrates Hari Raya, Chinese New Year, Deepavali, Gawai & Kaamatan with warm "Rumah Terbuka" (Open Houses)!',
    rimauFactMs: 'Kongsi budaya Malaysia dalam Bahasa Inggeris dengan ungkapan mesra seperti "Happy holidays!" dan "Please help yourself!"',
    bannerGradientLight: 'linear-gradient(135deg, #B45309 0%, #D97706 54%, #E11D48 100%)',
    bannerGradientDark: 'linear-gradient(135deg, #78350F 0%, #92400E 56%, #9F1239 100%)',
    zoneBgLight: 'linear-gradient(180deg, rgba(217, 119, 6, 0.08) 0%, rgba(225, 29, 72, 0.06) 100%)',
    zoneBgDark: 'linear-gradient(180deg, rgba(217, 119, 6, 0.12) 0%, rgba(225, 29, 72, 0.08) 100%)',
    trailDoneStart: '#D97706',
    trailDoneEnd: '#E11D48',
    accentColor: '#D97706',
    passportStamp: {
      stampId: 'stamp-u9-budaya-perayaan',
      unitOrder: 9,
      sceneId: 'sarawak-hornbill',
      code: 'MY-KCH-09',
      titleEn: 'Cultural Ambassador',
      titleMs: 'Duta Budaya Malaysia',
      regionLabel: 'Kuching · Sarawak',
      mottoEn: 'Unity in Diversity',
      mottoMs: 'Perpaduan dalam Kepelbagaian',
      accentColor: '#D97706',
      palette: {
        primary: '#D97706',
        secondary: '#E11D48',
        highlight: '#FDE047',
        surfaceLight: '#FFFBEB',
        surfaceDark: '#3A1F08',
        borderTint: '#FBBF24',
      },
    },
  },
  {
    unitOrder: 10,
    sceneId: 'sabah-kinabalu',
    destinationEn: 'Boleh Bercakap!',
    destinationMs: 'Boleh Bercakap!',
    subtitleEn: 'Mount Kinabalu Summit · Full Course Mastery',
    subtitleMs: 'Puncak Gunung Kinabalu · Penguasaan Penuh',
    culturalConnectionEn: 'Cumulative dialogues, natural particles (lah/kan/pun), listening stories & beginner graduation',
    culturalConnectionMs: 'Perbualan harian lengkap, ungkapan semula jadi, kefahaman mendengar & graduasi asas',
    rimauFactEn: 'Syabas! Reaching Mount Kinabalu means you can handle greetings, food, shopping, travel, work, and culture in real Malay!',
    rimauFactMs: 'Tahniah! Anda telah sampai ke puncak Gunung Kinabalu dan sedia bertutur Bahasa Inggeris harian dengan yakin!',
    bannerGradientLight: 'linear-gradient(135deg, #065F46 0%, #0D9488 48%, #4F46E5 100%)',
    bannerGradientDark: 'linear-gradient(135deg, #064E3B 0%, #115E59 48%, #312E81 100%)',
    zoneBgLight: 'linear-gradient(180deg, rgba(13, 148, 136, 0.09) 0%, rgba(79, 70, 229, 0.07) 100%)',
    zoneBgDark: 'linear-gradient(180deg, rgba(13, 148, 136, 0.14) 0%, rgba(79, 70, 229, 0.09) 100%)',
    trailDoneStart: '#0D9488',
    trailDoneEnd: '#4F46E5',
    accentColor: '#0D9488',
    passportStamp: {
      stampId: 'stamp-u10-boleh-bercakap',
      unitOrder: 10,
      sceneId: 'sabah-kinabalu',
      code: 'MY-BKI-10',
      titleEn: 'Kinabalu Graduate',
      titleMs: 'Graduan Kinabalu',
      regionLabel: 'Sabah · Kinabalu',
      mottoEn: 'Boleh Bercakap! Mastery Complete',
      mottoMs: 'Penguasaan Lengkap!',
      accentColor: '#0D9488',
      palette: {
        primary: '#0D9488',
        secondary: '#4F46E5',
        highlight: '#FDE047',
        surfaceLight: '#F0FDFA',
        surfaceDark: '#0A2E2B',
        borderTint: '#2DD4BF',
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
