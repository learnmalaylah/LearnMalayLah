/**
 * AI Speaking & AI Lab feature flags.
 *
 * Adaptive free-tier AI speaking is enabled by default for Google-authenticated
 * learners on the canonical production website (guests remain excluded, and
 * server-side Google provider verification + 2/day adaptive quota + 8,000
 * Neurons/day hard cap protect AED 0 free tier).
 */

export const CANONICAL_SPEAKING_API_URL =
  "https://learnmalaylah-speaking-lab-api.learnmalaylah.workers.dev";

export const AI_LAB_ENABLED: boolean =
  import.meta.env.DEV || import.meta.env.VITE_ENABLE_AI_LAB === "true";

export const SPEAKING_LESSONS_ENABLED: boolean =
  import.meta.env.VITE_ENABLE_SPEAKING_LESSONS !== "false";

export const SPEAKING_API_URL: string =
  (import.meta.env.VITE_SPEAKING_API_URL as string | undefined)?.trim() ||
  CANONICAL_SPEAKING_API_URL;
