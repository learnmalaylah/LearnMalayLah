# LearnMalayLah — Firebase Authentication Setup Guide (AED 0 Free Tier)

LearnMalayLah uses **Firebase Authentication** (Spark Free Plan: unlimited Email/Password and Google Sign-In for standard usage) combined with **Cloudflare Workers Web Crypto JWT verification** (`worker/auth.ts`).

> **Current Status**: Until you complete the one-time setup below and add `VITE_FIREBASE_*` to Cloudflare, the app runs safely in **Guest + Local Beta Preview Mode** and does not claim live Firebase authentication is active.

## One-Time Owner Setup Steps

1. **Create a Free Firebase Project**:
   - Go to [Firebase Console](https://console.firebase.google.com/) and create a project (e.g., `learnmalaylah-prod`) on the **Spark (Free)** plan. Do **not** upgrade to Blaze/paid billing.
2. **Enable Sign-In Providers**:
   - Navigate to **Authentication → Sign-in method**.
   - Enable **Google** (select your support email).
   - Enable **Email/Password** (leave Passwordless link disabled unless desired).
3. **Add Authorized Domains**:
   - Under **Authentication → Settings → Authorized domains**, add:
     - Your production Cloudflare domain (e.g., `learnmalaylah.pages.dev` or custom domain).
     - `localhost` (already enabled by default for local dev).
4. **Register a Web App & Copy Public Config**:
   - Go to **Project Settings → General → Your apps → Add Web App**.
   - Copy the four **public** client identifiers into Cloudflare Pages/Workers build environment variables (never commit real values to GitHub):
     - `VITE_FIREBASE_API_KEY`
     - `VITE_FIREBASE_AUTH_DOMAIN`
     - `VITE_FIREBASE_PROJECT_ID`
     - `VITE_FIREBASE_APP_ID`
5. **Configure Cloudflare Worker JWT Verification**:
   - Set `FIREBASE_PROJECT_ID` in `wrangler.toml` `[vars]` (or Cloudflare Worker Variables) to the exact same Project ID.
   - `worker/auth.ts` automatically verifies RS256 Firebase ID tokens against Google's official public JWKS endpoint using standard Web Crypto (`crypto.subtle`) — **zero Firebase Admin service-account private keys are required**.

## Mobile Browser & Installed PWA Behavior

- `src/engine/auth.ts` uses `signInWithPopup` on standard browsers and automatically falls back to `signInWithRedirect` on popup-blocked browsers or iOS/Android standalone installed PWAs.
- Cancelled popups (`auth/popup-closed-by-user`) display a calm non-blocking notice and keep Guest Mode working immediately.
- Guest progress is automatically backed up locally (`savePreMigrationBackup`) and deterministically merged (`mergeGuestStates`) on first sign-in without double-counting XP.
