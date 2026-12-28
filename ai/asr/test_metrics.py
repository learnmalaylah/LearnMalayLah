from metrics import cer_stats, corpus_rate, normalize_text, wer_stats


def test_normalize_keeps_reduplication_and_strips_punctuation():
    assert normalize_text("Sama-sama!  Terima  kasih.") == "sama-sama terima kasih"


def test_wer_exact_match_is_zero():
    assert wer_stats("Selamat pagi", "selamat pagi.").rate == 0.0


def test_wer_counts_substitution_deletion_insertion():
    assert wer_stats("apa khabar hari ini", "apa kabar ini").errors == 2  # 1 sub + 1 del
    assert wer_stats("terima kasih", "terima kasih banyak").errors == 1  # 1 ins


def test_empty_reference_handling():
    assert wer_stats("", "").rate == 0.0
    assert wer_stats("", "hello").rate == 1.0


def test_cer_ignores_spaces():
    assert cer_stats("selamat pagi", "selamatpagi").errors == 0


def test_corpus_rate_is_micro_averaged():
    s = [wer_stats("a b c d", "a b c d"), wer_stats("x", "y")]
    assert corpus_rate(s) == 1 / 5
