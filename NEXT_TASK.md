# LearnMalayLah — Next Task & Operations Checkpoint (`NEXT_TASK.md`)

**Last Updated**: 2026-12-28  
**Canonical Branch**: `main`  
**Rollback Tag**: `pre-sprint-main-backup-2026-12-28` (`4b607dc`)  
**Production Website**: https://learnmalaylah.learnmalaylah.workers.dev  
**Owner Admin Dashboard**: https://learnmalaylah.learnmalaylah.workers.dev/#/admin  
**Speaking API Worker**: https://learnmalaylah-speaking-lab-api.learnmalaylah.workers.dev  
**Historical Branches Preserved**: `feature/ai-speaking-integration`, `feature/ai-speech-experiments`

---

## Completed Stages

- **Stage 0**: Audited branches, created & pushed recovery tag `pre-sprint-main-backup-2026-12-28` (`4b607dc`).
- **Stage 1**: Merged `feature/ai-speaking-integration` cleanly into `main`; deployed one canonical production site with Cloud Sync ON, Leaderboards ON, Guest Unit 1 gating, Signed-In independent Unit 1..N first-lesson unlock, redesigned Auth & 3-step Onboarding, light-mode default, Malay naming, typo-tolerant grading, and fast/silent-mode audio.
- **Stage 2**: Updated `learnmalaylah-speaking-lab-api` CORS to include canonical production origin while keeping `REQUIRE_BETA_ALLOWLIST="true"` until physical smartphone testing passes.
- **Stage 3**: Built fail-closed Private Owner Admin Dashboard (`/#/admin`) + D1 migration `migrations/0003_owner_admin_platform.sql` + self-initializing additive D1 schema + versioned runtime config with hard AED 0 free-tier ceilings + audit logs.
- **Stage 4**: Built Visual Curriculum CSV/JSON Template Generator, Dry-Run Validator (`src/engine/curriculumImport.ts`), and versioned draft/publish/rollback release controls inside `/#/admin`.
- **Stage 5**: Structured 10-Unit Malaysian Adventure Roadmap specification (`src/curriculum/tenUnitPlan.ts`: Units 1–3 published & 100% audio-complete; Units 4–10 structured as draft).
- **Stage 6**: Validated 193/193 audio clips (`audio:validate -- --check-dist`: 192 valid MP3s, 0 corrupt, 0 silent) + built owner Audio Review Manager inside `/#/admin`.
- **Stages 7–12**: Added server-validated replay-protected Rewarded Ad claim endpoint (live ads OFF during Private Beta), Premium Readiness placeholder (`/#/premium`, zero billing), Privacy-Conscious Aggregated Analytics (`/api/analytics/event`), Private Feedback Inbox (`/api/feedback` + `/api/admin/feedback`), Safe Friends & In-App Notifications (`/#/friends`, exact username only, no chat/emails).
- **Stage 14**: Added `public/_headers` (`no-cache` for `index.html`/`sw.js`), `PwaUpdateBanner`, chunk-error recovery in `AppErrorBoundary`, git-commit build fingerprint (`APP_VERSION_DISPLAY`), and lazy-loaded `/admin`, `/friends`, `/premium`.

---

## Immediate Owner Actions Required (One-Time, AED 0)

1. **Authorize your Firebase UID for `/#/admin`** (fail-closed by design):
   - Sign in at https://learnmalaylah.learnmalaylah.workers.dev/#/admin — the 403 screen will show your exact Firebase UID.
   - Run once from repo root:
     ```bash
     CLOUDFLARE_ACCOUNT_ID=3ddb499a5adc63d83f23077e65f3fc05 npx wrangler secret put OWNER_ADMIN_UIDS
     # Paste your Firebase UID (never commit to git)
     ```
2. **Complete Physical Smartphone Testing** using `docs/MOBILE_TESTING_CHECKLIST.md` on iPhone Safari, installed iOS PWA, and Android Chrome (silent-mode playback, post-mic speaker routing, Google sign-in, speaking exercises).
3. **Public Speaking Activation (only after phone tests pass)**:
   ```bash
   cd workers/speaking-api
   CLOUDFLARE_ACCOUNT_ID=3ddb499a5adc63d83f23077e65f3fc05 npx wrangler secret put REQUIRE_BETA_ALLOWLIST
   # Enter: false
   ```

---

## Remaining Roadmap (Post-Gemini Pro, Free Tools Ready)

1. Author Units 4–10 in batches via `/#/admin` CSV importer or `src/curriculum/courses/` (generate free-tier audio clips incrementally; publish only after `npm run curriculum:validate && npm run audio:validate -- --check-dist`).
2. Review draft `PrivacyPage.tsx` and `TermsPage.tsx` before public launch.
3. Evaluate custom domain if/when ready to apply for Google Ad Manager rewarded ads (see `docs/ADVERTISING_SETUP.md`).

---

## Exact Verification & Deploy Commands

```bash
npm run typecheck
npm run lint
npm run test
npm run curriculum:validate
npm run build
npm run audio:validate -- --check-dist
CLOUDFLARE_ACCOUNT_ID=3ddb499a5adc63d83f23077e65f3fc05 npx wrangler deploy
```
