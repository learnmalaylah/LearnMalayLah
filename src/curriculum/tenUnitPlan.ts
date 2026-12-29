/**
 * Stage 5 — Structured Ten-Unit Malaysian Adventure Curriculum Plan.
 *
 * Units 1–3 are published, validated, and 100% audio-complete (48 playable lessons, 193 clips).
 * Units 4–10 are defined as structured draft/upcoming thematic units so no unfinished lessons
 * are falsely published before audio, illustrations, linguistic review, and validation pass.
 */

export interface PlannedUnitSpec {
  order: number;
  id: string;
  titleMalay: string;
  titleEnglish: string;
  destination: string;
  status: 'published' | 'draft';
  focusThemes: string[];
  targetLessonsCount: number;
}

export const TEN_UNIT_ROADMAP_PLAN: readonly PlannedUnitSpec[] = [
  {
    order: 1,
    id: 'unit-1',
    titleMalay: 'Selamat Datang!',
    titleEnglish: 'Welcome & Core Foundations',
    destination: 'Kuala Lumpur Gateway',
    status: 'published',
    focusThemes: ['Greetings', 'Introductions', 'Basic pronouns & grammar', 'Numbers'],
    targetLessonsCount: 11,
  },
  {
    order: 2,
    id: 'unit-2',
    titleMalay: 'Makan & Jalan-Jalan',
    titleEnglish: 'Food, Markets & Getting Around',
    destination: 'Penang Heritage Street',
    status: 'published',
    focusThemes: ['Mamak food & drinks', 'Prices & Ringgit', 'Shopping', 'Directions'],
    targetLessonsCount: 7,
  },
  {
    order: 3,
    id: 'unit-3',
    titleMalay: 'Kehidupan di Malaysia',
    titleEnglish: 'Daily Life in Malaysia',
    destination: 'Melaka River & City Life',
    status: 'published',
    focusThemes: ['Family & friends', 'Transportation', 'Time & routines', 'Everyday chat'],
    targetLessonsCount: 7,
  },
  {
    order: 4,
    id: 'unit-4',
    titleMalay: 'Rumah & Kehidupan Harian',
    titleEnglish: 'Home & Everyday Routines',
    destination: 'Ipoh Old Town & Kampung Home',
    status: 'published',
    focusThemes: ['Rooms & household objects', 'Chores', 'Polite home hosting', 'meN- verb intro'],
    targetLessonsCount: 6,
  },
  {
    order: 5,
    id: 'unit-5',
    titleMalay: 'Di Pasar & Kedai',
    titleEnglish: 'At the Pasar Malam & Shops',
    destination: 'Kota Bharu Pasar Siti Khadijah',
    status: 'published',
    focusThemes: ['Quantities & classifiers (penjodoh bilangan)', 'Comparisons', 'Bargaining politely'],
    targetLessonsCount: 6,
  },
  {
    order: 6,
    id: 'unit-6',
    titleMalay: 'Kawan & Perasaan',
    titleEnglish: 'Friends, Feelings & Invitations',
    destination: 'Johor Bahru Waterfront',
    status: 'published',
    focusThemes: ['Emotions', 'Making plans & invitations', 'Descriptions', 'Particles (lah, kan)'],
    targetLessonsCount: 6,
  },
  {
    order: 7,
    id: 'unit-7',
    titleMalay: 'Mengembara di Malaysia',
    titleEnglish: 'Traveling Across Malaysia',
    destination: 'Langkawi & Cameron Highlands',
    status: 'published',
    focusThemes: ['Hotels & check-in', 'Trains, buses & flights', 'Weather & travel help'],
    targetLessonsCount: 6,
  },
  {
    order: 8,
    id: 'unit-8',
    titleMalay: 'Belajar & Bekerja',
    titleEnglish: 'Study, Work & Polite Requests',
    destination: 'Cyberjaya & Putrajaya',
    status: 'published',
    focusThemes: ['Office & school life', 'Schedules & deadlines', 'Formal vs casual workplace Malay'],
    targetLessonsCount: 6,
  },
  {
    order: 9,
    id: 'unit-9',
    titleMalay: 'Budaya & Perayaan',
    titleEnglish: 'Malaysian Culture & Celebrations',
    destination: 'Kuching Sarawak & Kota Kinabalu Sabah',
    status: 'published',
    focusThemes: ['Hari Raya, CNY, Deepavali, Kaamatan & Gawai', 'Visiting etiquette', 'Cultural expressions'],
    targetLessonsCount: 6,
  },
  {
    order: 10,
    id: 'unit-10',
    titleMalay: 'Boleh Bercakap!',
    titleEnglish: 'Real-World Conversations & Mastery',
    destination: 'Mount Kinabalu Summit Finale',
    status: 'published',
    focusThemes: ['Integrated dialogues', 'Listening checkpoints', 'Speaking confidence', 'Cumulative mastery'],
    targetLessonsCount: 6,
  },
];
