import { getCourse } from '../curriculum';
import type { CourseDirection, VocabularyEntry } from '../curriculum/types';
import { isLessonCompletedRecord } from './progression';
import type { LessonProgressRecord } from '../storage/types';

export interface UnlockedVocabEntry {
  item: VocabularyEntry;
  unitId: string;
  unitOrder: number;
  unitTitle: string;
  lessonId: string;
  lessonOrder: number;
  lessonTitle: string;
}

export interface UnlockedVocabUnitGroup {
  unitId: string;
  unitOrder: number;
  unitTitle: string;
  entries: UnlockedVocabEntry[];
}

export interface CourseVocabularyCollection {
  courseId: CourseDirection;
  unlockedEntries: UnlockedVocabEntry[];
  groups: UnlockedVocabUnitGroup[];
  unlockedCount: number;
  totalCourseWords: number;
}

function normalizeVocabKey(item: VocabularyEntry): string {
  return item.lemma.trim().toLowerCase().replace(/\s+/g, ' ');
}

/**
 * Computes the learner's personal unlocked vocabulary collection for a course.
 * Rules:
 * - Only completed or mastered lessons unlock their vocabulary (abandoned / in-progress never unlock).
 * - Words shared across multiple lessons or replayed lessons are deduplicated cleanly.
 * - Both course directions (en-to-ms and ms-to-en) remain strictly independent.
 */
export function getUnlockedVocabularyCollection(
  courseId: CourseDirection,
  lessonsProgress: Record<string, LessonProgressRecord>,
): CourseVocabularyCollection {
  const course = getCourse(courseId);
  const allUniqueCourseKeys = new Set<string>();
  const unlockedKeys = new Set<string>();
  const unlockedEntries: UnlockedVocabEntry[] = [];
  const groupsMap = new Map<string, UnlockedVocabUnitGroup>();

  for (const unit of course.units) {
    const playableLessons = unit.lessons.filter((l) => l.status === 'playable');

    for (const lesson of playableLessons) {
      const lessonCompleted = isLessonCompletedRecord(lessonsProgress[lesson.id]);

      for (const vocab of lesson.vocabulary) {
        const key = normalizeVocabKey(vocab);
        allUniqueCourseKeys.add(key);

        if (!lessonCompleted || unlockedKeys.has(key)) {
          continue;
        }

        unlockedKeys.add(key);
        const entry: UnlockedVocabEntry = {
          item: vocab,
          unitId: unit.id,
          unitOrder: unit.order,
          unitTitle: unit.title,
          lessonId: lesson.id,
          lessonOrder: lesson.order,
          lessonTitle: lesson.title,
        };
        unlockedEntries.push(entry);

        let group = groupsMap.get(unit.id);
        if (!group) {
          group = {
            unitId: unit.id,
            unitOrder: unit.order,
            unitTitle: unit.title,
            entries: [],
          };
          groupsMap.set(unit.id, group);
        }
        group.entries.push(entry);
      }
    }
  }

  return {
    courseId,
    unlockedEntries,
    groups: Array.from(groupsMap.values()).sort((a, b) => a.unitOrder - b.unitOrder),
    unlockedCount: unlockedEntries.length,
    totalCourseWords: allUniqueCourseKeys.size,
  };
}
