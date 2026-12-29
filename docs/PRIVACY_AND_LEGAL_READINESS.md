# LearnMalayLah — Privacy & Legal Readiness Audit (`docs/PRIVACY_AND_LEGAL_READINESS.md`)

> **Important Notice**: This document is a **technical readiness audit** comparing `src/pages/PrivacyPage.tsx` and `src/pages/TermsPage.tsx` against the actual LearnMalayLah implementation as of 2026-12-29. It is **not** legal advice and does **not** certify legal compliance (Malaysian PDPA, GDPR, UK GDPR, COPPA, or Apple/Google store policies). Both in-app pages remain explicitly labeled **"Draft — Pending Owner Review"** until reviewed by the owner and qualified legal counsel before public launch.

---

## 1. Implementation-vs-Draft Audit Matrix

| Area | Actual Technical Behavior in Codebase | Covered in Current Draft? | Action / Gap Flagged for Owner & Legal Review |
| :--- | :--- | :--- | :--- |
| **Guest Local Storage** | Stored exclusively on-device in IndexedDB (`learnmalaylah_db`) with localStorage fallback; zero PII uploaded. | Yes (`PrivacyPage` §1) | Accurate. |
| **Authentication (Firebase Auth)** | Optional Google Sign-In and Email/Password via Firebase (`learnmalaylah-85c6b`, Spark Free, Google Analytics disabled). | Yes (`PrivacyPage` §2) | **Gap**: Add explicit data controller contact email/identity and link to Google/Firebase Privacy Policy before public launch. |
| **Cloud Sync & Social (Cloudflare D1)** | Signed-in accounts sync XP, streaks, lesson progress, hearts, passport stamps, optional username, friends list, and opt-in weekly leaderboard rank to `learnmalaylah-db` (APAC region). Email addresses are never shown publicly. | Partially (`PrivacyPage` §2) | **Gap**: Explicitly disclose **Friends & Notifications** data (friend requests, encouragements/nudges) and **Cloudflare APAC data residency / international transfers**. |
| **First-Party Aggregate Analytics** | `POST /api/analytics/event` stores **only daily aggregate counters** (`date_key`, `event_name`, `total` in `daily_analytics`) — zero per-user tracking cookies, zero Google Analytics, zero third-party trackers. | **Missing** | **Gap**: Add a short plain-language disclosure explaining that anonymous daily aggregate feature counters (e.g., lessons completed per day) are stored in D1 without user identifiers or tracking cookies. |
| **In-App Problem Reporting / Feedback** | `POST /api/feedback` stores tester category, lesson/exercise ID, app version, coarse device category, and free-text description in D1 `feedback_reports` for owner triage in `/#/admin`. | **Missing** | **Gap**: Disclose that optional bug reports are stored for owner review and advise testers not to include sensitive personal data in feedback text. |
| **AI Speaking Processing (Beta)** | Optional, consent-gated, allowlist-restricted (`REQUIRE_BETA_ALLOWLIST="true"`). Compressed audio (`<= 128 KB`, max 10s) sent over HTTPS to `learnmalaylah-speaking-lab-api` → `@cf/openai/whisper-large-v3-turbo` (Cloudflare zero data retention). No audio/transcripts stored or logged; SW `NetworkOnly`. | Yes (`PrivacyPage` §4) | Accurate. Before opening publicly, verify Cloudflare's current Workers AI Data Processing Addendum (DPA) terms. |
| **Account Deletion & Data Export** | Signed-in users can export JSON locally and delete their account (`DELETE /api/account`, which wipes D1 profile/progress/friends/leaderboard/hearts + Firebase Auth user). | Partially (`PrivacyPage` §5 mentions local reset; `TermsPage` §2 mentions account deletion) | **Gap**: Add explicit cloud account deletion instructions directly to `PrivacyPage` §5, plus specify retention timelines for D1 backups and anonymized audit logs. |
| **Advertising Readiness** | Live commercial ads are **hard-blocked** (`liveRewardedAdsEnabled=false`, server `REWARDED_AD_SSV_ENABLED` unset). Private Beta shows 4 original 5-second Rimau house test ads (`HOUSE_TEST_ADS`) with **zero** third-party ad SDKs and **zero** commercial impressions. | Partially (`PrivacyPage` §2) | **Gap (Pre-Public Launch)**: Before enabling any real ad network, add a formal Cookie/CMP consent flow (GDPR/ePrivacy), disclose ad provider identifiers/SDKs, and update `ads.txt`. |
| **Younger-User Protections** | Opt-in weekly leaderboard requires 13+ confirmation (`ageConfirmed13Plus`); ad adapter defaults to `nonPersonalizedAdsDefault: true` and `underAgeRestricted: true`. No DOB or legal name collected. | Partially (`PrivacyPage` §2) | **Gap**: Have legal counsel confirm minimum age thresholds for Malaysia (PDPA / age of majority 18 vs 13/16 under GDPR/COPPA) and whether an explicit age-gate is needed on sign-up before public launch. |
| **Owner Moderation & Audit Logs** | `/#/admin` allows owner to suspend abusive accounts (`moderation_status = 'suspended'`, blocking mutations while preserving progress & self-delete) and logs owner actions in `admin_audit_logs`. | **Missing in Terms** | **Gap**: Add an account suspension / moderation clause and governing law / dispute contact clause to `TermsPage.tsx` before public launch. |

---

## 2. Pre-Public-Launch Legal Action Items (Owner Only)
1. Add an official **contact email** (e.g., `privacy@<your-domain>` or dedicated owner contact) to both `PrivacyPage.tsx` and `TermsPage.tsx`.
2. Update `PrivacyPage.tsx` to include the 4 missing disclosures noted above (aggregate daily counters, feedback inbox storage, friends/nudges + APAC hosting, and cloud account deletion steps).
3. Update `TermsPage.tsx` to include account suspension/moderation grounds, governing law (Malaysia), and effective date.
4. Have qualified legal counsel review both documents before switching from Private Beta to Public Launch.
