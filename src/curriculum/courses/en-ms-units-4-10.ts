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
 * Units 4–10 for English → Malay (28 playable lessons: 4 per unit).
 * Every unit includes:
 *   1. Core Vocabulary & Real-Life Usage (2–4 focused phrases, 5 varied exercises)
 *   2. Dedicated Grammar Lesson (clear WHY explanation, examples, 5 varied exercises)
 *   3. Listen & Learn Malaysian Story/Dialogue (captions + comprehension)
 *   4. Real-Life Application & Unit Mastery Challenge (cumulative review)
 *
 * All content carries `reviewStatus: 'REVIEW_REQUIRED'` pending native Malaysian educator review.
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
    courseId: 'en-to-ms',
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
    audioLang: 'ms-MY',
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
    sourceNotes: 'Units 4-10 structured Malay curriculum',
    reviewStatus: 'REVIEW_REQUIRED',
    ...(audio ? { audioId: audio.id, audioText: audio.text, audioLang: 'ms-MY' as const } : {}),
  };
}

function tr(
  id: string,
  prompt: string,
  standardAnswer: string,
  acceptedVariants: string[],
  explanation: string,
  hintText?: string,
  audio?: { id: string; text: string },
): TranslationExercise {
  return {
    id,
    type: 'translation',
    prompt,
    placeholder: 'Type your Malay answer...',
    hintText,
    standardAnswer,
    acceptedVariants,
    explanation,
    register: 'both',
    sourceNotes: 'Units 4-10 structured Malay curriculum',
    reviewStatus: 'REVIEW_REQUIRED',
    ...(audio ? { audioId: audio.id, audioText: audio.text, audioLang: 'ms-MY' as const } : {}),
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
    sourceNotes: 'Units 4-10 structured Malay curriculum',
    reviewStatus: 'REVIEW_REQUIRED',
    ...(audio ? { audioId: audio.id, audioText: audio.text, audioLang: 'ms-MY' as const } : {}),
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
    sourceNotes: 'Units 4-10 structured Malay curriculum',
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
    placeholder: 'Type the Malay word or phrase...',
    standardAnswer,
    acceptedVariants,
    explanation,
    register: 'both',
    sourceNotes: 'Units 4-10 structured Malay curriculum',
    reviewStatus: 'REVIEW_REQUIRED',
    ...(audio ? { audioId: audio.id, audioText: audio.text, audioLang: 'ms-MY' as const } : {}),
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
  audio?: { id: string; text: string },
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
    sourceNotes: 'Units 4-10 Malaysian real-life dialogue',
    reviewStatus: 'REVIEW_REQUIRED',
    ...(audio ? { audioId: audio.id, audioText: audio.text, audioLang: 'ms-MY' as const } : {}),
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
    audioLang: 'ms-MY',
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
    sourceNotes: 'Units 4-10 Listen & Learn story',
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
  estimatedMinutes?: number;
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
    courseId: 'en-to-ms',
    unitId: cfg.unitId,
    order: cfg.order,
    lessonKind: cfg.lessonKind,
    title: cfg.title,
    subtitle: cfg.subtitle,
    estimatedMinutes: cfg.estimatedMinutes ?? 4,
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
// UNIT 4 — Rumah & Kehidupan Harian (Home & Everyday Routines)
// ============================================================================
const enMsUnit4: Unit = {
  id: 'en-ms-unit-4',
  courseId: 'en-to-ms',
  order: 4,
  stage: 'Everyday',
  title: 'Rumah & Kehidupan Harian',
  subtitle: 'Home, Rooms & Daily Routines',
  objectives: [
    'Name rooms, household objects, and everyday chores naturally',
    'Master ini vs itu and Malay noun-first adjective order',
    'Understand a warm Malaysian home visit story in Listen & Learn',
  ],
  lessons: [
    makeLesson({
      id: 'en-ms-u4-l1',
      unitId: 'en-ms-unit-4',
      order: 1,
      title: 'Rooms & Welcoming Guests',
      subtitle: 'Bilik & Menyambut Tetamu',
      objective: 'Welcome guests politely and name key rooms in a Malaysian home.',
      standardForm: 'Sila masuk ke ruang tamu.',
      conversationalForm: 'Jemput masuk, duduklah.',
      contextNote: '"Sila masuk" is polite and standard; "Jemput masuk" feels warm when hosting friends or family.',
      doNotOvergeneralize: 'Always invite guests to sit ("Sila duduk") before offering a drink.',
      culturalMicroNote: 'In Malaysian homes, shoes are left neatly outside the front door ("pintu").',
      reviewTags: ['home', 'rooms', 'unit-4'],
      vocabulary: [
        v('vocab-en-ms-sila-masuk', 'en-ms-u4-l1', 'Sila masuk', 'Please come in', 'Sila masuk.', ['Jemput masuk.'], 'Sila masuk ke rumah saya.', 'Please come into my house.', 'ms-my-sila-masuk', 'Warm polite invitation at any Malaysian doorway.', ['home', 'polite']),
        v('vocab-en-ms-dapur', 'en-ms-u4-l1', 'Dapur', 'Kitchen', 'Dapur', ['Di dapur (in the kitchen)'], 'Ibu sedang memasak di dapur.', 'Mum is cooking in the kitchen.', 'ms-my-dapur', 'Covers both kitchen and stove depending on context.', ['home', 'rooms']),
        v('vocab-en-ms-bilik-tidur', 'en-ms-u4-l1', 'Bilik tidur', 'Bedroom', 'Bilik tidur', ['Bilik (room)'], 'Bilik tidur ini sangat bersih.', 'This bedroom is very clean.', 'ms-my-bilik-tidur', 'Notice noun-first order: "bilik" (room) + "tidur" (sleep).', ['home', 'rooms']),
      ],
      exercises: [
        mcq('en-ms-u4-l1-ex1', 'How do you politely say "Please come in"?', [
          { id: 'a', label: 'Sila masuk' },
          { id: 'b', label: 'Jalan terus' },
          { id: 'c', label: 'Jumpa lagi' },
          { id: 'd', label: 'Tunggu sekejap' },
        ], 'a', 'Sila masuk', '"Sila masuk" means "Please come in."', { id: 'ms-my-sila-masuk', text: 'Sila masuk' }),
        mcq('en-ms-u4-l1-ex2', 'What does "dapur" mean?', [
          { id: 'a', label: 'Bedroom' },
          { id: 'b', label: 'Kitchen' },
          { id: 'c', label: 'Station' },
          { id: 'd', label: 'Ticket' },
        ], 'b', 'Kitchen', '"Dapur" means "kitchen" in Malay.', { id: 'ms-my-dapur', text: 'Dapur' }),
        sb('en-ms-u4-l1-ex3', 'Build: "Please come into my house."', ['Sila', 'masuk', 'ke', 'rumah', 'saya'], ['dapur'], 'Sila masuk ke rumah saya', 'Put "saya" after "rumah" ("rumah saya" = my house).'),
        vr('en-ms-u4-l1-ex4', 'Type the Malay word for "bedroom".', 'Bedroom', 'Bilik tidur', ['bilik tidur'], '"Bilik tidur" literally combines "bilik" (room) + "tidur" (sleep).', { id: 'ms-my-bilik-tidur', text: 'Bilik tidur' }),
        tr('en-ms-u4-l1-ex5', 'Translate to Malay: "Please come in."', 'Sila masuk', ['Sila masuk.', 'Jemput masuk', 'Jemput masuk.'], 'Both "Sila masuk" and warm "Jemput masuk" are natural in Malaysia.', 'Two words starting with Sila...'),
      ],
    }),
    makeLesson({
      id: 'en-ms-u4-l2',
      unitId: 'en-ms-unit-4',
      order: 2,
      lessonKind: 'grammar',
      title: 'Grammar: Ini vs Itu & Adjectives',
      subtitle: 'Kata Tunjuk & Kata Sifat',
      objective: 'Point to nearby vs far objects with ini/itu and place adjectives after nouns.',
      standardForm: 'Bilik ini bersih. Rumah itu besar.',
      conversationalForm: 'Bilik ni bersih, rumah tu besar.',
      contextNote: 'In Malay, adjectives ALWAYS follow the noun, and "ini" (this) / "itu" (that) come after the noun phrase.',
      doNotOvergeneralize: 'Avoid placing adjectives before the noun — say "rumah besar", never "besar rumah".',
      culturalMicroNote: 'In fast everyday speech, Malaysians often shorten "ini" to "ni" and "itu" to "tu".',
      grammarConcept: {
        category: 'word-order',
        ruleTitle: 'Noun + Adjective + Ini / Itu',
        memoryRule: 'Thing first, description second, this/that last!',
        explanation: 'Malay puts the main noun first, followed by adjectives, and uses "ini" (this, near) or "itu" (that, far). No "is/are" verb is needed between the subject and adjective.',
        examples: [
          { correct: 'Bilik ini bersih.', translation: 'This room is clean.', why: 'Focus: ' + 'ini bersih' },
          { correct: 'Rumah itu besar.', translation: 'That house is big.', why: 'Focus: ' + 'itu besar' },
          { correct: 'Dapur saya bersih.', translation: 'My kitchen is clean.', why: 'Focus: ' + 'Dapur saya' },
        ],
      },
      reviewTags: ['grammar', 'ini-itu', 'adjectives', 'unit-4'],
      vocabulary: [
        v('vocab-en-ms-bersih', 'en-ms-u4-l2', 'Bersih', 'Clean', 'Bersih', ['Bersih sangat (very clean)'], 'Bilik ini sangat bersih.', 'This room is very clean.', 'ms-my-bersih', 'Place "bersih" directly after the noun it describes.', ['adjectives', 'home']),
        v('vocab-en-ms-meja-besar', 'en-ms-u4-l2', 'Meja ini besar', 'This table is big', 'Meja ini besar.', ['Meja ni besar.'], 'Meja ini besar dan bersih.', 'This table is big and clean.', 'ms-my-meja-besar', 'Notice no "is" is needed between "Meja ini" and "besar".', ['grammar', 'home']),
      ],
      exercises: [
        mcq('en-ms-u4-l2-ex1', 'Which sentence correctly means "This room is clean"?', [
          { id: 'a', label: 'Bersih ini bilik.' },
          { id: 'b', label: 'Bilik ini bersih.' },
          { id: 'c', label: 'Ini bersih bilik.' },
          { id: 'd', label: 'Bilik bersih ini ada.' },
        ], 'b', 'Bilik ini bersih.', 'Noun ("bilik") + demonstrative ("ini") + adjective ("bersih") — no "is" required.'),
        fb('en-ms-u4-l2-ex2', 'Choose "this" (nearby) to complete the sentence:', 'Meja ', ' besar.', ['ini', 'itu', 'di', 'ke'], 'ini', '"Ini" means "this" (close to the speaker); "itu" means "that" (farther away).'),
        fb('en-ms-u4-l2-ex3', 'Choose "that" (farther away):', 'Rumah ', ' sangat cantik.', ['itu', 'ini', 'saya', 'nak'], 'itu', '"Itu" points to something farther away ("that house").'),
        sb('en-ms-u4-l2-ex4', 'Build: "This table is big."', ['Meja', 'ini', 'besar'], ['itu', 'dapur'], 'Meja ini besar', 'Noun ("Meja") + "ini" + adjective ("besar").', { id: 'ms-my-meja-besar', text: 'Meja ini besar' }),
        tr('en-ms-u4-l2-ex5', 'Translate to Malay: "This table is big."', 'Meja ini besar', ['Meja ini besar.', 'Meja ni besar', 'Meja ni besar.'], '"Meja ini besar" (or casual "Meja ni besar") follows Malay noun-first order.'),
      ],
    }),
    makeLesson({
      id: 'en-ms-u4-l3',
      unitId: 'en-ms-unit-4',
      order: 3,
      lessonKind: 'listening',
      title: 'Listen & Learn: Visiting a Malaysian Home',
      subtitle: 'Dengar & Belajar: Melawat Rumah Kawan',
      objective: 'Follow a friendly home visit dialogue with captions and comprehension questions.',
      standardForm: 'Sila masuk. Ini ruang tamu dan dapur saya.',
      conversationalForm: 'Jemput masuk! Rumah ini bersih dan selesa.',
      contextNote: 'Notice how hosts pair "Sila masuk" with warm hospitality phrases.',
      doNotOvergeneralize: 'Use Slow playback whenever you want to hear each syllable clearly.',
      culturalMicroNote: 'Complimenting a host\'s home ("Rumah ini sangat bersih!") is always warmly appreciated.',
      reviewTags: ['listening', 'home', 'story', 'unit-4'],
      vocabulary: [
        v('vocab-en-ms-u4-story', 'en-ms-u4-l3', 'Sila masuk, rumah ini bersih.', 'Please come in, this house is clean.', 'Sila masuk, rumah ini bersih.', ['Jemput masuk, rumah ni bersih.'], 'Sila masuk, rumah ini bersih.', 'Please come in, this house is clean.', 'ms-my-u4-story-masuk', 'Combines welcoming guests with describing a home.', ['listening', 'home']),
      ],
      exercises: [
        gl('en-ms-u4-l3-ex1', 'read-along', 'Listen and read along.', 'ms-my-u4-story-masuk', 'Sila masuk, rumah ini bersih.', 'Please come in, this house is clean.', 'What is the speaker doing?', [
          { id: 'a', label: 'Asking for the bill' },
          { id: 'b', label: 'Inviting someone inside a clean house' },
          { id: 'c', label: 'Buying a train ticket' },
          { id: 'd', label: 'Ordering iced tea' },
        ], 'b', 'Inviting someone inside a clean house', '"Sila masuk" invites someone in, and "rumah ini bersih" says this house is clean.', [
          { word: 'Sila masuk', meaning: 'Please come in' },
          { word: 'rumah ini', meaning: 'this house' },
          { word: 'bersih', meaning: 'clean' },
        ]),
        gl('en-ms-u4-l3-ex2', 'meaning', 'Listen carefully to the phrase.', 'ms-my-dapur', 'Dapur', 'Kitchen', 'Which room did you hear?', [
          { id: 'a', label: 'Kitchen' },
          { id: 'b', label: 'Bedroom' },
          { id: 'c', label: 'Bathroom' },
          { id: 'd', label: 'Office' },
        ], 'a', 'Kitchen', '"Dapur" means "kitchen".', [{ word: 'Dapur', meaning: 'Kitchen' }]),
        gl('en-ms-u4-l3-ex3', 'meaning', 'Listen to the description.', 'ms-my-meja-besar', 'Meja ini besar', 'This table is big', 'How is the table described?', [
          { id: 'a', label: 'Small' },
          { id: 'b', label: 'Big' },
          { id: 'c', label: 'Spicy' },
          { id: 'd', label: 'Expensive' },
        ], 'b', 'Big', '"Besar" means "big".', [
          { word: 'Meja', meaning: 'Table' },
          { word: 'besar', meaning: 'big' },
        ]),
        gl('en-ms-u4-l3-ex4', 'independent', 'Listen first, then answer.', 'ms-my-bilik-tidur', 'Bilik tidur', 'Bedroom', 'What room is mentioned?', [
          { id: 'a', label: 'Bedroom' },
          { id: 'b', label: 'Kitchen' },
          { id: 'c', label: 'Station' },
          { id: 'd', label: 'Shop' },
        ], 'a', 'Bedroom', '"Bilik tidur" means "bedroom".', [{ word: 'Bilik tidur', meaning: 'Bedroom' }]),
        dc('en-ms-u4-l3-ex5', 'Your friend opens their door and says:', 'Aiman', 'Sila masuk! Nak minum air?', 'Please come in! Want to drink water?', [
          { id: 'a', label: 'Ya, terima kasih!' },
          { id: 'b', label: 'Di mana tandas?' },
          { id: 'c', label: 'Berapa harga tiket?' },
          { id: 'd', label: 'Turun di sini.' },
        ], 'a', 'Ya, terima kasih!', '"Ya, terima kasih!" ("Yes, thank you!") is a warm, natural reply to a host.', { id: 'ms-my-terima-kasih', text: 'Terima kasih' }),
      ],
    }),
    makeLesson({
      id: 'en-ms-u4-l4',
      unitId: 'en-ms-unit-4',
      order: 4,
      title: 'Home Mastery & Daily Chores',
      subtitle: 'Penguasaan Unit 4',
      objective: 'Combine home rooms, chores, and ini/itu descriptions in everyday scenarios.',
      standardForm: 'Saya mengemas bilik tidur setiap pagi.',
      conversationalForm: 'Saya kemas bilik pagi-pagi.',
      contextNote: 'Use "kemas" (tidy up) and "masak" (cook) for common everyday household actions.',
      doNotOvergeneralize: 'In casual speech, root verbs like "kemas" and "masak" are completely natural.',
      culturalMicroNote: 'Many Malaysian families cook fresh dishes in the "dapur" before dinner together.',
      reviewTags: ['mastery', 'home', 'chores', 'unit-4'],
      vocabulary: [
        v('vocab-en-ms-kemas-bilik', 'en-ms-u4-l4', 'Kemas bilik', 'Tidy the room', 'Mengemas bilik', ['Kemas bilik'], 'Saya kemas bilik setiap pagi.', 'I tidy the room every morning.', 'ms-my-kemas-bilik', 'Formal uses "mengemas"; everyday speech uses "kemas".', ['chores', 'home']),
        v('vocab-en-ms-masak-di-dapur', 'en-ms-u4-l4', 'Masak di dapur', 'Cook in the kitchen', 'Memasak di dapur', ['Masak di dapur'], 'Kami masak di dapur malam ini.', 'We cook in the kitchen tonight.', 'ms-my-masak-di-dapur', '"Di" means "in/at" for locations.', ['chores', 'home']),
      ],
      exercises: [
        mcq('en-ms-u4-l4-ex1', 'What does "kemas bilik" mean?', [
          { id: 'a', label: 'Tidy the room' },
          { id: 'b', label: 'Buy a ticket' },
          { id: 'c', label: 'Order coffee' },
          { id: 'd', label: 'Go to work' },
        ], 'a', 'Tidy the room', '"Kemas" means tidy/clean up, and "bilik" means room.', { id: 'ms-my-kemas-bilik', text: 'Kemas bilik' }),
        fb('en-ms-u4-l4-ex2', 'Fill in the location preposition:', 'Ibu masak ', ' dapur.', ['di', 'ke', 'dan', 'atau'], 'di', 'Use "di" for static location ("in/at the kitchen"), and "ke" for movement toward a place.'),
        sb('en-ms-u4-l4-ex3', 'Build: "I tidy the room."', ['Saya', 'kemas', 'bilik'], ['dapur', 'besar'], 'Saya kemas bilik', 'Subject ("Saya") + verb ("kemas") + object ("bilik").'),
        vr('en-ms-u4-l4-ex4', 'Type the Malay word for "clean".', 'Clean', 'Bersih', ['bersih'], '"Bersih" means "clean".', { id: 'ms-my-bersih', text: 'Bersih' }),
        tr('en-ms-u4-l4-ex5', 'Translate to Malay: "Cook in the kitchen."', 'Masak di dapur', ['Masak di dapur.', 'Memasak di dapur', 'Memasak di dapur.'], 'Both everyday "Masak di dapur" and formal "Memasak di dapur" are great!'),
      ],
    }),
  ],
};

// ============================================================================
// UNIT 5 — Di Pasar & Kedai (Markets, Quantities & Comparisons)
// ============================================================================
const enMsUnit5: Unit = {
  id: 'en-ms-unit-5',
  courseId: 'en-to-ms',
  order: 5,
  stage: 'Everyday',
  title: 'Di Pasar & Kedai',
  subtitle: 'Shopping, Quantities & Comparisons',
  objectives: [
    'Ask prices, compare items, and bargain politely at Malaysian markets',
    'Use Malay classifiers (penjodoh bilangan: buah, orang, biji) accurately',
    'Understand a lively pasar malam shopping conversation',
  ],
  lessons: [
    makeLesson({
      id: 'en-ms-u5-l1',
      unitId: 'en-ms-unit-5',
      order: 1,
      title: 'At the Pasar Malam',
      subtitle: 'Membeli di Pasar Malam',
      objective: 'Ask for discounts politely and compare cheap vs expensive items.',
      standardForm: 'Bolehkah kurangkan harga sedikit?',
      conversationalForm: 'Boleh kurang sikit?',
      contextNote: '"Boleh kurang sikit?" is friendly at pasar malam stalls (not fixed-price supermarkets).',
      doNotOvergeneralize: 'Always smile and keep bargaining lighthearted — never bargain at malls or fixed-price cafés.',
      culturalMicroNote: 'Malaysia\'s weekly night markets ("pasar malam") are famous for fresh fruit, satay, and friendly banter.',
      reviewTags: ['shopping', 'market', 'unit-5'],
      vocabulary: [
        v('vocab-en-ms-boleh-kurang-sikit', 'en-ms-u5-l1', 'Boleh kurang sikit?', 'Can you lower the price a little?', 'Bolehkah kurangkan harga sedikit?', ['Boleh kurang sikit?'], 'Kak, boleh kurang sikit?', 'Sister, can you lower the price a bit?', 'ms-my-boleh-kurang-sikit', 'Polite pasar malam phrase; "sikit" is everyday for "sedikit".', ['shopping', 'market'], 'conversational'),
        v('vocab-en-ms-lebih-murah', 'en-ms-u5-l1', 'Lebih murah', 'Cheaper', 'Lebih murah', ['Lagi murah (even cheaper)'], 'Kedai ini lebih murah.', 'This shop is cheaper.', 'ms-my-lebih-murah', 'Use "lebih" + adjective for formal comparisons ("lebih murah" = cheaper).', ['shopping', 'comparisons']),
      ],
      exercises: [
        mcq('en-ms-u5-l1-ex1', 'How do you politely ask for a small discount at a pasar malam?', [
          { id: 'a', label: 'Boleh kurang sikit?' },
          { id: 'b', label: 'Sila masuk' },
          { id: 'c', label: 'Selamat jalan' },
          { id: 'd', label: 'Kemas bilik' },
        ], 'a', 'Boleh kurang sikit?', '"Boleh kurang sikit?" means "Can you reduce it a little?"', { id: 'ms-my-boleh-kurang-sikit', text: 'Boleh kurang sikit?' }),
        mcq('en-ms-u5-l1-ex2', 'What does "lebih murah" mean?', [
          { id: 'a', label: 'More expensive' },
          { id: 'b', label: 'Cheaper' },
          { id: 'c', label: 'Very spicy' },
          { id: 'd', label: 'Too far' },
        ], 'b', 'Cheaper', '"Lebih" = more, "murah" = cheap → "cheaper".', { id: 'ms-my-lebih-murah', text: 'Lebih murah' }),
        sb('en-ms-u5-l1-ex3', 'Build: "This shop is cheaper."', ['Kedai', 'ini', 'lebih', 'murah'], ['mahal'], 'Kedai ini lebih murah', 'Noun ("Kedai ini") + "lebih murah" (cheaper).'),
        vr('en-ms-u5-l1-ex4', 'Type the Malay phrase for "cheaper".', 'Cheaper', 'Lebih murah', ['lebih murah', 'lagi murah'], 'Both standard "lebih murah" and conversational "lagi murah" are natural.'),
        tr('en-ms-u5-l1-ex5', 'Translate to Malay: "Can you lower it a little?"', 'Boleh kurang sikit?', ['Boleh kurang sikit', 'Bolehkah kurang sedikit?', 'Bolehkah kurangkan harga sedikit?'], '"Boleh kurang sikit?" is warm, natural Malaysian market Malay.'),
      ],
    }),
    makeLesson({
      id: 'en-ms-u5-l2',
      unitId: 'en-ms-unit-5',
      order: 2,
      lessonKind: 'grammar',
      title: 'Grammar: Classifiers (Penjodoh Bilangan)',
      subtitle: 'Orang, Buah & Biji',
      objective: 'Count people, large objects, and fruit/small round items using Malay classifiers.',
      standardForm: 'Dua orang kawan, sebuah rumah, tiga biji epal.',
      conversationalForm: 'Dua orang kawan, satu buah rumah, tiga biji epal.',
      contextNote: 'Malay uses measure words ("penjodoh bilangan") between numbers and nouns: "orang" for people, "buah" for buildings/vehicles, "biji" for fruits/round objects.',
      doNotOvergeneralize: 'Don\'t use "orang" for objects — "orang" is strictly for people!',
      culturalMicroNote: 'Using classifiers like "tiga biji mangga" makes your Malay immediately sound natural and polite.',
      grammarConcept: {
        category: 'word-order',
        ruleTitle: 'Number + Classifier + Noun',
        memoryRule: 'orang = people · buah = buildings/cars · biji = fruit/round items',
        explanation: 'In Malay, numbers pair with a classifier before the noun. "Se-" means "one" (seorang = one person, sebuah = one house/car).',
        examples: [
          { correct: 'Dua orang kawan', translation: 'Two friends', why: 'Focus: ' + 'orang' },
          { correct: 'Sebuah rumah', translation: 'One house', why: 'Focus: ' + 'buah' },
          { correct: 'Tiga biji epal', translation: 'Three apples', why: 'Focus: ' + 'biji' },
        ],
      },
      reviewTags: ['grammar', 'classifiers', 'unit-5'],
      vocabulary: [
        v('vocab-en-ms-dua-orang-kawan', 'en-ms-u5-l2', 'Dua orang kawan', 'Two friends', 'Dua orang kawan', ['Dua orang kawan saya'], 'Saya ada dua orang kawan di Penang.', 'I have two friends in Penang.', 'ms-my-dua-orang-kawan', '"Orang" is the classifier for people.', ['grammar', 'classifiers']),
        v('vocab-en-ms-tiga-biji-epal', 'en-ms-u5-l2', 'Tiga biji epal', 'Three apples', 'Tiga biji epal', ['Tiga biji epal ini'], 'Saya nak beli tiga biji epal.', 'I want to buy three apples.', 'ms-my-tiga-biji-epal', '"Biji" is used for fruits and small round objects.', ['grammar', 'classifiers']),
      ],
      exercises: [
        fb('en-ms-u5-l2-ex1', 'Choose the classifier for people:', 'Saya ada dua ', ' kawan.', ['orang', 'buah', 'biji', 'ekor'], 'orang', '"Orang" is always the classifier for people.'),
        fb('en-ms-u5-l2-ex2', 'Choose the classifier for fruit/round items:', 'Saya nak tiga ', ' epal.', ['biji', 'orang', 'buah', 'batang'], 'biji', '"Biji" is used for fruits like apples, mangoes, and eggs.'),
        fb('en-ms-u5-l2-ex3', 'Choose the classifier for houses or cars:', 'Mereka ada se', ' kereta.', ['buah', 'orang', 'biji', 'keping'], 'buah', '"Buah" is used for large objects like cars ("kereta") and houses ("rumah").'),
        sb('en-ms-u5-l2-ex4', 'Build: "Three apples."', ['Tiga', 'biji', 'epal'], ['orang', 'buah'], 'Tiga biji epal', 'Number ("Tiga") + classifier ("biji") + noun ("epal").', { id: 'ms-my-tiga-biji-epal', text: 'Tiga biji epal' }),
        tr('en-ms-u5-l2-ex5', 'Translate to Malay: "Two friends."', 'Dua orang kawan', ['Dua orang kawan.'], 'Number + "orang" (people classifier) + "kawan" (friend).'),
      ],
    }),
    makeLesson({
      id: 'en-ms-u5-l3',
      unitId: 'en-ms-unit-5',
      order: 3,
      lessonKind: 'listening',
      title: 'Listen & Learn: Buying Fruit at Pasar Malam',
      subtitle: 'Dengar & Belajar: Di Gerai Buah',
      objective: 'Understand a quick night-market fruit purchase with quantities and prices.',
      standardForm: 'Saya mahu tiga biji epal. Berapa harganya?',
      conversationalForm: 'Saya nak tiga biji epal. Boleh kurang sikit?',
      contextNote: 'Listen for numbers, classifiers ("biji"), and polite bargaining.',
      doNotOvergeneralize: 'Use Slow playback to catch numbers clearly.',
      culturalMicroNote: 'Vendors at Malaysian markets often round down the price when you buy several items together.',
      reviewTags: ['listening', 'shopping', 'unit-5'],
      vocabulary: [
        v('vocab-en-ms-u5-story', 'en-ms-u5-l3', 'Saya nak beli tiga biji epal.', 'I want to buy three apples.', 'Saya mahu membeli tiga biji epal.', ['Saya nak beli tiga biji epal.'], 'Saya nak beli tiga biji epal.', 'I want to buy three apples.', 'ms-my-u5-story-epal', 'Natural market ordering phrase.', ['listening', 'shopping']),
      ],
      exercises: [
        gl('en-ms-u5-l3-ex1', 'read-along', 'Listen and read along.', 'ms-my-u5-story-epal', 'Saya nak beli tiga biji epal.', 'I want to buy three apples.', 'What does the shopper want to buy?', [
          { id: 'a', label: 'Three apples' },
          { id: 'b', label: 'Two tickets' },
          { id: 'c', label: 'One iced tea' },
          { id: 'd', label: 'A clean room' },
        ], 'a', 'Three apples', '"Tiga biji epal" means "three apples".', [
          { word: 'beli', meaning: 'buy' },
          { word: 'tiga biji', meaning: 'three (round items)' },
          { word: 'epal', meaning: 'apple' },
        ]),
        gl('en-ms-u5-l3-ex2', 'meaning', 'Listen to the shopper\'s question.', 'ms-my-boleh-kurang-sikit', 'Boleh kurang sikit?', 'Can you lower the price a little?', 'What is the shopper asking?', [
          { id: 'a', label: 'For a small discount' },
          { id: 'b', label: 'For directions to LRT' },
          { id: 'c', label: 'For water' },
          { id: 'd', label: 'For the time' },
        ], 'a', 'For a small discount', '"Boleh kurang sikit?" politely asks for a small discount.', [{ word: 'kurang sikit', meaning: 'reduce a little' }]),
        gl('en-ms-u5-l3-ex3', 'meaning', 'Listen to the comparison.', 'ms-my-lebih-murah', 'Lebih murah', 'Cheaper', 'What does this mean?', [
          { id: 'a', label: 'Cheaper' },
          { id: 'b', label: 'Bigger' },
          { id: 'c', label: 'Cleaner' },
          { id: 'd', label: 'Faster' },
        ], 'a', 'Cheaper', '"Lebih murah" means "cheaper".', [{ word: 'lebih murah', meaning: 'cheaper' }]),
        gl('en-ms-u5-l3-ex4', 'independent', 'Listen first, then answer.', 'ms-my-sepuluh-ringgit', 'Sepuluh ringgit', 'Ten ringgit', 'How much is the total?', [
          { id: 'a', label: 'Ten ringgit' },
          { id: 'b', label: 'Five ringgit' },
          { id: 'c', label: 'Two ringgit' },
          { id: 'd', label: 'One ringgit' },
        ], 'a', 'Ten ringgit', '"Sepuluh ringgit" means 10 Ringgit Malaysia (RM10).', [{ word: 'Sepuluh ringgit', meaning: 'Ten ringgit' }]),
        dc('en-ms-u5-l3-ex5', 'The fruit seller smiles and says "Sepuluh ringgit sahaja!" What do you reply?', 'Mak Cik', 'Sepuluh ringgit sahaja!', 'Ten ringgit only!', [
          { id: 'a', label: 'Baik, terima kasih!' },
          { id: 'b', label: 'Sila masuk.' },
          { id: 'c', label: 'Selamat malam.' },
          { id: 'd', label: 'Bilik tidur.' },
        ], 'a', 'Baik, terima kasih!', '"Baik, terima kasih!" ("Okay, thank you!") closes a market purchase warmly.'),
      ],
    }),
    makeLesson({
      id: 'en-ms-u5-l4',
      unitId: 'en-ms-unit-5',
      order: 4,
      title: 'Market Mastery Challenge',
      subtitle: 'Penguasaan Unit 5',
      objective: 'Review classifiers, prices, and polite shopping comparisons together.',
      standardForm: 'Kedai ini lebih murah. Saya mahu beli tiga biji epal.',
      conversationalForm: 'Kedai ni lagi murah. Boleh kurang sikit?',
      contextNote: 'Combine Units 2 & 5 seamlessly when shopping anywhere in Malaysia.',
      doNotOvergeneralize: 'Remember: "orang" = people, "buah" = cars/houses, "biji" = fruits.',
      culturalMicroNote: 'Cash and DuitNow QR are both widely accepted across Malaysian markets and shops.',
      reviewTags: ['mastery', 'shopping', 'classifiers', 'unit-5'],
      vocabulary: [
        v('vocab-en-ms-berapa-semua', 'en-ms-u5-l4', 'Berapa semua?', 'How much is everything?', 'Berapakah jumlah semuanya?', ['Berapa semua?'], 'Kak, berapa semua?', 'Sister, how much is everything?', 'ms-my-berapa-semua', 'Essential phrase at any cashier or stall.', ['shopping', 'prices']),
        v('vocab-en-ms-sangat-murah', 'en-ms-u5-l4', 'Sangat murah', 'Very cheap', 'Sangat murah', ['Murah sangat'], 'Buah di pasar ini sangat murah.', 'Fruit at this market is very cheap.', 'ms-my-sangat-murah', '"Sangat" = very.', ['shopping', 'adjectives']),
      ],
      exercises: [
        mcq('en-ms-u5-l4-ex1', 'How do you ask "How much is everything?" at a stall?', [
          { id: 'a', label: 'Berapa semua?' },
          { id: 'b', label: 'Apa khabar?' },
          { id: 'c', label: 'Siapa nama awak?' },
          { id: 'd', label: 'Di mana dapur?' },
        ], 'a', 'Berapa semua?', '"Berapa semua?" asks for the total price.', { id: 'ms-my-berapa-semua', text: 'Berapa semua?' }),
        fb('en-ms-u5-l4-ex2', 'Complete the classifier:', 'Saya beli dua ', ' mangga.', ['biji', 'orang', 'buah', 'helai'], 'biji', 'Fruits use the classifier "biji".'),
        sb('en-ms-u5-l4-ex3', 'Build: "Very cheap."', ['Sangat', 'murah'], ['mahal', 'besar'], 'Sangat murah', '"Sangat" (very) + "murah" (cheap).', { id: 'ms-my-sangat-murah', text: 'Sangat murah' }),
        vr('en-ms-u5-l4-ex4', 'Type the Malay phrase for "How much is everything?".', 'How much is everything?', 'Berapa semua?', ['Berapa semua', 'berapa semua?'], '"Berapa semua?" is short, natural, and universally understood.'),
        tr('en-ms-u5-l4-ex5', 'Translate to Malay: "This shop is cheaper."', 'Kedai ini lebih murah', ['Kedai ini lebih murah.', 'Kedai ni lebih murah', 'Kedai ni lagi murah'], 'Noun-first "Kedai ini" + comparison "lebih murah".'),
      ],
    }),
  ],
};

// ============================================================================
// UNIT 6 — Kawan & Perasaan (Friends, Emotions & Bukan vs Tidak vs Tak)
// ============================================================================
const enMsUnit6: Unit = {
  id: 'en-ms-unit-6',
  courseId: 'en-to-ms',
  order: 6,
  stage: 'Everyday',
  title: 'Kawan & Perasaan',
  subtitle: 'Friends, Feelings & Negation',
  objectives: [
    'Share emotions, preferences, and weekend invitations with friends',
    'Master bukan vs tidak vs tak with zero confusion',
    'Follow a natural Malaysian friend chat in Listen & Learn',
  ],
  lessons: [
    makeLesson({
      id: 'en-ms-u6-l1',
      unitId: 'en-ms-unit-6',
      order: 1,
      title: 'Feelings & Checking In',
      subtitle: 'Perasaan Harian',
      objective: 'Express being happy, tired, or excited when catching up with friends.',
      standardForm: 'Saya berasa sangat gembira hari ini.',
      conversationalForm: 'Saya gembira hari ni, tapi penat sikit.',
      contextNote: 'Use "gembira" (happy) and "penat" (tired) directly after pronouns without "am/is/are".',
      doNotOvergeneralize: 'Remember "penat" (tired) vs "pedas" (spicy) — listen carefully to the middle consonant!',
      culturalMicroNote: 'Checking in with "Awak penat ke?" shows warm Malaysian care for friends and colleagues.',
      reviewTags: ['feelings', 'friends', 'unit-6'],
      vocabulary: [
        v('vocab-en-ms-saya-gembira', 'en-ms-u6-l1', 'Saya gembira', 'I am happy', 'Saya berasa gembira.', ['Saya gembira.'], 'Saya gembira jumpa awak.', 'I am happy to meet you.', 'ms-my-saya-gembira', 'No "am" needed between "Saya" and "gembira".', ['feelings']),
        v('vocab-en-ms-saya-penat', 'en-ms-u6-l1', 'Saya penat', 'I am tired', 'Saya berasa penat.', ['Saya penat sikit.'], 'Saya penat hari ini.', 'I am tired today.', 'ms-my-saya-penat', 'Everyday Malaysian word for tired.', ['feelings']),
        v('vocab-en-ms-saya-suka-ini', 'en-ms-u6-l1', 'Saya suka ini', 'I like this', 'Saya suka akan ini.', ['Saya suka ini.'], 'Saya suka teh tarik ini.', 'I like this teh tarik.', 'ms-my-saya-suka-ini', '"Suka" works for food, hobbies, places, and people.', ['preferences']),
      ],
      exercises: [
        mcq('en-ms-u6-l1-ex1', 'What does "Saya gembira" mean?', [
          { id: 'a', label: 'I am happy' },
          { id: 'b', label: 'I am tired' },
          { id: 'c', label: 'I am hungry' },
          { id: 'd', label: 'I am busy' },
        ], 'a', 'I am happy', '"Gembira" means "happy".', { id: 'ms-my-saya-gembira', text: 'Saya gembira' }),
        mcq('en-ms-u6-l1-ex2', 'How do you say "I am tired"?', [
          { id: 'a', label: 'Saya penat' },
          { id: 'b', label: 'Saya pedas' },
          { id: 'c', label: 'Saya bersih' },
          { id: 'd', label: 'Saya murah' },
        ], 'a', 'Saya penat', '"Penat" = tired (do not confuse with "pedas" = spicy!).', { id: 'ms-my-saya-penat', text: 'Saya penat' }),
        sb('en-ms-u6-l1-ex3', 'Build: "I like this."', ['Saya', 'suka', 'ini'], ['itu', 'penat'], 'Saya suka ini', 'Subject ("Saya") + "suka" (like) + "ini" (this).', { id: 'ms-my-saya-suka-ini', text: 'Saya suka ini' }),
        vr('en-ms-u6-l1-ex4', 'Type the Malay word for "happy".', 'Happy', 'Gembira', ['gembira'], '"Gembira" means "happy".'),
        tr('en-ms-u6-l1-ex5', 'Translate to Malay: "I am tired."', 'Saya penat', ['Saya penat.'], 'Pronoun + adjective directly: "Saya penat."'),
      ],
    }),
    makeLesson({
      id: 'en-ms-u6-l2',
      unitId: 'en-ms-unit-6',
      order: 2,
      lessonKind: 'grammar',
      title: 'Grammar: Bukan vs Tidak vs Tak',
      subtitle: 'Kata Nafi dalam Bahasa Melayu',
      objective: 'Choose bukan for nouns and tidak / tak for verbs and adjectives every time.',
      standardForm: 'Ini bukan beg saya. Saya tidak penat.',
      conversationalForm: 'Ini bukan beg saya. Saya tak penat.',
      contextNote: 'This is one of the highest-leverage rules in Malay: "bukan" negates NOUNS, while "tidak" (formal) / "tak" (everyday) negates VERBS and ADJECTIVES.',
      doNotOvergeneralize: 'Never say "Saya tidak guru" — because "guru" (teacher) is a noun, you must say "Saya bukan guru".',
      culturalMicroNote: 'In everyday Malaysian speech, "tak" is used almost everywhere before verbs and adjectives: "tak apa", "tak penat", "tak suka".',
      grammarConcept: {
        category: 'word-order',
        ruleTitle: 'Bukan (Nouns) vs Tidak / Tak (Verbs & Adjectives)',
        memoryRule: 'Noun → BUKAN · Action or Feeling → TIDAK / TAK',
        explanation: 'Use "bukan" before any noun or pronoun ("bukan saya", "bukan kopi"). Use "tidak" (formal) or "tak" (everyday) before verbs and adjectives ("tidak makan", "tak penat").',
        examples: [
          { correct: 'Itu bukan kopi saya.', translation: 'That is not my coffee.', why: 'Focus: ' + 'bukan kopi' },
          { correct: 'Saya tidak penat.', translation: 'I am not tired. (formal)', why: 'Focus: ' + 'tidak penat' },
          { correct: 'Saya tak suka pedas.', translation: 'I do not like spicy food. (everyday)', why: 'Focus: ' + 'tak suka' },
        ],
      },
      reviewTags: ['grammar', 'negation', 'bukan-tidak', 'unit-6'],
      vocabulary: [
        v('vocab-en-ms-tidak-penat', 'en-ms-u6-l2', 'Saya tidak penat', 'I am not tired', 'Saya tidak penat.', ['Saya tak penat.'], 'Saya tidak penat hari ini.', 'I am not tired today.', 'ms-my-tidak-penat', '"Penat" is an adjective, so negate it with "tidak" or "tak".', ['grammar', 'negation']),
        v('vocab-en-ms-bukan-saya', 'en-ms-u6-l2', 'Bukan saya', 'Not me', 'Bukan saya.', ['Bukan saya!'], 'Ini bukan beg saya.', 'This is not my bag.', 'ms-my-bukan-saya', '"Saya" is a pronoun/noun, so negate it with "bukan".', ['grammar', 'negation']),
      ],
      exercises: [
        fb('en-ms-u6-l2-ex1', 'Negate the noun "kopi" (coffee):', 'Ini ', ' kopi saya.', ['bukan', 'tidak', 'tak', 'dan'], 'bukan', '"Kopi" is a noun, so Malay requires "bukan".'),
        fb('en-ms-u6-l2-ex2', 'Negate the adjective "penat" (tired):', 'Saya ', ' penat hari ini.', ['tidak', 'bukan', 'ini', 'itu'], 'tidak', '"Penat" is an adjective, so use "tidak" (or everyday "tak").'),
        fb('en-ms-u6-l2-ex3', 'Negate the verb "suka" (like) in everyday speech:', 'Saya ', ' suka makanan pedas.', ['tak', 'bukan', 'di', 'ke'], 'tak', '"Suka" is a verb/feeling, so everyday Malay uses "tak suka".'),
        sb('en-ms-u6-l2-ex4', 'Build: "I am not tired."', ['Saya', 'tidak', 'penat'], ['bukan', 'gembira'], 'Saya tidak penat', 'Use "tidak" (never "bukan") before the adjective "penat".', { id: 'ms-my-tidak-penat', text: 'Saya tidak penat' }),
        tr('en-ms-u6-l2-ex5', 'Translate to Malay: "Not me."', 'Bukan saya', ['Bukan saya.'], 'Pronouns take "bukan": "Bukan saya."', undefined, { id: 'ms-my-bukan-saya', text: 'Bukan saya' }),
      ],
    }),
    makeLesson({
      id: 'en-ms-u6-l3',
      unitId: 'en-ms-unit-6',
      order: 3,
      lessonKind: 'listening',
      title: 'Listen & Learn: Weekend Plans with Friends',
      subtitle: 'Dengar & Belajar: Rancangan Hujung Minggu',
      objective: 'Understand friends sharing feelings and making casual weekend plans.',
      standardForm: 'Saya gembira jumpa awak. Mari kita minum kopi.',
      conversationalForm: 'Jom kita minum kopi! Saya tak penat hari ini.',
      contextNote: 'Hear how "jom", "tak", and "gembira" flow together naturally.',
      doNotOvergeneralize: 'Use "Jom!" with friends and peers; use "Mari kita..." in formal settings.',
      culturalMicroNote: 'Catching up over kopi or teh tarik ("lepak") is a beloved Malaysian weekend tradition.',
      reviewTags: ['listening', 'friends', 'story', 'unit-6'],
      vocabulary: [
        v('vocab-en-ms-u6-story', 'en-ms-u6-l3', 'Saya gembira, saya tak penat.', 'I am happy, I am not tired.', 'Saya gembira, saya tidak penat.', ['Saya gembira, saya tak penat.'], 'Saya gembira, saya tak penat.', 'I am happy, I am not tired.', 'ms-my-u6-story-gembira', 'Natural everyday friend conversation.', ['listening', 'friends']),
      ],
      exercises: [
        gl('en-ms-u6-l3-ex1', 'read-along', 'Listen and read along.', 'ms-my-u6-story-gembira', 'Saya gembira, saya tak penat.', 'I am happy, I am not tired.', 'How does the speaker feel?', [
          { id: 'a', label: 'Happy and not tired' },
          { id: 'b', label: 'Very tired' },
          { id: 'c', label: 'Angry' },
          { id: 'd', label: 'Lost' },
        ], 'a', 'Happy and not tired', '"Gembira" = happy, "tak penat" = not tired.', [
          { word: 'gembira', meaning: 'happy' },
          { word: 'tak penat', meaning: 'not tired' },
        ]),
        gl('en-ms-u6-l3-ex2', 'meaning', 'Listen to the preference.', 'ms-my-saya-suka-ini', 'Saya suka ini', 'I like this', 'What is the speaker saying?', [
          { id: 'a', label: 'I like this' },
          { id: 'b', label: 'I do not want this' },
          { id: 'c', label: 'This is expensive' },
          { id: 'd', label: 'Please come in' },
        ], 'a', 'I like this', '"Suka" means "like".', [{ word: 'suka', meaning: 'like' }]),
        gl('en-ms-u6-l3-ex3', 'meaning', 'Listen to the invitation.', 'ms-my-jom-makan-tengah-hari', 'Jom makan tengah hari!', 'Let us go grab lunch!', 'What is the friend suggesting?', [
          { id: 'a', label: 'Going for lunch together' },
          { id: 'b', label: 'Going to sleep' },
          { id: 'c', label: 'Buying a house' },
          { id: 'd', label: 'Checking into a hotel' },
        ], 'a', 'Going for lunch together', '"Jom makan tengah hari!" warmly invites someone to lunch.', [{ word: 'Jom', meaning: 'Let us go!' }]),
        gl('en-ms-u6-l3-ex4', 'independent', 'Listen first, then answer.', 'ms-my-bukan-saya', 'Bukan saya', 'Not me', 'What did the speaker say?', [
          { id: 'a', label: 'Not me' },
          { id: 'b', label: 'I am happy' },
          { id: 'c', label: 'Thank you' },
          { id: 'd', label: 'See you again' },
        ], 'a', 'Not me', '"Bukan saya" means "Not me".', [{ word: 'Bukan saya', meaning: 'Not me' }]),
        dc('en-ms-u6-l3-ex5', 'Your friend asks "Jom minum kopi?" and you want to join!', 'Nadia', 'Jom minum kopi!', 'Let us grab coffee!', [
          { id: 'a', label: 'Jom! Saya suka kopi.' },
          { id: 'b', label: 'Bukan saya.' },
          { id: 'c', label: 'Berapa semua?' },
          { id: 'd', label: 'Dapur bersih.' },
        ], 'a', 'Jom! Saya suka kopi.', 'Replying "Jom!" echoes the invitation enthusiastically.'),
      ],
    }),
    makeLesson({
      id: 'en-ms-u6-l4',
      unitId: 'en-ms-unit-6',
      order: 4,
      title: 'Friends & Feelings Mastery',
      subtitle: 'Penguasaan Unit 6',
      objective: 'Use emotions, invitations, and bukan/tidak/tak accurately in social conversations.',
      standardForm: 'Saya suka kawan saya. Mereka sangat ramah.',
      conversationalForm: 'Kawan saya semua ramah dan baik.',
      contextNote: 'Use "ramah" (friendly) to describe warm people — don\'t confuse with "rumah" (house)!',
      doNotOvergeneralize: 'Always check noun vs verb/adjective before choosing "bukan" vs "tidak/tak".',
      culturalMicroNote: 'Malaysians value warm, approachable ("ramah") conversation with neighbours and new friends.',
      reviewTags: ['mastery', 'friends', 'unit-6'],
      vocabulary: [
        v('vocab-en-ms-kawan-ramah', 'en-ms-u6-l4', 'Kawan saya ramah', 'My friend is friendly', 'Kawan saya sangat ramah.', ['Kawan saya ramah.'], 'Kawan saya ramah dan baik.', 'My friend is friendly and kind.', 'ms-my-kawan-ramah', '"Ramah" = friendly (different from "rumah" = house!).', ['friends', 'adjectives']),
        v('vocab-en-ms-jom-keluar', 'en-ms-u6-l4', 'Jom keluar', 'Let us hang out / go out', 'Mari kita keluar bersama.', ['Jom keluar!'], 'Jom keluar hujung minggu ini!', 'Let us go out this weekend!', 'ms-my-jom-keluar', 'Everyday way to invite friends out.', ['friends', 'invitations'], 'conversational'),
      ],
      exercises: [
        mcq('en-ms-u6-l4-ex1', 'What does "ramah" mean?', [
          { id: 'a', label: 'Friendly' },
          { id: 'b', label: 'House' },
          { id: 'c', label: 'Tired' },
          { id: 'd', label: 'Cheap' },
        ], 'a', 'Friendly', '"Ramah" means friendly; "rumah" means house.', { id: 'ms-my-kawan-ramah', text: 'Kawan saya ramah' }),
        fb('en-ms-u6-l4-ex2', 'Choose the right negation for a noun:', 'Dia ', ' abang saya.', ['bukan', 'tidak', 'tak', 'dan'], 'bukan', '"Abang saya" (my older brother) is a noun phrase, so use "bukan".'),
        sb('en-ms-u6-l4-ex3', 'Build: "My friend is friendly."', ['Kawan', 'saya', 'ramah'], ['rumah', 'penat'], 'Kawan saya ramah', 'Possessive "saya" follows "Kawan", then adjective "ramah".'),
        vr('en-ms-u6-l4-ex4', 'Type the casual Malay phrase for "Let us go out".', 'Let us go out', 'Jom keluar', ['jom keluar', 'Jom keluar!'], '"Jom keluar" is warm and natural among friends.', { id: 'ms-my-jom-keluar', text: 'Jom keluar' }),
        tr('en-ms-u6-l4-ex5', 'Translate to Malay: "I am not tired."', 'Saya tidak penat', ['Saya tidak penat.', 'Saya tak penat', 'Saya tak penat.'], 'Both formal "Saya tidak penat" and everyday "Saya tak penat" are correct.'),
      ],
    }),
  ],
};

// ============================================================================
// UNIT 7 — Mengembara di Malaysia (Travel, Hotels & Question Words)
// ============================================================================
const enMsUnit7: Unit = {
  id: 'en-ms-unit-7',
  courseId: 'en-to-ms',
  order: 7,
  stage: 'Everyday',
  title: 'Mengembara di Malaysia',
  subtitle: 'Hotels, Airports & Question Words',
  objectives: [
    'Check into hotels, navigate airports, and ask for travel help politely',
    'Master all core Malay question words (apa, mana, bila, berapa, siapa)',
    'Understand a hotel check-in dialogue in Listen & Learn',
  ],
  lessons: [
    makeLesson({
      id: 'en-ms-u7-l1',
      unitId: 'en-ms-unit-7',
      order: 1,
      title: 'Hotel Check-In & Travel Help',
      subtitle: 'Daftar Masuk Hotel & Bantuan',
      objective: 'Check in at a hotel reception and politely ask for assistance.',
      standardForm: 'Saya ada tempahan bilik. Boleh bantu saya?',
      conversationalForm: 'Saya ada booking bilik. Boleh tolong saya?',
      contextNote: '"Boleh tolong saya?" ("Can you help me?") works politely everywhere in Malaysia.',
      doNotOvergeneralize: 'Add "Maaf" or "Tumpang tanya" before asking strangers for help.',
      culturalMicroNote: 'Across Langkawi, Penang, and Sabah, front-desk staff warmly welcome guests who try Malay!',
      reviewTags: ['travel', 'hotel', 'unit-7'],
      vocabulary: [
        v('vocab-en-ms-tempahan-bilik', 'en-ms-u7-l1', 'Saya ada tempahan bilik', 'I have a room reservation', 'Saya ada tempahan bilik.', ['Saya ada booking bilik.'], 'Selamat petang, saya ada tempahan bilik.', 'Good afternoon, I have a room reservation.', 'ms-my-tempahan-bilik', '"Tempahan" is standard DBP Malay for reservation/booking.', ['travel', 'hotel']),
        v('vocab-en-ms-boleh-tolong-saya', 'en-ms-u7-l1', 'Boleh tolong saya?', 'Can you help me?', 'Bolehkah anda membantu saya?', ['Boleh tolong saya?'], 'Maaf, boleh tolong saya?', 'Excuse me, can you help me?', 'ms-my-boleh-tolong-saya', 'Warm, polite everyday request for help.', ['travel', 'polite']),
      ],
      exercises: [
        mcq('en-ms-u7-l1-ex1', 'How do you say "I have a room reservation"?', [
          { id: 'a', label: 'Saya ada tempahan bilik' },
          { id: 'b', label: 'Saya nak minum air' },
          { id: 'c', label: 'Kawan saya ramah' },
          { id: 'd', label: 'Meja ini besar' },
        ], 'a', 'Saya ada tempahan bilik', '"Tempahan bilik" means "room reservation".', { id: 'ms-my-tempahan-bilik', text: 'Saya ada tempahan bilik' }),
        mcq('en-ms-u7-l1-ex2', 'What does "Boleh tolong saya?" mean?', [
          { id: 'a', label: 'Can you help me?' },
          { id: 'b', label: 'Where is the kitchen?' },
          { id: 'c', label: 'How much is everything?' },
          { id: 'd', label: 'Are you tired?' },
        ], 'a', 'Can you help me?', '"Tolong" means "help / please help".', { id: 'ms-my-boleh-tolong-saya', text: 'Boleh tolong saya?' }),
        sb('en-ms-u7-l1-ex3', 'Build: "Can you help me?"', ['Boleh', 'tolong', 'saya'], ['bukan', 'epal'], 'Boleh tolong saya', '"Boleh" (can) + "tolong" (help) + "saya" (me).'),
        vr('en-ms-u7-l1-ex4', 'Type the Malay word for "reservation / booking" (DBP standard).', 'Reservation', 'Tempahan', ['tempahan'], '"Tempahan" is standard Malay for reservation.'),
        tr('en-ms-u7-l1-ex5', 'Translate to Malay: "Can you help me?"', 'Boleh tolong saya?', ['Boleh tolong saya', 'Bolehkah anda membantu saya?', 'Boleh bantu saya?'], '"Boleh tolong saya?" is natural and polite everywhere in Malaysia.'),
      ],
    }),
    makeLesson({
      id: 'en-ms-u7-l2',
      unitId: 'en-ms-unit-7',
      order: 2,
      lessonKind: 'grammar',
      title: 'Grammar: Question Words (Kata Tanya)',
      subtitle: 'Apa, Mana, Bila, Berapa & Siapa',
      objective: 'Ask clear travel and daily questions using all five core Malay question words.',
      standardForm: 'Di mana pintu masuk? Bilakah bas bertolak?',
      conversationalForm: 'Pintu masuk di mana? Bas gerak bila?',
      contextNote: 'Malay question words work at the start OR end of a sentence! "Di mana" = where, "Bila" = when, "Berapa" = how much/many, "Siapa" = who, "Apa" = what.',
      doNotOvergeneralize: 'Don\'t forget "di" before "mana" when asking where a place is ("Di mana hotel ini?").',
      culturalMicroNote: 'In formal writing you may see "-kah" attached ("Bilakah", "Di manakah"), while spoken Malay keeps it simple ("Bila", "Di mana").',
      grammarConcept: {
        category: 'word-order',
        ruleTitle: 'The Five Essential Question Words',
        memoryRule: 'Apa (What) · Di mana (Where) · Bila (When) · Berapa (How much) · Siapa (Who)',
        explanation: 'Malay does not invert verbs like English ("Where is..."). Just pair the question word with the topic directly!',
        examples: [
          { correct: 'Bila bas bertolak?', translation: 'When does the bus depart?', why: 'Focus: ' + 'Bila' },
          { correct: 'Di mana lapangan terbang?', translation: 'Where is the airport?', why: 'Focus: ' + 'Di mana' },
          { correct: 'Siapa pemandu kita?', translation: 'Who is our driver?', why: 'Focus: ' + 'Siapa' },
        ],
      },
      reviewTags: ['grammar', 'questions', 'travel', 'unit-7'],
      vocabulary: [
        v('vocab-en-ms-bila-bertolak', 'en-ms-u7-l2', 'Bila bas bertolak?', 'When does the bus depart?', 'Bilakah bas bertolak?', ['Bila bas bertolak?'], 'Maaf, bila bas bertolak?', 'Excuse me, when does the bus depart?', 'ms-my-bila-bertolak', '"Bila" = when; "bertolak" = depart.', ['grammar', 'travel']),
      ],
      exercises: [
        fb('en-ms-u7-l2-ex1', 'Ask "When" does the bus depart:', '', ' bas bertolak?', ['Bila', 'Siapa', 'Apa', 'Berapa'], 'Bila', '"Bila" means "when".'),
        fb('en-ms-u7-l2-ex2', 'Ask "Who" is our guide:', '', ' pemandu kita?', ['Siapa', 'Bila', 'Berapa', 'Mana'], 'Siapa', '"Siapa" means "who".'),
        fb('en-ms-u7-l2-ex3', 'Ask "Where" is the hotel:', 'Di ', ' hotel ini?', ['mana', 'bila', 'siapa', 'apa'], 'mana', '"Di mana" means "where".'),
        sb('en-ms-u7-l2-ex4', 'Build: "When does the bus depart?"', ['Bila', 'bas', 'bertolak'], ['siapa', 'epal'], 'Bila bas bertolak', '"Bila" (when) + "bas" (bus) + "bertolak" (depart).', { id: 'ms-my-bila-bertolak', text: 'Bila bas bertolak?' }),
        tr('en-ms-u7-l2-ex5', 'Translate to Malay: "When does the bus depart?"', 'Bila bas bertolak?', ['Bila bas bertolak', 'Bilakah bas bertolak?'], 'No auxiliary "does" needed — just "Bila bas bertolak?".'),
      ],
    }),
    makeLesson({
      id: 'en-ms-u7-l3',
      unitId: 'en-ms-unit-7',
      order: 3,
      lessonKind: 'listening',
      title: 'Listen & Learn: Checking Into a Langkawi Hotel',
      subtitle: 'Dengar & Belajar: Di Kaunter Hotel',
      objective: 'Follow a realistic hotel check-in and travel question dialogue.',
      standardForm: 'Selamat petang. Saya ada tempahan bilik.',
      conversationalForm: 'Maaf, boleh tolong saya? Di mana lif?',
      contextNote: 'Notice how polite greetings open every service interaction in Malaysia.',
      doNotOvergeneralize: 'Use Slow playback if a phrase feels fast.',
      culturalMicroNote: 'Greeting with "Selamat pagi" or "Selamat petang" at hotel counters sets a warm tone.',
      reviewTags: ['listening', 'travel', 'hotel', 'unit-7'],
      vocabulary: [
        v('vocab-en-ms-u7-story', 'en-ms-u7-l3', 'Selamat petang, saya ada tempahan bilik.', 'Good afternoon, I have a room reservation.', 'Selamat petang, saya ada tempahan bilik.', ['Selamat petang, saya ada booking bilik.'], 'Selamat petang, saya ada tempahan bilik.', 'Good afternoon, I have a room reservation.', 'ms-my-u7-story-hotel', 'Complete hotel check-in opening line.', ['listening', 'hotel']),
      ],
      exercises: [
        gl('en-ms-u7-l3-ex1', 'read-along', 'Listen and read along.', 'ms-my-u7-story-hotel', 'Selamat petang, saya ada tempahan bilik.', 'Good afternoon, I have a room reservation.', 'Where is the speaker right now?', [
          { id: 'a', label: 'At a hotel reception desk' },
          { id: 'b', label: 'At a fruit stall' },
          { id: 'c', label: 'In a kitchen' },
          { id: 'd', label: 'On a bus' },
        ], 'a', 'At a hotel reception desk', '"Tempahan bilik" means "room reservation".', [
          { word: 'Selamat petang', meaning: 'Good afternoon' },
          { word: 'tempahan bilik', meaning: 'room reservation' },
        ]),
        gl('en-ms-u7-l3-ex2', 'meaning', 'Listen to the request.', 'ms-my-boleh-tolong-saya', 'Boleh tolong saya?', 'Can you help me?', 'What is the traveler asking for?', [
          { id: 'a', label: 'Help / assistance' },
          { id: 'b', label: 'A discount' },
          { id: 'c', label: 'Lunch' },
          { id: 'd', label: 'Water' },
        ], 'a', 'Help / assistance', '"Boleh tolong saya?" politely asks for help.', [{ word: 'tolong', meaning: 'help' }]),
        gl('en-ms-u7-l3-ex3', 'meaning', 'Listen to the transport question.', 'ms-my-bila-bertolak', 'Bila bas bertolak?', 'When does the bus depart?', 'What does the traveler want to know?', [
          { id: 'a', label: 'The bus departure time' },
          { id: 'b', label: 'The ticket price' },
          { id: 'c', label: 'The hotel address' },
          { id: 'd', label: 'The driver name' },
        ], 'a', 'The bus departure time', '"Bila" = when, "bertolak" = depart.', [{ word: 'bertolak', meaning: 'depart' }]),
        gl('en-ms-u7-l3-ex4', 'independent', 'Listen first, then answer.', 'ms-my-tumpang-tanya-lrt', 'Maaf, tumpang tanya, di mana stesen LRT?', 'Excuse me, may I ask, where is the LRT station?', 'What is the traveler looking for?', [
          { id: 'a', label: 'The LRT station' },
          { id: 'b', label: 'The bedroom' },
          { id: 'c', label: 'A fruit shop' },
          { id: 'd', label: 'A friend' },
        ], 'a', 'The LRT station', '"Di mana stesen LRT?" asks where the LRT train station is.', [{ word: 'stesen LRT', meaning: 'LRT station' }]),
        dc('en-ms-u7-l3-ex5', 'The hotel receptionist hands you your key card and says "Ini kunci bilik anda."', 'Resepsionis', 'Ini kunci bilik anda. Sila berehat.', 'Here is your room key. Please rest well.', [
          { id: 'a', label: 'Terima kasih banyak!' },
          { id: 'b', label: 'Boleh kurang sikit?' },
          { id: 'c', label: 'Bukan saya.' },
          { id: 'd', label: 'Tiga biji epal.' },
        ], 'a', 'Terima kasih banyak!', '"Terima kasih banyak!" ("Thank you very much!") is warm and polite.'),
      ],
    }),
    makeLesson({
      id: 'en-ms-u7-l4',
      unitId: 'en-ms-unit-7',
      order: 4,
      title: 'Travel Mastery Challenge',
      subtitle: 'Penguasaan Unit 7',
      objective: 'Handle airport, hotel, and direction questions smoothly across Malaysia.',
      standardForm: 'Di mana pintu berlepas? Saya mahu ke Langkawi.',
      conversationalForm: 'Maaf, pintu berlepas di mana ya?',
      contextNote: 'Adding "ya" at the end of a polite question softens your tone naturally in Malaysia.',
      doNotOvergeneralize: 'Use "kunci bilik" (room key) and "pasport" (passport) when traveling.',
      culturalMicroNote: 'KLIA and KLIA2 connect Peninsular Malaysia with Langkawi, Penang, Sabah, and Sarawak.',
      reviewTags: ['mastery', 'travel', 'unit-7'],
      vocabulary: [
        v('vocab-en-ms-kunci-bilik', 'en-ms-u7-l4', 'Kunci bilik', 'Room key', 'Kunci bilik', ['Kunci bilik saya'], 'Ini kunci bilik saya.', 'This is my room key.', 'ms-my-kunci-bilik', 'Noun-first: "kunci" (key) + "bilik" (room).', ['travel', 'hotel']),
        v('vocab-en-ms-selamat-jalan', 'en-ms-u7-l4', 'Selamat jalan', 'Safe travels / Bon voyage', 'Selamat jalan.', ['Selamat jalan ya!'], 'Selamat jalan, jumpa lagi!', 'Safe travels, see you again!', 'ms-my-selamat-jalan', 'Said to the person who is leaving on a journey.', ['travel', 'polite']),
      ],
      exercises: [
        mcq('en-ms-u7-l4-ex1', 'What do you say to someone leaving on a trip?', [
          { id: 'a', label: 'Selamat jalan' },
          { id: 'b', label: 'Sila masuk' },
          { id: 'c', label: 'Boleh kurang sikit' },
          { id: 'd', label: 'Kemas bilik' },
        ], 'a', 'Selamat jalan', '"Selamat jalan" wishes someone safe travels.', { id: 'ms-my-selamat-jalan', text: 'Selamat jalan' }),
        fb('en-ms-u7-l4-ex2', 'Choose the right question word for "How much":', '', ' harga tiket ke Langkawi?', ['Berapa', 'Siapa', 'Bila', 'Apa'], 'Berapa', '"Berapa" asks "how much" or "how many".'),
        sb('en-ms-u7-l4-ex3', 'Build: "This is my room key."', ['Ini', 'kunci', 'bilik', 'saya'], ['dapur'], 'Ini kunci bilik saya', '"Kunci bilik saya" = my room key (noun-first order).', { id: 'ms-my-kunci-bilik', text: 'Kunci bilik' }),
        vr('en-ms-u7-l4-ex4', 'Type the Malay phrase for "Safe travels".', 'Safe travels', 'Selamat jalan', ['selamat jalan', 'Selamat jalan!'], '"Selamat jalan" is used whenever someone departs.'),
        tr('en-ms-u7-l4-ex5', 'Translate to Malay: "I have a room reservation."', 'Saya ada tempahan bilik', ['Saya ada tempahan bilik.', 'Saya ada booking bilik'], '"Tempahan bilik" is standard; "booking bilik" is common in everyday speech.'),
      ],
    }),
  ],
};

// ============================================================================
// UNIT 8 — Belajar & Bekerja (Study, Work & Time Markers without Conjugation)
// ============================================================================
const enMsUnit8: Unit = {
  id: 'en-ms-unit-8',
  courseId: 'en-to-ms',
  order: 8,
  stage: 'Everyday',
  title: 'Belajar & Bekerja',
  subtitle: 'Study, Work & Time Expressions',
  objectives: [
    'Talk about studies, workplaces, meetings, and daily schedules',
    'Master Malay time markers (sudah, sedang, akan) with zero verb conjugation',
    'Understand an office & campus schedule conversation',
  ],
  lessons: [
    makeLesson({
      id: 'en-ms-u8-l1',
      unitId: 'en-ms-unit-8',
      order: 1,
      title: 'Campus & Workplace Basics',
      subtitle: 'Di Pejabat & Universiti',
      objective: 'Talk about your job, studies, office, and meetings politely.',
      standardForm: 'Saya bekerja di pejabat dan ada mesyuarat.',
      conversationalForm: 'Saya kerja di pejabat, ada mesyuarat pagi ni.',
      contextNote: 'Use "bekerja" in formal introductions and "kerja" in everyday speech.',
      doNotOvergeneralize: 'Address older colleagues respectfully with "Encik", "Puan", "Abang", or "Kak".',
      culturalMicroNote: 'In Malaysia, colleagues often go for lunch ("makan tengah hari") together to build rapport.',
      reviewTags: ['work', 'study', 'unit-8'],
      vocabulary: [
        v('vocab-en-ms-pejabat', 'en-ms-u8-l1', 'Pejabat', 'Office', 'Pejabat', ['Di pejabat'], 'Saya bekerja di pejabat.', 'I work at the office.', 'ms-my-pejabat', 'Standard Malaysian word for office.', ['work']),
        v('vocab-en-ms-belajar-melayu', 'en-ms-u8-l1', 'Saya belajar bahasa Melayu', 'I am learning Malay', 'Saya belajar bahasa Melayu.', ['Saya belajar BM.'], 'Saya belajar bahasa Melayu setiap hari.', 'I study Malay every day.', 'ms-my-belajar-melayu', 'A phrase every Malaysian will love hearing from you!', ['study']),
        v('vocab-en-ms-mesyuarat', 'en-ms-u8-l1', 'Mesyuarat', 'Meeting', 'Mesyuarat', ['Ada mesyuarat'], 'Kami ada mesyuarat pukul sepuluh.', 'We have a meeting at ten o\'clock.', 'ms-my-mesyuarat', 'Standard Malaysian workplace word for meeting.', ['work']),
      ],
      exercises: [
        mcq('en-ms-u8-l1-ex1', 'What does "pejabat" mean?', [
          { id: 'a', label: 'Office' },
          { id: 'b', label: 'Kitchen' },
          { id: 'c', label: 'Market' },
          { id: 'd', label: 'Airport' },
        ], 'a', 'Office', '"Pejabat" means "office".', { id: 'ms-my-pejabat', text: 'Pejabat' }),
        mcq('en-ms-u8-l1-ex2', 'What does "mesyuarat" mean?', [
          { id: 'a', label: 'Meeting' },
          { id: 'b', label: 'Holiday' },
          { id: 'c', label: 'Breakfast' },
          { id: 'd', label: 'Ticket' },
        ], 'a', 'Meeting', '"Mesyuarat" means "meeting".', { id: 'ms-my-mesyuarat', text: 'Mesyuarat' }),
        sb('en-ms-u8-l1-ex3', 'Build: "I am learning Malay."', ['Saya', 'belajar', 'bahasa', 'Melayu'], ['pejabat'], 'Saya belajar bahasa Melayu', 'Subject ("Saya") + "belajar" (learn/study) + "bahasa Melayu".', { id: 'ms-my-belajar-melayu', text: 'Saya belajar bahasa Melayu' }),
        vr('en-ms-u8-l1-ex4', 'Type the Malay word for "office".', 'Office', 'Pejabat', ['pejabat'], '"Pejabat" means "office".'),
        tr('en-ms-u8-l1-ex5', 'Translate to Malay: "I am learning Malay."', 'Saya belajar bahasa Melayu', ['Saya belajar bahasa Melayu.', 'Saya sedang belajar bahasa Melayu'], 'Verb "belajar" stays the same without conjugation!'),
      ],
    }),
    makeLesson({
      id: 'en-ms-u8-l2',
      unitId: 'en-ms-unit-8',
      order: 2,
      lessonKind: 'grammar',
      title: 'Grammar: Time Markers (Sudah, Sedang, Akan)',
      subtitle: 'Masa Tanpa Konjugasi Kata Kerja',
      objective: 'Express past, ongoing, and future actions in Malay without changing the verb.',
      standardForm: 'Saya sudah makan. Saya sedang bekerja. Saya akan pergi.',
      conversationalForm: 'Saya dah makan. Saya tengah kerja. Saya akan pergi.',
      contextNote: 'Good news: Malay verbs NEVER conjugate for tense! Simply place "sudah" (already/past), "sedang" (in progress), or "akan" (will/future) right before the verb.',
      doNotOvergeneralize: 'In casual Malaysian speech, "sudah" → "dah" and "sedang" → "tengah".',
      culturalMicroNote: '"Dah makan?" ("Have you eaten yet?") is one of the warmest everyday greetings in Malaysia!',
      grammarConcept: {
        category: 'word-order',
        ruleTitle: 'Sudah (Past) · Sedang (Ongoing) · Akan (Future)',
        memoryRule: 'Keep the verb identical — only swap the time helper in front!',
        explanation: 'Instead of changing "work" into worked/working/will work, Malay keeps "bekerja" unchanged and places a single time marker before it.',
        examples: [
          { correct: 'Saya sudah makan.', translation: 'I already ate / have eaten.', why: 'Focus: ' + 'sudah' },
          { correct: 'Saya sedang bekerja.', translation: 'I am currently working.', why: 'Focus: ' + 'sedang' },
          { correct: 'Saya akan pergi esok.', translation: 'I will go tomorrow.', why: 'Focus: ' + 'akan' },
        ],
      },
      reviewTags: ['grammar', 'tense', 'time-markers', 'unit-8'],
      vocabulary: [
        v('vocab-en-ms-sudah-makan', 'en-ms-u8-l2', 'Saya sudah makan', 'I have already eaten', 'Saya sudah makan.', ['Saya dah makan.'], 'Terima kasih, saya sudah makan.', 'Thank you, I have already eaten.', 'ms-my-sudah-makan', '"Sudah" (casual "dah") marks completed action.', ['grammar', 'time']),
        v('vocab-en-ms-akan-pergi', 'en-ms-u8-l2', 'Saya akan pergi esok', 'I will go tomorrow', 'Saya akan pergi esok.', ['Saya pergi esok.'], 'Saya akan pergi ke pejabat esok.', 'I will go to the office tomorrow.', 'ms-my-akan-pergi', '"Akan" marks future action.', ['grammar', 'time']),
      ],
      exercises: [
        fb('en-ms-u8-l2-ex1', 'Express completed action ("already ate"):', 'Saya ', ' makan.', ['sudah', 'akan', 'bukan', 'mana'], 'sudah', '"Sudah" (everyday "dah") marks completed past action.'),
        fb('en-ms-u8-l2-ex2', 'Express action happening right now ("currently working"):', 'Dia ', ' bekerja di pejabat.', ['sedang', 'sudah', 'akan', 'bukan'], 'sedang', '"Sedang" (everyday "tengah") means "currently in progress".'),
        fb('en-ms-u8-l2-ex3', 'Express future action ("will go tomorrow"):', 'Kami ', ' pergi esok.', ['akan', 'sudah', 'sedang', 'bukan'], 'akan', '"Akan" marks future action without changing the verb "pergi".'),
        sb('en-ms-u8-l2-ex4', 'Build: "I have already eaten."', ['Saya', 'sudah', 'makan'], ['akan', 'pejabat'], 'Saya sudah makan', 'Subject + "sudah" + unchanged verb "makan".', { id: 'ms-my-sudah-makan', text: 'Saya sudah makan' }),
        tr('en-ms-u8-l2-ex5', 'Translate to Malay: "I will go tomorrow."', 'Saya akan pergi esok', ['Saya akan pergi esok.'], '"Akan" + unchanged verb "pergi" + "esok" (tomorrow).', undefined, { id: 'ms-my-akan-pergi', text: 'Saya akan pergi esok' }),
      ],
    }),
    makeLesson({
      id: 'en-ms-u8-l3',
      unitId: 'en-ms-unit-8',
      order: 3,
      lessonKind: 'listening',
      title: 'Listen & Learn: Busy Day at the Office',
      subtitle: 'Dengar & Belajar: Jadual Kerja',
      objective: 'Catch past, ongoing, and future time markers in a Malaysian workplace chat.',
      standardForm: 'Saya sudah makan. Sekarang saya sedang bekerja.',
      conversationalForm: 'Saya dah makan, esok akan pergi mesyuarat.',
      contextNote: 'Listen for "sudah", "sedang", and "akan" to know WHEN each action happens.',
      doNotOvergeneralize: 'Use Slow playback whenever you want to hear the time markers clearly.',
      culturalMicroNote: 'Workplaces in Malaysia blend formal Malay in meetings with friendly casual Malay at lunch.',
      reviewTags: ['listening', 'work', 'time', 'unit-8'],
      vocabulary: [
        v('vocab-en-ms-u8-story', 'en-ms-u8-l3', 'Saya sedang bekerja di pejabat.', 'I am working at the office.', 'Saya sedang bekerja di pejabat.', ['Saya tengah kerja di pejabat.'], 'Saya sedang bekerja di pejabat.', 'I am working at the office.', 'ms-my-u8-story-pejabat', 'Shows ongoing action with "sedang".', ['listening', 'work']),
      ],
      exercises: [
        gl('en-ms-u8-l3-ex1', 'read-along', 'Listen and read along.', 'ms-my-u8-story-pejabat', 'Saya sedang bekerja di pejabat.', 'I am working at the office.', 'When is the speaker working?', [
          { id: 'a', label: 'Right now (in progress)' },
          { id: 'b', label: 'Yesterday' },
          { id: 'c', label: 'Next week' },
          { id: 'd', label: 'Never' },
        ], 'a', 'Right now (in progress)', '"Sedang" tells you the action is happening right now.', [
          { word: 'sedang', meaning: 'currently (in progress)' },
          { word: 'bekerja', meaning: 'work' },
          { word: 'pejabat', meaning: 'office' },
        ]),
        gl('en-ms-u8-l3-ex2', 'meaning', 'Listen to the time marker.', 'ms-my-sudah-makan', 'Saya sudah makan', 'I have already eaten', 'Has the speaker eaten yet?', [
          { id: 'a', label: 'Yes, already eaten' },
          { id: 'b', label: 'No, will eat tomorrow' },
          { id: 'c', label: 'Currently cooking' },
          { id: 'd', label: 'Does not like food' },
        ], 'a', 'Yes, already eaten', '"Sudah" marks completed action.', [{ word: 'sudah', meaning: 'already' }]),
        gl('en-ms-u8-l3-ex3', 'meaning', 'Listen to the plan.', 'ms-my-akan-pergi', 'Saya akan pergi esok', 'I will go tomorrow', 'When will the speaker go?', [
          { id: 'a', label: 'Tomorrow' },
          { id: 'b', label: 'Yesterday' },
          { id: 'c', label: 'Last year' },
          { id: 'd', label: 'Right now' },
        ], 'a', 'Tomorrow', '"Akan" = will, "esok" = tomorrow.', [{ word: 'esok', meaning: 'tomorrow' }]),
        gl('en-ms-u8-l3-ex4', 'independent', 'Listen first, then answer.', 'ms-my-belajar-melayu', 'Saya belajar bahasa Melayu', 'I am learning Malay', 'What is the speaker studying?', [
          { id: 'a', label: 'Malay' },
          { id: 'b', label: 'Cooking' },
          { id: 'c', label: 'Driving' },
          { id: 'd', label: 'Shopping' },
        ], 'a', 'Malay', '"Belajar bahasa Melayu" means learning Malay.', [{ word: 'belajar', meaning: 'learn / study' }]),
        dc('en-ms-u8-l3-ex5', 'A colleague asks "Dah makan?" at 1 PM and you already had lunch.', 'Farah', 'Dah makan?', 'Have you eaten yet?', [
          { id: 'a', label: 'Sudah, terima kasih!' },
          { id: 'b', label: 'Bukan saya.' },
          { id: 'c', label: 'Selamat jalan.' },
          { id: 'd', label: 'Di mana dapur?' },
        ], 'a', 'Sudah, terima kasih!', '"Sudah, terima kasih!" is the classic warm Malaysian reply.'),
      ],
    }),
    makeLesson({
      id: 'en-ms-u8-l4',
      unitId: 'en-ms-unit-8',
      order: 4,
      title: 'Study & Work Mastery',
      subtitle: 'Penguasaan Unit 8',
      objective: 'Combine workplace vocabulary and time markers naturally.',
      standardForm: 'Saya sedang belajar dan akan bekerja di Kuala Lumpur.',
      conversationalForm: 'Saya tengah belajar, esok ada mesyuarat.',
      contextNote: 'Mix past ("sudah"), present ("sedang"), and future ("akan") seamlessly in one sentence.',
      doNotOvergeneralize: 'Remember: Malay verbs never add "-ed" or "-ing".',
      culturalMicroNote: 'Putrajaya and Cyberjaya are Malaysia\'s administrative and tech hubs.',
      reviewTags: ['mastery', 'work', 'study', 'unit-8'],
      vocabulary: [
        v('vocab-en-ms-guru', 'en-ms-u8-l4', 'Guru', 'Teacher', 'Guru / Cikgu', ['Cikgu'], 'Cikgu saya sangat baik.', 'My teacher is very kind.', 'ms-my-guru', '"Cikgu" is the warm Malaysian way to address any teacher.', ['study', 'occupations']),
        v('vocab-en-ms-sibuk', 'en-ms-u8-l4', 'Sibuk', 'Busy', 'Sibuk', ['Sibuk sikit'], 'Hari ini saya sangat sibuk.', 'Today I am very busy.', 'ms-my-sibuk', 'Useful at both work and university.', ['work', 'adjectives']),
      ],
      exercises: [
        mcq('en-ms-u8-l4-ex1', 'What does "sibuk" mean?', [
          { id: 'a', label: 'Busy' },
          { id: 'b', label: 'Clean' },
          { id: 'c', label: 'Friendly' },
          { id: 'd', label: 'Cheap' },
        ], 'a', 'Busy', '"Sibuk" means "busy".', { id: 'ms-my-sibuk', text: 'Sibuk' }),
        fb('en-ms-u8-l4-ex2', 'Choose the future time marker:', 'Esok kami ', ' ada mesyuarat.', ['akan', 'sudah', 'bukan', 'di'], 'akan', '"Akan" expresses future action.'),
        sb('en-ms-u8-l4-ex3', 'Build: "Today I am very busy."', ['Hari', 'ini', 'saya', 'sangat', 'sibuk'], ['murah'], 'Hari ini saya sangat sibuk', '"Hari ini" (today) + "saya" + "sangat sibuk" (very busy).'),
        vr('en-ms-u8-l4-ex4', 'Type the Malay word for "teacher".', 'Teacher', 'Guru', ['guru', 'Cikgu', 'cikgu'], 'Both "guru" (standard) and "cikgu" (everyday address) mean teacher.', { id: 'ms-my-guru', text: 'Guru' }),
        tr('en-ms-u8-l4-ex5', 'Translate to Malay: "I am working at the office."', 'Saya sedang bekerja di pejabat', ['Saya sedang bekerja di pejabat.', 'Saya tengah kerja di pejabat', 'Saya bekerja di pejabat'], 'Use "sedang" (or casual "tengah") for ongoing work.'),
      ],
    }),
  ],
};

// ============================================================================
// UNIT 9 — Budaya & Perayaan (Malaysian Culture, Festivals & Prefixes/Plurals)
// ============================================================================
const enMsUnit9: Unit = {
  id: 'en-ms-unit-9',
  courseId: 'en-to-ms',
  order: 9,
  stage: 'Everyday',
  title: 'Budaya & Perayaan',
  subtitle: 'Culture, Celebrations & Word Building',
  objectives: [
    'Use warm Malaysian festival greetings and visiting etiquette',
    'Understand Malay plurals (reduplication) and basic ber- / meN- prefixes',
    'Follow a Malaysian Rumah Terbuka (Open House) story in Listen & Learn',
  ],
  lessons: [
    makeLesson({
      id: 'en-ms-u9-l1',
      unitId: 'en-ms-unit-9',
      order: 1,
      title: 'Festivals & Malaysian Etiquette',
      subtitle: 'Perayaan & Adab Malaysia',
      objective: 'Offer heartfelt festival wishes and polite hospitality phrases.',
      standardForm: 'Selamat Hari Raya! Jemput makan.',
      conversationalForm: 'Selamat Hari Raya! Jemputlah makan.',
      contextNote: '"Jemput makan" ("Please enjoy the food / help yourself") is heard at every Malaysian gathering.',
      doNotOvergeneralize: 'Never use your left hand when handing food or gifts — use your right hand respectfully.',
      culturalMicroNote: 'Malaysia\'s multicultural calendar celebrates Hari Raya, Chinese New Year, Deepavali, Kaamatan, Gawai, and Christmas together.',
      reviewTags: ['culture', 'festivals', 'unit-9'],
      vocabulary: [
        v('vocab-en-ms-selamat-hari-raya', 'en-ms-u9-l1', 'Selamat Hari Raya', 'Happy Hari Raya (Eid)', 'Selamat Hari Raya Aidilfitri.', ['Selamat Hari Raya!'], 'Selamat Hari Raya, maaf zahir dan batin!', 'Happy Hari Raya, forgive any wrongdoings!', 'ms-my-selamat-hari-raya', 'Malaysia\'s iconic festive greeting.', ['culture', 'festivals']),
        v('vocab-en-ms-jemput-makan', 'en-ms-u9-l1', 'Jemput makan', 'Please eat / Help yourself', 'Sila makan. / Jemput makan.', ['Jemputlah makan!'], 'Jemput makan, nasi lemak ini sedap.', 'Please help yourself, this nasi lemak is delicious.', 'ms-my-jemput-makan', 'Warm host invitation at meals and open houses.', ['culture', 'food']),
      ],
      exercises: [
        mcq('en-ms-u9-l1-ex1', 'What does "Jemput makan" mean when a host offers you food?', [
          { id: 'a', label: 'Please eat / Help yourself' },
          { id: 'b', label: 'Please leave now' },
          { id: 'c', label: 'I am already full' },
          { id: 'd', label: 'How much is the bill?' },
        ], 'a', 'Please eat / Help yourself', '"Jemput makan" warmly invites guests to start eating.', { id: 'ms-my-jemput-makan', text: 'Jemput makan' }),
        mcq('en-ms-u9-l1-ex2', 'Which greeting celebrates Hari Raya in Malaysia?', [
          { id: 'a', label: 'Selamat Hari Raya' },
          { id: 'b', label: 'Selamat jalan' },
          { id: 'c', label: 'Boleh kurang sikit' },
          { id: 'd', label: 'Kemas bilik' },
        ], 'a', 'Selamat Hari Raya', '"Selamat Hari Raya" is the joyful Eid greeting across Malaysia.', { id: 'ms-my-selamat-hari-raya', text: 'Selamat Hari Raya' }),
        sb('en-ms-u9-l1-ex3', 'Build: "Please help yourself, this food is delicious."', ['Jemput', 'makan', 'makanan', 'ini', 'sedap'], ['sibuk'], 'Jemput makan makanan ini sedap', 'Invitation ("Jemput makan") + noun-first description ("makanan ini sedap").'),
        vr('en-ms-u9-l1-ex4', 'Type the warm Malay invitation meaning "Please help yourself to food".', 'Please eat / Help yourself', 'Jemput makan', ['jemput makan', 'Jemput makan!', 'Sila makan'], '"Jemput makan" is used at every Malaysian open house.'),
        tr('en-ms-u9-l1-ex5', 'Translate to Malay: "Happy Hari Raya."', 'Selamat Hari Raya', ['Selamat Hari Raya!', 'Selamat Hari Raya.'], 'Simple, joyful, and warmly welcomed across Malaysia.'),
      ],
    }),
    makeLesson({
      id: 'en-ms-u9-l2',
      unitId: 'en-ms-unit-9',
      order: 2,
      lessonKind: 'grammar',
      title: 'Grammar: Plurals, Reduplication & Prefixes',
      subtitle: 'Kata Ganda & Imbuhan Asas (ber-, meN-)',
      objective: 'Recognize Malay plural reduplication (kawan-kawan) and common ber- / meN- verb prefixes.',
      standardForm: 'Kawan-kawan saya sedang berbual dan memasak.',
      conversationalForm: 'Kawan-kawan saya tengah borak dan masak.',
      contextNote: 'Repeating a noun makes it clearly plural ("kawan-kawan" = friends), EXCEPT when you already gave a number ("dua orang kawan", never "dua kawan-kawan"!).',
      doNotOvergeneralize: 'Never double a noun after a number or "banyak" — say "tiga buku", not "tiga buku-buku".',
      culturalMicroNote: 'Recognizing root words inside prefixes ("ber-jalan" → jalan, "me-masak" → masak) unlocks hundreds of Malay words instantly!',
      grammarConcept: {
        category: 'word-order',
        ruleTitle: 'Reduplication Plurals & ber- / meN- Prefixes',
        memoryRule: 'kawan-kawan = friends (no number) · ber- = state/intransitive · meN- = active action',
        explanation: 'Double a noun to show general plurality ("kawan-kawan", "rumah-rumah"), but drop the doubling whenever a number is present. Prefixes "ber-" (berjalan = walk) and "meN-" (memasak = cook) build standard verbs from simple roots.',
        examples: [
          { correct: 'Kawan-kawan saya ramah.', translation: 'My friends are friendly.', why: 'Focus: ' + 'Kawan-kawan' },
          { correct: 'Kami berjalan di taman.', translation: 'We walk in the park.', why: 'Focus: ' + 'berjalan' },
          { correct: 'Ibu memasak rendang.', translation: 'Mum cooks rendang.', why: 'Focus: ' + 'memasak' },
        ],
      },
      reviewTags: ['grammar', 'plurals', 'prefixes', 'unit-9'],
      vocabulary: [
        v('vocab-en-ms-kawan-kawan', 'en-ms-u9-l2', 'Kawan-kawan', 'Friends (plural)', 'Kawan-kawan', ['Kawan-kawan saya'], 'Kawan-kawan saya datang ke rumah terbuka.', 'My friends came to the open house.', 'ms-my-kawan-kawan', 'Reduplication shows plural when no number is stated.', ['grammar', 'plurals']),
      ],
      exercises: [
        mcq('en-ms-u9-l2-ex1', 'Which phrase correctly means "three books" in Malay?', [
          { id: 'a', label: 'Tiga buku' },
          { id: 'b', label: 'Tiga buku-buku' },
          { id: 'c', label: 'Buku tiga-tiga' },
          { id: 'd', label: 'Bukan tiga buku-buku' },
        ], 'a', 'Tiga buku', 'Do not double the noun when a number is already given!'),
        fb('en-ms-u9-l2-ex2', 'Choose the plural form (no number given):', '', ' saya sangat ramah.', ['Kawan-kawan', 'Kawan', 'Tiga kawan-kawan', 'Bukan'], 'Kawan-kawan', 'Without a number, reduplication ("Kawan-kawan") expresses "friends".', ),
        fb('en-ms-u9-l2-ex3', 'Choose the standard active verb from root "masak" (cook):', 'Ibu sedang ', ' rendang di dapur.', ['memasak', 'bermasak', 'masakan', 'kawan'], 'memasak', 'Prefix "me-" + "masak" = "memasak" (actively cooking something).'),
        sb('en-ms-u9-l2-ex4', 'Build: "My friends are friendly."', ['Kawan-kawan', 'saya', 'ramah'], ['dua', 'sibuk'], 'Kawan-kawan saya ramah', 'Plural noun ("Kawan-kawan") + "saya" + adjective ("ramah").', { id: 'ms-my-kawan-kawan', text: 'Kawan-kawan' }),
        tr('en-ms-u9-l2-ex5', 'Translate to Malay: "Friends." (general plural)', 'Kawan-kawan', ['kawan-kawan'], 'Reduplicating "kawan" forms general plural "kawan-kawan".'),
      ],
    }),
    makeLesson({
      id: 'en-ms-u9-l3',
      unitId: 'en-ms-unit-9',
      order: 3,
      lessonKind: 'listening',
      title: 'Listen & Learn: Rumah Terbuka (Open House)',
      subtitle: 'Dengar & Belajar: Rumah Terbuka Malaysia',
      objective: 'Enjoy a festive Malaysian Open House story with traditional dishes and warm greetings.',
      standardForm: 'Selamat Hari Raya! Jemput makan bersama kawan-kawan.',
      conversationalForm: 'Selamat Hari Raya! Jemput makan, semua sedap!',
      contextNote: 'Listen for festive greetings, plurals, and hospitality invitations.',
      doNotOvergeneralize: 'Toggle Slow anytime to practice natural festive intonation.',
      culturalMicroNote: 'At a Malaysian Rumah Terbuka, neighbours and friends of all backgrounds are warmly invited to feast together.',
      reviewTags: ['listening', 'culture', 'story', 'unit-9'],
      vocabulary: [
        v('vocab-en-ms-u9-story', 'en-ms-u9-l3', 'Selamat Hari Raya! Jemput makan.', 'Happy Hari Raya! Please help yourself to food.', 'Selamat Hari Raya! Jemput makan.', ['Selamat Hari Raya! Jemputlah makan.'], 'Selamat Hari Raya! Jemput makan.', 'Happy Hari Raya! Please help yourself to food.', 'ms-my-u9-story-raya', 'Classic Malaysian Open House greeting.', ['listening', 'culture']),
      ],
      exercises: [
        gl('en-ms-u9-l3-ex1', 'read-along', 'Listen and read along.', 'ms-my-u9-story-raya', 'Selamat Hari Raya! Jemput makan.', 'Happy Hari Raya! Please help yourself to food.', 'What occasion is being celebrated?', [
          { id: 'a', label: 'Hari Raya Open House' },
          { id: 'b', label: 'Airport check-in' },
          { id: 'c', label: 'Office meeting' },
          { id: 'd', label: 'Buying a bus ticket' },
        ], 'a', 'Hari Raya Open House', '"Selamat Hari Raya! Jemput makan." welcomes guests to a festive meal.', [
          { word: 'Selamat Hari Raya', meaning: 'Happy Hari Raya' },
          { word: 'Jemput makan', meaning: 'Please eat / help yourself' },
        ]),
        gl('en-ms-u9-l3-ex2', 'meaning', 'Listen to the plural word.', 'ms-my-kawan-kawan', 'Kawan-kawan', 'Friends', 'Does this refer to one friend or multiple friends?', [
          { id: 'a', label: 'Multiple friends' },
          { id: 'b', label: 'One house' },
          { id: 'c', label: 'Three apples' },
          { id: 'd', label: 'One office' },
        ], 'a', 'Multiple friends', 'Reduplication ("kawan-kawan") means multiple friends.', [{ word: 'kawan-kawan', meaning: 'friends' }]),
        gl('en-ms-u9-l3-ex3', 'meaning', 'Listen to the host.', 'ms-my-sila-masuk', 'Sila masuk', 'Please come in', 'What is the host inviting you to do?', [
          { id: 'a', label: 'Come inside' },
          { id: 'b', label: 'Pay the bill' },
          { id: 'c', label: 'Take the bus' },
          { id: 'd', label: 'Tidy the room' },
        ], 'a', 'Come inside', '"Sila masuk" means "Please come in."', [{ word: 'Sila masuk', meaning: 'Please come in' }]),
        gl('en-ms-u9-l3-ex4', 'independent', 'Listen first, then answer.', 'ms-my-sedap-pedas', 'Sedap dan pedas', 'Delicious and spicy', 'How does the guest describe the rendang?', [
          { id: 'a', label: 'Delicious and spicy' },
          { id: 'b', label: 'Cold and cheap' },
          { id: 'c', label: 'Big and clean' },
          { id: 'd', label: 'Tired and busy' },
        ], 'a', 'Delicious and spicy', '"Sedap" = delicious, "pedas" = spicy.', [{ word: 'sedap', meaning: 'delicious' }]),
        dc('en-ms-u9-l3-ex5', 'Your Malaysian neighbour invites you in for Hari Raya food!', 'Pak Cik', 'Selamat Hari Raya! Jemput makan.', 'Happy Hari Raya! Please help yourself.', [
          { id: 'a', label: 'Selamat Hari Raya! Terima kasih, sedap sangat!' },
          { id: 'b', label: 'Bila bas bertolak?' },
          { id: 'c', label: 'Saya ada tempahan bilik.' },
          { id: 'd', label: 'Boleh kurang sikit?' },
        ], 'a', 'Selamat Hari Raya! Terima kasih, sedap sangat!', 'Returning the greeting and thanking the host is warm Malaysian etiquette.'),
      ],
    }),
    makeLesson({
      id: 'en-ms-u9-l4',
      unitId: 'en-ms-unit-9',
      order: 4,
      title: 'Culture & Etiquette Mastery',
      subtitle: 'Penguasaan Unit 9',
      objective: 'Apply Malaysian hospitality, plurals, and prefixes with cultural confidence.',
      standardForm: 'Terima kasih atas jemputan ini.',
      conversationalForm: 'Terima kasih jemput kami datang!',
      contextNote: 'Remember "kami" (we, excluding the host) when thanking a host on behalf of your group!',
      doNotOvergeneralize: 'Use "kita" when including the listener, and "kami" when excluding the listener.',
      culturalMicroNote: 'Saying "Terima kasih jemput kami" when leaving an Open House leaves a wonderful impression.',
      reviewTags: ['mastery', 'culture', 'unit-9'],
      vocabulary: [
        v('vocab-en-ms-rumah-terbuka', 'en-ms-u9-l4', 'Rumah terbuka', 'Open house', 'Rumah terbuka', ['Pergi rumah terbuka'], 'Kami pergi ke rumah terbuka kawan.', 'We went to a friend\'s open house.', 'ms-my-rumah-terbuka', 'Beloved Malaysian festive hospitality tradition.', ['culture', 'festivals']),
        v('vocab-en-ms-tahniah', 'en-ms-u9-l4', 'Tahniah!', 'Congratulations!', 'Tahniah!', ['Tahniah ya!'], 'Tahniah atas kejayaan anda!', 'Congratulations on your success!', 'ms-my-tahniah', 'Used for graduations, weddings, and achievements.', ['culture', 'polite']),
      ],
      exercises: [
        mcq('en-ms-u9-l4-ex1', 'What does "Rumah terbuka" mean in Malaysian culture?', [
          { id: 'a', label: 'Festive open house' },
          { id: 'b', label: 'Train station' },
          { id: 'c', label: 'Hotel lobby' },
          { id: 'd', label: 'Office meeting' },
        ], 'a', 'Festive open house', '"Rumah terbuka" is Malaysia\'s famous festive open-house tradition.', { id: 'ms-my-rumah-terbuka', text: 'Rumah terbuka' }),
        fb('en-ms-u9-l4-ex2', 'Choose the right "we" (excluding the host):', 'Terima kasih jemput ', ' datang!', ['kami', 'kita', 'mereka', 'bukan'], 'kami', 'Use "kami" because the host is not part of the visiting group.'),
        sb('en-ms-u9-l4-ex3', 'Build: "We went to an open house."', ['Kami', 'pergi', 'ke', 'rumah', 'terbuka'], ['pejabat'], 'Kami pergi ke rumah terbuka', 'Subject + "pergi ke" + "rumah terbuka".'),
        vr('en-ms-u9-l4-ex4', 'Type the Malay word for "Congratulations!".', 'Congratulations!', 'Tahniah', ['Tahniah!', 'tahniah', 'tahniah!'], '"Tahniah!" means "Congratulations!".', { id: 'ms-my-tahniah', text: 'Tahniah!' }),
        tr('en-ms-u9-l4-ex5', 'Translate to Malay: "Open house."', 'Rumah terbuka', ['Rumah terbuka.'], 'Noun ("rumah") + adjective ("terbuka" = open).'),
      ],
    }),
  ],
};

// ============================================================================
// UNIT 10 — Boleh Bercakap! (Cumulative Fluency, Particles & Graduation)
// ============================================================================
const enMsUnit10: Unit = {
  id: 'en-ms-unit-10',
  courseId: 'en-to-ms',
  order: 10,
  stage: 'Everyday',
  title: 'Boleh Bercakap!',
  subtitle: 'Everyday Fluency & Course Mastery',
  objectives: [
    'Use authentic Malaysian discourse particles (lah, kan, pun) naturally',
    'Combine Units 1–9 in realistic, full-day Malaysian conversations',
    'Earn your Mount Kinabalu Summit Graduation Passport Stamp',
  ],
  lessons: [
    makeLesson({
      id: 'en-ms-u10-l1',
      unitId: 'en-ms-unit-10',
      order: 1,
      title: 'Natural Malaysian Particles (Lah, Kan, Pun)',
      subtitle: 'Partikel Santai Malaysia',
      lessonKind: 'grammar',
      objective: 'Understand how "lah", "kan", and "pun" add warmth, agreement, and nuance in everyday Malay.',
      standardForm: 'Tidak mengapa. Makanan ini juga sedap.',
      conversationalForm: 'Tak apalah! Makanan ini sedap, kan? Saya pun suka.',
      contextNote: '"Lah" softens a phrase ("Tak apalah" = it\'s really fine); "kan" seeks friendly agreement ("Sedap, kan?" = delicious, right?); "pun" means "also / too" ("Saya pun" = me too).',
      doNotOvergeneralize: 'Keep "lah" and "kan" for warm everyday speech — omit them in formal essays or official speeches.',
      culturalMicroNote: 'Using "Tak apalah" or "Saya pun suka!" gently makes your Malay sound unmistakably Malaysian.',
      grammarConcept: {
        category: 'word-order',
        ruleTitle: 'Everyday Warmth: lah · kan · pun',
        memoryRule: 'lah = warm/soft · kan = right? · pun = also/too',
        explanation: 'Malaysian conversational particles add emotion and friendliness without changing core grammar. Always pair them with natural everyday phrases.',
        examples: [
          { correct: 'Tak apalah.', translation: 'It is totally fine, don\'t worry.', why: 'Focus: lah' },
          { correct: 'Sedap, kan?', translation: 'Delicious, right?', why: 'Focus: ' + 'kan' },
          { correct: 'Saya pun suka!', translation: 'I like it too!', why: 'Focus: ' + 'pun' },
        ],
      },
      reviewTags: ['grammar', 'particles', 'conversational', 'unit-10'],
      vocabulary: [
        v('vocab-en-ms-tak-apalah', 'en-ms-u10-l1', 'Tak apalah', 'It is totally fine / Never mind', 'Tidak mengapa.', ['Tak apalah.'], 'Tak apalah, kita cuba lagi.', 'It\'s totally fine, let\'s try again.', 'ms-my-tak-apalah', 'Warmer, gentler everyday version of "tak apa".', ['particles', 'conversational'], 'conversational'),
        v('vocab-en-ms-saya-pun-suka', 'en-ms-u10-l1', 'Saya pun suka', 'I like it too', 'Saya juga suka.', ['Saya pun suka!'], 'Awak suka teh tarik? Saya pun suka!', 'You like teh tarik? I like it too!', 'ms-my-saya-pun-suka', '"Pun" = also/too in everyday speech; "juga" is formal.', ['particles', 'conversational'], 'conversational'),
      ],
      exercises: [
        mcq('en-ms-u10-l1-ex1', 'What does "pun" mean in "Saya pun suka"?', [
          { id: 'a', label: 'Also / too' },
          { id: 'b', label: 'Not' },
          { id: 'c', label: 'Where' },
          { id: 'd', label: 'Expensive' },
        ], 'a', 'Also / too', '"Saya pun suka" means "I like it too".', { id: 'ms-my-saya-pun-suka', text: 'Saya pun suka' }),
        fb('en-ms-u10-l1-ex2', 'Add the friendly particle meaning "right?" to seek agreement:', 'Nasi lemak ini sedap, ', '?', ['kan', 'di', 'ke', 'bukan'], 'kan', '"Kan?" at the end of a statement means "right?" / "isn\'t it?".'),
        fb('en-ms-u10-l1-ex3', 'Soften "Tak apa" warmly in everyday speech:', 'Tak apa', ', jangan risau.', ['lah', 'bukan', 'mana', 'bila'], 'lah', '"Tak apalah" gently reassures someone ("it\'s totally fine").'),
        sb('en-ms-u10-l1-ex4', 'Build: "I like it too."', ['Saya', 'pun', 'suka'], ['bukan', 'sibuk'], 'Saya pun suka', 'Pronoun + "pun" (too) + "suka" (like).'),
        tr('en-ms-u10-l1-ex5', 'Translate to everyday Malay: "It is totally fine."', 'Tak apalah', ['Tak apalah.', 'Tak apa', 'Tidak mengapa'], '"Tak apalah" is warm, natural Malaysian reassurance.', undefined, { id: 'ms-my-tak-apalah', text: 'Tak apalah' }),
      ],
    }),
    makeLesson({
      id: 'en-ms-u10-l2',
      unitId: 'en-ms-unit-10',
      order: 2,
      title: 'Real-Life Day in Malaysia',
      subtitle: 'Sehari di Malaysia',
      objective: 'Navigate morning coffee, transport, shopping, and dinner smoothly in Malay.',
      standardForm: 'Saya mahu bercakap bahasa Melayu setiap hari.',
      conversationalForm: 'Saya boleh bercakap bahasa Melayu sekarang!',
      contextNote: 'Combine "boleh" (can) + "bercakap" (speak) to celebrate your progress!',
      doNotOvergeneralize: 'Don\'t worry about perfection — Malaysians deeply appreciate anyone trying to speak Malay.',
      culturalMicroNote: '"Boleh!" ("Can!" / "You can do it!") is Malaysia\'s favorite encouraging word.',
      reviewTags: ['fluency', 'cumulative', 'unit-10'],
      vocabulary: [
        v('vocab-en-ms-boleh-bercakap', 'en-ms-u10-l2', 'Saya boleh bercakap bahasa Melayu', 'I can speak Malay', 'Saya boleh bercakap bahasa Melayu.', ['Saya boleh cakap Melayu sikit!'], 'Sekarang saya boleh bercakap bahasa Melayu.', 'Now I can speak Malay.', 'ms-my-boleh-bercakap', 'Use "cakap" casually or "bercakap" formally.', ['fluency']),
        v('vocab-en-ms-ya-boleh-u10', 'en-ms-u10-l2', 'Ya, boleh!', 'Yes, can / Sure!', 'Ya, boleh.', ['Boleh!'], 'Boleh tolong saya? Ya, boleh!', 'Can you help me? Yes, sure!', 'ms-my-ya-boleh', '"Boleh!" is Malaysia\'s favorite encouraging word.', ['fluency']),
      ],
      exercises: [
        mcq('en-ms-u10-l2-ex1', 'What does "Saya boleh bercakap bahasa Melayu" mean?', [
          { id: 'a', label: 'I can speak Malay' },
          { id: 'b', label: 'I work at an office' },
          { id: 'c', label: 'I have a room booking' },
          { id: 'd', label: 'I am very tired' },
        ], 'a', 'I can speak Malay', '"Boleh" = can, "bercakap" = speak.', { id: 'ms-my-boleh-bercakap', text: 'Saya boleh bercakap bahasa Melayu' }),
        fb('en-ms-u10-l2-ex2', 'Cumulative check — choose the right negation for a verb:', 'Saya ', ' faham, boleh ulang?', ['tidak', 'bukan', 'mana', 'bila'], 'tidak', '"Faham" (understand) is a verb, so use "tidak" or "tak".'),
        fb('en-ms-u10-l2-ex3', 'Cumulative check — choose the right classifier for friends:', 'Saya jumpa dua ', ' kawan di KL.', ['orang', 'biji', 'buah', 'ekor'], 'orang', 'People always take the classifier "orang".'),
        sb('en-ms-u10-l2-ex4', 'Build: "I can speak Malay."', ['Saya', 'boleh', 'bercakap', 'bahasa', 'Melayu'], ['bukan'], 'Saya boleh bercakap bahasa Melayu', 'Subject + "boleh" (can) + "bercakap" (speak) + "bahasa Melayu".'),
        tr('en-ms-u10-l2-ex5', 'Translate to Malay: "I can speak Malay."', 'Saya boleh bercakap bahasa Melayu', ['Saya boleh bercakap bahasa Melayu.', 'Saya boleh cakap bahasa Melayu', 'Saya boleh cakap Melayu'], 'Both standard "bercakap" and conversational "cakap" are great!'),
      ],
    }),
    makeLesson({
      id: 'en-ms-u10-l3',
      unitId: 'en-ms-unit-10',
      order: 3,
      lessonKind: 'listening',
      title: 'Listen & Learn: Graduation Story in Sabah',
      subtitle: 'Dengar & Belajar: Cerita di Sabah',
      objective: 'Test full beginner listening comprehension across travel, food, and friendship.',
      standardForm: 'Tahniah! Sekarang anda boleh bercakap bahasa Melayu.',
      conversationalForm: 'Hebatlah! Jom kita raikan di Sabah!',
      contextNote: 'Notice how every sentence reuses grammar and vocabulary from Units 1–10!',
      doNotOvergeneralize: 'Try listening once at normal speed before checking the translation.',
      culturalMicroNote: 'Mount Kinabalu in Sabah is Southeast Asia\'s highest peak — the summit of your beginner journey!',
      reviewTags: ['listening', 'story', 'cumulative', 'unit-10'],
      vocabulary: [
        v('vocab-en-ms-u10-story', 'en-ms-u10-l3', 'Tahniah! Anda boleh bercakap bahasa Melayu.', 'Congratulations! You can speak Malay.', 'Tahniah! Anda boleh bercakap bahasa Melayu.', ['Tahniah! Awak dah boleh cakap Melayu!'], 'Tahniah! Anda boleh bercakap bahasa Melayu.', 'Congratulations! You can speak Malay.', 'ms-my-u10-story-tahniah', 'Graduation celebration phrase.', ['listening', 'graduation']),
      ],
      exercises: [
        gl('en-ms-u10-l3-ex1', 'independent', 'Listen first, then answer.', 'ms-my-u10-story-tahniah', 'Tahniah! Anda boleh bercakap bahasa Melayu.', 'Congratulations! You can speak Malay.', 'Why is the speaker congratulating you?', [
          { id: 'a', label: 'You can now speak Malay' },
          { id: 'b', label: 'You found a room key' },
          { id: 'c', label: 'You bought three apples' },
          { id: 'd', label: 'You are going to an office' },
        ], 'a', 'You can now speak Malay', '"Tahniah!" = Congratulations, "boleh bercakap bahasa Melayu" = can speak Malay.', [
          { word: 'Tahniah', meaning: 'Congratulations' },
          { word: 'boleh bercakap', meaning: 'can speak' },
        ]),
        gl('en-ms-u10-l3-ex2', 'independent', 'Listen to the reassurance.', 'ms-my-tak-apalah', 'Tak apalah', 'It is totally fine', 'What tone does "Tak apalah" convey?', [
          { id: 'a', label: 'Warm reassurance ("it\'s totally fine")' },
          { id: 'b', label: 'Asking for the bill' },
          { id: 'c', label: 'Urgent warning' },
          { id: 'd', label: 'Asking when a bus leaves' },
        ], 'a', 'Warm reassurance ("it\'s totally fine")', '"Lah" softens "tak apa" warmly.', [{ word: 'Tak apalah', meaning: 'It is totally fine' }]),
        gl('en-ms-u10-l3-ex3', 'meaning', 'Listen to the agreement.', 'ms-my-saya-pun-suka', 'Saya pun suka', 'I like it too', 'What does the speaker mean?', [
          { id: 'a', label: 'I like it too' },
          { id: 'b', label: 'I do not like it' },
          { id: 'c', label: 'I am tired' },
          { id: 'd', label: 'Not me' },
        ], 'a', 'I like it too', '"Pun" = also/too.', [{ word: 'pun', meaning: 'also / too' }]),
        gl('en-ms-u10-l3-ex4', 'meaning', 'Listen to the farewell.', 'ms-my-selamat-jalan', 'Selamat jalan', 'Safe travels', 'When do you use this phrase?', [
          { id: 'a', label: 'When someone is leaving on a journey' },
          { id: 'b', label: 'When inviting someone into your home' },
          { id: 'c', label: 'When asking for a discount' },
          { id: 'd', label: 'When ordering coffee' },
        ], 'a', 'When someone is leaving on a journey', '"Selamat jalan" wishes safe travels.', [{ word: 'Selamat jalan', meaning: 'Safe travels' }]),
        dc('en-ms-u10-l3-ex5', 'A Malaysian friend smiles and says "Wah, bahasa Melayu awak sangat bagus!"', 'Zainab', 'Wah, bahasa Melayu awak sangat bagus!', 'Wow, your Malay is very good!', [
          { id: 'a', label: 'Terima kasih! Saya masih belajar.' },
          { id: 'b', label: 'Bukan saya.' },
          { id: 'c', label: 'Berapa semua?' },
          { id: 'd', label: 'Bila bas bertolak?' },
        ], 'a', 'Terima kasih! Saya masih belajar.', 'Thanking them warmly and saying "Saya masih belajar" ("I\'m still learning") is humble and authentic!'),
      ],
    }),
    makeLesson({
      id: 'en-ms-u10-l4',
      unitId: 'en-ms-unit-10',
      order: 4,
      title: 'Kinabalu Beginner Graduation Challenge',
      subtitle: 'Cabaran Graduasi Boleh Bercakap!',
      objective: 'Prove your cumulative mastery across all 10 Malay units to earn the Kinabalu Summit stamp!',
      standardForm: 'Tahniah! Saya sudah selesai sepuluh unit bahasa Melayu.',
      conversationalForm: 'Syabas! Saya dah boleh bercakap bahasa Melayu!',
      contextNote: 'Every exercise in this finale tests a core skill from Units 1–10.',
      doNotOvergeneralize: 'Keep reviewing daily with Spaced Repetition and Speaking practice to stay sharp!',
      culturalMicroNote: 'Syabas dan tahniah! You have completed the 10-unit LearnMalayLah beginner foundation!',
      reviewTags: ['graduation', 'mastery', 'cumulative', 'unit-10'],
      vocabulary: [
        v('vocab-en-ms-masih-belajar', 'en-ms-u10-l4', 'Saya masih belajar', 'I am still learning', 'Saya masih belajar bahasa Melayu.', ['Saya masih belajar.'], 'Terima kasih, saya masih belajar.', 'Thank you, I am still learning.', 'ms-my-masih-belajar', 'Humble, beloved phrase when locals compliment your Malay.', ['fluency', 'polite']),
        v('vocab-en-ms-tahniah-hebat-u10', 'en-ms-u10-l4', 'Tahniah, hebat!', 'Congratulations, awesome!', 'Tahniah, hebat!', ['Syabas!'], 'Tahniah, hebat! Anda sudah tamat sepuluh unit.', 'Congratulations, awesome! You finished ten units.', 'ms-my-tahniah-hebat', 'Warm celebratory Malay phrase.', ['graduation']),
      ],
      exercises: [
        fb('en-ms-u10-l4-ex1', 'Unit 6 & 8 Mastery — choose the past time marker:', 'Saya ', ' belajar sepuluh unit!', ['sudah', 'akan', 'bukan', 'mana'], 'sudah', '"Sudah" marks completed achievement ("I have finished learning ten units!").'),
        fb('en-ms-u10-l4-ex2', 'Unit 6 Mastery — negate the noun "guru":', 'Saya ', ' guru, saya pelajar.', ['bukan', 'tidak', 'tak', 'sudah'], 'bukan', '"Guru" is a noun, so use "bukan".'),
        sb('en-ms-u10-l4-ex3', 'Build: "I am still learning."', ['Saya', 'masih', 'belajar'], ['sibuk', 'bukan'], 'Saya masih belajar', '"Masih" means "still" — "Saya masih belajar."', { id: 'ms-my-masih-belajar', text: 'Saya masih belajar' }),
        vr('en-ms-u10-l4-ex4', 'Type the Malay phrase for "I am still learning".', 'I am still learning', 'Saya masih belajar', ['saya masih belajar', 'Saya masih belajar.'], 'Humble and natural in every Malaysian conversation.'),
        tr('en-ms-u10-l4-ex5', 'Final translation: "Thank you, I can speak Malay!"', 'Terima kasih, saya boleh bercakap bahasa Melayu', ['Terima kasih, saya boleh bercakap bahasa Melayu!', 'Terima kasih, saya boleh cakap bahasa Melayu', 'Terima kasih, saya boleh cakap Melayu'], 'Syabas! You combined Units 1–10 seamlessly!'),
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

function enrichChapter1Units(units: Unit[]): Unit[] {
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

    const l5Id = `en-ms-u${u}-l5`;
    const l6Id = `en-ms-u${u}-l6`;

    const l5: Lesson = {
      id: l5Id,
      courseId: 'en-to-ms',
      unitId: unit.id,
      order: 5,
      lessonKind: 'standard',
      title: `${unit.title}: Everyday Sentences`,
      subtitle: 'Apply vocabulary & grammar in complete Malay sentences',
      estimatedMinutes: 4,
      objective: `Use "${vA.lemma}", "${vB.lemma}", and "${vC.lemma}" in natural everyday sentences.`,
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
          `Which Malay sentence expresses "${vA.exampleTranslation}"?`,
          [
            { id: 'a', label: vA.exampleSentence },
            { id: 'b', label: vB.exampleSentence },
            { id: 'c', label: vC.exampleSentence },
          ],
          'a',
          vA.exampleSentence,
          `"${vA.exampleSentence}" translates to "${vA.exampleTranslation}".`,
          { id: vA.audioId, text: vA.audioText },
        ),
        mcq(
          `${l5Id}-ex2`,
          `Which Malay sentence expresses "${vB.exampleTranslation}"?`,
          [
            { id: 'a', label: vA.exampleSentence },
            { id: 'b', label: vB.exampleSentence },
            { id: 'c', label: vC.exampleSentence },
          ],
          'b',
          vB.exampleSentence,
          `"${vB.exampleSentence}" translates to "${vB.exampleTranslation}".`,
          { id: vB.audioId, text: vB.audioText },
        ),
        {
          id: `${l5Id}-ex3`,
          type: 'word-match',
          prompt: `Match each Unit ${u} phrase with its meaning:`,
          pairs: [
            { id: 'p1', left: vA.lemma, right: vA.meaning },
            { id: 'p2', left: vB.lemma, right: vB.meaning },
            { id: 'p3', left: vC.lemma, right: vC.meaning },
          ],
          standardAnswer: `${vA.lemma}=${vA.meaning}`,
          acceptedVariants: [],
          explanation: 'Connecting phrases to meanings builds quick reading recognition.',
          register: 'both',
          sourceNotes: `Chapter 1 Unit ${u} Applied Sentences`,
          reviewStatus: 'REVIEW_REQUIRED',
        },
        vr(
          `${l5Id}-ex4`,
          `Recall the Malay phrase for "${vB.meaning}":`,
          vB.meaning,
          vB.lemma,
          [vB.lemma.toLowerCase(), vB.standardForm, ...vB.conversationalForms],
          `"${vB.lemma}" means "${vB.meaning}".`,
          { id: vB.audioId, text: vB.audioText },
        ),
        tr(
          `${l5Id}-ex5`,
          `Write in Malay: "${vA.exampleTranslation}"`,
          vA.exampleSentence,
          [vA.exampleSentence, vA.exampleSentence.replace(/[.?!]$/, '')],
          `"${vA.exampleSentence}" is natural everyday Malay.`,
          undefined,
          { id: vA.audioId, text: vA.audioText },
        ),
      ],
    };

    const l6: Lesson = {
      id: l6Id,
      courseId: 'en-to-ms',
      unitId: unit.id,
      order: 6,
      lessonKind: 'standard',
      title: `${unit.title}: Cumulative Review`,
      subtitle: 'Strengthen active recall before moving on',
      estimatedMinutes: 4,
      objective: `Review and produce Unit ${u} phrases confidently with reduced hints.`,
      status: 'playable',
      registerFocus: l2.registerFocus,
      culturalMicroNote: l3.culturalMicroNote,
      reviewTags: ['chapter-1', `unit-${u}`, 'cumulative-review'],
      reviewStatus: 'REVIEW_REQUIRED',
      vocabulary: [{ ...vC, id: `${vC.id}-ch1-r`, lessonId: l6Id }, { ...vA, id: `${vA.id}-ch1-r2`, lessonId: l6Id }],
      exercises: [
        mcq(
          `${l6Id}-ex1`,
          `Which Malay sentence expresses "${vC.exampleTranslation}"?`,
          [
            { id: 'a', label: vB.exampleSentence },
            { id: 'b', label: vA.exampleSentence },
            { id: 'c', label: vC.exampleSentence },
          ],
          'c',
          vC.exampleSentence,
          `"${vC.exampleSentence}" translates to "${vC.exampleTranslation}".`,
          { id: vC.audioId, text: vC.audioText },
        ),
        vr(
          `${l6Id}-ex2`,
          `From memory — Malay for "${vA.meaning}":`,
          vA.meaning,
          vA.lemma,
          [vA.lemma.toLowerCase(), vA.standardForm, ...vA.conversationalForms],
          `"${vA.lemma}" means "${vA.meaning}".`,
          { id: vA.audioId, text: vA.audioText },
        ),
        vr(
          `${l6Id}-ex3`,
          `From memory — Malay for "${vC.meaning}":`,
          vC.meaning,
          vC.lemma,
          [vC.lemma.toLowerCase(), vC.standardForm, ...vC.conversationalForms],
          `"${vC.lemma}" means "${vC.meaning}".`,
          { id: vC.audioId, text: vC.audioText },
        ),
        tr(
          `${l6Id}-ex4`,
          `Write in Malay: "${vB.exampleTranslation}"`,
          vB.exampleSentence,
          [vB.exampleSentence, vB.exampleSentence.replace(/[.?!]$/, '')],
          `"${vB.exampleSentence}" expresses "${vB.exampleTranslation}".`,
          undefined,
          { id: vB.audioId, text: vB.audioText },
        ),
        tr(
          `${l6Id}-ex5`,
          `Write in Malay: "${vC.exampleTranslation}"`,
          vC.exampleSentence,
          [vC.exampleSentence, vC.exampleSentence.replace(/[.?!]$/, '')],
          `"${vC.exampleSentence}" expresses "${vC.exampleTranslation}".`,
          undefined,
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

export const enMsUnits4To10: Unit[] = ensureUnitAudio(
  enrichChapter1Units([
    enMsUnit4,
    enMsUnit5,
    enMsUnit6,
    enMsUnit7,
    enMsUnit8,
    enMsUnit9,
    enMsUnit10,
  ]),
);
