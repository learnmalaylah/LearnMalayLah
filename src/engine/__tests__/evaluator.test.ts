import { describe, expect, it } from 'vitest';
import type { Exercise } from '../../curriculum/types';
import {
  damerauLevenshtein,
  evaluateExerciseResponse,
  evaluateTextAnswer,
  normalizeAnswer,
} from '../evaluator';

describe('damerauLevenshtein & normalizeAnswer', () => {
  it('computes adjacent transpositions as distance 1', () => {
    expect(damerauLevenshtein('terima', 'teriam')).toBe(1);
    expect(damerauLevenshtein('selamat', 'selmat')).toBe(1);
    expect(damerauLevenshtein('khabar', 'kabar')).toBe(1);
  });

  it('normalizes case, punctuation, and whitespace', () => {
    expect(normalizeAnswer('  Terima   Kasih!! ')).toBe('terima kasih');
    expect(normalizeAnswer('Apa khabar?')).toBe('apa khabar');
  });
});

describe('evaluateTextAnswer — typo tolerance & meaning protection', () => {
  it('accepts exact standard and accepted variants without typo flag', () => {
    const exact = evaluateTextAnswer('Terima kasih!', 'Terima kasih');
    expect(exact.isCorrect).toBe(true);
    expect(exact.acceptedWithTypo).toBeUndefined();

    const variant = evaluateTextAnswer('saya nak makan', 'Saya mahu makan.', ['Saya nak makan']);
    expect(variant.isCorrect).toBe(true);
    expect(variant.acceptedWithTypo).toBeUndefined();
  });

  it('accepts minor spelling mistakes, missing/extra letters, and swaps in longer words with a discreet correction', () => {
    const missingLetter = evaluateTextAnswer('terma kasih', 'Terima kasih');
    expect(missingLetter.isCorrect).toBe(true);
    expect(missingLetter.acceptedWithTypo).toBe(true);
    expect(missingLetter.typoCorrection).toContain('Terima kasih');

    const transposed = evaluateTextAnswer('selamat paig', 'Selamat pagi');
    expect(transposed.isCorrect).toBe(true);
    expect(transposed.acceptedWithTypo).toBe(true);
    expect(transposed.typoCorrection).toContain('Selamat pagi');

    const extraLetter = evaluateTextAnswer('terimaa kasih', 'Terima kasih');
    expect(extraLetter.isCorrect).toBe(true);
    expect(extraLetter.acceptedWithTypo).toBe(true);

    // Long 8+ char word with 2 edits
    const longWord = evaluateTextAnswer('perjalanann', 'perjalanan');
    expect(longWord.isCorrect).toBe(true);
    expect(longWord.acceptedWithTypo).toBe(true);

    // Malay -> English direction typo tolerance
    const englishTypo = evaluateTextAnswer('Good mornign', 'Good morning');
    expect(englishTypo.isCorrect).toBe(true);
    expect(englishTypo.acceptedWithTypo).toBe(true);
    expect(englishTypo.typoCorrection).toContain('Good morning');
  });

  it('rejects meaning-changing confusable Malay and English pairs', () => {
    expect(evaluateTextAnswer('kami makan', 'Kita makan').isCorrect).toBe(false);
    expect(evaluateTextAnswer('kita pergi', 'Kami pergi').isCorrect).toBe(false);
    expect(evaluateTextAnswer('ais kosong', 'Air kosong').isCorrect).toBe(false);
    expect(evaluateTextAnswer('saya tak makan', 'Saya nak makan').isCorrect).toBe(false);
    expect(evaluateTextAnswer('saya minum', 'Saya minat').isCorrect).toBe(false);
    expect(evaluateTextAnswer('baju baru', 'Baju biru').isCorrect).toBe(false);
    expect(evaluateTextAnswer('pedas', 'Penat').isCorrect).toBe(false);
    expect(evaluateTextAnswer('manis', 'Masin').isCorrect).toBe(false);
    expect(evaluateTextAnswer('good food', 'Good mood').isCorrect).toBe(false);
    expect(evaluateTextAnswer('she is here', 'He is here').isCorrect).toBe(false);
    expect(evaluateTextAnswer('saya tahu', 'Saya mahu').isCorrect).toBe(false);
    expect(evaluateTextAnswer('kamu', 'Kami').isCorrect).toBe(false);
    expect(evaluateTextAnswer('kota', 'Kita').isCorrect).toBe(false);
    expect(evaluateTextAnswer('kaya', 'Saya').isCorrect).toBe(false);
    expect(evaluateTextAnswer('hati', 'Hari').isCorrect).toBe(false);
    expect(evaluateTextAnswer('topi', 'Kopi').isCorrect).toBe(false);
    expect(evaluateTextAnswer('timur', 'Tidur').isCorrect).toBe(false);
    expect(evaluateTextAnswer('think', 'Thank').isCorrect).toBe(false);
    expect(evaluateTextAnswer('rain', 'Train').isCorrect).toBe(false);
  });

  it('applies strict rules to very short words (<=3 chars) and genuinely wrong answers', () => {
    expect(evaluateTextAnswer('ya', 'tak').isCorrect).toBe(false);
    expect(evaluateTextAnswer('di', 'ke').isCorrect).toBe(false);
    expect(evaluateTextAnswer('selamat malam', 'Selamat pagi').isCorrect).toBe(false);
    expect(evaluateTextAnswer('terima', 'Terima kasih').isCorrect).toBe(false);
  });

  it('rejects incorrect word order on sentence-builder exercises', () => {
    const builderExercise: Exercise = {
      id: 'ex-builder-1',
      type: 'sentence-builder',
      prompt: 'Build the sentence: I want to eat.',
      tokens: ['Saya', 'mahu', 'makan'],
      standardAnswer: 'Saya mahu makan',
      acceptedVariants: [],
      explanation: 'Subject + mahu + verb.',
      register: 'standard',
      sourceNotes: 'Unit test fixture',
      reviewStatus: 'REVIEW_REQUIRED',
    };

    expect(evaluateExerciseResponse(builderExercise, ['Saya', 'mahu', 'makan']).isCorrect).toBe(true);
    expect(evaluateExerciseResponse(builderExercise, ['Makan', 'mahu', 'Saya']).isCorrect).toBe(false);
  });
});
