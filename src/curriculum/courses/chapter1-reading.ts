import type {
  CourseDirection,
  Exercise,
  Lesson,
  ReadingPassage,
  Unit,
  VocabularyEntry,
} from '../types';

/**
 * Chapter 1 Dedicated "Read & Understand" Curriculum (Units 1–10 · Both Courses)
 *
 * 1 original, authentic reading lesson per unit for both English -> Malay (10 lessons)
 * and Malay -> English (10 lessons) = 20 new playable lessons (100 exercises).
 * Genres: signs, menus, short everyday messages, notices, basic instructions, descriptions.
 * Exercise mix: main idea, True/False, specific detail, sentence ordering, short written response.
 * Audio playback is optional; all clips reuse verified Kore/Aoede MP3s (AED 0).
 * All items carry `reviewStatus: 'REVIEW_REQUIRED'` pending native educator review.
 */

interface Ch1ReadingSpec {
  unitOrder: number;
  title: string;
  subtitle: string;
  objective: string;
  passage: ReadingPassage;
  culturalNote: string;
  mainIdeaQ: { prompt: string; options: [string, string, string]; why: string };
  trueFalseQ: { statement: string; isTrue: boolean; why: string };
  detailQ: { prompt: string; options: [string, string, string]; why: string };
  orderQ: { prompt: string; tokens: string[]; distractors: string[]; answer: string; why: string };
  writeQ: { prompt: string; answer: string; variants: string[]; why: string };
  audioId: string;
  audioText: string;
  vocab: [
    { lemma: string; meaning: string; example: string; exampleTrans: string },
    { lemma: string; meaning: string; example: string; exampleTrans: string },
  ];
}

function buildReadingLesson(courseId: CourseDirection, unitId: string, spec: Ch1ReadingSpec): Lesson {
  const isMs = courseId === 'ms-to-en';
  const prefix = isMs ? 'ms-en' : 'en-ms';
  const lang = isMs ? ('en-US' as const) : ('ms-MY' as const);
  const lid = `${prefix}-u${spec.unitOrder}-read`;

  const vocabEntries: VocabularyEntry[] = spec.vocab.map((v, i) => ({
    id: `vocab-${lid}-${i + 1}`,
    courseId,
    lessonId: lid,
    lemma: v.lemma,
    meaning: v.meaning,
    standardForm: v.lemma,
    conversationalForms: [v.lemma],
    register: 'both',
    exampleSentence: v.example,
    exampleTranslation: v.exampleTrans,
    audioId: spec.audioId,
    audioText: spec.audioText,
    audioLang: lang,
    tags: ['chapter-1', 'reading', `unit-${spec.unitOrder}`],
    reviewStatus: 'REVIEW_REQUIRED',
  }));

  const tfTrueLabel = isMs ? 'Betul (True)' : 'True';
  const tfFalseLabel = isMs ? 'Salah (False)' : 'False';
  const tfCorrectId = spec.trueFalseQ.isTrue ? 'a' : 'b';
  const tfCorrectLabel = spec.trueFalseQ.isTrue ? tfTrueLabel : tfFalseLabel;

  const exercises: Exercise[] = [
    {
      id: `${lid}-ex1`,
      type: 'multiple-choice',
      prompt: spec.mainIdeaQ.prompt,
      subprompt: `${spec.passage.title}: "${spec.passage.text}"`,
      options: [
        { id: 'a', label: spec.mainIdeaQ.options[0] },
        { id: 'b', label: spec.mainIdeaQ.options[1] },
        { id: 'c', label: spec.mainIdeaQ.options[2] },
      ],
      correctOptionId: 'a',
      standardAnswer: spec.mainIdeaQ.options[0],
      acceptedVariants: [spec.mainIdeaQ.options[0]],
      explanation: spec.mainIdeaQ.why,
      register: 'both',
      audioId: spec.audioId,
      audioText: spec.audioText,
      audioLang: lang,
      sourceNotes: `Chapter 1 Unit ${spec.unitOrder} Reading Main Idea`,
      reviewStatus: 'REVIEW_REQUIRED',
    },
    {
      id: `${lid}-ex2`,
      type: 'multiple-choice',
      prompt: isMs
        ? `Betul atau Salah? "${spec.trueFalseQ.statement}"`
        : `True or False? "${spec.trueFalseQ.statement}"`,
      subprompt: `"${spec.passage.text}"`,
      options: [
        { id: 'a', label: tfTrueLabel },
        { id: 'b', label: tfFalseLabel },
      ],
      correctOptionId: tfCorrectId,
      standardAnswer: tfCorrectLabel,
      acceptedVariants: [tfCorrectLabel],
      explanation: spec.trueFalseQ.why,
      register: 'both',
      audioId: spec.audioId,
      audioText: spec.audioText,
      audioLang: lang,
      sourceNotes: `Chapter 1 Unit ${spec.unitOrder} Reading True/False`,
      reviewStatus: 'REVIEW_REQUIRED',
    },
    {
      id: `${lid}-ex3`,
      type: 'multiple-choice',
      prompt: spec.detailQ.prompt,
      subprompt: `"${spec.passage.text}"`,
      options: [
        { id: 'a', label: spec.detailQ.options[1] },
        { id: 'b', label: spec.detailQ.options[0] },
        { id: 'c', label: spec.detailQ.options[2] },
      ],
      correctOptionId: 'b',
      standardAnswer: spec.detailQ.options[0],
      acceptedVariants: [spec.detailQ.options[0]],
      explanation: spec.detailQ.why,
      register: 'both',
      audioId: spec.audioId,
      audioText: spec.audioText,
      audioLang: lang,
      sourceNotes: `Chapter 1 Unit ${spec.unitOrder} Reading Detail`,
      reviewStatus: 'REVIEW_REQUIRED',
    },
    {
      id: `${lid}-ex4`,
      type: 'sentence-builder',
      prompt: spec.orderQ.prompt,
      tokens: spec.orderQ.tokens,
      distractors: spec.orderQ.distractors,
      standardAnswer: spec.orderQ.answer,
      acceptedVariants: [spec.orderQ.answer],
      explanation: spec.orderQ.why,
      register: 'both',
      audioId: spec.audioId,
      audioText: spec.audioText,
      audioLang: lang,
      sourceNotes: `Chapter 1 Unit ${spec.unitOrder} Reading Sentence Order`,
      reviewStatus: 'REVIEW_REQUIRED',
    },
    {
      id: `${lid}-ex5`,
      type: 'translation',
      prompt: spec.writeQ.prompt,
      placeholder: isMs ? 'Tulis jawapan ringkas anda...' : 'Write your short response...',
      standardAnswer: spec.writeQ.answer,
      acceptedVariants: spec.writeQ.variants,
      explanation: spec.writeQ.why,
      register: 'both',
      audioId: spec.audioId,
      audioText: spec.audioText,
      audioLang: lang,
      sourceNotes: `Chapter 1 Unit ${spec.unitOrder} Reading Written Response`,
      reviewStatus: 'REVIEW_REQUIRED',
    },
  ];

  return {
    id: lid,
    courseId,
    unitId,
    order: 99, // re-sequenced automatically by course loader
    lessonKind: 'reading',
    title: isMs ? `Baca & Faham: ${spec.title}` : `Read & Understand: ${spec.title}`,
    subtitle: spec.subtitle,
    estimatedMinutes: 4,
    objective: spec.objective,
    status: 'playable',
    registerFocus: {
      standardForm: spec.passage.text,
      conversationalForm: spec.writeQ.answer,
      contextNote: isMs
        ? 'Baca petikan dahulu sebelum menyemak terjemahan pilihan.'
        : 'Read the passage first before opening the optional translation.',
      doNotOvergeneralize: isMs
        ? 'Audio hanyalah bantuan pilihan — uji kefahaman bacaan secara berdikari.'
        : 'Audio playback is optional — test reading comprehension independently.',
    },
    readingPassage: {
      ...spec.passage,
      audioId: spec.audioId,
      audioText: spec.audioText,
      audioLang: lang,
    },
    culturalMicroNote: spec.culturalNote,
    reviewTags: ['chapter-1', 'reading', `unit-${spec.unitOrder}`],
    reviewStatus: 'REVIEW_REQUIRED',
    vocabulary: vocabEntries,
    exercises,
  };
}

const EN_MS_CH1_READINGS: Ch1ReadingSpec[] = [
  {
    unitOrder: 1,
    title: 'KL Welcome Sign',
    subtitle: 'Reading a friendly Malaysian welcome board',
    objective: 'Read a short welcome sign and spot key greeting words.',
    passage: {
      title: 'Papan Selamat Datang',
      genre: 'sign',
      text: 'Selamat datang ke Kuala Lumpur! Selamat pagi dan terima kasih kerana melawat.',
      translation: 'Welcome to Kuala Lumpur! Good morning and thank you for visiting.',
      highlightedWords: [
        { word: 'Selamat datang', meaning: 'Welcome' },
        { word: 'Selamat pagi', meaning: 'Good morning' },
        { word: 'terima kasih', meaning: 'thank you' },
      ],
    },
    culturalNote: 'Welcome boards at Malaysian airports and hotels greet every guest with "Selamat datang".',
    mainIdeaQ: { prompt: 'What is the main purpose of this sign?', options: ['To welcome visitors to Kuala Lumpur', 'To sell train tickets', 'To close a restaurant'], why: '"Selamat datang ke Kuala Lumpur" warmly welcomes visitors.' },
    trueFalseQ: { statement: 'The sign includes a morning greeting.', isTrue: true, why: '"Selamat pagi" means good morning.' },
    detailQ: { prompt: 'Which city is named on the sign?', options: ['Kuala Lumpur', 'Ipoh', 'Kuching'], why: 'The sign specifically welcomes guests to Kuala Lumpur.' },
    orderQ: { prompt: 'Order the welcome greeting:', tokens: ['Selamat', 'datang', 'ke', 'Malaysia'], distractors: ['malam'], answer: 'Selamat datang ke Malaysia', why: '"Selamat datang ke..." = Welcome to...' },
    writeQ: { prompt: 'Write "Thank you" in Malay:', answer: 'Terima kasih', variants: ['terima kasih', 'Terima kasih.'], why: '"Terima kasih" is universal polite Malay.' },
    audioId: 'ms-my-selamat-pagi',
    audioText: 'Selamat pagi',
    vocab: [
      { lemma: 'Selamat datang', meaning: 'Welcome', example: 'Selamat datang ke Kuala Lumpur!', exampleTrans: 'Welcome to Kuala Lumpur!' },
      { lemma: 'Terima kasih', meaning: 'Thank you', example: 'Terima kasih kerana melawat.', exampleTrans: 'Thank you for visiting.' },
    ],
  },
  {
    unitOrder: 2,
    title: 'Mamak Stall Menu',
    subtitle: 'Reading drinks, dishes & prices on a local menu',
    objective: 'Read a short mamak menu and find prices and items.',
    passage: {
      title: 'Menu Restoran Mamak',
      genre: 'menu',
      text: 'Teh tarik kurang manis: RM 3. Nasi lemak ayam: RM 8. Roti canai: RM 2. Sila bayar di kaunter.',
      translation: 'Pulled tea less sweet: RM 3. Coconut rice with chicken: RM 8. Flatbread: RM 2. Please pay at the counter.',
      highlightedWords: [
        { word: 'kurang manis', meaning: 'less sweet' },
        { word: 'kaunter', meaning: 'counter' },
      ],
    },
    culturalNote: 'Malaysian mamak menus list prices in RM (Ringgit Malaysia) and welcome custom requests like "kurang manis".',
    mainIdeaQ: { prompt: 'Where would you see this text?', options: ['At a Malaysian mamak restaurant', 'At a post office', 'At a hospital'], why: 'Teh tarik, nasi lemak, and roti canai are classic mamak staples.' },
    trueFalseQ: { statement: 'Roti canai costs RM 8.', isTrue: false, why: 'Roti canai is RM 2; nasi lemak ayam is RM 8.' },
    detailQ: { prompt: 'Where should customers pay?', options: ['At the counter', 'At the train station', 'Outside the shop'], why: '"Sila bayar di kaunter" = Please pay at the counter.' },
    orderQ: { prompt: 'Order a less-sweet tea:', tokens: ['Teh', 'tarik', 'kurang', 'manis'], distractors: ['mahal'], answer: 'Teh tarik kurang manis', why: 'Drink first, then "kurang manis" (less sweet).' },
    writeQ: { prompt: 'Write "Less sweet" in Malay:', answer: 'Kurang manis', variants: ['kurang manis', 'Kurang manis.'], why: 'Essential phrase at every Malaysian drink stall!' },
    audioId: 'ms-my-teh-tarik',
    audioText: 'Teh tarik',
    vocab: [
      { lemma: 'Kurang manis', meaning: 'Less sweet', example: 'Teh tarik kurang manis satu.', exampleTrans: 'One pulled tea less sweet.' },
      { lemma: 'Bayar di kaunter', meaning: 'Pay at the counter', example: 'Sila bayar di kaunter.', exampleTrans: 'Please pay at the counter.' },
    ],
  },
  {
    unitOrder: 3,
    title: 'LRT Station Notice',
    subtitle: 'Reading a short public transport sign',
    objective: 'Read a Malaysian LRT station notice and understand key directions.',
    passage: {
      title: 'Notis Stesen LRT',
      genre: 'notice',
      text: 'Stesen KLCC: Pintu dibuka pada pukul enam pagi. Sila beratur dan jaga barang anda.',
      translation: 'KLCC Station: Doors open at six in the morning. Please queue and watch your belongings.',
      highlightedWords: [
        { word: 'dibuka', meaning: 'opens / is opened' },
        { word: 'beratur', meaning: 'queue / line up' },
      ],
    },
    culturalNote: 'Malaysian LRT and MRT notices use clear, polite "Sila..." instructions.',
    mainIdeaQ: { prompt: 'What is this notice about?', options: ['Station opening time and passenger etiquette', 'A hotel buffet', 'A weekend festival'], why: 'It states when KLCC station opens and reminds passengers to queue.' },
    trueFalseQ: { statement: 'KLCC Station opens at 6 AM.', isTrue: true, why: '"Pukul enam pagi" = 6 in the morning.' },
    detailQ: { prompt: 'What does "Sila beratur" ask passengers to do?', options: ['Please queue up', 'Please run fast', 'Please sit down'], why: '"Beratur" means to line up / queue.' },
    orderQ: { prompt: 'Build the polite notice:', tokens: ['Sila', 'beratur', 'di', 'sini'], distractors: ['bukan'], answer: 'Sila beratur di sini', why: '"Sila beratur di sini" = Please queue here.' },
    writeQ: { prompt: 'Write "Good morning" in Malay:', answer: 'Selamat pagi', variants: ['selamat pagi', 'Selamat pagi.'], why: 'Great greeting for morning commuters.' },
    audioId: 'ms-my-tumpang-tanya-lrt',
    audioText: 'Tumpang tanya, di mana stesen LRT?',
    vocab: [
      { lemma: 'Sila beratur', meaning: 'Please queue', example: 'Sila beratur dengan teratur.', exampleTrans: 'Please queue neatly.' },
      { lemma: 'Jaga barang anda', meaning: 'Watch your belongings', example: 'Sila jaga barang anda.', exampleTrans: 'Please watch your belongings.' },
    ],
  },
  {
    unitOrder: 4,
    title: 'House Note on the Fridge',
    subtitle: 'Reading a short family note at home',
    objective: 'Read a brief Malay home message and identify rooms and chores.',
    passage: {
      title: 'Nota di Dapur',
      genre: 'message',
      text: 'Sila masuk! Dapur sudah bersih. Tolong kemas bilik tidur sebelum petang.',
      translation: 'Please come in! The kitchen is already clean. Please tidy the bedroom before evening.',
      highlightedWords: [
        { word: 'dapur', meaning: 'kitchen' },
        { word: 'bilik tidur', meaning: 'bedroom' },
      ],
    },
    culturalNote: 'Family notes at home are warm and direct, using "tolong" (please help) for chores.',
    mainIdeaQ: { prompt: 'What is this short note about?', options: ['Rooms and tidying up at home', 'Buying apples at a shop', 'Taking a bus'], why: 'Mentions the clean kitchen and tidying the bedroom.' },
    trueFalseQ: { statement: 'The kitchen is already clean.', isTrue: true, why: '"Dapur sudah bersih" = The kitchen is already clean.' },
    detailQ: { prompt: 'Which room needs to be tidied?', options: ['The bedroom', 'The office', 'The hotel lobby'], why: '"Tolong kemas bilik tidur" = Please tidy the bedroom.' },
    orderQ: { prompt: 'Order the sentence:', tokens: ['Dapur', 'ini', 'sangat', 'bersih'], distractors: ['mahal'], answer: 'Dapur ini sangat bersih', why: 'Noun + ini + sangat + adjective.' },
    writeQ: { prompt: 'Write "Please come in" in Malay:', answer: 'Sila masuk', variants: ['sila masuk', 'Sila masuk.', 'Jemput masuk'], why: '"Sila masuk" warmly welcomes guests.' },
    audioId: 'ms-my-sila-masuk',
    audioText: 'Sila masuk',
    vocab: [
      { lemma: 'Dapur bersih', meaning: 'Clean kitchen', example: 'Dapur sudah bersih.', exampleTrans: 'The kitchen is already clean.' },
      { lemma: 'Kemas bilik tidur', meaning: 'Tidy the bedroom', example: 'Tolong kemas bilik tidur.', exampleTrans: 'Please tidy the bedroom.' },
    ],
  },
  {
    unitOrder: 5,
    title: 'Pasar Malam Fruit Sign',
    subtitle: 'Reading prices & quantities at a night market',
    objective: 'Read a market stall sign with classifiers and prices.',
    passage: {
      title: 'Gerai Buah Pasar Malam',
      genre: 'sign',
      text: 'Epal segar! Tiga biji epal hanya RM 5. Sangat murah! Kedai ini lebih murah hari ini.',
      translation: 'Fresh apples! Three apples only RM 5. Very cheap! This shop is cheaper today.',
      highlightedWords: [
        { word: 'tiga biji epal', meaning: 'three apples' },
        { word: 'sangat murah', meaning: 'very cheap' },
      ],
    },
    culturalNote: 'Fruit stalls use the classifier "biji" for small round fruits like apples and oranges.',
    mainIdeaQ: { prompt: 'What is being sold at this stall?', options: ['Fresh apples', 'Jackets', 'Hotel rooms'], why: '"Epal segar" = fresh apples.' },
    trueFalseQ: { statement: 'Three apples cost RM 5.', isTrue: true, why: '"Tiga biji epal hanya RM 5."' },
    detailQ: { prompt: 'What does "sangat murah" tell shoppers?', options: ['It is very cheap', 'It is closed', 'It is spicy'], why: '"Sangat murah" = very cheap.' },
    orderQ: { prompt: 'Build the fruit phrase:', tokens: ['Tiga', 'biji', 'epal', 'murah'], distractors: ['orang'], answer: 'Tiga biji epal murah', why: 'Use "biji" for round fruits.' },
    writeQ: { prompt: 'Write "Very cheap" in Malay:', answer: 'Sangat murah', variants: ['sangat murah', 'Sangat murah.'], why: 'Great market phrase!' },
    audioId: 'ms-my-sangat-murah',
    audioText: 'Sangat murah',
    vocab: [
      { lemma: 'Tiga biji epal', meaning: 'Three apples', example: 'Tiga biji epal RM 5.', exampleTrans: 'Three apples are RM 5.' },
      { lemma: 'Lebih murah', meaning: 'Cheaper', example: 'Kedai ini lebih murah.', exampleTrans: 'This shop is cheaper.' },
    ],
  },
  {
    unitOrder: 6,
    title: 'Friend\'s Text Message',
    subtitle: 'Reading a casual Malaysian text message',
    objective: 'Read a short text from a friend and spot feelings and invitations.',
    passage: {
      title: 'Mesej daripada Aina',
      genre: 'message',
      text: 'Hai! Hari ini saya gembira dan tidak penat. Jom keluar minum kopi dengan kawan-kawan!',
      translation: 'Hi! Today I am happy and not tired. Let\'s go out for coffee with friends!',
      highlightedWords: [
        { word: 'gembira', meaning: 'happy' },
        { word: 'tidak penat', meaning: 'not tired' },
        { word: 'Jom keluar', meaning: 'Let\'s go out' },
      ],
    },
    culturalNote: '"Jom!" (Let\'s!) is Malaysia\'s favourite warm invitation word in texts and speech.',
    mainIdeaQ: { prompt: 'What is Aina inviting you to do?', options: ['Go out for coffee with friends', 'Clean the kitchen', 'Visit a clinic'], why: '"Jom keluar minum kopi dengan kawan-kawan!"' },
    trueFalseQ: { statement: 'Aina says she is very tired today.', isTrue: false, why: 'She says "tidak penat" (not tired).' },
    detailQ: { prompt: 'How does Aina feel today?', options: ['Happy', 'Angry', 'Sick'], why: '"Saya gembira" = I am happy.' },
    orderQ: { prompt: 'Build the invitation:', tokens: ['Jom', 'keluar', 'dengan', 'kawan'], distractors: ['bukan'], answer: 'Jom keluar dengan kawan', why: '"Jom keluar dengan kawan" = Let\'s go out with friends.' },
    writeQ: { prompt: 'Write "I am happy" in Malay:', answer: 'Saya gembira', variants: ['saya gembira', 'Saya gembira.'], why: 'Clear and warm.' },
    audioId: 'ms-my-saya-gembira',
    audioText: 'Saya gembira',
    vocab: [
      { lemma: 'Saya gembira', meaning: 'I am happy', example: 'Hari ini saya gembira.', exampleTrans: 'Today I am happy.' },
      { lemma: 'Jom keluar', meaning: 'Let\'s go out', example: 'Jom keluar petang ini!', exampleTrans: 'Let\'s go out this afternoon!' },
    ],
  },
  {
    unitOrder: 7,
    title: 'Hotel Check-In Card',
    subtitle: 'Reading a short Malaysian hotel desk note',
    objective: 'Read a hotel reception card and spot key travel details.',
    passage: {
      title: 'Kad Daftar Masuk Hotel',
      genre: 'notice',
      text: 'Selamat datang! Ini kunci bilik anda. Bas ke lapangan terbang bertolak pukul sembilan pagi. Selamat jalan!',
      translation: 'Welcome! Here is your room key. The bus to the airport departs at nine in the morning. Have a safe trip!',
      highlightedWords: [
        { word: 'kunci bilik', meaning: 'room key' },
        { word: 'bertolak', meaning: 'departs' },
      ],
    },
    culturalNote: '"Selamat jalan" wishes a traveller a safe journey as they depart.',
    mainIdeaQ: { prompt: 'Where would you receive this card?', options: ['At a hotel reception desk', 'At a fruit stall', 'At a sports stadium'], why: 'Hands over a room key and airport bus departure time.' },
    trueFalseQ: { statement: 'The airport bus departs at 9 AM.', isTrue: true, why: '"Bertolak pukul sembilan pagi" = departs at 9 AM.' },
    detailQ: { prompt: 'What does "kunci bilik" mean?', options: ['Room key', 'Receipt', 'Umbrella'], why: '"Kunci" = key, "bilik" = room.' },
    orderQ: { prompt: 'Build the polite help request:', tokens: ['Boleh', 'tolong', 'saya', 'sekejap'], distractors: ['bukan'], answer: 'Boleh tolong saya sekejap', why: 'Polite phrase for hotel or travel help.' },
    writeQ: { prompt: 'Write "Have a safe trip" in Malay:', answer: 'Selamat jalan', variants: ['selamat jalan', 'Selamat jalan.'], why: 'Classic warm Malaysian farewell.' },
    audioId: 'ms-my-selamat-jalan',
    audioText: 'Selamat jalan',
    vocab: [
      { lemma: 'Kunci bilik', meaning: 'Room key', example: 'Ini kunci bilik anda.', exampleTrans: 'Here is your room key.' },
      { lemma: 'Selamat jalan', meaning: 'Have a safe trip', example: 'Selamat jalan ke Pulau Pinang!', exampleTrans: 'Safe travels to Penang!' },
    ],
  },
  {
    unitOrder: 8,
    title: 'Office Schedule Note',
    subtitle: 'Reading a short workplace update',
    objective: 'Read a workplace note with time markers (sudah / akan).',
    passage: {
      title: 'Nota Pejabat',
      genre: 'message',
      text: 'Pagi ini pejabat sangat sibuk. Kita akan ada mesyuarat pukul sepuluh. Saya sudah makan sarapan.',
      translation: 'This morning the office is very busy. We will have a meeting at ten. I have already eaten breakfast.',
      highlightedWords: [
        { word: 'pejabat', meaning: 'office' },
        { word: 'akan', meaning: 'will (future)' },
        { word: 'mesyuarat', meaning: 'meeting' },
      ],
    },
    culturalNote: 'Malay uses "sudah" (already) and "akan" (will) instead of changing verb tenses.',
    mainIdeaQ: { prompt: 'What is happening at ten o\'clock?', options: ['A meeting', 'A festival', 'A badminton match'], why: '"Kita akan ada mesyuarat pukul sepuluh."' },
    trueFalseQ: { statement: 'The office is quiet this morning.', isTrue: false, why: 'The note says "pejabat sangat sibuk" (very busy).' },
    detailQ: { prompt: 'Has the writer eaten breakfast yet?', options: ['Yes, already', 'No, not yet', 'Tomorrow'], why: '"Saya sudah makan sarapan" = I have already eaten breakfast.' },
    orderQ: { prompt: 'Build the future sentence:', tokens: ['Saya', 'akan', 'pergi', 'esok'], distractors: ['bukan'], answer: 'Saya akan pergi esok', why: '"Akan" marks future action.' },
    writeQ: { prompt: 'Write "Already eaten" in Malay:', answer: 'Sudah makan', variants: ['sudah makan', 'Sudah makan.'], why: 'Common everyday phrase in Malaysia.' },
    audioId: 'ms-my-sudah-makan',
    audioText: 'Sudah makan',
    vocab: [
      { lemma: 'Mesyuarat', meaning: 'Meeting', example: 'Kita ada mesyuarat hari ini.', exampleTrans: 'We have a meeting today.' },
      { lemma: 'Sudah makan', meaning: 'Already eaten', example: 'Saya sudah makan.', exampleTrans: 'I have already eaten.' },
    ],
  },
  {
    unitOrder: 9,
    title: 'Hari Raya Open House Card',
    subtitle: 'Reading a Malaysian festive invitation',
    objective: 'Read a warm Rumah Terbuka invitation and spot cultural expressions.',
    passage: {
      title: 'Jemputan Rumah Terbuka',
      genre: 'invitation',
      text: 'Selamat Hari Raya! Jemput makan di rumah terbuka kami bersama kawan-kawan. Makanan sedap dan tidak terlalu pedas.',
      translation: 'Happy Hari Raya! Please enjoy food at our open house with friends. The food is delicious and not too spicy.',
      highlightedWords: [
        { word: 'Rumah terbuka', meaning: 'Open house' },
        { word: 'Jemput makan', meaning: 'Please eat / help yourself' },
      ],
    },
    culturalNote: '"Rumah terbuka" (open house) is a beloved Malaysian tradition welcoming neighbours and friends of all backgrounds.',
    mainIdeaQ: { prompt: 'What event is this card inviting you to?', options: ['A Hari Raya open house', 'An office meeting', 'A hotel check-in'], why: 'Greets with "Selamat Hari Raya!" and invites guests to a "rumah terbuka".' },
    trueFalseQ: { statement: 'The food is described as very spicy.', isTrue: false, why: 'It says "tidak terlalu pedas" (not too spicy).' },
    detailQ: { prompt: 'What does "Jemput makan" mean?', options: ['Please eat / help yourself', 'Please queue', 'Please pay'], why: 'Warm host phrase inviting guests to enjoy the food.' },
    orderQ: { prompt: 'Build the festive greeting:', tokens: ['Selamat', 'Hari', 'Raya'], distractors: ['sibuk'], answer: 'Selamat Hari Raya', why: 'Warm festive Malaysian greeting.' },
    writeQ: { prompt: 'Write "Please eat" in Malay:', answer: 'Jemput makan', variants: ['jemput makan', 'Jemput makan.'], why: 'Classic Malaysian hospitality phrase.' },
    audioId: 'ms-my-jemput-makan',
    audioText: 'Jemput makan',
    vocab: [
      { lemma: 'Rumah terbuka', meaning: 'Open house', example: 'Jemput datang ke rumah terbuka kami.', exampleTrans: 'Please come to our open house.' },
      { lemma: 'Jemput makan', meaning: 'Please eat', example: 'Jemput makan, makanan masih panas.', exampleTrans: 'Please eat, the food is still hot.' },
    ],
  },
  {
    unitOrder: 10,
    title: 'Chapter 1 Milestone Letter',
    subtitle: 'Reading a short celebration message',
    objective: 'Read a Chapter 1 graduation note combining Units 1–10 vocabulary.',
    passage: {
      title: 'Tahniah, Peneroka!',
      genre: 'story',
      text: 'Tahniah! Anda sudah belajar sepuluh unit. Saya pun suka belajar setiap hari. Tak apalah kalau salah, kita masih belajar!',
      translation: 'Congratulations! You have studied ten units. I also like learning every day. It is totally fine if you make a mistake, we are still learning!',
      highlightedWords: [
        { word: 'Tahniah', meaning: 'Congratulations' },
        { word: 'Tak apalah', meaning: 'It is totally fine' },
        { word: 'masih belajar', meaning: 'still learning' },
      ],
    },
    culturalNote: '"Tak apalah" with the warm particle "-lah" reassures friends kindly.',
    mainIdeaQ: { prompt: 'What is the message celebrating?', options: ['Finishing ten units of learning', 'Booking a flight', 'Buying fruit'], why: '"Anda sudah belajar sepuluh unit."' },
    trueFalseQ: { statement: 'The note says making mistakes is totally fine while learning.', isTrue: true, why: '"Tak apalah kalau salah, kita masih belajar!"' },
    detailQ: { prompt: 'What does "masih belajar" mean?', options: ['Still learning', 'Already finished work', 'Going home'], why: '"Masih" = still; "belajar" = learning.' },
    orderQ: { prompt: 'Build the encouraging sentence:', tokens: ['Saya', 'masih', 'belajar', 'Melayu'], distractors: ['bukan'], answer: 'Saya masih belajar Melayu', why: 'Humble and natural phrase.' },
    writeQ: { prompt: 'Write "I am still learning" in Malay:', answer: 'Saya masih belajar', variants: ['saya masih belajar', 'Saya masih belajar.'], why: 'Warm, confident Chapter 1 milestone phrase!' },
    audioId: 'ms-my-masih-belajar',
    audioText: 'Saya masih belajar',
    vocab: [
      { lemma: 'Tahniah', meaning: 'Congratulations', example: 'Tahniah atas kejayaan anda!', exampleTrans: 'Congratulations on your success!' },
      { lemma: 'Tak apalah', meaning: 'It is totally fine', example: 'Tak apalah, cuba lagi.', exampleTrans: 'It is totally fine, try again.' },
    ],
  },
];

const MS_EN_CH1_READINGS: Ch1ReadingSpec[] = [
  {
    unitOrder: 1,
    title: 'Papan Selamat Datang',
    subtitle: 'Membaca papan tanda ucapan dalam Bahasa Inggeris',
    objective: 'Membaca papan tanda ringkas dan mengenal pasti ucapan sopan.',
    passage: {
      title: 'Welcome Sign',
      genre: 'sign',
      text: 'Welcome to Kuala Lumpur! Good morning, and thank you for visiting.',
      translation: 'Selamat datang ke Kuala Lumpur! Selamat pagi, dan terima kasih kerana melawat.',
      highlightedWords: [
        { word: 'Welcome', meaning: 'Selamat datang' },
        { word: 'Good morning', meaning: 'Selamat pagi' },
      ],
    },
    culturalNote: 'Papan tanda antarabangsa di lapangan terbang dan hotel lazimnya bermula dengan "Welcome to...".',
    mainIdeaQ: { prompt: 'Apakah tujuan utama papan tanda ini?', options: ['Mengalu-alukan pelawat ke Kuala Lumpur', 'Menjual tiket bas', 'Menutup kedai'], why: '"Welcome to Kuala Lumpur" mengalu-alukan pelawat.' },
    trueFalseQ: { statement: 'Papan tanda itu menyebut ucapan selamat pagi.', isTrue: true, why: '"Good morning" bermaksud selamat pagi.' },
    detailQ: { prompt: 'Bandar manakah yang disebut?', options: ['Kuala Lumpur', 'Ipoh', 'Kuching'], why: 'Disebut secara jelas: "Welcome to Kuala Lumpur".' },
    orderQ: { prompt: 'Susun ucapan selamat datang:', tokens: ['Welcome', 'to', 'Malaysia'], distractors: ['night'], answer: 'Welcome to Malaysia', why: '"Welcome to..." = Selamat datang ke...' },
    writeQ: { prompt: 'Tulis "Terima kasih" dalam Bahasa Inggeris:', answer: 'Thank you', variants: ['thank you', 'Thank you.'], why: 'Ucapan penghargaan paling asas.' },
    audioId: 'en-us-good-morning',
    audioText: 'Good morning',
    vocab: [
      { lemma: 'Welcome', meaning: 'Selamat datang', example: 'Welcome to Kuala Lumpur!', exampleTrans: 'Selamat datang ke Kuala Lumpur!' },
      { lemma: 'Thank you', meaning: 'Terima kasih', example: 'Thank you for visiting.', exampleTrans: 'Terima kasih kerana melawat.' },
    ],
  },
  {
    unitOrder: 2,
    title: 'Menu Kafe Harian',
    subtitle: 'Membaca menu minuman, makanan & harga',
    objective: 'Membaca menu kafe Inggeris dan mengenal pasti harga.',
    passage: {
      title: 'Cafe Menu',
      genre: 'menu',
      text: 'Iced tea, less sugar: RM 4. Chicken rice: RM 9. Toast: RM 3. Please pay at the counter.',
      translation: 'Teh ais, kurang gula: RM 4. Nasi ayam: RM 9. Roti bakar: RM 3. Sila bayar di kaunter.',
      highlightedWords: [
        { word: 'less sugar', meaning: 'kurang manis / kurang gula' },
        { word: 'counter', meaning: 'kaunter' },
      ],
    },
    culturalNote: '"Less sugar" ialah padanan paling tepat dan difahami di seluruh dunia bagi "kurang manis".',
    mainIdeaQ: { prompt: 'Di manakah anda akan melihat teks ini?', options: ['Di kafe atau restoran', 'Di pejabat pos', 'Di klinik'], why: 'Menyenaraikan minuman, makanan, dan harga.' },
    trueFalseQ: { statement: 'Roti bakar berharga RM 9.', isTrue: false, why: 'Roti bakar berharga RM 3; nasi ayam berharga RM 9.' },
    detailQ: { prompt: 'Di manakah pelanggan perlu membayar?', options: ['Di kaunter', 'Di stesen kereta api', 'Di luar kedai'], why: '"Please pay at the counter."' },
    orderQ: { prompt: 'Susun pesanan minuman:', tokens: ['Iced', 'tea,', 'less', 'sugar'], distractors: ['expensive'], answer: 'Iced tea, less sugar', why: 'Ringkas dan jelas di kafe.' },
    writeQ: { prompt: 'Tulis "Kurang gula" dalam Bahasa Inggeris:', answer: 'Less sugar', variants: ['less sugar', 'Less sugar.'], why: 'Frasa berguna semasa memesan minuman.' },
    audioId: 'en-us-how-much-is-everything',
    audioText: 'How much is everything?',
    vocab: [
      { lemma: 'Less sugar', meaning: 'Kurang gula', example: 'Iced tea, less sugar please.', exampleTrans: 'Teh ais, kurang gula ya.' },
      { lemma: 'At the counter', meaning: 'Di kaunter', example: 'Please pay at the counter.', exampleTrans: 'Sila bayar di kaunter.' },
    ],
  },
  {
    unitOrder: 3,
    title: 'Notis Stesen Transit',
    subtitle: 'Membaca papan tanda pengangkutan awam',
    objective: 'Membaca notis stesen Inggeris dan memahami arahan ringkas.',
    passage: {
      title: 'Station Notice',
      genre: 'notice',
      text: 'KLCC Station: Doors open at six in the morning. Please line up and watch your bags.',
      translation: 'Stesen KLCC: Pintu dibuka pada pukul enam pagi. Sila beratur dan jaga beg anda.',
      highlightedWords: [
        { word: 'line up', meaning: 'beratur' },
        { word: 'watch your bags', meaning: 'jaga beg anda' },
      ],
    },
    culturalNote: 'Notis stesen menggunakan "Please + verb" supaya arahan sopan dan mudah difahami.',
    mainIdeaQ: { prompt: 'Apakah isi utama notis ini?', options: ['Waktu buka stesen dan etika penumpang', 'Menu sarapan hotel', 'Jadual perayaan'], why: 'Menyatakan waktu buka pintu dan peringatan beratur.' },
    trueFalseQ: { statement: 'Stesen dibuka pada pukul enam pagi.', isTrue: true, why: '"At six in the morning" = pukul enam pagi.' },
    detailQ: { prompt: 'Apakah maksud "Please line up"?', options: ['Sila beratur', 'Sila duduk', 'Sila berlari'], why: '"Line up" bermaksud beratur.' },
    orderQ: { prompt: 'Susun arahan sopan:', tokens: ['Please', 'line', 'up', 'here'], distractors: ['not'], answer: 'Please line up here', why: 'Arahan yang jelas dan sopan.' },
    writeQ: { prompt: 'Tulis "Di manakah stesen?" dalam Bahasa Inggeris:', answer: 'Where is the station', variants: ['Where is the station?', 'where is the station'], why: 'Soalan penting semasa mengembara.' },
    audioId: 'en-us-when-does-bus-leave',
    audioText: 'When does the bus leave?',
    vocab: [
      { lemma: 'Please line up', meaning: 'Sila beratur', example: 'Please line up neatly.', exampleTrans: 'Sila beratur dengan teratur.' },
      { lemma: 'Watch your bags', meaning: 'Jaga beg anda', example: 'Please watch your bags.', exampleTrans: 'Sila jaga beg anda.' },
    ],
  },
  {
    unitOrder: 4,
    title: 'Nota Keluarga di Rumah',
    subtitle: 'Membaca nota pendek di dapur',
    objective: 'Membaca nota ringkas tentang bilik dan kerja rumah.',
    passage: {
      title: 'Kitchen Note',
      genre: 'message',
      text: 'Please come in! The kitchen is clean. I will clean my room before dinner.',
      translation: 'Sila masuk! Dapur sudah bersih. Saya akan mengemas bilik saya sebelum makan malam.',
      highlightedWords: [
        { word: 'kitchen', meaning: 'dapur' },
        { word: 'clean my room', meaning: 'mengemas bilik saya' },
      ],
    },
    culturalNote: 'Dalam Bahasa Inggeris, "clean" boleh menjadi kata sifat ("is clean") dan kata kerja ("clean my room").',
    mainIdeaQ: { prompt: 'Tentang apakah nota ringkas ini?', options: ['Keadaan dapur dan mengemas bilik', 'Membeli tiket kapal terbang', 'Menonton sukan'], why: 'Menyebut dapur yang bersih dan rancangan mengemas bilik.' },
    trueFalseQ: { statement: 'Dapur tersebut sudah bersih.', isTrue: true, why: '"The kitchen is clean."' },
    detailQ: { prompt: 'Bilakah penulis akan mengemas biliknya?', options: ['Sebelum makan malam', 'Selepas tengah malam', 'Minggu depan'], why: '"Before dinner" = sebelum makan malam.' },
    orderQ: { prompt: 'Susun ayat:', tokens: ['This', 'table', 'is', 'big'], distractors: ['are'], answer: 'This table is big', why: 'Subjek tunggal menggunakan "is".' },
    writeQ: { prompt: 'Tulis "Sila masuk" dalam Bahasa Inggeris:', answer: 'Please come in', variants: ['Please come in.', 'please come in'], why: 'Ucapan mesra menyambut tetamu.' },
    audioId: 'en-us-please-come-in',
    audioText: 'Please come in.',
    vocab: [
      { lemma: 'Please come in', meaning: 'Sila masuk', example: 'Please come in and sit down.', exampleTrans: 'Sila masuk dan duduk.' },
      { lemma: 'Clean my room', meaning: 'Mengemas bilik saya', example: 'I clean my room every week.', exampleTrans: 'Saya mengemas bilik saya setiap minggu.' },
    ],
  },
  {
    unitOrder: 5,
    title: 'Papan Harga Kedai Buah',
    subtitle: 'Membaca harga & perbandingan di kedai',
    objective: 'Membaca tanda harga buah dan perbandingan mudah.',
    passage: {
      title: 'Fruit Stall Sign',
      genre: 'sign',
      text: 'Fresh apples! Three apples for RM 5. This shop is cheaper today — not too expensive!',
      translation: 'Epal segar! Tiga biji epal RM 5. Kedai ini lebih murah hari ini — tidak terlalu mahal!',
      highlightedWords: [
        { word: 'cheaper', meaning: 'lebih murah' },
        { word: 'too expensive', meaning: 'terlalu mahal' },
      ],
    },
    culturalNote: 'Kata sifat pendek seperti "cheap" menjadi "cheaper" (lebih murah) dengan imbuhan -er.',
    mainIdeaQ: { prompt: 'Apakah yang dijual pada tanda ini?', options: ['Epal segar', 'Jaket hujan', 'Bilik hotel'], why: '"Fresh apples! Three apples for RM 5."' },
    trueFalseQ: { statement: 'Tiga biji epal berharga RM 5.', isTrue: true, why: '"Three apples for RM 5."' },
    detailQ: { prompt: 'Apakah maksud "This shop is cheaper"?', options: ['Kedai ini lebih murah', 'Kedai ini sudah tutup', 'Kedai ini sangat jauh'], why: '"Cheaper" = lebih murah.' },
    orderQ: { prompt: 'Susun ayat perbandingan:', tokens: ['This', 'shop', 'is', 'cheaper'], distractors: ['more'], answer: 'This shop is cheaper', why: 'Jangan guna "more cheaper" — cukup "cheaper".' },
    writeQ: { prompt: 'Tulis "Tiga biji epal" dalam Bahasa Inggeris:', answer: 'Three apples', variants: ['three apples', 'Three apples.'], why: 'Ingat tambahan -s untuk jamak ("apples").' },
    audioId: 'en-us-this-shop-is-cheaper',
    audioText: 'This shop is cheaper.',
    vocab: [
      { lemma: 'This shop is cheaper', meaning: 'Kedai ini lebih murah', example: 'This shop is cheaper today.', exampleTrans: 'Kedai ini lebih murah hari ini.' },
      { lemma: 'Too expensive', meaning: 'Terlalu mahal', example: 'That bag is too expensive.', exampleTrans: 'Beg itu terlalu mahal.' },
    ],
  },
  {
    unitOrder: 6,
    title: 'Mesej Ringkas Rakan',
    subtitle: 'Membaca mesej santai tentang perasaan & makanan',
    objective: 'Membaca mesej rakan dan mengenal pasti perasaan serta pilihan.',
    passage: {
      title: 'Text from Sam',
      genre: 'message',
      text: 'Hi! I am happy today. My friend is friendly, and we are getting coffee. I don\'t like spicy food, sorry!',
      translation: 'Hai! Saya gembira hari ini. Kawan saya peramah, dan kami mahu minum kopi. Maaf, saya tidak suka makanan pedas!',
      highlightedWords: [
        { word: 'friendly', meaning: 'peramah' },
        { word: 'spicy food', meaning: 'makanan pedas' },
      ],
    },
    culturalNote: '"I don\'t like..." ialah cara sopan dan jelas untuk berkongsi pilihan makanan.',
    mainIdeaQ: { prompt: 'Apakah yang akan dilakukan oleh Sam dan kawannya?', options: ['Minum kopi', 'Pergi ke klinik', 'Menukar baju'], why: '"We are getting coffee."' },
    trueFalseQ: { statement: 'Sam suka makanan pedas.', isTrue: false, why: 'Sam menulis "I don\'t like spicy food."' },
    detailQ: { prompt: 'Bagaimanakah Sam menerangkan kawannya?', options: ['Peramah', 'Penat', 'Sibuk'], why: '"My friend is friendly."' },
    orderQ: { prompt: 'Susun ayat perasaan:', tokens: ['I', 'am', 'happy', 'today'], distractors: ['is'], answer: 'I am happy today', why: '"I" sentiasa berpasangan dengan "am".' },
    writeQ: { prompt: 'Tulis "Saya gembira" dalam Bahasa Inggeris:', answer: 'I am happy', variants: ['I\'m happy', 'I am happy.'], why: 'Ringkas dan tepat!' },
    audioId: 'en-us-i-am-happy',
    audioText: 'I am happy.',
    vocab: [
      { lemma: 'I am happy', meaning: 'Saya gembira', example: 'I am happy today.', exampleTrans: 'Saya gembira hari ini.' },
      { lemma: 'Friendly', meaning: 'Peramah', example: 'My friend is friendly.', exampleTrans: 'Kawan saya peramah.' },
    ],
  },
  {
    unitOrder: 7,
    title: 'Kad Daftar Masuk Hotel',
    subtitle: 'Membaca kad penerimaan tetamu hotel',
    objective: 'Membaca maklumat tempahan bilik dan waktu bas.',
    passage: {
      title: 'Hotel Check-In Card',
      genre: 'notice',
      text: 'Welcome! Your room reservation is confirmed. The airport bus leaves at nine. Have a safe trip!',
      translation: 'Selamat datang! Tempahan bilik anda telah disahkan. Bas lapangan terbang bertolak pada pukul sembilan. Selamat jalan!',
      highlightedWords: [
        { word: 'room reservation', meaning: 'tempahan bilik' },
        { word: 'Have a safe trip', meaning: 'Selamat jalan' },
      ],
    },
    culturalNote: '"Have a safe trip!" ialah ucapan mesra antarabangsa ketika mengucapkan selamat jalan.',
    mainIdeaQ: { prompt: 'Di manakah anda menerima kad ini?', options: ['Di kaunter pendaftaran hotel', 'Di pasar malam', 'Di gelanggang badminton'], why: 'Mengesahkan tempahan bilik hotel.' },
    trueFalseQ: { statement: 'Tempahan bilik telah disahkan.', isTrue: true, why: '"Your room reservation is confirmed."' },
    detailQ: { prompt: 'Pukul berapakah bas lapangan terbang bertolak?', options: ['Pukul sembilan', 'Pukul dua', 'Pukul sebelas'], why: '"Leaves at nine."' },
    orderQ: { prompt: 'Susun ucapan selamat jalan:', tokens: ['Have', 'a', 'safe', 'trip'], distractors: ['is'], answer: 'Have a safe trip', why: 'Ucapan perjalanan yang mesra.' },
    writeQ: { prompt: 'Tulis "Selamat jalan" dalam Bahasa Inggeris:', answer: 'Have a safe trip', variants: ['Have a safe trip!', 'Have a safe trip.'], why: 'Sangat berguna untuk perjalanan!' },
    audioId: 'en-us-have-a-safe-trip',
    audioText: 'Have a safe trip!',
    vocab: [
      { lemma: 'Room reservation', meaning: 'Tempahan bilik', example: 'I have a room reservation.', exampleTrans: 'Saya ada tempahan bilik.' },
      { lemma: 'Have a safe trip', meaning: 'Selamat jalan', example: 'Have a safe trip home!', exampleTrans: 'Selamat jalan pulang!' },
    ],
  },
  {
    unitOrder: 8,
    title: 'Nota Jadual Pejabat',
    subtitle: 'Membaca mesej jadual kerja ringkas',
    objective: 'Membaca nota pejabat dengan masa depan ("will").',
    passage: {
      title: 'Office Update',
      genre: 'message',
      text: 'Today I am very busy. We have a meeting at ten, and I will go to the Penang office tomorrow.',
      translation: 'Hari ini saya sangat sibuk. Kita ada mesyuarat pada pukul sepuluh, dan saya akan pergi ke pejabat Pulau Pinang esok.',
      highlightedWords: [
        { word: 'very busy', meaning: 'sangat sibuk' },
        { word: 'meeting', meaning: 'mesyuarat' },
      ],
    },
    culturalNote: 'Selepas "will", gunakan kata kerja asas ("will go", bukan "will going").',
    mainIdeaQ: { prompt: 'Bilakah penulis akan pergi ke pejabat Pulau Pinang?', options: ['Esok', 'Semalam', 'Bulan lepas'], why: '"Tomorrow" = esok.' },
    trueFalseQ: { statement: 'Mereka ada mesyuarat pada pukul sepuluh.', isTrue: true, why: '"We have a meeting at ten."' },
    detailQ: { prompt: 'Bagaimanakah hari penulis hari ini?', options: ['Sangat sibuk', 'Sangat lapang', 'Bercuti'], why: '"Today I am very busy."' },
    orderQ: { prompt: 'Susun ayat masa hadapan:', tokens: ['I', 'will', 'go', 'tomorrow'], distractors: ['going'], answer: 'I will go tomorrow', why: '"Will" + kata kerja asas "go".' },
    writeQ: { prompt: 'Tulis "Saya sangat sibuk" dalam Bahasa Inggeris:', answer: 'I am very busy', variants: ['I\'m very busy', 'I am very busy.'], why: 'Jelas dan tepat.' },
    audioId: 'en-us-i-am-very-busy',
    audioText: 'I am very busy.',
    vocab: [
      { lemma: 'Very busy', meaning: 'Sangat sibuk', example: 'I am very busy today.', exampleTrans: 'Saya sangat sibuk hari ini.' },
      { lemma: 'We have a meeting', meaning: 'Kita ada mesyuarat', example: 'We have a meeting at ten.', exampleTrans: 'Kita ada mesyuarat pukul sepuluh.' },
    ],
  },
  {
    unitOrder: 9,
    title: 'Kad Jemputan Rumah Terbuka',
    subtitle: 'Membaca jemputan perayaan dalam Bahasa Inggeris',
    objective: 'Membaca jemputan perayaan dan frasa melayan tetamu.',
    passage: {
      title: 'Open House Invite',
      genre: 'invitation',
      text: 'Welcome to our open house! Many friends and people are visiting today. Please help yourself to the food!',
      translation: 'Selamat datang ke rumah terbuka kami! Ramai kawan dan orang ramai berkunjung hari ini. Sila jamu selera!',
      highlightedWords: [
        { word: 'Many people', meaning: 'Ramai orang' },
        { word: 'Please help yourself', meaning: 'Sila jamu selera' },
      ],
    },
    culturalNote: '"Please help yourself!" ialah padanan mesra Bahasa Inggeris bagi "Jemput makan!".',
    mainIdeaQ: { prompt: 'Apakah acara yang diraikan?', options: ['Rumah terbuka', 'Mesyuarat bank', 'Lawatan klinik'], why: '"Welcome to our open house!"' },
    trueFalseQ: { statement: 'Hanya seorang tetamu yang datang.', isTrue: false, why: '"Many friends and people are visiting today."' },
    detailQ: { prompt: 'Apakah maksud "Please help yourself"?', options: ['Sila jamu selera', 'Sila bayar di kaunter', 'Sila beratur'], why: 'Ungkapan tuan rumah yang mengalu-alukan tetamu makan.' },
    orderQ: { prompt: 'Susun frasa terima kasih:', tokens: ['Thank', 'you', 'for', 'inviting', 'me'], distractors: ['is'], answer: 'Thank you for inviting me', why: 'Sopan dan mesra.' },
    writeQ: { prompt: 'Tulis "Sila jamu selera" dalam Bahasa Inggeris:', answer: 'Please help yourself', variants: ['Please help yourself.', 'Please help yourself!'], why: 'Ungkapan layanan tetamu yang sangat semula jadi.' },
    audioId: 'en-us-please-help-yourself',
    audioText: 'Please help yourself!',
    vocab: [
      { lemma: 'Please help yourself', meaning: 'Sila jamu selera', example: 'Please help yourself to the dishes.', exampleTrans: 'Sila jamu selera dengan hidangan.' },
      { lemma: 'Thank you for inviting me', meaning: 'Terima kasih kerana menjemput saya', example: 'Thank you for inviting me today.', exampleTrans: 'Terima kasih kerana menjemput saya hari ini.' },
    ],
  },
  {
    unitOrder: 10,
    title: 'Surat Pencapaian Bab 1',
    subtitle: 'Membaca nota tahniah tamat 10 unit',
    objective: 'Membaca nota tamat Bab 1 yang menggabungkan kosa kata Unit 1–10.',
    passage: {
      title: 'Congratulations!',
      genre: 'story',
      text: 'Congratulations! You finished ten units. I am still learning English, and now I can speak English with friends. See you soon!',
      translation: 'Tahniah! Anda telah menamatkan sepuluh unit. Saya masih belajar Bahasa Inggeris, dan kini saya boleh bertutur Bahasa Inggeris dengan kawan. Jumpa lagi!',
      highlightedWords: [
        { word: 'still learning', meaning: 'masih belajar' },
        { word: 'See you soon', meaning: 'Jumpa lagi' },
      ],
    },
    culturalNote: '"I am still learning" ialah cara rendah hati dan yakin untuk menerangkan tahap bahasa anda.',
    mainIdeaQ: { prompt: 'Apakah yang diraikan oleh nota ini?', options: ['Menamatkan sepuluh unit Bab 1', 'Membeli tiket bas', 'Melaporkan hujan'], why: '"You finished ten units."' },
    trueFalseQ: { statement: 'Penulis kini boleh bertutur Bahasa Inggeris dengan kawan.', isTrue: true, why: '"Now I can speak English with friends."' },
    detailQ: { prompt: 'Apakah maksud "See you soon!"?', options: ['Jumpa lagi tidak lama lagi!', 'Saya sibuk!', 'Berapa harganya?'], why: 'Ucapan perpisahan mesra.' },
    orderQ: { prompt: 'Susun ayat pencapaian:', tokens: ['I', 'can', 'speak', 'English'], distractors: ['speaking'], answer: 'I can speak English', why: '"Can" + kata kerja asas "speak".' },
    writeQ: { prompt: 'Tulis "Saya masih belajar" dalam Bahasa Inggeris:', answer: 'I am still learning', variants: ['I\'m still learning', 'I am still learning.'], why: 'Mantap! Sedia untuk Bab 2!' },
    audioId: 'en-us-i-am-still-learning',
    audioText: 'I am still learning.',
    vocab: [
      { lemma: 'I am still learning', meaning: 'Saya masih belajar', example: 'I am still learning English.', exampleTrans: 'Saya masih belajar Bahasa Inggeris.' },
      { lemma: 'See you soon', meaning: 'Jumpa lagi', example: 'Thank you, see you soon!', exampleTrans: 'Terima kasih, jumpa lagi!' },
    ],
  },
];

/**
 * Injects one dedicated Read & Understand lesson into each of Chapter 1's Units 1–10
 * (placed right before the unit's final mastery lesson) without changing any existing lesson ID.
 */
export function attachChapter1ReadingLessons(courseId: CourseDirection, units: Unit[]): Unit[] {
  const specs = courseId === 'ms-to-en' ? MS_EN_CH1_READINGS : EN_MS_CH1_READINGS;
  return units.map((unit) => {
    const spec = specs.find((s) => s.unitOrder === unit.order);
    if (!spec) return unit;
    const readLesson = buildReadingLesson(courseId, unit.id, spec);
    // Insert right before the unit's final lesson so mastery remains the culminating stop
    const lessons = [...unit.lessons];
    const insertIdx = Math.max(0, lessons.length - 1);
    lessons.splice(insertIdx, 0, readLesson);
    return { ...unit, lessons };
  });
}
