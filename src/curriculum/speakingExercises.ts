/**
 * Curated complete-phrase speaking exercises for selected Unit 1–3 lessons.
 *
 * Pedagogical & safety rules:
 *  - All curriculum content lives under `src/curriculum/` (never hardcoded in UI).
 *  - Placed ONLY at the end of lessons AFTER learners have practiced the vocabulary.
 *  - Uses short, complete Malaysian Malay phrases (2–6 words) with existing verified `ms-MY` MP3 audio.
 *  - Strictly gated to authorized beta testers in `LessonPage.tsx`; guests and non-beta learners
 *    continue with the standard lesson flow untouched.
 *  - All entries carry `reviewStatus: 'REVIEW_REQUIRED'` until native educator review.
 */

import type { SpeakingExercise } from './types';

export const LESSON_SPEAKING_EXERCISES: Record<string, SpeakingExercise[]> = {
  // End of Unit 1 — Yes, No & Simple Questions
  'en-ms-u1-l4': [
    {
      id: 'en-ms-u1-l4-spk-1',
      type: 'speaking',
      speakingVariant: 'listen-repeat',
      prompt: 'Listen and say this polite refusal aloud',
      meaning: 'No, thank you.',
      register: 'standard',
      standardAnswer: 'Tidak, terima kasih.',
      acceptedVariants: ['tidak terima kasih', 'tak terima kasih'],
      explanation: 'A warm, polite way to decline an offer in Malaysian Malay.',
      audioId: 'ms-my-tidak-terima-kasih',
      audioText: 'Tidak, terima kasih.',
      audioLang: 'ms-MY',
      sourceNotes: 'DBP standard polite refusal; reuses verified lesson audio ms-my-tidak-terima-kasih.',
      reviewStatus: 'REVIEW_REQUIRED',
    },
    {
      id: 'en-ms-u1-l4-spk-2',
      type: 'speaking',
      speakingVariant: 'read-aloud',
      prompt: 'Read this essential question aloud',
      meaning: 'Where is the restroom?',
      register: 'both',
      standardAnswer: 'Di mana tandas?',
      acceptedVariants: ['di mana tandas', 'kat mana tandas'],
      explanation: 'Clear, natural Malaysian Malay used in malls, cafes, and stations.',
      audioId: 'ms-my-di-mana-tandas',
      audioText: 'Di mana tandas?',
      audioLang: 'ms-MY',
      sourceNotes: 'Natural everyday Malaysian question; reuses verified lesson audio ms-my-di-mana-tandas.',
      reviewStatus: 'REVIEW_REQUIRED',
    },
  ],

  // Unit 2 — Ordering at a Mamak
  'en-ms-u2-l8': [
    {
      id: 'en-ms-u2-l8-spk-1',
      type: 'speaking',
      speakingVariant: 'listen-repeat',
      prompt: 'Listen and place this classic mamak order aloud',
      meaning: 'One iced teh tarik, less sweet.',
      register: 'conversational',
      standardAnswer: 'Teh tarik ais satu, kurang manis.',
      acceptedVariants: ['teh tarik ais satu kurang manis'],
      explanation: 'Saying "kurang manis" is the everyday Malaysian way to ask for less sugar.',
      audioId: 'ms-my-kurang-manis',
      audioText: 'Teh tarik ais satu, kurang manis.',
      audioLang: 'ms-MY',
      sourceNotes: 'Authentic Malaysian mamak ordering phrase; reuses verified audio ms-my-kurang-manis.',
      reviewStatus: 'REVIEW_REQUIRED',
    },
    {
      id: 'en-ms-u2-l8-spk-2',
      type: 'speaking',
      speakingVariant: 'read-aloud',
      prompt: 'Read this phrase aloud to ask for the bill',
      meaning: 'Excuse me, could I have the bill?',
      register: 'both',
      standardAnswer: 'Maaf, boleh kira?',
      acceptedVariants: ['maaf boleh kira', 'boleh kira'],
      explanation: 'Starting with "Maaf" keeps your request courteous and natural in Malaysia.',
      audioId: 'ms-my-boleh-kira',
      audioText: 'Maaf, boleh kira?',
      audioLang: 'ms-MY',
      sourceNotes: 'Polite Malaysian dining phrase; reuses verified audio ms-my-boleh-kira.',
      reviewStatus: 'REVIEW_REQUIRED',
    },
  ],

  // Unit 2 — Asking for Directions
  'en-ms-u2-l10': [
    {
      id: 'en-ms-u2-l10-spk-1',
      type: 'speaking',
      speakingVariant: 'listen-repeat',
      prompt: 'Listen and repeat this direction aloud',
      meaning: 'Go straight.',
      register: 'both',
      standardAnswer: 'Jalan terus.',
      acceptedVariants: ['jalan terus'],
      explanation: 'Short and clear — used constantly when giving or confirming directions.',
      audioId: 'ms-my-jalan-terus',
      audioText: 'Jalan terus.',
      audioLang: 'ms-MY',
      sourceNotes: 'Standard & everyday Malaysian direction; reuses verified audio ms-my-jalan-terus.',
      reviewStatus: 'REVIEW_REQUIRED',
    },
    {
      id: 'en-ms-u2-l10-spk-2',
      type: 'speaking',
      speakingVariant: 'read-aloud',
      prompt: 'Ask politely for the LRT station aloud',
      meaning: 'Excuse me, may I ask where the LRT station is?',
      register: 'both',
      standardAnswer: 'Maaf, tumpang tanya, di mana stesen LRT?',
      acceptedVariants: ['maaf tumpang tanya di mana stesen lrt'],
      explanation: '"Tumpang tanya" is a hallmark of polite Malaysian Malay when approaching someone.',
      audioId: 'ms-my-tumpang-tanya-lrt',
      audioText: 'Maaf, tumpang tanya, di mana stesen LRT?',
      audioLang: 'ms-MY',
      sourceNotes: 'Polite Malaysian KL transit phrase; reuses verified audio ms-my-tumpang-tanya-lrt.',
      reviewStatus: 'REVIEW_REQUIRED',
    },
  ],

  // Unit 3 — Family & Friends
  'en-ms-u3-l12': [
    {
      id: 'en-ms-u3-l12-spk-1',
      type: 'speaking',
      speakingVariant: 'listen-repeat',
      prompt: 'Listen and introduce your parents aloud',
      meaning: 'These are my mother and father.',
      register: 'standard',
      standardAnswer: 'Ini ibu dan ayah saya.',
      acceptedVariants: ['ini ibu dan ayah saya'],
      explanation: 'Possessives ("saya") follow the nouns ("ibu dan ayah") in Malaysian Malay.',
      audioId: 'ms-my-ibu-ayah',
      audioText: 'Ini ibu dan ayah saya.',
      audioLang: 'ms-MY',
      sourceNotes: 'Standard Malaysian family phrase; reuses verified audio ms-my-ibu-ayah.',
      reviewStatus: 'REVIEW_REQUIRED',
    },
    {
      id: 'en-ms-u3-l12-spk-2',
      type: 'speaking',
      speakingVariant: 'read-aloud',
      prompt: 'Say the three sibling terms aloud together',
      meaning: 'Older brother, older sister, younger sibling.',
      register: 'both',
      standardAnswer: 'Abang, kakak, adik.',
      acceptedVariants: ['abang kakak adik'],
      explanation: 'These family terms are also used warmly to address strangers in everyday Malaysia.',
      audioId: 'ms-my-abang-kakak-adik',
      audioText: 'Abang, kakak, adik.',
      audioLang: 'ms-MY',
      sourceNotes: 'Malaysian kinship terms; reuses verified audio ms-my-abang-kakak-adik.',
      reviewStatus: 'REVIEW_REQUIRED',
    },
  ],

  // Unit 3 — Everyday Malaysian Conversations
  'en-ms-u3-l14': [
    {
      id: 'en-ms-u3-l14-spk-1',
      type: 'speaking',
      speakingVariant: 'listen-repeat',
      prompt: 'Listen and invite a friend for coffee aloud',
      meaning: "Let's go grab coffee!",
      register: 'conversational',
      standardAnswer: 'Jom kita minum kopi!',
      acceptedVariants: ['jom kita minum kopi', 'jom minum kopi'],
      explanation: '"Jom" is the friendly, unmistakably Malaysian way to say "let\'s go!"',
      audioId: 'ms-my-jom-kita-minum-kopi',
      audioText: 'Jom kita minum kopi!',
      audioLang: 'ms-MY',
      sourceNotes: 'Everyday Malaysian social invitation; reuses verified audio ms-my-jom-kita-minum-kopi.',
      reviewStatus: 'REVIEW_REQUIRED',
    },
    {
      id: 'en-ms-u3-l14-spk-2',
      type: 'speaking',
      speakingVariant: 'read-aloud',
      prompt: 'Say goodbye warmly aloud',
      meaning: 'See you again!',
      register: 'both',
      standardAnswer: 'Jumpa lagi!',
      acceptedVariants: ['jumpa lagi'],
      explanation: 'A natural, upbeat Malaysian farewell with friends or colleagues.',
      audioId: 'ms-my-jumpa-lagi',
      audioText: 'Jumpa lagi!',
      audioLang: 'ms-MY',
      sourceNotes: 'Standard & everyday Malaysian farewell; reuses verified audio ms-my-jumpa-lagi.',
      reviewStatus: 'REVIEW_REQUIRED',
    },
  ],
};

export function getLessonSpeakingExercises(lessonId: string): SpeakingExercise[] {
  return LESSON_SPEAKING_EXERCISES[lessonId] ?? [];
}
