import type { Exercise } from '../curriculum/types';

export interface EvaluationResult {
  isCorrect: boolean;
  matchedVariant?: string;
  feedbackTitle: string;
  /** True when the answer was accepted despite a minor spelling typo */
  acceptedWithTypo?: boolean;
  /** Discreet correction shown when acceptedWithTypo is true */
  typoCorrection?: string;
}

export interface TextEvaluationOptions {
  /** Enable length-aware typo tolerance (default true for free-text typing; false for strict word-order checks). */
  allowTypos?: boolean;
}

/**
 * Normalizes user text for fair comparison:
 * - trims outer whitespace and collapses internal spaces
 * - converts smart apostrophes to standard ASCII apostrophes
 * - strips harmless punctuation (.,!?;:"()-)
 * - lowercases
 */
export function normalizeAnswer(input: string): string {
  return input
    .trim()
    .replace(/[’‘`]/g, "'")
    .replace(/[.,!?;:"()-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/**
 * Optimal string alignment (Damerau-Levenshtein) distance:
 * counts single-character insertions, deletions, substitutions, and adjacent transpositions as 1 edit.
 */
export function damerauLevenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i += 1) dp[i][0] = i;
  for (let j = 0; j <= n; j += 1) dp[0][j] = j;

  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(
        dp[i - 1][j] + 1, // deletion
        dp[i][j - 1] + 1, // insertion
        dp[i - 1][j - 1] + cost, // substitution
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, dp[i - 2][j - 2] + 1); // adjacent transposition
      }
      dp[i][j] = val;
    }
  }
  return dp[m][n];
}

/**
 * Meaning-changing word pairs (both Malay and English) that must NEVER be accepted as typos
 * for one another even when within 1–2 edits.
 */
const PROTECTED_CONFUSABLE_TUPLES: ReadonlyArray<readonly [string, string]> = [
  // Malay meaning-critical pairs
  ['kita', 'kami'],
  ['air', 'ais'],
  ['nak', 'tak'],
  ['dia', 'dua'],
  ['saya', 'sayu'],
  ['makan', 'makam'],
  ['minum', 'minat'],
  ['kiri', 'kari'],
  ['baru', 'biru'],
  ['lama', 'lima'],
  ['pagi', 'pergi'],
  ['malam', 'dalam'],
  ['rumah', 'ramah'],
  ['baju', 'batu'],
  ['kawan', 'kawin'],
  ['dekat', 'lekat'],
  ['jauh', 'jatuh'],
  ['boleh', 'bodoh'],
  ['tahu', 'tahan'],
  ['mahal', 'mahu'],
  ['satu', 'batu'],
  ['tiga', 'tiba'],
  ['tidak', 'tidur'],
  ['panas', 'penat'],
  ['sejuk', 'sejak'],
  ['sini', 'sana'],
  ['ini', 'itu'],
  ['dan', 'dari'],
  ['bukan', 'bulan'],
  ['besar', 'benar'],
  ['jalan', 'jangan'],
  ['masuk', 'masak'],
  ['beli', 'beri'],
  ['cari', 'cara'],
  ['baca', 'bawa'],
  ['suka', 'suku'],
  ['sama', 'sana'],
  ['mana', 'masa'],
  ['bila', 'bina'],
  ['siapa', 'siap'],
  ['pedas', 'penat'],
  ['manis', 'masin'],
  ['bapa', 'bawa'],
  ['kopi', 'topi'],
  ['kaki', 'kami'],
  ['kami', 'kamu'],
  ['kita', 'kota'],
  ['saya', 'kaya'],
  ['hari', 'hati'],
  ['mahu', 'tahu'],
  ['tidur', 'timur'],
  ['makan', 'makam'],
  ['minum', 'minat'],
  ['lima', 'lama'],
  ['kiri', 'kari'],
  // English meaning-critical pairs (Malay -> English course)
  ['he', 'she'],
  ['his', 'her'],
  ['eat', 'ate'],
  ['hot', 'not'],
  ['cold', 'bold'],
  ['left', 'lift'],
  ['right', 'night'],
  ['good', 'food'],
  ['food', 'mood'],
  ['water', 'later'],
  ['rice', 'nice'],
  ['price', 'prize'],
  ['cheap', 'cheat'],
  ['here', 'there'],
  ['this', 'that'],
  ['where', 'were'],
  ['night', 'light'],
  ['morning', 'warning'],
  ['want', 'went'],
  ['come', 'some'],
  ['live', 'love'],
  ['work', 'word'],
  ['thank', 'think'],
  ['train', 'rain'],
];

const PROTECTED_PAIR_KEYS = new Set<string>(
  PROTECTED_CONFUSABLE_TUPLES.flatMap(([a, b]) => [`${a}|${b}`, `${b}|${a}`]),
);

function isProtectedConfusablePair(a: string, b: string): boolean {
  return PROTECTED_PAIR_KEYS.has(`${a}|${b}`);
}

/**
 * Length-aware per-word edit budget:
 * - <= 3 chars: 0 edits (protects short high-frequency words like nak/tak, air/ais, di/ke, in/on)
 * - 4..7 chars: up to 1 edit (covers 1 missing/extra/wrong letter or adjacent swap)
 * - >= 8 chars: up to 2 edits
 */
function maxEditsForWord(expectedWord: string): number {
  if (expectedWord.length <= 3) return 0;
  if (expectedWord.length <= 7) return 1;
  return 2;
}

function measurePhraseTypoDistance(normalizedInput: string, normalizedExpected: string): number | null {
  const inWords = normalizedInput.split(' ').filter(Boolean);
  const expWords = normalizedExpected.split(' ').filter(Boolean);

  // Require matching word count so omitted/extra words or reordered sentences are not falsely accepted
  if (inWords.length === 0 || inWords.length !== expWords.length) {
    return null;
  }

  let totalEdits = 0;
  for (let i = 0; i < expWords.length; i += 1) {
    const inWord = inWords[i];
    const expWord = expWords[i];
    if (inWord === expWord) continue;

    if (isProtectedConfusablePair(inWord, expWord)) {
      return null;
    }

    const budget = maxEditsForWord(expWord);
    if (budget === 0) return null;

    const dist = damerauLevenshtein(inWord, expWord);
    if (dist > budget) return null;

    totalEdits += dist;
    if (totalEdits > 2) return null;
  }

  return totalEdits > 0 ? totalEdits : null;
}

export function evaluateTextAnswer(
  userInput: string,
  standardAnswer: string,
  acceptedVariants: string[] = [],
  options: TextEvaluationOptions = {},
): EvaluationResult {
  const { allowTypos = true } = options;
  const normalizedInput = normalizeAnswer(userInput);
  if (!normalizedInput) {
    return {
      isCorrect: false,
      feedbackTitle: 'Please enter an answer to check.',
    };
  }

  const normalizedStandard = normalizeAnswer(standardAnswer);
  if (normalizedInput === normalizedStandard) {
    return {
      isCorrect: true,
      matchedVariant: standardAnswer,
      feedbackTitle: 'Spot on!',
    };
  }

  for (const variant of acceptedVariants) {
    if (normalizeAnswer(variant) === normalizedInput) {
      return {
        isCorrect: true,
        matchedVariant: variant,
        feedbackTitle: 'Great — accepted natural variant!',
      };
    }
  }

  if (allowTypos) {
    const candidates = [standardAnswer, ...acceptedVariants];
    let bestCandidate: string | null = null;
    let bestDistance = Number.POSITIVE_INFINITY;

    for (const candidate of candidates) {
      const normalizedCandidate = normalizeAnswer(candidate);
      const dist = measurePhraseTypoDistance(normalizedInput, normalizedCandidate);
      if (dist !== null && dist < bestDistance) {
        bestDistance = dist;
        bestCandidate = candidate;
      }
    }

    if (bestCandidate) {
      return {
        isCorrect: true,
        acceptedWithTypo: true,
        matchedVariant: bestCandidate,
        feedbackTitle: 'Almost perfect!',
        typoCorrection: `Almost perfect! The correct spelling is ${bestCandidate}.`,
      };
    }
  }

  return {
    isCorrect: false,
    feedbackTitle: 'Not quite yet — take a look below.',
  };
}

export function evaluateExerciseResponse(
  exercise: Exercise,
  response: string | string[] | Record<string, string>,
): EvaluationResult {
  switch (exercise.type) {
    case 'multiple-choice':
    case 'listening':
    case 'guided-listening':
    case 'picture-choice':
    case 'audio-to-picture':
    case 'dialogue-choice': {
      const selectedId = typeof response === 'string' ? response : '';
      const isCorrect = selectedId === exercise.correctOptionId;
      return {
        isCorrect,
        feedbackTitle: isCorrect ? 'Correct!' : 'Not quite yet — here is why.',
      };
    }
    case 'fill-blank': {
      const choice = typeof response === 'string' ? response : '';
      const isChoiceExercise = Boolean(exercise.choices && exercise.choices.length > 0);
      return evaluateTextAnswer(choice, exercise.standardAnswer, exercise.acceptedVariants, {
        allowTypos: !isChoiceExercise,
      });
    }
    case 'sentence-builder': {
      const assembled = Array.isArray(response) ? response.join(' ') : String(response);
      return evaluateTextAnswer(assembled, exercise.standardAnswer, exercise.acceptedVariants, {
        allowTypos: false,
      });
    }
    case 'translation':
    case 'vocab-recall':
    case 'speaking': {
      const text = typeof response === 'string' ? response : '';
      return evaluateTextAnswer(text, exercise.standardAnswer, exercise.acceptedVariants, {
        allowTypos: true,
      });
    }
    case 'word-match': {
      if (typeof response !== 'object' || Array.isArray(response) || response === null) {
        return { isCorrect: false, feedbackTitle: 'Match all pairs to continue.' };
      }
      const allMatched = exercise.pairs.every((pair) => response[pair.id] === pair.right);
      return {
        isCorrect: allMatched,
        feedbackTitle: allMatched ? 'All pairs matched!' : 'Some pairs do not match yet.',
      };
    }
  }
}
