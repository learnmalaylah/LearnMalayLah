# LearnMalayLah — Seamless Account & Workspace Migration Guide

This guide allows the founder to continue LearnMalayLah development seamlessly under a **new Google / Antigravity account** with zero data loss, zero billing surprises, and full architectural context.

## 1. Repository & Branch State

- **GitHub Repository**: `https://github.com/learnmalaylah/LearnMalayLah`
- **Production Branch**: `main` (auto-deploys to Cloudflare)
- **Untouched Parallel Branch**: `feature/ai-speech-experiments` (separate experimental ASR/Colab work — do **not** overwrite or merge prematurely)
- **Zero Secrets in Repo**: Verified — no `.env`, API keys, service accounts, or credentials are committed.

## 2. Reconnecting Under the New Google Account (10-Minute Checklist)

1. **Create / Open New Antigravity Project**:
   - Connect the GitHub plugin (`learnmalaylah/LearnMalayLah`) in the new Antigravity account.
   - Clone `main` (default).
2. **Verify Local/Cloud Environment**:
   ```bash
   npm install
   npm run curriculum:validate
   npm run audio:validate -- --check-dist
   npm run lint
   npm run typecheck
   npm run test
   npm run build
   ```
3. **Read Startup Context Files** (AI agents read these automatically via `AGENTS.md` / `GEMINI.md`):
   - `AGENTS.md` — non-negotiable guardrails (AED 0, authentic Malaysian Malay `ms-MY`, no Indonesian comparisons, honest provisional content governance).
   - `docs/STATUS.md` — current verified checkpoint, counts (48 lessons, 294 exercises, 192 MP3s), and next priorities.
   - `docs/DECISIONS.md` — ADRs `ADR-001` through `ADR-019`.
4. **External Services Ownership** (All remain under your own Cloudflare, GitHub, and Firebase accounts — independent of any temporary Gemini AI Pro subscription):
   - **Cloudflare**: Hosting + Workers + D1 database (`wrangler.toml`, `migrations/0001_initial_schema.sql`). See `docs/DATABASE_ARCHITECTURE.md`.
   - **Firebase Auth**: Optional Google + Email/Password login (`src/engine/auth.ts`). See `docs/AUTHENTICATION_SETUP.md`.
   - **Audio Pipeline**: Existing 192 Kore (`ms-MY`) & Aoede (`en-US`) MP3s are already committed in `public/audio/` — no ongoing Gemini API dependency for production!

## 3. Feature Flags & Safe Rollback Controls

All pre-launch account, leaderboard, hearts, and ad features can be toggled independently via `VITE_FLAG_*` environment variables in Cloudflare Pages/Workers without destructive database migrations (see `src/config/featureFlags.ts`). Live rewarded ads (`VITE_FLAG_LIVE_ADS=false`) and premium UI (`VITE_FLAG_PREMIUM_UI=false`) remain strictly disabled during Private Beta.

## 4. What Still Requires Owner Action

- [x] Provision free-tier Firebase project (`learnmalaylah-85c6b`) & wire public config + Worker `FIREBASE_PROJECT_ID`.
- [x] Provision Cloudflare D1 database (`learnmalaylah-db`, `34a639d8-dbb0-43fe-a2f5-89e16b30d8bb`), attach in `wrangler.toml`, and verify `0001_initial_schema.sql` locally.
- [ ] Run `npx wrangler d1 migrations apply learnmalaylah-db --remote` (or provide a scoped `CLOUDFLARE_API_TOKEN` so Antigravity can apply it remotely).
- [ ] Verify Google Cloud Console browser API key restrictions (HTTP referrers + Identity Toolkit & Token Service APIs; see `docs/AUTHENTICATION_SETUP.md`).
- [ ] Review and finalize draft Privacy Policy (`/privacy`) and Terms of Use (`/terms`) before public launch.
- [ ] Perform physical iPhone Safari & Android Chrome testing of audio, PWA install, and Google/Email sign-in at `https://learnmalaylah.learnmalaylah.workers.dev`.
