"""Text normalisation and error-rate metrics for Malay ASR evaluation.

Dependency-free on purpose so it runs identically in Colab, CI and the local dev server.

IMPORTANT: WER/CER measure *transcription* error against a reference text.
They are NOT pronunciation scores.
"""

from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass

_PUNCT_RE = re.compile(r"[^\w\s'-]", flags=re.UNICODE)
_SPACE_RE = re.compile(r"\s+")


def normalize_text(text: str) -> str:
    """Lowercase, strip punctuation/diacritic noise, collapse whitespace.

    Hyphens inside words are kept ("sama-sama", "jalan-jalan") because reduplication is
    meaningful in Malay. Apostrophes are kept out of the vocabulary by mapping smart quotes.
    """
    text = unicodedata.normalize("NFKC", text).lower()
    text = text.replace("\u2019", "'").replace("\u2018", "'")
    text = _PUNCT_RE.sub(" ", text)
    text = _SPACE_RE.sub(" ", text).strip()
    return text


def _edit_distance(ref: list[str], hyp: list[str]) -> int:
    if not ref:
        return len(hyp)
    prev = list(range(len(hyp) + 1))
    for i, r in enumerate(ref, start=1):
        cur = [i] + [0] * len(hyp)
        for j, h in enumerate(hyp, start=1):
            cost = 0 if r == h else 1
            cur[j] = min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost)
        prev = cur
    return prev[-1]


@dataclass(frozen=True)
class ErrorStats:
    errors: int
    ref_len: int

    @property
    def rate(self) -> float:
        return self.errors / self.ref_len if self.ref_len else (0.0 if self.errors == 0 else 1.0)


def wer_stats(reference: str, hypothesis: str) -> ErrorStats:
    ref = normalize_text(reference).split()
    hyp = normalize_text(hypothesis).split()
    return ErrorStats(_edit_distance(ref, hyp), len(ref))


def cer_stats(reference: str, hypothesis: str) -> ErrorStats:
    ref = list(normalize_text(reference).replace(" ", ""))
    hyp = list(normalize_text(hypothesis).replace(" ", ""))
    return ErrorStats(_edit_distance(ref, hyp), len(ref))


def corpus_rate(stats: list[ErrorStats]) -> float:
    """Micro-averaged corpus error rate (sum errors / sum reference length)."""
    total_ref = sum(s.ref_len for s in stats)
    total_err = sum(s.errors for s in stats)
    return total_err / total_ref if total_ref else 0.0
