/**
 * Experimental AI Lab & restricted-beta speaking lesson gates.
 *
 * Neither flag is enabled in public production builds until explicitly turned on
 * with Vite environment variables (`VITE_ENABLE_AI_LAB=true`, `VITE_ENABLE_SPEAKING_LESSONS=true`).
 */
export const AI_LAB_ENABLED: boolean =
  import.meta.env.DEV || import.meta.env.VITE_ENABLE_AI_LAB === "true";

export const SPEAKING_LESSONS_ENABLED: boolean =
  import.meta.env.DEV || import.meta.env.VITE_ENABLE_SPEAKING_LESSONS === "true";

export const SPEAKING_API_URL: string =
  (import.meta.env.VITE_SPEAKING_API_URL as string | undefined)?.trim() ?? "";
