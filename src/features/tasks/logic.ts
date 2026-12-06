import { hasPassed, submittedAttempts } from '@/data/derive';
import type { Assessment, Attempt, Chapter, Course, Db, Exercise } from '@/data/types';

/** Why an assessment is locked: the earlier unit quiz that must be passed, or a course the learner is not enrolled in. */
export function lockReason(db: Db, a: Assessment): { gate?: Assessment; notEnrolled: boolean } {
  const course = db.courses[a.courseId];
  if (!course || course.enrollment !== 'enrolled') return { notEnrolled: true };
  const idx = a.chapterId ? course.chapters.findIndex((c) => c.id === a.chapterId) : -1;
  for (let i = 0; i < idx; i++) {
    const gate = course.chapters[i].assessmentId;
    if (gate && !hasPassed(db, gate) && db.assessments[gate]) return { gate: db.assessments[gate], notEnrolled: false };
  }
  return { notEnrolled: false };
}

export interface ChapterRef {
  chapter: Chapter;
  /** 1-based position in the course. */
  number: number;
}
export function chapterOf(course: Course | undefined, chapterId?: string): ChapterRef | undefined {
  if (!course || !chapterId) return undefined;
  const i = course.chapters.findIndex((c) => c.id === chapterId);
  return i >= 0 ? { chapter: course.chapters[i], number: i + 1 } : undefined;
}

/** The assessment or exercise an attempt belongs to. */
export function attemptRef(db: Db, attempt: Attempt): Assessment | Exercise | undefined {
  return attempt.kind === 'assessment' ? db.assessments[attempt.refId] : db.exercises[attempt.refId];
}

/**
 * The unit a passed attempt opened: only the first passing attempt of a unit quiz unlocks the next unit.
 * Derived from stored records so it is correct for any historical attempt.
 */
export function unlockedBy(db: Db, attempt: Attempt): ChapterRef | undefined {
  if (attempt.kind !== 'assessment' || attempt.status !== 'submitted' || !attempt.passed) return undefined;
  const assessment = db.assessments[attempt.refId];
  const course = assessment ? db.courses[assessment.courseId] : undefined;
  if (!assessment || !course) return undefined;
  const firstPass = submittedAttempts(db, assessment.id).find((x) => x.passed);
  if (firstPass?.id !== attempt.id) return undefined;
  const idx = course.chapters.findIndex((c) => c.assessmentId === assessment.id);
  const next = idx >= 0 ? course.chapters[idx + 1] : undefined;
  return next ? { chapter: next, number: idx + 2 } : undefined;
}

/** 1-based number of a submitted attempt among the attempts of the same assessment / exercise. */
export function attemptNumber(db: Db, attempt: Attempt): number {
  const i = submittedAttempts(db, attempt.refId).findIndex((x) => x.id === attempt.id);
  return i >= 0 ? i + 1 : 1;
}

export const secondsTaken = (attempt: Attempt): number => (attempt.submittedAt ? Math.max(0, Math.round((new Date(attempt.submittedAt).getTime() - new Date(attempt.startedAt).getTime()) / 1000)) : 0);

export function isHttpUrl(value: string): boolean {
  const v = value.trim();
  if (!v || /\s/.test(v)) return false;
  try {
    const url = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
    return (url.protocol === 'http:' || url.protocol === 'https:') && /^[^.\s]+(\.[^.\s]+)+$/.test(url.hostname);
  } catch {
    return false;
  }
}
export const normalizeUrl = (value: string) => (/^https?:\/\//i.test(value.trim()) ? value.trim() : `https://${value.trim()}`);
