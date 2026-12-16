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
  - `exercises[]`: Typed union supporting **10 compact single-viewport exercise types**:
    - `multiple-choice`
    - `sentence-builder`
    - `translation` (with `standardAnswer` + `acceptedVariants[]` + case/punctuation normalization)
    - `word-match`
    - `fill-blank`
    - `listening` (with transcript + audio playback)
    - `picture-choice` (2×2 illustrated vocabulary recognition)
    - `audio-to-picture` (listening bar + 2×2 illustrated choices)
    - `dialogue-choice` (structured real-life Malaysian dialogue card + contextual replies)
    - `vocab-recall` (illustrated active recall typing with hint + accepted variants)
  - `vocabulary[]`: Reusable entries with stable `audioId` and optional `illustrationId` identifiers automatically enrolled into the spaced-repetition review queue (with immediate mistake prioritization) and illustrated Phrasebook upon lesson completion.

## 3. Bilingual 30-Lesson Beginner Curriculum (`15 EN→MS` + `15 MS→EN`)

Both course directions are tailored independently to their learners (never mechanically reversed) and span **3 Units × 5 Lessons = 15 Playable Lessons each (`30` playable lessons total, `157` exercises, `117` vocabulary items)**:

### Course 1: English → Malaysian Malay (`en-to-ms`)
- **Unit 1 — First Week in Malaysia (*Minggu Pertama di Malaysia*)**:
  1. `en-ms-u1-l1`: Greetings & Politeness (*Salam & Kesopanan*)
  2. `en-ms-u1-l2`: Introductions & Wants (*Perkenalan & Mahu vs Nak*)
  3. `en-ms-u1-l3`: Essential Everyday Words (*Perkataan Harian Penting*)
  4. `en-ms-u1-l4`: Yes, No & Simple Questions (*Ya, Tidak & Soalan Ringkas*)
  5. `en-ms-u1-l5`: Numbers 1–10 (*Nombor 1–10*)
- **Unit 2 — Eating, Money & Getting Around (*Makan, Harga & Arah*)**:
  6. `en-ms-u2-l6`: Prices & Ringgit (*Nombor, Harga & Ringgit Malaysia*)
  7. `en-ms-u2-l7`: Food & Drinks (*Makanan & Minuman*)
  8. `en-ms-u2-l8`: Ordering at a Mamak (*Memesan di Restoran Mamak*)
  9. `en-ms-u2-l9`: Shopping (*Membeli-Belah*)
  10. `en-ms-u2-l10`: Asking for Directions (*Bertanya Arah*)
- **Unit 3 — Life, People & Real Conversations (*Kehidupan & Perbualan*)**:
  11. `en-ms-u3-l11`: Transportation (*Pengangkutan*)
  12. `en-ms-u3-l12`: Family & Friends (*Keluarga & Rakan*)
  13. `en-ms-u3-l13`: Time & Daily Routines (*Masa & Rutin Harian*)
  14. `en-ms-u3-l14`: Everyday Malaysian Conversations (*Perbualan Harian Malaysia*)
  15. `en-ms-u3-l15`: Unit Mastery Challenge (*Cabaran Penguasaan Unit*)

### Course 2: Malaysian Malay → English (`ms-to-en`)
- **Unit 1 — Asas Bahasa Inggeris Harian (*Everyday English Essentials*)**:
  1. `ms-en-u1-l1`: Ucapan & Kesopanan (*Greetings & Politeness*)
  2. `ms-en-u1-l2`: Perkenalan & Pesanan (*Introductions & Polite Requests*)
  3. `ms-en-u1-l3`: Perkataan Harian Penting (*Essential Everyday Words*)
  4. `ms-en-u1-l4`: Ya, Tidak & Soalan Ringkas (*Yes, No & Simple Questions*)
  5. `ms-en-u1-l5`: Nombor 1–10 (*Numbers 1–10*)
- **Unit 2 — Makanan, Harga & Arah (*Food, Prices & Getting Around*)**:
  6. `ms-en-u2-l6`: Harga & Ringgit (*Numbers, Prices & Ringgit*)
  7. `ms-en-u2-l7`: Makanan & Minuman (*Food & Drinks*)
  8. `ms-en-u2-l8`: Memesan di Restoran & Kafe (*Ordering at a Mamak or Café*)
  9. `ms-en-u2-l9`: Membeli-Belah (*Shopping*)
  10. `ms-en-u2-l10`: Bertanya Arah (*Asking for Directions*)
- **Unit 3 — Kehidupan, Keluarga & Perbualan (*Life, People & Real Conversations*)**:
  11. `ms-en-u3-l11`: Pengangkutan (*Transportation*)
  12. `ms-en-u3-l12`: Keluarga & Rakan (*Family & Friends*)
  13. `ms-en-u3-l13`: Masa & Rutin Harian (*Time & Daily Routines*)
  14. `ms-en-u3-l14`: Perbualan Harian Santai (*Everyday Conversations*)
  15. `ms-en-u3-l15`: Cabaran Penguasaan Unit (*Unit Mastery Challenge*)

## 4. Content Review, Validation & Visual Assets

All `30` AI-drafted lessons and `117` vocabulary entries carry `reviewStatus: 'REVIEW_REQUIRED'` in `src/curriculum/` and are tracked in [`docs/CURRICULUM_REVIEW_QUEUE.md`](./CURRICULUM_REVIEW_QUEUE.md) and **Settings → Curriculum & Audio Status** until validated through:

```text
AI Draft -> DBP / Reference Verification -> Adversarial Register Check -> Native Malaysian Reviewer -> Versioned Release -> Learner Correction Loop
```

- Run `npm run curriculum:validate` (or `npm run curriculum:docs` to refresh `docs/ILLUSTRATION_MANIFEST.json` and `docs/CURRICULUM_REVIEW_QUEUE.md`) to verify unique IDs, sequential ordering, answer-key evaluation across all 10 exercise types, illustration IDs, audio references, disk MP3 existence, and zero Indonesian comparisons.
- Reusable illustrations (`39` original vector SVG assets + Colab NVIDIA GPU bulk-generation manifest) are documented in [`docs/ASSETS_AND_ILLUSTRATIONS.md`](./ASSETS_AND_ILLUSTRATIONS.md).
- Never claim provisional lessons are native-certified or officially CEFR-accredited.

## 5. Automated Audio Workflow for Lessons

Every new vocabulary item and spoken exercise (`audioText`) MUST include a stable `audioId` (e.g., `ms-my-berapa-harga-ini`, `en-us-how-much-is-this`).

After adding or editing lessons under `src/curriculum/courses/`:

1. Run `npm run audio:audit` to preview newly detected phrases, deduplication stats, and zero-cost coverage without calling any external API.
2. Run `npm run audio:sync` to automatically generate **only new or changed clips** using the approved default voices configured in `scripts/audio/providers.mjs` and `scripts/audio/sync.mjs`:
   - **Malaysian Malay (`ms-MY`)**: **`Kore`** (Gemini TTS, 24 kHz 48 kbps mono MP3)
   - **English (`en-US`)**: **`Aoede`** (Gemini TTS, 24 kHz 48 kbps mono MP3)
3. The pipeline automatically skips all existing unchanged clips via SHA-256 content hashes in `scripts/audio/audio-lock.json`, saves partial progress cleanly (preserving all previously cached clips) if a free-tier daily quota cap is hit, and regenerates `src/curriculum/audioManifest.ts` and `src/curriculum/audioInlineBundle.ts`.
4. Unsynced clips **never silently fall back to robotic browser TTS** — learners see a clear `"Kore/Aoede audio queued (free-tier batch)"` note alongside the full transcript until the next free-tier sync completes.

