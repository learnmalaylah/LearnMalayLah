import { getAllVocabulary } from "../../curriculum";

export interface SpeakingPhrase {
  id: string;
  audioId: string;
  expected: string;
  meaning: string;
  acceptedVariants: string[];
  lessonId: string;
  wordCount: number;
}

/**
 * Speaking targets come from the existing typed curriculum — never hardcoded in UI components.
 *
 * Prioritizes complete multi-word beginner phrases (2–6 words) ahead of isolated single words,
 * because real Whisper Large V3 Turbo benchmarks showed complete phrases have markedly higher
 * recognition accuracy than ~1-second isolated single words.
 */
export function getSpeakingPhrases(limit = 40): SpeakingPhrase[] {
  const seen = new Set<string>();
  const multiWord: SpeakingPhrase[] = [];
  const singleWord: SpeakingPhrase[] = [];

  for (const entry of getAllVocabulary("en-to-ms")) {
    if (entry.audioLang !== "ms-MY") continue;
    const key = entry.audioText.trim().toLowerCase();
    const words = key ? key.split(/\s+/) : [];
    if (!key || seen.has(key) || words.length > 6) continue;
    seen.add(key);

    const item: SpeakingPhrase = {
      id: entry.id,
      audioId: entry.audioId,
      expected: entry.audioText,
      meaning: entry.meaning,
      acceptedVariants:
        entry.standardForm.trim().toLowerCase() === key
          ? []
          : [entry.standardForm],
      lessonId: entry.lessonId,
      wordCount: words.length,
    };

    if (words.length >= 2) {
      multiWord.push(item);
    } else {
      singleWord.push(item);
    }
  }

  return [...multiWord, ...singleWord].slice(0, limit);
}
