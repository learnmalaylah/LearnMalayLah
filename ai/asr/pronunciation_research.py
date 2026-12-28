"""Research-only helper: teacher-forced expected-text log-likelihoods using Whisper.

IMPORTANT:
  This is an UNVALIDATED research signal. It is NOT a pronunciation score and MUST NOT be
  shown to learners as a pronunciation grade until validated against native Malaysian human
  ratings (see notebooks/05_pronunciation_assessment_research.ipynb and docs/AI_ROADMAP.md).
"""

from __future__ import annotations

import math

import numpy as np


def word_likelihoods(model, processor, audio: np.ndarray, expected_text: str, device: str = "cpu") -> list[dict]:
    """Compute mean token log-probability and pseudo-probability per word for expected_text."""
    import torch
    import torch.nn.functional as F

    feats = processor(audio, sampling_rate=16_000, return_tensors="pt").input_features.to(device)
    if next(model.parameters()).dtype == torch.float16:
        feats = feats.half()

    prompt_ids = processor.get_decoder_prompt_ids(language="ms", task="transcribe")
    prefix = [model.config.decoder_start_token_id] + [tok for _, tok in prompt_ids]
    words = expected_text.strip().split()
    if not words:
        return []

    word_spans: list[tuple[str, int, int]] = []
    tokens = list(prefix)
    for idx, word in enumerate(words):
        piece = word if idx == 0 else f" {word}"
        w_ids = processor.tokenizer.encode(piece, add_special_tokens=False)
        start = len(tokens)
        tokens.extend(w_ids)
        word_spans.append((word, start, len(tokens)))

    decoder_input_ids = torch.tensor([tokens], dtype=torch.long, device=device)
    with torch.inference_mode():
        logits = model(input_features=feats, decoder_input_ids=decoder_input_ids).logits[0]
        log_probs = F.log_softmax(logits.float(), dim=-1)

    results = []
    for word, start, end in word_spans:
        # Logit at position t-1 predicts token at position t
        scores = [float(log_probs[pos - 1, tokens[pos]].item()) for pos in range(start, end) if pos > 0]
        mean_lp = sum(scores) / len(scores) if scores else float("-inf")
        results.append(
            {
                "word": word,
                "mean_log_prob": round(mean_lp, 3),
                "approx_prob": round(math.exp(max(mean_lp, -20.0)), 4),
            }
        )
    return results
