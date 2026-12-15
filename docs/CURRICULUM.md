# LearnMalayLah — Curriculum Architecture & Content Governance

## 1. Pedagogical Philosophy

Grounded in Deep Research Deliverables 8, 16, 17, and 18:

1. **Register Intelligence First**: Every lesson explicitly pairs **Standard Malaysian Malay (Bahasa Baku / DBP reference)** with **Natural Conversational Malaysian Malay (Bahasa Pasar / everyday speech)** and explains *when each is appropriate*.
2. **Malaysian Malay (`ms-MY`), Never Indonesian**: Content uses Malaysian orthography, vocabulary, and pragmatics (e.g., *Apa khabar*, *Selamat petang*, *boleh*, *tandas*, *kereta*, *nak*) and includes targeted Malaysian-vs-Indonesian contrast callouts where learners commonly get tripped up.
3. **Retrieval & Contextual Mastery**: Short 5–10 minute focused lessons (6–10 target items), active recall across multiple exercise mechanics, explicit corrective feedback, accepted alternative answers, and SM-2-inspired spaced retrieval review.
4. **Slang Comes After Foundation**: Malaysian particles and slang (*lah*, *jom*, *tapau*, *lepak*) are introduced with cultural context only alongside or after their standard equivalents — with clear *"do not overgeneralize"* cautions.

## 2. Data-Driven Schema (`src/curriculum/types.ts`)

Curriculum data lives strictly outside UI components so adding units or lessons never requires rewriting application code.

- **`Course`**: Course direction (`en-to-ms` or `ms-to-en`), locales, level, units.
- **`Unit`**: Thematic unit with stage (`Starter` → `Foundation` → `Everyday` → `Functional`), learning objectives, and lessons.
- **`Lesson`**:
  - `registerFocus`: `{ standardForm, conversationalForm, contextNote, doNotOvergeneralize }`
  - `culturalMicroNote`: Practical Malaysian context (e.g., mamak etiquette, forms of address, *kita* vs *kami*).
  - `reviewStatus`: `'REVIEW_REQUIRED' | 'NATIVE_REVIEWED'`
  - `exercises[]`: Typed union supporting:
    - `multiple-choice`
    - `sentence-builder`
    - `translation` (with `standardAnswer` + `acceptedVariants[]` + case/punctuation normalization)
    - `word-match`
    - `fill-blank`
    - `listening` (with transcript + device TTS preview)
  - `vocabulary[]`: Reusable entries automatically enrolled into the spaced-repetition review queue and phrase reference upon lesson completion.

## 3. Initial Courses & Content Coverage

### Course 1: English → Malaysian Malay (`en-to-ms`)
- **Unit 1: First Week in Malaysia (*Minggu Pertama di Malaysia*)**
  - **Lesson 1 (Playable)**: *Warm Greetings & Everyday Politeness* — `Selamat pagi`, `Selamat petang`, `Apa khabar?`, `Khabar baik`, `Terima kasih`, `Sama-sama`, `Jom!`, `Maaf` (formal vs casual + Malaysian vs Indonesian callouts).
  - **Lesson 2 (Playable)**: *Introducing Yourself & Everyday Wants* — `Nama saya...`, `Saya dari...`, `Saya tinggal di...`, formal `mahu` ↔ conversational `nak`, inclusive `kita` vs exclusive `kami`.
  - **Planned Unit 1 Lessons (Roadmap Visible)**: *Ordering at the Mamak*, *Numbers & Prices*, *Getting Around & Directions*.

### Course 2: Malaysian Malay → English (`ms-to-en`)
- **Unit 1: Asas Bahasa Inggeris Harian (*Everyday English Essentials*)**
  - **Lesson 1 (Playable)**: *Ucapan & Perbualan Harian* — Natural Malay-guided instruction for `Good morning`, `How are you?`, `Thank you very much`, `You're welcome`, `Excuse me`, `Nice to meet you`, contrasting polite/formal and relaxed everyday English.
  - **Lesson 2 (Playable)**: *Memperkenalkan Diri & Permintaan Sopan* — `My name is...`, `I am from Malaysia`, `I live in...`, polite `I would like...` vs casual `I want...` mapped clearly to Malay `ingin`/`mahu`/`nak`.

## 4. Content Review & Quality Pipeline

All AI-drafted lessons are marked `REVIEW_REQUIRED` in code and visibly disclosed in the UI until validated through this workflow:

```text
AI Draft -> DBP / Reference Verification -> Adversarial Register Check -> Native Malaysian Reviewer -> Versioned Release -> Learner Correction Loop
```

Never claim provisional lessons are native-certified or officially CEFR-accredited.
