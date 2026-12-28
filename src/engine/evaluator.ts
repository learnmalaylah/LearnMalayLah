import type { Exercise } from '../curriculum/types';

export interface EvaluationResult {
  isCorrect: boolean;
  matchedVariant?: string;
  feedbackTitle: string;
}

/**
 * Normalizes user text for fair comparison:
 * - trims outer whitespace and collapses internal spaces
 * - converts smart apostrophes to standard ASCII apostrophes
 * - strips trailing/leading punctuation (.,!?;:)
 * - lowercases
 */
export function normalizeAnswer(input: string): string {
  return input
    .trim()
    .replace(/[’‘`]/g, "'")
    .replace(/[.,!?;:"()]/g, '')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

export function evaluateTextAnswer(
  userInput: string,
  standardAnswer: string,
  acceptedVariants: string[] = [],
): EvaluationResult {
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
      return evaluateTextAnswer(choice, exercise.standardAnswer, exercise.acceptedVariants);
    }
    case 'sentence-builder': {
      const assembled = Array.isArray(response) ? response.join(' ') : String(response);
      return evaluateTextAnswer(assembled, exercise.standardAnswer, exercise.acceptedVariants);
    }
    case 'translation':
    case 'vocab-recall':
    case 'speaking': {
      const text = typeof response === 'string' ? response : '';
      return evaluateTextAnswer(text, exercise.standardAnswer, exercise.acceptedVariants);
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
