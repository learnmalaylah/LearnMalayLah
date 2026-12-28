# LearnMalayLah — Firebase Authentication Setup & Verification (Spark Free Plan)

LearnMalayLah is now wired to the live **Firebase Authentication** project **`learnmalaylah-85c6b`** (Spark Free Plan, Google Analytics disabled) with **Cloudflare Workers Web Crypto RS256 JWT verification** (`worker/auth.ts`).

## 1. Provisioned Configuration (Public Client Identifiers)

- **Firebase Project**: `LearnMalayLah` (`learnmalaylah-85c6b`)
- **Plan**: Spark (Free, AED 0)
- **Enabled Providers**: Google Sign-In + Email/Password
- **Authorized Production Domain**: `learnmalaylah.learnmalaylah.workers.dev`
- **Client Config Module**: `src/config/firebasePublicConfig.ts` (overridable via `VITE_FIREBASE_*` build env vars; zero privileged keys or service accounts in repo)
- **Server Verification**: `wrangler.toml` (`FIREBASE_PROJECT_ID = "learnmalaylah-85c6b"`) verified via Google's official JWKS endpoint using standard Web Crypto (`crypto.subtle`).

## 2. Browser API Key Restriction Checklist (Owner Action in Google Cloud Console)

Because Google Cloud API key restrictions can only be modified by the project owner, verify the following in **Google Cloud Console → APIs & Services → Credentials → Browser key (`AIzaSy...`)**:

1. **Application restrictions → Websites (HTTP referrers)**:
   - `https://learnmalaylah.learnmalaylah.workers.dev/*`
   - `http://localhost:5173/*`
   - `http://localhost:8787/*`
2. **API restrictions → Restrict key**:
   - **Identity Toolkit API**
   - **Token Service API**

## 3. Safari & Installed iOS PWA Cross-Origin Compatibility

- **Popup-first on direct tap (`src/engine/auth.ts`)**: Modern iOS Safari and Android Chrome allow `signInWithPopup` inside a direct user click handler, avoiding Safari ITP third-party storage loss on cross-origin redirects to `*.firebaseapp.com`.
- **Same-origin `/__/auth/*` reverse proxy (`worker/index.ts`)**: Verified returning `HTTP 200` on `wrangler dev`. If you later wish to enable redirect-first mode for standalone iOS PWAs, add `https://learnmalaylah.learnmalaylah.workers.dev/__/auth/handler` to Google Cloud OAuth Authorized Redirect URIs and set `VITE_USE_SAME_ORIGIN_AUTH_PROXY=true`.

## 4. Verified Results (2026-12-28)

- **Live Firebase Email/Password Registration & Sign-In**: Verified end-to-end against `learnmalaylah-85c6b` with two temporary test accounts (subsequently deleted cleanly).
- **Live RS256 Firebase ID Token Verification on Cloudflare Worker**: Verified against Google's live JWKS endpoint (`200 OK` on valid tokens, `401` on missing/forged tokens).
- **Physical iPhone Safari / Android Chrome Google OAuth & Installed PWA Test**: Requires owner testing on real phones at `https://learnmalaylah.learnmalaylah.workers.dev` after remote D1 migrations are applied.
