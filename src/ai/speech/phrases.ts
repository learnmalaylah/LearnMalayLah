import { getAllVocabulary } from "../../curriculum";

export interface SpeakingPhrase {
  id: string;
  audioId: string;
  expected: string;
  meaning: string;
  acceptedVariants: string[];
  lessonId: string;
}

/**
 * Speaking targets come from the existing typed curriculum — never hardcoded in UI components.
 * Only short Malaysian Malay phrases already carrying `ms-MY` audio text are offered.
 */
export function getSpeakingPhrases(limit = 40): SpeakingPhrase[] {
  const seen = new Set<string>();
  const out: SpeakingPhrase[] = [];
  for (const entry of getAllVocabulary("en-to-ms")) {
    if (entry.audioLang !== "ms-MY") continue;
    const key = entry.audioText.trim().toLowerCase();
    if (!key || seen.has(key) || key.split(/\s+/).length > 6) continue;
    seen.add(key);
    out.push({
      id: entry.id,
      audioId: entry.audioId,
      expected: entry.audioText,
      meaning: entry.meaning,
      // Only the standard form is accepted for now. Natural spoken variants will come from a reviewed
      // `spokenVariants` curriculum field (see docs/AI_ROADMAP.md) rather than free-form vocabulary data.
      acceptedVariants:
        entry.standardForm.trim().toLowerCase() === key
          ? []
          : [entry.standardForm],
      lessonId: entry.lessonId,
    });
    if (out.length >= limit) break;
  }
  return out;
}
