# LearnMalayLah — Free-Tier Optimization, Capacity & Future Advertising Guide

> **Budget Constraint**: **AED 0** recurring cost across Firebase Spark, Cloudflare Workers Free, Cloudflare D1 Free, and Cloudflare Workers AI Free.

---

## 1. Free-Tier Architecture & Implemented Optimizations (2026-12-29)

| Service | Free Daily / Monthly Quota | Implemented Optimization | Estimated Beta Capacity |
| :--- | :--- | :--- | :--- |
| **Cloudflare Workers** | 100,000 req/day | Static assets & 351 MP3s served directly from Cloudflare Edge (`[assets]`), bypassing Worker compute; `60 req/min` per-UID rate limit | ~5,000–10,000 daily sessions |
| **Cloudflare D1 (`learnmalaylah-db`)** | 5,000,000 reads/day, 100,000 writes/day, 5 GB storage | Edge/browser `Cache-Control: public, max-age=60, stale-while-revalidate=300` on `/api/config/public`, `/api/curriculum/published`, `/api/audio/overrides`; 1h cache on `/api/audio/override/:id`; 5-minute client TTL cache + in-flight deduplication; 60s client analytics deduplication; indexed tables (`0001`, `0003`, `0004`) | ~2,000–5,000 daily active learners |
| **Cloudflare Workers AI (`whisper-large-v3-turbo`)** | 10,000 Neurons/day (46.63 Neurons/min, 00:00 UTC reset, no paid overage on Free plan) | Durable Object `QuotaGuardDO`: **8,000 Neurons/day** hard cap (>=20% reserve), **Google Sign-In only**, **default & hard max 2 attempts/user/day** with rolling 7-day adaptive auto-adjustment (`0`, `1`, `2`), atomic pre-inference reservation + conservative reconciliation, per-user in-flight lock, **10s** max clip, fail-closed | ~400–500 active Google speaking learners/day (at 2/day) or ~850–1,000/day (adaptive 1/day) |
| **Firebase Auth (`learnmalaylah-85c6b`)** | Spark Free (50,000 MAU) | Lazy-loaded `firebase/auth` SDK (0 KB loaded on guest boot); Google Sign-In + Email/Password only; zero billing card attached | Up to 50,000 monthly active accounts |

### Verified Efficiency Checks
- **Zero background polling**: `PlatformRuntimeHydrator` performs a single parallel boot fetch (skipped offline) and never polls on an interval.
- **Audio bandwidth**: 351 pre-generated Kore (`ms-MY`) & Aoede (`en-US`) MP3s (`5.56 MB` total) are cached locally in Workbox Range-enabled Cache Storage (`learnmalaylah-audio-v4`) and decoded into a bounded 40-entry RAM cache (`src/engine/speech.ts`).
- **Offline & Quota Graceful Degradation**: Offline learners keep full access to downloaded lessons, Free Heart Recovery Practice (`+2` hearts), and local IndexedDB progress; when AI speaking quota exhausts, the UI switches seamlessly to **Type instead** / **Skip speaking** with zero punishment.

---

## 2. Future Advertising Compatibility & Alternatives Audit

### What Is Reusable From Our Current Google Ad Manager (GPT) Integration
- Modular `RewardedAdProvider` interface (`src/engine/rewardedAds.ts`), lazy `gpt.js` script loader (never loaded on boot), consent & under-age privacy flags (`nonPersonalizedAds`, `childDirectedTreatment`, `underAgeOfConsent`), no-fill/cancel/timeout fallback to Free Practice, `public/ads.txt`, and `/#/admin` kill switch.

### Verification Limitation (Why Live Ads Remain Server-Blocked)
- Standard web GPT rewarded slots (`OutOfPageFormat.REWARDED`) fire client-side browser events (`rewardedSlotGranted`) without a cryptographically signed Server-Side Verification (SSV) webhook. Replay protection (`claimId`) alone cannot prove a browser actually watched an ad.
- Therefore, `REWARDED_AD_SSV_ENABLED` remains unset on the Worker, blocking live rewarded-ad claims (`403`) until genuine provider SSV is implemented.

### Recommended Post-Beta Monetization Alternatives to Investigate
1. **Wrapped Mobile App (Capacitor / React Native) + Google AdMob Rewarded SSV**: Native AdMob SDKs send ECDSA-signed SSV callbacks directly from Google's servers to your Cloudflare Worker — fully solving client forgery.
2. **Optional Supporter / Premium Tier (Stripe / Paddle / App Store)**: `EntitlementsState` (`free | premium`, `unlimitedHearts`, `adFree`) is already built into D1 and `/#/admin` (`premium-preview`) with zero payment UI exposed during beta.
3. **Institutional / Corporate / Tourism Sponsorships**: Clean Malaysian cultural sponsorships (e.g., language schools, expat relocation guides) with zero behavioral tracking.
