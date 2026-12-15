import { describe, expect, it } from 'vitest';
import { getLessonById } from '../../curriculum';
import { evaluateExerciseResponse, evaluateTextAnswer, normalizeAnswer } from '../evaluator';

describe('answer evaluator', () => {
  it('normalizes casing, smart quotes, whitespace, and punctuation', () => {
    expect(normalizeAnswer('  Saya  nak   makan! ')).toBe('saya nak makan');
    expect(normalizeAnswer('I’m from Malaysia.')).toBe("i'm from malaysia");
  });

  it('accepts both formal and conversational Malaysian variants', () => {
    const formal = evaluateTextAnswer('Saya mahu makan.', 'Saya mahu makan', ['Saya nak makan']);
    expect(formal.isCorrect).toBe(true);

    const conversational = evaluateTextAnswer('saya nak makan', 'Saya mahu makan', [
      'Saya nak makan',
    ]);
    expect(conversational.isCorrect).toBe(true);
    expect(conversational.feedbackTitle).toContain('variant');
  });

  it('rejects incorrect or empty answers', () => {
    expect(evaluateTextAnswer('', 'Terima kasih', []).isCorrect).toBe(false);
    expect(evaluateTextAnswer('Selamat pagi', 'Terima kasih', []).isCorrect).toBe(false);
  });

  it('evaluates sentence-builder and word-match exercises from curriculum', () => {
    const lesson = getLessonById('en-to-ms', 'en-ms-u1-l1');
    expect(lesson).toBeDefined();

    const matchEx = lesson!.exercises.find((e) => e.type === 'word-match')!;
    const correctMap = Object.fromEntries(matchEx.pairs.map((p) => [p.id, p.right]));
    expect(evaluateExerciseResponse(matchEx, correctMap).isCorrect).toBe(true);

    const builderEx = lesson!.exercises.find((e) => e.type === 'sentence-builder')!;
    expect(
      evaluateExerciseResponse(builderEx, ['Khabar', 'baik,', 'terima', 'kasih']).isCorrect,
    ).toBe(true);
  });
});
