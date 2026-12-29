# LearnMalayLah — Rewarded Advertising Setup & Post-Beta Activation Guide

> **Current Status (Private Beta)**: Real advertising is **strictly disabled** (`liveRewardedAdsEnabled: false`).
> Zero third-party ad scripts (`gpt.js`) are loaded during Private Beta. The full modular Google Ad Manager (GPT) adapter, server-side reward verification, duplicate-claim protection, consent/age privacy settings, `public/ads.txt` template, and `/#/admin` kill switch are already built and tested so you can connect an approved advertising account after beta with minimal additional coding.

---

## 1. Product Policy & Architecture Summary

| Component | Implementation | File |
| :--- | :--- | :--- |
| **Google Ad Manager (GPT) Web Adapter** | Lazy-loaded `gpt.js` (`OutOfPageFormat.REWARDED`), `rewardedSlotReady`, `rewardedSlotGranted`, `rewardedSlotClosed`, `slotRenderEnded` (no-fill), 12s timeout, automatic `destroySlots()` cleanup | `src/engine/rewardedAds.ts` |
| **Simulated Beta Preview** | 5-second clearly labeled Private Beta preview (`SimulatedRewardedAdProvider`), zero external ad calls | `src/engine/rewardedAds.ts`, `src/components/RewardedAdModal.tsx` |
| **Consent & Age Protections** | Explicit user opt-in required; applies `pubads().setPrivacySettings({ nonPersonalizedAds, childDirectedTreatment, underAgeOfConsent })` before requesting any ad fill | `src/engine/rewardedAds.ts` |
| **Server-Side Reward Verification** | `POST /api/ads/reward-claim` validates Firebase auth, `liveRewardedAdsEnabled` / `testAdsEnabled`, `emergencyDisable`, unique `claimId` (`409` on duplicate replay), and daily cap (`429` over limit) in Cloudflare D1 (`rewarded_ad_claims`) | `worker/admin.ts`, `src/engine/platformApi.ts`, `src/components/HeartsModal.tsx` |
| **Configurable Advertising IDs** | Runtime-editable via `/#/admin` → **Hearts & Ads** (`gamNetworkCode`, `gamRewardedAdUnitPath`, `publisherVerificationTag`, `nonPersonalizedAdsDefault`, `underAgeRestricted`, `approvalStatus`) — **no code rebuild required** | `worker/admin.ts`, `src/pages/AdminPage.tsx` |
| **Publisher Verification (`ads.txt`)** | Served at `https://<your-domain>/ads.txt` from `public/ads.txt` (placeholder-only in Private Beta; zero fabricated publisher IDs) | `public/ads.txt` |
| **No-Fill, Cancel, Offline & Error Fallbacks** | Clean recovery message directing learners to **Free Heart Recovery Practice (+2 hearts, works offline)** with zero heart loss or punishment | `src/components/RewardedAdModal.tsx`, `src/components/HeartsModal.tsx` |

### Strictly Enforced Ad Guardrails
- **Allowed format**: Optional, user-initiated **rewarded ads only** (+3 hearts, default cap 5/day).
- **Forbidden formats**: Banner ads, forced interstitials, post-lesson forced ads, in-exercise ads, or autoplay ads.
- **Zero-cost fallback**: Learners can always restore hearts for free via **Free Practice (+2 hearts, works offline)** or automatic timed refill (+1 heart every 60 minutes).

---

## 2. Why Real Ads Are Disabled on `*.workers.dev` & Security Audit Findings

- **Domain requirement**: Google Ad Manager / AdSense site review generally requires a **top-level custom domain** that you own and control (shared subdomains like `*.workers.dev` are typically rejected). Because our Private Beta budget is **AED 0**, no custom domain has been purchased yet.
- **Reward Verification Security Audit (2026-12-29)**:
  - **Finding**: Google Publisher Tag (GPT) web rewarded slots (`OutOfPageFormat.REWARDED`) fire client-side browser events (`rewardedSlotGranted`) and do **not** natively issue a cryptographically signed Server-Side Verification (SSV) webhook like native AdMob SDKs. Therefore, **replay protection (`claimId` uniqueness) and daily caps alone are NOT sufficient proof of ad completion** — an authenticated user could forge a direct HTTP `POST` request to `/api/ads/reward-claim` or `/api/hearts/reward` without watching an ad.
  - **Mitigation Enforced**: Both `worker/admin.ts` (`GET /api/config/public`, `POST /api/ads/reward-claim`) and `worker/index.ts` (`POST /api/hearts/reward` with `source: "rewarded-ad"`) now enforce a server-only deployment gate (`REWARDED_AD_SSV_ENABLED === "true"`). While unset (default in Private Beta and production):
    1. `GET /api/config/public` clamps `liveRewardedAdsEnabled` to `false` even if accidentally toggled in `/#/admin`.
    2. `POST /api/ads/reward-claim` (`mode: "live"`) and `POST /api/hearts/reward` (`source: "rewarded-ad"`) return `HTTP 403`.
    3. `POST /api/ads/reward-claim` (`mode: "demo"`) is restricted to `privateBetaMode === true` AND `testAdsEnabled === true`.
    4. **Free Heart Recovery Practice (`+2` hearts, offline-capable) and automatic 60-minute heart refill (`+1` heart/hr) remain 100% available.**
  - **Before Live Activation**: Implement a cryptographic provider-verified SSV callback (or migrate rewarded inventory to a provider/wrapper supporting signed server-to-server reward tokens) before setting `REWARDED_AD_SSV_ENABLED="true"`.

---

## 3. Exact Step-by-Step Post-Beta Activation Checklist

Follow these steps **in order** once Private Beta is complete and you are ready to connect your approved Google Ad Manager account:

### Step 1 — Connect Your Custom Domain
1. Purchase/connect a custom domain (e.g., `learnmalaylah.com`) to your existing Cloudflare Worker (`learnmalaylah`) under **Cloudflare Dashboard → Workers & Pages → Custom Domains**.
2. Add the custom domain to **Firebase Console → Authentication → Settings → Authorized Domains** so Google Sign-In works on the new domain.

### Step 2 — Configure `public/ads.txt` & Publisher Verification
1. Sign in to **Google Ad Manager** (or Google AdSense linked to Ad Manager) and obtain your real Google Publisher ID (format: `pub-XXXXXXXXXXXXXXXX`).
2. Open `public/ads.txt` and uncomment/replace the placeholder line with your real publisher declaration:
   ```text
   google.com, pub-YOUR_REAL_PUBLISHER_ID, DIRECT, f08c47fec0942fa0
   ```
3. Commit and redeploy (`npm run build && npx wrangler deploy --env=""`).
4. Verify `https://<your-domain>/ads.txt` returns `HTTP 200` with your exact line.

### Step 3 — Create a Web Rewarded Ad Unit in Google Ad Manager
1. In **Google Ad Manager → Inventory → Ad units**, create a new ad unit (for example, `learnmalaylah_hearts_rewarded`).
2. Note your exact **Network Code** (e.g., `12345678`) and **Ad Unit Path** (e.g., `/12345678/learnmalaylah_hearts_rewarded`).
3. Configure a **Rewarded Web** line item / Ad Exchange rule targeting that ad unit, and confirm your site is marked **Ready / Approved** in Google Ad Manager.

### Step 4 — Review Privacy, Consent & Age Compliance
1. Review `src/pages/PrivacyPage.tsx` and `src/pages/TermsPage.tsx` to ensure they accurately disclose Google Ad Manager rewarded ads.
2. Keep **Non-Personalized Ads Default** (`nonPersonalizedAdsDefault: true`) and **Under-Age / Child-Directed Safe Treatment** (`underAgeRestricted: true`) enabled in `/#/admin` until/unless you integrate a Google-certified Consent Management Platform (CMP) for EEA/UK/age-gated personalized ads.
3. Never serve personalized behavioral ads to minors or unconsented learners.

### Step 5 — Enter Your IDs & Activate Live Rewarded Ads in `/#/admin` (Zero Code Changes Needed)
1. Sign in as the authorized owner and open **`/#/admin` → Hearts & Ads**.
2. Enter:
   - **GAM Network Code**: your digits-only network code.
   - **GAM Rewarded Ad Unit Path**: your exact path (must match `/<networkCode>/<unitName>`).
   - **Publisher Verification Tag**: your `pub-...` ID (optional tracking reference).
   - **Google Ad Manager Approval Status**: set to `Approved`.
3. Confirm **Daily Rewarded Ad Limit** (recommended `5`) and **Rewarded Ad Hearts** (recommended `3`).
4. Uncheck **Demo/Test Ads Enabled** and check **Live Rewarded Ads**.
5. Click **Save Hearts & Ads Config**.

The live app fetches `/api/config/public` automatically — the Google Ad Manager GPT adapter activates immediately for eligible online learners without needing another code deploy.

### Step 6 — Verify End-to-End Before Announcing
1. Sign in with a test account that has `< 5` hearts.
2. Open the **Hearts Modal** and tap **Watch Rewarded Ad**.
3. Confirm:
   - `gpt.js` loads only after tapping the button.
   - Closing the ad early awards **0 hearts** and shows the Free Practice fallback.
   - Completing the ad calls `POST /api/ads/reward-claim` (`200 OK`), grants `+3 hearts`, and logs the claim in D1 (`rewarded_ad_claims`).
   - Replaying the same `claimId` is rejected with `409 Conflict`.
   - Turning on **Emergency Kill Switch (Ads)** in `/#/admin` immediately disables all live ads (`503` on claim endpoint and hides live ad option in the UI).

---

## 4. Instant Emergency Disable (Kill Switch)

If you ever observe broken ad creatives, unexpected no-fill rates, or a policy notice:
1. Open **`/#/admin` → Hearts & Ads**.
2. Check **Emergency Kill Switch (Ads)** and click **Save Hearts & Ads Config**.
3. Server-side sanitization automatically forces `liveRewardedAdsEnabled = false`, `POST /api/ads/reward-claim` immediately returns `503`, and the UI hides rewarded ads while keeping **Free Practice (+2 hearts)** and timed refill working normally.
