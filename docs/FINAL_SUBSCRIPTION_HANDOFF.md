# LearnMalayLah — Final Subscription Migration, Preservation & Handoff (`docs/FINAL_SUBSCRIPTION_HANDOFF.md`)

> **Date:** 2026-12-30 · **Final recovery tag:** `final-subscription-handoff-v2-2026-12-30` (the earlier `final-subscription-handoff-2026-12-30` is preserved and was **not** moved)
> **Incremental cost:** **AED 0** (free tiers only; no billing, paid APIs, live ads or payments)
> **Entry point for new agents:** `docs/START_HERE.md` (architecture, inventory, commands, limitations, copy-ready prompts). This file is the *checkpoint record*: exactly what was deployed, what was verified, what was not.

---

## 1. Checkpoint: Git vs. deployed application

| Item | Value |
| :--- | :--- |
| Application code deployed to production | **`c27292c`** — *Merge feature/practical-travel-companion into main* (tag `practical-travel-companion-2026-12-30`). All application code (src/, worker/, workers/, public/, migrations/) is byte-identical from `c27292c` to the final commit; later commits are **documentation only** |
| Docs commit before final handoff | `950ba66` — owner manual + launch checklist (verified as `origin/main` at start of the final session) |
| Final handoff commit / tag | The commit tagged `final-subscription-handoff-v2-2026-12-30` (see the tag on GitHub: `git rev-parse final-subscription-handoff-v2-2026-12-30^{commit}`) |
| Workers Builds behaviour | Cloudflare Workers Builds **redeploys the main Worker on every push to `main`**, including docs-only pushes. After `950ba66` two automatic builds ran (`50ddd0df…`, `8576a069…`) on top of the manual deploy `ecc849e4-ca7c-4400-b9eb-cf0c9b80adef` of `c27292c`. Their bundles differ only in hashes: the Cloudflare build does not inject `VITE_ENABLE_SPEAKING_LESSONS`/`VITE_SPEAKING_API_URL`, but the same values are the in-code defaults (`src/ai/flags.ts`), so behaviour is identical (verified: live bundle contains the speaking Worker URL; `PlacementPage-CYao7TBd.js` and `PhrasebookPage-Cwc1XX8h.js` return 200) |
| Speaking Worker | `learnmalaylah-speaking-lab-api` version `1bbaa6df-0bc9-40c8-bb42-0cd202975bf5` (deployed 2026-12-30 11:20 UTC; unchanged since). `GET /health` → `ok:true`, Whisper `@cf/openai/whisper-large-v3-turbo`, `privateBetaMode:true`, limits 3 / 10 / 30, `usableDailyNeuronCap: 8000`, 10 s / 262,144 B audio caps; `GET /quota` unauthenticated → 401 (fail-closed) |
| Main Worker config | `/api/config/public`: `aiSpeaking` 3/10/30, 8,000 Neurons, `emergencyDisable:false`; `liveRewardedAdsEnabled:false`; `/api/admin/overview` unauthenticated → 401 |
| Current live version | Always check: `CLOUDFLARE_ACCOUNT_ID=3ddb499a5adc63d83f23077e65f3fc05 npx wrangler deployments list --name learnmalaylah` |

Branches on GitHub (all preserved, none deleted/force-pushed): `main`; `feature/ai-speaking-integration` (fully merged); `feature/animated-house-ads`, `feature/ui-beta-refinement`, `feature/personalized-real-life-practice`, `feature/practical-travel-companion` (fully merged, 0 commits unique); **`feature/ai-speech-experiments`** (66 commits ahead of / 12 behind `main` — offline ONNX/WASM ASR research, **intentionally never merged**; no model weights in `dist/`).
Workspace audit at the start of the final session: working tree clean, no stash, no untracked files, local `main` = `origin/main`, every local branch is already on `origin`.

## 2. Infrastructure summary (identifiers only)

See `docs/START_HERE.md` §2 and §5 for the full table and secret *names*. In short: GitHub `learnmalaylah/LearnMalayLah`; Cloudflare account `3ddb499a5adc63d83f23077e65f3fc05`; Workers `learnmalaylah` (PWA assets + API + admin + service binding) and `learnmalaylah-speaking-lab-api` (Workers AI Whisper + SQLite Durable Object `QuotaGuardDO`); D1 `learnmalaylah-db` (`34a639d8-dbb0-43fe-a2f5-89e16b30d8bb`; migrations `0001`, `0003`, `0004` — the missing 0002/0005 numbers were never used); Firebase project `learnmalaylah-85c6b`. Nothing in this stack depends on Antigravity.

## 3. What the final application contains

312 lessons / 20 units per course / 2 published chapters / EN→MS (157) and MS→EN (155); 1,614 exercises; 623 vocabulary items; 48 AI-speaking exercises (24 lessons); 351 curriculum MP3s + 4 house-ad MP3s + 16 celebration MP3s; adaptive Whisper speaking + basic Web Speech fallback; private-beta Google learners 10/day, owner 30/day, public 3/day (runtime-configurable); hearts (+1 per 3-correct combo, unlimited free beta gift, +3 house ad); 4 animated house test ads; Celebration Experience V3; Smart Review + dashboard recommendation; 12 branching Real-Life Practice scenarios; categorized diagnostic explanations; daily goals + 3 daily quests; optional Placement assessment; 104-phrase offline Travel Phrasebook; 9 culture cards; personal vocabulary notebook (favourites, collections, flashcards, CSV/JSON export); Destination Guides + Travel Passport; owner admin (analytics, feedback, curriculum/audio tools, speaking controls); Chapters 3–5 roadmap (docs only); Firebase auth, IndexedDB offline PWA, D1 cloud sync, leaderboard/friends, account deletion.

## 4. Verification record

**Fresh-checkout portability test** (new `git clone` of `origin/main` at `950ba66` into an empty directory, Node v22.23.5): results are in §4.1.

### 4.1 Results (2026-12-30, fresh `git clone` of `origin/main` @ `950ba66`, empty directory, Node v22.23.5, npm 11/12 as shipped with Node 22)

| Step | Result |
| :--- | :--- |
| `npm ci` | Pass (exit 0). npm warns that 4 package install-scripts are blocked (`@firebase/util`, `esbuild`, `protobufjs`, `workerd`); build/test do not need them. 4 moderate **dev-only** audit advisories (see limitations) |
| `npm run typecheck` | Pass, 0 errors |
| `npm run lint` | Pass, 0 errors |
| `npm run test` | Pass — **36/36 test files, 220/220 tests** (≈52 s) |
| `npm run curriculum:validate` | Pass — 312 lessons (157 EN→MS, 155 MS→EN), 1,614 exercises, 623 vocab (all `REVIEW_REQUIRED`), 51 illustrations, 0 errors |
| `npm run build` | Pass — Vite production build + PWA precache (56 entries) |
| `npm run audio:validate -- --check-dist` | Pass — 352/352 unique clips, 623/623 vocab audio, 1,550/1,550 exercise audio, 242/242 listening audio, 4/4 house-ad tracks, 16/16 gamification MP3s, 351 valid MP3s (0 corrupt, 0 silent, ≈5.4 MB), all `dist/` files present |

No failures occurred. The fresh clone was made *before* the final documentation commit; the final commit changes documentation files only (no source, config, curriculum, audio or lockfile changes), which `git diff --stat c27292c..<final-tag> -- src worker workers public migrations package.json package-lock.json wrangler.toml` confirms is empty.



## 5. Backups (all sanitized: no secrets, no `.env`, no `.sql` data exports, no UIDs/emails)

GitHub itself is the primary backup: `git clone https://github.com/learnmalaylah/LearnMalayLah.git` yields all source, curriculum, audio, illustrations, animations (CSS/SVG/React), migrations, lockfile, Worker configs, tests and docs. Offline copies generated in this session are **remote-only files** in the Antigravity artifact directory (they may not survive the subscription ending — download them while you still can):

| File | Purpose |
| :--- | :--- |
| `learnmalaylah-full-repo-FINAL-2026-12-30.bundle` | `git bundle --all` (every branch + tag) |
| `learnmalaylah-sanitized-migration-FINAL-2026-12-30.zip` | Docs, migrations, Worker/wrangler configs, `.env.example`, curriculum summaries (no secrets) |
| `learnmalaylah-dev-artifacts-FINAL-2026-12-30.zip` | Non-repo dev evidence: QA screenshots/reports from this conversation |
| `learnmalaylah-final-manifest-2026-12-30.txt` | Sizes + SHA-256 for the files above |

Earlier archives from previous handoff steps remain in the same folder. Previous attempts to upload archives as GitHub release assets failed and were **not** retried.

**Recreate the full backup yourself on your MacBook (no Antigravity needed):**
```bash
mkdir -p ~/LearnMalayLah-backup && cd ~/LearnMalayLah-backup
git clone --mirror https://github.com/learnmalaylah/LearnMalayLah.git LearnMalayLah.git   # all branches + tags + history
git clone https://github.com/learnmalaylah/LearnMalayLah.git LearnMalayLah && cd LearnMalayLah && git fetch --all --tags
git bundle create ../learnmalaylah-full-$(date +%F).bundle --all && cd ..
git bundle verify learnmalaylah-full-*.bundle
git clone git@github.com:learnmalaylah/learnmalaylah-marketing-studio.git 2>/dev/null || git clone https://github.com/learnmalaylah/learnmalaylah-marketing-studio.git   # private; needs GitHub login
shasum -a 256 *.bundle > SHA256SUMS.txt
# PRIVATE production data (never put in Git or share):
CLOUDFLARE_ACCOUNT_ID=3ddb499a5adc63d83f23077e65f3fc05 npx wrangler d1 export learnmalaylah-db --remote --output="$HOME/LearnMalayLah-backup/PRIVATE-d1-$(date +%F).sql"
```

## 6. Marketing repository checkpoint

Private repo `learnmalaylah/learnmalaylah-marketing-studio` (`main`) holds Series A (4 animated lessons), B (4 food/culture), C (5 flashcard carousels), D (2 app demos), render scripts and README, each with MP4/PNG, `spec.json`, `stage.html`, captions and scripts. In this session it was topped up with `series-e-app-showcases/` (3 promo videos, 3 app showcase videos incl. Celebration V3, promo/ad screenshots) — see its README. Marketing video archives are **not** in the app repo.

## 7. Unresolved issues & honest limitations

Full list: `docs/START_HERE.md` §10. Highlights: no physical-device testing was ever done; no native linguistic/audio/legal review; Whisper ms-MY accuracy unvalidated; owner analytics sample only the 150 most recent progress snapshots; owner activation (`OWNER_ADMIN_UIDS` on both Workers) unverifiable from Git; travel-companion features were verified by unit tests and live asset checks, not visual browser QA; ads/payments intentionally off; every push to `main` auto-deploys without test gating.

## 8. Owner-only tasks (in priority order)

1. Confirm/set `OWNER_ADMIN_UIDS` on **both** Workers (`docs/OWNER_TESTING_CHECKLIST.md` Steps 1 & 9).
2. Download the offline backups above, run the MacBook backup commands, and store a private D1 export outside Git.
3. Physical iPhone + Android test (`docs/OWNER_TESTING_CHECKLIST.md`, `docs/MOBILE_TESTING_CHECKLIST.md`).
4. Native Malaysian review: `docs/CURRICULUM_REVIEW_QUEUE.md`, `/#/audio-review`, phrasebook/culture/placement/scenario content.
5. Legal review of Privacy/Terms; keep Private Beta Mode ON during beta; switch OFF before public launch.
6. Keep ads/payments OFF until custom domain + `ads.txt` + ad-network approval + cryptographic SSV exist.

## 9. Can the app be maintained without this Antigravity account?

**Yes.** Production runs entirely on Cloudflare (Workers, D1, Durable Objects, Workers AI), Firebase Auth and GitHub. Source, docs, audio, assets, migrations and tests are in GitHub; any developer or agent can clone, `npm ci`, verify and deploy using their own scoped Cloudflare API token. **Remaining dependencies (honest):** the founder's GitHub, Cloudflare and Firebase/Google accounts; the Cloudflare Workers Builds configuration and Worker secrets (dashboard-only, not in Git); remote-only artifact archives in this account; and human review that no AI can substitute.

## 10. Copy-ready prompts

See `docs/START_HERE.md` §11 (new Antigravity account and Codex).
