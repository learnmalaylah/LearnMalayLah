# LearnMalayLah — Rewarded Advertising Setup & Approval Guide (`docs/ADVERTISING_SETUP.md`)

## 1. Ad Policy & Product Architecture

- **Format**: Optional **rewarded advertisements ONLY** (user explicitly opts in to earn +3 hearts, capped at 5/day, with free practice + 60-min auto-refill always available).
- **Strictly Forbidden**: Banner ads, forced interstitials, post-lesson forced ads, in-exercise ads, or autoplay ads.
- **Private Beta Default**: `liveRewardedAdsEnabled = false` everywhere. Zero third-party ad SDKs are loaded while disabled.

## 2. Google Product Comparison (Official Architecture)

| Product | Use Case | Fits Custom Heart Rewards on Web? |
| :--- | :--- | :--- |
| **Google AdSense (Display)** | Automatic content display ads | **No** — incentivizing display clicks/views violates AdSense policy. |
| **Google AdSense Offerwall** | Publisher content-unlock messages | Limited — not designed for custom per-heart game reward callbacks. |
| **Google Ad Manager (GPT Web Rewarded)** | Supported web rewarded slots (`OutOfPageFormat.REWARDED`) | **Yes (Recommended for Web)** — provides `rewardedSlotGranted` event + server-side claim endpoint (`/api/ads/reward-claim`). |
| **Google AdMob** | Native iOS/Android rewarded ads | Future native app wrapper only. |

## 3. Free `workers.dev` Domain Eligibility Blocker

- **Current Status**: `not-submitted` (and likely `domain-blocked` if submitted on `*.workers.dev`).
- Google AdSense and Google Ad Manager generally require a **top-level custom domain** that you own and control (shared subdomains such as `*.workers.dev` are typically rejected during site review).
- **Zero-Budget Decision**: Per the strict **AED 0** budget, we did **not** purchase a custom domain. The complete provider-independent rewarded-ad interface (`src/engine/rewardedAds.ts`), server-side replay-protected claim API (`POST /api/ads/reward-claim`), daily cap enforcement, and `/#/admin` kill switch are preserved and ready to activate once you attach a custom domain and receive Google approval.

## 4. Pre-Activation Checklist (Required Before Turning Live Ads ON)

1. Complete Private Beta and attach a custom domain when budget permits.
2. Add your real publisher `ads.txt` to `public/ads.txt` (never fabricate publisher IDs).
3. Complete Google Ad Manager site verification & policy approval.
4. Review age-appropriate consent & privacy disclosures (`PrivacyPage.tsx`, `TermsPage.tsx`) — never serve personalized ads to ineligible younger learners.
5. Enable `liveRewardedAdsEnabled` in `/#/admin` → **Hearts & Ads** (reversible instantly via Emergency Kill Switch).
