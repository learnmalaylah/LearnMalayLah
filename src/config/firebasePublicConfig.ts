/**
 * Public Firebase Web SDK client configuration for LearnMalayLah (Spark Free Plan).
 *
 * Per Google Firebase documentation, Web SDK client identifiers are public browser
 * configuration (not privileged secrets or service-account keys). They are safely
 * shipped to the browser and can be overridden at build time via VITE_FIREBASE_*
 * environment variables.
 *
 * Owner security checklist (Google Cloud Console -> APIs & Services -> Credentials):
 * - Restrict the browser API key by HTTP referrer:
 *   - https://learnmalaylah.learnmalaylah.workers.dev/*
 *   - https://learnmalaylah-speaking-preview.learnmalaylah.workers.dev/*
 *   - http://localhost:5173/*
 * - Restrict API key to Firebase Authentication APIs only:
 *   - Identity Toolkit API
 *   - Token Service API
 */

export interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
}

export const DEFAULT_FIREBASE_PUBLIC_CONFIG: FirebaseWebConfig = {
  apiKey:
    (import.meta.env.VITE_FIREBASE_API_KEY as string | undefined)?.trim() ||
    "AIzaSyCUf4atRWFmBAOgujnGjfSX_7uCpMaqMRg",
  authDomain: "learnmalaylah-85c6b.firebaseapp.com",
  projectId: "learnmalaylah-85c6b",
  storageBucket: "learnmalaylah-85c6b.firebasestorage.app",
  messagingSenderId: "282202230098",
  appId: "1:282202230098:web:91f02d12570286ee43fe8b",
};

export const AUTHORIZED_PRODUCTION_ORIGIN =
  "https://learnmalaylah.learnmalaylah.workers.dev";
