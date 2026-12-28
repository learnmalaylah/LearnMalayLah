# LearnMalayLah — Heart System & Rewarded Advertisement Guide

## 1. Centrally Configurable Heart System (`src/config/heartsConfig.ts`)

| Rule | Default Value | Notes |
| :--- | :---: | :--- |
| Maximum Hearts | `5` | Capped for free tier; `unlimitedHearts` ready for future entitlements |
| Starting Hearts | `5` | Granted to all new guest and registered learners |
| Incorrect Graded Answer | `-1` | First-pass graded mistakes only; retries, replays, & teaching screens cost `0` |
| In-Progress Lesson Protection | Enabled | Learners can always finish an already-started lesson even if hearts hit `0` |
| New Lesson Gate | `>= 1` heart | At `0` hearts, opens `HeartsModal` with instant Free Practice & timer |
| Auto-Refill | `+1` / `60 min` | Deterministic calculation with backward clock-rollback guard |
| Free Heart Recovery Practice | `+2` hearts | `/practice-hearts` (3–5 questions from mistakes/due SRS, **works 100% offline**, `0` hearts risked) |
| Rewarded Ad Recovery | `+3` hearts | Optional, capped at `5`, max `5/day`, `30s` cooldown, idempotent `transactionId` |

## 2. Rewarded Advertisement Infrastructure (`src/engine/rewardedAds.ts`)

- **Private Beta Default**: `VITE_FLAG_LIVE_ADS=false` — **zero real ad networks are loaded or billed during Private Beta**.
- **Test Mode**: `SimulatedRewardedAdProvider` + `RewardedAdModal` provides a clearly badged *"Test Ad Preview (Private Beta)"* overlay so you can verify opt-in UX, cancel (`0` hearts), completion (`+3` hearts), offline blocking, and daily frequency caps safely.
- **Offline Behavior**: Rewarded ads never attempt to load offline; the UI directs learners to Free Heart Recovery Practice (`+2` hearts, 100% offline).

## 3. Future Production Activation (Google Ad Manager Mobile Web)

Do **not** enable `VITE_FLAG_LIVE_ADS=true` until all requirements below are completed:

1. Obtain an approved **Google Ad Manager** (or Google AdSense for Platforms / H5 Games) account with mobile-web rewarded inventory enabled.
2. Create a mobile-web Rewarded Ad Unit and set `VITE_GAM_REWARDED_AD_UNIT` in Cloudflare production env vars.
3. Implement Google Publisher Tag (`googletag.defineOutOfPageSlot(..., googletag.enums.OutOfPageFormat.REWARDED)`) inside `GoogleAdManagerRewardedProvider` with server-side reward verification (SSV) via `/api/hearts/reward`.
4. Configure regional privacy consent (CMP / GDPR / PDPA) and ensure **non-personalized / child-safe ad tags** are enforced for younger learners (`ageConfirmed13Plus === false`).
5. Toggle `VITE_FLAG_LIVE_ADS=true` and `VITE_FLAG_SIMULATED_ADS=false` in production.

## 4. Future Monetization Entitlements (Stage 10 — Inactive in Beta)

`EntitlementsState` (`tier: 'free' | 'premium'`, `unlimitedHearts`, `adFree`, `extraFeatures`) is persisted in both IndexedDB v3 and Cloudflare D1 `users`, ready for future subscriptions without exposing any unfinished payment screens or billing prompts during Private Beta.
