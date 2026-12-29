import { describe, expect, it } from 'vitest';
import {
  COURSE_LIST,
  applyPublishedCurriculumOverlay,
  getCourse,
  getLessonById,
  getPublishedCurriculumVersion,
} from '../../curriculum';
import type { Course } from '../../curriculum/types';
import {
  exportCoursesToCsv,
  exportCurriculumJsonBackup,
  exportLessonsToCsv,
  getChapterIdForUnitOrder,
  validateCurriculumCsv,
} from '../curriculumImport';
import { computeCourseProgression } from '../progression';
import {
  getRuntimeAudioOverrideUrl,
  setRuntimeAudioOverrides,
} from '../speech';
import { createDefaultGuestState, validateGuestState } from '../../storage/db';

describe('Owner independence: live curriculum overlay, CSV/JSON export, and audio overrides', () => {
  it('exports all 20 published units across both courses with optional chapter and unit filters', () => {
    const fullExport = exportCoursesToCsv(COURSE_LIST);
    expect(fullExport.unitCount).toBe(40); // 20 units x 2 courses
    expect(fullExport.lessonCount).toBe(312);
    expect(fullExport.exerciseCount).toBe(1614);

    // Filter to Chapter 2 across both courses (Units 11–20 x 2 = 20 units)
    const ch2Export = exportCoursesToCsv(COURSE_LIST, { chapterId: 'chapter-2' });
    expect(ch2Export.unitCount).toBe(20);
    expect(ch2Export.lessonCount).toBeGreaterThan(100);
    expect(ch2Export.csv).toContain(',chapter-2,');
    expect(ch2Export.csv).not.toContain(',chapter-1,');

    // Filter to a single unit in en-to-ms
    const enCourse = getCourse('en-to-ms');
    const unit20 = enCourse.units.find((u) => u.order === 20)!;
    const unit20Export = exportCoursesToCsv(COURSE_LIST, {
      courseId: 'en-to-ms',
      unitId: unit20.id,
    });
    expect(unit20Export.unitCount).toBe(1);
    expect(unit20Export.lessonCount).toBe(unit20.lessons.length);
  });

  it('automatically includes future Chapters 3–5 without changing export code', () => {
    expect(getChapterIdForUnitOrder(1)).toBe('chapter-1');
    expect(getChapterIdForUnitOrder(20)).toBe('chapter-2');
    expect(getChapterIdForUnitOrder(21)).toBe('chapter-3');
    expect(getChapterIdForUnitOrder(35)).toBe('chapter-4');
    expect(getChapterIdForUnitOrder(45)).toBe('chapter-5');

    const baseCourse = getCourse('en-to-ms');
    const syntheticCh3Course: Course = {
      ...baseCourse,
      units: [
        {
          ...baseCourse.units[0],
          id: 'en-ms-unit-21-penang-heritage',
          order: 21,
          title: 'Penang Heritage',
          lessons: [
            {
              ...baseCourse.units[0].lessons[0],
              id: 'en-ms-u21-l1',
              unitId: 'en-ms-unit-21-penang-heritage',
            },
          ],
        },
      ],
    };

    const ch3Csv = exportCoursesToCsv([syntheticCh3Course], { chapterId: 'chapter-3' });
    expect(ch3Csv.unitCount).toBe(1);
    expect(ch3Csv.lessonCount).toBe(1);
    expect(ch3Csv.csv).toContain(',chapter-3,');

    const ch3Json = exportCurriculumJsonBackup([syntheticCh3Course], { chapterId: 'chapter-3' });
    expect(ch3Json.summary.units).toBe(1);
    expect(ch3Json.summary.lessons).toBe(1);
  });

  it('produces a complete lossless JSON backup preserving IDs, vocab, reading, listening, speaking, and audio refs', () => {
    const backup = exportCurriculumJsonBackup(COURSE_LIST);
    expect(backup.format).toBe('learnmalaylah-curriculum-backup');
    expect(backup.version).toBe(1);
    expect(backup.summary.courses).toBe(2);
    expect(backup.summary.units).toBe(40);
    expect(backup.summary.lessons).toBe(312);
    expect(backup.summary.exercises).toBe(1614);
    expect(backup.summary.vocabulary).toBe(623);
    expect(backup.summary.readingLessons).toBe(40);
    expect(backup.summary.listeningLessons).toBe(44);
    expect(backup.summary.speakingExercises).toBe(44);

    // Verify JSON roundtrip preserves reading passages, listening transcripts, and speaking exercises
    const parsed = JSON.parse(JSON.stringify(backup)) as typeof backup;
    const allLessons = parsed.courses.flatMap((c) => c.units.flatMap((u) => u.lessons));
    const readingLesson = allLessons.find((l) => l.lessonKind === 'reading');
    expect(readingLesson?.readingPassage?.text.length).toBeGreaterThan(10);
    expect(readingLesson?.readingPassage?.translation.length).toBeGreaterThan(10);

    const listeningLesson = allLessons.find((l) => l.lessonKind === 'listening');
    const guidedEx = listeningLesson?.exercises.find((e) => e.type === 'guided-listening');
    expect(guidedEx?.audioId).toBeTruthy();

    const speakingLessonExercises = parsed.speakingExercisesByLesson['en-ms-u1-l4'];
    expect(speakingLessonExercises?.length).toBeGreaterThan(0);
    expect(speakingLessonExercises?.[0]?.type).toBe('speaking');
    expect(speakingLessonExercises?.[0]?.audioId).toBeTruthy();
  });

  it('preserves advanced/code-managed exercises verbatim on CSV import and flags them clearly', () => {
    const enCourse = getCourse('en-to-ms');
    const unit1 = enCourse.units[0];
    const lesson1 = unit1.lessons[0];
    const originalMc = lesson1.exercises.find((e) => e.type === 'multiple-choice')!;
    expect(originalMc).toBeDefined();

    // Export Unit 1 Lesson 1 to CSV, tweak a prompt, validate, and publish overlay
    const exported = exportCoursesToCsv(COURSE_LIST, {
      courseId: 'en-to-ms',
      unitId: unit1.id,
    });
    const validated = validateCurriculumCsv(exported.csv);
    expect(validated.valid).toBe(true);
    expect(validated.codeManagedWarnings.length).toBeGreaterThan(0);
    expect(validated.summary.codeManagedRows).toBeGreaterThan(0);

    // Filter to just lesson1 rows and tweak the multiple-choice prompt
    const lesson1Rows = validated.rows
      .filter((r) => r.lessonId === lesson1.id)
      .map((r) => (r.exerciseId === originalMc.id ? { ...r, prompt: 'Updated MC Prompt' } : r));

    const overlayResult = applyPublishedCurriculumOverlay(lesson1Rows, 42);
    expect(overlayResult.appliedLessons).toBe(1);
    expect(overlayResult.preservedCodeManaged).toBeGreaterThan(0);

    const overlaid = getLessonById('en-to-ms', lesson1.id)!;
    const overlaidMc = overlaid.exercises.find((e) => e.id === originalMc.id)!;
    // Must STILL be multiple-choice with all original options intact — never converted to translation!
    expect(overlaidMc.type).toBe('multiple-choice');
    expect(overlaidMc.prompt).toBe('Updated MC Prompt');
    if (overlaidMc.type === 'multiple-choice' && originalMc.type === 'multiple-choice') {
      expect(overlaidMc.options).toEqual(originalMc.options);
      expect(overlaidMc.correctOptionId).toBe(originalMc.correctOptionId);
    }
    expect(overlaid.exercises.length).toBe(lesson1.exercises.length);

    // Clean rollback
    applyPublishedCurriculumOverlay([], null);
    const restored = getLessonById('en-to-ms', lesson1.id)!;
    expect(restored.exercises.find((e) => e.id === originalMc.id)?.prompt).toBe(originalMc.prompt);
  });

  it('does not corrupt existing learner progress across export, edit, import, publish, and rollback', () => {
    const enCourse = getCourse('en-to-ms');
    const firstLesson = enCourse.units[0].lessons[0];

    // Simulate an existing learner with XP, streak, completed lesson, and passport stamp
    const guest = createDefaultGuestState();
    guest.progress.xp = 245;
    guest.progress.streak.current = 4;
    guest.progress.streak.longest = 6;
    guest.progress.lessons[firstLesson.id] = {
      lessonId: firstLesson.id,
      courseId: 'en-to-ms',
      status: 'mastered',
      attempts: 2,
      bestScore: 100,
      lastScore: 100,
      completedAt: 1766916000000,
      masteredAt: 1766916000000,
    };
    guest.progress.passportStamps[enCourse.units[0].id] = {
      stampId: 'stamp-unit-1',
      unitId: enCourse.units[0].id,
      unitOrder: 1,
      courseId: 'en-to-ms',
      earnedAt: 1766916000000,
      bonusXpAwarded: 50,
    };

    const beforeProgression = computeCourseProgression('en-to-ms', guest.progress);
    const snapshotBefore = JSON.stringify(guest);

    // Export, add a custom lesson, validate, publish overlay, and verify learner state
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
            hintText: 'Starts with Satu pinggan...',
            audioId: 'ms-my-terima-kasih',
            reviewStatus: 'REVIEW_REQUIRED',
          },
        ],
      },
    ]);

    const validated = validateCurriculumCsv(csv);
    expect(validated.valid).toBe(true);
    const applied = applyPublishedCurriculumOverlay(validated.rows, 7);
    expect(applied.appliedLessons).toBe(1);
    expect(getPublishedCurriculumVersion()).toBe(7);

    // Learner progress remains valid & intact while overlay is active
    const duringProgression = computeCourseProgression('en-to-ms', guest.progress);
    expect(duringProgression.completedLessonsCount).toBe(beforeProgression.completedLessonsCount);
    expect(validateGuestState(guest)).not.toBeNull();
    expect(JSON.stringify(guest)).toBe(snapshotBefore);

    // Rollback restores bundled courses cleanly with zero progress loss
    applyPublishedCurriculumOverlay([], null);
    expect(getPublishedCurriculumVersion()).toBeNull();
    expect(getLessonById('en-to-ms', 'en-ms-u21-l1')).toBeUndefined();
    const afterProgression = computeCourseProgression('en-to-ms', guest.progress);
    expect(afterProgression.completedLessonsCount).toBe(beforeProgression.completedLessonsCount);
    expect(guest.progress.xp).toBe(245);
    expect(guest.progress.streak.current).toBe(4);
    expect(Object.keys(guest.progress.passportStamps)).toHaveLength(1);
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

