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
- [ ] Open **Unit 1 Lesson 4** on your iPhone and confirm the speaking card shows `"2 of 2 speaking attempts left today"` **before** recording.
- [ ] Grant microphone permission, speak `"Tidak, terima kasih."`, and confirm:
  - Transcription returns accurately in ~1–3 seconds and remaining attempts count down (`1 of 2`, then `0 of 2`).
  - The iPhone orange microphone indicator turns **OFF** immediately after recording stops and lesson audio continues playing normally.
  - On your MacBook signed into the **same Google account**, confirm the remaining count matches (`0 of 2` shared across devices) and displays: *"You've used your speaking practice for today. You can still continue learning!"*
  - Both **Type instead** and **Skip speaking** complete the exercise with **zero heart loss**.
- [ ] Open `/#/admin` → **AI & App** and confirm today's live unique users, accepted/rejected attempts, actual/estimated Neurons, remaining daily budget, tomorrow's adaptive recommendation (`0`, `1`, or `2`), and **Emergency Disable Now** button appear cleanly.

---

## Step 5 — Test All 4 Full-Screen Animated Rimau Advertisements (3 Minutes)
- [ ] Open `https://learnmalaylah.learnmalaylah.workers.dev/#/lab` on your iPhone.
- [ ] Under **0. Full-Screen Animated House Test Ads (5s)**, tap each of the 4 buttons:
  1. **Heart Rescue** — Rimau catches falling hearts (*"More hearts. More learning!"*)
  2. **Discover Malaysia** — KL skyline → Mamak/Pasar Malam → Tropical Malaysia (*"Explore Malaysia through language."*)
  3. **Speak With Confidence** — Speech bubbles & sound waves (*"Find your voice in Malay."*)
  4. **Streak Celebration** — Confetti, stars & glowing streak flame (*"A little progress every day."*)
- [ ] On at least one ad:
  - Watch the full 5 seconds — confirm it fills 100% of the screen, transitions cleanly to **Claim +3 Hearts**, and **"Skip (0 Hearts)" disappears immediately** at completion.
  - Swipe to your iPhone Home Screen mid-ad (background it for 5 seconds) and return — confirm it **pauses safely** instead of finishing in the background.
  - Tap **Skip (0 Hearts)** on another ad — confirm it closes immediately with **0 hearts added**.
- [ ] Confirm inside **Hearts Modal** (after losing 1 heart in a lesson) that **Free Practice (+2 hearts)** works offline and the test ad button works online.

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
