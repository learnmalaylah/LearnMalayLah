import type {
  DialogueChoiceExercise,
  Exercise,
  FillBlankExercise,
  GuidedListeningExercise,
  Lesson,
  MultipleChoiceExercise,
  SentenceBuilderExercise,
  TranslationExercise,
  Unit,
  VocabRecallExercise,
  VocabularyEntry,
} from '../types';

/**
 * Units 4–10 for Bahasa Melayu → English (28 playable lessons: 4 per unit).
 * Tailored specifically for Malaysian Malay speakers learning practical everyday English
 * (NOT mechanically reversed from EN->MS). Every lesson carries `reviewStatus: 'REVIEW_REQUIRED'`.
 */

function v(
  id: string,
  lessonId: string,
  lemma: string,
  meaning: string,
  standardForm: string,
  conversationalForms: string[],
  exampleSentence: string,
  exampleTranslation: string,
  audioId: string,
  usageTip: string,
  tags: string[],
  register: 'standard' | 'conversational' | 'both' = 'both',
): VocabularyEntry {
  return {
    id,
    courseId: 'ms-to-en',
    lessonId,
    lemma,
    meaning,
    standardForm,
    conversationalForms,
    register,
    exampleSentence,
    exampleTranslation,
    audioId,
    audioText: lemma,
    audioLang: 'en-US',
    usageTip,
    tags,
    reviewStatus: 'REVIEW_REQUIRED',
  };
}

function mcq(
  id: string,
  prompt: string,
  options: Array<{ id: string; label: string }>,
  correctOptionId: string,
  standardAnswer: string,
  explanation: string,
  audio?: { id: string; text: string },
): MultipleChoiceExercise {
  return {
    id,
    type: 'multiple-choice',
    prompt,
    options,
    correctOptionId,
    standardAnswer,
    acceptedVariants: [standardAnswer],
    explanation,
    register: 'both',
    sourceNotes: 'Units 4-10 MS->EN structured curriculum',
    reviewStatus: 'REVIEW_REQUIRED',
    ...(audio ? { audioId: audio.id, audioText: audio.text, audioLang: 'en-US' as const } : {}),
  };
}

function tr(
  id: string,
  prompt: string,
  standardAnswer: string,
  acceptedVariants: string[],
  explanation: string,
  audio?: { id: string; text: string },
): TranslationExercise {
  return {
    id,
    type: 'translation',
    prompt,
    placeholder: 'Taip jawapan Bahasa Inggeris anda...',
    standardAnswer,
    acceptedVariants,
    explanation,
    register: 'both',
    sourceNotes: 'Units 4-10 MS->EN structured curriculum',
    reviewStatus: 'REVIEW_REQUIRED',
    ...(audio ? { audioId: audio.id, audioText: audio.text, audioLang: 'en-US' as const } : {}),
  };
}

function sb(
  id: string,
  prompt: string,
  tokens: string[],
  distractors: string[],
  standardAnswer: string,
  explanation: string,
  audio?: { id: string; text: string },
): SentenceBuilderExercise {
  return {
    id,
    type: 'sentence-builder',
    prompt,
    tokens,
    distractors,
    standardAnswer,
    acceptedVariants: [standardAnswer],
    explanation,
    register: 'both',
    sourceNotes: 'Units 4-10 MS->EN structured curriculum',
    reviewStatus: 'REVIEW_REQUIRED',
    ...(audio ? { audioId: audio.id, audioText: audio.text, audioLang: 'en-US' as const } : {}),
  };
}

function fb(
  id: string,
  prompt: string,
  sentenceBefore: string,
  sentenceAfter: string,
  choices: string[],
  standardAnswer: string,
  explanation: string,
): FillBlankExercise {
  return {
    id,
    type: 'fill-blank',
    prompt,
    sentenceBefore,
    sentenceAfter,
    choices,
    standardAnswer,
    acceptedVariants: [standardAnswer],
    explanation,
    register: 'both',
    sourceNotes: 'Units 4-10 MS->EN structured curriculum',
    reviewStatus: 'REVIEW_REQUIRED',
  };
}

function vr(
  id: string,
  prompt: string,
  cueText: string,
  standardAnswer: string,
  acceptedVariants: string[],
  explanation: string,
  audio?: { id: string; text: string },
): VocabRecallExercise {
  return {
    id,
    type: 'vocab-recall',
    prompt,
    cueText,
    placeholder: 'Taip perkataan atau frasa Inggeris...',
    standardAnswer,
    acceptedVariants,
    explanation,
    register: 'both',
    sourceNotes: 'Units 4-10 MS->EN structured curriculum',
    reviewStatus: 'REVIEW_REQUIRED',
    ...(audio ? { audioId: audio.id, audioText: audio.text, audioLang: 'en-US' as const } : {}),
  };
}

function dc(
  id: string,
  prompt: string,
  speakerName: string,
  speakerLine: string,
  speakerTranslation: string,
  options: Array<{ id: string; label: string }>,
  correctOptionId: string,
  standardAnswer: string,
  explanation: string,
): DialogueChoiceExercise {
  return {
    id,
    type: 'dialogue-choice',
    prompt,
    speakerName,
    speakerLine,
    speakerTranslation,
    options,
    correctOptionId,
    standardAnswer,
    acceptedVariants: [standardAnswer],
    explanation,
    register: 'conversational',
    sourceNotes: 'Units 4-10 MS->EN practical dialogue',
    reviewStatus: 'REVIEW_REQUIRED',
  };
}

function gl(
  id: string,
  mode: 'read-along' | 'meaning' | 'missing-word' | 'independent',
  prompt: string,
  audioId: string,
  transcript: string,
  transcriptTranslation: string,
  questionPrompt: string,
  options: Array<{ id: string; label: string }>,
  correctOptionId: string,
  standardAnswer: string,
  explanation: string,
  vocabBreakdown: Array<{ word: string; meaning: string }>,
): GuidedListeningExercise {
  return {
    id,
    type: 'guided-listening',
    mode,
    prompt,
    audioId,
    audioText: transcript,
    audioLang: 'en-US',
    transcript,
    transcriptTranslation,
    questionPrompt,
    options,
    correctOptionId,
    standardAnswer,
    acceptedVariants: [standardAnswer],
    explanation,
    vocabBreakdown,
    register: 'conversational',
    sourceNotes: 'Units 4-10 MS->EN Listen & Learn',
    reviewStatus: 'REVIEW_REQUIRED',
  };
}

function makeLesson(cfg: {
  id: string;
  unitId: string;
  order: number;
  lessonKind?: Lesson['lessonKind'];
  title: string;
  subtitle: string;
  objective: string;
  standardForm: string;
  conversationalForm: string;
  contextNote: string;
  doNotOvergeneralize: string;
  culturalMicroNote: string;
  grammarConcept?: Lesson['grammarConcept'];
  reviewTags: string[];
  vocabulary: VocabularyEntry[];
  exercises: Exercise[];
}): Lesson {
  return {
    id: cfg.id,
    courseId: 'ms-to-en',
    unitId: cfg.unitId,
    order: cfg.order,
    lessonKind: cfg.lessonKind,
    title: cfg.title,
    subtitle: cfg.subtitle,
    estimatedMinutes: 4,
    objective: cfg.objective,
    status: 'playable',
    registerFocus: {
      standardForm: cfg.standardForm,
      conversationalForm: cfg.conversationalForm,
      contextNote: cfg.contextNote,
      doNotOvergeneralize: cfg.doNotOvergeneralize,
    },
    culturalMicroNote: cfg.culturalMicroNote,
    grammarConcept: cfg.grammarConcept,
    reviewTags: cfg.reviewTags,
    reviewStatus: 'REVIEW_REQUIRED',
    vocabulary: cfg.vocabulary,
    exercises: cfg.exercises,
  };
}

// ============================================================================
// UNIT 4 — Home & Daily Routines (MS -> EN)
// ============================================================================
const msEnUnit4: Unit = {
  id: 'ms-en-unit-4',
  courseId: 'ms-to-en',
  order: 4,
  stage: 'Everyday',
  title: 'Rumah & Rutin Harian',
  subtitle: 'Home, Rooms & Adjective Order',
  objectives: [
    'Menyambut tetamu dan menamakan bilik rumah dalam Bahasa Inggeris',
    'Menguasai susunan kata sifat Inggeris (clean room, big table) dan this/that',
    'Memahami dialog melawat rumah dalam Listen & Learn',
  ],
  lessons: [
    makeLesson({
      id: 'ms-en-u4-l1',
      unitId: 'ms-en-unit-4',
      order: 1,
      title: 'Bilik & Menyambut Tetamu',
      subtitle: 'Rooms & Welcoming Guests',
      objective: 'Gunakan frasa sopan menyambut tetamu dan nama bilik asas dalam Bahasa Inggeris.',
      standardForm: 'Please come in. This is my kitchen.',
      conversationalForm: 'Come on in! Make yourself at home.',
      contextNote: '"Please come in" sopan dan sesuai untuk semua situasi; "Make yourself at home" sangat mesra untuk kawan.',
      doNotOvergeneralize: 'Jangan lupa "is" dalam ayat seperti "This is my kitchen".',
      culturalMicroNote: 'Frasa "Make yourself at home" membawa maksud mesra seperti "Buat macam rumah sendiri".',
      reviewTags: ['home', 'rooms', 'unit-4'],
      vocabulary: [
        v('vocab-ms-en-come-in', 'ms-en-u4-l1', 'Please come in', 'Sila masuk', 'Please come in.', ['Come on in!'], 'Please come in and have a seat.', 'Sila masuk dan jemput duduk.', 'en-us-please-come-in', 'Frasa sopan menjemput tetamu masuk.', ['home', 'polite']),
        v('vocab-ms-en-clean-kitchen', 'ms-en-u4-l1', 'Clean kitchen', 'Dapur yang bersih', 'A clean kitchen', ['Very clean kitchen'], 'My house has a clean kitchen.', 'Rumah saya ada dapur yang bersih.', 'en-us-clean-kitchen', 'Kata sifat "clean" diletakkan sebelum "kitchen".', ['home', 'adjectives']),
      ],
      exercises: [
        mcq('ms-en-u4-l1-ex1', 'Apakah maksud "Please come in"?', [
          { id: 'a', label: 'Sila masuk' },
          { id: 'b', label: 'Sila duduk' },
          { id: 'c', label: 'Selamat jalan' },
          { id: 'd', label: 'Berapa harganya?' },
        ], 'a', 'Sila masuk', '"Please come in" bermaksud "Sila masuk".', { id: 'en-us-please-come-in', text: 'Please come in' }),
        mcq('ms-en-u4-l1-ex2', 'Pilih susunan Bahasa Inggeris yang betul untuk "dapur yang bersih":', [
          { id: 'a', label: 'Clean kitchen' },
          { id: 'b', label: 'Kitchen clean' },
          { id: 'c', label: 'Clean is kitchen' },
          { id: 'd', label: 'Kitchen very' },
        ], 'a', 'Clean kitchen', 'Dalam Bahasa Inggeris, kata sifat datang SEBELUM kata nama: "clean kitchen".', { id: 'en-us-clean-kitchen', text: 'Clean kitchen' }),
        sb('ms-en-u4-l1-ex3', 'Bina ayat: "Sila masuk."', ['Please', 'come', 'in'], ['kitchen', 'table'], 'Please come in', 'Mulakan dengan "Please" supaya lebih sopan.'),
        vr('ms-en-u4-l1-ex4', 'Taip "Sila masuk" dalam Bahasa Inggeris.', 'Sila masuk', 'Please come in', ['please come in', 'Please come in.'], '"Please come in" digunakan untuk menjemput tetamu masuk.'),
        tr('ms-en-u4-l1-ex5', 'Terjemahkan ke Bahasa Inggeris: "Dapur yang bersih."', 'Clean kitchen', ['A clean kitchen', 'Clean kitchen.', 'A clean kitchen.'], 'Ingat: kata sifat ("clean") sebelum kata nama ("kitchen").'),
      ],
    }),
    makeLesson({
      id: 'ms-en-u4-l2',
      unitId: 'ms-en-unit-4',
      order: 2,
      lessonKind: 'grammar',
      title: 'Tatabahasa: This/That & Susunan Kata Sifat',
      subtitle: 'Grammar: This/That & Adjectives Before Nouns',
      objective: 'Bezakan this vs that dan letakkan kata sifat sebelum kata nama dengan tepat.',
      standardForm: 'This is a big table. That room is clean.',
      conversationalForm: 'This table is big! That\'s a nice room.',
      contextNote: 'Berbeza dengan Bahasa Melayu ("meja besar"), Bahasa Inggeris meletakkan kata sifat dahulu ("big table") dan memerlukan "is".',
      doNotOvergeneralize: 'Jangan tinggal kata kerja "is" dalam ayat seperti "This room is clean".',
      culturalMicroNote: 'Latihan berulang membantu otak beralih antara susunan BM dan Inggeris secara semula jadi.',
      grammarConcept: {
        category: 'word-order',
        ruleTitle: 'Adjective + Noun · This (Dekat) vs That (Jauh)',
        memoryRule: 'Inggeris: Sifat dahulu ("big table") + wajib guna "is"!',
        explanation: 'Gunakan "this" untuk benda dekat dan "that" untuk benda jauh. Letakkan kata sifat sebelum kata nama ("a clean room", "a big table").',
        examples: [
          { correct: 'This is a big table.', translation: 'Ini ialah meja yang besar.', why: 'Focus: ' + 'big table' },
          { correct: 'That room is clean.', translation: 'Bilik itu bersih.', why: 'Focus: ' + 'That ... is clean' },
        ],
      },
      reviewTags: ['grammar', 'adjectives', 'unit-4'],
      vocabulary: [
        v('vocab-ms-en-big-table', 'ms-en-u4-l2', 'This table is big', 'Meja ini besar', 'This table is big.', ['This table\'s big.'], 'This table is big and clean.', 'Meja ini besar dan bersih.', 'en-us-this-table-is-big', 'Wajib ada "is" antara "This table" dan "big".', ['grammar', 'home']),
      ],
      exercises: [
        fb('ms-en-u4-l2-ex1', 'Lengkapkan ayat dengan kata kerja "be" yang betul:', 'This table ', ' big.', ['is', 'are', 'am', 'do'], 'is', '"This table" ialah tunggal (singular), jadi gunakan "is".'),
        fb('ms-en-u4-l2-ex2', 'Pilih perkataan untuk benda yang JAUH ("itu"):', '', ' house is very clean.', ['That', 'This', 'These', 'Am'], 'That', '"That" bermaksud "itu" (jauh daripada penutur).'),
        mcq('ms-en-u4-l2-ex3', 'Yang manakah betul dalam Bahasa Inggeris?', [
          { id: 'a', label: 'A clean bedroom' },
          { id: 'b', label: 'A bedroom clean' },
          { id: 'c', label: 'Bedroom a clean' },
          { id: 'd', label: 'Clean a bedroom' },
        ], 'a', 'A clean bedroom', 'Susunan Inggeris: article ("a") + adjective ("clean") + noun ("bedroom").'),
        sb('ms-en-u4-l2-ex4', 'Bina ayat: "Meja ini besar."', ['This', 'table', 'is', 'big'], ['are'], 'This table is big', 'Subjek ("This table") + "is" + kata sifat ("big").', { id: 'en-us-this-table-is-big', text: 'This table is big' }),
        tr('ms-en-u4-l2-ex5', 'Terjemahkan: "Meja ini besar."', 'This table is big', ['This table is big.'], 'Jangan lupa kata kerja "is" dalam Bahasa Inggeris!'),
      ],
    }),
    makeLesson({
      id: 'ms-en-u4-l3',
      unitId: 'ms-en-unit-4',
      order: 3,
      lessonKind: 'listening',
      title: 'Dengar & Belajar: Melawat Rumah',
      subtitle: 'Listen & Learn: Visiting a Home',
      objective: 'Fahami perbualan pendek menyambut tetamu dan menggambarkan rumah.',
      standardForm: 'Please come in. This room is clean and bright.',
      conversationalForm: 'Come on in! This table is big.',
      contextNote: 'Dengar nada mesra dan sebutan huruf akhir dalam Bahasa Inggeris.',
      doNotOvergeneralize: 'Gunakan butang Slow bila-bila masa tanpa penalti.',
      culturalMicroNote: 'Memuji rumah tuan rumah ("Your home is lovely!") ialah adab sopan di seluruh dunia.',
      reviewTags: ['listening', 'home', 'unit-4'],
      vocabulary: [
        v('vocab-ms-en-u4-story', 'ms-en-u4-l3', 'Please come in, this room is very clean.', 'Sila masuk, bilik ini sangat bersih.', 'Please come in, this room is very clean.', ['Come in, this room is clean!'], 'Please come in, this room is very clean.', 'Sila masuk, bilik ini sangat bersih.', 'en-us-u4-story-room', 'Gabungan jemputan mesra dan deskripsi bilik.', ['listening', 'home']),
      ],
      exercises: [
        gl('ms-en-u4-l3-ex1', 'read-along', 'Dengar dan ikut baca.', 'en-us-u4-story-room', 'Please come in, this room is very clean.', 'Sila masuk, bilik ini sangat bersih.', 'Apakah yang dilakukan oleh penutur?', [
          { id: 'a', label: 'Menjemput masuk ke bilik yang bersih' },
          { id: 'b', label: 'Memesan kopi di kedai' },
          { id: 'c', label: 'Membeli tiket bas' },
          { id: 'd', label: 'Menanya arah stesen' },
        ], 'a', 'Menjemput masuk ke bilik yang bersih', '"Please come in" = sila masuk, "very clean" = sangat bersih.', [
          { word: 'Please come in', meaning: 'Sila masuk' },
          { word: 'very clean', meaning: 'sangat bersih' },
        ]),
        gl('ms-en-u4-l3-ex2', 'meaning', 'Dengar deskripsi meja ini.', 'en-us-this-table-is-big', 'This table is big', 'Meja ini besar', 'Bagaimanakah saiz meja itu?', [
          { id: 'a', label: 'Besar' },
          { id: 'b', label: 'Kecil' },
          { id: 'c', label: 'Mahal' },
          { id: 'd', label: 'Sejuk' },
        ], 'a', 'Besar', '"Big" bermaksud besar.', [{ word: 'big', meaning: 'besar' }]),
        gl('ms-en-u4-l3-ex3', 'meaning', 'Dengar frasa ini.', 'en-us-clean-kitchen', 'Clean kitchen', 'Dapur yang bersih', 'Bilik manakah yang disebut?', [
          { id: 'a', label: 'Dapur' },
          { id: 'b', label: 'Pejabat' },
          { id: 'c', label: 'Hotel' },
          { id: 'd', label: 'Pasar' },
        ], 'a', 'Dapur', '"Kitchen" bermaksud dapur.', [{ word: 'kitchen', meaning: 'dapur' }]),
        gl('ms-en-u4-l3-ex4', 'independent', 'Dengar dahulu sebelum menjawab.', 'en-us-please-come-in', 'Please come in', 'Sila masuk', 'Apakah maksud frasa ini?', [
          { id: 'a', label: 'Sila masuk' },
          { id: 'b', label: 'Selamat jalan' },
          { id: 'c', label: 'Terima kasih' },
          { id: 'd', label: 'Jumpa lagi' },
        ], 'a', 'Sila masuk', '"Please come in" = Sila masuk.', [{ word: 'come in', meaning: 'masuk' }]),
        dc('ms-en-u4-l3-ex5', 'Tuan rumah berkata: "Please come in! Would you like some water?"', 'Host', 'Please come in! Would you like some water?', 'Sila masuk! Mahu sedikit air?', [
          { id: 'a', label: 'Yes, thank you very much!' },
          { id: 'b', label: 'How much is the ticket?' },
          { id: 'c', label: 'Where is the airport?' },
          { id: 'd', label: 'Good night.' },
        ], 'a', 'Yes, thank you very much!', '"Yes, thank you very much!" ialah jawapan sopan kepada tuan rumah.'),
      ],
    }),
    makeLesson({
      id: 'ms-en-u4-l4',
      unitId: 'ms-en-unit-4',
      order: 4,
      title: 'Penguasaan Unit 4: Rutin Rumah',
      subtitle: 'Unit 4 Mastery: Daily Home Routines',
      objective: 'Gunakan kosa kata rumah, rutin harian dan kata sifat Inggeris dengan yakin.',
      standardForm: 'I clean my room every morning.',
      conversationalForm: 'I tidy up my room in the morning.',
      contextNote: '"Clean my room" dan "cook in the kitchen" ialah rutin harian yang mudah diingati.',
      doNotOvergeneralize: 'Jangan lupa "my" sebelum "room" ("clean my room").',
      culturalMicroNote: 'Mengamalkan ayat pendek harian dalam Bahasa Inggeris membina keyakinan dengan cepat.',
      reviewTags: ['mastery', 'home', 'unit-4'],
      vocabulary: [
        v('vocab-ms-en-clean-room', 'ms-en-u4-l4', 'I clean my room', 'Saya mengemas bilik saya', 'I clean my room.', ['I tidy my room.'], 'I clean my room every morning.', 'Saya mengemas bilik saya setiap pagi.', 'en-us-i-clean-my-room', 'Kata kerja "clean" tidak perlu tambah -s dengan "I".', ['chores', 'home']),
        v('vocab-ms-en-u4-l4-extra', 'ms-en-u4-l4', 'Good morning', 'Selamat pagi', 'Good morning.', ['Morning!'], 'Good morning, time to clean my room.', 'Selamat pagi, masa untuk kemas bilik.', 'en-us-good-morning', 'Ucapan pagi yang mesra.', ['home']),
      ],
      exercises: [
        mcq('ms-en-u4-l4-ex1', 'Apakah maksud "I clean my room"?', [
          { id: 'a', label: 'Saya mengemas/membersihkan bilik saya' },
          { id: 'b', label: 'Saya membeli tiket' },
          { id: 'c', label: 'Saya pergi ke pejabat' },
          { id: 'd', label: 'Saya sangat penat' },
        ], 'a', 'Saya mengemas/membersihkan bilik saya', '"Clean" = bersihkan/kemas, "my room" = bilik saya.', { id: 'en-us-i-clean-my-room', text: 'I clean my room' }),
        fb('ms-en-u4-l4-ex2', 'Pilih kata kerja yang betul:', 'This kitchen ', ' very clean.', ['is', 'are', 'am', 'be'], 'is', 'Subjek tunggal "This kitchen" menggunakan "is".'),
        sb('ms-en-u4-l4-ex3', 'Bina ayat: "Saya mengemas bilik saya."', ['I', 'clean', 'my', 'room'], ['is'], 'I clean my room', 'Subjek ("I") + kata kerja ("clean") + objek ("my room").'),
        vr('ms-en-u4-l4-ex4', 'Taip "Saya mengemas bilik saya" dalam Bahasa Inggeris.', 'Saya mengemas bilik saya', 'I clean my room', ['i clean my room', 'I clean my room.', 'I tidy my room'], 'Ringkas dan tepat!'),
        tr('ms-en-u4-l4-ex5', 'Terjemahkan: "Sila masuk."', 'Please come in', ['Please come in.'], 'Frasa mesra menyambut tetamu.'),
      ],
    }),
  ],
};

// ============================================================================
// UNIT 5 — At the Market & Shops (MS -> EN)
// ============================================================================
const msEnUnit5: Unit = {
  id: 'ms-en-unit-5',
  courseId: 'ms-to-en',
  order: 5,
  stage: 'Everyday',
  title: 'Di Pasar & Kedai',
  subtitle: 'Shopping, How Much vs How Many',
  objectives: [
    'Tanya harga, buat perbandingan dan beli barang dalam Bahasa Inggeris',
    'Bezakan "How much" dan "How many" dengan tepat',
    'Fahami perbualan membeli-belah dalam Listen & Learn',
  ],
  lessons: [
    makeLesson({
      id: 'ms-en-u5-l1',
      unitId: 'ms-en-unit-5',
      order: 1,
      title: 'Membeli-Belah & Perbandingan Harga',
      subtitle: 'Shopping & Price Comparisons',
      objective: 'Tanya jumlah harga dan bandingkan barang yang lebih murah dalam Bahasa Inggeris.',
      standardForm: 'This shop is cheaper. How much is everything?',
      conversationalForm: 'This one is cheaper! How much is the total?',
      contextNote: 'Tambahkan "-er" pada kata sifat pendek seperti "cheap → cheaper" (lebih murah).',
      doNotOvergeneralize: 'Jangan kata "more cheaper" — cukup "cheaper" sahaja!',
      culturalMicroNote: 'Menanya "How much is everything?" sangat berguna di kaunter pembayaran luar negara.',
      reviewTags: ['shopping', 'prices', 'unit-5'],
      vocabulary: [
        v('vocab-ms-en-cheaper', 'ms-en-u5-l1', 'This shop is cheaper', 'Kedai ini lebih murah', 'This shop is cheaper.', ['This one\'s cheaper.'], 'This shop is cheaper than the mall.', 'Kedai ini lebih murah daripada pusat beli-belah.', 'en-us-this-shop-is-cheaper', '"Cheaper" sudah bermaksud "lebih murah" (tanpa "more").', ['shopping', 'comparisons']),
        v('vocab-ms-en-how-much-total', 'ms-en-u5-l1', 'How much is everything?', 'Berapa semuanya?', 'How much is everything?', ['What is the total?'], 'Excuse me, how much is everything?', 'Maaf, berapa semuanya?', 'en-us-how-much-is-everything', 'Gunakan di kaunter untuk tanya jumlah harga.', ['shopping', 'prices']),
      ],
      exercises: [
        mcq('ms-en-u5-l1-ex1', 'Pilih perbandingan yang BETUL untuk "lebih murah":', [
          { id: 'a', label: 'Cheaper' },
          { id: 'b', label: 'More cheaper' },
          { id: 'c', label: 'Cheaply' },
          { id: 'd', label: 'Cheaping' },
        ], 'a', 'Cheaper', 'Kata sifat pendek seperti "cheap" hanya tambah "-er" → "cheaper".', { id: 'en-us-this-shop-is-cheaper', text: 'This shop is cheaper' }),
        mcq('ms-en-u5-l1-ex2', 'Apakah maksud "How much is everything?"', [
          { id: 'a', label: 'Berapa semuanya?' },
          { id: 'b', label: 'Di mana pasar?' },
          { id: 'c', label: 'Bila kedai buka?' },
          { id: 'd', label: 'Siapa penjual ini?' },
        ], 'a', 'Berapa semuanya?', '"How much is everything?" menanya jumlah keseluruhan harga.', { id: 'en-us-how-much-is-everything', text: 'How much is everything?' }),
        sb('ms-en-u5-l1-ex3', 'Bina ayat: "Kedai ini lebih murah."', ['This', 'shop', 'is', 'cheaper'], ['more'], 'This shop is cheaper', 'Tidak perlu perkataan "more" sebelum "cheaper".'),
        vr('ms-en-u5-l1-ex4', 'Taip "lebih murah" dalam Bahasa Inggeris.', 'Lebih murah', 'Cheaper', ['cheaper'], '"Cheaper" = lebih murah.'),
        tr('ms-en-u5-l1-ex5', 'Terjemahkan: "Berapa semuanya?"', 'How much is everything?', ['How much is everything', 'What is the total?'], 'Gunakan "How much" untuk harga dan jumlah wang.'),
      ],
    }),
    makeLesson({
      id: 'ms-en-u5-l2',
      unitId: 'ms-en-unit-5',
      order: 2,
      lessonKind: 'grammar',
      title: 'Tatabahasa: How Much vs How Many',
      subtitle: 'Grammar: Countable & Uncountable Quantities',
      objective: 'Gunakan "How many" untuk benda boleh dikira dan "How much" untuk harga atau cecair.',
      standardForm: 'How many apples do you want? How much is this?',
      conversationalForm: 'How many apples? How much for three?',
      contextNote: 'Bahasa Melayu guna "berapa" untuk semua, tetapi Inggeris membezakan "How many" (epal, tiket, kawan) dan "How much" (wang, air, gula).',
      doNotOvergeneralize: 'Jangan lupa tambah "-s" pada kata nama jamak selepas "How many" ("How many apples?").',
      culturalMicroNote: 'Menguasai "How much" vs "How many" ialah antara petanda Bahasa Inggeris yang kemas!',
      grammarConcept: {
        category: 'word-order',
        ruleTitle: 'How Many (Boleh Dikira + -s) vs How Much (Harga / Cecair)',
        memoryRule: 'Boleh bilang 1, 2, 3 → How many · Wang / air / gula → How much',
        explanation: 'Gunakan "How many" dengan kata nama jamak seperti apples, tickets, friends. Gunakan "How much" untuk harga, water, sugar, rice.',
        examples: [
          { correct: 'How many apples do you want?', translation: 'Berapa biji epal anda mahu?', why: 'Focus: ' + 'How many apples' },
          { correct: 'How much is this?', translation: 'Berapakah harga ini?', why: 'Focus: ' + 'How much' },
        ],
      },
      reviewTags: ['grammar', 'quantities', 'unit-5'],
      vocabulary: [
        v('vocab-ms-en-three-apples', 'ms-en-u5-l2', 'I would like three apples', 'Saya mahu tiga biji epal', 'I would like three apples, please.', ['Three apples, please.'], 'I would like three apples, please.', 'Saya mahu tiga biji epal, sila.', 'en-us-three-apples', 'Perhatikan jamak "apples" dengan huruf -s.', ['shopping', 'grammar']),
      ],
      exercises: [
        fb('ms-en-u5-l2-ex1', 'Pilih untuk benda boleh dikira ("apples"):', 'How ', ' apples do you want?', ['many', 'much', 'is', 'more'], 'many', '"Apples" boleh dikira (1, 2, 3), jadi gunakan "How many".'),
        fb('ms-en-u5-l2-ex2', 'Pilih untuk harga ("harga ini"):', 'How ', ' is this?', ['much', 'many', 'are', 'more'], 'much', 'Harga dan wang sentiasa menggunakan "How much".'),
        fb('ms-en-u5-l2-ex3', 'Pilih bentuk jamak yang betul untuk 3 epal:', 'I would like three ', ', please.', ['apples', 'apple', 'much', 'many'], 'apples', 'Dalam Bahasa Inggeris, nombor > 1 memerlukan "-s" ("three apples").'),
        sb('ms-en-u5-l2-ex4', 'Bina ayat: "Saya mahu tiga biji epal."', ['I', 'would', 'like', 'three', 'apples'], ['apple'], 'I would like three apples', '"I would like..." sangat sopan di kedai dan pasar.', { id: 'en-us-three-apples', text: 'I would like three apples' }),
        tr('ms-en-u5-l2-ex5', 'Terjemahkan: "Kedai ini lebih murah."', 'This shop is cheaper', ['This shop is cheaper.'], '"Cheaper" bermaksud lebih murah.'),
      ],
    }),
    makeLesson({
      id: 'ms-en-u5-l3',
      unitId: 'ms-en-unit-5',
      order: 3,
      lessonKind: 'listening',
      title: 'Dengar & Belajar: Membeli Buah di Pasar',
      subtitle: 'Listen & Learn: Buying Fruit',
      objective: 'Fahami perbualan pendek membeli buah dan menanya jumlah harga.',
      standardForm: 'I would like three apples. How much is everything?',
      conversationalForm: 'Three apples please. This shop is cheaper!',
      contextNote: 'Perhatikan sebutan akhir "-s" pada "apples" dan nada soalan "How much".',
      doNotOvergeneralize: 'Ulang dengar dengan butang Slow jika perlu.',
      culturalMicroNote: 'Menyebut "please" dan "thank you" di kedai membuatkan perbualan Inggeris kedengaran sangat sopan.',
      reviewTags: ['listening', 'shopping', 'unit-5'],
      vocabulary: [
        v('vocab-ms-en-u5-story', 'ms-en-u5-l3', 'I would like three apples, please.', 'Saya mahu tiga biji epal, sila.', 'I would like three apples, please.', ['Three apples, please.'], 'I would like three apples, please.', 'Saya mahu tiga biji epal, sila.', 'en-us-u5-story-apples', 'Cara sopan memesan barang di kedai.', ['listening', 'shopping']),
      ],
      exercises: [
        gl('ms-en-u5-l3-ex1', 'read-along', 'Dengar dan ikut baca.', 'en-us-u5-story-apples', 'I would like three apples, please.', 'Saya mahu tiga biji epal, sila.', 'Berapakah biji epal yang diminta?', [
          { id: 'a', label: 'Tiga biji epal' },
          { id: 'b', label: 'Satu cawan kopi' },
          { id: 'c', label: 'Lima tiket bas' },
          { id: 'd', label: 'Dua buah rumah' },
        ], 'a', 'Tiga biji epal', '"Three apples" bermaksud tiga biji epal.', [{ word: 'three apples', meaning: 'tiga biji epal' }]),
        gl('ms-en-u5-l3-ex2', 'meaning', 'Dengar soalan pembeli.', 'en-us-how-much-is-everything', 'How much is everything?', 'Berapa semuanya?', 'Apakah yang ditanya?', [
          { id: 'a', label: 'Jumlah harga semua barang' },
          { id: 'b', label: 'Arah ke hotel' },
          { id: 'c', label: 'Nama penjual' },
          { id: 'd', label: 'Masa mesyuarat' },
        ], 'a', 'Jumlah harga semua barang', '"How much is everything?" = Berapa semuanya?', [{ word: 'everything', meaning: 'semuanya' }]),
        gl('ms-en-u5-l3-ex3', 'meaning', 'Dengar perbandingan ini.', 'en-us-this-shop-is-cheaper', 'This shop is cheaper', 'Kedai ini lebih murah', 'Apakah kelebihan kedai ini?', [
          { id: 'a', label: 'Harganya lebih murah' },
          { id: 'b', label: 'Kedainya tutup' },
          { id: 'c', label: 'Ia sangat jauh' },
          { id: 'd', label: 'Makanannya pedas' },
        ], 'a', 'Harganya lebih murah', '"Cheaper" = lebih murah.', [{ word: 'cheaper', meaning: 'lebih murah' }]),
        gl('ms-en-u5-l3-ex4', 'independent', 'Dengar dahulu.', 'en-us-can-i-pay-by-card', 'Can I pay by card?', 'Bolehkah saya bayar dengan kad?', 'Apakah yang ditanya oleh pembeli?', [
          { id: 'a', label: 'Bolehkah bayar dengan kad' },
          { id: 'b', label: 'Bolehkah duduk di sini' },
          { id: 'c', label: 'Di mana tandas' },
          { id: 'd', label: 'Bila bas bertolak' },
        ], 'a', 'Bolehkah bayar dengan kad', '"Pay by card" bermaksud bayar menggunakan kad.', [{ word: 'pay by card', meaning: 'bayar guna kad' }]),
        dc('ms-en-u5-l3-ex5', 'Juruwang berkata: "That will be ten ringgit, please."', 'Cashier', 'That will be ten ringgit, please.', 'Jumlahnya sepuluh ringgit.', [
          { id: 'a', label: 'Can I pay by card? Thank you!' },
          { id: 'b', label: 'Please come in.' },
          { id: 'c', label: 'I am very tired.' },
          { id: 'd', label: 'Have a safe trip.' },
        ], 'a', 'Can I pay by card? Thank you!', 'Menanya cara bayaran dan mengucapkan terima kasih sangat natural.'),
      ],
    }),
    makeLesson({
      id: 'ms-en-u5-l4',
      unitId: 'ms-en-unit-5',
      order: 4,
      title: 'Penguasaan Unit 5: Membeli-Belah',
      subtitle: 'Unit 5 Mastery: Smart Shopping',
      objective: 'Gabungkan How much/How many, perbandingan dan pembayaran dengan lancar.',
      standardForm: 'How many apples? This shop is cheaper.',
      conversationalForm: 'Three apples please. Can I pay by card?',
      contextNote: 'Ingat: "How many" untuk benda boleh dikira, "How much" untuk wang/harga.',
      doNotOvergeneralize: 'Elakkan "more cheaper" — guna "cheaper" terus.',
      culturalMicroNote: 'Anda kini boleh berbelanja dengan selesa dalam Bahasa Inggeris di pasar atau pusat beli-belah!',
      reviewTags: ['mastery', 'shopping', 'unit-5'],
      vocabulary: [
        v('vocab-ms-en-too-expensive', 'ms-en-u5-l4', 'Too expensive', 'Terlalu mahal', 'That is too expensive.', ['A bit expensive.'], 'That bag is too expensive.', 'Beg itu terlalu mahal.', 'en-us-too-expensive', 'Gunakan "too" untuk maksud "terlalu".', ['shopping', 'adjectives']),
        v('vocab-ms-en-u5-l4-extra', 'ms-en-u5-l4', 'Can I pay by card?', 'Boleh bayar guna kad?', 'Can I pay by card?', ['Card please?'], 'Can I pay by card?', 'Boleh saya bayar dengan kad?', 'en-us-can-i-pay-by-card', 'Gunakan di kaunter pembayaran.', ['shopping']),
      ],
      exercises: [
        mcq('ms-en-u5-l4-ex1', 'Apakah maksud "too expensive"?', [
          { id: 'a', label: 'Terlalu mahal' },
          { id: 'b', label: 'Sangat murah' },
          { id: 'c', label: 'Sangat bersih' },
          { id: 'd', label: 'Terlalu besar' },
        ], 'a', 'Terlalu mahal', '"Too" = terlalu, "expensive" = mahal.', { id: 'en-us-too-expensive', text: 'Too expensive' }),
        fb('ms-en-u5-l4-ex2', 'Pilih perkataan yang betul:', 'How ', ' tickets do we need?', ['many', 'much', 'is', 'does'], 'many', '"Tickets" boleh dikira, jadi gunakan "How many".'),
        sb('ms-en-u5-l4-ex3', 'Bina ayat: "Itu terlalu mahal."', ['That', 'is', 'too', 'expensive'], ['cheaper'], 'That is too expensive', 'Subjek ("That") + "is" + "too expensive".'),
        vr('ms-en-u5-l4-ex4', 'Taip "Terlalu mahal" dalam Bahasa Inggeris.', 'Terlalu mahal', 'Too expensive', ['too expensive', 'That is too expensive'], '"Too expensive" = terlalu mahal.'),
        tr('ms-en-u5-l4-ex5', 'Terjemahkan: "Saya mahu tiga biji epal."', 'I would like three apples', ['I would like three apples.', 'I want three apples', 'Three apples please'], 'Kedua-dua "I would like" dan "I want" diterima.'),
      ],
    }),
  ],
};

// ============================================================================
// UNIT 6 — Friends, Feelings & Do/Does (MS -> EN)
// ============================================================================
const msEnUnit6: Unit = {
  id: 'ms-en-unit-6',
  courseId: 'ms-to-en',
  order: 6,
  stage: 'Everyday',
  title: 'Kawan & Perasaan',
  subtitle: 'Friends, Feelings & Do / Does / Don\'t',
  objectives: [
    'Luahkan perasaan dan pilihan bersama kawan dalam Bahasa Inggeris',
    'Kuasai penggunaan don\'t vs doesn\'t dengan tepat',
    'Fahami perbualan hujung minggu bersama kawan',
  ],
  lessons: [
    makeLesson({
      id: 'ms-en-u6-l1',
      unitId: 'ms-en-unit-6',
      order: 1,
      title: 'Perasaan & Minat',
      subtitle: 'Feelings & Preferences',
      objective: 'Nyatakan rasa gembira, penat, dan apa yang anda suka dalam Bahasa Inggeris.',
      standardForm: 'I am happy today. I am a little tired.',
      conversationalForm: 'I\'m happy today! I\'m a bit tired.',
      contextNote: 'Ingat: dalam Bahasa Inggeris, kata sifat perasaan memerlukan "am/is/are" ("I am happy", bukan "I happy").',
      doNotOvergeneralize: 'Jangan tinggal "am" selepas "I" sebelum kata sifat.',
      culturalMicroNote: 'Bentuk ringkas "I\'m" sangat biasa dalam perbualan harian.',
      reviewTags: ['feelings', 'friends', 'unit-6'],
      vocabulary: [
        v('vocab-ms-en-im-happy', 'ms-en-u6-l1', 'I am happy', 'Saya gembira', 'I am happy.', ['I\'m happy!'], 'I am happy to see you.', 'Saya gembira berjumpa anda.', 'en-us-i-am-happy', 'Gunakan "am" antara "I" dan "happy".', ['feelings']),
        v('vocab-ms-en-im-tired', 'ms-en-u6-l1', 'I am tired', 'Saya penat', 'I am tired.', ['I\'m a bit tired.'], 'I am tired after work.', 'Saya penat selepas kerja.', 'en-us-i-am-tired', 'Sebutan "tired" berakhir dengan bunyi /d/.', ['feelings']),
      ],
      exercises: [
        mcq('ms-en-u6-l1-ex1', 'Pilih ayat Bahasa Inggeris yang BETUL untuk "Saya gembira":', [
          { id: 'a', label: 'I am happy' },
          { id: 'b', label: 'I happy' },
          { id: 'c', label: 'I is happy' },
          { id: 'd', label: 'Me happy' },
        ], 'a', 'I am happy', '"I" sentiasa berpasangan dengan "am" sebelum kata sifat.', { id: 'en-us-i-am-happy', text: 'I am happy' }),
        mcq('ms-en-u6-l1-ex2', 'Apakah maksud "I am tired"?', [
          { id: 'a', label: 'Saya penat' },
          { id: 'b', label: 'Saya gembira' },
          { id: 'c', label: 'Saya sibuk' },
          { id: 'd', label: 'Saya lapar' },
        ], 'a', 'Saya penat', '"Tired" bermaksud penat.', { id: 'en-us-i-am-tired', text: 'I am tired' }),
        sb('ms-en-u6-l1-ex3', 'Bina ayat: "Saya gembira."', ['I', 'am', 'happy'], ['is', 'tired'], 'I am happy', 'Subjek ("I") + "am" + "happy".'),
        vr('ms-en-u6-l1-ex4', 'Taip "Saya penat" dalam Bahasa Inggeris.', 'Saya penat', 'I am tired', ['i am tired', 'I\'m tired', 'I am tired.'], 'Kedua-dua "I am tired" dan "I\'m tired" betul.'),
        tr('ms-en-u6-l1-ex5', 'Terjemahkan: "Saya gembira."', 'I am happy', ['I am happy.', 'I\'m happy', 'I\'m happy.'], 'Jangan lupa "am" / "\'m"!'),
      ],
    }),
    makeLesson({
      id: 'ms-en-u6-l2',
      unitId: 'ms-en-unit-6',
      order: 2,
      lessonKind: 'grammar',
      title: 'Tatabahasa: Don\'t vs Doesn\'t',
      subtitle: 'Grammar: Negative Present Simple',
      objective: 'Gunakan don\'t untuk I/you/we/they dan doesn\'t untuk he/she/it.',
      standardForm: 'I do not like spicy food. She does not drink coffee.',
      conversationalForm: 'I don\'t like spicy food. She doesn\'t drink coffee.',
      contextNote: 'Selepas "doesn\'t", kata kerja kembali ke bentuk asal tanpa "-s" ("She doesn\'t like", BUKAN "She doesn\'t likes"!).',
      doNotOvergeneralize: 'Jangan sekali-kali tambah "-s" pada kata kerja selepas "doesn\'t".',
      culturalMicroNote: 'Ini antara kesilapan paling biasa bagi pelajar — menguasainya membuatkan Bahasa Inggeris anda jauh lebih kemas!',
      grammarConcept: {
        category: 'word-order',
        ruleTitle: 'I/You/We/They → don\'t · He/She/It → doesn\'t + Verb Asal',
        memoryRule: 'Selepas doesn\'t, buang -s pada kata kerja!',
        explanation: 'Gunakan "don\'t" dengan I, you, we, they. Gunakan "doesn\'t" dengan he, she, it — dan kekalkan kata kerja asas tanpa -s.',
        examples: [
          { correct: 'I don\'t like spicy food.', translation: 'Saya tidak suka makanan pedas.', why: 'Focus: I don\'t like' },
          { correct: 'She doesn\'t drink coffee.', translation: 'Dia tidak minum kopi.', why: 'Focus: She doesn\'t drink' },
        ],
      },
      reviewTags: ['grammar', 'negation', 'unit-6'],
      vocabulary: [
        v('vocab-ms-en-dont-like', 'ms-en-u6-l2', 'I don\'t like spicy food', 'Saya tidak suka makanan pedas', 'I do not like spicy food.', ['I don\'t like spicy food.'], 'I don\'t like spicy food, sorry.', 'Maaf, saya tidak suka makanan pedas.', 'en-us-i-dont-like-spicy', 'Gunakan "don\'t" dengan "I".', ['grammar', 'preferences']),
      ],
      exercises: [
        fb('ms-en-u6-l2-ex1', 'Lengkapkan dengan kata nafi yang betul:', 'I ', ' like spicy food.', ['don\'t', 'doesn\'t', 'isn\'t', 'aren\'t'], 'don\'t', '"I" menggunakan "don\'t" (do not).'),
        fb('ms-en-u6-l2-ex2', 'Lengkapkan untuk "She":', 'She ', ' drink coffee.', ['doesn\'t', 'don\'t', 'am not', 'aren\'t'], 'doesn\'t', '"He / She / It" menggunakan "doesn\'t" (does not).'),
        mcq('ms-en-u6-l2-ex3', 'Yang manakah ayat yang BETUL?', [
          { id: 'a', label: 'He doesn\'t like tea.' },
          { id: 'b', label: 'He doesn\'t likes tea.' },
          { id: 'c', label: 'He don\'t like tea.' },
          { id: 'd', label: 'He not like tea.' },
        ], 'a', 'He doesn\'t like tea.', 'Selepas "doesn\'t", gunakan kata kerja asal "like" tanpa "-s"!'),
        sb('ms-en-u6-l2-ex4', 'Bina ayat: "Saya tidak suka makanan pedas."', ['I', 'don\'t', 'like', 'spicy', 'food'], ['doesn\'t'], 'I don\'t like spicy food', '"I" + "don\'t" + "like spicy food".', { id: 'en-us-i-dont-like-spicy', text: 'I don\'t like spicy food' }),
        tr('ms-en-u6-l2-ex5', 'Terjemahkan: "Saya tidak suka makanan pedas."', 'I don\'t like spicy food', ['I do not like spicy food', 'I don\'t like spicy food.', 'I do not like spicy food.'], 'Gunakan "don\'t" / "do not" sebelum kata kerja "like".'),
      ],
    }),
    makeLesson({
      id: 'ms-en-u6-l3',
      unitId: 'ms-en-unit-6',
      order: 3,
      lessonKind: 'listening',
      title: 'Dengar & Belajar: Rancangan Hujung Minggu',
      subtitle: 'Listen & Learn: Weekend Plans',
      objective: 'Fahami kawan berbual tentang perasaan dan jemputan keluar hujung minggu.',
      standardForm: 'I am happy to see you! Let\'s hang out.',
      conversationalForm: 'I\'m not tired today. Let\'s grab coffee!',
      contextNote: 'Dengar perbezaan antara "I\'m happy", "I\'m tired", dan "don\'t like".',
      doNotOvergeneralize: 'Gunakan butang Slow bila-bila masa.',
      culturalMicroNote: '"Let\'s hang out!" ialah padanan Inggeris santai bagi "Jom lepak / keluar!".',
      reviewTags: ['listening', 'friends', 'unit-6'],
      vocabulary: [
        v('vocab-ms-en-u6-story', 'ms-en-u6-l3', 'I am happy today, let\'s grab coffee!', 'Saya gembira hari ini, jom minum kopi!', 'I am happy today, let us have coffee.', ['I\'m happy today, let\'s grab coffee!'], 'I am happy today, let\'s grab coffee!', 'Saya gembira hari ini, jom minum kopi!', 'en-us-u6-story-coffee', 'Jemputan santai dan mesra bersama kawan.', ['listening', 'friends']),
      ],
      exercises: [
        gl('ms-en-u6-l3-ex1', 'read-along', 'Dengar dan ikut baca.', 'en-us-u6-story-coffee', 'I am happy today, let\'s grab coffee!', 'Saya gembira hari ini, jom minum kopi!', 'Apakah yang dicadangkan oleh kawan anda?', [
          { id: 'a', label: 'Minum kopi bersama' },
          { id: 'b', label: 'Mengemas bilik' },
          { id: 'c', label: 'Membeli tiga biji epal' },
          { id: 'd', label: 'Pergi ke lapangan terbang' },
        ], 'a', 'Minum kopi bersama', '"Let\'s grab coffee!" = Jom minum kopi!', [{ word: 'grab coffee', meaning: 'minum kopi' }]),
        gl('ms-en-u6-l3-ex2', 'meaning', 'Dengar ayat ini.', 'en-us-i-dont-like-spicy', 'I don\'t like spicy food', 'Saya tidak suka makanan pedas', 'Apakah pilihan penutur?', [
          { id: 'a', label: 'Tidak suka makanan pedas' },
          { id: 'b', label: 'Sangat suka makanan pedas' },
          { id: 'c', label: 'Sangat penat' },
          { id: 'd', label: 'Mahu bayar guna kad' },
        ], 'a', 'Tidak suka makanan pedas', '"Don\'t like spicy food" = tidak suka makanan pedas.', [{ word: 'spicy', meaning: 'pedas' }]),
        gl('ms-en-u6-l3-ex3', 'meaning', 'Dengar perasaan penutur.', 'en-us-i-am-tired', 'I am tired', 'Saya penat', 'Bagaimanakah keadaan penutur?', [
          { id: 'a', label: 'Penat' },
          { id: 'b', label: 'Gembira' },
          { id: 'c', label: 'Murah' },
          { id: 'd', label: 'Bersih' },
        ], 'a', 'Penat', '"Tired" = penat.', [{ word: 'tired', meaning: 'penat' }]),
        gl('ms-en-u6-l3-ex4', 'independent', 'Dengar dahulu.', 'en-us-i-am-happy', 'I am happy', 'Saya gembira', 'Apakah perasaan penutur?', [
          { id: 'a', label: 'Gembira' },
          { id: 'b', label: 'Penat' },
          { id: 'c', label: 'Sibuk' },
          { id: 'd', label: 'Sedih' },
        ], 'a', 'Gembira', '"Happy" = gembira.', [{ word: 'happy', meaning: 'gembira' }]),
        dc('ms-en-u6-l3-ex5', 'Kawan anda mengajak: "Let\'s grab coffee this weekend!"', 'Alex', 'Let\'s grab coffee this weekend!', 'Jom minum kopi hujung minggu ini!', [
          { id: 'a', label: 'Sure! I am happy to join.' },
          { id: 'b', label: 'How much is everything?' },
          { id: 'c', label: 'That is too expensive.' },
          { id: 'd', label: 'Please come in.' },
        ], 'a', 'Sure! I am happy to join.', '"Sure!" ialah balasan mesra dan semula jadi untuk menerima jemputan.'),
      ],
    }),
    makeLesson({
      id: 'ms-en-u6-l4',
      unitId: 'ms-en-unit-6',
      order: 4,
      title: 'Penguasaan Unit 6: Persahabatan',
      subtitle: 'Unit 6 Mastery: Friends & Feelings',
      objective: 'Gabungkan perasaan, jemputan, dan don\'t/doesn\'t dalam perbualan sosial.',
      standardForm: 'My friend is very friendly. Let\'s hang out.',
      conversationalForm: 'She\'s really friendly! Let\'s hang out soon.',
      contextNote: '"Friendly" berakhir dengan "-ly", tetapi ia kata sifat (ramah), bukan kata keterangan.',
      doNotOvergeneralize: 'Gunakan "is" sebelum "friendly" ("My friend is friendly").',
      culturalMicroNote: 'Menyapa dengan "Nice to see you!" sentiasa menghangatkan perbualan.',
      reviewTags: ['mastery', 'friends', 'unit-6'],
      vocabulary: [
        v('vocab-ms-en-friendly', 'ms-en-u6-l4', 'My friend is friendly', 'Kawan saya ramah', 'My friend is very friendly.', ['My friend is friendly.'], 'My friend is friendly and kind.', 'Kawan saya ramah dan baik hati.', 'en-us-my-friend-is-friendly', 'Ingat "is" antara "My friend" dan "friendly".', ['friends', 'adjectives']),
        v('vocab-ms-en-u6-l4-extra', 'ms-en-u6-l4', 'How are you?', 'Apa khabar?', 'How are you?', ['How are you doing?'], 'How are you today?', 'Apa khabar hari ini?', 'en-us-how-are-you', 'Sapaan mesra kepada kawan.', ['friends']),
      ],
      exercises: [
        mcq('ms-en-u6-l4-ex1', 'Apakah maksud "My friend is friendly"?', [
          { id: 'a', label: 'Kawan saya ramah' },
          { id: 'b', label: 'Kawan saya penat' },
          { id: 'c', label: 'Kawan saya sibuk' },
          { id: 'd', label: 'Kawan saya jauh' },
        ], 'a', 'Kawan saya ramah', '"Friendly" bermaksud ramah.', { id: 'en-us-my-friend-is-friendly', text: 'My friend is friendly' }),
        fb('ms-en-u6-l4-ex2', 'Pilih kata nafi yang betul:', 'He ', ' want coffee right now.', ['doesn\'t', 'don\'t', 'isn\'t', 'am not'], 'doesn\'t', '"He" menggunakan "doesn\'t" + kata kerja asal "want".'),
        sb('ms-en-u6-l4-ex3', 'Bina ayat: "Kawan saya ramah."', ['My', 'friend', 'is', 'friendly'], ['are'], 'My friend is friendly', 'Subjek tunggal "My friend" + "is" + "friendly".'),
        vr('ms-en-u6-l4-ex4', 'Taip "ramah" dalam Bahasa Inggeris.', 'Ramah', 'Friendly', ['friendly'], '"Friendly" = ramah.'),
        tr('ms-en-u6-l4-ex5', 'Terjemahkan: "Kawan saya ramah."', 'My friend is friendly', ['My friend is friendly.', 'My friend is very friendly'], 'Jangan lupa kata kerja "is"!'),
      ],
    }),
  ],
};

// ============================================================================
// UNIT 7 — Travel, Hotels & Wh-Questions (MS -> EN)
// ============================================================================
const msEnUnit7: Unit = {
  id: 'ms-en-unit-7',
  courseId: 'ms-to-en',
  order: 7,
  stage: 'Everyday',
  title: 'Mengembara & Hotel',
  subtitle: 'Hotels, Airports & Polite Requests',
  objectives: [
    'Daftar masuk hotel dan minta bantuan perjalanan dengan sopan',
    'Kuasai soalan Wh (Where, When, Who, What) dan permintaan "Could you..."',
    'Fahami perbualan kaunter hotel dalam Listen & Learn',
  ],
  lessons: [
    makeLesson({
      id: 'ms-en-u7-l1',
      unitId: 'ms-en-unit-7',
      order: 1,
      title: 'Daftar Masuk Hotel & Lapangan Terbang',
      subtitle: 'Hotel Check-In & Travel Help',
      objective: 'Maklumkan tempahan bilik dan minta bantuan dengan sopan semasa mengembara.',
      standardForm: 'I have a room reservation. Could you help me?',
      conversationalForm: 'Hi, I have a booking. Could you help me, please?',
      contextNote: '"Could you help me?" lebih sopan berbanding "Can you help me?" di hotel atau lapangan terbang.',
      doNotOvergeneralize: 'Jangan lupa "a" sebelum "room reservation" ("I have a room reservation").',
      culturalMicroNote: 'Frasa "I have a reservation under [nama]" sangat biasa di hotel seluruh dunia.',
      reviewTags: ['travel', 'hotel', 'unit-7'],
      vocabulary: [
        v('vocab-ms-en-reservation', 'ms-en-u7-l1', 'I have a room reservation', 'Saya ada tempahan bilik', 'I have a room reservation.', ['I have a booking.'], 'Good afternoon, I have a room reservation.', 'Selamat petang, saya ada tempahan bilik.', 'en-us-room-reservation', 'Gunakan di kaunter daftar masuk hotel.', ['travel', 'hotel']),
        v('vocab-ms-en-u7-l1-extra', 'ms-en-u7-l1', 'Could you help me?', 'Bolehkah anda bantu saya?', 'Could you help me?', ['Can you help me?'], 'Excuse me, could you help me?', 'Maaf, bolehkah anda bantu saya?', 'en-us-could-you-help-me', 'Permintaan bantuan yang sopan.', ['travel']),
      ],
      exercises: [
        mcq('ms-en-u7-l1-ex1', 'Apakah yang anda katakan di kaunter daftar masuk hotel?', [
          { id: 'a', label: 'I have a room reservation' },
          { id: 'b', label: 'I clean my room' },
          { id: 'c', label: 'This shop is cheaper' },
          { id: 'd', label: 'I don\'t like spicy food' },
        ], 'a', 'I have a room reservation', '"Room reservation" bermaksud tempahan bilik.', { id: 'en-us-room-reservation', text: 'I have a room reservation' }),
        mcq('ms-en-u7-l1-ex2', 'Pilih cara PALING sopan untuk meminta bantuan:', [
          { id: 'a', label: 'Could you help me, please?' },
          { id: 'b', label: 'Help me now.' },
          { id: 'c', label: 'You help me.' },
          { id: 'd', label: 'Too expensive.' },
        ], 'a', 'Could you help me, please?', '"Could you... please?" sangat sopan dan profesional.', { id: 'en-us-could-you-help-me', text: 'Could you help me?' }),
        sb('ms-en-u7-l1-ex3', 'Bina ayat: "Saya ada tempahan bilik."', ['I', 'have', 'a', 'room', 'reservation'], ['is'], 'I have a room reservation', 'Subjek ("I") + "have" + "a room reservation".'),
        vr('ms-en-u7-l1-ex4', 'Taip "tempahan" dalam Bahasa Inggeris.', 'Tempahan', 'Reservation', ['reservation', 'booking'], '"Reservation" (standard) dan "booking" (harian) kedua-duanya tepat.'),
        tr('ms-en-u7-l1-ex5', 'Terjemahkan: "Saya ada tempahan bilik."', 'I have a room reservation', ['I have a room reservation.', 'I have a booking'], 'Jangan lupa artikel "a" sebelum "room reservation".'),
      ],
    }),
    makeLesson({
      id: 'ms-en-u7-l2',
      unitId: 'ms-en-unit-7',
      order: 2,
      lessonKind: 'grammar',
      title: 'Tatabahasa: Soalan Wh (Where, When, Who)',
      subtitle: 'Grammar: Travel Wh-Questions',
      objective: 'Bina soalan perjalanan yang tepat menggunakan Where, When, dan does.',
      standardForm: 'Where is the gate? When does the bus leave?',
      conversationalForm: 'Where\'s the gate? When does the bus leave?',
      contextNote: 'Dalam soalan Inggeris, letakkan "is/does" SEBELUM subjek ("Where is the hotel?", bukan "Where the hotel is?").',
      doNotOvergeneralize: 'Jangan lupa "does" sebelum subjek tunggal dalam soalan kata kerja ("When does the bus leave?").',
      culturalMicroNote: 'Menguasai susunan soalan Wh membantu anda di mana-mana lapangan terbang antarabangsa.',
      grammarConcept: {
        category: 'word-order',
        ruleTitle: 'Wh-Word + is / does + Subject',
        memoryRule: 'Soalan Inggeris: Wh + is/does dahulu, baru subjek!',
        explanation: 'Gunakan "Where is..." untuk lokasi, dan "When does... [verb asal]" untuk masa berlepas atau jadual.',
        examples: [
          { correct: 'Where is the boarding gate?', translation: 'Di manakah pintu berlepas?', why: 'Focus: ' + 'Where is' },
          { correct: 'When does the bus leave?', translation: 'Bilakah bas bertolak?', why: 'Focus: ' + 'When does ... leave' },
        ],
      },
      reviewTags: ['grammar', 'questions', 'travel', 'unit-7'],
      vocabulary: [
        v('vocab-ms-en-bus-leave', 'ms-en-u7-l2', 'When does the bus leave?', 'Bilakah bas bertolak?', 'When does the bus leave?', ['What time does the bus leave?'], 'Excuse me, when does the bus leave?', 'Maaf, bilakah bas bertolak?', 'en-us-when-does-bus-leave', 'Perhatikan "does" sebelum "the bus" dan kata kerja asal "leave".', ['grammar', 'travel']),
      ],
      exercises: [
        fb('ms-en-u7-l2-ex1', 'Lengkapkan soalan masa berlepas:', 'When ', ' the bus leave?', ['does', 'is', 'are', 'do'], 'does', 'Subjek tunggal "the bus" + kata kerja "leave" memerlukan "does".'),
        fb('ms-en-u7-l2-ex2', 'Tanya lokasi pintu berlepas:', '', ' is the boarding gate?', ['Where', 'When', 'Who', 'How'], 'Where', '"Where" bermaksud "di mana".'),
        mcq('ms-en-u7-l2-ex3', 'Pilih susunan soalan yang BETUL:', [
          { id: 'a', label: 'Where is the hotel?' },
          { id: 'b', label: 'Where the hotel is?' },
          { id: 'c', label: 'Is where the hotel?' },
          { id: 'd', label: 'Hotel is where?' },
        ], 'a', 'Where is the hotel?', 'Soalan Inggeris meletakkan "is" terus selepas "Where".'),
        sb('ms-en-u7-l2-ex4', 'Bina soalan: "Bilakah bas bertolak?"', ['When', 'does', 'the', 'bus', 'leave'], ['is'], 'When does the bus leave', '"When" + "does" + "the bus" + "leave".', { id: 'en-us-when-does-bus-leave', text: 'When does the bus leave?' }),
        tr('ms-en-u7-l2-ex5', 'Terjemahkan: "Bilakah bas bertolak?"', 'When does the bus leave?', ['When does the bus leave', 'What time does the bus leave?'], 'Ingat struktur Wh + does + subjek + kata kerja asal.'),
      ],
    }),
    makeLesson({
      id: 'ms-en-u7-l3',
      unitId: 'ms-en-unit-7',
      order: 3,
      lessonKind: 'listening',
      title: 'Dengar & Belajar: Di Kaunter Hotel',
      subtitle: 'Listen & Learn: Hotel Check-In',
      objective: 'Fahami perbualan ringkas daftar masuk hotel dan jadual bas.',
      standardForm: 'Good afternoon, I have a room reservation.',
      conversationalForm: 'Could you help me? When does the bus leave?',
      contextNote: 'Fokus pada kata kunci seperti "reservation", "help", dan "leave".',
      doNotOvergeneralize: 'Gunakan butang Slow bila-bila masa.',
      culturalMicroNote: 'Menyapa dengan "Good afternoon" dahulu sentiasa memberi tanggapan yang baik.',
      reviewTags: ['listening', 'travel', 'hotel', 'unit-7'],
      vocabulary: [
        v('vocab-ms-en-u7-story', 'ms-en-u7-l3', 'Good afternoon, I have a room reservation.', 'Selamat petang, saya ada tempahan bilik.', 'Good afternoon, I have a room reservation.', ['Hi, I have a room reservation.'], 'Good afternoon, I have a room reservation.', 'Selamat petang, saya ada tempahan bilik.', 'en-us-u7-story-hotel', 'Ayat pembuka standard di mana-mana kaunter hotel.', ['listening', 'hotel']),
      ],
      exercises: [
        gl('ms-en-u7-l3-ex1', 'read-along', 'Dengar dan ikut baca.', 'en-us-u7-story-hotel', 'Good afternoon, I have a room reservation.', 'Selamat petang, saya ada tempahan bilik.', 'Di manakah penutur berada?', [
          { id: 'a', label: 'Di kaunter pendaftaran hotel' },
          { id: 'b', label: 'Di dapur rumah' },
          { id: 'c', label: 'Di gerai buah' },
          { id: 'd', label: 'Di bilik darjah' },
        ], 'a', 'Di kaunter pendaftaran hotel', '"Room reservation" = tempahan bilik hotel.', [{ word: 'room reservation', meaning: 'tempahan bilik' }]),
        gl('ms-en-u7-l3-ex2', 'meaning', 'Dengar soalan pengembara.', 'en-us-when-does-bus-leave', 'When does the bus leave?', 'Bilakah bas bertolak?', 'Apakah yang ingin diketahui?', [
          { id: 'a', label: 'Waktu bas bertolak' },
          { id: 'b', label: 'Harga makanan' },
          { id: 'c', label: 'Nama kawan' },
          { id: 'd', label: 'Nombor bilik' },
        ], 'a', 'Waktu bas bertolak', '"When ... leave" menanya waktu bertolak.', [{ word: 'leave', meaning: 'bertolak' }]),
        gl('ms-en-u7-l3-ex3', 'meaning', 'Dengar permintaan sopan.', 'en-us-could-you-help-me', 'Could you help me?', 'Bolehkah anda bantu saya?', 'Apakah maksudnya?', [
          { id: 'a', label: 'Meminta bantuan dengan sopan' },
          { id: 'b', label: 'Mengucapkan selamat tinggal' },
          { id: 'c', label: 'Menanya harga' },
          { id: 'd', label: 'Memesan air' },
        ], 'a', 'Meminta bantuan dengan sopan', '"Could you help me?" sangat sopan.', [{ word: 'help', meaning: 'bantu' }]),
        gl('ms-en-u7-l3-ex4', 'independent', 'Dengar dahulu.', 'en-us-have-a-nice-day', 'Have a nice day!', 'Semoga hari anda indah!', 'Bilakah ucapan ini biasa disebut?', [
          { id: 'a', label: 'Ketika mengucapkan selamat tinggal dengan mesra' },
          { id: 'b', label: 'Ketika meminta diskaun' },
          { id: 'c', label: 'Ketika mengemas bilik' },
          { id: 'd', label: 'Ketika marah' },
        ], 'a', 'Ketika mengucapkan selamat tinggal dengan mesra', '"Have a nice day!" ialah ucapan mesra ketika berpisah.', [{ word: 'nice day', meaning: 'hari yang indah' }]),
        dc('ms-en-u7-l3-ex5', 'Penyambut tetamu menyerahkan kunci: "Here is your room key. Enjoy your stay!"', 'Receptionist', 'Here is your room key. Enjoy your stay!', 'Ini kunci bilik anda. Selamat menginap!', [
          { id: 'a', label: 'Thank you very much!' },
          { id: 'b', label: 'That is too expensive.' },
          { id: 'c', label: 'I don\'t like spicy food.' },
          { id: 'd', label: 'Please come in.' },
        ], 'a', 'Thank you very much!', 'Ucapan terima kasih yang ringkas dan sopan.'),
      ],
    }),
    makeLesson({
      id: 'ms-en-u7-l4',
      unitId: 'ms-en-unit-7',
      order: 4,
      title: 'Penguasaan Unit 7: Pengembaraan',
      subtitle: 'Unit 7 Mastery: Confident Travel',
      objective: 'Gunakan frasa hotel, soalan Wh dan ucapan selamat jalan dalam Bahasa Inggeris.',
      standardForm: 'Here is my passport. Have a safe trip!',
      conversationalForm: 'Safe travels! See you soon.',
      contextNote: '"Have a safe trip!" ialah padanan mesra untuk "Selamat jalan!".',
      doNotOvergeneralize: 'Jangan lupa "a" dalam "Have a safe trip!".',
      culturalMicroNote: 'Anda kini bersedia mendaftar masuk hotel dan bertanya arah di mana-mana lapangan terbang.',
      reviewTags: ['mastery', 'travel', 'unit-7'],
      vocabulary: [
        v('vocab-ms-en-safe-trip', 'ms-en-u7-l4', 'Have a safe trip!', 'Selamat jalan!', 'Have a safe trip!', ['Safe travels!'], 'Have a safe trip to Langkawi!', 'Selamat jalan ke Langkawi!', 'en-us-have-a-safe-trip', 'Ucapan mesra untuk orang yang akan bermusafir.', ['travel', 'polite']),
        v('vocab-ms-en-u7-l4-extra', 'ms-en-u7-l4', 'Have a nice day!', 'Semoga hari anda indah!', 'Have a nice day!', ['Nice day!'], 'Thank you, have a nice day!', 'Terima kasih, semoga hari anda indah!', 'en-us-have-a-nice-day', 'Ucapan mesra sebelum berpisah.', ['travel']),
      ],
      exercises: [
        mcq('ms-en-u7-l4-ex1', 'Apakah padanan Bahasa Inggeris untuk "Selamat jalan!"?', [
          { id: 'a', label: 'Have a safe trip!' },
          { id: 'b', label: 'Please come in!' },
          { id: 'c', label: 'I am tired.' },
          { id: 'd', label: 'How much is this?' },
        ], 'a', 'Have a safe trip!', '"Have a safe trip!" atau "Safe travels!" bermaksud Selamat jalan.', { id: 'en-us-have-a-safe-trip', text: 'Have a safe trip!' }),
        fb('ms-en-u7-l4-ex2', 'Lengkapkan soalan lokasi:', 'Where ', ' the airport bus?', ['is', 'does', 'do', 'am'], 'is', 'Gunakan "is" untuk menanya lokasi sesuatu benda tunggal.'),
        sb('ms-en-u7-l4-ex3', 'Bina ayat: "Selamat jalan!"', ['Have', 'a', 'safe', 'trip'], ['is'], 'Have a safe trip', 'Jangan lupa artikel "a" sebelum "safe trip".'),
        vr('ms-en-u7-l4-ex4', 'Taip "Selamat jalan" dalam Bahasa Inggeris.', 'Selamat jalan', 'Have a safe trip', ['Have a safe trip!', 'Safe travels', 'Safe travels!'], 'Kedua-dua "Have a safe trip" dan "Safe travels" tepat.'),
        tr('ms-en-u7-l4-ex5', 'Terjemahkan: "Bolehkah anda bantu saya?"', 'Could you help me?', ['Could you help me', 'Can you help me?', 'Can you help me'], '"Could you help me?" sopan dan sangat berguna.'),
      ],
    }),
  ],
};

// ============================================================================
// UNIT 8 — Study, Work & Past/Present/Future Tenses (MS -> EN)
// ============================================================================
const msEnUnit8: Unit = {
  id: 'ms-en-unit-8',
  courseId: 'ms-to-en',
  order: 8,
  stage: 'Everyday',
  title: 'Belajar & Bekerja',
  subtitle: 'Study, Work & English Tenses',
  objectives: [
    'Berbual tentang kerja, pejabat, pengajian dan mesyuarat dalam Bahasa Inggeris',
    'Bezakan Past (worked), Present Continuous (am working) dan Future (will work)',
    'Fahami jadual pejabat dalam Listen & Learn',
  ],
  lessons: [
    makeLesson({
      id: 'ms-en-u8-l1',
      unitId: 'ms-en-unit-8',
      order: 1,
      title: 'Di Pejabat & Universiti',
      subtitle: 'Office & Study Vocabulary',
      objective: 'Perkenalkan kerja, pengajian, dan jadual mesyuarat dengan jelas.',
      standardForm: 'I work at an office. We have a meeting today.',
      conversationalForm: 'I\'m busy today — I have a meeting at ten.',
      contextNote: 'Gunakan "an" sebelum perkataan bermula bunyi vokal seperti "an office".',
      doNotOvergeneralize: 'Jangan kata "a office" — bunyi vokal memerlukan "an office".',
      culturalMicroNote: 'Menyatakan "I am learning English" dengan yakin sentiasa dihargai di tempat kerja.',
      reviewTags: ['work', 'study', 'unit-8'],
      vocabulary: [
        v('vocab-ms-en-learning-english', 'ms-en-u8-l1', 'I am learning English', 'Saya sedang belajar Bahasa Inggeris', 'I am learning English.', ['I\'m learning English.'], 'I am learning English every day.', 'Saya belajar Bahasa Inggeris setiap hari.', 'en-us-i-am-learning-english', '"am + learning" menunjukkan tindakan sedang berlaku.', ['study']),
        v('vocab-ms-en-meeting-today', 'ms-en-u8-l1', 'We have a meeting today', 'Kami ada mesyuarat hari ini', 'We have a meeting today.', ['We\'ve got a meeting today.'], 'We have a meeting today at ten.', 'Kami ada mesyuarat hari ini pukul sepuluh.', 'en-us-we-have-a-meeting', 'Frasa asas pejabat yang sangat berguna.', ['work']),
      ],
      exercises: [
        mcq('ms-en-u8-l1-ex1', 'Apakah maksud "We have a meeting today"?', [
          { id: 'a', label: 'Kami ada mesyuarat hari ini' },
          { id: 'b', label: 'Kami mahu makan tengah hari' },
          { id: 'c', label: 'Kami ada tempahan bilik' },
          { id: 'd', label: 'Kami tinggal di KL' },
        ], 'a', 'Kami ada mesyuarat hari ini', '"Meeting" = mesyuarat, "today" = hari ini.', { id: 'en-us-we-have-a-meeting', text: 'We have a meeting today' }),
        fb('ms-en-u8-l1-ex2', 'Pilih artikel yang betul sebelum "office":', 'I work at ', ' office in KL.', ['an', 'a', 'are', 'am'], 'an', 'Perkataan "office" bermula dengan bunyi vokal, jadi guna "an".'),
        sb('ms-en-u8-l1-ex3', 'Bina ayat: "Saya sedang belajar Bahasa Inggeris."', ['I', 'am', 'learning', 'English'], ['is'], 'I am learning English', '"I am" + "learning" + "English".', { id: 'en-us-i-am-learning-english', text: 'I am learning English' }),
        vr('ms-en-u8-l1-ex4', 'Taip "mesyuarat" dalam Bahasa Inggeris.', 'Mesyuarat', 'Meeting', ['meeting'], '"Meeting" = mesyuarat.'),
        tr('ms-en-u8-l1-ex5', 'Terjemahkan: "Saya sedang belajar Bahasa Inggeris."', 'I am learning English', ['I am learning English.', 'I\'m learning English', 'I\'m learning English.'], 'Gunakan "am learning" untuk aktiviti yang sedang berlangsung.'),
      ],
    }),
    makeLesson({
      id: 'ms-en-u8-l2',
      unitId: 'ms-en-unit-8',
      order: 2,
      lessonKind: 'grammar',
      title: 'Tatabahasa: Masa Lalu, Kini & Hadapan',
      subtitle: 'Grammar: Past, Present & Future Tenses',
      objective: 'Tukar kata kerja mengikut masa: worked (semalam), working (sekarang), will work (esok).',
      standardForm: 'I worked yesterday. I am working now. I will go tomorrow.',
      conversationalForm: 'I worked yesterday, I\'m working now, I\'ll go tomorrow.',
      contextNote: 'Dalam Bahasa Melayu, kata kerja tidak berubah ("sudah kerja / sedang kerja / akan kerja"). Dalam Bahasa Inggeris, kata kerja BERUBAH: tambah "-ed" untuk masa lalu, "am + -ing" untuk sedang berlaku, dan "will + verb asal" untuk masa depan.',
      doNotOvergeneralize: 'Jangan kata "I will went" — selepas "will", sentiasa guna kata kerja asal ("I will go")!',
      culturalMicroNote: 'Ini perbezaan terbesar antara tatabahasa BM dan Inggeris — berlatih 3 pola ini memberi lonjakan besar!',
      grammarConcept: {
        category: 'word-order',
        ruleTitle: 'Past (-ed) · Now (am/is + -ing) · Future (will + Verb Asal)',
        memoryRule: 'Yesterday → worked · Now → am working · Tomorrow → will go',
        explanation: 'Bahasa Inggeris menandakan masa pada kata kerja. Selepas "will", kekalkan kata kerja asal tanpa -ed atau -ing.',
        examples: [
          { correct: 'I worked yesterday.', translation: 'Saya bekerja semalam.', why: 'Focus: ' + 'worked' },
          { correct: 'I am working now.', translation: 'Saya sedang bekerja sekarang.', why: 'Focus: ' + 'am working' },
          { correct: 'I will go tomorrow.', translation: 'Saya akan pergi esok.', why: 'Focus: ' + 'will go' },
        ],
      },
      reviewTags: ['grammar', 'tenses', 'unit-8'],
      vocabulary: [
        v('vocab-ms-en-will-go-tomorrow', 'ms-en-u8-l2', 'I will go tomorrow', 'Saya akan pergi esok', 'I will go tomorrow.', ['I\'ll go tomorrow.'], 'I will go to the office tomorrow.', 'Saya akan pergi ke pejabat esok.', 'en-us-i-will-go-tomorrow', '"Will" + kata kerja asal "go" untuk masa hadapan.', ['grammar', 'time']),
      ],
      exercises: [
        fb('ms-en-u8-l2-ex1', 'Pilih kata kerja masa LALU ("yesterday"):', 'I ', ' at the office yesterday.', ['worked', 'working', 'will work', 'works'], 'worked', '"Yesterday" (semalam) memerlukan bentuk masa lalu: "worked".'),
        fb('ms-en-u8-l2-ex2', 'Pilih kata kerja masa KINI ("now"):', 'I am ', ' right now.', ['working', 'worked', 'will work', 'work'], 'working', '"Am + -ing" ("am working") untuk tindakan sedang berlaku sekarang.'),
        fb('ms-en-u8-l2-ex3', 'Pilih kata kerja masa HADAPAN ("tomorrow"):', 'I will ', ' tomorrow.', ['go', 'went', 'going', 'goes'], 'go', 'Selepas "will", sentiasa gunakan kata kerja asal ("go").'),
        sb('ms-en-u8-l2-ex4', 'Bina ayat: "Saya akan pergi esok."', ['I', 'will', 'go', 'tomorrow'], ['went'], 'I will go tomorrow', '"I" + "will" + kata kerja asal "go" + "tomorrow".', { id: 'en-us-i-will-go-tomorrow', text: 'I will go tomorrow' }),
        tr('ms-en-u8-l2-ex5', 'Terjemahkan: "Saya akan pergi esok."', 'I will go tomorrow', ['I will go tomorrow.', 'I\'ll go tomorrow', 'I\'ll go tomorrow.'], 'Bentuk ringkas "I\'ll" dan penuh "I will" kedua-duanya betul.'),
      ],
    }),
    makeLesson({
      id: 'ms-en-u8-l3',
      unitId: 'ms-en-unit-8',
      order: 3,
      lessonKind: 'listening',
      title: 'Dengar & Belajar: Jadual Pejabat',
      subtitle: 'Listen & Learn: Office Schedule',
      objective: 'Kenal pasti masa lalu, sedang berlaku, dan masa depan dalam perbualan kerja.',
      standardForm: 'I am working now. We have a meeting today.',
      conversationalForm: 'I\'ll go tomorrow. I\'m learning English too!',
      contextNote: 'Dengar perkataan "am -ing", "today", dan "will ... tomorrow".',
      doNotOvergeneralize: 'Gunakan butang Slow bila perlu.',
      culturalMicroNote: 'Perbualan jadual ringkas amat berguna dalam e-mel dan panggilan kerja.',
      reviewTags: ['listening', 'work', 'unit-8'],
      vocabulary: [
        v('vocab-ms-en-u8-story', 'ms-en-u8-l3', 'I am working at the office today.', 'Saya sedang bekerja di pejabat hari ini.', 'I am working at the office today.', ['I\'m working at the office today.'], 'I am working at the office today.', 'Saya sedang bekerja di pejabat hari ini.', 'en-us-u8-story-office', 'Menunjukkan kerja yang sedang dijalankan hari ini.', ['listening', 'work']),
      ],
      exercises: [
        gl('ms-en-u8-l3-ex1', 'read-along', 'Dengar dan ikut baca.', 'en-us-u8-story-office', 'I am working at the office today.', 'Saya sedang bekerja di pejabat hari ini.', 'Di manakah penutur bekerja hari ini?', [
          { id: 'a', label: 'Di pejabat' },
          { id: 'b', label: 'Di pasar malam' },
          { id: 'c', label: 'Di pantai Langkawi' },
          { id: 'd', label: 'Di dapur' },
        ], 'a', 'Di pejabat', '"At the office" bermaksud di pejabat.', [{ word: 'office', meaning: 'pejabat' }]),
        gl('ms-en-u8-l3-ex2', 'meaning', 'Dengar rancangan esok.', 'en-us-i-will-go-tomorrow', 'I will go tomorrow', 'Saya akan pergi esok', 'Bilakah penutur akan pergi?', [
          { id: 'a', label: 'Esok' },
          { id: 'b', label: 'Semalam' },
          { id: 'c', label: 'Minggu lepas' },
          { id: 'd', label: 'Tahun lepas' },
        ], 'a', 'Esok', '"Will go tomorrow" = akan pergi esok.', [{ word: 'tomorrow', meaning: 'esok' }]),
        gl('ms-en-u8-l3-ex3', 'meaning', 'Dengar jadual hari ini.', 'en-us-we-have-a-meeting', 'We have a meeting today', 'Kami ada mesyuarat hari ini', 'Apakah aktiviti hari ini?', [
          { id: 'a', label: 'Mesyuarat' },
          { id: 'b', label: 'Membeli epal' },
          { id: 'c', label: 'Bercuti' },
          { id: 'd', label: 'Mengemas bilik' },
        ], 'a', 'Mesyuarat', '"Meeting" = mesyuarat.', [{ word: 'meeting', meaning: 'mesyuarat' }]),
        gl('ms-en-u8-l3-ex4', 'independent', 'Dengar dahulu.', 'en-us-i-am-learning-english', 'I am learning English', 'Saya sedang belajar Bahasa Inggeris', 'Apakah yang sedang dipelajari?', [
          { id: 'a', label: 'Bahasa Inggeris' },
          { id: 'b', label: 'Memasak' },
          { id: 'c', label: 'Memandu kereta' },
          { id: 'd', label: 'Berenang' },
        ], 'a', 'Bahasa Inggeris', '"Learning English" = belajar Bahasa Inggeris.', [{ word: 'learning', meaning: 'sedang belajar' }]),
        dc('ms-en-u8-l3-ex5', 'Rakan sekerja bertanya: "Are you free at 2 PM?" tetapi jadual anda penuh.', 'Colleague', 'Are you free at 2 PM?', 'Adakah anda lapang pukul 2 petang?', [
          { id: 'a', label: 'Sorry, we have a meeting today.' },
          { id: 'b', label: 'Please come in.' },
          { id: 'c', label: 'Three apples, please.' },
          { id: 'd', label: 'Have a safe trip!' },
        ], 'a', 'Sorry, we have a meeting today.', 'Menolak dengan sopan menggunakan "Sorry..." dan sebab yang jelas.'),
      ],
    }),
    makeLesson({
      id: 'ms-en-u8-l4',
      unitId: 'ms-en-unit-8',
      order: 4,
      title: 'Penguasaan Unit 8: Kerja & Masa',
      subtitle: 'Unit 8 Mastery: Work & Tenses',
      objective: 'Gunakan tense masa lalu/kini/depan serta frasa kerja harian dengan tepat.',
      standardForm: 'I am very busy today, but I will help tomorrow.',
      conversationalForm: 'I\'m really busy today — see you tomorrow!',
      contextNote: 'Gabungkan "but" (tetapi) untuk menyambung dua idea berlawanan.',
      doNotOvergeneralize: 'Jangan lupa "am" sebelum "busy" ("I am busy").',
      culturalMicroNote: 'Menyatakan jadual dengan jelas amat dihormati dalam komunikasi kerja antarabangsa.',
      reviewTags: ['mastery', 'work', 'unit-8'],
      vocabulary: [
        v('vocab-ms-en-very-busy', 'ms-en-u8-l4', 'I am very busy today', 'Saya sangat sibuk hari ini', 'I am very busy today.', ['I\'m really busy today.'], 'Sorry, I am very busy today.', 'Maaf, saya sangat sibuk hari ini.', 'en-us-i-am-very-busy', '"Busy" ialah kata sifat, jadi perlukan "am".', ['work', 'adjectives']),
        v('vocab-ms-en-u8-l4-extra', 'ms-en-u8-l4', 'Go to work by train', 'Pergi kerja naik tren', 'I go to work by train.', ['Take the train to work'], 'I go to work by train every day.', 'Saya pergi kerja naik tren setiap hari.', 'en-us-go-to-work-by-train', 'Rutin harian ke pejabat.', ['work']),
      ],
      exercises: [
        mcq('ms-en-u8-l4-ex1', 'Apakah maksud "I am very busy today"?', [
          { id: 'a', label: 'Saya sangat sibuk hari ini' },
          { id: 'b', label: 'Saya sangat gembira hari ini' },
          { id: 'c', label: 'Kedai ini lebih murah' },
          { id: 'd', label: 'Saya ada tempahan bilik' },
        ], 'a', 'Saya sangat sibuk hari ini', '"Busy" bermaksud sibuk.', { id: 'en-us-i-am-very-busy', text: 'I am very busy today' }),
        fb('ms-en-u8-l4-ex2', 'Pilih bentuk kata kerja masa lalu:', 'Yesterday, she ', ' from home.', ['worked', 'working', 'will work', 'work'], 'worked', '"Yesterday" memerlukan bentuk masa lalu "worked".'),
        sb('ms-en-u8-l4-ex3', 'Bina ayat: "Saya sangat sibuk hari ini."', ['I', 'am', 'very', 'busy', 'today'], ['is'], 'I am very busy today', '"I am" + "very busy" + "today".'),
        vr('ms-en-u8-l4-ex4', 'Taip "sibuk" dalam Bahasa Inggeris.', 'Sibuk', 'Busy', ['busy'], '"Busy" = sibuk.'),
        tr('ms-en-u8-l4-ex5', 'Terjemahkan: "Saya sangat sibuk hari ini."', 'I am very busy today', ['I am very busy today.', 'I\'m very busy today', 'I\'m really busy today'], 'Tepat dan natural!'),
      ],
    }),
  ],
};

// ============================================================================
// UNIT 9 — Malaysian Culture & Celebrations in English (MS -> EN)
// ============================================================================
const msEnUnit9: Unit = {
  id: 'ms-en-unit-9',
  courseId: 'ms-to-en',
  order: 9,
  stage: 'Everyday',
  title: 'Budaya & Perayaan',
  subtitle: 'Sharing Malaysian Culture in English',
  objectives: [
    'Terangkan perayaan Malaysia, rumah terbuka dan adab melawat dalam Bahasa Inggeris',
    'Kuasai kata nama jamak Inggeris (-s / -es / tidak sekata) dan jemputan mesra',
    'Fahami cerita Rumah Terbuka dalam Bahasa Inggeris',
  ],
  lessons: [
    makeLesson({
      id: 'ms-en-u9-l1',
      unitId: 'ms-en-unit-9',
      order: 1,
      title: 'Rumah Terbuka & Ucapan Perayaan',
      subtitle: 'Open House & Festive Greetings',
      objective: 'Jemput tetamu antarabangsa menikmati makanan Malaysia dalam Bahasa Inggeris.',
      standardForm: 'Welcome to our open house! Please help yourself.',
      conversationalForm: 'Please help yourself! The food is delicious.',
      contextNote: '"Please help yourself" ialah padanan Bahasa Inggeris paling semula jadi untuk "Jemput makan!".',
      doNotOvergeneralize: 'Jangan terjemah terus "invite eat" — gunakan "Please help yourself!" atau "Please enjoy the food!".',
      culturalMicroNote: 'Pelancong dan rakan luar negara amat gemar mendengar cerita tentang Rumah Terbuka Malaysia!',
      reviewTags: ['culture', 'festivals', 'unit-9'],
      vocabulary: [
        v('vocab-ms-en-help-yourself', 'ms-en-u9-l1', 'Please help yourself', 'Jemput makan / Sila ambil sendiri', 'Please help yourself to the food.', ['Please help yourself!'], 'Welcome! Please help yourself to the nasi lemak.', 'Selamat datang! Jemput makan nasi lemak.', 'en-us-please-help-yourself', 'Padanan Inggeris semula jadi bagi "Jemput makan".', ['culture', 'polite']),
        v('vocab-ms-en-u9-l1-extra', 'ms-en-u9-l1', 'Congratulations, great job!', 'Tahniah, kerja hebat!', 'Congratulations!', ['Congrats!'], 'Congratulations, great job!', 'Tahniah, kerja yang hebat!', 'en-us-congratulations-great-job', 'Ucapan tahniah perayaan & kejayaan.', ['culture']),
      ],
      exercises: [
        mcq('ms-en-u9-l1-ex1', 'Apakah padanan Inggeris PALING semula jadi untuk "Jemput makan!"?', [
          { id: 'a', label: 'Please help yourself!' },
          { id: 'b', label: 'Invite eat now!' },
          { id: 'c', label: 'How much is everything?' },
          { id: 'd', label: 'When does the bus leave?' },
        ], 'a', 'Please help yourself!', '"Please help yourself!" menjemput tetamu menikmati hidangan dengan mesra.', { id: 'en-us-please-help-yourself', text: 'Please help yourself' }),
        mcq('ms-en-u9-l1-ex2', 'Apakah maksud "open house" dalam budaya Malaysia?', [
          { id: 'a', label: 'Rumah terbuka semasa perayaan' },
          { id: 'b', label: 'Kedai buku' },
          { id: 'c', label: 'Pintu berlepas' },
          { id: 'd', label: 'Mesyuarat pejabat' },
        ], 'a', 'Rumah terbuka semasa perayaan', '"Open house" = Rumah terbuka.'),
        sb('ms-en-u9-l1-ex3', 'Bina ayat: "Jemput makan!" (Bahasa Inggeris)', ['Please', 'help', 'yourself'], ['eat', 'invite'], 'Please help yourself', '"Please help yourself" ialah ungkapan hos yang sopan dan mesra.'),
        vr('ms-en-u9-l1-ex4', 'Taip "Jemput makan" dalam Bahasa Inggeris yang semula jadi.', 'Jemput makan', 'Please help yourself', ['please help yourself', 'Please help yourself!', 'Help yourself'], 'Hebat! Tidak perlu terjemah kata demi kata.'),
        tr('ms-en-u9-l1-ex5', 'Terjemahkan: "Tahniah!"', 'Congratulations!', ['Congratulations', 'congratulations', 'congratulations!'], '"Congratulations!" digunakan untuk meraikan kejayaan.', { id: 'en-us-congratulations-great-job', text: 'Congratulations, great job!' }),
      ],
    }),
    makeLesson({
      id: 'ms-en-u9-l2',
      unitId: 'ms-en-unit-9',
      order: 2,
      lessonKind: 'grammar',
      title: 'Tatabahasa: Jamak Inggeris (Plurals)',
      subtitle: 'Grammar: English Plurals (-s, -es & Irregular)',
      objective: 'Bentuk kata nama jamak Inggeris termasuk jamak tidak sekata (people, children).',
      standardForm: 'Many friends and children visited our house.',
      conversationalForm: 'Lots of people came to our open house!',
      contextNote: 'Berbeza dengan BM (kawan-kawan), Bahasa Inggeris menambah "-s" (friends), "-es" (dishes), atau berubah bentuk (person → people, child → children).',
      doNotOvergeneralize: 'Jangan kata "peoples" atau "childrens" — "people" dan "children" sudah pun jamak!',
      culturalMicroNote: 'Mengelakkan "childrens" atau "peoples" serta-merta meningkatkan mutu Bahasa Inggeris anda.',
      grammarConcept: {
        category: 'word-order',
        ruleTitle: 'Regular (-s / -es) vs Irregular Plurals (people, children)',
        memoryRule: 'friend → friends · dish → dishes · person → people · child → children',
        explanation: 'Kebanyakan kata nama Inggeris hanya tambah -s. Perkataan berakhir -sh/-ch tambah -es (dishes). Beberapa perkataan penting berubah terus tanpa -s: people, children.',
        examples: [
          { correct: 'My friends are very kind.', translation: 'Kawan-kawan saya sangat baik.', why: 'Focus: ' + 'friends are' },
          { correct: 'Many people visited our open house.', translation: 'Ramai orang melawat rumah terbuka kami.', why: 'Focus: ' + 'Many people' },
        ],
      },
      reviewTags: ['grammar', 'plurals', 'unit-9'],
      vocabulary: [
        v('vocab-ms-en-many-friends', 'ms-en-u9-l2', 'Many friends and people', 'Ramai kawan dan orang', 'Many friends and people came.', ['Lots of friends came!'], 'Many friends and people came to celebrate.', 'Ramai kawan dan orang datang meraikan.', 'en-us-many-friends-people', '"People" sudah jamak — jangan tambah -s!', ['grammar', 'plurals']),
      ],
      exercises: [
        mcq('ms-en-u9-l2-ex1', 'Pilih bentuk jamak yang BETUL bagi "child" (kanak-kanak):', [
          { id: 'a', label: 'Children' },
          { id: 'b', label: 'Childs' },
          { id: 'c', label: 'Childrens' },
          { id: 'd', label: 'Child-child' },
        ], 'a', 'Children', '"Children" ialah bentuk jamak tidak sekata bagi "child" (tanpa -s!).'),
        fb('ms-en-u9-l2-ex2', 'Pilih bentuk jamak yang betul bagi "person":', 'Many ', ' love Malaysian food.', ['people', 'peoples', 'person', 'persons'], 'people', '"People" sudah bermaksud ramai orang — tidak perlu tambah -s.'),
        fb('ms-en-u9-l2-ex3', 'Pilih kata kerja yang sepadan dengan jamak "My friends":', 'My friends ', ' very friendly.', ['are', 'is', 'am', 'does'], 'are', 'Subjek jamak ("My friends") sentiasa menggunakan "are".'),
        sb('ms-en-u9-l2-ex4', 'Bina ayat: "Ramai kawan dan orang."', ['Many', 'friends', 'and', 'people'], ['peoples'], 'Many friends and people', '"Friends" tambah -s; "people" sudah jamak.', { id: 'en-us-many-friends-people', text: 'Many friends and people' }),
        tr('ms-en-u9-l2-ex5', 'Terjemahkan: "Kawan-kawan saya ramah."', 'My friends are friendly', ['My friends are friendly.', 'My friends are very friendly'], 'Jamak "friends" berpasangan dengan "are".'),
      ],
    }),
    makeLesson({
      id: 'ms-en-u9-l3',
      unitId: 'ms-en-unit-9',
      order: 3,
      lessonKind: 'listening',
      title: 'Dengar & Belajar: Rumah Terbuka Malaysia',
      subtitle: 'Listen & Learn: Malaysian Open House',
      objective: 'Fahami cerita pendek meraikan Rumah Terbuka dalam Bahasa Inggeris.',
      standardForm: 'Welcome to our open house! Please help yourself.',
      conversationalForm: 'Many friends came today — the food is delicious!',
      contextNote: 'Dengar jemputan mesra dan bentuk jamak dalam cerita ini.',
      doNotOvergeneralize: 'Gunakan Slow jika ingin dengar sebutan lebih perlahan.',
      culturalMicroNote: 'Bercerita tentang budaya Malaysia ialah topik perbualan paling menyeronokkan dengan rakan antarabangsa.',
      reviewTags: ['listening', 'culture', 'unit-9'],
      vocabulary: [
        v('vocab-ms-en-u9-story', 'ms-en-u9-l3', 'Welcome to our open house, please help yourself!', 'Selamat datang ke rumah terbuka kami, jemput makan!', 'Welcome to our open house, please help yourself.', ['Welcome! Please help yourself!'], 'Welcome to our open house, please help yourself!', 'Selamat datang ke rumah terbuka kami, jemput makan!', 'en-us-u9-story-openhouse', 'Ungkapan hos Rumah Terbuka yang hangat.', ['listening', 'culture']),
      ],
      exercises: [
        gl('ms-en-u9-l3-ex1', 'read-along', 'Dengar dan ikut baca.', 'en-us-u9-story-openhouse', 'Welcome to our open house, please help yourself!', 'Selamat datang ke rumah terbuka kami, jemput makan!', 'Apakah majlis yang sedang berlangsung?', [
          { id: 'a', label: 'Rumah terbuka perayaan' },
          { id: 'b', label: 'Temuduga kerja' },
          { id: 'c', label: 'Penerbangan ke luar negara' },
          { id: 'd', label: 'Kelas matematik' },
        ], 'a', 'Rumah terbuka perayaan', '"Open house" = Rumah terbuka.', [{ word: 'open house', meaning: 'rumah terbuka' }]),
        gl('ms-en-u9-l3-ex2', 'meaning', 'Dengar frasa ini.', 'en-us-many-friends-people', 'Many friends and people', 'Ramai kawan dan orang', 'Siapakah yang hadir?', [
          { id: 'a', label: 'Ramai kawan dan orang' },
          { id: 'b', label: 'Seorang pemandu' },
          { id: 'c', label: 'Tiga biji epal' },
          { id: 'd', label: 'Dua buah bas' },
        ], 'a', 'Ramai kawan dan orang', '"Many friends and people" = ramai kawan dan orang.', [{ word: 'people', meaning: 'orang ramai' }]),
        gl('ms-en-u9-l3-ex3', 'meaning', 'Dengar ucapan ini.', 'en-us-congratulations-great-job', 'Congratulations, great job!', 'Tahniah, kerja yang hebat!', 'Bilakah ucapan ini sesuai?', [
          { id: 'a', label: 'Apabila seseorang mencapai kejayaan' },
          { id: 'b', label: 'Apabila sesat jalan' },
          { id: 'c', label: 'Apabila mahu tidur' },
          { id: 'd', label: 'Apabila membeli tiket' },
        ], 'a', 'Apabila seseorang mencapai kejayaan', '"Congratulations!" = Tahniah!', [{ word: 'Congratulations', meaning: 'Tahniah' }]),
        gl('ms-en-u9-l3-ex4', 'independent', 'Dengar dahulu.', 'en-us-please-help-yourself', 'Please help yourself', 'Jemput makan', 'Apakah maksud frasa ini?', [
          { id: 'a', label: 'Jemput makan / sila ambil sendiri' },
          { id: 'b', label: 'Sila keluar' },
          { id: 'c', label: 'Saya sangat penat' },
          { id: 'd', label: 'Ini terlalu mahal' },
        ], 'a', 'Jemput makan / sila ambil sendiri', '"Please help yourself" = Jemput makan.', [{ word: 'help yourself', meaning: 'jemput makan / ambil sendiri' }]),
        dc('ms-en-u9-l3-ex5', 'Tetamu anda memuji rendang anda: "This food is amazing!"', 'Guest', 'This food is amazing!', 'Makanan ini sangat sedap!', [
          { id: 'a', label: 'Thank you! Please help yourself to more.' },
          { id: 'b', label: 'When does the bus leave?' },
          { id: 'c', label: 'I am very busy today.' },
          { id: 'd', label: 'That is too expensive.' },
        ], 'a', 'Thank you! Please help yourself to more.', 'Balasan hos yang ramah dan semula jadi!'),
      ],
    }),
    makeLesson({
      id: 'ms-en-u9-l4',
      unitId: 'ms-en-unit-9',
      order: 4,
      title: 'Penguasaan Unit 9: Budaya & Adab',
      subtitle: 'Unit 9 Mastery: Culture & Hospitality',
      objective: 'Gunakan ungkapan budaya dan bentuk jamak Inggeris dengan tepat.',
      standardForm: 'Thank you for inviting us! Many friends came.',
      conversationalForm: 'Thanks for having us! Everything was delicious.',
      contextNote: '"Thank you for inviting us" atau "Thanks for having us" sangat sopan apabila pulang dari rumah kawan.',
      doNotOvergeneralize: 'Ingat: "for" diikuti kata kerja "-ing" ("for inviting", bukan "for invite").',
      culturalMicroNote: 'Menghargai tuan rumah dalam Bahasa Inggeris mencerminkan budi bahasa Malaysia!',
      reviewTags: ['mastery', 'culture', 'unit-9'],
      vocabulary: [
        v('vocab-ms-en-thanks-inviting', 'ms-en-u9-l4', 'Thank you for inviting us', 'Terima kasih kerana menjemput kami', 'Thank you for inviting us.', ['Thanks for having us!'], 'Thank you for inviting us to your open house!', 'Terima kasih kerana menjemput kami ke rumah terbuka anda!', 'en-us-thank-you-for-inviting', 'Selepas "for", kata kerja mengambil "-ing" ("inviting").', ['culture', 'polite']),
        v('vocab-ms-en-u9-l4-extra', 'ms-en-u9-l4', 'Fresh fruit', 'Buah segar', 'Fresh fruit', ['Fresh fruits'], 'We served fresh fruit at our open house.', 'Kami hidangkan buah segar di rumah terbuka.', 'en-us-fresh-fruit', 'Hidangan biasa di rumah terbuka Malaysia.', ['culture']),
      ],
      exercises: [
        mcq('ms-en-u9-l4-ex1', 'Pilih ayat yang BETUL selepas "for":', [
          { id: 'a', label: 'Thank you for inviting us.' },
          { id: 'b', label: 'Thank you for invite us.' },
          { id: 'c', label: 'Thank you for invited us.' },
          { id: 'd', label: 'Thank you inviting us.' },
        ], 'a', 'Thank you for inviting us.', 'Kata sendi "for" diikuti bentuk "-ing" ("for inviting").', { id: 'en-us-thank-you-for-inviting', text: 'Thank you for inviting us' }),
        fb('ms-en-u9-l4-ex2', 'Lengkapkan bentuk jamak tidak sekata:', 'The ', ' are playing happily.', ['children', 'childrens', 'child', 'childs'], 'children', '"Children" sudah jamak — tanpa "-s".'),
        sb('ms-en-u9-l4-ex3', 'Bina ayat: "Terima kasih kerana menjemput kami."', ['Thank', 'you', 'for', 'inviting', 'us'], ['invite'], 'Thank you for inviting us', '"Thank you" + "for inviting" + "us".'),
        vr('ms-en-u9-l4-ex4', 'Taip "Terima kasih kerana menjemput kami" dalam Bahasa Inggeris.', 'Terima kasih kerana menjemput kami', 'Thank you for inviting us', ['Thank you for inviting us.', 'Thanks for inviting us', 'Thanks for having us'], 'Sopan dan mesra!'),
        tr('ms-en-u9-l4-ex5', 'Terjemahkan: "Jemput makan."', 'Please help yourself', ['Please help yourself.', 'Please help yourself!'], 'Ungkapan hos yang paling semula jadi.'),
      ],
    }),
  ],
};

// ============================================================================
// UNIT 10 — Everyday Fluency & Graduation (MS -> EN)
// ============================================================================
const msEnUnit10: Unit = {
  id: 'ms-en-unit-10',
  courseId: 'ms-to-en',
  order: 10,
  stage: 'Everyday',
  title: 'Boleh Bercakap! (English)',
  subtitle: 'Everyday Fluency & Beginner Graduation',
  objectives: [
    'Gunakan kata hubung semula jadi (and, but, because, so) untuk ayat lebih panjang',
    'Gabungkan kemahiran Unit 1–9 dalam situasi sebenar harian',
    'Peroleh Cop Pasport Graduasi Gunung Kinabalu!',
  ],
  lessons: [
    makeLesson({
      id: 'ms-en-u10-l1',
      unitId: 'ms-en-unit-10',
      order: 1,
      lessonKind: 'grammar',
      title: 'Tatabahasa: Kata Hubung (And, But, Because, So)',
      subtitle: 'Grammar: Natural Everyday Connectors',
      objective: 'Sambungkan idea dengan lancar menggunakan and, but, because, dan so.',
      standardForm: 'I am tired, but I am happy because I am learning English.',
      conversationalForm: 'I\'m still learning, so please speak slowly.',
      contextNote: '"And" = dan · "But" = tetapi · "Because" = kerana · "So" = jadi/oleh itu.',
      doNotOvergeneralize: 'Jangan gabungkan "because" dan "so" dalam ayat yang sama (pilih satu sahaja!).',
      culturalMicroNote: 'Satu kesilapan biasa pelajar Malaysia ialah menulis "Because... so..." serentak — dalam Inggeris, guna salah satu sahaja!',
      grammarConcept: {
        category: 'word-order',
        ruleTitle: 'And (dan) · But (tetapi) · Because (kerana) · So (jadi)',
        memoryRule: 'Pilih "because" ATAU "so" — jangan guna kedua-duanya serentak!',
        explanation: 'Kata hubung menukar ayat pendek menjadi perbualan lancar. Ingat: "Because I am tired, I will rest" ATAU "I am tired, so I will rest" (bukan kedua-duanya!).',
        examples: [
          { correct: 'I am tired, but I am happy.', translation: 'Saya penat, tetapi saya gembira.', why: 'Focus: ' + 'but' },
          { correct: 'I am still learning, so please speak slowly.', translation: 'Saya masih belajar, jadi sila cakap perlahan.', why: 'Focus: ' + 'so' },
        ],
      },
      reviewTags: ['grammar', 'connectors', 'unit-10'],
      vocabulary: [
        v('vocab-ms-en-still-learning', 'ms-en-u10-l1', 'I am still learning English', 'Saya masih belajar Bahasa Inggeris', 'I am still learning English.', ['I\'m still learning!'], 'Thank you, I am still learning English.', 'Terima kasih, saya masih belajar Bahasa Inggeris.', 'en-us-i-am-still-learning', 'Frasa rendah diri yang sentiasa menggalakkan perbualan.', ['fluency', 'polite']),
      ],
      exercises: [
        fb('ms-en-u10-l1-ex1', 'Pilih kata hubung bermaksud "tetapi":', 'I am tired, ', ' I am happy.', ['but', 'because', 'so', 'or'], 'but', '"But" menyambung dua idea yang berlawanan.'),
        fb('ms-en-u10-l1-ex2', 'Pilih kata hubung bermaksud "kerana":', 'I like Malaysia ', ' the food is delicious.', ['because', 'but', 'so', 'or'], 'because', '"Because" menerangkan sebab.'),
        mcq('ms-en-u10-l1-ex3', 'Pilih ayat yang BETUL (elakkan "because ... so" serentak!):', [
          { id: 'a', label: 'I am still learning, so please speak slowly.' },
          { id: 'b', label: 'Because I am still learning, so please speak slowly.' },
          { id: 'c', label: 'I still learning so slowly.' },
          { id: 'd', label: 'Because so I am learning.' },
        ], 'a', 'I am still learning, so please speak slowly.', 'Dalam Bahasa Inggeris, gunakan "because" ATAU "so", bukan kedua-duanya serentak.'),
        sb('ms-en-u10-l1-ex4', 'Bina ayat: "Saya masih belajar Bahasa Inggeris."', ['I', 'am', 'still', 'learning', 'English'], ['is'], 'I am still learning English', '"I am" + "still learning" + "English".', { id: 'en-us-i-am-still-learning', text: 'I am still learning English' }),
        tr('ms-en-u10-l1-ex5', 'Terjemahkan: "Saya masih belajar Bahasa Inggeris."', 'I am still learning English', ['I am still learning English.', 'I\'m still learning English'], 'Sangat berguna apabila berbual dengan penutur jati!'),
      ],
    }),
    makeLesson({
      id: 'ms-en-u10-l2',
      unitId: 'ms-en-unit-10',
      order: 2,
      title: 'Perbualan Harian Penuh Keyakinan',
      subtitle: 'Confident Everyday English',
      objective: 'Gunakan frasa keyakinan untuk mengurus perbualan harian dalam Bahasa Inggeris.',
      standardForm: 'I can speak English! Please speak a little slower.',
      conversationalForm: 'I can speak English now! Could you repeat that?',
      contextNote: 'Meminta orang mengulang ("Could you repeat that, please?") ialah tanda pelajar yang yakin, bukan lemah!',
      doNotOvergeneralize: 'Selepas "can", sentiasa guna kata kerja asal ("I can speak", bukan "I can speaking").',
      culturalMicroNote: 'Setiap perbualan pendek membina kelancaran sebenar — teruskan berlatih setiap hari!',
      reviewTags: ['fluency', 'cumulative', 'unit-10'],
      vocabulary: [
        v('vocab-ms-en-can-speak', 'ms-en-u10-l2', 'I can speak English', 'Saya boleh bertutur Bahasa Inggeris', 'I can speak English.', ['I can speak English now!'], 'Now I can speak English with confidence.', 'Sekarang saya boleh bertutur Bahasa Inggeris dengan yakin.', 'en-us-i-can-speak-english', 'Selepas "can", gunakan kata kerja asal "speak".', ['fluency']),
        v('vocab-ms-en-u10-l2-extra', 'ms-en-u10-l2', 'Excuse me', 'Maaf / Tumpang tanya', 'Excuse me.', ['Excuse me!'], 'Excuse me, could you repeat that?', 'Maaf, boleh ulang semula?', 'en-us-excuse-me', 'Pembuka bicara sopan dalam Bahasa Inggeris.', ['fluency']),
      ],
      exercises: [
        mcq('ms-en-u10-l2-ex1', 'Pilih ayat yang BETUL selepas "can":', [
          { id: 'a', label: 'I can speak English.' },
          { id: 'b', label: 'I can speaking English.' },
          { id: 'c', label: 'I can speaks English.' },
          { id: 'd', label: 'I can to speak English.' },
        ], 'a', 'I can speak English.', 'Kata bantu "can" sentiasa diikuti kata kerja asal tanpa -s/-ing/-to.', { id: 'en-us-i-can-speak-english', text: 'I can speak English' }),
        fb('ms-en-u10-l2-ex2', 'Ulang kaji Unit 6 — pilih kata nafi:', 'She ', ' work on Sunday.', ['doesn\'t', 'don\'t', 'isn\'t', 'aren\'t'], 'doesn\'t', '"She" menggunakan "doesn\'t" + kata kerja asal "work".'),
        fb('ms-en-u10-l2-ex3', 'Ulang kaji Unit 5 — pilih untuk harga:', 'How ', ' is this ticket?', ['much', 'many', 'are', 'do'], 'much', 'Harga sentiasa menggunakan "How much".'),
        sb('ms-en-u10-l2-ex4', 'Bina ayat: "Saya boleh bertutur Bahasa Inggeris."', ['I', 'can', 'speak', 'English'], ['speaking'], 'I can speak English', '"I" + "can" + "speak" + "English".'),
        tr('ms-en-u10-l2-ex5', 'Terjemahkan: "Saya boleh bertutur Bahasa Inggeris."', 'I can speak English', ['I can speak English.', 'I can speak English!'], 'Tahniah — ringkas, tepat, dan yakin!'),
      ],
    }),
    makeLesson({
      id: 'ms-en-u10-l3',
      unitId: 'ms-en-unit-10',
      order: 3,
      lessonKind: 'listening',
      title: 'Dengar & Belajar: Graduasi di Sabah',
      subtitle: 'Listen & Learn: Graduation Story',
      objective: 'Uji kefahaman mendengar menyeluruh merentasi semua 10 unit Bahasa Inggeris.',
      standardForm: 'Congratulations! You can speak English with confidence.',
      conversationalForm: 'Great job! Keep practicing every day.',
      contextNote: 'Cuba dengar sekali pada kelajuan normal sebelum melihat terjemahan.',
      doNotOvergeneralize: 'Ulang dengar bila-bila masa — pendengaran yang mantap datang daripada kekerapan.',
      culturalMicroNote: 'Syabas kerana sampai ke puncak Gunung Kinabalu dalam kursus Bahasa Inggeris!',
      reviewTags: ['listening', 'graduation', 'unit-10'],
      vocabulary: [
        v('vocab-ms-en-u10-story', 'ms-en-u10-l3', 'Congratulations! You can speak English now.', 'Tahniah! Anda boleh bertutur Bahasa Inggeris sekarang.', 'Congratulations! You can speak English now.', ['Congrats! You can speak English!'], 'Congratulations! You can speak English now.', 'Tahniah! Anda boleh bertutur Bahasa Inggeris sekarang.', 'en-us-u10-story-grad', 'Ucapan tahniah graduasi asas!', ['listening', 'graduation']),
      ],
      exercises: [
        gl('ms-en-u10-l3-ex1', 'independent', 'Dengar dahulu sebelum menjawab.', 'en-us-u10-story-grad', 'Congratulations! You can speak English now.', 'Tahniah! Anda boleh bertutur Bahasa Inggeris sekarang.', 'Mengapakah penutur mengucapkan tahniah?', [
          { id: 'a', label: 'Anda kini boleh bertutur Bahasa Inggeris' },
          { id: 'b', label: 'Anda baru membeli kereta' },
          { id: 'c', label: 'Anda sedang memasak' },
          { id: 'd', label: 'Anda akan pergi ke pasar' },
        ], 'a', 'Anda kini boleh bertutur Bahasa Inggeris', '"Congratulations! You can speak English now."', [{ word: 'can speak', meaning: 'boleh bertutur' }]),
        gl('ms-en-u10-l3-ex2', 'independent', 'Dengar frasa rendah diri ini.', 'en-us-i-am-still-learning', 'I am still learning English', 'Saya masih belajar Bahasa Inggeris', 'Apakah maksudnya?', [
          { id: 'a', label: 'Saya masih belajar Bahasa Inggeris' },
          { id: 'b', label: 'Saya sudah berhenti belajar' },
          { id: 'c', label: 'Saya sangat penat' },
          { id: 'd', label: 'Saya ada mesyuarat' },
        ], 'a', 'Saya masih belajar Bahasa Inggeris', '"Still learning" = masih belajar.', [{ word: 'still', meaning: 'masih' }]),
        gl('ms-en-u10-l3-ex3', 'meaning', 'Dengar ucapan hos ini.', 'en-us-thank-you-for-inviting', 'Thank you for inviting us', 'Terima kasih kerana menjemput kami', 'Bilakah frasa ini sesuai digunakan?', [
          { id: 'a', label: 'Apabila berterima kasih atas jemputan' },
          { id: 'b', label: 'Apabila menanya waktu bas' },
          { id: 'c', label: 'Apabila membeli epal' },
          { id: 'd', label: 'Apabila mengemas bilik' },
        ], 'a', 'Apabila berterima kasih atas jemputan', '"Inviting us" = menjemput kami.', [{ word: 'inviting', meaning: 'menjemput' }]),
        gl('ms-en-u10-l3-ex4', 'meaning', 'Dengar ucapan ini.', 'en-us-have-a-safe-trip', 'Have a safe trip!', 'Selamat jalan!', 'Apakah maksud ucapan ini?', [
          { id: 'a', label: 'Selamat jalan!' },
          { id: 'b', label: 'Sila masuk!' },
          { id: 'c', label: 'Jemput makan!' },
          { id: 'd', label: 'Berapa semuanya?' },
        ], 'a', 'Selamat jalan!', '"Have a safe trip!" = Selamat jalan.', [{ word: 'safe trip', meaning: 'perjalanan selamat' }]),
        dc('ms-en-u10-l3-ex5', 'Rakan antarabangsa memuji: "Your English is really good!"', 'Friend', 'Your English is really good!', 'Bahasa Inggeris anda sangat bagus!', [
          { id: 'a', label: 'Thank you! I am still learning English.' },
          { id: 'b', label: 'That is too expensive.' },
          { id: 'c', label: 'Where is the boarding gate?' },
          { id: 'd', label: 'I worked yesterday.' },
        ], 'a', 'Thank you! I am still learning English.', 'Jawapan yang mesra, rendah diri dan sangat natural!'),
      ],
    }),
    makeLesson({
      id: 'ms-en-u10-l4',
      unitId: 'ms-en-unit-10',
      order: 4,
      title: 'Cabaran Graduasi Kinabalu',
      subtitle: 'Kinabalu Beginner Graduation Challenge',
      objective: 'Buktikan penguasaan kesemua 10 unit Bahasa Inggeris untuk memperoleh Cop Kinabalu!',
      standardForm: 'Congratulations! I finished all ten units.',
      conversationalForm: 'I can speak English now! Thank you, Rimau!',
      contextNote: 'Setiap soalan menguji teras tatabahasa dan perbualan dari Unit 1–10.',
      doNotOvergeneralize: 'Teruskan ulang kaji harian dalam Review supaya kosa kata kekal mantap!',
      culturalMicroNote: 'Tahniah! Anda telah menamatkan asas 10 unit Bahasa Inggeris bersama Rimau!',
      reviewTags: ['graduation', 'mastery', 'cumulative', 'unit-10'],
      vocabulary: [
        v('vocab-ms-en-see-you-soon', 'ms-en-u10-l4', 'See you soon!', 'Jumpa lagi tidak lama lagi!', 'See you soon!', ['See you!'], 'Thank you and see you soon!', 'Terima kasih dan jumpa lagi!', 'en-us-see-you-soon', 'Ucapan perpisahan mesra yang serba guna.', ['fluency', 'polite']),
        v('vocab-ms-en-u10-l4-extra', 'ms-en-u10-l4', 'I am from Malaysia', 'Saya dari Malaysia', 'I am from Malaysia.', ['I\'m from Malaysia.'], 'I am from Malaysia and I can speak English!', 'Saya dari Malaysia dan saya boleh bertutur Bahasa Inggeris!', 'en-us-i-am-from-malaysia', 'Bangga memperkenalkan diri di pentas dunia!', ['graduation']),
      ],
      exercises: [
        fb('ms-en-u10-l4-ex1', 'Ulang kaji Unit 8 — pilih masa hadapan:', 'Tomorrow, I will ', ' English with my friends.', ['practice', 'practiced', 'practicing', 'practices'], 'practice', 'Selepas "will", gunakan kata kerja asal ("practice").'),
        fb('ms-en-u10-l4-ex2', 'Ulang kaji Unit 9 — pilih bentuk jamak yang betul:', 'Many ', ' visited Malaysia this year.', ['people', 'peoples', 'person', 'childs'], 'people', '"People" sudah jamak tanpa -s.'),
        sb('ms-en-u10-l4-ex3', 'Bina ayat: "Jumpa lagi tidak lama lagi!"', ['See', 'you', 'soon'], ['is'], 'See you soon', 'Ringkas dan mesra!', { id: 'en-us-see-you-soon', text: 'See you soon!' }),
        vr('ms-en-u10-l4-ex4', 'Taip "Saya boleh bertutur Bahasa Inggeris" dalam Bahasa Inggeris.', 'Saya boleh bertutur Bahasa Inggeris', 'I can speak English', ['I can speak English.', 'I can speak English!'], 'Tahniah!'),
        tr('ms-en-u10-l4-ex5', 'Terjemahan akhir: "Terima kasih, saya masih belajar Bahasa Inggeris."', 'Thank you, I am still learning English', ['Thank you, I am still learning English.', 'Thank you, I\'m still learning English'], 'Syabas — anda tamat semua 10 unit!'),
      ],
    }),
  ],
};

function ensureUnitAudio(units: Unit[]): Unit[] {
  return units.map((unit) => ({
    ...unit,
    lessons: unit.lessons.map((lesson) => ({
      ...lesson,
      exercises: lesson.exercises.map((ex, idx) => {
        if (ex.type === 'word-match' || ex.audioId) return ex;
        const normAns = ex.standardAnswer.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
        const matched =
          lesson.vocabulary.find((item) => {
            const normLemma = item.lemma.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
            return normLemma === normAns || normAns.includes(normLemma) || normLemma.includes(normAns);
          }) ?? lesson.vocabulary[idx % lesson.vocabulary.length];
        if (!matched) return ex;
        return {
          ...ex,
          audioId: matched.audioId,
          audioText: matched.audioText,
          audioLang: matched.audioLang,
        };
      }),
    })),
  }));
}

function enrichChapter1MsEnUnits(units: Unit[]): Unit[] {
  return units.map((unit) => {
    const l1 = unit.lessons[0];
    const l2 = unit.lessons[1];
    const l3 = unit.lessons[2];
    const l4 = unit.lessons[3];
    const u = unit.order;
    const vList = unit.lessons.flatMap((l) => l.vocabulary);
    const vA = vList[0];
    const vB = vList[Math.min(1, vList.length - 1)];
    const vC = vList[Math.min(2, vList.length - 1)];
    if (!l1 || !l2 || !l3 || !l4 || !vA || !vB || !vC) return unit;

    const l5Id = `ms-en-u${u}-l5`;
    const l6Id = `ms-en-u${u}-l6`;

    const l5: Lesson = {
      id: l5Id,
      courseId: 'ms-to-en',
      unitId: unit.id,
      order: 5,
      lessonKind: 'standard',
      title: `${unit.title}: Ayat Harian`,
      subtitle: 'Gunakan kosa kata & tatabahasa dalam ayat Inggeris lengkap',
      estimatedMinutes: 4,
      objective: `Menggunakan "${vA.lemma}", "${vB.lemma}", dan "${vC.lemma}" dalam ayat Bahasa Inggeris harian.`,
      status: 'playable',
      registerFocus: l1.registerFocus,
      culturalMicroNote: l1.culturalMicroNote,
      reviewTags: ['chapter-1', `unit-${u}`, 'sentences'],
      reviewStatus: 'REVIEW_REQUIRED',
      vocabulary: [
        { ...vA, id: `${vA.id}-ch1-s`, lessonId: l5Id },
        { ...vB, id: `${vB.id}-ch1-s2`, lessonId: l5Id },
      ],
      exercises: [
        mcq(
          `${l5Id}-ex1`,
          `Ayat Bahasa Inggeris manakah bermaksud "${vA.exampleTranslation}"?`,
          [
            { id: 'a', label: vA.exampleSentence },
            { id: 'b', label: vB.exampleSentence },
            { id: 'c', label: vC.exampleSentence },
          ],
          'a',
          vA.exampleSentence,
          `"${vA.exampleSentence}" bermaksud "${vA.exampleTranslation}".`,
          { id: vA.audioId, text: vA.audioText },
        ),
        mcq(
          `${l5Id}-ex2`,
          `Ayat Bahasa Inggeris manakah bermaksud "${vB.exampleTranslation}"?`,
          [
            { id: 'a', label: vA.exampleSentence },
            { id: 'b', label: vB.exampleSentence },
            { id: 'c', label: vC.exampleSentence },
          ],
          'b',
          vB.exampleSentence,
          `"${vB.exampleSentence}" bermaksud "${vB.exampleTranslation}".`,
          { id: vB.audioId, text: vB.audioText },
        ),
        {
          id: `${l5Id}-ex3`,
          type: 'word-match',
          prompt: `Padankan frasa Unit ${u} dengan maksudnya:`,
          pairs: [
            { id: 'p1', left: vA.lemma, right: vA.meaning },
            { id: 'p2', left: vB.lemma, right: vB.meaning },
            { id: 'p3', left: vC.lemma, right: vC.meaning },
          ],
          standardAnswer: `${vA.lemma}=${vA.meaning}`,
          acceptedVariants: [],
          explanation: 'Padanan ini mengukuhkan kefahaman setiap frasa.',
          register: 'both',
          sourceNotes: `Chapter 1 Unit ${u} MS->EN Applied Sentences`,
          reviewStatus: 'REVIEW_REQUIRED',
        },
        vr(
          `${l5Id}-ex4`,
          `Taip Bahasa Inggeris untuk "${vB.meaning}":`,
          vB.meaning,
          vB.lemma,
          [vB.lemma.toLowerCase(), vB.standardForm, ...vB.conversationalForms],
          `"${vB.lemma}" bermaksud "${vB.meaning}".`,
          { id: vB.audioId, text: vB.audioText },
        ),
        tr(
          `${l5Id}-ex5`,
          `Tulis dalam Bahasa Inggeris: "${vA.exampleTranslation}"`,
          vA.exampleSentence,
          [vA.exampleSentence, vA.exampleSentence.replace(/[.?!]$/, '')],
          `"${vA.exampleSentence}" adalah ayat Inggeris yang tepat.`,
          { id: vA.audioId, text: vA.audioText },
        ),
      ],
    };

    const l6: Lesson = {
      id: l6Id,
      courseId: 'ms-to-en',
      unitId: unit.id,
      order: 6,
      lessonKind: 'standard',
      title: `${unit.title}: Ulang Kaji Kumulatif`,
      subtitle: 'Kukuhkan ingatan aktif dengan petunjuk minimum',
      estimatedMinutes: 4,
      objective: `Mengingat dan menulis semula frasa Unit ${u} dengan yakin.`,
      status: 'playable',
      registerFocus: l2.registerFocus,
      culturalMicroNote: l3.culturalMicroNote,
      reviewTags: ['chapter-1', `unit-${u}`, 'cumulative-review'],
      reviewStatus: 'REVIEW_REQUIRED',
      vocabulary: [{ ...vC, id: `${vC.id}-ch1-r`, lessonId: l6Id }, { ...vA, id: `${vA.id}-ch1-r2`, lessonId: l6Id }],
      exercises: [
        mcq(
          `${l6Id}-ex1`,
          `Ayat Bahasa Inggeris manakah bermaksud "${vC.exampleTranslation}"?`,
          [
            { id: 'a', label: vB.exampleSentence },
            { id: 'b', label: vA.exampleSentence },
            { id: 'c', label: vC.exampleSentence },
          ],
          'c',
          vC.exampleSentence,
          `"${vC.exampleSentence}" bermaksud "${vC.exampleTranslation}".`,
          { id: vC.audioId, text: vC.audioText },
        ),
        vr(
          `${l6Id}-ex2`,
          `Dari ingatan — Bahasa Inggeris untuk "${vA.meaning}":`,
          vA.meaning,
          vA.lemma,
          [vA.lemma.toLowerCase(), vA.standardForm, ...vA.conversationalForms],
          `"${vA.lemma}" bermaksud "${vA.meaning}".`,
          { id: vA.audioId, text: vA.audioText },
        ),
        vr(
          `${l6Id}-ex3`,
          `Dari ingatan — Bahasa Inggeris untuk "${vC.meaning}":`,
          vC.meaning,
          vC.lemma,
          [vC.lemma.toLowerCase(), vC.standardForm, ...vC.conversationalForms],
          `"${vC.lemma}" bermaksud "${vC.meaning}".`,
          { id: vC.audioId, text: vC.audioText },
        ),
        tr(
          `${l6Id}-ex4`,
          `Tulis dalam Bahasa Inggeris: "${vB.exampleTranslation}"`,
          vB.exampleSentence,
          [vB.exampleSentence, vB.exampleSentence.replace(/[.?!]$/, '')],
          `"${vB.exampleSentence}" bermaksud "${vB.exampleTranslation}".`,
          { id: vB.audioId, text: vB.audioText },
        ),
        tr(
          `${l6Id}-ex5`,
          `Tulis dalam Bahasa Inggeris: "${vC.exampleTranslation}"`,
          vC.exampleSentence,
          [vC.exampleSentence, vC.exampleSentence.replace(/[.?!]$/, '')],
          `"${vC.exampleSentence}" bermaksud "${vC.exampleTranslation}".`,
          { id: vC.audioId, text: vC.audioText },
        ),
      ],
    };

    return {
      ...unit,
      chapterId: 'chapter-1' as const,
      lessons: [l1, l2, l3, l5, l6, l4],
    };
  });
}

export const msEnUnits4To10: Unit[] = ensureUnitAudio(
  enrichChapter1MsEnUnits([
    msEnUnit4,
    msEnUnit5,
    msEnUnit6,
    msEnUnit7,
    msEnUnit8,
    msEnUnit9,
    msEnUnit10,
  ]),
);
