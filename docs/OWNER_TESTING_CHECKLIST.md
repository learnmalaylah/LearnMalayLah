# LearnMalayLah — Simple Owner Testing & Launch Checklist (`docs/OWNER_TESTING_CHECKLIST.md`)

A single, beginner-friendly step-by-step guide so you can test everything on your own iPhone and MacBook without needing a coding assistant.

**Live Website**: `https://learnmalaylah.learnmalaylah.workers.dev`  
**Owner Admin Dashboard**: `https://learnmalaylah.learnmalaylah.workers.dev/#/admin`  
**Full-Screen Ad Preview Lab**: `https://learnmalaylah.learnmalaylah.workers.dev/#/lab`  
**Audio Review Lab**: `https://learnmalaylah.learnmalaylah.workers.dev/#/audio-review`

---

## Step 1 — Activate Your Owner Admin Dashboard (2 Minutes)
1. Open `https://learnmalaylah.learnmalaylah.workers.dev/#/auth` on your MacBook and sign in with your permanent LearnMalayLah Google/Email account.
2. Open `https://learnmalaylah.learnmalaylah.workers.dev/#/admin`. You will see a locked `403` screen showing **Your signed-in Firebase UID**. Copy that UID.
3. On your MacBook Terminal (inside your cloned `LearnMalayLah` folder with a temporary scoped `CLOUDFLARE_API_TOKEN` from Cloudflare Dashboard → My Profile → API Tokens):
   ```bash
   CLOUDFLARE_ACCOUNT_ID=3ddb499a5adc63d83f23077e65f3fc05 npx wrangler secret put OWNER_ADMIN_UIDS
   ```
   Paste your UID and press Enter.
4. Refresh `/#/admin`. Confirm you see all 7 tabs: **Overview**, **Users**, **Curriculum**, **Audio**, **Hearts & Ads**, **AI Speaking**, and **Feedback**.

---

## Step 2 — Test on Your iPhone & Computer (10 Minutes)
### On Your iPhone (Safari + Installed App)
- [ ] Open `https://learnmalaylah.learnmalaylah.workers.dev` in **Safari**.
- [ ] Tap **Share (↑)** → **Add to Home Screen** → open LearnMalayLah from your Home Screen icon.
- [ ] Tap **Get Started** → pick **Malaysian Malay** → **Continue as Guest**.
- [ ] Confirm **Unit 1** is open and **Unit 2+** clearly invites you to create a free account.
- [ ] Open **Unit 1 Lesson 1**:
  - Toggle your iPhone side mute switch OFF and tap **Listen** and **Slow** — confirm clear Kore Malay audio with zero clipping or overlap.
  - Answer 1 question right and 1 question wrong — confirm Rimau reacts cleanly without forcing you to scroll.
- [ ] Toggle **Dark Mode** (top-right moon icon) and confirm every button, text label, and roadmap trail stays easy to read.
- [ ] Turn on **Airplane Mode** after tapping **Settings → Download for Offline Learning** — confirm Unit 1 Lesson 1 still opens and plays offline. Turn Airplane Mode back off.

### On Your MacBook (Chrome / Safari)
- [ ] Open `https://learnmalaylah.learnmalaylah.workers.dev` at desktop width.
- [ ] Confirm all 5 primary navigation tabs (`Learn`, `Review`, `Vocabulary`, `Leaderboard`, `Profile`) load smoothly without errors.
- [ ] Open **Profile → Settings** and test switching to **Malay → English** (`ms-to-en`) and back, confirming progress stays separate and intact.

---

## Step 3 — Test Google Sign-In & Cross-Device Progress (5 Minutes)
- [ ] On your **iPhone**, open **Profile** (or `/#/auth`) and tap **Continue with Google** (test inside both Safari AND the Home Screen PWA!).
- [ ] Confirm your Guest Unit 1 progress migrates cleanly (no duplicate XP) and **Unit 2–20** + **Chapter 2** unlock.
- [ ] Complete 1 lesson on your iPhone, note your total XP.
- [ ] Sign in with the **same Google account** on your **MacBook** — confirm your XP, streak, completed lesson, and hearts sync automatically.
- [ ] *(Optional)* Test **Leaderboard** opt-in (using a non-email handle) and **Friends** invite/search with a second test account.

---

## Step 4 — Verify Adaptive Google AI Speaking & Daily Safety Limits (5 Minutes)
- [ ] Sign in with **Google Sign-In** (AI speaking is automatically enabled for Google-signed-in learners; guests and email-only accounts remain excluded).
- [ ] Open Displayed **Unit 1 Lesson 4** on your iPhone (`/#/lesson/en-to-ms/en-ms-u1-l2b` *"Saying Where You Live"* or `/#/lesson/ms-to-en/ms-en-u1-l3` *"Perkataan Harian Penting"*) and confirm the simplified Speaking V2 card shows your tier's remaining attempts **before** recording (**10/day** automatically for any Google learner while `privateBetaMode` is ON; **30/day** for your verified owner UID).
- [ ] Grant microphone permission, speak the target phrase, and confirm:
  - Transcription returns accurately in ~1–3 seconds, correct answers show green feedback, and mismatched answers show red `"Not quite! Try again."` feedback with **zero heart loss**.
  - The iPhone orange microphone indicator turns **OFF** immediately after recording stops and lesson audio continues playing normally.
  - On your MacBook signed into the **same Google account**, confirm the remaining count matches across devices. When attempts reach `0`, confirm the friendly exhausted message appears alongside **Continue with basic speaking practice** (where browser Web Speech API is supported), **Type instead**, and **Skip speaking** — all with **zero heart loss**.
- [ ] Open `/#/admin` → **AI & Settings** and confirm today's live unique users, accepted/rejected attempts, actual/estimated Neurons, remaining daily budget, `privateBetaMode` toggle, Public (`0–3`) / Beta (`0–10`) / Owner (`0–30`) ceilings, and **Emergency Disable Now** button appear cleanly.


---

## Step 5 — Test All 4 Full-Screen Animated Cartoon Rimau Advertisements (4 Minutes)
- [ ] Open `https://learnmalaylah.learnmalaylah.workers.dev/#/lab` on your iPhone (unmuted).
- [ ] Under **0. Full-Screen Animated House Test Ads (5s)**, tap each of the 4 buttons and confirm smooth articulated Rimau animation + upbeat music + synchronized SFX + natural voice-over + closed captions:
  1. **Heart Rescue** — Articulated Rimau runs, catches falling hearts & celebrates (*"More hearts, more learning!"*)
  2. **Discover Malaysia** — KL skyline → Mamak/Pasar Malam → Tropical Malaysia (*"Discover Malaysia, one word at a time!"*)
  3. **Speak With Confidence** — Rimau transforms from nervous to confident with animated Malay speech bubbles (*"Find your voice in Malay!"*)
  4. **Streak Celebration** — Growing streak flame, stars & confetti burst (*"A little progress every day!"*)
- [ ] Test reliability on physical iPhone/Android:
  - Watch a full 5-second ad inside a **real lesson's Hearts Modal** (lose 1 heart first), then wait **10–30 seconds** on the completion screen — confirm the ad **stays permanently completed** (never restarts!) and **Claim +3 Hearts** remains visible until tapped.
  - Tap **Claim +3 Hearts** — confirm hearts immediately increase, the modal closes cleanly, and you return to your exact lesson question.
  - Test the discreet **top-right mute button** mid-ad to confirm instant mute/unmute without restarting.
  - Swipe to your iPhone Home Screen mid-ad (background it for 5 seconds) and return — confirm animation, countdown, and audio **pause cleanly** and resume from the exact position.
  - Tap **Skip (0 Hearts)** on another ad — confirm audio stops immediately and **0 hearts** are added.
- [ ] Confirm inside **Hearts Modal** that **Free Practice (+2 hearts)** still works offline.

---

## Step 6 — Invite Private Beta Testers (5 Minutes)
- [ ] Open `docs/MARKETING_LAUNCH_KIT.md` Section 2 and copy the ready-to-send **WhatsApp / Telegram Private Beta Invitation Message** (available in English and Bahasa Melayu).
- [ ] Send it to 5–15 trusted family members and friends (mix of iPhone and Android users, plus native Malaysian speakers to spot-check Malay phrasing).

---

## Step 7 — Receive Feedback & Resolve Bugs Without Coding (Ongoing)
- [ ] Check **`/#/admin` → Feedback** every few days for bug/translation reports submitted by testers.
- [ ] Mark items **In Progress** or **Resolved** as you handle them.
- [ ] **Fix a typo/hint without code**: Go to **`/#/admin` → Curriculum** → filter to the Unit → **Export CSV** → edit in Google Sheets → paste back → **Dry-Run Validate** → **Save Versioned Draft** → **Publish** *(advanced exercises are preserved automatically; download a **Lossless JSON Backup** first!)*.
- [ ] **Replace an imperfect audio clip without Gemini TTS**: Record a clear 1–4 second clip (`<= 128 KB`) → go to **`/#/admin` → Audio** → click **Replace (≤128KB)** next to the `audioId` (live immediately; **Revert** anytime).

---

## Step 8 — Prepare for Eventual Monetization (Post-Beta Only — Keep OFF for Now)
Do **not** enable real ads or payments during Private Beta. When ready for public launch later:
1. Complete native Malaysian linguistic review (`docs/CURRICULUM_REVIEW_QUEUE.md`) and legal counsel review of `PrivacyPage.tsx` & `TermsPage.tsx` (`docs/PRIVACY_AND_LEGAL_READINESS.md`).
2. Purchase a custom domain (e.g., `learnmalaylah.com`) and point it to the existing Cloudflare Worker.
3. Publish verified `public/ads.txt`, apply for **Google Ad Manager (GAM)** approval, and add a formal Cookie/CMP consent flow.
4. Implement **cryptographic Server-Side Verification (SSV)** on `/api/hearts/reward` and set `REWARDED_AD_SSV_ENABLED="true"` (`docs/ADVERTISING_SETUP.md`) before toggling `liveRewardedAdsEnabled` on in `/#/admin`.

---

## Step 9 — Activate Owner Access (30/day) & Authorize 10 Beta Testers (10/day)
- [ ] Sign in to `https://learnmalaylah.learnmalaylah.workers.dev` with your **Owner Google account**, then copy your UID from **Firebase Console (`learnmalaylah-85c6b`) → Authentication → Users**.
- [ ] In **Cloudflare Dashboard → Workers & Pages**:
  - [ ] Open **`learnmalaylah`** → **Settings → Variables and Secrets** → Add Secret **`OWNER_ADMIN_UIDS`** = `<your-firebase-uid>` → Save.
  - [ ] Open **`learnmalaylah-speaking-lab-api`** → **Settings → Variables and Secrets** → Add Secret **`OWNER_ADMIN_UIDS`** = `<same-firebase-uid>` → Save.
- [ ] In **`learnmalaylah-speaking-lab-api`** → **Settings → Variables and Secrets** → edit Secret **`BETA_TESTER_EMAILS`** with your ~10 testers' comma-separated Google emails → Save. *(Never commit UIDs or emails to GitHub.)*
- [ ] Verify Owner account:
  - [ ] `/#/admin` opens cleanly and shows Public (0–3), Beta (0–10), and Owner (0–30) controls.
  - [ ] `/#/lesson/en-to-ms/en-ms-u1-l2b` shows **Owner Speaking Diagnostics** and `30 of 30 speaking attempts left today`.
- [ ] Verify Ordinary / Non-Owner account:
  - [ ] A non-owner Google account gets `403` on `/#/admin`, sees no Owner Diagnostics, and receives `10` attempts/day while Private Beta Mode is ON (automatic for every verified Google learner; `BETA_TESTER_EMAILS` is optional), dropping to the public `3` attempts/day when Private Beta Mode is switched OFF.

---

## Step 10 — Physical Phone Test Checklist (Never Yet Performed — Owner Only)

Mark each item only after you have personally tested it on the device. Record failures in the in-app **Feedback** button.

**iPhone (Safari + Home-Screen PWA)**
- [ ] Install to Home Screen; app opens full-screen; update banner appears after a new deploy.
- [ ] Silent switch ON/OFF: lesson audio (Normal/Slow), celebration sounds, ad sounds.
- [ ] Google Sign-In inside the installed PWA (popup/redirect) and email sign-in; progress syncs to a second device.
- [ ] AI speaking: mic permission prompt, record ≤10 s, result, **Type instead**, **Skip speaking**, audio still plays afterwards; remaining-attempts counter (10/day for a Google learner, 30/day owner).
- [ ] Web Speech fallback after exhausting advanced attempts (or by toggling) — consent prompt appears; honest "basic recognition" label.
- [ ] Airplane mode after **Settings → Download for offline**: lessons play; `/#/phrasebook` after **Download for offline**: phrases and audio play.
- [ ] `/#/placement` (optional) from onboarding and Profile; confirm no XP/lessons/stamps are awarded and the "not a CEFR exam" note is visible.
- [ ] Dark mode, 44 px tap targets, no horizontal scrolling at 320–430 px width.

**Android (Chrome + installed PWA)** — repeat the list above; also check back-button behaviour in lessons and the install prompt.

**Both:** Travel Passport, Destination Guide modal, vocabulary notebook CSV/JSON export, daily quests, streak celebration shows only once per real streak increase (refresh/reopen must not replay it), all 4 house test ads (pause on backgrounding).

## Step 11 — Practical Learning & Travel Companion Spot-Check (10 Minutes)
- [ ] `/#/phrasebook`: search, categories, favourites, Normal/Slow audio work as a guest.
- [ ] `/#/culture`: 9 cards open.
- [ ] Reference/My Words: save a word, create a collection, flashcards, export.
- [ ] Admin → Overview → **Learning & Private Beta Insights** shows aggregate numbers (remember: it samples only the 150 most recently updated progress snapshots).
