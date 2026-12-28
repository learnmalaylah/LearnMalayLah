/**
 * Expected-text comparison for the experimental speaking exercise.
 *
 * IMPORTANT (product honesty): this compares what a speech-to-text model *transcribed* with the
 * text the learner was asked to say. It is NOT a pronunciation score. A transcript can differ
 * because of recogniser spelling choices, background noise, or model limits — and a transcript can
 * match even when pronunciation is imperfect. All feedback copy reflects that.
 */

export type WordStatus = "match" | "near" | "different" | "missing" | "extra";

export interface AlignedWord {
  status: WordStatus;
  expected?: string;
  heard?: string;
}

export type SpeakingVerdict = "match" | "close" | "mismatch" | "no-speech";

export interface SpeakingComparison {
  verdict: SpeakingVerdict;
  /** Share of expected words found in order (exact or near). 0..1 */
  wordMatchRate: number;
  alignment: AlignedWord[];
  /** The accepted phrase that matched best. */
  bestExpected: string;
  heardNormalized: string;
  feedback: string[];
}

/** Mirrors ai/asr/metrics.py normalize_text so browser and benchmark behave the same. */
export function normalizeSpoken(input: string): string {
  return input
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[^\p{L}\p{N}\s'-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function charSimilarity(a: string, b: string): number {
  if (a === b) return 1;
  const max = Math.max(a.length, b.length);
  if (max === 0) return 1;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(
        prev[j] + 1,
        cur[j - 1] + 1,
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    prev = cur;
  }
  return 1 - prev[b.length] / max;
}

/** Words at least this similar are reported as "near" (probably a spelling/ASR variation). */
const NEAR_THRESHOLD = 0.72;

function alignWords(expected: string[], heard: string[]): AlignedWord[] {
  const n = expected.length;
  const m = heard.length;
  // cost[i][j] = min edit cost aligning expected[:i] with heard[:j]; near words cost <1.
  const cost: number[][] = Array.from({ length: n + 1 }, () =>
    new Array<number>(m + 1).fill(0),
  );
  const subCost = (e: string, h: string) => {
    if (e === h) return 0;
    return charSimilarity(e, h) >= NEAR_THRESHOLD ? 0.4 : 1;
  };
  for (let i = 1; i <= n; i++) cost[i][0] = i;
  for (let j = 1; j <= m; j++) cost[0][j] = j;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      cost[i][j] = Math.min(
        cost[i - 1][j] + 1,
        cost[i][j - 1] + 1,
        cost[i - 1][j - 1] + subCost(expected[i - 1], heard[j - 1]),
      );
    }
  }
  const out: AlignedWord[] = [];
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    if (
      i > 0 &&
      j > 0 &&
      cost[i][j] === cost[i - 1][j - 1] + subCost(expected[i - 1], heard[j - 1])
    ) {
      const e = expected[i - 1];
      const h = heard[j - 1];
      const status: WordStatus =
        e === h
          ? "match"
          : charSimilarity(e, h) >= NEAR_THRESHOLD
            ? "near"
            : "different";
      out.push({ status, expected: e, heard: h });
      i--;
      j--;
    } else if (i > 0 && cost[i][j] === cost[i - 1][j] + 1) {
      out.push({ status: "missing", expected: expected[i - 1] });
      i--;
    } else {
      out.push({ status: "extra", heard: heard[j - 1] });
      j--;
    }
  }
  return out.reverse();
}

function scoreAlignment(alignment: AlignedWord[], expectedLen: number): number {
  if (expectedLen === 0) return 0;
  const credit = alignment.reduce(
    (sum, w) =>
      sum + (w.status === "match" ? 1 : w.status === "near" ? 0.75 : 0),
    0,
  );
  return Math.min(1, credit / expectedLen);
}

export function compareSpokenToExpected(
  expectedPhrase: string,
  transcript: string,
  acceptedVariants: string[] = [],
): SpeakingComparison {
  const heardNormalized = normalizeSpoken(transcript);
  const candidates = [expectedPhrase, ...acceptedVariants].filter((c) =>
    normalizeSpoken(c),
  );
  const heardWords = heardNormalized ? heardNormalized.split(" ") : [];

  if (heardWords.length === 0) {
    return {
      verdict: "no-speech",
      wordMatchRate: 0,
      alignment: [],
      bestExpected: expectedPhrase,
      heardNormalized,
      feedback: [
        "We did not catch any words. Move a little closer to the microphone, find a quieter spot, and try again.",
      ],
    };
  }

  let best: { phrase: string; alignment: AlignedWord[]; rate: number } | null =
    null;
  for (const phrase of candidates) {
    const expectedWords = normalizeSpoken(phrase).split(" ");
    const alignment = alignWords(expectedWords, heardWords);
    const rate = scoreAlignment(alignment, expectedWords.length);
    if (!best || rate > best.rate) best = { phrase, alignment, rate };
  }
  const chosen = best ?? { phrase: expectedPhrase, alignment: [], rate: 0 };

  const exact = chosen.alignment.every((w) => w.status === "match");
  const nearOnly = chosen.alignment.every(
    (w) => w.status === "match" || w.status === "near",
  );
  const verdict: SpeakingVerdict = exact
    ? "match"
    : nearOnly || chosen.rate >= 0.6
      ? "close"
      : "mismatch";

  const feedback: string[] = [];
  if (verdict === "match") {
    feedback.push(
      "Terbaik! The speech recogniser heard exactly the phrase you were aiming for. Nice and clear!",
    );
  } else {
    feedback.push(
      verdict === "close"
        ? "Almost there — good effort! Just a few small differences:"
        : "Good try — speaking out loud is the hard part. Here is what the recogniser picked up:",
    );
    const missing = chosen.alignment
      .filter((w) => w.status === "missing")
      .map((w) => w.expected);
    const different = chosen.alignment.filter(
      (w) => w.status === "different" || w.status === "near",
    );
    const extra = chosen.alignment
      .filter((w) => w.status === "extra")
      .map((w) => w.heard);
    if (missing.length)
      feedback.push(`Words we did not hear: ${missing.join(", ")}.`);
    for (const w of different) {
      feedback.push(
        `You aimed for “${w.expected}” and the recogniser wrote “${w.heard}”.`,
      );
    }
    if (extra.length)
      feedback.push(`Extra words picked up: ${extra.join(", ")}.`);
    feedback.push(
      "Tip: listen to the reference clip, say the phrase slowly in one go, then try again.",
    );
  }
  feedback.push(
    "This checks what a speech-to-text model transcribed. It is not a pronunciation score — recognisers can mis-spell words you said well, and can accept words that are not perfectly pronounced.",
  );

  return {
    verdict,
    wordMatchRate: Number(chosen.rate.toFixed(3)),
    alignment: chosen.alignment,
    bestExpected: chosen.phrase,
    heardNormalized,
    feedback,
  };
}
