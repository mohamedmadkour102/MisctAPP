/**
 * Pure derivations over the mock database. Screens read through these (via the hooks in
 * state/selectors.ts) so the same rules drive the dashboard, lists, calendar and gradebook.
 */
import { hash } from '@/lib/ids';
import { DAY, addDays, dayKey, parseDay } from '@/lib/time';
import { bridge } from '@/state/bridge';
import type {
  Assessment,
  Assignment,
  AssignmentStatus,
  Attempt,
  CalendarItem,
  Certificate,
  Course,
  Db,
  ID,
  ISO,
  LText,
  LearningDay,
  Lesson,
  LiveSession,
  Tone,
} from './types';

/* ───────────── Courses & lessons ───────────── */

export function lessonsOf(db: Db, courseId: ID): Lesson[] {
  const course = db.courses[courseId];
  if (!course) return [];
  return course.chapters.flatMap((c) => c.lessonIds.map((id) => db.lessons[id])).filter(Boolean);
}

export interface CourseProgress {
  done: number;
  total: number;
  percent: number;
  status: 'notStarted' | 'inProgress' | 'completed';
}
export function courseProgress(db: Db, courseId: ID): CourseProgress {
  const lessons = lessonsOf(db, courseId);
  const done = lessons.filter((l) => l.status === 'completed').length;
  const started = done > 0 || lessons.some((l) => l.status === 'inProgress');
  const percent = lessons.length ? Math.round((done / lessons.length) * 100) : 0;
  const course = db.courses[courseId];
  return { done, total: lessons.length, percent, status: course?.completedAt ? 'completed' : started ? 'inProgress' : 'notStarted' };
}

export const enrolledCourses = (db: Db): Course[] => db.courseOrder.map((id) => db.courses[id]).filter((c) => c.enrollment === 'enrolled');
export const catalogCourses = (db: Db): Course[] => db.courseOrder.map((id) => db.courses[id]).filter((c) => c.enrollment !== 'enrolled');

export function submittedAttempts(db: Db, refId: ID): Attempt[] {
  return Object.values(db.attempts)
    .filter((a) => a.refId === refId && a.status === 'submitted')
    .sort((a, b) => (a.submittedAt! < b.submittedAt! ? -1 : 1));
}
export function bestAttempt(db: Db, refId: ID): Attempt | undefined {
  return submittedAttempts(db, refId).reduce<Attempt | undefined>((best, a) => (!best || (a.scorePercent ?? 0) > (best.scorePercent ?? 0) ? a : best), undefined);
}
export const hasPassed = (db: Db, assessmentId: ID) => submittedAttempts(db, assessmentId).some((a) => a.passed);

/** A chapter opens once every earlier chapter's assessment has been passed. */
export function chapterUnlocked(db: Db, course: Course, chapterIndex: number): boolean {
  for (let i = 0; i < chapterIndex; i++) {
    const gate = course.chapters[i].assessmentId;
    if (gate && !hasPassed(db, gate)) return false;
  }
  return true;
}
export function isLessonLocked(db: Db, lesson: Lesson): boolean {
  const course = db.courses[lesson.courseId];
  if (!course || course.enrollment !== 'enrolled') return true;
  const idx = course.chapters.findIndex((c) => c.id === lesson.chapterId);
  return !chapterUnlocked(db, course, idx);
}
export function isCourseComplete(db: Db, course: Course): boolean {
  const lessons = lessonsOf(db, course.id);
  if (!lessons.length || lessons.some((l) => l.status !== 'completed')) return false;
  return course.chapters.every((c) => !c.assessmentId || hasPassed(db, c.assessmentId));
}

export function adjacentLessons(db: Db, lessonId: ID): { prev?: Lesson; next?: Lesson; index: number; total: number } {
  const lesson = db.lessons[lessonId];
  const list = lesson ? lessonsOf(db, lesson.courseId) : [];
  const index = list.findIndex((l) => l.id === lessonId);
  return { prev: list[index - 1], next: list[index + 1], index, total: list.length };
}

export interface ContinueTarget {
  course: Course;
  lesson: Lesson;
  progress: CourseProgress;
  resume: boolean;
}
/** "Where did I stop?" — the last lesson in progress, else the next unlocked lesson of the most recent course. */
export function continueLearning(db: Db): ContinueTarget | null {
  const courses = enrolledCourses(db).filter((c) => !c.completedAt);
  const stamp = (c: Course) => {
    const last = c.lastLessonId ? db.lessons[c.lastLessonId] : undefined;
    return last?.completedAt ?? (last?.status === 'inProgress' ? '9999' : c.enrolledAt ?? '');
  };
  const inProgress = Object.values(db.lessons).filter((l) => l.status === 'inProgress' && db.courses[l.courseId]?.enrollment === 'enrolled' && !isLessonLocked(db, l));
  if (inProgress.length) {
    const pick = inProgress.sort((a, b) => (db.courses[b.courseId].lastLessonId === b.id ? 1 : 0) - (db.courses[a.courseId].lastLessonId === a.id ? 1 : 0))[0];
    const course = db.courses[pick.courseId];
    return { course, lesson: pick, progress: courseProgress(db, course.id), resume: true };
  }
  for (const course of [...courses].sort((a, b) => (stamp(a) < stamp(b) ? 1 : -1))) {
    const next = lessonsOf(db, course.id).find((l) => l.status !== 'completed' && !isLessonLocked(db, l));
    if (next) return { course, lesson: next, progress: courseProgress(db, course.id), resume: false };
  }
  return null;
}

/* ───────────── Assessments & assignments ───────────── */

export type AssessmentStatus = 'locked' | 'scheduled' | 'available' | 'inProgress' | 'passed' | 'failed' | 'exhausted';
export interface AssessmentState {
  status: AssessmentStatus;
  attemptsUsed: number;
  attemptsLeft: number;
  best?: Attempt;
  last?: Attempt;
  inProgress?: Attempt;
  canStart: boolean;
}
export function assessmentState(db: Db, a: Assessment, now = Date.now()): AssessmentState {
  const done = submittedAttempts(db, a.id);
  const inProgress = Object.values(db.attempts).find((x) => x.refId === a.id && x.status === 'inProgress');
  const best = bestAttempt(db, a.id);
  const last = done[done.length - 1];
  const attemptsLeft = Math.max(0, a.maxAttempts - done.length);
  const base = { attemptsUsed: done.length, attemptsLeft, best, last, inProgress };
  if (inProgress) return { ...base, status: 'inProgress', canStart: true };
  const course = db.courses[a.courseId];
  const chapterIdx = course && a.chapterId ? course.chapters.findIndex((c) => c.id === a.chapterId) : -1;
  if (!course || course.enrollment !== 'enrolled' || (chapterIdx > 0 && !chapterUnlocked(db, course, chapterIdx))) return { ...base, status: 'locked', canStart: false };
  if (a.scheduledAt && new Date(a.scheduledAt).getTime() > now && !done.length) return { ...base, status: 'scheduled', canStart: false };
  if (best?.passed) return { ...base, status: 'passed', canStart: attemptsLeft > 0 };
  if (done.length) return attemptsLeft > 0 ? { ...base, status: 'failed', canStart: true } : { ...base, status: 'exhausted', canStart: false };
  return { ...base, status: 'available', canStart: true };
}

export function assignmentStatus(a: Assignment, now = Date.now()): AssignmentStatus {
  if (a.grade) return 'graded';
  if (a.submissions.length) return 'submitted';
  return new Date(a.dueAt).getTime() < now ? 'overdue' : 'pending';
}

export interface TaskItem {
  id: ID;
  type: 'assignment' | 'assessment';
  title: LText;
  courseId: ID;
  dueAt: ISO;
  overdue: boolean;
  /** due within 48 hours */
  urgent: boolean;
  scheduled?: boolean;
  link: string;
}
/** Everything the learner still owes, soonest first (overdue on top). */
export function openTasks(db: Db, now = Date.now()): TaskItem[] {
  const items: TaskItem[] = [];
  for (const a of Object.values(db.assignments)) {
    if (db.courses[a.courseId]?.enrollment !== 'enrolled') continue;
    const st = assignmentStatus(a, now);
    if (st === 'pending' || st === 'overdue') {
      const due = new Date(a.dueAt).getTime();
      items.push({ id: a.id, type: 'assignment', title: a.title, courseId: a.courseId, dueAt: a.dueAt, overdue: st === 'overdue', urgent: due - now < 2 * DAY, link: `/learning/assignment/${a.id}` });
    }
  }
  for (const a of Object.values(db.assessments)) {
    const when = a.dueAt ?? a.scheduledAt;
    if (!when) continue;
    const st = assessmentState(db, a, now).status;
    if (st === 'passed' || st === 'exhausted' || st === 'locked') continue;
    const due = new Date(when).getTime();
    if (a.scheduledAt && !a.dueAt && due < now) continue;
    items.push({ id: a.id, type: 'assessment', title: a.title, courseId: a.courseId, dueAt: when, overdue: !!a.dueAt && due < now, urgent: due - now < 2 * DAY, scheduled: !a.dueAt, link: `/learning/assessment/${a.id}` });
  }
  return items.sort((x, y) => (x.dueAt < y.dueAt ? -1 : 1));
}

/* ───────────── Calendar ───────────── */

export function calendarItems(db: Db, now = Date.now()): CalendarItem[] {
  const items: CalendarItem[] = [];
  const iso = (ms: number) => new Date(ms).toISOString();
  for (const s of Object.values(db.sessions)) {
    if (db.courses[s.courseId]?.enrollment !== 'enrolled') continue;
    const start = new Date(s.startsAt).getTime();
    items.push({
      id: `cal-${s.id}`,
      kind: s.status === 'missed' ? 'missed' : 'live',
      source: { type: 'session', id: s.id },
      title: s.title,
      subtitle: db.courses[s.courseId]?.title,
      startsAt: s.startsAt,
      endsAt: iso(start + s.durationMin * 60_000),
      allDay: false,
      courseId: s.courseId,
      link: `/learning/live/${s.id}`,
      canJoin: s.status === 'live',
      done: s.status === 'ended',
    });
  }
  for (const a of Object.values(db.assignments)) {
    if (db.courses[a.courseId]?.enrollment !== 'enrolled') continue;
    const st = assignmentStatus(a, now);
    items.push({
      id: `cal-${a.id}`,
      kind: 'assignment',
      source: { type: 'assignment', id: a.id },
      title: a.title,
      subtitle: db.courses[a.courseId]?.title,
      startsAt: a.dueAt,
      endsAt: a.dueAt,
      allDay: false,
      courseId: a.courseId,
      link: `/learning/assignment/${a.id}`,
      done: st === 'submitted' || st === 'graded',
    });
  }
  for (const a of Object.values(db.assessments)) {
    const when = a.scheduledAt ?? a.dueAt;
    if (!when || db.courses[a.courseId]?.enrollment !== 'enrolled') continue;
    const start = new Date(when).getTime();
    items.push({
      id: `cal-${a.id}`,
      kind: 'assessment',
      source: { type: 'assessment', id: a.id },
      title: a.title,
      subtitle: db.courses[a.courseId]?.title,
      startsAt: when,
      endsAt: a.scheduledAt ? iso(start + a.timeLimitSec * 1000) : when,
      allDay: false,
      courseId: a.courseId,
      link: `/learning/assessment/${a.id}`,
      done: hasPassed(db, a.id),
    });
  }
  for (const e of db.events) {
    items.push({
      id: `cal-${e.id}`,
      kind: e.kind === 'holiday' ? 'holiday' : e.kind === 'exam' ? 'exam' : 'school',
      source: { type: 'school', id: e.id },
      title: e.title,
      subtitle: e.location,
      startsAt: e.startsAt,
      endsAt: e.endsAt,
      allDay: e.allDay,
      done: new Date(e.endsAt).getTime() < now,
    });
  }
  return items.sort((x, y) => (x.startsAt < y.startsAt ? -1 : 1));
}

/** Calendar items that touch a given local day (multi-day events appear on each day). */
export function itemsOnDay(items: CalendarItem[], day: Date): CalendarItem[] {
  const key = dayKey(day);
  return items.filter((it) => {
    const a = dayKey(it.startsAt);
    const b = dayKey(it.endsAt);
    return a <= key && key <= b;
  });
}

/* ───────────── Sessions & attendance ───────────── */

export const sessionsSorted = (db: Db): LiveSession[] =>
  Object.values(db.sessions)
    .filter((s) => db.courses[s.courseId]?.enrollment === 'enrolled')
    .sort((a, b) => (a.startsAt < b.startsAt ? -1 : 1));

export interface AttendanceSummary {
  total: number;
  present: number;
  partial: number;
  absent: number;
  rate: number;
  minutes: number;
}
export function attendanceSummary(db: Db): AttendanceSummary {
  const past = Object.values(db.sessions).filter((s) => (s.status === 'ended' || s.status === 'missed') && s.attendance);
  const present = past.filter((s) => s.attendance!.status === 'present').length;
  const partial = past.filter((s) => s.attendance!.status === 'partial').length;
  const absent = past.filter((s) => s.attendance!.status === 'absent').length;
  const total = past.length;
  return { total, present, partial, absent, rate: total ? Math.round(((present + partial * 0.5) / total) * 100) : 0, minutes: past.reduce((n, s) => n + s.attendance!.minutes, 0) };
}

/* ───────────── Grades ───────────── */

export interface GradeRow {
  id: ID;
  type: 'assessment' | 'assignment' | 'exercise' | 'national';
  courseId?: ID;
  title: LText;
  at: ISO;
  percent?: number;
  /** "18 / 20" */
  scoreLabel?: string;
  status: 'passed' | 'failed' | 'graded' | 'awaiting';
  attempts?: number;
  link: string;
  feedbackId?: ID;
}

export function gradeRows(db: Db): GradeRow[] {
  const rows: GradeRow[] = [];
  for (const a of Object.values(db.assessments)) {
    if (a.kind === 'mock') continue; // practice only — never part of the grade
    const tries = submittedAttempts(db, a.id);
    const best = bestAttempt(db, a.id);
    if (!best) continue;
    rows.push({
      id: `g-${a.id}`,
      type: 'assessment',
      courseId: a.courseId,
      title: a.title,
      at: best.submittedAt!,
      percent: best.scorePercent,
      scoreLabel: `${best.earnedPoints ?? 0} / ${best.totalPoints ?? 0}`,
      status: best.passed ? 'passed' : 'failed',
      attempts: tries.length,
      link: `/learning/attempt/${best.id}`,
      feedbackId: db.feedback.find((f) => f.ref?.type === 'assessment' && f.ref.id === a.id)?.id,
    });
  }
  for (const e of Object.values(db.exercises)) {
    const best = bestAttempt(db, e.id);
    if (!best) continue;
    rows.push({ id: `g-${e.id}`, type: 'exercise', courseId: e.courseId, title: e.title, at: best.submittedAt!, percent: best.scorePercent, scoreLabel: `${best.correctCount ?? 0} / ${best.totalCount ?? 0}`, status: 'graded', attempts: submittedAttempts(db, e.id).length, link: `/learning/attempt/${best.id}` });
  }
  for (const a of Object.values(db.assignments)) {
    if (a.grade) {
      rows.push({ id: `g-${a.id}`, type: 'assignment', courseId: a.courseId, title: a.title, at: a.grade.gradedAt, percent: Math.round((a.grade.score / a.maxScore) * 100), scoreLabel: `${a.grade.score} / ${a.maxScore}`, status: 'graded', link: `/learning/assignment/${a.id}`, feedbackId: a.grade.feedbackId });
    } else if (a.submissions.length) {
      rows.push({ id: `g-${a.id}`, type: 'assignment', courseId: a.courseId, title: a.title, at: a.submissions[a.submissions.length - 1].at, status: 'awaiting', link: `/learning/assignment/${a.id}` });
    }
  }
  for (const n of bridge.nationalGrades?.() ?? []) {
    rows.push({ id: `g-${n.id}`, type: 'national', title: n.title, at: n.at, percent: n.percent, status: n.passed ? 'passed' : 'failed', link: n.link });
  }
  return rows.sort((x, y) => (x.at < y.at ? 1 : -1));
}

/** Mock exams of the enrolled courses, in course order. */
export const mockExams = (db: Db): Assessment[] =>
  Object.values(db.assessments)
    .filter((a) => a.kind === 'mock' && db.courses[a.courseId]?.enrollment === 'enrolled')
    .sort((x, y) => db.courseOrder.indexOf(x.courseId) - db.courseOrder.indexOf(y.courseId));

export interface UnitScore {
  unitId?: ID;
  title?: LText;
  correct: number;
  total: number;
  percent: number;
}
/** Result of a submitted attempt split by unit (questions carry unitId on mock exams). */
export function unitBreakdown(db: Db, attempt: Attempt): UnitScore[] {
  const ref = db.assessments[attempt.refId];
  if (!ref || !attempt.results) return [];
  const course = db.courses[ref.courseId];
  const rows = new Map<string, UnitScore>();
  for (const q of ref.questions) {
    const key = q.unitId ?? '';
    const row = rows.get(key) ?? { unitId: q.unitId, title: course?.chapters.find((c) => c.id === q.unitId)?.title, correct: 0, total: 0, percent: 0 };
    row.total += 1;
    if (attempt.results[q.id]) row.correct += 1;
    rows.set(key, row);
  }
  const order = (u: UnitScore) => (u.unitId ? course?.chapters.findIndex((c) => c.id === u.unitId) ?? 98 : 99);
  return [...rows.values()].map((r) => ({ ...r, percent: Math.round((r.correct / r.total) * 100) })).sort((a, b) => order(a) - order(b));
}

export const letterGrade = (percent: number) => (percent >= 90 ? 'A' : percent >= 80 ? 'B' : percent >= 70 ? 'C' : percent >= 60 ? 'D' : 'F');

export interface CourseGrade {
  courseId: ID;
  percent?: number;
  letter?: string;
  assessmentsAvg?: number;
  assignmentsAvg?: number;
  items: number;
}
/** Course grade = 60% assessments (best attempt each) + 40% graded assignments; falls back to whichever exists. */
export function courseGrade(db: Db, courseId: ID, rows = gradeRows(db)): CourseGrade {
  const mine = rows.filter((r) => r.courseId === courseId && r.percent != null);
  const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : undefined);
  const assessmentsAvg = avg(mine.filter((r) => r.type === 'assessment').map((r) => r.percent!));
  const assignmentsAvg = avg(mine.filter((r) => r.type === 'assignment').map((r) => r.percent!));
  const percent = assessmentsAvg != null && assignmentsAvg != null ? assessmentsAvg * 0.6 + assignmentsAvg * 0.4 : assessmentsAvg ?? assignmentsAvg;
  return { courseId, percent: percent != null ? Math.round(percent) : undefined, letter: percent != null ? letterGrade(percent) : undefined, assessmentsAvg, assignmentsAvg, items: mine.length };
}

export function averageAssessmentScore(db: Db): number | undefined {
  const rows = gradeRows(db).filter((r) => r.type === 'assessment' && r.percent != null);
  return rows.length ? Math.round(rows.reduce((n, r) => n + r.percent!, 0) / rows.length) : undefined;
}

/* ───────────── Learning time, streak, XP ───────────── */

export function streakOf(log: LearningDay[], today = new Date()): number {
  const map = new Map(log.map((d) => [d.date, d.minutes]));
  let n = 0;
  let cursor = today;
  // today may still be empty without breaking yesterday's streak
  if (!(map.get(dayKey(cursor)) ?? 0)) cursor = addDays(cursor, -1);
  while ((map.get(dayKey(cursor)) ?? 0) > 0) {
    n++;
    cursor = addDays(cursor, -1);
  }
  return n;
}

export function learningMinutes(db: Db, days: number, today = new Date()): number {
  const from = dayKey(addDays(today, -(days - 1)));
  return Math.round(db.learningLog.filter((d) => d.date >= from).reduce((n, d) => n + d.minutes, 0));
}

/** Continuous day series (oldest first) for charts. */
export function learningSeries(db: Db, days: number, today = new Date()): LearningDay[] {
  const map = new Map(db.learningLog.map((d) => [d.date, d.minutes]));
  return Array.from({ length: days }, (_, i) => {
    const date = dayKey(addDays(today, -(days - 1 - i)));
    return { date, minutes: Math.round(map.get(date) ?? 0) };
  });
}

export const xpSince = (db: Db, days: number, now = Date.now()) => db.xpEvents.filter((e) => now - new Date(e.at).getTime() <= days * DAY).reduce((n, e) => n + e.amount, 0);

export interface LeaderRow {
  id: ID;
  name: LText;
  tone: Tone;
  xp: number;
  rank: number;
  isMe: boolean;
}
export function leaderboard(db: Db, period: 'week' | 'month' | 'all' = 'all'): LeaderRow[] {
  const mine = period === 'all' ? db.learner.xp : xpSince(db, period === 'week' ? 7 : 30);
  const rows = db.classmates.map((c) => ({ id: c.id, name: c.name, tone: c.tone, xp: period === 'all' ? c.xpAll : period === 'month' ? c.xpMonth : c.xpWeek, isMe: false }));
  rows.push({ id: db.learner.id, name: db.learner.name, tone: 'orange', xp: mine, isMe: true });
  rows.sort((a, b) => b.xp - a.xp || (a.isMe ? -1 : 1));
  return rows.map((r, i) => ({ ...r, rank: i + 1 }));
}

/* ───────────── Overall stats ───────────── */

export interface OverallStats {
  coursesTotal: number;
  coursesCompleted: number;
  coursesInProgress: number;
  lessonsTotal: number;
  lessonsCompleted: number;
  progressPercent: number;
  certificatesEarned: number;
  averageScore?: number;
  streak: number;
}
export function overallStats(db: Db): OverallStats {
  const courses = enrolledCourses(db);
  const lessons = courses.flatMap((c) => lessonsOf(db, c.id));
  const lessonsCompleted = lessons.filter((l) => l.status === 'completed').length;
  return {
    coursesTotal: courses.length,
    coursesCompleted: courses.filter((c) => c.completedAt).length,
    coursesInProgress: courses.filter((c) => courseProgress(db, c.id).status === 'inProgress').length,
    lessonsTotal: lessons.length,
    lessonsCompleted,
    progressPercent: lessons.length ? Math.round((lessonsCompleted / lessons.length) * 100) : 0,
    certificatesEarned: Object.values(db.certificates).filter((c) => c.status === 'earned').length,
    averageScore: averageAssessmentScore(db),
    streak: db.learner.streakDays,
  };
}

/* ───────────── Certificates & derived fields (mutating) ───────────── */

const L = (en: string, ar: string): LText => ({ en, ar });

function certificateNumber(id: string, year: number) {
  return `MISCT-${year}-${String(hash(id) % 100000).padStart(5, '0')}`;
}
function verifyCode(id: string) {
  return `MC-${hash(`v:${id}`).toString(36).toUpperCase().padStart(7, '0').slice(0, 7)}`;
}

/** Recomputes one certificate from the records it depends on. Returns true if it has just been earned. */
function syncCertificate(db: Db, cert: Certificate, now: Date): boolean {
  const was = cert.status;
  if (cert.kind === 'course' && cert.courseId) {
    const course = db.courses[cert.courseId];
    if (!course) return false;
    const p = courseProgress(db, course.id);
    const gates = course.chapters.map((c) => c.assessmentId).filter(Boolean) as ID[];
    const passed = gates.filter((g) => hasPassed(db, g)).length;
    cert.requirements = [
      { id: 'lessons', label: L(`Complete all ${p.total} lessons (${p.done}/${p.total})`, `أكمل جميع الدروس وعددها ${p.total} (${p.done}/${p.total})`), done: p.total > 0 && p.done === p.total },
      ...(gates.length ? [{ id: 'assessments', label: L(`Pass the chapter assessments (${passed}/${gates.length})`, `انجح في اختبارات الوحدات (${passed}/${gates.length})`), done: passed === gates.length }] : []),
    ];
    cert.progressPercent = Math.round(((p.done + passed) / Math.max(1, p.total + gates.length)) * 100);
    const earned = course.enrollment === 'enrolled' && cert.requirements.every((r) => r.done);
    cert.status = earned ? 'earned' : course.enrollment === 'enrolled' && (p.done > 0 || passed > 0) ? 'inProgress' : 'locked';
  } else if (cert.id === 'cert-honor') {
    const rows = gradeRows(db).filter((r) => r.percent != null && r.type !== 'exercise');
    const avg = rows.length ? rows.reduce((n, r) => n + r.percent!, 0) / rows.length : 0;
    const overdue = Object.values(db.assignments).filter((a) => assignmentStatus(a, now.getTime()) === 'overdue').length;
    const att = attendanceSummary(db);
    cert.requirements = [
      { id: 'avg', label: L(`Keep an overall average of 85% or higher (now ${Math.round(avg)}%)`, `حافظ على معدل عام 85% أو أعلى (الآن ${Math.round(avg)}%)`), done: rows.length >= 3 && avg >= 85 },
      { id: 'overdue', label: L(`No overdue assignments (${overdue} overdue)`, `لا واجبات متأخرة (المتأخر: ${overdue})`), done: overdue === 0 && rows.length > 0 },
      { id: 'attendance', label: L(`Attend at least 90% of live sessions (now ${att.rate}%)`, `احضر 90% على الأقل من الحصص المباشرة (الآن ${att.rate}%)`), done: att.total >= 3 && att.rate >= 90 },
    ];
    const done = cert.requirements.filter((r) => r.done).length;
    cert.progressPercent = Math.round((done / 3) * 100);
    cert.status = done === 3 ? 'earned' : rows.length ? 'inProgress' : 'locked';
  } else if (cert.id === 'cert-national') {
    const n = bridge.nationalSummary?.();
    const mastery = n?.averageMastery ?? 0;
    cert.requirements = [
      { id: 'mock', label: L('Complete a full mock national exam', 'أكمل امتحاناً وطنياً تجريبياً كاملاً'), done: (n?.attemptsCount ?? 0) > 0 },
      { id: 'mastery', label: L(`Reach 75% average mastery (now ${mastery}%)`, `حقّق متوسط إتقان 75% (الآن ${mastery}%)`), done: mastery >= 75 },
      { id: 'gaps', label: L('Close every weak chapter with gap practice', 'عالج كل الوحدات الضعيفة بتدريبات الفجوات'), done: (n?.attemptsCount ?? 0) > 0 && (n?.weakChaptersCount ?? 1) === 0 },
    ];
    const done = cert.requirements.filter((r) => r.done).length;
    cert.progressPercent = Math.round((done / 3) * 100);
    cert.status = done === 3 ? 'earned' : done > 0 ? 'inProgress' : 'locked';
  }
  if (cert.status === 'earned' && !cert.issuedAt) {
    cert.issuedAt = (cert.courseId && db.courses[cert.courseId]?.completedAt) || now.toISOString();
    cert.number = certificateNumber(cert.id, new Date(cert.issuedAt).getFullYear());
    cert.verifyCode = verifyCode(cert.id);
  }
  if (cert.status !== 'earned') {
    cert.issuedAt = undefined;
    cert.number = undefined;
    cert.verifyCode = undefined;
  }
  return was !== 'earned' && cert.status === 'earned';
}

/**
 * Brings every derived field back in line after a change. Works on an immer draft or a plain object.
 * Returns the ids of certificates earned by this change so the caller can celebrate them.
 */
export function syncDerived(db: Db, now = new Date()): { earnedCertificates: ID[]; completedCourses: ID[] } {
  const completedCourses: ID[] = [];
  for (const course of Object.values(db.courses)) {
    if (course.enrollment === 'enrolled' && !course.completedAt && isCourseComplete(db, course)) {
      course.completedAt = now.toISOString();
      completedCourses.push(course.id);
    }
  }
  const earnedCertificates: ID[] = [];
  for (const cert of Object.values(db.certificates)) if (syncCertificate(db, cert, now)) earnedCertificates.push(cert.id);
  db.learner.xp = db.xpEvents.reduce((n, e) => n + e.amount, 0);
  db.learner.streakDays = streakOf(db.learningLog, now);
  return { earnedCertificates, completedCourses };
}

export { parseDay };
