# LearnMalayLah — Next Task & Operations Checkpoint (`NEXT_TASK.md`)

**Last Updated**: 2026-12-29  
**Canonical Branch**: `main`  
**Rollback Tag**: `pre-sprint-main-backup-2026-12-28` (`4b607dc`)  
**Production Website**: https://learnmalaylah.learnmalaylah.workers.dev (Worker Version `43d67369-2972-47c0-9f80-db7a2893f412`)  
**Owner Admin Dashboard**: https://learnmalaylah.learnmalaylah.workers.dev/#/admin  
**Speaking API Worker**: https://learnmalaylah-speaking-lab-api.learnmalaylah.workers.dev  
**Historical Branches Preserved**: `feature/ai-speaking-integration`, `feature/ai-speech-experiments`  
**Total Additional Cost Incurred**: **AED 0**

---

## Completed Milestones

- **10 Complete Playable Units (Both Directions)**:
  - **Published Units**: 10 / 10 (`Units 1–10` in both English → Malay and Malay → English, 0 draft units)
  - **Playable Lessons**: **104 total** (**53** English → Malay, **51** Malay → English)
  - **Exercises**: **574** across all 11 exercise types + **24** AI speaking exercises (12 lessons across Units 1–10)
  - **Vocabulary**: **227** unlocked-by-completion items (all tagged `REVIEW_REQUIRED` pending native educator review)
  - **Dedicated Grammar Lessons**: **20** (10 English → Malay, 10 Malay → English)
  - **Listen & Learn Story/Dialogue Lessons**: **24** (12 English → Malay, 12 Malay → English)
  - **Malaysian Adventure Roadmap**: 10 distinct destinations & Travel Passport stamps (`MY-KUL-01` through `MY-BKI-10`)
- **100% Free-Tier Curriculum Audio Coverage**:
  - **272 verified MP3 clips** (162 `ms-MY` Kore voice, 110 `en-US` Aoede voice; 0 corrupt, 0 silent, 3,660.1 KB total)
  - `npm run audio:validate -- --check-dist`: **100.0% coverage** across vocabulary (227/227), exercises (544/544), and listening (142/142)
- **Review, Retention & Social Platform**:
  - Weak Words & Recent Mistakes + Quick Grammar/Listening Replay in `ReviewPage.tsx`
  - Global + Friends-Only Weekly Leaderboard (`GET /api/leaderboard?scope=friends`) + Safe Friends (`/#/friends`)
  - Fail-closed Private Owner Admin Dashboard (`/#/admin`), CSV/JSON Curriculum Editor & Dry-Run Validator, Versioned Runtime Config, Rewarded Ad Server Verification (live ads OFF), Premium Preview (`/#/premium`), Privacy-Conscious Analytics, and PWA Update Banner.

---

## Immediate Owner Actions Required Tomorrow (One-Time, AED 0)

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
4. **Native Malaysian Linguistic Review**: Review `docs/CURRICULUM_REVIEW_QUEUE.md` (all 227 vocab items & 104 lessons carry `REVIEW_REQUIRED`) and review draft `PrivacyPage.tsx` / `TermsPage.tsx` before public launch (`docs/PUBLIC_LAUNCH_CHECKLIST.md`).

---

## Exact Verification & Deploy Commands

```bash
npm run typecheck
npm run lint
npm run test
npm run curriculum:validate
VITE_ENABLE_SPEAKING_LESSONS=true VITE_SPEAKING_API_URL=https://learnmalaylah-speaking-lab-api.learnmalaylah.workers.dev npm run build
npm run audio:validate -- --check-dist
CLOUDFLARE_ACCOUNT_ID=3ddb499a5adc63d83f23077e65f3fc05 npx wrangler deploy --env=""
```
