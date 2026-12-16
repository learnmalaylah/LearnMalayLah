# LearnMalayLah — Curriculum Architecture & Content Governance

## 1. Pedagogical Philosophy

Grounded in Deep Research Deliverables 8, 16, 17, and 18:

1. **Register Intelligence First**: Every lesson explicitly pairs **Standard Malaysian Malay (Bahasa Baku / DBP reference)** with **Natural Conversational Malaysian Malay (everyday spoken Malay)** and explains *when each is appropriate*.
2. **Authentic Malaysian Malay (`ms-MY`) — Direct Teaching Policy**: All beginner-facing content focuses directly on practical Malaysian Malay (*Apa khabar*, *Selamat petang*, *boleh*, *tandas*, *kereta*, *nak*), clear pronunciation, Malaysian culture, and real-life conversations. Maintain Malaysian linguistic accuracy internally and **do not** include comparisons with Indonesian or other regional languages in beginner-facing content, lessons, explanations, cultural notes, reference entries, or future AI features.
3. **Retrieval & Contextual Mastery**: Short 5–10 minute focused lessons (6–10 target items), active recall across multiple exercise mechanics, explicit corrective feedback, accepted alternative answers, and SM-2-inspired spaced retrieval review.
4. **Slang Comes After Foundation**: Malaysian particles and slang (*lah*, *jom*, *tapau*, *lepak*) are introduced gradually with practical cultural context alongside or after their standard equivalents — with clear *"do not overgeneralize"* cautions.

## 2. Data-Driven Schema (`src/curriculum/types.ts`)

Curriculum data lives strictly outside UI components so adding units or lessons never requires rewriting application code.

- **`Course`**: Course direction (`en-to-ms` or `ms-to-en`), locales, level, units.
- **`Unit`**: Thematic unit with stage (`Starter` → `Foundation` → `Everyday` → `Functional`), learning objectives, and lessons.
- **`Lesson`**:
  - `registerFocus`: `{ standardForm, conversationalForm, contextNote, doNotOvergeneralize }`
  - `culturalMicroNote`: Practical Malaysian context (e.g., mamak etiquette, forms of address, *kita* vs *kami*).
  - `reviewStatus`: `'REVIEW_REQUIRED' | 'NATIVE_REVIEWED'` (tracked in curriculum metadata and Settings curriculum status — kept out of primary learner cards so the learning path stays clean).
  - `exercises[]`: Typed union supporting:
    - `multiple-choice`
    - `sentence-builder`
    - `translation` (with `standardAnswer` + `acceptedVariants[]` + case/punctuation normalization)
    - `word-match`
    - `fill-blank`
    - `listening` (with transcript + audio playback)
  - `vocabulary[]`: Reusable entries with stable `audioId` identifiers automatically enrolled into the spaced-repetition review queue and phrase reference upon lesson completion.

## 3. Initial Courses & Content Coverage

### Course 1: English → Malaysian Malay (`en-to-ms`)
- **Unit 1: First Week in Malaysia (*Minggu Pertama di Malaysia*)**
  - **Lesson 1 (Playable)**: *Greetings & Politeness* — `Selamat pagi`, `Selamat petang`, `Apa khabar?`, `Khabar baik`, `Terima kasih`, `Sama-sama`, `Jom!`, `Maaf` (formal & everyday Malaysian usage).
  - **Lesson 2 (Playable)**: *Introductions & Wants* — `Nama saya...`, `Saya tinggal di...`, formal `mahu` ↔ conversational `nak`, inclusive `kita` vs exclusive `kami`.
  - **Planned Unit 1 Lessons (Roadmap Visible)**: *Ordering at the Mamak*, *Numbers & Pasar Malam*.

### Course 2: Malaysian Malay → English (`ms-to-en`)
- **Unit 1: Asas Bahasa Inggeris Harian (*Everyday English Essentials*)**
  - **Lesson 1 (Playable)**: *Ucapan & Kesopanan* — Natural Malay-guided instruction for `Good morning`, `How are you?`, `Thank you very much`, `You're welcome`, `Excuse me`, `Nice to meet you`, contrasting polite/formal and relaxed everyday English.
  - **Lesson 2 (Playable)**: *Perkenalan & Pesanan* — `My name is...`, `I am from Malaysia`, `I live in...`, polite `I would like...` vs casual `I want...` mapped clearly to Malay `ingin`/`mahu`/`nak`.

## 4. Content Review & Quality Pipeline

All AI-drafted lessons carry `reviewStatus: 'REVIEW_REQUIRED'` in `src/curriculum/` and are disclosed honestly in documentation and Settings → Curriculum & Audio Status until validated through this workflow:

```text
AI Draft -> DBP / Reference Verification -> Adversarial Register Check -> Native Malaysian Reviewer -> Versioned Release -> Learner Correction Loop
```

Never claim provisional lessons are native-certified or officially CEFR-accredited.

## 5. Automated Audio Workflow for Future Lessons

Every new vocabulary item and spoken exercise (`audioText`) MUST include a stable `audioId` (e.g., `ms-my-berapa-harga-ini`, `en-us-how-much-is-this`).

After adding or editing lessons under `src/curriculum/courses/`:

1. Run `npm run audio:audit` to preview newly detected phrases, deduplication stats, and zero-cost coverage without calling any external API.
2. Run `npm run audio:sync` to automatically generate **only new or changed clips** using the approved default voices configured in `scripts/audio/providers.mjs` and `scripts/audio/sync.mjs`:
   - **Malaysian Malay (`ms-MY`)**: **`Kore`** (Gemini TTS, 24 kHz 48 kbps mono MP3)
   - **English (`en-US`)**: **`Aoede`** (Gemini TTS, 24 kHz 48 kbps mono MP3)
3. The pipeline automatically skips all existing unchanged clips via SHA-256 content hashes in `scripts/audio/audio-lock.json` (zero redundant regeneration), prunes orphaned audio files, and regenerates `src/curriculum/audioManifest.ts` and `src/curriculum/audioInlineBundle.ts`.
4. Run `npm run test` — the curriculum integrity suite (`src/curriculum/__tests__/curriculum.test.ts`) automatically verifies 100% static Kore/Aoede audio coverage for every playable lesson before any commit can pass.

