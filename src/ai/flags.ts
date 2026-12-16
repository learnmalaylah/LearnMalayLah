/**
 * Experimental AI Lab gate. The lab is NOT part of the production navigation.
 * It is available in `npm run dev`, or in a build created with `VITE_ENABLE_AI_LAB=true`.
 */
export const AI_LAB_ENABLED: boolean =
  import.meta.env.DEV || import.meta.env.VITE_ENABLE_AI_LAB === 'true';
