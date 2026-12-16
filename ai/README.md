# `ai/` — experimental AI tooling (not part of the production app bundle)

Everything here is development / research tooling. Nothing in this folder ships to learners.

| Path | Purpose |
| :--- | :--- |
| `asr/benchmark.py` | Malaysian Malay ASR benchmark (WER / CER / real-time factor / load time) |
| `asr/optimize.py` | Whisper → CTranslate2 int8 conversion, size + accuracy + speed comparison |
| `asr/serve.py` | **Dev-only** local recogniser server used by the Speaking Lab (`/#/lab/speaking`) |
| `asr/metrics.py` | Dependency-free text normalisation, WER, CER (+ `test_metrics.py`) |
| `asr/fetch_fleurs.py` | Downloads the FLEURS `ms_my` test split to a cache **outside** the repo |
| `results/` | Committed, small, reproducible JSON results (text + metrics only, **no audio**) |
| `../notebooks/` | Google Colab notebooks (see `notebooks/README.md`) |

## Licence & attribution register (verified 2026-12-16 via the Hugging Face API / model cards)

> This is an engineering check, **not legal advice**. Re-verify before any commercial launch.

| Asset | Declared licence | Commercial status |
| :--- | :--- | :--- |
| `google/fleurs` (benchmark audio + transcripts) | CC-BY-4.0 | OK with attribution — Conneau et al. 2022, “FLEURS” |
| `openai/whisper-{tiny,base,small}` (baselines) | Apache-2.0 | OK |
| `mesolitica/malaysian-whisper-{tiny,base,small-v3,…}` | **None declared** on the model card (metadata `license: NONE`) | **UNRESOLVED.** No licence ⇒ default copyright applies. Do **not** ship or host these commercially until Mesolitica confirms a licence in writing (or we pick a model with an explicit licence). Fine for private research/benchmarking. |
| Mesolitica training data (`Malaysian-STT-Whisper`, `IMDA-STT`, …) | None declared; includes YouTube pseudo-labels and the IMDA corpus | **UNRESOLVED** — data provenance may carry its own restrictions |
| `SeamlessX/malaysian-faster-whisper-small-v3-ct2` | Apache-2.0 (third-party conversion) | Conversion is Apache-2.0 but is derived from an unlicensed base — inherits the uncertainty |
| `mesolitica/malaya-speech` (training code) | MIT | OK |
| `Scicom-intl/Tiny-Malaysian-STT-{CTC,Transducer}` (arXiv 2612.02114; sherpa-onnx; int8 <50 MB) | **Apache-2.0** (model card + HF metadata); paper CC-BY-4.0 | Licence is explicit. **Best candidate for a commercial, on-device/offline recogniser.** Training data (incl. a private telephony set and teacher-model transcripts) should still be reviewed. Not yet benchmarked by us. |

Model weights and datasets are **never** committed (see `.gitignore`); scripts download them at run time.
