# LearnMalayLah — Google Colab GPU Notebooks

Click any **Open in Colab** badge below to run that experiment in the cloud using NVIDIA GPUs — **zero local setup, zero MacBook CPU load, and zero manual Python coding required**.

> **Important:** Google Colab is for **benchmarking, optimization, asset generation, and research only**. Never use Colab as a permanent production API server or try to circumvent its session/resource limits.

---

## Notebook Index (Click to Open)

| # | Notebook | Purpose | Recommended Runtime | Direct Link |
| :--- | :--- | :--- | :--- | :--- |
| **01** | `01_asr_benchmark_cpu_vs_gpu.ipynb` | Benchmark Malaysian Whisper Base & Small v3 vs. OpenAI baselines on **CPU and GPU** (same 40+ FLEURS `ms_my` human speech clips) | **T4 or L4 GPU** | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/learnmalaylah/LearnMalayLah/blob/feature/ai-speech-experiments/notebooks/01_asr_benchmark_cpu_vs_gpu.ipynb) |
| **02** | `02_quantization_and_size_optimization.ipynb` | Convert Malaysian Whisper to **CTranslate2 (`int8`, `float16`, `int8_float16`)** and measure disk size, WER/CER delta, and speed | **T4 GPU** (or CPU) | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/learnmalaylah/LearnMalayLah/blob/feature/ai-speech-experiments/notebooks/02_quantization_and_size_optimization.ipynb) |
| **03** | `03_browser_model_conversion.ipynb` | Export Whisper to **ONNX int8** for browser/mobile sizing AND benchmark **Apache-2.0 `Scicom-intl/Tiny-Malaysian-STT-CTC`** (~44 MB) via `sherpa-onnx` | **CPU or T4 GPU** | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/learnmalaylah/LearnMalayLah/blob/feature/ai-speech-experiments/notebooks/03_browser_model_conversion.ipynb) |
| **04** | `04_optional_finetuning_lora.ipynb` | **Optional** LoRA fine-tuning scaffold (defaults to `DRY_RUN=True`, enforces explicit consent + commercial licence checks) | **L4 or T4 GPU** | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/learnmalaylah/LearnMalayLah/blob/feature/ai-speech-experiments/notebooks/04_optional_finetuning_lora.ipynb) |
| **05** | `05_pronunciation_assessment_research.ipynb` | **Research-only** expected-text word log-likelihood experiment + human-rater validation protocol (not a pronunciation score) | **T4 GPU** (or CPU) | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/learnmalaylah/LearnMalayLah/blob/feature/ai-speech-experiments/notebooks/05_pronunciation_assessment_research.ipynb) |
| **06** | `06_educational_image_generation_and_asset_processing.ipynb` | Generate **Apache-2.0 `FLUX.1-schnell`** vocabulary illustrations + resize to **≤40 KB mobile WebP** with provenance manifest | **T4 or L4 GPU** | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/learnmalaylah/LearnMalayLah/blob/feature/ai-speech-experiments/notebooks/06_educational_image_generation_and_asset_processing.ipynb) |
| **07** | `07_personalized_learning_research.ipynb` | Synthetic SM-2 spaced-repetition & weakness-tag simulation (no real learner PII, no premature ML training) | **CPU** (0 compute units) | [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/learnmalaylah/LearnMalayLah/blob/feature/ai-speech-experiments/notebooks/07_personalized_learning_research.ipynb) |

---

## Step-by-Step: How to Run Any Notebook (No Coding Needed)

1. **Sign in to Google Colab** using the Google Account linked to your **Google AI Pro** subscription.
2. **Click an "Open in Colab" badge** in the table above.
3. **Select a GPU runtime** (for notebooks 01, 02, 04, 05, 06):
   - In the top menu bar, click **Runtime → Change runtime type**.
   - Under **Hardware accelerator**, select **T4 GPU** (best compute-unit efficiency) or **L4 GPU** (faster, 24 GB VRAM, ideal for `FLUX.1-schnell` or larger Whisper models).
   - Click **Save**.
4. **Run everything in one click**:
   - Click **Runtime → Run all** (or press `Ctrl+F9` / `Cmd+F9`).
   - If Colab shows *"Warning: This notebook was not authored by Google"*, click **Run anyway** (it comes directly from your own `learnmalaylah/LearnMalayLah` repository).
5. **Download your results**:
   - The final cell automatically triggers a browser download of the small JSON results summary (`summary.json`, `quantization-summary.json`, etc.).
   - **Disconnect when done**: Click **Runtime → Disconnect and delete runtime** so you stop consuming compute units immediately.

### One-Time Setup for Notebook 06 (`FLUX.1-schnell` Images Only)
Notebooks 01–05 and 07 require **zero API keys or tokens**. Only Notebook 06 needs a free Hugging Face read token because `FLUX.1-schnell` has a one-click license gate:
1. Visit [`black-forest-labs/FLUX.1-schnell`](https://huggingface.co/black-forest-labs/FLUX.1-schnell) on Hugging Face and click **Agree** (Apache-2.0).
2. Create a **Read** token at [huggingface.co/settings/tokens](https://huggingface.co/settings/tokens).
3. In Colab, click the **🔑 Secrets** icon in the left sidebar → **Add new secret** → Name: `HF_TOKEN`, Value: your read token → toggle **Notebook access** ON.

---

## Google AI Pro Subscription — Verified Colab GPU Entitlements (Dec 2026)

As of late 2026, Google bundles premium Colab benefits directly into **Google AI Pro** (no separate Colab Pro purchase or GCP billing required):
- **Monthly Compute Units**: **200 compute units/month** included with Google AI Pro (units expire after 90 days if unused; unused units do not roll over indefinitely).
- **Available Accelerators**: Priority access to **NVIDIA T4** (~1.1–2 units/hr), **NVIDIA L4 24 GB VRAM** (~1.5–4.8 units/hr depending on load), and higher-tier GPUs when capacity permits.
- **CPU Runtimes**: Consume **0 compute units** (use CPU for Notebook 07 and lightweight `sherpa-onnx` checks).
- **Additional Budget**: **AED 0** — do not click "Purchase more units" or enable pay-as-you-go billing. Always disconnect runtimes after each run to preserve your monthly allowance.
- **Note**: GPU availability and compute-unit burn rates are dynamic and not guaranteed by Google; never treat Colab as an unlimited or always-on production backend.

---

## Rebuilding Notebooks After Edits

The notebooks are generated deterministically from [`notebooks/_build.py`](_build.py) so diffs stay clean:

```bash
python3 notebooks/_build.py
```
