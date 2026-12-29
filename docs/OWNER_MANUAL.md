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

### One-Time Owner Authorization
1. Sign in at `https://learnmalaylah.learnmalaylah.workers.dev/#/auth` and visit `/#/admin`.
2. Copy your Firebase UID from the fail-closed `403` screen.
3. Run once:
   ```bash
   CLOUDFLARE_ACCOUNT_ID=3ddb499a5adc63d83f23077e65f3fc05 npx wrangler secret put OWNER_ADMIN_UIDS
   ```

### What You Can Control Live in `/#/admin`
- **Curriculum Editor (CSV)**: Download the CSV template, add/edit lessons or vocabulary, click **Validate (Dry Run)**, save a versioned draft, **Publish** live, or **Rollback** to any earlier release — no code deploy needed.
- **Audio Review**: Track human review status of the 351 audio clips (`unreviewed` → `approved` / `needs-fix`).
- **Hearts & Ads**: Adjust max hearts, refill interval, practice reward (`+2`), emergency kill switch, and ad settings. *(Note: live rewarded ads remain server-blocked until cryptographic SSV is implemented — see Section 6.)*
- **AI Speaking**: Toggle public speaking, adjust per-user cap (hard-clamped `<= 10/day`) and global Neuron cap (hard-clamped `<= 8,000/day`), or trigger **Emergency Disable**.
- **Feedback Inbox & Users**: Triage tester bug reports, search learners, suspend/restore accounts, toggle `premium-preview` entitlements (zero billing), and inspect immutable `admin_audit_logs`.
- **App Settings**: Maintenance mode, Private Beta mode, global announcement banner, leaderboards ON/OFF, friends ON/OFF.

---

## 3. Working With Free Antigravity or Another AI Coding Assistant

When opening a fresh session (with no memory of previous chats), give the assistant this starter prompt:
> *"Clone/open `learnmalaylah/LearnMalayLah` on `main`. Read `AGENTS.md`, `NEXT_TASK.md`, `docs/OWNER_MANUAL.md`, and `docs/AI_FINAL_HANDOFF.md` before making changes. Maintain AED 0 spend and run `npm run typecheck && npm run lint && npm run test && npm run curriculum:validate && npm run build && npm run audio:validate -- --check-dist` before committing."*

Never paste API tokens, passwords, or private keys into chat or Git files. Provide a scoped `CLOUDFLARE_API_TOKEN` only via secure credential storage when deploying or applying D1 migrations.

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

### Speaking API Worker Deploy & Beta Allowlist
```bash
# Deploy speaking worker
CLOUDFLARE_ACCOUNT_ID=3ddb499a5adc63d83f23077e65f3fc05 npx wrangler deploy --config workers/speaking-api/wrangler.toml

# Update beta tester allowlist (comma-separated emails)
CLOUDFLARE_ACCOUNT_ID=3ddb499a5adc63d83f23077e65f3fc05 npx wrangler secret put BETA_ALLOWLIST_EMAILS --config workers/speaking-api/wrangler.toml
```

### Instant Rollback Options
- **Cloudflare Worker Rollback (seconds)**: `CLOUDFLARE_ACCOUNT_ID=3ddb499a5adc63d83f23077e65f3fc05 npx wrangler rollback`
- **Git Checkpoint Rollback**: Use preserved tags `pre-final-beta-release-2026-12-29` (`3a9a1f7`) or `pre-sprint-main-backup-2026-12-28` (`4b607dc`), then rebuild and deploy.

---

## 5. Managing Firebase, Cloudflare & Monitoring Free-Tier Quotas (AED 0)

| Service | Free Tier Limit | How to Monitor | Built-In Guardrail |
| :--- | :--- | :--- | :--- |
| **Cloudflare Workers** | 100,000 req/day | Cloudflare Dashboard → Workers & Pages | Edge static assets; 60 req/min per-UID rate limit |
| **Cloudflare D1** | 5M reads/day, 100k writes/day, 5 GB | Cloudflare Dashboard → Storage & Databases → D1 | Indexed queries; daily aggregated analytics |
| **Cloudflare Workers AI** | 10,000 Neurons/day | Cloudflare Dashboard → AI → Workers AI | Durable Object hard cap: `8,000 Neurons/day` + `10 attempts/user/day` + `10s` max clip |
| **Firebase Auth** | Spark Free (50k MAU) | Firebase Console → Authentication → Usage | Keep on Spark plan; restrict browser key in Google Cloud Console to `learnmalaylah.learnmalaylah.workers.dev/*` + Identity Toolkit & Token Service APIs |

---

## 6. Future Advertising Activation (Security Prerequisite)

Real ads and payments are **strictly disabled** during Private Beta (`liveRewardedAdsEnabled: false`, `REWARDED_AD_SSV_ENABLED` unset). Do **not** activate live rewarded ads until ALL four gates in `docs/ADVERTISING_SETUP.md` are met:
1. Custom domain connected to Cloudflare Worker + Firebase Authorized Domains + verified `public/ads.txt`.
2. Approved Google Ad Manager account & Rewarded Ad Unit configured.
3. **Cryptographic Provider Server-Side Verification (SSV)** implemented (replay protection alone cannot prevent client-forged reward claims; `worker/admin.ts` and `worker/index.ts` block live rewarded-ad claims until `REWARDED_AD_SSV_ENABLED="true"` is deployed with real SSV).
4. Legal review of Privacy Policy & Terms of Use completed (and non-personalized / child-safe defaults preserved for minors).
