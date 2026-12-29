import { describe, expect, it } from 'vitest';
import { evaluateExerciseResponse } from '../../engine/evaluator';
import { STATIC_AUDIO_MANIFEST } from '../audioManifest';
import { ILLUSTRATION_CATALOG, ILLUSTRATION_LIST } from '../illustrations';
import { COURSE_LIST, getAllLessons, getAllVocabulary, getPlayableLessons } from '../index';

describe('curriculum data integrity (expanded microlearning & grammar suite)', () => {
  it('provides focused microlearning, grammar & Listen & Learn lessons in sequential order for both courses (292 total across Chapters 1 & 2)', () => {
    expect(COURSE_LIST.map((c) => c.id).sort()).toEqual(['en-to-ms', 'ms-to-en']);

    const enMsLessons = getPlayableLessons('en-to-ms');
    const msEnLessons = getPlayableLessons('ms-to-en');

    expect(enMsLessons.length).toBe(157);
    expect(msEnLessons.length).toBe(155);
    expect(enMsLessons.map((l) => l.order)).toEqual(
      Array.from({ length: enMsLessons.length }, (_, i) => i + 1),
    );
    expect(msEnLessons.map((l) => l.order)).toEqual(
      Array.from({ length: msEnLessons.length }, (_, i) => i + 1),
    );

    // Both courses include dedicated interactive grammar, reading & Listen & Learn lessons across 20 units
    const enMsGrammar = enMsLessons.filter((l) => l.lessonKind === 'grammar');
    const msEnGrammar = msEnLessons.filter((l) => l.lessonKind === 'grammar');
    expect(enMsGrammar.length).toBeGreaterThanOrEqual(20);
    expect(msEnGrammar.length).toBeGreaterThanOrEqual(20);
    for (const g of [...enMsGrammar, ...msEnGrammar]) {
      expect(g.grammarConcept?.memoryRule.length).toBeGreaterThan(10);
      expect(g.exercises.length).toBeGreaterThanOrEqual(5);
    }

    const enMsReading = enMsLessons.filter((l) => l.lessonKind === 'reading');
    const msEnReading = msEnLessons.filter((l) => l.lessonKind === 'reading');
    expect(enMsReading.length).toBe(20);
    expect(msEnReading.length).toBe(20);
    for (const r of [...enMsReading, ...msEnReading]) {
      expect(r.readingPassage?.text.length).toBeGreaterThan(15);
      expect(r.readingPassage?.translation.length).toBeGreaterThan(15);
      expect(r.exercises.length).toBeGreaterThanOrEqual(5);
    }

    const enMsListening = enMsLessons.filter((l) => l.lessonKind === 'listening');
    const msEnListening = msEnLessons.filter((l) => l.lessonKind === 'listening');
    expect(enMsListening.length).toBe(22);
    expect(msEnListening.length).toBe(22);
    for (const l of [...enMsListening, ...msEnListening]) {
      expect(l.exercises.length).toBe(5);
      expect(l.order).toBeGreaterThan(1); // Never placed at the start of Unit 1
    }
  });

  it('keeps unique IDs across lessons, exercises, and vocabulary and enforces reviewStatus', () => {
    const lessons = getAllLessons();
    const lessonIds = new Set(lessons.map((l) => l.id));
    expect(lessonIds.size).toBe(lessons.length);

    const exerciseIds = new Set<string>();
    const exerciseTypesSeen = new Set<string>();

    for (const lesson of lessons) {
      expect(lesson.registerFocus.standardForm.length).toBeGreaterThan(0);
      expect(lesson.registerFocus.conversationalForm.length).toBeGreaterThan(0);
      expect(['REVIEW_REQUIRED', 'NATIVE_REVIEWED']).toContain(lesson.reviewStatus);

      if (lesson.status === 'playable') {
        expect(lesson.exercises.length, `Lesson ${lesson.id} needs >= 5 exercises`).toBeGreaterThanOrEqual(5);
        expect(lesson.vocabulary.length, `Lesson ${lesson.id} needs >= 1 vocab`).toBeGreaterThanOrEqual(1);
      }

      for (const ex of lesson.exercises) {
        expect(exerciseIds.has(ex.id), `Duplicate exercise ID ${ex.id}`).toBe(false);
        exerciseIds.add(ex.id);
        exerciseTypesSeen.add(ex.type);
        expect(['REVIEW_REQUIRED', 'NATIVE_REVIEWED']).toContain(ex.reviewStatus);
      }
    }

    // All 11 exercise types (including guided-listening) should be active across the curriculum
    for (const expectedType of [
      'multiple-choice',
      'listening',
      'guided-listening',
      'word-match',
      'sentence-builder',
      'fill-blank',
      'translation',
      'picture-choice',
      'audio-to-picture',
      'dialogue-choice',
      'vocab-recall',
    ]) {
      expect(exerciseTypesSeen.has(expectedType), `Missing exercise type ${expectedType}`).toBe(true);
    }

    const vocab = getAllVocabulary();
    const vocabIds = new Set(vocab.map((v) => v.id));
    expect(vocabIds.size).toBe(vocab.length);
    for (const item of vocab) {
      expect(item.audioId.trim().length).toBeGreaterThan(0);
      expect(item.audioText.trim().length).toBeGreaterThan(0);
      expect(['REVIEW_REQUIRED', 'NATIVE_REVIEWED']).toContain(item.reviewStatus);
    }
  });

  it('prevents answer leakage in placeholders across all typed exercises', () => {
    for (const lesson of getAllLessons()) {
      for (const ex of lesson.exercises) {
        if (ex.type === 'translation' || ex.type === 'vocab-recall') {
          expect(ex.placeholder, `${ex.id} placeholder must not show example answers`).not.toMatch(
            /^(e\.g\.|contoh:)/i,
          );
          const cleanAnswer = ex.standardAnswer.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
          if (cleanAnswer.length >= 3) {
            expect(
              ex.placeholder.toLowerCase().includes(cleanAnswer),
              `${ex.id} placeholder "${ex.placeholder}" leaks answer "${ex.standardAnswer}"`,
            ).toBe(false);
          }
        }
      }
    }
  });

  it('validates every answer key, option ID, and accepted variant through the evaluator', () => {
    for (const lesson of getAllLessons()) {
      for (const ex of lesson.exercises) {
        if (
          ex.type === 'multiple-choice' ||
          ex.type === 'listening' ||
          ex.type === 'picture-choice' ||
          ex.type === 'audio-to-picture' ||
          ex.type === 'dialogue-choice'
        ) {
          const ids = new Set(ex.options.map((o) => o.id));
          expect(ids.has(ex.correctOptionId), `${ex.id} missing correctOptionId in options`).toBe(true);
          const labels = ex.options.map((o) => o.label.trim().toLowerCase());
          expect(new Set(labels).size, `${ex.id} has duplicate option labels`).toBe(labels.length);
          expect(evaluateExerciseResponse(ex, ex.correctOptionId).isCorrect, `${ex.id} correctOptionId failed eval`).toBe(true);
        } else if (ex.type === 'fill-blank') {
          expect(ex.choices, `${ex.id} choices missing standardAnswer`).toContain(ex.standardAnswer);
          expect(evaluateExerciseResponse(ex, ex.standardAnswer).isCorrect, `${ex.id} standardAnswer failed eval`).toBe(true);
        } else if (ex.type === 'sentence-builder') {
          expect(evaluateExerciseResponse(ex, ex.tokens).isCorrect, `${ex.id} tokens failed eval`).toBe(true);
        } else if (ex.type === 'translation' || ex.type === 'vocab-recall') {
          expect(evaluateExerciseResponse(ex, ex.standardAnswer).isCorrect, `${ex.id} standardAnswer failed eval`).toBe(true);
          for (const variant of ex.acceptedVariants) {
            expect(evaluateExerciseResponse(ex, variant).isCorrect, `${ex.id} variant "${variant}" failed eval`).toBe(true);
          }
        } else if (ex.type === 'word-match') {
          expect(ex.pairs.length).toBeGreaterThanOrEqual(3);
          const lefts = ex.pairs.map((p) => p.left.trim().toLowerCase());
          const rights = ex.pairs.map((p) => p.right.trim().toLowerCase());
          expect(new Set(lefts).size, `${ex.id} has duplicate left values in word-match`).toBe(lefts.length);
          expect(new Set(rights).size, `${ex.id} has duplicate right values in word-match`).toBe(rights.length);
          const solved = Object.fromEntries(ex.pairs.map((p) => [p.id, p.right]));
          expect(evaluateExerciseResponse(ex, solved).isCorrect, `${ex.id} word-match failed eval`).toBe(true);
        }
      }
    }
  });

  it('validates all illustration references against the reusable illustration catalog', () => {
    expect(ILLUSTRATION_LIST.length).toBeGreaterThanOrEqual(35);

    for (const asset of ILLUSTRATION_LIST) {
      expect(asset.targetAssetPath).toMatch(/^\/illustrations\/.+\.webp$/);
      expect(asset.colabPrompt.length).toBeGreaterThan(30);
    }

    for (const lesson of getAllLessons()) {
      for (const vocab of lesson.vocabulary) {
        if (vocab.illustrationId) {
          expect(
            ILLUSTRATION_CATALOG[vocab.illustrationId],
            `Unknown illustrationId "${vocab.illustrationId}" on vocab ${vocab.id}`,
          ).toBeDefined();
        }
      }
      for (const ex of lesson.exercises) {
        if (ex.illustrationId) {
          expect(
            ILLUSTRATION_CATALOG[ex.illustrationId],
            `Unknown illustrationId "${ex.illustrationId}" on exercise ${ex.id}`,
          ).toBeDefined();
        }
        if (ex.type === 'picture-choice' || ex.type === 'audio-to-picture') {
          for (const opt of ex.options) {
            expect(
              ILLUSTRATION_CATALOG[opt.illustrationId],
              `Unknown option illustrationId "${opt.illustrationId}" on exercise ${ex.id}`,
            ).toBeDefined();
          }
        }
      }
    }
  });

  it('enforces 100% static Kore/Aoede audio coverage across all playable lessons, vocabulary, and spoken exercises', () => {
    const playableLessons = getAllLessons().filter((l) => l.status === 'playable');
    let staticMatchedCount = 0;

    for (const lesson of playableLessons) {
      const expectedLang = lesson.courseId === 'en-to-ms' ? 'ms-MY' : 'en-US';

      for (const vocab of lesson.vocabulary) {
        expect(vocab.audioId, `Vocab ${vocab.id} missing audioId`).toBeTruthy();
        expect(vocab.audioLang, `Vocab ${vocab.id} wrong audioLang`).toBe(expectedLang);

        const asset = STATIC_AUDIO_MANIFEST[vocab.audioId];
        expect(asset, `Vocab ${vocab.id} (${vocab.audioId}) missing from STATIC_AUDIO_MANIFEST`).toBeDefined();
        staticMatchedCount += 1;
        expect(asset.src).toMatch(/^\.\/audio\/(ms-MY|en-US)\/.+\.mp3$/);
        expect(asset.speaker).toMatch(asset.lang === 'ms-MY' ? /Kore|Native/i : /Aoede|Native/i);
      }

      for (const ex of lesson.exercises) {
        if (ex.type !== 'word-match') {
          expect(ex.audioId, `Exercise ${ex.id} must declare audioId`).toBeTruthy();
          expect(ex.audioLang, `Exercise ${ex.id} wrong audioLang`).toBe(expectedLang);
          const asset = STATIC_AUDIO_MANIFEST[ex.audioId!];
          expect(asset, `Exercise ${ex.id} (${ex.audioId}) missing from STATIC_AUDIO_MANIFEST`).toBeDefined();
          staticMatchedCount += 1;
          expect(asset.src).toMatch(/^\.\/audio\/(ms-MY|en-US)\/.+\.mp3$/);
          expect(asset.speaker).toMatch(asset.lang === 'ms-MY' ? /Kore|Native/i : /Aoede|Native/i);
        }
      }
    }

    expect(Object.keys(STATIC_AUDIO_MANIFEST).length).toBeGreaterThanOrEqual(137);
    expect(staticMatchedCount).toBeGreaterThanOrEqual(300);
  });

  it('keeps all 30 lessons completely free of Indonesian comparison notes', () => {
    const forbidden = /\b(indonesia|indonesian|bahasa indonesia|selamat sore|kabar|nggak)\b/i;

    for (const course of COURSE_LIST) {
      expect(course.description).not.toMatch(forbidden);
      for (const unit of course.units) {
        expect(unit.title).not.toMatch(forbidden);
        expect(unit.subtitle).not.toMatch(forbidden);
        for (const lesson of unit.lessons) {
          expect(lesson.title).not.toMatch(forbidden);
          expect(lesson.objective).not.toMatch(forbidden);
          expect(lesson.culturalMicroNote).not.toMatch(forbidden);
          expect(lesson.registerFocus.contextNote).not.toMatch(forbidden);
          expect(lesson.registerFocus.doNotOvergeneralize).not.toMatch(forbidden);
          for (const vocab of lesson.vocabulary) {
            expect(vocab.lemma).not.toMatch(forbidden);
            expect(vocab.meaning).not.toMatch(forbidden);
            expect(vocab.usageTip ?? '').not.toMatch(forbidden);
          }
          for (const ex of lesson.exercises) {
            expect(ex.prompt).not.toMatch(forbidden);
            expect(ex.subprompt ?? '').not.toMatch(forbidden);
            expect(ex.explanation).not.toMatch(forbidden);
            expect(ex.usageTip ?? '').not.toMatch(forbidden);
          }
        }
      }
    }
  });
});
