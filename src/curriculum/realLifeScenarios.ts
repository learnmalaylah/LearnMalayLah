/**
 * Interactive Real-Life Practice Conversation Scenarios (Phase 2).
 *
 * 12 independently authored, branching conversational scenarios:
 *  - 6 for English -> Malaysian Malay (en-to-ms)
 *  - 6 for Malay -> English (ms-to-en)
 *
 * Guardrails:
 *  - Authentic Malaysian Malay (ms-MY, DBP + natural everyday speech) only; zero Indonesian comparisons.
 *  - Every scenario carries `reviewStatus: 'REVIEW_REQUIRED'` pending native educator review.
 *  - Reuses verified static pre-generated MP3s (`audioId` from STATIC_AUDIO_MANIFEST) — AED 0.
 *  - Supports meaningful branching (`nextNodeId`), choice/typing/listening/optional speaking turns.
 */

import type { CourseDirection, ReviewStatus } from './types';

export type RealLifeCharacterId =
  | 'abang-mamak'
  | 'mak-cik-pasar'
  | 'pemandu-lokal'
  | 'penyambut-hotel'
  | 'rakan-baru'
  | 'petugas-bantuan';

export type RealLifeThemeId =
  | 'mamak'
  | 'market'
  | 'directions'
  | 'hotel'
  | 'meeting'
  | 'assistance';

export interface RealLifeOption {
  id: string;
  label: string;
  translation: string;
  registerNote?: string;
  isNatural: boolean;
  feedback: string;
  nextNodeId: string;
}

export interface RealLifeTurn {
  id: string;
  kind: 'choice' | 'typing' | 'listening' | 'speaking-optional';
  speakerName: string;
  speakerLine: string;
  speakerTranslation: string;
  speakerAudioId?: string;
  audioLang: 'ms-MY' | 'en-US';
  prompt: string;
  registerHint?: string;
  options?: RealLifeOption[];
  /** For typing or optional speaking turns */
  expectedPhrase?: string;
  expectedTranslation?: string;
  acceptedVariants?: string[];
  targetAudioId?: string;
  nextNodeId?: string;
  isTerminal?: boolean;
}

export interface RealLifeScenario {
  id: string;
  courseId: CourseDirection;
  theme: RealLifeThemeId;
  title: string;
  subtitle: string;
  locationLabel: string;
  characterId: RealLifeCharacterId;
  characterName: string;
  characterRole: string;
  estimatedMinutes: number;
  guestAccessible: boolean;
  reviewStatus: ReviewStatus;
  startNodeId: string;
  culturalTakeaway: string;
  nodes: Record<string, RealLifeTurn>;
}

export const REAL_LIFE_SCENARIOS: RealLifeScenario[] = [
  // =========================================================================
  // EN -> MS (6 Scenarios — Authentic Malaysian Malay)
  // =========================================================================
  {
    id: 'en-ms-scenario-mamak',
    courseId: 'en-to-ms',
    theme: 'mamak',
    title: 'Ordering at a Mamak Restaurant',
    subtitle: 'Order Roti Canai, Teh Tarik, choose dine-in or bungkus, and ask for the bill.',
    locationLabel: 'Restoran Mamak · Kuala Lumpur',
    characterId: 'abang-mamak',
    characterName: 'Abang Farid',
    characterRole: 'Mamak Server',
    estimatedMinutes: 3,
    guestAccessible: true,
    reviewStatus: 'REVIEW_REQUIRED',
    startNodeId: 'n1',
    culturalTakeaway:
      'In Malaysia, "bungkus" means takeaway and "kurang manis" (less sweet) is a handy everyday phrase for drinks.',
    nodes: {
      n1: {
        id: 'n1',
        kind: 'choice',
        speakerName: 'Abang Farid',
        speakerLine: 'Selamat datang! Nak makan apa hari ini?',
        speakerTranslation: 'Welcome! What would you like to eat today?',
        speakerAudioId: 'ms-my-listen-roti-canai-teh-tarik',
        audioLang: 'ms-MY',
        prompt: 'Choose how you want to order your meal:',
        registerHint: 'Everyday Malaysian speech uses "nak" (want) comfortably at a mamak.',
        options: [
          {
            id: 'opt-roti',
            label: 'Saya nak roti canai satu dan teh tarik kurang manis.',
            translation: 'I would like one roti canai and one less-sweet teh tarik.',
            registerNote: 'Everyday · Polite',
            isNatural: true,
            feedback: 'Mantap! Natural Malaysian ordering with "kurang manis".',
            nextNodeId: 'n2-roti',
          },
          {
            id: 'opt-nasi',
            label: 'Saya mahu nasi lemak satu, bungkus ya.',
            translation: 'I would like one nasi lemak, for takeaway please.',
            registerNote: 'Standard · Friendly',
            isNatural: true,
            feedback: 'Bagus! "Bungkus" is the authentic Malaysian word for takeaway.',
            nextNodeId: 'n2-nasi',
          },
          {
            id: 'opt-wrong',
            label: 'Saya tak tahu berapa kiri.',
            translation: 'I do not know how much left.',
            isNatural: false,
            feedback: 'That does not order food — try using "Saya nak..." followed by the dish.',
            nextNodeId: 'n2-roti',
          },
        ],
      },
      'n2-roti': {
        id: 'n2-roti',
        kind: 'listening',
        speakerName: 'Abang Farid',
        speakerLine: 'Boleh! Roti canai satu, teh tarik kurang manis. Makan sini atau bungkus?',
        speakerTranslation: 'Sure! One roti canai, less-sweet teh tarik. Eating here or takeaway?',
        speakerAudioId: 'ms-my-listen-nasi-lemak-bungkus',
        audioLang: 'ms-MY',
        prompt: 'Abang Farid asks if you are eating here or taking away. How do you reply?',
        options: [
          {
            id: 'opt-sini',
            label: 'Makan sini, terima kasih.',
            translation: 'Eating here, thank you.',
            isNatural: true,
            feedback: 'Spot on! Short, warm, and natural.',
            nextNodeId: 'n3-pay',
          },
          {
            id: 'opt-bungkus',
            label: 'Bungkus ya, terima kasih.',
            translation: 'Takeaway please, thank you.',
            isNatural: true,
            feedback: 'Great! Adding "ya" softens your request politely.',
            nextNodeId: 'n3-pay',
          },
        ],
      },
      'n2-nasi': {
        id: 'n2-nasi',
        kind: 'choice',
        speakerName: 'Abang Farid',
        speakerLine: 'Nasi lemak bungkus! Nak sambal lebih atau biasa?',
        speakerTranslation: 'Takeaway nasi lemak! Would you like extra sambal or regular?',
        speakerAudioId: 'ms-my-boleh',
        audioLang: 'ms-MY',
        prompt: 'Tell Abang Farid your sambal preference:',
        options: [
          {
            id: 'opt-biasa',
            label: 'Biasa sahaja, terima kasih.',
            translation: 'Regular only, thank you.',
            isNatural: true,
            feedback: 'Hebat! "Biasa sahaja" is clear and polite.',
            nextNodeId: 'n3-pay',
          },
          {
            id: 'opt-lebih',
            label: 'Sambal lebih, saya suka pedas!',
            translation: 'Extra sambal, I like spicy!',
            isNatural: true,
            feedback: 'Terbaik! Locals love hearing that.',
            nextNodeId: 'n3-pay',
          },
        ],
      },
      'n3-pay': {
        id: 'n3-pay',
        kind: 'typing',
        speakerName: 'Abang Farid',
        speakerLine: 'Ini pesanan anda. Ada apa-apa lagi?',
        speakerTranslation: 'Here is your order. Anything else?',
        speakerAudioId: 'ms-my-berapa-semua',
        audioLang: 'ms-MY',
        prompt: 'Ask for the total bill in Malay ("How much is everything?"):',
        expectedPhrase: 'Berapa semua?',
        expectedTranslation: 'How much is everything?',
        acceptedVariants: ['Berapa semua', 'Berapa semuanya', 'Berapa semua ya', 'Boleh kira'],
        targetAudioId: 'ms-my-berapa-semua',
        nextNodeId: 'n4-speak',
      },
      'n4-speak': {
        id: 'n4-speak',
        kind: 'speaking-optional',
        speakerName: 'Abang Farid',
        speakerLine: 'Semuanya dua puluh ringgit. Terima kasih banyak!',
        speakerTranslation: 'Everything is twenty ringgit. Thank you very much!',
        speakerAudioId: 'ms-my-dua-puluh-ringgit',
        audioLang: 'ms-MY',
        prompt: 'Say thank you warmly in Malay (or type/skip anytime):',
        expectedPhrase: 'Terima kasih.',
        expectedTranslation: 'Thank you.',
        acceptedVariants: ['Terima kasih', 'Terima kasih banyak', 'Sama-sama'],
        targetAudioId: 'ms-my-khabar-baik-terima-kasih',
        isTerminal: true,
      },
    },
  },
  {
    id: 'en-ms-scenario-market',
    courseId: 'en-to-ms',
    theme: 'market',
    title: 'Shopping at a Pasar Malam',
    subtitle: 'Ask prices, politely negotiate, and pay smoothly at a Malaysian night market.',
    locationLabel: 'Pasar Malam · Penang',
    characterId: 'mak-cik-pasar',
    characterName: 'Mak Cik Siti',
    characterRole: 'Market Stall Owner',
    estimatedMinutes: 3,
    guestAccessible: false,
    reviewStatus: 'REVIEW_REQUIRED',
    startNodeId: 'n1',
    culturalTakeaway:
      'Addressing an older vendor warmly as "Mak Cik" (Auntie) or "Pak Cik" (Uncle) shows genuine Malaysian respect.',
    nodes: {
      n1: {
        id: 'n1',
        kind: 'choice',
        speakerName: 'Mak Cik Siti',
        speakerLine: 'Jemput tengok! Buah segar dan baju batik ada sini.',
        speakerTranslation: 'Feel free to look! Fresh fruit and batik shirts are here.',
        speakerAudioId: 'ms-my-listen-berapa-harga-baju',
        audioLang: 'ms-MY',
        prompt: 'Ask Mak Cik Siti how much an item costs:',
        options: [
          {
            id: 'opt-harga',
            label: 'Mak Cik, berapa harga ini?',
            translation: 'Auntie, how much is this?',
            registerNote: 'Warm · Polite',
            isNatural: true,
            feedback: 'Syabas! Calling her "Mak Cik" makes the chat immediately friendly.',
            nextNodeId: 'n2-bargain',
          },
          {
            id: 'opt-std',
            label: 'Maaf, berapakah harga baju ini?',
            translation: 'Excuse me, how much is this shirt?',
            registerNote: 'Standard · Formal',
            isNatural: true,
            feedback: 'Very polite standard Malay!',
            nextNodeId: 'n2-bargain',
          },
          {
            id: 'opt-miss',
            label: 'Saya nak tidur sini.',
            translation: 'I want to sleep here.',
            isNatural: false,
            feedback: 'Use "Berapa harga ini?" to ask the price.',
            nextNodeId: 'n2-bargain',
          },
        ],
      },
      'n2-bargain': {
        id: 'n2-bargain',
        kind: 'choice',
        speakerName: 'Mak Cik Siti',
        speakerLine: 'Ini dua puluh ringgit sahaja.',
        speakerTranslation: 'This is only twenty ringgit.',
        speakerAudioId: 'ms-my-dua-puluh-ringgit',
        audioLang: 'ms-MY',
        prompt: 'Decide whether to politely ask for a small discount or buy right away:',
        options: [
          {
            id: 'opt-kurang',
            label: 'Boleh kurang sikit, Mak Cik?',
            translation: 'Can you lower it a little, Auntie?',
            isNatural: true,
            feedback: 'Classic Malaysian night-market politeness!',
            nextNodeId: 'n3-deal',
          },
          {
            id: 'opt-buy',
            label: 'Baik, saya ambil satu ini.',
            translation: 'Okay, I will take this one.',
            isNatural: true,
            feedback: 'Clear and confident!',
            nextNodeId: 'n3-pay',
          },
        ],
      },
      'n3-deal': {
        id: 'n3-deal',
        kind: 'typing',
        speakerName: 'Mak Cik Siti',
        speakerLine: 'Untuk awak, lapan belas ringgit boleh!',
        speakerTranslation: 'For you, eighteen ringgit is fine!',
        speakerAudioId: 'ms-my-boleh-kurang-sikit',
        audioLang: 'ms-MY',
        prompt: 'Ask if you can pay by card ("Can I pay by card?"):',
        expectedPhrase: 'Boleh bayar kad?',
        expectedTranslation: 'Can I pay by card?',
        acceptedVariants: ['Boleh bayar kad', 'Boleh bayar guna kad', 'Boleh bayar dengan kad'],
        targetAudioId: 'ms-my-boleh-bayar-kad',
        isTerminal: true,
      },
      'n3-pay': {
        id: 'n3-pay',
        kind: 'typing',
        speakerName: 'Mak Cik Siti',
        speakerLine: 'Terima kasih! Nak bayar tunai atau kad?',
        speakerTranslation: 'Thank you! Would you like to pay by cash or card?',
        speakerAudioId: 'ms-my-boleh-bayar-kad',
        audioLang: 'ms-MY',
        prompt: 'Ask if you can pay by card in Malay:',
        expectedPhrase: 'Boleh bayar kad?',
        expectedTranslation: 'Can I pay by card?',
        acceptedVariants: ['Boleh bayar kad', 'Boleh bayar guna kad'],
        targetAudioId: 'ms-my-boleh-bayar-kad',
        isTerminal: true,
      },
    },
  },
  {
    id: 'en-ms-scenario-directions',
    courseId: 'en-to-ms',
    theme: 'directions',
    title: 'Asking for Directions',
    subtitle: 'Find the nearest LRT station and confirm left/right turns politely.',
    locationLabel: 'Bukit Bintang · Kuala Lumpur',
    characterId: 'pemandu-lokal',
    characterName: 'Encik Hafiz',
    characterRole: 'Friendly Local',
    estimatedMinutes: 3,
    guestAccessible: false,
    reviewStatus: 'REVIEW_REQUIRED',
    startNodeId: 'n1',
    culturalTakeaway:
      'Starting with "Maaf" (Excuse me) before asking for directions is always appreciated across Malaysia.',
    nodes: {
      n1: {
        id: 'n1',
        kind: 'choice',
        speakerName: 'Encik Hafiz',
        speakerLine: 'Ya, ada apa yang boleh saya bantu?',
        speakerTranslation: 'Yes, is there anything I can help with?',
        speakerAudioId: 'ms-my-boleh-bantu-saya',
        audioLang: 'ms-MY',
        prompt: 'Politely ask where the LRT station is:',
        options: [
          {
            id: 'opt-lrt',
            label: 'Maaf, di mana stesen LRT?',
            translation: 'Excuse me, where is the LRT station?',
            isNatural: true,
            feedback: 'Clear and polite! "Di mana..." is essential for directions.',
            nextNodeId: 'n2-turns',
          },
          {
            id: 'opt-far',
            label: 'Maaf, stesen LRT jauh dari sini?',
            translation: 'Excuse me, is the LRT station far from here?',
            isNatural: true,
            feedback: 'Great natural question!',
            nextNodeId: 'n2-turns',
          },
        ],
      },
      'n2-turns': {
        id: 'n2-turns',
        kind: 'listening',
        speakerName: 'Encik Hafiz',
        speakerLine: 'Jalan terus, kemudian belok kiri di lampu isyarat.',
        speakerTranslation: 'Go straight, then turn left at the traffic light.',
        speakerAudioId: 'ms-my-kiri-kanan',
        audioLang: 'ms-MY',
        prompt: 'Which direction did Encik Hafiz tell you to turn?',
        options: [
          {
            id: 'opt-left',
            label: 'Belok kiri (Turn left)',
            translation: 'Turn left',
            isNatural: true,
            feedback: 'Betul! "Kiri" = left, "kanan" = right.',
            nextNodeId: 'n3-confirm',
          },
          {
            id: 'opt-right',
            label: 'Belok kanan (Turn right)',
            translation: 'Turn right',
            isNatural: false,
            feedback: 'Careful! "Kiri" is left and "kanan" is right.',
            nextNodeId: 'n3-confirm',
          },
        ],
      },
      'n3-confirm': {
        id: 'n3-confirm',
        kind: 'typing',
        speakerName: 'Encik Hafiz',
        speakerLine: 'Dekat sahaja, lima minit berjalan kaki.',
        speakerTranslation: 'It is very close, five minutes on foot.',
        speakerAudioId: 'ms-my-boleh',
        audioLang: 'ms-MY',
        prompt: 'Type "Can you help me?" in Malay for future practice:',
        expectedPhrase: 'Boleh bantu saya?',
        expectedTranslation: 'Can you help me?',
        acceptedVariants: ['Boleh bantu saya', 'Boleh tolong saya', 'Boleh tolong saya?'],
        targetAudioId: 'ms-my-boleh-bantu-saya',
        isTerminal: true,
      },
    },
  },
  {
    id: 'en-ms-scenario-hotel',
    courseId: 'en-to-ms',
    theme: 'hotel',
    title: 'Checking into a Hotel',
    subtitle: 'Confirm your reservation, ask for your room key, and check breakfast time.',
    locationLabel: 'Hotel Warisan · Melaka',
    characterId: 'penyambut-hotel',
    characterName: 'Puan Aina',
    characterRole: 'Front Desk Receptionist',
    estimatedMinutes: 3,
    guestAccessible: false,
    reviewStatus: 'REVIEW_REQUIRED',
    startNodeId: 'n1',
    culturalTakeaway:
      'In hotels and offices, standard polite Malay ("Saya ada tempahan", "Puan/Encik") feels polished and respectful.',
    nodes: {
      n1: {
        id: 'n1',
        kind: 'choice',
        speakerName: 'Puan Aina',
        speakerLine: 'Selamat petang! Selamat datang ke Hotel Warisan.',
        speakerTranslation: 'Good afternoon! Welcome to Heritage Hotel.',
        speakerAudioId: 'ms-my-kunci-bilik',
        audioLang: 'ms-MY',
        prompt: 'Tell Puan Aina you are checking in:',
        options: [
          {
            id: 'opt-res',
            label: 'Selamat petang, saya mahu daftar masuk.',
            translation: 'Good afternoon, I would like to check in.',
            registerNote: 'Standard · Polite',
            isNatural: true,
            feedback: 'Excellent! "Daftar masuk" means check-in.',
            nextNodeId: 'n2-room',
          },
          {
            id: 'opt-key',
            label: 'Hai, saya ada tempahan bilik hari ini.',
            translation: 'Hi, I have a room reservation today.',
            isNatural: true,
            feedback: 'Very clear and natural!',
            nextNodeId: 'n2-room',
          },
        ],
      },
      'n2-room': {
        id: 'n2-room',
        kind: 'typing',
        speakerName: 'Puan Aina',
        speakerLine: 'Baik, bilik anda sudah sedia di tingkat tiga.',
        speakerTranslation: 'Great, your room is ready on the third floor.',
        speakerAudioId: 'ms-my-kunci-bilik',
        audioLang: 'ms-MY',
        prompt: 'Type "room key" in Malay:',
        expectedPhrase: 'kunci bilik',
        expectedTranslation: 'room key',
        acceptedVariants: ['kunci bilik saya', 'kunci bilik ini'],
        targetAudioId: 'ms-my-kunci-bilik',
        nextNodeId: 'n3-final',
      },
      'n3-final': {
        id: 'n3-final',
        kind: 'choice',
        speakerName: 'Puan Aina',
        speakerLine: 'Ini kunci bilik anda. Sarapan bermula pukul tujuh pagi.',
        speakerTranslation: 'Here is your room key. Breakfast starts at seven in the morning.',
        speakerAudioId: 'ms-my-kemas-bilik',
        audioLang: 'ms-MY',
        prompt: 'Choose a polite closing reply:',
        options: [
          {
            id: 'opt-ty',
            label: 'Terima kasih banyak, Puan.',
            translation: 'Thank you very much, Ma’am.',
            isNatural: true,
            feedback: 'Warm and respectful Malaysian etiquette!',
            nextNodeId: 'done',
          },
          {
            id: 'opt-card',
            label: 'Boleh bayar kad sekarang?',
            translation: 'Can I pay by card now?',
            isNatural: true,
            feedback: 'Practical and clear!',
            nextNodeId: 'done',
          },
        ],
        isTerminal: true,
      },
    },
  },
  {
    id: 'en-ms-scenario-meeting',
    courseId: 'en-to-ms',
    theme: 'meeting',
    title: 'Meeting Someone for the First Time',
    subtitle: 'Greet warmly, introduce your name, and ask how they are doing.',
    locationLabel: 'Taman KLCC · Kuala Lumpur',
    characterId: 'rakan-baru',
    characterName: 'Amir',
    characterRole: 'New Malaysian Friend',
    estimatedMinutes: 2,
    guestAccessible: true,
    reviewStatus: 'REVIEW_REQUIRED',
    startNodeId: 'n1',
    culturalTakeaway:
      'Asking "Apa khabar?" ("How are you?") and replying "Khabar baik" ("I am well") is the classic warm Malaysian opener.',
    nodes: {
      n1: {
        id: 'n1',
        kind: 'listening',
        speakerName: 'Amir',
        speakerLine: 'Selamat pagi! Nama saya Amir. Apa khabar?',
        speakerTranslation: 'Good morning! My name is Amir. How are you?',
        speakerAudioId: 'ms-my-nama-saya-amir',
        audioLang: 'ms-MY',
        prompt: 'How do you reply warmly to Amir?',
        options: [
          {
            id: 'opt-baik',
            label: 'Khabar baik, terima kasih! Awak pula?',
            translation: 'I am well, thank you! And you?',
            isNatural: true,
            feedback: 'Bagus! Returning the question keeps the conversation flowing.',
            nextNodeId: 'n2-speak',
          },
          {
            id: 'opt-formal',
            label: 'Selamat pagi, khabar baik.',
            translation: 'Good morning, I am well.',
            isNatural: true,
            feedback: 'Polite and clear!',
            nextNodeId: 'n2-speak',
          },
        ],
      },
      'n2-speak': {
        id: 'n2-speak',
        kind: 'speaking-optional',
        speakerName: 'Amir',
        speakerLine: 'Saya pun baik! Gembira berjumpa dengan awak.',
        speakerTranslation: 'I am well too! Happy to meet you.',
        speakerAudioId: 'ms-my-apa-khabar-khabar-baik',
        audioLang: 'ms-MY',
        prompt: 'Practise saying "I am well, thank you" in Malay (or type/skip):',
        expectedPhrase: 'Khabar baik, terima kasih.',
        expectedTranslation: 'I am well, thank you.',
        acceptedVariants: ['Khabar baik terima kasih', 'Khabar baik'],
        targetAudioId: 'ms-my-khabar-baik-terima-kasih',
        isTerminal: true,
      },
    },
  },
  {
    id: 'en-ms-scenario-assistance',
    courseId: 'en-to-ms',
    theme: 'assistance',
    title: 'Asking for Everyday Assistance',
    subtitle: 'Politely ask for help, request an item exchange, or ask someone to speak slowly.',
    locationLabel: 'Kedai Serbaneka · Shah Alam',
    characterId: 'petugas-bantuan',
    characterName: 'Daniel',
    characterRole: 'Shop Assistant',
    estimatedMinutes: 3,
    guestAccessible: false,
    reviewStatus: 'REVIEW_REQUIRED',
    startNodeId: 'n1',
    culturalTakeaway:
      'Using "Boleh tolong saya?" or "Boleh bantu saya?" is polite everywhere — "tolong" is everyday, "bantu" is slightly more formal.',
    nodes: {
      n1: {
        id: 'n1',
        kind: 'choice',
        speakerName: 'Daniel',
        speakerLine: 'Hai, ada apa yang saya boleh tolong?',
        speakerTranslation: 'Hi, is there anything I can help with?',
        speakerAudioId: 'ms-my-listen-maaf-boleh-bantu',
        audioLang: 'ms-MY',
        prompt: 'Choose what you need help with:',
        options: [
          {
            id: 'opt-exchange',
            label: 'Maaf, boleh tukar ini?',
            translation: 'Excuse me, can I exchange this?',
            isNatural: true,
            feedback: 'Clear and polite! "Tukar" means exchange/swap.',
            nextNodeId: 'n2-follow',
          },
          {
            id: 'opt-help',
            label: 'Boleh tolong saya cari barang ini?',
            translation: 'Can you help me find this item?',
            isNatural: true,
            feedback: 'Very natural everyday Malaysian Malay!',
            nextNodeId: 'n2-follow',
          },
        ],
      },
      'n2-follow': {
        id: 'n2-follow',
        kind: 'typing',
        speakerName: 'Daniel',
        speakerLine: 'Boleh, saya tunjukkan sekarang.',
        speakerTranslation: 'Sure, I will show you right now.',
        speakerAudioId: 'ms-my-boleh-tukar-ini',
        audioLang: 'ms-MY',
        prompt: 'Type "Can you help me?" in Malay:',
        expectedPhrase: 'Boleh tolong saya?',
        expectedTranslation: 'Can you help me?',
        acceptedVariants: ['Boleh tolong saya', 'Boleh bantu saya', 'Boleh bantu saya?'],
        targetAudioId: 'ms-my-boleh-tolong-saya',
        isTerminal: true,
      },
    },
  },

  // =========================================================================
  // MS -> EN (6 Independently Authored Scenarios — Natural English for Malaysians)
  // =========================================================================
  {
    id: 'ms-en-scenario-mamak',
    courseId: 'ms-to-en',
    theme: 'mamak',
    title: 'Memesan di Kafe & Restoran',
    subtitle: 'Berlatih memesan kopi, memilih bungkus (takeaway), dan meminta bil dalam Bahasa Inggeris.',
    locationLabel: 'Kafe Bandar · Kuala Lumpur',
    characterId: 'abang-mamak',
    characterName: 'Hannah',
    characterRole: 'Pelayan Kafe',
    estimatedMinutes: 3,
    guestAccessible: true,
    reviewStatus: 'REVIEW_REQUIRED',
    startNodeId: 'n1',
    culturalTakeaway:
      'Dalam Bahasa Inggeris yang sopan, "I would like..." atau "Could I have..." kedengaran jauh lebih mesra berbanding "I want...".',
    nodes: {
      n1: {
        id: 'n1',
        kind: 'choice',
        speakerName: 'Hannah',
        speakerLine: 'Good morning! What would you like to order today?',
        speakerTranslation: 'Selamat pagi! Apakah yang anda ingin pesan hari ini?',
        speakerAudioId: 'en-us-good-morning',
        audioLang: 'en-US',
        prompt: 'Pilih cara yang sopan untuk memesan minuman:',
        options: [
          {
            id: 'opt-coffee',
            label: 'I would like a coffee, please.',
            translation: 'Saya mahu secawan kopi, sila.',
            isNatural: true,
            feedback: 'Syabas! "I would like..., please" sangat sopan dan semula jadi.',
            nextNodeId: 'n2-takeaway',
          },
          {
            id: 'opt-water',
            label: 'I would like some water, please.',
            translation: 'Saya mahu sedikit air, sila.',
            isNatural: true,
            feedback: 'Bagus! Ringkas dan jelas.',
            nextNodeId: 'n2-takeaway',
          },
        ],
      },
      'n2-takeaway': {
        id: 'n2-takeaway',
        kind: 'typing',
        speakerName: 'Hannah',
        speakerLine: 'Sure! Is that for here or to go?',
        speakerTranslation: 'Baik! Makan di sini atau bungkus?',
        speakerAudioId: 'en-us-for-takeaway-please',
        audioLang: 'en-US',
        prompt: 'Taip "Untuk bungkus, sila" dalam Bahasa Inggeris:',
        expectedPhrase: 'For takeaway, please.',
        expectedTranslation: 'Untuk bungkus, sila.',
        acceptedVariants: ['For takeaway please', 'To go please', 'Takeaway please'],
        targetAudioId: 'en-us-for-takeaway-please',
        nextNodeId: 'n3-speak',
      },
      'n3-speak': {
        id: 'n3-speak',
        kind: 'speaking-optional',
        speakerName: 'Hannah',
        speakerLine: 'Here is your order. Enjoy!',
        speakerTranslation: 'Ini pesanan anda. Selamat menikmati!',
        speakerAudioId: 'en-us-thank-you-very-much',
        audioLang: 'en-US',
        prompt: 'Sebut "Thank you very much" (atau taip/langkau):',
        expectedPhrase: 'Thank you very much.',
        expectedTranslation: 'Terima kasih banyak.',
        acceptedVariants: ['Thank you very much', 'Thank you', 'Thanks a lot'],
        targetAudioId: 'en-us-thank-you-very-much',
        isTerminal: true,
      },
    },
  },
  {
    id: 'ms-en-scenario-market',
    courseId: 'ms-to-en',
    theme: 'market',
    title: 'Membeli-belah di Pasar & Kedai',
    subtitle: 'Bertanya harga barang dan menyemak jumlah bayaran dengan yakin.',
    locationLabel: 'Pasar Tempatan',
    characterId: 'mak-cik-pasar',
    characterName: 'David',
    characterRole: 'Peniaga Kedai',
    estimatedMinutes: 3,
    guestAccessible: false,
    reviewStatus: 'REVIEW_REQUIRED',
    startNodeId: 'n1',
    culturalTakeaway:
      'Gunakan "How much is this?" untuk satu barang dan "How much is everything?" untuk jumlah keseluruhan.',
    nodes: {
      n1: {
        id: 'n1',
        kind: 'choice',
        speakerName: 'David',
        speakerLine: 'Hello! Let me know if you need any prices.',
        speakerTranslation: 'Helo! Beritahu saya jika anda ingin tahu harga.',
        speakerAudioId: 'en-us-how-much-is-this',
        audioLang: 'en-US',
        prompt: 'Tanya harga barang yang anda pegang:',
        options: [
          {
            id: 'opt-this',
            label: 'Excuse me, how much is this?',
            translation: 'Maaf, berapa harga ini?',
            isNatural: true,
            feedback: 'Tepat sekali!',
            nextNodeId: 'n2-total',
          },
          {
            id: 'opt-all',
            label: 'How much is everything?',
            translation: 'Berapa jumlah semuanya?',
            isNatural: true,
            feedback: 'Bagus untuk bertanyakan jumlah keseluruhan!',
            nextNodeId: 'n2-total',
          },
        ],
      },
      'n2-total': {
        id: 'n2-total',
        kind: 'typing',
        speakerName: 'David',
        speakerLine: 'The total is twenty ringgit.',
        speakerTranslation: 'Jumlahnya dua puluh ringgit.',
        speakerAudioId: 'en-us-total-twenty-ringgit',
        audioLang: 'en-US',
        prompt: 'Taip "Terima kasih banyak" dalam Bahasa Inggeris:',
        expectedPhrase: 'Thank you very much.',
        expectedTranslation: 'Terima kasih banyak.',
        acceptedVariants: ['Thank you very much', 'Thanks a lot', 'Thank you'],
        targetAudioId: 'en-us-thank-you-very-much',
        isTerminal: true,
      },
    },
  },
  {
    id: 'ms-en-scenario-directions',
    courseId: 'ms-to-en',
    theme: 'directions',
    title: 'Bertanya Arah ke Stesen',
    subtitle: 'Tanya jarak ke stesen LRT dan fahami arahan belok kiri atau kanan.',
    locationLabel: 'Stesen Transit',
    characterId: 'pemandu-lokal',
    characterName: 'Maya',
    characterRole: 'Penduduk Tempatan',
    estimatedMinutes: 3,
    guestAccessible: false,
    reviewStatus: 'REVIEW_REQUIRED',
    startNodeId: 'n1',
    culturalTakeaway:
      'Mulakan soalan kepada orang yang tidak dikenali dengan "Excuse me..." supaya kedengaran sopan.',
    nodes: {
      n1: {
        id: 'n1',
        kind: 'listening',
        speakerName: 'Maya',
        speakerLine: 'Go straight, then turn right at the corner.',
        speakerTranslation: 'Jalan terus, kemudian belok kanan di selekoh.',
        speakerAudioId: 'en-us-go-straight-turn-right',
        audioLang: 'en-US',
        prompt: 'Dengar arahan Maya. Ke arah manakah anda perlu membelok?',
        options: [
          {
            id: 'opt-right',
            label: 'Turn right (Belok kanan)',
            translation: 'Belok kanan',
            isNatural: true,
            feedback: 'Betul! "Turn right" bermaksud belok kanan.',
            nextNodeId: 'n2-ask',
          },
          {
            id: 'opt-left',
            label: 'Turn left (Belok kiri)',
            translation: 'Belok kiri',
            isNatural: false,
            feedback: 'Cuba dengar semula — Maya menyebut "turn right" (belok kanan).',
            nextNodeId: 'n2-ask',
          },
        ],
      },
      'n2-ask': {
        id: 'n2-ask',
        kind: 'typing',
        speakerName: 'Maya',
        speakerLine: 'It is just five minutes from here!',
        speakerTranslation: 'Cuma lima minit dari sini!',
        speakerAudioId: 'en-us-is-station-far',
        audioLang: 'en-US',
        prompt: 'Taip "Maaf" (Excuse me) dalam Bahasa Inggeris:',
        expectedPhrase: 'Excuse me.',
        expectedTranslation: 'Maaf / Tumpang tanya.',
        acceptedVariants: ['Excuse me'],
        targetAudioId: 'en-us-excuse-me',
        isTerminal: true,
      },
    },
  },
  {
    id: 'ms-en-scenario-hotel',
    courseId: 'ms-to-en',
    theme: 'hotel',
    title: 'Daftar Masuk Hotel',
    subtitle: 'Sahkan tempahan bilik dan tanya tentang kunci bilik dalam Bahasa Inggeris.',
    locationLabel: 'Kaunter Hotel',
    characterId: 'penyambut-hotel',
    characterName: 'Rachel',
    characterRole: 'Penyambut Tetamu',
    estimatedMinutes: 3,
    guestAccessible: false,
    reviewStatus: 'REVIEW_REQUIRED',
    startNodeId: 'n1',
    culturalTakeaway:
      'Gunakan "I have a reservation" atau "I would like to check in" di kaunter hotel antarabangsa.',
    nodes: {
      n1: {
        id: 'n1',
        kind: 'choice',
        speakerName: 'Rachel',
        speakerLine: 'Welcome! How may I assist you today?',
        speakerTranslation: 'Selamat datang! Bagaimanakah saya boleh membantu anda?',
        speakerAudioId: 'en-us-please-come-in',
        audioLang: 'en-US',
        prompt: 'Pilih jawapan yang paling sesuai untuk daftar masuk:',
        options: [
          {
            id: 'opt-checkin',
            label: 'Hello, I would like to check in please.',
            translation: 'Helo, saya ingin daftar masuk.',
            isNatural: true,
            feedback: 'Mantap! Sangat sopan dan profesional.',
            nextNodeId: 'n2-key',
          },
          {
            id: 'opt-key',
            label: 'Excuse me, where is my key?',
            translation: 'Maaf, di manakah kunci saya?',
            isNatural: true,
            feedback: 'Jelas dan mudah difahami!',
            nextNodeId: 'n2-key',
          },
        ],
      },
      'n2-key': {
        id: 'n2-key',
        kind: 'choice',
        speakerName: 'Rachel',
        speakerLine: 'Here is your room key. Breakfast is on the second floor.',
        speakerTranslation: 'Ini kunci bilik anda. Sarapan di tingkat dua.',
        speakerAudioId: 'en-us-listen-where-is-my-key',
        audioLang: 'en-US',
        prompt: 'Balas dengan ucapan terima kasih yang mesra:',
        options: [
          {
            id: 'opt-thanks',
            label: 'Thank you very much!',
            translation: 'Terima kasih banyak!',
            isNatural: true,
            feedback: 'Hebat! Ucapan ringkas yang sentiasa dihargai.',
            nextNodeId: 'done',
          },
        ],
        isTerminal: true,
      },
    },
  },
  {
    id: 'ms-en-scenario-meeting',
    courseId: 'ms-to-en',
    theme: 'meeting',
    title: 'Berkenalan Kali Pertama',
    subtitle: 'Perkenalkan diri dan balas sapaan mesra dalam Bahasa Inggeris.',
    locationLabel: 'Acara Komuniti',
    characterId: 'rakan-baru',
    characterName: 'Nurul',
    characterRole: 'Kenalan Baharu',
    estimatedMinutes: 2,
    guestAccessible: true,
    reviewStatus: 'REVIEW_REQUIRED',
    startNodeId: 'n1',
    culturalTakeaway:
      '"Nice to meet you!" ialah ungkapan paling semula jadi apabila pertama kali berkenalan dalam Bahasa Inggeris.',
    nodes: {
      n1: {
        id: 'n1',
        kind: 'listening',
        speakerName: 'Nurul',
        speakerLine: 'Hello! My name is Nurul. Nice to meet you!',
        speakerTranslation: 'Helo! Nama saya Nurul. Gembira berkenalan dengan anda!',
        speakerAudioId: 'en-us-hello-my-name-is-nurul',
        audioLang: 'en-US',
        prompt: 'Pilih balasan yang paling mesra kepada Nurul:',
        options: [
          {
            id: 'opt-nice',
            label: 'Nice to meet you too!',
            translation: 'Gembira berkenalan dengan anda juga!',
            isNatural: true,
            feedback: 'Syabas! Semula jadi dan mesra.',
            nextNodeId: 'n2-speak',
          },
          {
            id: 'opt-gm',
            label: 'Good morning, Nurul!',
            translation: 'Selamat pagi, Nurul!',
            isNatural: true,
            feedback: 'Bagus!',
            nextNodeId: 'n2-speak',
          },
        ],
      },
      'n2-speak': {
        id: 'n2-speak',
        kind: 'speaking-optional',
        speakerName: 'Nurul',
        speakerLine: 'Where are you from?',
        speakerTranslation: 'Anda berasal dari mana?',
        speakerAudioId: 'en-us-nice-to-meet-you',
        audioLang: 'en-US',
        prompt: 'Cuba sebut "Nice to meet you." (atau taip/langkau):',
        expectedPhrase: 'Nice to meet you.',
        expectedTranslation: 'Gembira berkenalan dengan anda.',
        acceptedVariants: ['Nice to meet you', 'Nice to meet you too'],
        targetAudioId: 'en-us-nice-to-meet-you',
        isTerminal: true,
      },
    },
  },
  {
    id: 'ms-en-scenario-assistance',
    courseId: 'ms-to-en',
    theme: 'assistance',
    title: 'Meminta Bantuan Harian',
    subtitle: 'Minta bantuan dengan sopan apabila mencari tandas atau telefon.',
    locationLabel: 'Pusat Membeli-belah',
    characterId: 'petugas-bantuan',
    characterName: 'Alex',
    characterRole: 'Petugas Kaunter',
    estimatedMinutes: 3,
    guestAccessible: false,
    reviewStatus: 'REVIEW_REQUIRED',
    startNodeId: 'n1',
    culturalTakeaway:
      '"Could you help me?" kedengaran sangat sopan dalam Bahasa Inggeris untuk meminta pertolongan harian.',
    nodes: {
      n1: {
        id: 'n1',
        kind: 'choice',
        speakerName: 'Alex',
        speakerLine: 'Hi there! How can I help you?',
        speakerTranslation: 'Hai! Bagaimanakah saya boleh bantu anda?',
        speakerAudioId: 'en-us-could-you-help-me',
        audioLang: 'en-US',
        prompt: 'Pilih permintaan bantuan yang sopan:',
        options: [
          {
            id: 'opt-restroom',
            label: 'Excuse me, where is the restroom?',
            translation: 'Maaf, di manakah tandas?',
            isNatural: true,
            feedback: 'Tepat dan sangat berguna semasa melancong!',
            nextNodeId: 'n2-type',
          },
          {
            id: 'opt-help',
            label: 'Could you help me, please?',
            translation: 'Bolehkah anda bantu saya?',
            isNatural: true,
            feedback: 'Sopan dan jelas!',
            nextNodeId: 'n2-type',
          },
        ],
      },
      'n2-type': {
        id: 'n2-type',
        kind: 'typing',
        speakerName: 'Alex',
        speakerLine: 'Of course! Go straight and it is on your left.',
        speakerTranslation: 'Sudah tentu! Jalan terus dan ia di sebelah kiri anda.',
        speakerAudioId: 'en-us-where-is-the-restroom',
        audioLang: 'en-US',
        prompt: 'Taip "Bolehkah anda bantu saya?" dalam Bahasa Inggeris:',
        expectedPhrase: 'Could you help me?',
        expectedTranslation: 'Bolehkah anda bantu saya?',
        acceptedVariants: ['Could you help me', 'Can you help me', 'Can you help me?'],
        targetAudioId: 'en-us-could-you-help-me',
        isTerminal: true,
      },
    },
  },
];

export function getRealLifeScenariosForCourse(courseId: CourseDirection): RealLifeScenario[] {
  return REAL_LIFE_SCENARIOS.filter((s) => s.courseId === courseId);
}
