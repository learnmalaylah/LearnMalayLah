import { describe, expect, it } from 'vitest';
import { STATIC_AUDIO_MANIFEST } from '../audioManifest';
import { COURSE_LIST, getAllLessons, getAllVocabulary, getPlayableLessons } from '../index';

describe('curriculum data integrity', () => {
  it('provides playable introductory lessons in both EN->MS and MS->EN directions', () => {
    expect(COURSE_LIST.map((c) => c.id).sort()).toEqual(['en-to-ms', 'ms-to-en']);
    expect(getPlayableLessons('en-to-ms').length).toBeGreaterThanOrEqual(2);
    expect(getPlayableLessons('ms-to-en').length).toBeGreaterThanOrEqual(2);
  });

  it('keeps unique IDs across lessons, exercises, and vocabulary and enforces reviewStatus', () => {
    const lessons = getAllLessons();
    const lessonIds = new Set(lessons.map((l) => l.id));
    expect(lessonIds.size).toBe(lessons.length);

    const exerciseIds = new Set<string>();
    for (const lesson of lessons) {
      expect(lesson.registerFocus.standardForm.length).toBeGreaterThan(0);
      expect(lesson.registerFocus.conversationalForm.length).toBeGreaterThan(0);
      expect(['REVIEW_REQUIRED', 'NATIVE_REVIEWED']).toContain(lesson.reviewStatus);

      if (lesson.status === 'playable') {
        expect(lesson.exercises.length).toBeGreaterThanOrEqual(5);
        expect(lesson.vocabulary.length).toBeGreaterThanOrEqual(3);
      }

      for (const ex of lesson.exercises) {
        expect(exerciseIds.has(ex.id)).toBe(false);
        exerciseIds.add(ex.id);
        expect(['REVIEW_REQUIRED', 'NATIVE_REVIEWED']).toContain(ex.reviewStatus);
      }
    }

    const vocab = getAllVocabulary();
    const vocabIds = new Set(vocab.map((v) => v.id));
    expect(vocabIds.size).toBe(vocab.length);
    for (const item of vocab) {
      expect(item.audioId.trim().length).toBeGreaterThan(0);
    }
  });

  it('maps 100% of playable lesson vocabulary and spoken exercises to approved static Kore/Aoede audio', () => {
    const playableLessons = getAllLessons().filter((l) => l.status === 'playable');
    expect(playableLessons.length).toBeGreaterThanOrEqual(4);

    for (const lesson of playableLessons) {
      for (const vocab of lesson.vocabulary) {
        const asset = STATIC_AUDIO_MANIFEST[vocab.audioId];
        expect(asset, `Missing static audio for vocab ${vocab.audioId}`).toBeDefined();
        expect(asset.src).toMatch(/^\.\/audio\/(ms-MY|en-US)\/.+\.mp3$/);
        if (asset.lang === 'ms-MY') {
          expect(asset.speaker).toMatch(/Kore|Native/i);
        } else {
          expect(asset.speaker).toMatch(/Aoede|Native/i);
        }
      }

      for (const ex of lesson.exercises) {
        if ('audioText' in ex && ex.audioText) {
          expect(ex.audioId, `Spoken exercise ${ex.id} must declare audioId`).toBeTruthy();
          const asset = STATIC_AUDIO_MANIFEST[ex.audioId!];
          expect(asset, `Missing static audio for exercise ${ex.id} (${ex.audioId})`).toBeDefined();
          if (asset.lang === 'ms-MY') {
            expect(asset.speaker).toMatch(/Kore|Native/i);
          } else {
            expect(asset.speaker).toMatch(/Aoede|Native/i);
          }
        }
      }
    }
  });

  it('keeps beginner-facing curriculum free of Indonesian comparison notes', () => {
    const forbidden = /\b(indonesia|indonesian|bahasa indonesia|selamat sore|kabar|nggak)\b/i;

    for (const course of COURSE_LIST) {
      expect(course.description).not.toMatch(forbidden);
      for (const unit of course.units) {
        for (const lesson of unit.lessons) {
          expect(lesson.objective).not.toMatch(forbidden);
          expect(lesson.culturalMicroNote).not.toMatch(forbidden);
          expect(lesson.registerFocus.contextNote).not.toMatch(forbidden);
          for (const vocab of lesson.vocabulary) {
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
