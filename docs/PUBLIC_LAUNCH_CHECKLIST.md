# LearnMalayLah — Public Launch Readiness Checklist (`docs/PUBLIC_LAUNCH_CHECKLIST.md`)

## 1. Curriculum & Audio Quality
- [x] 10 thematic Malaysian Adventure units implemented for both English → Malay (53 lessons) and Malay → English (51 lessons) = **104 playable lessons, 574 exercises, 227 vocabulary items**
- [x] Dedicated grammar lessons covering pronouns, `kita`/`kami`, `mahu`/`nak`, `bukan`/`tidak`/`tak`, `ini`/`itu`, word order, classifiers, question words, time markers (`sudah`/`sedang`/`akan`), plurals/prefixes, and everyday particles (`lah`/`kan`/`pun`)
- [x] Listen & Learn everyday Malaysian stories across Units 1–10 with captions, Slow playback, and comprehension checks
- [x] 24 complete-phrase AI speaking exercises across Units 1–10 (server-side 10/day user cap & 8,000 Neuron/day global cap)
- [ ] Native Malaysian educator linguistic review of `docs/CURRICULUM_REVIEW_QUEUE.md` (currently `REVIEW_REQUIRED`)
- [ ] 100% audio clip coverage verified via `npm run audio:validate -- --check-dist`

## 2. Owner Operations & Security
- [ ] Authorize owner Firebase UID via `npx wrangler secret put OWNER_ADMIN_UIDS`
- [x] Fail-closed `/api/admin/*` routes, audit logging, and hard AED 0 runtime config ceilings verified
- [x] Pre-sprint rollback tag `pre-sprint-main-backup-2026-12-28` pushed to GitHub
- [x] Edge `Cache-Control: no-cache` headers on `index.html` / `sw.js`, `PwaUpdateBanner`, and chunk-error recovery live

## 3. Physical Smartphone & Beta Verification
- [ ] Physical iPhone Safari + Installed iOS PWA verification (`docs/MOBILE_TESTING_CHECKLIST.md`)
- [ ] Physical Android Chrome + Installed Android PWA verification
- [ ] After phone checks pass, switch `REQUIRE_BETA_ALLOWLIST` from `"true"` to `"false"` on `workers/speaking-api`

## 4. Legal, Privacy & Future Monetization
- [ ] Owner legal review of `PrivacyPage.tsx` and `TermsPage.tsx` (remove draft banner once approved)
- [x] Live rewarded ads strictly OFF (`liveRewardedAdsEnabled: false`) during Private Beta
- [ ] Optional future custom domain + Google Ad Manager approval (see `docs/ADVERTISING_SETUP.md`)
