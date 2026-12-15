import { enToMsCourse } from './courses/en-ms';
import { msToEnCourse } from './courses/ms-en';
import type { Course, CourseDirection, Lesson, VocabularyEntry } from './types';

export const COURSES: Record<CourseDirection, Course> = {
  'en-to-ms': enToMsCourse,
  'ms-to-en': msToEnCourse,
};

export const COURSE_LIST: Course[] = [enToMsCourse, msToEnCourse];

export function getCourse(direction: CourseDirection): Course {
  return COURSES[direction];
}

export function getAllLessons(direction?: CourseDirection): Lesson[] {
  const courses = direction ? [COURSES[direction]] : COURSE_LIST;
  return courses.flatMap((course) => course.units.flatMap((unit) => unit.lessons));
}

export function getPlayableLessons(direction?: CourseDirection): Lesson[] {
  return getAllLessons(direction).filter((lesson) => lesson.status === 'playable');
}

export function getLessonById(courseId: CourseDirection, lessonId: string): Lesson | undefined {
  return getAllLessons(courseId).find((lesson) => lesson.id === lessonId);
}

export function getAllVocabulary(direction?: CourseDirection): VocabularyEntry[] {
  return getAllLessons(direction).flatMap((lesson) => lesson.vocabulary);
}

export function getVocabularyById(vocabId: string): VocabularyEntry | undefined {
  return getAllVocabulary().find((entry) => entry.id === vocabId);
}
