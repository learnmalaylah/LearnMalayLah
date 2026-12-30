# LearnMalayLah — Owner Operations Manual (`docs/OWNER_MANUAL.md`)

This manual enables you to operate, update, deploy, and recover LearnMalayLah independently after your Gemini AI Pro subscription ends — using free Antigravity, any other coding assistant, or your own browser/terminal.

---

## 1. Live Production Infrastructure (All Free Tier / AED 0)

| Component | Identifier / URL | Purpose |
| :--- | :--- | :--- |
| **Canonical Website & API** | `https://learnmalaylah.learnmalaylah.workers.dev` | Cloudflare Worker `learnmalaylah` serving SPA + `/api/*` + `/__/auth/*` + `/ads.txt` |
| **Owner Admin Dashboard** | `https://learnmalaylah.learnmalaylah.workers.dev/#/admin` | Fail-closed owner console (requires `OWNER_ADMIN_UIDS` Wrangler secret) |
| **Cloudflare D1 Database** | `learnmalaylah-db` (`34a639d8-dbb0-43fe-a2f5-89e16b30d8bb`, APAC) | Accounts, cloud sync, hearts, leaderboards, friends, feedback, runtime config |
| **Isolated AI Speaking API** | `https://learnmalaylah-speaking-lab-api.learnmalaylah.workers.dev` | Workers AI (`@cf/openai/whisper-large-v3-turbo`) + Durable Object `QuotaGuardDO` |
| **Firebase Authentication** | `learnmalaylah-85c6b` (Spark Free Plan) | Google Sign-In & Email/Password Auth (zero billing attached) |
| **GitHub Repository** | `https://github.com/learnmalaylah/LearnMalayLah` (`main`) | Source of truth; preserved research branches + rollback tags |
| **Cloudflare Account ID** | `3ddb499a5adc63d83f23077e65f3fc05` | Workers Free, D1 Free, Durable Objects Free, Workers AI Free |

> **Subscription Independence**: Cancelling Gemini AI Pro has **zero impact** on the live site, Firebase Auth, Cloudflare Workers/D1, the 351 pre-generated MP3 audio clips, or Cloudflare Workers AI speaking.

---

## 2. Managing the App Without Code via `/#/admin`

### Step-by-Step: Authorizing Your Owner UID Tomorrow (2 Minutes)
1. Open `https://learnmalaylah.learnmalaylah.workers.dev/#/auth` and sign in with your permanent LearnMalayLah owner account.
2. Navigate to `https://learnmalaylah.learnmalaylah.workers.dev/#/admin`.
3. Copy your exact **Firebase UID** shown on the fail-closed `403` screen.
4. In any terminal (MacBook or cloud agent) with a scoped `CLOUDFLARE_API_TOKEN`, run:
   ```bash
   CLOUDFLARE_ACCOUNT_ID=3ddb499a5adc63d83f23077e65f3fc05 npx wrangler secret put OWNER_ADMIN_UIDS
   ```
   Paste your UID and press Enter. Refresh `/#/admin` — full owner controls unlock immediately.

### How to Edit or Add Lessons Without an AI Coding Assistant
1. Open **`/#/admin` → Curriculum**.
2. Use the **Course**, **Chapter** (automatically includes all 20 published units plus future Chapters 3–5), and **Unit** filters to pick your scope:
   - Click **Lossless JSON Backup** to download a complete `.json` snapshot preserving every lesson ID, vocabulary item, translation, exercise type, audio reference, reading passage, listening transcript, and speaking exercise (`speakingExercisesByLesson`).
   - Click **Export CSV** (or **CSV Template** for a brand-new unit/lesson) to download a spreadsheet-ready `.csv`.
3. Open the `.csv` file in **Google Sheets** or **Microsoft Excel**.
   - Rows tagged `editSupport = csv-editable` (`translation`, `fill-blank`) can be freely edited or added as new exercises.
   - Advanced exercises (`multiple-choice`, `guided-listening`, `word-match`, `picture-choice`, `audio-to-picture`, `dialogue-choice`, `sentence-builder`, `speaking`, etc.) are tagged `editSupport = code-managed-preserved`. They are **never** silently converted or removed during CSV import — existing IDs keep their full structure (only safe `prompt`, `explanation`, and `audioId` text updates apply), while structural edits to those types remain code-managed in TypeScript.
4. Paste the updated CSV back into the editor, click **Dry-Run Validate** to confirm `0 errors` and review any code-managed notices, give it a release label, and click **Save Versioned Draft**.
5. Click **Publish** on your draft. Published lessons merge non-destructively into the live learner app (`PlatformRuntimeHydrator` → `applyPublishedCurriculumOverlay`) without affecting existing learner XP, streaks, completed lessons, or passport stamps — and you can click **Publish** on any earlier version to roll back instantly.

### How to Upload Replacement Audio Recordings (No Gemini TTS Needed)
1. Record a short, clear clip (e.g., on your phone Voice Memos or Audacity) and save/export as **MP3, M4A, WAV, WebM, or OGG** (`<= 128 KB`, typically 1–5 seconds).
2. Open **`/#/admin` → Audio**. Check the top banner for any missing audio references, or search by `audioId`.
3. Click **Replace (≤128KB)** next to the clip and select your recording.
4. It uploads directly to Cloudflare D1 (`audio_overrides`), streams via `/api/audio/override/:audioId` (1-hour edge cache), and plays immediately in both Normal and Slow (`0.72×`) modes across the learner app. Click **Revert** anytime to restore the bundled default MP3.

### Other Live `/#/admin` Controls
- **Hearts & Ads**: Adjust max hearts, auto-refill minutes, practice reward (`+2`), emergency kill switch, and ad metadata. *(Live rewarded ads remain server-blocked by `REWARDED_AD_SSV_ENABLED` until cryptographic SSV is implemented.)*
- **AI Speaking**: Toggle public speaking, adjust per-user cap (hard-clamped `<= 10/day`) and global Neuron cap (hard-clamped `<= 8,000/day`), or trigger **Emergency Disable**.
- **Users & Moderation**: Search learners by username/UID, suspend/restore abusive accounts (strictly enforced server-side with `HTTP 403` on learner mutations/social APIs while preserving progress & self-delete), toggle `premium-preview` entitlements (zero billing), and inspect `admin_audit_logs`.
- **Feedback & Maintenance Mode**: Triage tester bug reports (`new` → `resolved`), post a global announcement banner, or enable **Maintenance Mode** (displays a clean maintenance screen to learners while keeping `/#/admin` and `/#/auth` open for you).

---

## 3. Free Tools, Credential Renewal, MacBook Backup & Multi-Account Continuity

### Managing With Free Development Tools (Zero Subscription Cost)
- **Light edits (copy, docs, CSV)**: Edit directly in the GitHub web editor (`github.com/learnmalaylah/LearnMalayLah`) — pushing to `main` triggers Cloudflare Workers Builds automatically.
- **Code edits with free AI**: Use **free Antigravity**, VS Code, or any free coding assistant with this starter prompt:
  > *"Open `learnmalaylah/LearnMalayLah` on `main`. Read `AGENTS.md`, `NEXT_TASK.md`, `docs/OWNER_MANUAL.md`, `docs/FREE_TIER_OPTIMIZATION.md`, and `docs/AI_FINAL_HANDOFF.md`. Maintain AED 0 spend and run `npm run typecheck && npm run lint && npm run test && npm run curriculum:validate && npm run build && npm run audio:validate -- --check-dist` before committing."*

### Cloning & Backing Up the Entire Project on Your MacBook
```bash
git clone https://github.com/learnmalaylah/LearnMalayLah.git
cd LearnMalayLah
git fetch --all --tags
# Optional: export a local D1 SQL backup whenever you want an offline copy
CLOUDFLARE_ACCOUNT_ID=3ddb499a5adc63d83f23077e65f3fc05 npx wrangler d1 export learnmalaylah-db --remote --output=backup-d1-$(date +%Y%m%d).sql
```
*(Never commit `.sql` backups, `.env` files, or API tokens to Git.)*

### Securely Renewing Temporary Cloudflare API Tokens
1. Go to **Cloudflare Dashboard → My Profile → API Tokens → Create Token**.
2. Grant minimal scopes only: `Account → Workers Scripts: Edit`, `Account → D1: Edit`, `Account → Account Settings: Read`.
3. Set an expiration date (e.g., 7–30 days), store it only in secure credential storage (never paste in chat or Git), and revoke it immediately when finished.

### Continuing From Another Google Account Without Transferring Production Ownership
- Keep **GitHub** (`learnmalaylah/LearnMalayLah`), **Firebase** (`learnmalaylah-85c6b`), and **Cloudflare** (`3ddb499a5adc63d83f23077e65f3fc05`) permanently under your primary LearnMalayLah owner account — do **not** transfer them.
- From a new Google / Antigravity account, simply connect GitHub (or clone the repo) and push verified commits to `main`. Cloudflare Workers Builds will deploy automatically using your existing owner account's connection, and you only supply a short-lived Cloudflare token when running D1 migrations or Wrangler secrets.

---

## 4. Deploying Updates & Rolling Back Safely

### Standard Verification & Production Deploy
```bash
npm run typecheck && npm run lint && npm run test
npm run curriculum:validate
VITE_ENABLE_SPEAKING_LESSONS=true \
VITE_SPEAKING_API_URL=https://learnmalaylah-speaking-lab-api.learnmalaylah.workers.dev \
npm run build
npm run audio:validate -- --check-dist

# Apply any new D1 SQL migrations (if migrations/*.sql changed)
CLOUDFLARE_ACCOUNT_ID=3ddb499a5adc63d83f23077e65f3fc05 npx wrangler d1 migrations apply learnmalaylah-db --remote

# Deploy main Worker + static assets
CLOUDFLARE_ACCOUNT_ID=3ddb499a5adc63d83f23077e65f3fc05 npx wrangler deploy --env=""
```

### Speaking API Worker Deploy & Adaptive Quota Controls
```bash
# Deploy speaking worker
CLOUDFLARE_ACCOUNT_ID=3ddb499a5adc63d83f23077e65f3fc05 npx wrangler deploy --config workers/speaking-api/wrangler.toml
```
- **Google Sign-In Access**: AI speaking is enabled for all learners authenticated via Google Sign-In (`REQUIRE_GOOGLE_PROVIDER="true"`, `REQUIRE_BETA_ALLOWLIST="false"`). Guests (`401`) and email/password accounts (`403`) are rejected server-side while keeping **Type instead** and **Skip speaking** available with zero heart loss.
- **Adaptive Quota & Live Analytics**: Open `/#/admin` → **AI & Settings** to inspect daily unique speaking users, total/accepted/rejected requests, actual vs estimated Neurons, remaining daily AI budget, 7-day/30-day history, tomorrow's forecasted demand, `privateBetaMode` toggle (auto **10/day** for all Google learners while ON; **3/day** public when OFF), and configurable Public (`0–3`), Beta (`0–10`), and Owner (`0–30`) ceilings. Saving controls or clicking **Emergency Disable Now** pushes updates immediately into `QuotaGuardDO` via the free `SPEAKING_API` Cloudflare Service Binding.

### Instant Rollback Options
- **Cloudflare Worker Rollback (seconds)**: `CLOUDFLARE_ACCOUNT_ID=3ddb499a5adc63d83f23077e65f3fc05 npx wrangler rollback`
- **Git Checkpoint Rollback**: Use preserved tags `final-subscription-handoff-2026-12-30`, `speaking-private-beta-auto-2026-12-30` (`cd68aac`), `speaking-v2-2026-12-30` (`c76430f`), `gamification-audio-sprint-2026-12-30` (`5ff43a0`), `final-private-beta-ready-2026-12-30`, or `pre-sprint-main-backup-2026-12-28` (`4b607dc`), then rebuild and deploy.

### Quick Companion Guides
- **Complete post-subscription handoff & fresh-agent prompts**: `docs/FINAL_SUBSCRIPTION_HANDOFF.md`
- **Step-by-step phone & beta testing**: `docs/OWNER_TESTING_CHECKLIST.md`
- **Chapters 3–5 future curriculum plan (Units 21–50)**: `docs/FUTURE_CURRICULUM_ROADMAP.md`
- **Private beta invites & social launch copy (EN + BM)**: `docs/MARKETING_LAUNCH_KIT.md`

---

## 5. Managing Firebase, Cloudflare & Monitoring Free-Tier Quotas (AED 0)

| Service | Free Tier Limit | How to Monitor | Built-In Guardrail |
| :--- | :--- | :--- | :--- |
| **Cloudflare Workers** | 100,000 req/day | Cloudflare Dashboard → Workers & Pages | Edge static assets; 60 req/min per-UID rate limit |
| **Cloudflare D1** | 5M reads/day, 100k writes/day, 5 GB | Cloudflare Dashboard → Storage & Databases → D1 | Indexed queries; daily aggregated analytics |
| **Cloudflare Workers AI** | 10,000 Neurons/day (00:00 UTC reset, no paid overage on Free plan) | `/#/admin` → AI & Settings + Cloudflare Dashboard → AI → Workers AI | Durable Object `QuotaGuardDO`: hard cap `8,000 Neurons/day` (>=20% reserve), `privateBetaMode` auto `10/day` Google learners, `30/day` owner, `3/day` public, adaptive throttling, `10s` max clip, in-flight lock, fail-closed |
| **Firebase Auth** | Spark Free (50k MAU) | Firebase Console → Authentication → Usage | Keep on Spark plan; restrict browser key in Google Cloud Console to `learnmalaylah.learnmalaylah.workers.dev/*` + Identity Toolkit & Token Service APIs |


---

## 6. Future Advertising Activation (Security Prerequisite)

Real ads and payments are **strictly disabled** during Private Beta (`liveRewardedAdsEnabled: false`, `REWARDED_AD_SSV_ENABLED` unset). Do **not** activate live rewarded ads until ALL four gates in `docs/ADVERTISING_SETUP.md` are met:
1. Custom domain connected to Cloudflare Worker + Firebase Authorized Domains + verified `public/ads.txt`.
2. Approved Google Ad Manager account & Rewarded Ad Unit configured.
3. **Cryptographic Provider Server-Side Verification (SSV)** implemented (replay protection alone cannot prevent client-forged reward claims; `worker/admin.ts` and `worker/index.ts` block live rewarded-ad claims until `REWARDED_AD_SSV_ENABLED="true"` is deployed with real SSV).
4. Legal review of Privacy Policy & Terms of Use completed (and non-personalized / child-safe defaults preserved for minors).

---

## 7. Activating Owner Access (Both Workers) & Authorizing 10 Beta Testers

Both Cloudflare Workers use the **exact same secret name** (`OWNER_ADMIN_UIDS`) and verify your Firebase RS256 Google ID token on the server. **Never commit your Firebase UID, tester emails, or secrets to GitHub or `wrangler.toml`.**

### Step A — Copy Your Verified Firebase UID
1. Sign in to `https://learnmalaylah.learnmalaylah.workers.dev` using **Google Sign-In** (the Google account you want to use as Owner).
2. Open **Firebase Console** (`learnmalaylah-85c6b`) → **Authentication → Users** → find your Google account → click **Copy UID**.

### Step B — Set `OWNER_ADMIN_UIDS` on BOTH Cloudflare Workers (Same UID)
You can do this in 2 minutes inside the **Cloudflare Dashboard** (no terminal required):
1. Open **Cloudflare Dashboard** → **Workers & Pages** → select **`learnmalaylah`** (Main Worker):
   - Go to **Settings → Variables and Secrets → Add**.
   - Type: **Secret** · Variable name: `OWNER_ADMIN_UIDS` · Value: `<paste-your-firebase-uid>`.
   - Click **Deploy / Save**. *(Unlocks `/#/admin` Owner Dashboard & Owner Speaking Diagnostics.)*
2. Go back to **Workers & Pages** → select **`learnmalaylah-speaking-lab-api`** (Speaking API Worker):
   - Go to **Settings → Variables and Secrets → Add**.
   - Type: **Secret** · Variable name: `OWNER_ADMIN_UIDS` · Value: `<paste-the-exact-same-firebase-uid>`.
   - Click **Deploy / Save**. *(Unlocks up to **30** daily AI speaking attempts for your owner account.)*

*(CLI alternative, if you prefer Wrangler in a terminal — paste your UID when prompted; never save it in a file):*
```bash
CLOUDFLARE_ACCOUNT_ID=3ddb499a5adc63d83f23077e65f3fc05 npx wrangler secret put OWNER_ADMIN_UIDS --name learnmalaylah
CLOUDFLARE_ACCOUNT_ID=3ddb499a5adc63d83f23077e65f3fc05 npx wrangler secret put OWNER_ADMIN_UIDS --name learnmalaylah-speaking-lab-api
```

### Step C — Authorize Your 10 Private Beta Testers (10 Daily Speaking Attempts)
The speaking worker (`learnmalaylah-speaking-lab-api`) already has the **`BETA_TESTER_EMAILS`** secret slot configured:
1. Open **Cloudflare Dashboard** → **Workers & Pages** → **`learnmalaylah-speaking-lab-api`** → **Settings → Variables and Secrets**.
2. Edit **`BETA_TESTER_EMAILS`** (Secret) and enter your ~10 testers' Google email addresses separated by commas (no spaces needed), e.g.:
   `friend1@gmail.com,friend2@gmail.com,friend3@gmail.com`
3. Click **Deploy / Save**. *(Optional: you may also use `BETA_TESTER_UIDS` with comma-separated Firebase UIDs.)*
4. Ask testers to sign in with **Google Sign-In** using that exact email address. The server verifies `sign_in_provider === "google.com"` and `email_verified === true` before granting the **10/day** beta tier.
5. You can adjust **Public (0–3)**, **Private-Beta (0–10)**, and **Owner (0–30)** allowances anytime inside **`/#/admin` → AI & Settings** (all tiers still obey the hard **8,000-Neuron/day** AED 0 cap and automatic adaptive scale-down).

### Step D — Security Verification
- **Owner check:** Open `/#/admin` (loads dashboard) and open `/#/lesson/en-to-ms/en-ms-u1-l2b` (shows **Owner Speaking Diagnostics** and `30 of 30 speaking attempts left today`).
- **Ordinary user check:** Sign in with a different non-beta Google account — `/#/admin` returns `403 Forbidden`, **Owner Speaking Diagnostics** does not render, and `/quota` returns `tier: "public"` with `3` attempts/day. No client header, `localStorage` flag, or request body can elevate privileges.

### Simplified Private Beta Mode Note (No Individual Beta Allowlist Required)
- While **Private Beta Mode** is **ON** in `/#/admin` → **AI & Settings** (default), **every verified Google-authenticated learner automatically gets up to 10 advanced AI speaking attempts/day** — you do **not** need to add individual emails to `BETA_TESTER_EMAILS`.
- When you are ready for public launch, simply toggle **Private Beta Mode** **OFF** in `/#/admin` and click **Save** — ordinary Google learners immediately revert to the configurable public allowance (**3/day**) with **zero redeploying**, while your verified owner account keeps **30/day**.

---

## 8. Private Production Data Backup & Recovery (Strictly Outside Git)

Never commit `.sql` database exports, Firebase UIDs, or learner data to GitHub or any shared archive. Whenever you want a private snapshot of your live Cloudflare D1 database (`learnmalaylah-db`, `34a639d8-dbb0-43fe-a2f5-89e16b30d8bb`), run this locally on your own computer and save the output in a private encrypted folder or external drive:

```bash
# Export live remote D1 schema + data to a private local file (outside the repo!)
CLOUDFLARE_ACCOUNT_ID=3ddb499a5adc63d83f23077e65f3fc05 \
  npx wrangler d1 export learnmalaylah-db --remote \
  --output="$HOME/Desktop/learnmalaylah-private-d1-backup-$(date +%F).sql"
```

- **Restore into a fresh/recovery D1 database** (only if ever needed):
  ```bash
  CLOUDFLARE_ACCOUNT_ID=3ddb499a5adc63d83f23077e65f3fc05 \
    npx wrangler d1 execute learnmalaylah-db --remote \
    --file="$HOME/Desktop/learnmalaylah-private-d1-backup-YYYY-MM-DD.sql"
  ```
- **Schema migrations** are version-controlled in `migrations/0001, 0003 and 0004 (`*.sql`; the 0002/0005 gap is historical — those numbers were never used)` so an empty D1 database can always be initialized cleanly via `npx wrangler d1 migrations apply learnmalaylah-db --remote`.


## 9. Practical Learning & Travel Companion (Placement, Phrasebook, Culture, Notebook, Destination Guide, Insights)

Quick owner test path (use a real phone for the PWA/offline steps):

1. **Placement check** — `/#/placement` (also offered on onboarding step 2 and in Profile). 8 questions from existing curriculum. It is a *learning recommendation, not a CEFR exam* and awards **no** XP, lessons, streaks, stamps or seals. A signed-in learner may apply the suggested starting unit (unlock override only).
2. **Travel Phrasebook** — `/#/phrasebook`: 104 phrases in 8 categories, search, favourites, normal/slow audio. Works as a guest. Use **Download for offline** once on Wi-Fi, then switch to airplane mode and confirm audio still plays.
3. **Culture & Etiquette** — `/#/culture`: 9 cards.
4. **Vocabulary Notebook** — Reference page: favourites, collections, filters, flashcards, "Practise Difficult Words" (links to Review), CSV/JSON export.
5. **Destination Guide** — tap the **Guide** chip on a unit banner (Learn) or a passport stamp (Profile).
6. **Beta Insights** — `/#/admin` → Overview → **Learning & Private Beta Insights**. Aggregate counts only (7-day lesson starts/completions, heart recoveries, ad-preview claims, daily quests, commonly missed exercises, difficult topics, feedback trends). No UIDs or personal data; it scans only the 150 most recently updated progress snapshots, so treat numbers as indicative for ~10 testers.
7. **Native review** — all new phrases, culture cards and placement questions are `REVIEW_REQUIRED`. After a qualified Malaysian speaker approves an item, change it to `NATIVE_REVIEWED` in `src/curriculum/` and redeploy.

## 10. Final Handoff Operations Reference (Deploy, Rollback, Workers Builds, Backups)

- **Auto-deploy gotcha:** Cloudflare Workers Builds (configured in the Cloudflare dashboard for Worker `learnmalaylah`) rebuilds and deploys on **every push to `main`**, including docs-only commits. Nothing runs your tests first. Prefer: work on a branch → run the six gates → merge → push. The speaking Worker (`learnmalaylah-speaking-lab-api`) is **not** auto-deployed; deploy it manually with `npx wrangler deploy --config workers/speaking-api/wrangler.toml`.
- **See what is live:** `CLOUDFLARE_ACCOUNT_ID=3ddb499a5adc63d83f23077e65f3fc05 npx wrangler deployments list --name learnmalaylah` (and `--name learnmalaylah-speaking-lab-api`).
- **Roll back:** `npx wrangler rollback <version-id> --name learnmalaylah` (instant; no rebuild). To go back to a known source state: `git checkout <tag>` (e.g. `practical-travel-companion-2026-12-30`) → build → `npx wrangler deploy --env=""`.
- **Emergency stop for AI speaking:** `/#/admin` → AI & Settings → kill switch (instant, no deploy); or set `EMERGENCY_DISABLE="true"` in `workers/speaking-api/wrangler.toml` and redeploy.
- **Owner analytics limits:** the "Learning & Private Beta Insights" card scans only the 150 most recently updated progress snapshots (D1 free-tier safety) and is therefore a sample, not a census.
- **Archives:** previous AI-generated backup archives (git bundle, sanitized migration zip, dev-artifacts zip) are remote-only files in the old Antigravity artifact folder; GitHub is the durable copy. MacBook commands to recreate a full backup yourself are in `docs/FINAL_SUBSCRIPTION_HANDOFF.md` §5.
