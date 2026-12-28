# LearnMalayLah — Physical Smartphone Testing Checklist (Speaking Lab V3)

**Isolated HTTPS Preview URL**:  
`https://learnmalaylah-speaking-preview.learnmalaylah.workers.dev/#/lab/speaking`

**Isolated Speaking API Worker**:  
`https://learnmalaylah-speaking-lab-api.learnmalaylah.workers.dev`

**Firebase Project**: `learnmalaylah-85c6b` (Beta tester allowlist enforced server-side)

---

## One-Time Beta Allowlist Setup (Before Testing on Phone)

Authorize your Firebase test account email or UID on the isolated API Worker (never committed to git):

```bash
cd workers/speaking-api
CLOUDFLARE_ACCOUNT_ID=3ddb499a5adc63d83f23077e65f3fc05 npx wrangler secret put BETA_TESTER_EMAILS
# Enter comma-separated verified Firebase emails, e.g.: founder@example.com
```

*(Optional alternative: `npx wrangler secret put BETA_TESTER_UIDS` with your Firebase UID from Firebase Console → Authentication → Users.)*

---

## Step-by-Step Mobile Test Flow

1. Open `https://learnmalaylah-speaking-preview.learnmalaylah.workers.dev/#/lab/speaking` on your phone.
2. Confirm **Cloudflare Whisper Large V3 Turbo — Online** is selected by default.
3. Tap **Check connection** → confirm `Connected — model @cf/openai/whisper-large-v3-turbo on Cloudflare Workers AI`.
4. Under **Beta tester sign-in**, enter your authorized beta tester email and password, then tap **Sign in** (Firebase web settings for `learnmalaylah-85c6b` are configured automatically — no API key needed). If your email is unverified, tap **Resend verification email**, click the inbox link, then tap **Refresh status**.
5. Tick the explicit microphone & cloud-processing consent checkbox.
6. Confirm a **complete beginner phrase** (2–6 words) is shown first, and test both **Hear it** (normal) and **Slow** reference audio.
7. Test recording, feedback, retries, typed fallback, and edge cases across the matrix below.

---

## Device Verification Matrix

| Check | iPhone Safari | Installed iOS PWA (Add to Home Screen) | Android Chrome | Installed Android PWA |
| :--- | :---: | :---: | :---: | :---: |
| Page loads cleanly over HTTPS (`noindex`), no horizontal scroll | [ ] | [ ] | [ ] | [ ] |
| Light & dark mode readable, tap targets comfortable (≥44px) | [ ] | [ ] | [ ] | [ ] |
| Normal & Slow reference audio playback works | [ ] | [ ] | [ ] | [ ] |
| Mic permission prompt appears only after tapping Record | [ ] | [ ] | [ ] | [ ] |
| Recorded audio format (`audio/mp4` on iOS, `audio/webm;codecs=opus` on Android) | [ ] | [ ] | [ ] | [ ] |
| Upload size shown in `.lab-meta` is ~15–30 KB for a 3–5 s phrase | [ ] | [ ] | [ ] | [ ] |
| Mic indicator turns off immediately when tapping Stop | [ ] | [ ] | [ ] | [ ] |
| Accurate Malaysian Malay transcript & word-by-word comparison | [ ] | [ ] | [ ] | [ ] |
| Daily quota counter decrements (e.g. `9 of 10 remaining today`) | [ ] | [ ] | [ ] | [ ] |
| Silent recording blocked locally before upload (0 quota used) | [ ] | [ ] | [ ] | [ ] |
| Denied microphone permission shows friendly message + typed fallback | [ ] | [ ] | [ ] | [ ] |
| Airplane mode / offline shows offline banner + typed answer works | [ ] | [ ] | [ ] | [ ] |
| Non-allowlisted account receives `403 BETA_ACCESS_REQUIRED` | [ ] | [ ] | [ ] | [ ] |

---

## Emergency Kill Switch (Instant Pause)

To pause all online speaking inference immediately without redeploying:

```bash
cd workers/speaking-api
CLOUDFLARE_ACCOUNT_ID=3ddb499a5adc63d83f23077e65f3fc05 npx wrangler secret put EMERGENCY_DISABLE
# Enter: true
```
