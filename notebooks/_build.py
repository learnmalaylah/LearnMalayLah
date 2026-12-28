#!/usr/bin/env python3
"""Generates the Colab notebooks in this folder (so they are diff-able and consistent).

    python notebooks/_build.py

Each notebook:
  * has an "Open in Colab" badge,
  * installs only what it needs, clones the PUBLIC repo (no credentials),
  * never commits weights/data, never needs a paid plan (free T4 is enough; CPU also works),
  * exports a small results JSON you can download (or save to your own Drive if you choose).
"""

from __future__ import annotations

import json
from pathlib import Path

HERE = Path(__file__).parent
REPO = "learnmalaylah/LearnMalayLah"
BRANCH = "feature/ai-speech-experiments"


def badge(name: str) -> str:
    url = f"https://colab.research.google.com/github/{REPO}/blob/{BRANCH}/notebooks/{name}"
    return f"[![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)]({url})"


def md(text: str) -> dict:
    return {"cell_type": "markdown", "metadata": {}, "source": text.strip("\n").splitlines(keepends=True)}


def code(text: str) -> dict:
    return {
        "cell_type": "code",
        "metadata": {},
        "execution_count": None,
        "outputs": [],
        "source": text.strip("\n").splitlines(keepends=True),
    }


SETUP = f'''
# ▶ Cell 1 — Setup (safe to re-run). No credentials needed; the repository is public.
import os, subprocess, sys, pathlib

REPO_DIR = pathlib.Path(os.environ.get("LML_REPO", "/content/LearnMalayLah"))
if not REPO_DIR.exists():
    subprocess.run(["git", "clone", "--depth", "1", "--branch", "{BRANCH}",
                    "https://github.com/{REPO}.git", str(REPO_DIR)], check=True)
os.chdir(REPO_DIR)

import torch
DEVICE = "cuda" if torch.cuda.is_available() else "cpu"
print("Device:", DEVICE, "|", torch.cuda.get_device_name(0) if DEVICE == "cuda" else "no GPU (this still works, just slower)")
if DEVICE == "cpu":
    print("Tip: Runtime ▸ Change runtime type ▸ T4 GPU (free tier; availability is not guaranteed).")
'''

PIP = lambda pkgs: f'''
# ▶ Cell 2 — Dependencies (Colab already ships torch; we only add what is missing)
%pip install -q {pkgs}
'''

DATA = '''
# ▶ Cell — Download the FLEURS Malay test split (CC-BY-4.0, ~520 MB, cached OUTSIDE the repo)
!python ai/asr/fetch_fleurs.py --dest /content/cache/fleurs_ms_my_test.parquet
'''

EXPORT = '''
# ▶ Export — download the small results file to your computer (nothing is uploaded anywhere else).
try:
    from google.colab import files
    files.download(str(RESULT))
except ImportError:
    print("Not running in Colab; results are at", RESULT)
'''

FOOTER = """
---
**Honesty notes.** WER/CER measure *transcription* mismatch, **not pronunciation quality**. Colab free GPUs are not
guaranteed and sessions are time-limited; this notebook is for experiments, **not** a production server.
Check licences in [`ai/README.md`](https://github.com/learnmalaylah/LearnMalayLah/blob/feature/ai-speech-experiments/ai/README.md) before any commercial use.
"""


def notebook(name: str, cells: list[dict]) -> None:
    nb = {
        "cells": cells,
        "metadata": {
            "colab": {"provenance": [], "name": name},
            "kernelspec": {"display_name": "Python 3", "language": "python", "name": "python3"},
            "language_info": {"name": "python"},
            "accelerator": "GPU",
        },
        "nbformat": 4,
        "nbformat_minor": 5,
    }
    (HERE / name).write_text(json.dumps(nb, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print("wrote", name)


# --------------------------------------------------------------------------------------------------
notebook(
    "01_asr_benchmark_cpu_vs_gpu.ipynb",
    [
        md(f"""
# 01 · Malaysian Malay speech recognition benchmark (CPU vs GPU)
{badge("01_asr_benchmark_cpu_vs_gpu.ipynb")}

**What you do:** Runtime ▸ *Run all*. **What you get:** WER / CER / speed for Malaysian Whisper vs. OpenAI Whisper baselines on
real human Malay speech ([FLEURS](https://huggingface.co/datasets/google/fleurs) `ms_my`, CC-BY-4.0), run on **GPU and CPU in the same session** so the
comparison is fair. Results are a small JSON you can download.

⚠️ WER ≠ pronunciation assessment. ⚠️ `mesolitica/*` models declare **no licence** — fine for research, unresolved for commercial use.
"""),
        code(SETUP),
        code(PIP("soundfile pyarrow")),
        code(DATA),
        code('''
# ▶ Choose what to benchmark (defaults = the models we shortlisted). Change freely.
MODELS = [
    "mesolitica/malaysian-whisper-base",
    "mesolitica/malaysian-whisper-small-v3",
    "openai/whisper-base",
    "openai/whisper-small",
]
N_CLIPS = 40            # 40 is quick (a few minutes); use 200+ for tighter confidence
PARQUET = "/content/cache/fleurs_ms_my_test.parquet"
RESULT = pathlib.Path("/content/results"); RESULT.mkdir(exist_ok=True, parents=True)
'''),
        code('''
# ▶ Run on GPU (if available) and on CPU, with identical clips and decoding.
runs = {}
devices = (["cuda"] if DEVICE == "cuda" else []) + ["cpu"]
for dev in devices:
    out = RESULT / f"fleurs-ms_my-{dev}.json"
    cmd = ["python", "ai/asr/benchmark.py", "--models", *MODELS, "--source", "fleurs", "--parquet", PARQUET,
           "-n", str(N_CLIPS), "--device", dev, "--out", str(out)]
    print(">>", " ".join(cmd)); subprocess.run(cmd, check=True, env={**os.environ, "TRANSFORMERS_VERBOSITY": "error"})
    runs[dev] = json.loads(out.read_text()) if (json := __import__("json")) else None
'''),
        code('''
# ▶ Results table
import pandas as pd
rows = []
for dev, rep in runs.items():
    for r in rep["results"]:
        rows.append({"device": dev, "gpu": rep["environment"].get("gpu"), "model": r["model"], "params_M": r["params_millions"],
                     "WER": r["wer"], "CER": r["cer"], "RTF (↓ faster)": r["rtf"], "load_s": r["load_seconds"]})
df = pd.DataFrame(rows).sort_values(["model", "device"])
display(df)
RESULT = RESULT / "summary.json"
RESULT.write_text(json.dumps({"runs": runs}, ensure_ascii=False, indent=1))
print("RTF = processing seconds per audio second. RTF < 1 means faster than real time.")
'''),
        code(EXPORT),
        md(FOOTER),
    ],
)

# --------------------------------------------------------------------------------------------------
notebook(
    "02_quantization_and_size_optimization.ipynb",
    [
        md(f"""
# 02 · Quantization & size optimisation (CTranslate2 / faster-whisper)
{badge("02_quantization_and_size_optimization.ipynb")}

Converts a Malaysian Whisper checkpoint to CTranslate2 at several precisions and reports **size on disk, WER and speed** for each,
so we can see what quantisation costs in accuracy. Converted weights stay in `/content` (never committed).

*Runtime ▸ Run all.* Use a **T4 GPU** to also see `float16`.
"""),
        code(SETUP),
        code(PIP("soundfile pyarrow faster-whisper ctranslate2")),
        code(DATA),
        code('''
MODEL = "mesolitica/malaysian-whisper-base"      # try malaysian-whisper-small-v3 too
PARQUET = "/content/cache/fleurs_ms_my_test.parquet"
N_CLIPS = 40
COMPUTE_TYPES = ["float32", "int8"] + (["float16", "int8_float16"] if DEVICE == "cuda" else [])
RESULT_DIR = pathlib.Path("/content/results"); RESULT_DIR.mkdir(parents=True, exist_ok=True)
'''),
        code('''
import json, pandas as pd
rows = []
for ct in COMPUTE_TYPES:
    out = RESULT_DIR / f"ct2-{MODEL.split('/')[-1]}-{ct}.json"
    subprocess.run(["python", "ai/asr/optimize.py", "--model", MODEL, "--parquet", PARQUET, "-n", str(N_CLIPS),
                    "--compute-type", ct, "--cache", "/content/cache/ct2", "--out", str(out)], check=True,
                   env={**os.environ, "TRANSFORMERS_VERBOSITY": "error"})
    r = json.loads(out.read_text())
    rows.append({"compute_type": ct, "device": r["device"], "size_MB": r["size_mb"]["ct2"], "WER": r["wer"], "CER": r["cer"], "RTF": r["rtf"]})
df = pd.DataFrame(rows); display(df)
RESULT = RESULT_DIR / "quantization-summary.json"; RESULT.write_text(df.to_json(orient="records", indent=1))
'''),
        code(EXPORT),
        md("""
**Reading the table:** if `int8` WER is within ~1 point of `float32` but ~3–4× smaller, int8 is the right server-side choice.
Browser delivery needs a different format — see notebook 03.
""" + FOOTER),
    ],
)

# --------------------------------------------------------------------------------------------------
notebook(
    "03_browser_model_conversion.ipynb",
    [
        md(f"""
# 03 · Browser-compatible models (ONNX int8, Transformers.js / sherpa-onnx)
{badge("03_browser_model_conversion.ipynb")}

Two routes to **on-device, offline** recognition in a phone browser:

1. **Convert Malaysian Whisper → ONNX int8** (for `onnxruntime-web` / Transformers.js). Reports download size per file.
2. **Test the Apache-2.0 [Scicom Tiny-Malaysian-STT](https://huggingface.co/Scicom-intl/Tiny-Malaysian-STT-CTC)** (≈44 MB int8, built for sherpa-onnx) — the most
   promising *commercially licensed* small model we found.

Phone constraint: keep the **first-use download ≲ 50–100 MB** and cache it (Cache API / service worker).
"""),
        code(SETUP),
        code(PIP("optimum[onnxruntime] onnx onnxruntime soundfile pyarrow huggingface_hub")),
        code('''
# ▶ Route 1: export to ONNX and dynamically quantise to int8
MODEL = "mesolitica/malaysian-whisper-base"
OUT = pathlib.Path("/content/onnx") / MODEL.split("/")[-1]
!optimum-cli export onnx --model {MODEL} --task automatic-speech-recognition-with-past {OUT}
from onnxruntime.quantization import quantize_dynamic, QuantType
for f in sorted(OUT.glob("*.onnx")):
    if "quant" in f.name: continue
    q = f.with_name(f.stem + "_int8.onnx")
    quantize_dynamic(str(f), str(q), weight_type=QuantType.QInt8)
rows = [(p.name, round(p.stat().st_size/1e6, 1)) for p in sorted(OUT.glob("*.onnx"))]
import pandas as pd; display(pd.DataFrame(rows, columns=["file", "MB"]))
'''),
        code('''
# ▶ Route 2: Scicom Tiny Malaysian STT (Apache-2.0). Download the CTC int8 model + tokens only (small).
from huggingface_hub import hf_hub_download, list_repo_files
files = [f for f in list_repo_files("Scicom-intl/Tiny-Malaysian-STT-CTC") if f in ("model.int8.onnx", "tokens.txt")]
print("files:", files)
paths = [hf_hub_download("Scicom-intl/Tiny-Malaysian-STT-CTC", f, local_dir="/content/tiny-ctc") for f in files]
print({pathlib.Path(p).name: round(pathlib.Path(p).stat().st_size/1e6, 1) for p in paths}, "MB")
'''),
        code(PIP("sherpa-onnx")),
        code('''
# ▶ Evaluate Tiny-STT on FLEURS (same 40 clips as the Whisper benchmark) with sherpa-onnx on CPU
!python ai/asr/fetch_fleurs.py --dest /content/cache/fleurs_ms_my_test.parquet
!python ai/asr/eval_sherpa.py --model-dir /content/tiny-ctc --parquet /content/cache/fleurs_ms_my_test.parquet -n 40 --threads 2 --out /content/results/tiny-stt-ctc.json
RESULT = pathlib.Path("/content/results/tiny-stt-ctc.json")
'''),
        code(EXPORT),
        md("""
**Next step if numbers look good:** load the model in the browser with `sherpa-onnx` WASM (or Transformers.js for Whisper ONNX) inside a Web Worker,
cache it, and measure on real phones. We have **not** done in-browser inference yet — see `docs/AI_ROADMAP.md`.
""" + FOOTER),
    ],
)

# --------------------------------------------------------------------------------------------------
notebook(
    "04_optional_finetuning_lora.ipynb",
    [
        md(f"""
# 04 · OPTIONAL — LoRA fine-tuning of a Whisper model for LearnMalayLah vocabulary
{badge("04_optional_finetuning_lora.ipynb")}

> **Do not run this unless the benchmark shows a real gap.** Malaysian Whisper Small v3 already reaches ~13% WER on read speech (our 40-clip CPU run), so
> fine-tuning is *not currently justified*. This notebook is a ready scaffold for when we have **consented, licensed** learner/teacher recordings.

Safeguards built in:
* Defaults to **dry-run** (validates your data manifest, trains nothing).
* Only accepts a manifest of audio you have **explicit consent and rights** for. Never uses learner audio collected without consent.
* Uses LoRA (small adapter, tens of MB) — never commit base weights.
* Base model licence must be explicit. `openai/whisper-*` is Apache-2.0; `mesolitica/*` is **unlicensed** — the notebook refuses it unless you set `I_ACCEPT_LICENCE_RISK=True`.
"""),
        code(SETUP),
        code(PIP("peft accelerate soundfile pyarrow jiwer")),
        code('''
# ▶ Configuration
BASE_MODEL = "openai/whisper-small"          # explicit Apache-2.0 licence
I_ACCEPT_LICENCE_RISK = False                # only for private research with unlicensed bases
MANIFEST = "/content/my_manifest.jsonl"      # lines: {"audio": "/content/clips/a.wav", "text": "selamat pagi", "consent": true}
DRY_RUN = True                               # flip to False deliberately
EPOCHS, LR, BATCH = 3, 1e-4, 8

UNLICENSED = ("mesolitica/",)
if BASE_MODEL.startswith(UNLICENSED) and not I_ACCEPT_LICENCE_RISK:
    raise SystemExit("Refusing: this base model declares no licence. See ai/README.md.")
'''),
        code('''
# ▶ Validate the manifest (consent + files + text) — always runs
import json, os
rows = [json.loads(l) for l in open(MANIFEST)] if os.path.exists(MANIFEST) else []
bad = [r for r in rows if not r.get("consent") or not os.path.exists(r.get("audio", "")) or not r.get("text", "").strip()]
print(f"{len(rows)} rows, {len(bad)} invalid (missing consent/audio/text)")
assert not bad, "Fix or remove rows without consent/audio/text."
if not rows:
    print("No manifest yet — upload one to /content/my_manifest.jsonl (see markdown above). Nothing to train on, stopping.")
'''),
        code('''
# ▶ Train (only when DRY_RUN = False and a valid manifest exists)
if DRY_RUN or not rows:
    print("Dry run — skipping training.")
else:
    subprocess.run(
        ["python", "ai/asr/finetune_lora.py", "--base", BASE_MODEL, "--manifest", MANIFEST,
         "--epochs", str(EPOCHS), "--lr", str(LR), "--batch", str(BATCH), "--out", "/content/lora-adapter"],
        check=True,
    )
'''),
        code('''
# ▶ Before/after on held-out FLEURS (so we know if it actually helped) — run notebook 01 pointing at the adapter-merged model.
print("Compare WER before vs after on FLEURS *and* on your held-out manifest. Adopt only if it improves without regressing FLEURS.")
'''),
        md(FOOTER),
    ],
)

# --------------------------------------------------------------------------------------------------
notebook(
    "05_pronunciation_assessment_research.ipynb",
    [
        md(f"""
# 05 · RESEARCH — towards genuine pronunciation assessment
{badge("05_pronunciation_assessment_research.ipynb")}

**Speech-to-text ≠ pronunciation assessment.** A transcript can match while pronunciation is off, or mismatch because of a recogniser quirk.
This notebook explores a *real* but **unvalidated** signal and lays out what we need before it may be shown to learners.

**Experiment:** "expected-text likelihood" — how probable the Whisper model finds the *expected sentence* given the audio, per word
(teacher-forced log-probabilities). Low per-word likelihood *may* flag words worth another try.

**Not validated.** To become a learner-facing feature we need (1) native-rated recordings, (2) correlation with those ratings, (3) bias checks across accents/ages,
(4) consent + privacy review. Until then it stays in this notebook.

Alternatives (see `docs/AI_ROADMAP.md`): Azure Pronunciation Assessment lists `ms-MY` support (paid beyond free tier; sends audio to Microsoft); GOP with a CTC acoustic model.
"""),
        code(SETUP),
        code(PIP("soundfile pyarrow")),
        code('''
MODEL = "mesolitica/malaysian-whisper-base"
import numpy as np, torch
from transformers import WhisperForConditionalGeneration, WhisperProcessor
proc = WhisperProcessor.from_pretrained(MODEL)
model = WhisperForConditionalGeneration.from_pretrained(MODEL).to(DEVICE).eval()
'''),
        code('''
import sys; sys.path.insert(0, "ai/asr")
from pronunciation_research import word_likelihoods
import json

samples = json.load(open("public/audio/samples/gemini/samples.json"))["samples"]
clip = next(s for s in samples if s["lang"] == "ms-MY")
from benchmark import decode_audio
audio = decode_audio(open(f"public/audio/samples/gemini/{clip['filename']}", "rb").read())

print("Expected:", clip["text"])
print(word_likelihoods(model, proc, audio, clip["text"], DEVICE))
print("Different sentence:", "Saya suka makan nasi lemak")
print(word_likelihoods(model, proc, audio, "Saya suka makan nasi lemak", DEVICE))
'''),
        code('''
# ▶ Validation protocol (fill in when we have consented, native-rated data)
PROTOCOL = {
  "data": "≥200 consented recordings across ≥20 speakers (ages, genders, accents), each rated 1–5 by ≥2 native Malaysian raters",
  "metric": "Spearman correlation between model score and mean human rating; inter-rater agreement (Krippendorff α)",
  "bar_to_ship": "ρ ≥ 0.6 overall and no accent/age group with ρ < 0.4; feedback phrased as 'practice hints', never a grade",
  "privacy": "opt-in recording, explicit consent, deletion on request, no storage by default",
}
print(json.dumps(PROTOCOL, indent=1))
RESULT = pathlib.Path("/content/results.json"); RESULT.write_text(json.dumps(PROTOCOL, indent=1))
'''),
        md(FOOTER),
    ],
)

# --------------------------------------------------------------------------------------------------
notebook(
    "06_educational_image_generation_and_asset_processing.ipynb",
    [
        md(f"""
# 06 · Educational illustrations & mobile asset processing
{badge("06_educational_image_generation_and_asset_processing.ipynb")}

Generates **original** vocabulary illustrations on a Colab GPU and converts them to **small mobile WebP** files, with a licence/provenance manifest.

* Model: [`black-forest-labs/FLUX.1-schnell`](https://huggingface.co/black-forest-labs/FLUX.1-schnell) — **Apache-2.0** (commercial use allowed). Gated: you must click *Agree* on its
  Hugging Face page once and provide a **read** token via Colab *Secrets* (🔑 icon) named `HF_TOKEN`. The token is never printed or saved.
* Rimau mascot consistency: this notebook generates **vocabulary/scene illustrations**, *not* new versions of Rimau. Rimau expressions should be drawn/approved by a human artist
  (or generated from a reviewed reference sheet) — generative models drift off-model.
* Needs a GPU (free T4 is enough with `enable_model_cpu_offload`).

The **asset-processing** section (resize → WebP → size budget → manifest) works on CPU and is the part tested in CI.
"""),
        code(SETUP),
        code(PIP("diffusers transformers accelerate sentencepiece protobuf pillow")),
        code('''
# ▶ Style guide: one shared style keeps the set visually consistent and culturally grounded.
STYLE = ("flat vector illustration, warm friendly style, soft rounded shapes, Malaysian green #0F6B4F and gold #F4B942 accents, "
         "cream background, no text, no logos, centered single subject")
PROMPTS = {
  "nasi-lemak": "a plate of nasi lemak with sambal, cucumber, egg and anchovies on banana leaf",
  "teh-tarik": "a glass of teh tarik with frothy top at a mamak stall table",
  "bas": "a Malaysian city bus on a sunny street",
}
BUDGET_KB = 40      # mobile budget per illustration
'''),
        code('''
# ▶ Generate (GPU). Skips automatically on CPU.
import torch, pathlib
OUT_RAW = pathlib.Path("/content/raw"); OUT_RAW.mkdir(exist_ok=True)
if DEVICE != "cuda":
    print("No GPU: skipping generation. Use Runtime ▸ Change runtime type ▸ T4 GPU.")
else:
    from google.colab import userdata
    from diffusers import FluxPipeline
    pipe = FluxPipeline.from_pretrained("black-forest-labs/FLUX.1-schnell", torch_dtype=torch.bfloat16, token=userdata.get("HF_TOKEN"))
    pipe.enable_model_cpu_offload()
    for slug, subject in PROMPTS.items():
        img = pipe(f"{subject}, {STYLE}", num_inference_steps=4, guidance_scale=0.0, height=768, width=768,
                   generator=torch.Generator("cpu").manual_seed(7)).images[0]
        img.save(OUT_RAW / f"{slug}.png")
    print(sorted(p.name for p in OUT_RAW.iterdir()))
'''),
        code('''
# ▶ Process for mobile: 512px WebP under the size budget + provenance manifest (works on CPU)
import json, sys
sys.path.insert(0, ".")
from ai.assets.process import process_directory
manifest = process_directory(OUT_RAW, pathlib.Path("/content/assets"), max_side=512, budget_kb=BUDGET_KB,
                             provenance={"model": "black-forest-labs/FLUX.1-schnell", "licence": "Apache-2.0",
                                         "style": STYLE, "human_review": "REQUIRED before publication"})
import pandas as pd; display(pd.DataFrame(manifest["assets"]))
RESULT = pathlib.Path("/content/assets/manifest.json")
'''),
        code(EXPORT),
        md("""
Every generated image must be **reviewed by a human** for cultural accuracy (food, clothing, signage) before publication, and listed in `docs/CURRICULUM.md` provenance.
""" + FOOTER),
    ],
)

# --------------------------------------------------------------------------------------------------
notebook(
    "07_personalized_learning_research.ipynb",
    [
        md(f"""
# 07 · Future personalized learning & spaced-repetition research
{badge("07_personalized_learning_research.ipynb")}

Simulates and evaluates extensions to LearnMalayLah's SM-2 spaced repetition engine (`src/engine/srs.ts`) using **synthetic** learner review logs — **no real learner PII**.

> **Policy:** Do **not** train predictive ML models (e.g., BKT, FSRS neural weights, or DKT) until we have sufficient consented, anonymized review logs (recommended threshold: ≥500 active learners, ≥50,000 review events). Until then, deterministic SM-2 + weakness-tag prioritization is faster, transparent, and works 100% offline in IndexedDB.
"""),
        code(SETUP),
        code(PIP("pandas numpy")),
        code('''
# ▶ Simulate 1,000 synthetic review events across Malay register & vocabulary weakness tags
import json, math, random, pathlib
import numpy as np, pandas as pd

rng = random.Random(42)
TAGS = ["greetings", "register-standard-vs-casual", "food-ordering", "politeness", "numbers"]
rows = []
for learner_id in range(1, 21):
    weak_tag = rng.choice(TAGS)
    for step in range(50):
        tag = rng.choice(TAGS)
        p_correct = 0.55 if tag == weak_tag else 0.85
        correct = rng.random() < p_correct
        rating = rng.choice(["good", "easy"]) if correct else rng.choice(["again", "hard"])
        rows.append({"learner_id": f"sim-{learner_id:02d}", "tag": tag, "rating": rating, "correct": int(correct)})

df = pd.DataFrame(rows)
summary = df.groupby("tag").agg(reviews=("correct", "count"), accuracy=("correct", "mean"), again_rate=("rating", lambda s: (s == "again").mean())).reset_index()
display(summary.sort_values("accuracy"))
'''),
        code('''
# ▶ Weakness-aware recommendation rule (deterministic, runs offline in browser with AED 0 cost)
def recommend_focus(learner_df: pd.DataFrame, top_k: int = 2) -> list[dict]:
    agg = learner_df.groupby("tag").agg(attempts=("correct", "count"), accuracy=("correct", "mean")).reset_index()
    agg["priority_score"] = (1.0 - agg["accuracy"]) * np.log1p(agg["attempts"])
    return agg.sort_values("priority_score", ascending=False).head(top_k).to_dict(orient="records")

sample_rec = recommend_focus(df[df["learner_id"] == "sim-01"])
print("Sample deterministic recommendation for sim-01:", json.dumps(sample_rec, indent=2))
RESULT = pathlib.Path("/content/results/personalized-sim.json")
RESULT.parent.mkdir(parents=True, exist_ok=True)
RESULT.write_text(json.dumps({"synthetic_only": True, "sample_recommendation": sample_rec}, indent=2))
'''),
        code(EXPORT),
        md(FOOTER),
    ],
)

