# LearnMalayLah — Next Task & Current Checkpoint (`NEXT_TASK.md`)

> Read `AGENTS.md` → `docs/START_HERE.md` (definitive entry point) → `docs/FINAL_SUBSCRIPTION_HANDOFF.md` first. This file is the short "what now" list.

## Checkpoint (2026-12-30, final subscription handoff)

- **Repo:** `https://github.com/learnmalaylah/LearnMalayLah`, branch `main`. Final recovery tag: **`final-subscription-handoff-v2-2026-12-30`** (earlier tags, including `final-subscription-handoff-2026-12-30`, are preserved untouched).
- **Deployed application code:** commit `c27292c` (tag `practical-travel-companion-2026-12-30`). Everything after it is documentation only; Cloudflare Workers Builds nevertheless redeploys the main Worker on every push to `main`.
- **Live:** `https://learnmalaylah.learnmalaylah.workers.dev` (main Worker `learnmalaylah`) · `https://learnmalaylah-speaking-lab-api.learnmalaylah.workers.dev` (speaking Worker, version `1bbaa6df-0bc9-40c8-bb42-0cd202975bf5`). Current versions: `npx wrangler deployments list --name <worker>`.
- **Counts:** 312 lessons · 20 units/course · 2 chapters · 1,614 exercises · 623 vocabulary · 48 AI-speaking exercises · 104 phrasebook phrases · 9 culture cards · 12 real-life scenarios · 351 curriculum MP3s + 4 house-ad MP3s + 16 celebration MP3s.
- **Tests (fresh clone, Node v22.23.5):** 36/36 suites, 220/220 tests; typecheck, lint, curriculum validate, build and audio validate all pass (details in `docs/FINAL_SUBSCRIPTION_HANDOFF.md` §4).
- **Budget:** AED 0. Live rewarded ads OFF (`liveRewardedAdsEnabled:false`, `REWARDED_AD_SSV_ENABLED` unset); no payments.

## Immediate owner-only actions

1. Confirm/set secret `OWNER_ADMIN_UIDS` on **both** Workers (`docs/OWNER_TESTING_CHECKLIST.md` Steps 1 & 9) — cannot be verified from Git.
2. Download the offline backups from the old Antigravity artifact folder, then run the MacBook backup commands in `docs/FINAL_SUBSCRIPTION_HANDOFF.md` §5 and take a private D1 export (never commit it).
3. Test on a physical iPhone (Safari + installed PWA) and Android Chrome (`docs/OWNER_TESTING_CHECKLIST.md` Step 10).
4. Arrange native Malaysian review (`docs/CURRICULUM_REVIEW_QUEUE.md`, `/#/audio-review`, phrasebook/culture/placement/scenarios) and legal review of Privacy/Terms.
5. Keep Private Beta Mode ON during the beta; switch OFF before public launch (`docs/PUBLIC_LAUNCH_CHECKLIST.md`).

## Suggested next engineering work (none started)

- GitHub Actions CI running the 6 gates on PRs (Workers Builds currently deploys without test gating).
- Feature work in this order of value: fixes from physical-device testing → native-review corrections → Chapters 3–5 (`docs/FUTURE_CURRICULUM_ROADMAP.md`) → cryptographic rewarded-ad SSV (only with a custom domain + ad-network approval).
- Larger owner-insights sample (needs aggregate tables in D1 instead of scanning `user_progress`).

## Mandatory gates before any commit

```bash
npm ci
npm run typecheck && npm run lint && npm run test && npm run curriculum:validate \
  && npm run build && npm run audio:validate -- --check-dist
```

## Documentation reading order

1. `AGENTS.md` 2. `docs/START_HERE.md` 3. `docs/FINAL_SUBSCRIPTION_HANDOFF.md` 4. this file 5. `docs/OWNER_MANUAL.md` & `docs/OWNER_TESTING_CHECKLIST.md` 6. `docs/FUTURE_CURRICULUM_ROADMAP.md`, `docs/MARKETING_LAUNCH_KIT.md` 7. `docs/FREE_TIER_OPTIMIZATION.md`, `docs/AI_FINAL_HANDOFF.md` 8. `docs/ADVERTISING_SETUP.md`, `docs/PUBLIC_LAUNCH_CHECKLIST.md`.
