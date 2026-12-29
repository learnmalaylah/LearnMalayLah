import { describe, expect, it } from 'vitest';
import {
  applyPublishedCurriculumOverlay,
  getLessonById,
  getPublishedCurriculumVersion,
} from '../../curriculum';
import {
  exportLessonsToCsv,
  validateCurriculumCsv,
} from '../curriculumImport';
import {
  getRuntimeAudioOverrideUrl,
  setRuntimeAudioOverrides,
} from '../speech';

describe('Owner independence: live curriculum overlay, CSV roundtrip, and audio overrides', () => {
  it('exports lessons to CSV, validates roundtrip, applies live overlay, and rolls back cleanly', () => {
    const csv = exportLessonsToCsv([
      {
        courseId: 'en-to-ms',
        chapterId: 'chapter-2',
        unitId: 'en-ms-unit-21-custom',
        lessonId: 'en-ms-u21-l1',
        lessonTitle: 'Custom Penang Street Food',
        objective: 'Order char kuey teow and teh ais in Penang',
        durationMinutes: 4,
        exercises: [
          {
            id: 'en-ms-u21-l1-ex1',
            type: 'translation',
            prompt: 'One plate of char kuey teow, please.',
            standardAnswer: 'Satu pinggan char kuey teow, ya.',
            acceptedVariants: ['Satu pinggan char kuey teow'],
            explanation: '"Satu pinggan" means one plate.',
            hint: 'Starts with Satu pinggan...',
            audioId: 'ms-my-terima-kasih',
            reviewStatus: 'REVIEW_REQUIRED',
          },
        ],
      },
    ]);

    const validated = validateCurriculumCsv(csv);
    expect(validated.valid).toBe(true);
    expect(validated.rows).toHaveLength(1);

    const applied = applyPublishedCurriculumOverlay(validated.rows, 7);
    expect(applied.appliedLessons).toBe(1);
    expect(getPublishedCurriculumVersion()).toBe(7);

    const liveLesson = getLessonById('en-to-ms', 'en-ms-u21-l1');
    expect(liveLesson).toBeDefined();
    expect(liveLesson?.title).toBe('Custom Penang Street Food');
    expect(liveLesson?.exercises).toHaveLength(1);

    // Rollback / clear restores bundled courses cleanly
    applyPublishedCurriculumOverlay([], null);
    expect(getPublishedCurriculumVersion()).toBeNull();
    expect(getLessonById('en-to-ms', 'en-ms-u21-l1')).toBeUndefined();
  });

  it('resolves owner-uploaded audio override URLs and reverts cleanly when cleared', () => {
    setRuntimeAudioOverrides({ 'ms-my-selamat-pagi': 1767000000000 });
    expect(getRuntimeAudioOverrideUrl('ms-my-selamat-pagi')).toBe(
      '/api/audio/override/ms-my-selamat-pagi?v=1767000000000',
    );
    expect(getRuntimeAudioOverrideUrl('ms-my-terima-kasih')).toBeNull();

    setRuntimeAudioOverrides({});
    expect(getRuntimeAudioOverrideUrl('ms-my-selamat-pagi')).toBeNull();
  });
});
