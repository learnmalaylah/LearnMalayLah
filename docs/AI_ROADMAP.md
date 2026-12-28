# LearnMalayLah — AI Learning Features & Cloud GPU Roadmap (`AI_ROADMAP.md`)

**Last Updated**: 2026-12-16  
**Branch**: `feature/ai-speech-experiments` (experimental, isolated from `main`)  
**Additional Budget**: **AED 0** (cloud-first via Antigravity Remote Agents, Google AI Pro Colab compute units, and open-source models)

---

## 1. Safest Implementation Order & Guardrails

Every AI feature in LearnMalayLah follows five non-negotiable engineering rules (anchored to `AGENTS.md`):
1. **AED 0 additional spend**: No paid APIs, no billing activation, no commercial SDKs requiring payment.
2. **Authentic Malaysian Malay (`ms-MY`) directly**: Teach standard DBP forms and natural Malaysian everyday speech without cross-country comparisons with Indonesian in any learner-facing content.
3. **Honest capabilities**: Never call speech-to-text comparison "AI pronunciation scoring", never call deterministic branching "AI Tutor", and never claim AI-generated curriculum is native-certified (`reviewStatus: 'REVIEW_REQUIRED'` until reviewed).
4. **Privacy & data minimization**: Microphone audio stays in memory only, requires explicit consent before capture, and is never persisted by default.
5. **Preserve the core PWA**: Keep existing navigation (`Learn`, `Review`, `Reference`, `Settings`), Rimau mascot identity, Malaysian green/gold palette, and offline-first IndexedDB progress untouched.

### Recommended Implementation Order

| Phase | Feature | Why This Order | Risk Level |
| :--- | :--- | :--- | :--- |
| **Phase A (Active Prototype)** | **Malaysian Malay Speaking Lab** (`/#/lab/speaking`, dev-gated) + **Colab GPU Notebooks** | Validates real Malaysian speech recognition accuracy, licensing, mobile payload sizes, and latency before touching production UX. | Low (isolated route, dev-only) |
| **Phase B** | **Personalized Learning (Deterministic SM-2+)** | Extends existing IndexedDB `ReviewItemRecord` with weakness tags & repeated-error tracking. 100% offline, AED 0, zero API dependencies. | Very Low |
| **Phase C** | **Automated Curriculum Generation + Quality Gate** (`200+` lessons) | Scales EN→MS and MS→EN content using `scripts/curriculum/validate.mjs` + existing `scripts/audio/sync.mjs` incremental TTS pipeline. | Low (human native review gate) |
| **Phase D** | **Structured Rimau Conversation Scenarios** (Zero-API first, provider-independent) | Delivers immediate conversational practice (mamak stall, Grab ride, office greeting) at AED 0 while establishing the `ConversationProvider` interface for future live LLMs. | Low |
| **Phase E** | **AI-Generated Educational Illustrations** (Colab GPU + Mobile WebP) | Batch-generates Apache-2.0 `FLUX.1-schnell` vocabulary/scene illustrations (≤40 KB WebP) offline in Colab with human cultural review. | Low |
| **Phase F (Research-Gated)** | **Genuine Pronunciation Assessment & Live LLM Tutor** | Requires human-rated Malaysian validation data (pronunciation) or verified commercial/privacy/age compliance + sustainable hosting budget (live LLM). | High (deferred until gates pass) |

---

## 2. Feature 1 — Malaysian Malay Speech Recognition (Measured Results)

### 2.1 Real CPU Benchmark Results (`ai/results/fleurs-ms_my-cpu.json`)
Measured on **40 evenly strided human read-speech clips** from [`google/fleurs`](https://huggingface.co/datasets/google/fleurs) (`ms_my` test split, `CC-BY-4.0`), 4-core Xeon CPU, greedy decoding (`num_beams=1`).

| Model | Params | FP32 Size | WER (↓ better) | CER (↓ better) | CPU RTF (↓ faster) | Load Time | Declared Licence |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- |
| `mesolitica/malaysian-whisper-small-v3` | 241.7 M | 483 MB | **0.129** | **0.044** | 0.354 | 30.2 s | **None declared** |
| `openai/whisper-small` | 241.7 M | 967 MB | 0.211 | 0.070 | 0.359 | 38.9 s | **Apache-2.0** |
| `mesolitica/malaysian-whisper-base` | 72.6 M | 145 MB | **0.221** | **0.062** | **0.139** | 8.8 s | **None declared** |
| `mesolitica/malaysian-whisper-tiny` | 37.8 M | 75 MB | 0.298 | 0.101 | 0.094 | 1.5 s | **None declared** |
| `openai/whisper-base` | 72.6 M | 290 MB | 0.351 | 0.121 | 0.122 | 12.6 s | **Apache-2.0** |
| `openai/whisper-tiny` | 37.8 M | 151 MB | 0.553 | 0.285 | 0.092 | 6.8 s | **Apache-2.0** |

**Key findings:**
- Malaysian fine-tuning cuts WER by **39%–46%** across every size tier compared to vanilla OpenAI Whisper on Malaysian Malay read speech.
- **`malaysian-whisper-base`** (0.221 WER, 0.139 RTF, ~782 MB server RSS) is the fastest practical Whisper checkpoint for interactive development; **`malaysian-whisper-small-v3`** (0.129 WER, 0.354 RTF, ~1,445 MB server RSS) gives the best Whisper accuracy.
- **Caveats**: FLEURS is clean *read* speech, not noisy spontaneous learner speech or Manglish. Full-split + GPU benchmarking is automated in `notebooks/01_asr_benchmark_cpu_vs_gpu.ipynb`.

### 2.2 Measured CTranslate2 `int8` Quantization Results (`ai/results/ct2-int8-*.json`)
Converted and evaluated on the **exact same 40 FLEURS `ms_my` human speech clips** via `ai/asr/optimize.py` (`faster-whisper` / CTranslate2 `int8`, 4-core CPU):

| Model | Original Size | CT2 `int8` Size | Size Reduction | Cold Load (FP32 → `int8`) | WER (FP32 → `int8`) | CER (`int8`) | CPU RTF |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `mesolitica/malaysian-whisper-base` | 145.2 MB | **77.8 MB** | **-46.4%** | 8.83 s → **0.22 s** | 0.221 → **0.2055** | 0.0623 | 0.140 |
| `mesolitica/malaysian-whisper-small-v3` | 483.5 MB | **249.6 MB** | **-48.4%** | 30.20 s → **0.90 s** | 0.129 → **0.1456** | 0.0498 | 0.361 |

**Takeaway:** `int8` cuts disk footprint roughly in half and slashes cold-start time by **33–40×** with minimal accuracy impact — making `int8` the clear choice for any future scale-to-zero server deployment, while still too large for direct mobile-browser downloads compared to Apache-2.0 `Scicom-intl/Tiny-Malaysian-STT-CTC` (~43.9 MB).

### 2.3 End-to-End Speaking Lab Server Measurements (`ai/results/e2e-dev-servers.json`)
Tested over HTTP (`POST /transcribe?lang=ms`, 16 kHz mono PCM16 WAV) against both live dev servers (`ai/asr/serve.py`):
- **`malaysian-whisper-base`** (RSS **782 MB**): 5/5 human FLEURS clips HTTP 200 (median **1,499 ms**, median RTF **0.154**); 5/5 short synthetic phrases HTTP 200 (median **907 ms**).
- **`malaysian-whisper-small-v3`** (RSS **1,445 MB**): 5/5 human FLEURS clips HTTP 200 (median **3,984 ms**, median RTF **0.446**); 5/5 short synthetic phrases HTTP 200 (median **2,704 ms**).
- **Security checks verified**: `413` on oversized (>4 MB) payloads, `400` on invalid WAV, localhost-only CORS (no wildcard `*`, foreign origins rejected), audio processed in RAM only.

### 2.3 Licensing Audit & Commercial Readiness (Critical Gate)

| Model / Dataset | Licence | Commercial Status |
| :--- | :--- | :--- |
| `mesolitica/malaysian-whisper-*` | **None declared** on HF model cards | **BLOCKED for commercial launch** until written licence confirmation from Mesolitica (fine for private R&D/benchmarking). Training sets also mix YouTube pseudo-labels & IMDA data without clear redistribution licences. |
| `openai/whisper-*` | **Apache-2.0** | Commercial OK (higher Malay WER; can be LoRA fine-tuned on consented data). |
| `Scicom-intl/Tiny-Malaysian-STT-{CTC,Transducer}` (arXiv 2612.02114) | **Apache-2.0** | **Best commercial & mobile-browser candidate!** Int8 ONNX is **~43.9 MB (CTC) / ~48.7 MB (Transducer)**, runs in `sherpa-onnx` on CPU/WASM at ~49–60× real-time. Benchmark in `notebooks/03_browser_model_conversion.ipynb`. |
| `google/fleurs` (`ms_my`) | **CC-BY-4.0** | Commercial & benchmark OK with attribution (Conneau et al., 2022). |

### 2.4 Mobile Browser Compatibility & Offline Feasibility
- **Whisper Base/Small ONNX in browser**: Even quantized (`int8`), Whisper Small ONNX is >300–400 MB across encoder + decoder — **too heavy** for mobile data plans and iOS Safari WebAssembly memory caps (~1–1.5 GB tab limit before crash).
- **Recommended mobile offline path**: **`Scicom-intl/Tiny-Malaysian-STT-CTC`** (~44 MB int8 ONNX) loaded lazily inside a Web Worker via `sherpa-onnx` WASM and cached in Cache Storage only when a learner opts into offline speaking practice.
- **Fallback**: Audio file upload + MediaRecorder (16 kHz mono resampling via `OfflineAudioContext` in `src/ai/speech/audio.ts`) works across modern Android Chrome and iOS Safari 14.5+.

---

## 3. Genuine Pronunciation Assessment (Separate Track)

**Why Speech-to-Text ≠ Pronunciation Assessment:**
ASR models are trained to be *forgiving* — they map heavily accented or mispronounced speech to the most probable word, and conversely can mis-transcribe well-pronounced words due to background noise or spelling ambiguity (`khabar` vs `kabar`).

### Research & Production Options
1. **Research Prototype (`notebooks/05_pronunciation_assessment_research.ipynb` + `ai/asr/pronunciation_research.py`)**:
   - Computes teacher-forced per-word log-likelihoods for the expected sentence.
   - **Must stay research-only** until validated against ≥200 consented Malaysian learner recordings rated 1–5 by ≥2 native Malaysian educators (target Spearman $\rho \ge 0.6$, no accent/age subgroup $\rho < 0.4$).
2. **Future Open-Source Path**: Goodness of Pronunciation (GOP) via CTC phoneme forced alignment (requires a Malaysian Malay phoneme lexicon + acoustic model).
3. **Future Commercial API Path (Post-Revenue / Post-Funding)**: **Microsoft Azure Pronunciation Assessment** officially supports **`ms-MY` (Malay — Malaysia)** with accuracy, fluency, and completeness metrics (requires paid Speech tier beyond F0 free quota + clear audio-transmission privacy consent).

---

## 4. Feature 2 — Rimau AI Conversation Tutor

### Phase 1: Structured Interactive Scenarios (AED 0, Offline-Ready)
Before connecting any live LLM, ship **authored, branching Malaysian scenarios** starring Rimau:
- *Ordering at a Mamak Stall* (Teh tarik kurang manis, roti canai, polite *“Boleh saya pesan…”* vs casual *“Bang, teh tarik satu!”*)
- *Taking a Grab Ride* (confirming destination, polite small talk)
- *First Day at a Malaysian Office* (formal *Encik / Puan*, *Selamat pagi*)
- Uses the existing `evaluateTextAnswer` normalization + register-aware hints in `src/engine/evaluator.ts`, plus pre-generated static audio from `scripts/audio/sync.mjs`.
- **Honest labelling**: Called **"Rimau Guided Conversations"**, never "AI Tutor".

### Phase 2: Provider-Independent Live AI Architecture
Define a clean TypeScript contract (`src/ai/tutor/types.ts` when implemented):
```ts
export interface ConversationProvider {
  id: 'structured-offline' | 'gemini-live' | 'self-hosted-llm';
  isLiveAi: boolean;
  requiresNetwork: boolean;
  respond(turn: ConversationTurn, signal?: AbortSignal): Promise<TutorReply>;
}
```
### Pre-Connection Compliance Gate (Before Any Live LLM)
- **Age restrictions**: Google Gemini API consumer terms restrict targeting under-18 users — require age-gate or compliant commercial enterprise terms before exposing live LLM chat to minors.
- **Privacy & data retention**: Use paid/zero-data-retention commercial API terms (never free tiers that train on user chats), strip PII, and require explicit opt-in.
- **Operating costs**: Estimate ~500 input + 200 output tokens/turn; cap daily turns per learner and serve behind a server-side proxy (never embed API keys in `VITE_*`).
- **Prompt guardrails**: Enforce authentic Malaysian Malay (`ms-MY`), forbid Indonesian comparisons, and keep Rimau warm, respectful, and concise.

---

## 5. Feature 3 — AI-Generated Educational Assets

- **Workflow (`notebooks/06_educational_image_generation_and_asset_processing.ipynb` + `ai/assets/process.py`)**:
  - Model: **`black-forest-labs/FLUX.1-schnell`** (**Apache-2.0**, commercial OK, 4-step fast generation on Colab T4/L4 GPU).
  - Post-processing: Resize to max `512×512`, encode as **WebP ≤ 40 KB** per illustration, emit `manifest.json` with model, licence, style prompt, and `human_review: "REQUIRED"`.
- **Rimau Mascot Policy**: Do **not** freely regenerate Rimau with text-to-image models (causes visual drift). Use FLUX for vocabulary/scene illustrations (nasi lemak, teh tarik, LRT train, pasar malam) and keep Rimau expressions drawn/approved from the canonical mascot sheet.

---

## 6. Feature 4 — Automated Curriculum Generation Pipeline (`200+` Lessons)

Designed to scale both **English → Malaysian Malay (`en-to-ms`)** and **Malay → English (`ms-to-en`)** to 200+ lessons without breaking app quality:

1. **Typed Syllabus Spec**: JSON/TS lesson blueprints defining unit, CEFR-aligned level, register focus (`standardForm` + `conversationalForm` + `doNotOvergeneralize`), cultural micro-note, and target vocabulary.
2. **Draft Generation**: Generate structured lesson modules with `reviewStatus: 'REVIEW_REQUIRED'`, accepted variants, concise corrective explanations (≤320 chars), and `audioId`/`audioText`/`audioLang` references.
3. **Automated Quality Gate (`scripts/curriculum/validate.mjs`)**:
   - Already implemented & tested! Enforces unique IDs, valid `reviewStatus`, exercise variety, listening transcripts (WCAG 2.1 AA), answer-token consistency, and **zero banned cross-country comparison terms** in learner-facing text.
4. **Incremental Audio Sync (`scripts/audio/sync.mjs`)**:
   - Automatically extracts newly added phrases, deduplicates across all 200+ lessons, synthesizes only new clips via SHA-256 hash tracking, and regenerates `src/curriculum/audioManifest.ts`.
   - At 200 lessons (~1,800 unique clips, ~35k chars), full audio generation still fits inside **7% of Azure Speech F0's 500k free monthly characters (AED 0)** or **<\$0.60** on Gemini Flash-Lite TTS (covered by Google AI Pro's \$10/mo credits).
5. **Native Review Gate**: Lessons remain `REVIEW_REQUIRED` until verified by qualified native Malaysian educators (`NATIVE_REVIEWED`).

---

## 7. Feature 5 — Personalized Learning (Extending SM-2 SRS)

Extend `ReviewItemRecord` in `src/storage/types.ts` (incrementing IndexedDB `schemaVersion` with a non-destructive migration) to track:
- `errorCount`, `consecutiveMisses`, `confusedWith: string[]`, and `tags: string[]` (e.g., `register-shift`, `politeness`, `food-ordering`).
- **Stage 1 (AED 0, 100% Offline)**: Deterministic priority scoring (`(1 - accuracy) * log(1 + attempts)`) surfaces weak vocabulary and recommends a targeted 2-minute refresher lesson. Prototyped in `notebooks/07_personalized_learning_research.ipynb`.
- **Stage 2 (Deferred)**: Do **not** train predictive ML models (FSRS neural weights, Knowledge Tracing) until we have ≥500 active learners and ≥50,000 consented, anonymized review events.

---

## 8. Feature 6 — Google Colab Workflows & Google AI Pro Entitlements

- All 7 reproducible notebooks live in `notebooks/` with one-click **Open in Colab** badges (see [`notebooks/README.md`](../notebooks/README.md)).
- **Google AI Pro Entitlements (Verified Dec 2026)**:
  - **200 Colab compute units/month** included (expire after 90 days) with priority access to **T4** and **L4 (24 GB VRAM)** GPUs.
  - **\$10/month** Google Developer Program GenAI / Cloud credits (claimable in Google AI Studio; requires billing setup so keep unlinked if staying strictly zero-billing).
- **Strict Rule**: Colab is for offline batch jobs (benchmarking, quantization, ONNX export, image batch generation) — **never** a permanent production inference server.

---

## 9. Sustainable Production Hosting Options (AED 0 → Growth)

| Stage | Static PWA + Audio | Speech Recognition | Live AI Tutor | Monthly Cost |
| :--- | :--- | :--- | :--- | :--- |
| **Stage 0 (Now — MVP & Beta)** | GitHub Pages / Cloudflare Pages (unlimited bandwidth) + Workbox offline audio cache | **On-device WASM** (`Scicom-intl/Tiny-Malaysian-STT-CTC` Apache-2.0, ~44 MB cached lazily) — zero server GPU needed! | Structured offline Rimau dialogues | **AED 0** |
| **Stage 1 (Early Traction, 1k–10k MAU)** | Cloudflare Pages + R2 free tier (10 GB storage, 0 egress fees) | On-device WASM primary + optional serverless CPU fallback (e.g., Modal / Cloud Run scale-to-zero using CTranslate2 `int8`) | Rate-limited Gemini Flash / open-weight API behind Cloudflare Worker proxy (only after age/privacy/billing approval) | **\$0–\$15/mo** |
| **Stage 2 (Scale, 10k+ MAU)** | Cloudflare Pages + R2 + Supabase (optional sync) | Dedicated quantized `faster-whisper` or `sherpa-onnx` microservice + Azure Pronunciation Assessment (`ms-MY`) for premium tier | Multi-provider routed LLM with caching & turn budgets | Funded by Pro tier / grants |

## Colab T4 GPU vs CPU (Notebook 01, run by founder)

Raw data: `ai/results/colab-t4-summary.json` (40 FLEURS ms_my clips, 441.7 s, greedy decoding, Tesla T4 fp16 vs Colab CPU **1 thread** fp32).

| Model | WER (GPU / CPU) | CER (GPU / CPU) | RTF GPU | RTF CPU (1 thr) | GPU speedup |
| :--- | :--- | :--- | :--- | :--- | :--- |
| malaysian-whisper-base | 0.2211 / 0.2211 | 0.0619 / 0.0623 | 0.035 | 0.283 | 8.1x |
| malaysian-whisper-small-v3 | 0.1287 / 0.1287 | 0.0449 / 0.0445 | 0.053 | 0.735 | 13.9x |
| openai/whisper-base | 0.3511 / 0.3511 | 0.1206 / 0.1206 | 0.032 | 0.250 | 7.8x |
| openai/whisper-small | 0.2146 / 0.2107 | 0.0715 / 0.0702 | 0.053 | 0.737 | 13.9x |

Findings / caveats:
- Accuracy is effectively identical on GPU (fp16) and CPU (fp32); differences are fp16 rounding noise.
- GPU gives 8-14x speed, but CPU is already faster than real time (RTF < 1), so **a GPU is not required for short speaking exercises**. The VM's 4-thread CPU got RTF 0.139 (base) / 0.354 (small-v3).
- Load times are not comparable (CPU run reused cached weights).
- Mesolitica model licences remain undeclared: not cleared for commercial use.

## Speaking architecture without a paid GPU server

1. Primary: on-device Tiny-Malaysian-STT (Apache-2.0, ~44 MB int8) via sherpa-onnx WASM/onnxruntime-web, opt-in download, cached; no server, audio never leaves the phone. Offline-capable. Untested on real iOS/Android; memory on iOS Safari must be verified.
2. Optional: CPU-only int8 server (CT2 faster-whisper) scaling to zero on a verified free tier; blocked for Mesolitica weights until licence is confirmed.
3. Fallback: text/typed answer, or labelled browser Web Speech API.
4. Colab is for experiments only, never production. Transcript comparison is not pronunciation assessment.

## Tiny-Malaysian-STT-CTC (Apache-2.0) - local result

`ai/results/tiny-stt-ctc-cpu.json`: same 40 FLEURS clips, sherpa-onnx int8 on the 4-thread VM CPU.

| Model | Size | WER | CER | RTF | Licence |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Scicom Tiny STT CTC | 42.1 MB | 0.163 | 0.050 | 0.023 | Apache-2.0 |
| malaysian-whisper-base | 145 MB (CT2 int8 78 MB) | 0.221 | 0.062 | 0.139 | undeclared |
| malaysian-whisper-small-v3 | 483 MB (CT2 int8 250 MB) | 0.129 | 0.045 | 0.354 | undeclared |

It is more accurate than Whisper base, ~6x faster, and ~3.5x smaller than base. Small-v3 remains the most accurate. The model's training data includes private telephony and teacher-model transcripts: a data-provenance review is still needed before commercial use. FLEURS is read speech; real learner audio will differ.

## Offline speech recognition in mobile browsers (assessment)

- Feasible candidate: Tiny STT int8 (42 MB) through sherpa-onnx WASM or onnxruntime-web, in a Web Worker, opt-in download cached via Cache API / service worker.
- Risks (not yet tested on real devices): iOS Safari WASM memory limits, first-download size on mobile data, WASM threads need cross-origin isolation headers, battery. Whisper small/base ONNX in the browser is too heavy for low-end phones.
- Next step: Notebook 03 confirms accuracy/size in Colab; then prototype a lazy-loaded worker provider behind `SpeechToTextProvider`. Not yet implemented.

## Speaking Lab HTTP 403 - root cause

The 403 comes from the **remote browser sandbox**, not the app: any request from the sandbox browser to `localhost` sub-resources (even `/favicon.ico`) returns `destination IP is blocked by guest SSRF policy: private/loopback IP ::1 requires explicit literal host permission`. The Vite proxy and `serve.py` return 200 (curl, with and without Origin headers) and CORS stays localhost-only (no wildcard). No security was weakened and the sandbox policy was not bypassed. On your own machine this check works; verify the Lab there against a local dev server.

## On-device speech recognition (Tiny-Malaysian-STT-CTC) — experimental

**Status:** implemented behind the Lab gate (dev or `VITE_ENABLE_AI_LAB=true`). Not cleared for commercial use — see [AI_PROVENANCE.md](AI_PROVENANCE.md).

### Notebook 03 (Colab CPU) vs other runs — FLEURS ms_my test, 40 clips
| Run | WER | CER | RTF |
| :-- | :-- | :-- | :-- |
| Colab CPU, 2 threads (Notebook 03) | 0.161 | 0.050 | 0.062 |
| VM native sherpa-onnx, 4 threads | 0.163 | 0.050 | 0.023 |
| VM Node WASM, 1 thread | 0.166 | 0.050 | 0.121 |
| **Browser (Chrome headless, onnxruntime-web, 1 thread)** | **0.161** | **0.053** | **0.123** |
| T4 GPU whisper-base / small-v3 (Notebook 01) | 0.221 / 0.129 | – | 0.035 / 0.053 |
| 1-thread CPU whisper-base / small-v3 | 0.221 / 0.129 | – | 0.283 / 0.735 |

Tiny STT (42 MB) matches Whisper-small-v3 class accuracy to within ~3 WER points at a fraction of the CPU cost; it is ~6x faster than whisper-base on one CPU thread.

### Architecture
- Runtime: **onnxruntime-web (MIT)** + own Kaldi-compatible fbank + CTC greedy decoder (`src/ai/speech/onDevice/`), in a module Web Worker. npm `sherpa-onnx` is Node-only (NODERAWFS) and cannot run in browsers; a browser sherpa build from source is deferred.
- Opt-in download of 57.1 MB (42.1 model + 14.8 runtime); model from pinned Hugging Face revision, SHA-256 verified, stored in Cache API (`lml-ai-asr-v1`); deletable in the UI. We do not host or redistribute the model. Hugging Face sees the learner's IP at download.
- Audio never leaves the device.

### Measured in headless Chrome on the Linux VM (`npm run ai:browser-test`)
- Download ~2.2 s on VM network; 5 assets cached; survives reload; works with Hugging Face blocked.
- **Offline** (production build + service worker, network disabled): app loads and recognises — PASS.
- 40 clips (441.7 s audio) in 54.2 s through the UI; model load ~4.2 s.
- Browser process RSS: 653 MB before enable → 792 MB after download → 952 MB after first inference → 1123 MB after 40 clips (does not fully release; 772 MB after delete). Expect trouble on low-RAM phones.
- Mobile viewport 390×844: no overflow, controls ≥ 44 px. Unsupported browser and mic-denied paths show clear messages. Fake-mic recording transcribed.
- Results: `ai/results/browser-ondevice-dev.json`, `browser-ondevice-offline.json`, `colab-cpu-tiny-stt-ctc.json`. The first check in the dev run ("opt-in text") failed because of a test race (the page still said "Checking this browser"); the script was fixed afterwards.

### Limitations
Not tested on physical iOS/Android or real Safari; headless desktop Chrome on Linux only. Accuracy shown on FLEURS read speech only. Speech recognition is not pronunciation assessment. 57 MB download; ~1 GB browser RSS.

### Next
Ask Scicom-intl and Mesolitica to confirm training-data rights; test on your own phone; consider a smaller or streaming model.

## Mobile memory: before vs after (measured 2026-12-28, headless Chrome on a cloud VM)

Total Chrome process-tree RSS in MB (renderer in brackets). Raw data: `ai/results/browser-memory-before.json`, `browser-memory-after.json`; script: `scripts/ai/browser-memory.mjs`.

| Stage | Before | After |
| :-- | :-- | :-- |
| Blank app | 630 (272) | 634 (274) |
| Model downloaded, worker not started | 764 (399) | 719 (352) |
| After first recognition | 958 (522) | 990 (568) |
| After 24 more recognitions (peak plateau) | 1121 (684) | 1110 (686) |
| After leaving the Lab | 755 (330) | 755 (327) |

Findings (honest):
- The single-copy download saved about 45 MB while the model is only cached (399 to 352 MB renderer). That is the only clear win.
- Peak memory during recognition is unchanged (about 1.1 GB total, 0.68 GB renderer). It is dominated by the ONNX Runtime WASM heap and activations for the 42 MB int8 model, not by our JS copies.
- No leak: usage is flat across 24 repeated recognitions, and the worker is fully released when leaving the Lab (renderer back to about 327 MB).
- ONNX Runtime session options (arena off, mem-pattern off, basic graph optimisation, no prepacking) gave no benefit and are not used.
- About 360 MB of the total is fixed browser overhead (browser, GPU, utility, other processes) that the app cannot control. Phone browsers account memory differently, so these numbers are a desktop-Chrome proxy only, not a phone measurement.

---

## Online AI Speaking Recognition Sprint (2026-12-28)

### 1. Cloudflare Workers AI (`@cf/openai/whisper-large-v3-turbo`) — Verified Official Specs

Verified against Cloudflare Developer Docs (Pricing updated Dec 23, 2026; Limits updated Dec 11, 2026; Data Usage updated Oct 16, 2026; Terms updated Dec 14, 2026):
- **Free-tier eligible**: Yes. Workers Free includes **10,000 Neurons/day** (resets 00:00 UTC); `@cf/openai/whisper-large-v3-turbo` is not restricted to paid plans.
- **Unit pricing**: **46.63 Neurons per audio minute** (\$0.000513/min on Workers Paid at \$0.011 / 1,000 Neurons after the free daily 10,000 Neurons, plus \$5/mo Workers Paid base).
- **Rate limit**: 720 requests/minute for ASR.
- **Privacy & retention**: **Zero data retention** (audio inputs and transcripts are discarded immediately after inference; never used for training).
- **Commercial use & licence**: OpenAI Whisper Large V3 Turbo weights are **MIT licensed**; commercial use is permitted under Cloudflare's Self-Serve Subscription Agreement.
- **Age threshold**: Cloudflare lowered its direct-user age threshold from 18 to **16** (Dec 14, 2026). For younger learners under LearnMalayLah, Cloudflare acts as a data processor under its DPA while LearnMalayLah (controller) remains responsible for parental/local-law consent (e.g. Malaysia PDPA, GDPR, COPPA).
- **Implementation**: Isolated Worker in `workers/speaking-api/` using native Workers AI binding (`env.AI`), Web Crypto Firebase ID token verification (`src/auth.ts`), server-side magic-byte & WAV duration validation (`src/audioValidation.ts`), and concurrency-safe SQLite Durable Object quota enforcement (`QuotaGuardDO` in `src/quota.ts`: 10 attempts/user/day, 10 s max clip, 20% daily Neuron reserve = 8,000 usable Neurons/day, 2 s rate limit, 15 s duplicate-audio dedup, owner emergency kill switch `EMERGENCY_DISABLE`). Never passes the expected answer in `initial_prompt`.

### 2. Microsoft Azure Speech Pronunciation Assessment (`ms-MY`) — Verified Research

Verified against Microsoft Learn (updated Dec 11, 2026) and Azure Speech Pricing:
- **`ms-MY` support**: Supported (one of 33 pronunciation assessment locales; Microsoft rolled out upgrades to `ms-MY`).
- **Granularity for `ms-MY`**:
  - Supported: Full-text AccuracyScore, FluencyScore, CompletenessScore, PronScore (scripted), Word-level AccuracyScore + ErrorType (`None`, `Omission`, `Insertion`, `Mispronunciation`), and **phoneme scores only**.
  - **Not supported for `ms-MY`**: Phoneme names (IPA/SAPI are `en-US`/`zh-CN` only), syllable groups (`en-US` only), spoken NBest phonemes (`en-US` only), and prosody (`en-US` only).
- **F0 Free Tier**: 5 audio hours/month free real-time STT/pronunciation assessment, 1 concurrent request, **non-commercial evaluation only** (Microsoft Product Terms explicitly grant commercial rights to Paid **S0**).
- **Paid S0 cost**: **\$1.00 / audio hour** (\$0.0167/min) — ~32× more expensive than Cloudflare Whisper Large V3 Turbo.
- **Privacy**: Zero data retention for real-time STT and pronunciation assessment.
- **Decision**: Keep Azure as an **optional future post-revenue add-on** for genuine pronunciation scoring, never required for core speaking practice.

### 3. Measured Mobile Data Consumption (Headless Chrome, 2026-12-28)

Measured via `scripts/ai/verify-speaking-v3.mjs` using real Chrome `MediaRecorder` (`audio/webm;codecs=opus`, `audioBitsPerSecond: 24000`):
- **5.0 s compressed Opus clip**: **15.2 KB (15,611 bytes)** — inside the 15–30 KB mobile target (vs ~160 KB for 5 s 16 kHz mono WAV, a **10.5× reduction**).
- **Codec fallback order**: `audio/webm;codecs=opus` → `audio/ogg;codecs=opus` → `audio/mp4;codecs=mp4a.40.2` (iOS Safari / installed iOS PWA) → `audio/mp4` → `audio/webm`.
- **Online-mode WASM / model downloads**: **0 bytes / 0 requests** (verified in Playwright).

### 4. Free-Tier Capacity & Scaling Cost Estimates (10 attempts/user/day, avg 5 s clip)

Because Cloudflare's short-clip billing granularity (exact per-second vs 10 s reserve vs worst-case 30 s Whisper window) must be confirmed on a live Workers AI call, we report all three models:

| Daily Speaking Users | Daily Attempts | CF Proportional (\$ / mo) | CF 10s-Reserved (\$ / mo) | CF 30s-Window Worst-Case (\$ / mo) | Azure Speech S0 (\$ / mo) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **100** | 1,000 | **\$0.00** (3,886 Neurons/day — fits 20% reserve) | **\$0.00** (7,772 Neurons/day — fits 20% reserve) | \$9.39 (23,315 Neurons/day) | \$41.67 |
| **1,000** | 10,000 | **\$14.52** | \$27.35 | \$78.64 | \$416.67 |
| **5,000** | 50,000 | **\$65.82** | \$129.93 | \$386.40 | \$2,083.33 |
| **10,000** | 100,000 | **\$129.93** | \$258.17 | \$771.10 | \$4,166.67 |

Free-tier daily user ceiling (with 20% reserve = 8,000 usable Neurons/day, 10 attempts/user/day, 5 s avg): **205 users/day** (proportional) / **102 users/day** (10s-reserved) / **34 users/day** (30s-window worst case).

### 5. Live Cloudflare Benchmark Status & Provisioning Blocker

- `ai/asr/benchmark_cloudflare.py` is ready to run against the exact 40 FLEURS clips + curriculum stress phrases.
- The VM's current `CLOUDFLARE_API_TOKEN` is active (`expires_on: 2027-01-04`), but `/accounts` returns `[]` (no `Account:Read` scope and no `CLOUDFLARE_ACCOUNT_ID` env var).
- **One-time founder setup needed** to run the live Cloudflare benchmark & deploy `workers/speaking-api`: provide `CLOUDFLARE_ACCOUNT_ID` and a token scoped with `Workers Scripts:Edit`, `Workers AI:Read/Edit`, and `Account Settings:Read`. No Cloudflare Whisper accuracy numbers have been fabricated prior to live execution.

### 6. Live Cloudflare Workers AI Deployment & Benchmark Results (Verified 2026-12-28)

- **Isolated Experimental Worker Deployed**: `https://learnmalaylah-speaking-lab-api.learnmalaylah.workers.dev` (Version `71b13978-1078-48b1-9f04-2be272fa61ee`, 25.53 KiB upload, native `env.AI` binding + SQLite `QuotaGuardDO`, `AUTH_MODE="firebase"`, completely isolated from production Worker `learnmalaylah`).
- **Live Endpoint Checks**:
  - `GET /health` → HTTP/2 `200`, `Cache-Control: no-store, private`.
  - `POST /transcribe` (unauthenticated) → HTTP/2 `401 AUTH_REQUIRED`, `Cache-Control: no-store, private`.
  - Speaking Lab V3 browser CORS check → `Connected — model @cf/openai/whisper-large-v3-turbo on Cloudflare Workers AI`.
- **40 Malaysian Malay FLEURS Clips** (`ai/results/cloudflare-whisper-turbo.json`, `language="ms"`, `vad_filter=true`, `condition_on_previous_text=false`, no `initial_prompt`):
  - **WER**: **9.62%** (`0.0962`) — best accuracy of all benchmarked models, beating `mesolitica/malaysian-whisper-small-v3` (12.87%) and `Tiny-Malaysian-STT-CTC` (16.12%) while carrying clear **MIT** weights and zero data retention.
  - **CER**: **3.11%** (`0.0311`).
  - **Exact full-sentence match**: 17.5% (7/40 long read sentences).
  - **End-to-end latency**: **1,862.8 ms** median (4,305.6 ms p95 over WAV upload).
- **Adversarial & Short-Word Stress Results**:
  - 3 s pure silence: `""` (0 hallucinations).
  - 10 dB white noise (3 FLEURS clips): **14.29% WER / 7.32% CER**.
  - Omitted words (3 truncated clips): **0/3 false accepts**.
  - Deliberately wrong answers (40 mismatched pairs): **0/40 (0.0%) false accepts**.
  - Short ~1 s synthetic TTS words (8 clips): 5/8 exact (`terima kasih` ×2, `selamat pagi` ×2, `makan` ×1); isolated 1 s `saya` transcribed as `Sayu` and `apa khabar` (Charon 1.13 s) as `Apu-tabar?` — confirming that short isolated words benefit from phrase context and human Malaysian voice validation.
- **Actual Neuron Consumption (Cloudflare GraphQL `aiInferenceAdaptiveGroups`)**:
  - **57 live calls** (~508 s = 8.47 audio minutes total) consumed **410.958 actual Neurons** (vs 394.9 theoretical at 46.63 Neurons/min — **within 4% of exact proportional per-second billing**, confirming **no 30-second minimum rounding penalty**).
  - Real measured average: **~4.05 Neurons per 5-second clip** → **~197–205 daily speaking users** fit inside the 8,000 usable free Neurons/day (20% reserve) at **AED 0**.
