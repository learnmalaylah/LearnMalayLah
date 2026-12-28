import { describe, expect, it } from "vitest";
import { compareSpokenToExpected, normalizeSpoken } from "../compare";

describe("normalizeSpoken", () => {
  it("lowercases, strips punctuation, keeps reduplication hyphens", () => {
    expect(normalizeSpoken("Sama-sama!  Terima  kasih.")).toBe(
      "sama-sama terima kasih",
    );
  });
});

describe("compareSpokenToExpected", () => {
  it("reports an exact transcript match", () => {
    const r = compareSpokenToExpected("Selamat pagi", "selamat pagi.");
    expect(r.verdict).toBe("match");
    expect(r.wordMatchRate).toBe(1);
    expect(r.alignment.every((w) => w.status === "match")).toBe(true);
  });

  it("treats near-spellings as close, with honest wording", () => {
    const r = compareSpokenToExpected("Apa khabar?", "apa kabar");
    expect(r.verdict).toBe("close");
    expect(r.alignment[1]).toMatchObject({
      status: "near",
      expected: "khabar",
      heard: "kabar",
    });
    expect(r.feedback.join(" ")).toMatch(/not a pronunciation score/i);
  });

  it("flags missing words", () => {
    const r = compareSpokenToExpected("terima kasih banyak", "terima kasih");
    expect(r.alignment.map((w) => w.status)).toEqual([
      "match",
      "match",
      "missing",
    ]);
    expect(r.verdict).not.toBe("match");
    expect(r.feedback.join(" ")).toMatch(/banyak/);
  });

  it("flags extra words", () => {
    const r = compareSpokenToExpected("terima kasih", "terima kasih banyak");
    expect(r.alignment.map((w) => w.status)).toEqual([
      "match",
      "match",
      "extra",
    ]);
  });

  it("reports a substituted word as different, naming both words", () => {
    const r = compareSpokenToExpected(
      "terima kasih banyak",
      "terima banyak sekali",
    );
    expect(r.alignment.some((w) => w.status === "different")).toBe(true);
    expect(r.verdict).not.toBe("match");
  });

  it("returns mismatch for unrelated speech", () => {
    const r = compareSpokenToExpected("Selamat petang", "the weather is nice");
    expect(r.verdict).toBe("mismatch");
  });

  it("accepts a conversational variant when it matches better", () => {
    const r = compareSpokenToExpected("Saya mahu makan", "saya nak makan", [
      "Saya nak makan",
    ]);
    expect(r.verdict).toBe("match");
    expect(r.bestExpected).toBe("Saya nak makan");
  });

  it("handles silence / empty transcripts", () => {
    const r = compareSpokenToExpected("Selamat pagi", "   ");
    expect(r.verdict).toBe("no-speech");
    expect(r.alignment).toEqual([]);
  });

  it("never claims to score pronunciation in any verdict", () => {
    for (const heard of ["selamat pagi", "selamat", "hello", ""]) {
      const text = compareSpokenToExpected("Selamat pagi", heard).feedback.join(
        " ",
      );
      expect(text).not.toMatch(
        /pronunciation (score|accuracy) of|you pronounced (it )?(perfectly|correctly)/i,
      );
    }
  });
});
