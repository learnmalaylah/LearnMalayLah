import { describe, expect, it } from 'vitest';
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
  });
});
