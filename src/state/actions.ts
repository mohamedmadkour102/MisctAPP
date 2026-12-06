/**
 * Domain actions — the write side of the mock backend.
 * Each one updates every record a real backend would touch, so no screen ever shows a success
 * message without the corresponding state having changed.
 */
import type { Draft } from 'immer';
import { assessmentState, isCourseComplete, submittedAttempts, syncDerived } from '@/data/derive';
import { XP } from '@/data/rules';
import type { Activity, Answer, AppNotification, Attempt, Db, FileRef, ID, LText, Note, ShareTarget, Txt, XpReason, YaraMessage } from '@/data/types';
import { uid } from '@/lib/ids';
import { scoreQuestions } from '@/lib/scoring';
import { MIN, dayKey } from '@/lib/time';
import { getDb, mutate, useDb } from './db';
import { produce } from 'immer';

const L = (en: string, ar: string): LText => ({ en, ar });
const nowIso = () => new Date().toISOString();
type D = Draft<Db>;

/* ───────────── Cross-cutting helpers (operate on a draft) ───────────── */

export function addXp(d: D, amount: number, reason: XpReason, label: LText, link?: string) {
  if (amount <= 0) return;
  d.xpEvents.unshift({ id: uid('xp'), at: nowIso(), amount, reason, label, link });
}
export function addActivity(d: D, a: Omit<Activity, 'id' | 'at'>) {
  d.activities.unshift({ id: uid('act'), at: nowIso(), ...a });
  if (d.activities.length > 80) d.activities.length = 80;
}
export function addNotification(d: D, n: Omit<AppNotification, 'id' | 'at' | 'read'>): AppNotification {
  const item: AppNotification = { id: uid('n'), at: nowIso(), read: false, ...n };
  d.notifications.unshift(item);
  return item;
}
export function addStudyMinutes(d: D, minutes: number) {
  if (minutes <= 0) return;
  const key = dayKey(new Date());
  const day = d.learningLog.find((x) => x.date === key);
  if (day) day.minutes += minutes;
  else d.learningLog.push({ date: key, minutes });
}

/** After any change that may finish a course: award the course, issue the certificate, tell the learner. */
function settle(d: D): { completedCourses: ID[]; earnedCertificates: ID[] } {
  const out = syncDerived(d as Db);
  for (const id of out.completedCourses) {
    const c = d.courses[id];
    addXp(d, XP.courseComplete, 'course', c.title, `/learning/course/${id}`);
    addActivity(d, { type: 'courseCompleted', title: c.title, xp: XP.courseComplete, link: `/learning/course/${id}` });
  }
  for (const id of out.earnedCertificates) {
    const cert = d.certificates[id];
    addXp(d, XP.certificate, 'certificate', cert.title, `/progress/certificates/${id}`);
    addActivity(d, { type: 'certificateEarned', title: cert.title, xp: XP.certificate, link: `/progress/certificates/${id}` });
    addNotification(d, {
      type: 'certificate',
      title: L(`Certificate earned: ${d.courses[cert.courseId ?? '']?.title.en ?? cert.title.en}`, `حصلت على شهادة: ${d.courses[cert.courseId ?? '']?.title.ar ?? cert.title.ar}`),
      body: L('Your certificate is ready to download and share.', 'شهادتك جاهزة للتنزيل والمشاركة.'),
      link: `/progress/certificates/${id}`,
    });
  }
  if (out.completedCourses.length || out.earnedCertificates.length) syncDerived(d as Db);
  return out;
}

/* ───────────── Lessons ───────────── */

/** PUT /learner/scenes/{id}/progress */
export function setLessonPosition(lessonId: ID, positionSec: number) {
  mutate(
    (d) => {
      const l = d.lessons[lessonId];
      if (!l) return;
      d.courses[l.courseId].lastLessonId = lessonId;
      if (l.status === 'completed') return;
      l.positionSec = Math.max(0, Math.min(l.durationSec, Math.round(positionSec)));
      if (l.status === 'notStarted') l.status = 'inProgress';
    },
    { sync: false },
  );
}

export interface LessonCompletion {
  alreadyDone: boolean;
  xp: number;
  courseCompleted: boolean;
  certificateId?: ID;
}
/** PUT /learner/scenes/{id}/progress with completed = true */
export function completeLesson(lessonId: ID): LessonCompletion {
  const result: LessonCompletion = { alreadyDone: false, xp: 0, courseCompleted: false };
  mutate((d) => {
    const l = d.lessons[lessonId];
    if (!l) return;
    if (l.status === 'completed') {
      result.alreadyDone = true;
      return;
    }
    const remaining = Math.max(0, l.durationSec - l.positionSec);
    l.status = 'completed';
    l.positionSec = l.durationSec;
    l.completedAt = nowIso();
    const course = d.courses[l.courseId];
    course.lastLessonId = lessonId;
    addStudyMinutes(d, Math.max(1, Math.round(remaining / 60)));
    addXp(d, l.xp, 'lesson', l.title, `/learning/lesson/${l.id}`);
    addActivity(d, { type: 'lessonCompleted', title: l.title, subtitle: course.title, xp: l.xp, link: `/learning/lesson/${l.id}` });
    result.xp = l.xp;
    const out = settle(d);
    result.courseCompleted = out.completedCourses.includes(course.id);
    result.certificateId = out.earnedCertificates.find((id) => d.certificates[id].courseId === course.id);
  });
  return result;
}

export function toggleHandsOnStep(courseId: ID, stepId: ID) {
  mutate((d) => {
    const h = d.courses[courseId]?.handsOn;
    if (!h) return;
    h.doneStepIds = h.doneStepIds.includes(stepId) ? h.doneStepIds.filter((x) => x !== stepId) : [...h.doneStepIds, stepId];
  });
}

/* ───────────── Catalogue ───────────── */

/** POST /learner/catalog/courses/{id}/enroll */
export function enrollCourse(courseId: ID) {
  mutate((d) => {
    const c = d.courses[courseId];
    if (!c || c.enrollment === 'enrolled') return;
    c.enrollment = 'enrolled';
    c.assigned = false;
    c.enrolledAt = nowIso();
    c.requestedAt = undefined;
    addActivity(d, { type: 'courseEnrolled', title: c.title, link: `/learning/course/${c.id}` });
  });
}

/** POST /learner/catalog/courses/{id}/access-requests */
export function requestCourseAccess(courseId: ID, _message?: string) {
  mutate((d) => {
    const c = d.courses[courseId];
    if (!c || c.enrollment !== 'requestable') return;
    c.enrollment = 'pending';
    c.requestedAt = nowIso();
    addNotification(d, { type: 'course', title: L('Access request received', 'تم استلام طلب الوصول'), body: L(`Your request for “${c.title.en}” was sent to your school for approval.`, `أُرسل طلبك للالتحاق بمادة «${c.title.ar}» إلى مدرستك للموافقة.`), link: `/learning/explore/${c.id}` });
  });
}

/** Demo control: the school approves every pending request. Returns the notification to show as a push. */
export function approvePendingRequests(): AppNotification | undefined {
  let note: AppNotification | undefined;
  mutate((d) => {
    for (const c of Object.values(d.courses)) {
      if (c.enrollment !== 'pending') continue;
      c.enrollment = 'enrolled';
      c.enrolledAt = nowIso();
      c.requestedAt = undefined;
      addActivity(d, { type: 'courseEnrolled', title: c.title, link: `/learning/course/${c.id}` });
      note = addNotification(d, { type: 'course', title: L('Access approved', 'تمت الموافقة على طلبك'), body: L(`You can now start “${c.title.en}”.`, `يمكنك الآن بدء مادة «${c.title.ar}».`), link: `/learning/course/${c.id}` });
    }
  });
  return note;
}

/* ───────────── Notes, bookmarks, downloads ───────────── */

export function toggleBookmark(lessonId: ID): boolean {
  let on = false;
  mutate(
    (d) => {
      const i = d.bookmarks.findIndex((b) => b.lessonId === lessonId);
      if (i >= 0) d.bookmarks.splice(i, 1);
      else {
        d.bookmarks.unshift({ id: uid('bm'), lessonId, courseId: d.lessons[lessonId].courseId, createdAt: nowIso() });
        on = true;
      }
    },
    { sync: false },
  );
  return on;
}

export function addNote(input: { body: string; lessonId?: ID; courseId?: ID; atSec?: number; important?: boolean }): Note {
  const note: Note = { id: uid('note'), body: input.body.trim(), lessonId: input.lessonId, courseId: input.courseId ?? (input.lessonId ? getDb().lessons[input.lessonId]?.courseId : undefined), atSec: input.atSec, important: !!input.important, createdAt: nowIso(), updatedAt: nowIso(), sharedWith: [] };
  mutate((d) => void d.notes.unshift(note), { sync: false });
  return note;
}
export function updateNote(id: ID, patch: { body?: string; important?: boolean }) {
  mutate(
    (d) => {
      const n = d.notes.find((x) => x.id === id);
      if (!n) return;
      if (patch.body != null) n.body = patch.body.trim();
      if (patch.important != null) n.important = patch.important;
      n.updatedAt = nowIso();
    },
    { sync: false },
  );
}
export function deleteNote(id: ID) {
  mutate((d) => void (d.notes = d.notes.filter((n) => n.id !== id)), { sync: false });
}
export function shareNote(id: ID, targets: ShareTarget[]) {
  mutate(
    (d) => {
      const n = d.notes.find((x) => x.id === id);
      if (!n) return;
      const have = new Set(n.sharedWith.map((s) => s.id));
      n.sharedWith.push(...targets.filter((t) => !have.has(t.id)));
    },
    { sync: false },
  );
}

export function addDownload(lessonId: ID) {
  mutate(
    (d) => {
      if (d.downloads.some((x) => x.lessonId === lessonId)) return;
      const l = d.lessons[lessonId];
      d.downloads.unshift({ id: uid('dl'), lessonId, sizeMb: l.downloadSizeMb, at: nowIso() });
      addActivity(d, { type: 'download', title: l.title, subtitle: d.courses[l.courseId].title, link: '/account/downloads' });
    },
    { sync: false },
  );
}
export function removeDownload(lessonId: ID) {
  mutate((d) => void (d.downloads = d.downloads.filter((x) => x.lessonId !== lessonId)), { sync: false });
}

/* ───────────── Notifications & teacher communication ───────────── */

export function markNotificationRead(id: ID) {
  mutate((d) => void d.notifications.filter((n) => n.id === id).forEach((n) => (n.read = true)), { sync: false });
}
export function markAllNotificationsRead(filter?: (n: AppNotification) => boolean) {
  mutate((d) => void d.notifications.filter((n) => !filter || filter(n as AppNotification)).forEach((n) => (n.read = true)), { sync: false });
}
export function markFeedbackRead(id: ID) {
  mutate(
    (d) => {
      d.feedback.filter((f) => f.id === id).forEach((f) => (f.read = true));
      d.notifications.filter((n) => n.link === `/teachers/feedback/${id}`).forEach((n) => (n.read = true));
    },
    { sync: false },
  );
}
export function markThreadRead(threadId: ID) {
  mutate(
    (d) => {
      d.threads.filter((t) => t.id === threadId).forEach((t) => (t.unread = 0));
      d.notifications.filter((n) => n.link === `/teachers/messages/${threadId}`).forEach((n) => (n.read = true));
    },
    { sync: false },
  );
}

/** Opens (or reuses) the conversation with a teacher, optionally about a piece of feedback. */
export function openThread(teacherId: ID, subject: Txt, opts: { courseId?: ID; feedbackId?: ID } = {}): ID {
  const db = getDb();
  const linked = opts.feedbackId ? db.feedback.find((f) => f.id === opts.feedbackId)?.threadId : undefined;
  if (linked && db.threads.some((t) => t.id === linked)) return linked;
  const id = uid('th');
  mutate(
    (d) => {
      d.threads.unshift({ id, teacherId, courseId: opts.courseId, subject, messages: [], unread: 0 });
      const fb = opts.feedbackId ? d.feedback.find((f) => f.id === opts.feedbackId) : undefined;
      if (fb) fb.threadId = id;
    },
    { sync: false },
  );
  return id;
}

const teacherReplies: LText[] = [
  L('Thanks for your message, Ahmed. I will go through it with you — bring your working to the next live session and we will fix it together.', 'شكراً على رسالتك يا أحمد. سأراجعها معك؛ أحضر خطوات حلّك إلى الحصة المباشرة القادمة وسنصحّحها معاً.'),
  L('Good question. Re-read the worked example in the lesson first, then try the practice exercise. Tell me which step is still unclear.', 'سؤال جيد. أعد قراءة المثال المحلول في الدرس أولاً ثم جرّب التمرين. وأخبرني أي خطوة ما زالت غير واضحة.'),
  L('Noted. That is fine with me — just make sure it is submitted before the deadline shown in the app.', 'عُلم. لا مانع لديّ، فقط احرص على التسليم قبل الموعد الظاهر في التطبيق.'),
  L('I have seen your message. Give me a little time and I will reply with details after class.', 'اطّلعت على رسالتك. امنحني قليلاً من الوقت وسأردّ عليك بالتفاصيل بعد الحصة.'),
];

/** Sends the learner's message; the teacher "replies" a few seconds later. */
export function sendThreadMessage(threadId: ID, body: string, attachments: FileRef[] = [], opts: { viewing?: () => boolean } = {}) {
  mutate(
    (d) => {
      const t = d.threads.find((x) => x.id === threadId);
      if (t) t.messages.push({ id: uid('m'), from: 'me', body: body.trim(), at: nowIso(), attachments: attachments.length ? attachments : undefined });
    },
    { sync: false },
  );
  window.setTimeout(() => {
    mutate(
      (d) => {
        const t = d.threads.find((x) => x.id === threadId);
        if (!t) return;
        const reply = teacherReplies[t.messages.length % teacherReplies.length];
        t.messages.push({ id: uid('m'), from: 'teacher', body: reply, at: nowIso() });
        if (!opts.viewing?.()) {
          t.unread += 1;
          const teacher = d.teachers[t.teacherId];
          addNotification(d, { type: 'teacher', teacherId: t.teacherId, title: L(`${teacher.name.en} replied`, `ردّ عليك ${teacher.name.ar}`), body: reply, link: `/teachers/messages/${threadId}` });
        }
      },
      { sync: false },
    );
  }, 3800);
}

/* ───────────── Assignments ───────────── */

/** Learner-facing submission (blueprint gap G4). */
export function submitAssignment(id: ID, payload: { text?: string; files?: FileRef[]; link?: string }) {
  mutate((d) => {
    const a = d.assignments[id];
    if (!a) return;
    const first = a.submissions.length === 0;
    const late = Date.now() > new Date(a.dueAt).getTime();
    a.submissions.push({ id: uid('sub'), at: nowIso(), text: payload.text?.trim() || undefined, files: payload.files ?? [], link: payload.link?.trim() || undefined, late });
    a.grade = undefined;
    const course = d.courses[a.courseId];
    if (first) addXp(d, a.xp, 'assignment', a.title, `/learning/assignment/${id}`);
    addActivity(d, { type: 'assignmentSubmitted', title: a.title, subtitle: course.title, xp: first ? a.xp : undefined, link: `/learning/assignment/${id}` });
    d.notifications.filter((n) => n.link === `/learning/assignment/${id}` && n.type === 'deadline').forEach((n) => (n.read = true));
  });
}

/** Demo control: a teacher grades the most recent ungraded submission and leaves feedback. */
export function simulateTeacherGrading(): AppNotification | undefined {
  let note: AppNotification | undefined;
  mutate((d) => {
    const pending = Object.values(d.assignments)
      .filter((a) => a.submissions.length && !a.grade)
      .sort((x, y) => (x.submissions[x.submissions.length - 1].at < y.submissions[y.submissions.length - 1].at ? 1 : -1))[0];
    if (!pending) return;
    const late = pending.submissions[pending.submissions.length - 1].late;
    const score = Math.round(pending.maxScore * (late ? 0.8 : 0.9));
    const course = d.courses[pending.courseId];
    const teacher = d.teachers[course.teacherId];
    const feedbackId = uid('fb');
    d.feedback.unshift({
      id: feedbackId,
      teacherId: teacher.id,
      courseId: course.id,
      ref: { type: 'assignment', id: pending.id },
      kind: 'grade',
      title: L(`${pending.title.en} — ${score}/${pending.maxScore}`, `${pending.title.ar} — ${score}/${pending.maxScore}`),
      body: late
        ? L('Solid work, and I can see the effort. I took off a little for the late submission — hand the next one in on time and you will be at full marks. Check the two comments I left on your method.', 'عمل متين وجهدك واضح. خصمت قليلاً بسبب التأخر في التسليم؛ سلّم الواجب القادم في موعده وستنال العلامة الكاملة. راجع الملاحظتين اللتين تركتهما على طريقة حلّك.')
        : L('Well done. Your reasoning is clear and the steps are in the right order. To reach full marks, state your final answer with its unit and check it against the question. Keep this up.', 'أحسنت. تعليلك واضح وخطواتك مرتبة. لتنال العلامة الكاملة اكتب الجواب النهائي مع وحدته وتحقق منه بالعودة إلى السؤال. استمر على هذا المستوى.'),
      at: nowIso(),
      read: false,
      score: { value: score, max: pending.maxScore },
    });
    pending.grade = { score, gradedAt: nowIso(), feedbackId };
    addActivity(d, { type: 'assignmentGraded', title: pending.title, subtitle: L(`Grade ${score}/${pending.maxScore}`, `العلامة ${score}/${pending.maxScore}`), link: `/learning/assignment/${pending.id}` });
    note = addNotification(d, { type: 'teacher', teacherId: teacher.id, title: L(`${teacher.name.en} graded your assignment`, `صحّح ${teacher.name.ar} واجبك`), body: L(`${pending.title.en}: ${score}/${pending.maxScore}. Tap to read the feedback.`, `${pending.title.ar}: ${score}/${pending.maxScore}. اضغط لقراءة الملاحظات.`), link: `/teachers/feedback/${feedbackId}` });
  });
  return note;
}

/* ───────────── Assessments & exercises ───────────── */

/**
 * POST /learner/assessments/{id}/attempts · POST /learner/exercises/{id}/attempts
 * Resumes the attempt in progress if there is one.
 */
export function startAttempt(kind: 'assessment' | 'exercise', refId: ID, opts: { timed?: boolean } = {}): ID | undefined {
  const db = getDb();
  const existing = Object.values(db.attempts).find((a) => a.refId === refId && a.status === 'inProgress');
  if (existing) return existing.id;
  if (kind === 'assessment') {
    const a = db.assessments[refId];
    if (!a || !assessmentState(db, a).canStart) return undefined;
  }
  const id = uid('at');
  const limit = kind === 'assessment' ? db.assessments[refId].timeLimitSec : opts.timed ? db.exercises[refId]?.optionalTimerSec : undefined;
  const attempt: Attempt = { id, kind, refId, status: 'inProgress', startedAt: nowIso(), expiresAt: limit ? new Date(Date.now() + limit * 1000).toISOString() : undefined, answers: {}, flagged: [], currentIndex: 0 };
  mutate((d) => void (d.attempts[id] = attempt), { sync: false });
  return id;
}

/** PUT /learner/assessments/attempts/{id}/responses */
export function saveAnswer(attemptId: ID, questionId: ID, answer: Answer) {
  mutate(
    (d) => {
      const a = d.attempts[attemptId];
      if (a?.status === 'inProgress') a.answers[questionId] = answer;
    },
    { sync: false },
  );
}
export function setAttemptIndex(attemptId: ID, index: number) {
  mutate(
    (d) => {
      const a = d.attempts[attemptId];
      if (a?.status === 'inProgress') a.currentIndex = index;
    },
    { sync: false },
  );
}
export function toggleFlag(attemptId: ID, questionId: ID) {
  mutate(
    (d) => {
      const a = d.attempts[attemptId];
      if (a?.status !== 'inProgress') return;
      a.flagged = a.flagged.includes(questionId) ? a.flagged.filter((x) => x !== questionId) : [...a.flagged, questionId];
    },
    { sync: false },
  );
}
/** Leave without submitting: the attempt is discarded and does not count. */
export function discardAttempt(attemptId: ID) {
  mutate(
    (d) => {
      if (d.attempts[attemptId]?.status === 'inProgress') delete d.attempts[attemptId];
    },
    { sync: false },
  );
}

export interface AttemptOutcome {
  attempt: Attempt;
  firstPass: boolean;
  unlockedChapterId?: ID;
  courseCompleted: boolean;
  certificateId?: ID;
}
/** POST /learner/assessments/attempts/{id}/submit · POST /learner/exercises/attempts/{id}/submit */
export function submitAttempt(attemptId: ID, opts: { auto?: boolean } = {}): AttemptOutcome | undefined {
  let outcome: AttemptOutcome | undefined;
  mutate((d) => {
    const a = d.attempts[attemptId];
    if (!a || a.status !== 'inProgress') return;
    const ref = a.kind === 'assessment' ? d.assessments[a.refId] : d.exercises[a.refId];
    const prior = submittedAttempts(d as Db, a.refId);
    const score = scoreQuestions(ref.questions, a.answers);
    Object.assign(a, score);
    a.status = 'submitted';
    a.submittedAt = nowIso();
    a.autoSubmitted = opts.auto || undefined;
    const course = d.courses[ref.courseId];
    let unlockedChapterId: ID | undefined;
    if (a.kind === 'assessment') {
      const assessment = d.assessments[a.refId];
      a.passed = score.scorePercent >= assessment.passPercent;
      const firstPass = !!a.passed && !prior.some((p) => p.passed);
      a.xpEarned = firstPass ? assessment.xp : 0;
      if (firstPass) {
        addXp(d, assessment.xp, 'assessment', assessment.title, `/learning/attempt/${a.id}`);
        const idx = course.chapters.findIndex((c) => c.assessmentId === assessment.id);
        if (idx >= 0 && course.chapters[idx + 1]) unlockedChapterId = course.chapters[idx + 1].id;
        d.notifications.filter((n) => n.link === `/learning/assessment/${assessment.id}` && n.type === 'deadline').forEach((n) => (n.read = true));
      }
      addActivity(d, { type: a.passed ? 'assessmentPassed' : 'assessmentFailed', title: assessment.title, subtitle: L(`Score ${score.scorePercent}%`, `النتيجة ${score.scorePercent}%`), xp: a.xpEarned || undefined, link: `/learning/attempt/${a.id}` });
      addStudyMinutes(d, Math.max(1, Math.round((Date.now() - new Date(a.startedAt).getTime()) / MIN)));
      const out = settle(d);
      outcome = { attempt: { ...(a as Attempt) }, firstPass, unlockedChapterId, courseCompleted: out.completedCourses.includes(course.id), certificateId: out.earnedCertificates.find((id) => d.certificates[id].courseId === course.id) };
    } else {
      const first = prior.length === 0;
      a.passed = true;
      a.xpEarned = first ? ref.xp : 0;
      if (first) addXp(d, ref.xp, 'exercise', ref.title, `/learning/attempt/${a.id}`);
      addActivity(d, { type: 'exerciseCompleted', title: ref.title, subtitle: L(`Score ${score.scorePercent}%`, `النتيجة ${score.scorePercent}%`), xp: a.xpEarned || undefined, link: `/learning/attempt/${a.id}` });
      addStudyMinutes(d, Math.max(1, Math.round((Date.now() - new Date(a.startedAt).getTime()) / MIN)));
      outcome = { attempt: { ...(a as Attempt) }, firstPass: first, courseCompleted: false };
    }
  });
  return outcome;
}

/** Timed attempts whose clock ran out while the app was closed are submitted as they stand. */
export function sweepExpiredAttempts() {
  const now = Date.now();
  for (const a of Object.values(getDb().attempts)) {
    if (a.status === 'inProgress' && a.expiresAt && new Date(a.expiresAt).getTime() < now) submitAttempt(a.id, { auto: true });
  }
}

/* ───────────── Live sessions ───────────── */

/** POST /learner/live-sessions/{id}/join */
export function joinSession(id: ID) {
  mutate(
    (d) => {
      const s = d.sessions[id];
      if (!s || s.status !== 'live') return;
      if (!s.attendance?.joinedAt) s.attendance = { status: 'partial', minutes: s.attendance?.minutes ?? 0, joinedAt: nowIso() };
    },
    { sync: false },
  );
}

/**
 * Leaving a session records attendance (blueprint gap G5).
 * ended = the teacher closed the session → attended to the end → present.
 * Otherwise the learner left early → partial, with the minutes actually spent.
 */
export function leaveSession(id: ID, opts: { ended?: boolean } = {}) {
  mutate((d) => {
    const s = d.sessions[id];
    if (!s?.attendance?.joinedAt || s.status !== 'live') return;
    const start = new Date(s.startsAt).getTime();
    const joined = new Date(s.attendance.joinedAt).getTime();
    const course = d.courses[s.courseId];
    if (opts.ended) {
      const minutes = Math.max(1, Math.round(s.durationMin - Math.max(0, (joined - start) / MIN)));
      s.status = 'ended';
      s.attendance = { status: minutes >= s.durationMin * 0.6 ? 'present' : 'partial', minutes, joinedAt: s.attendance.joinedAt };
      s.recording = { durationSec: s.durationMin * 60, positionSec: 0, watched: false };
      s.relMin = undefined;
      addXp(d, XP.session, 'attendance', s.title, `/learning/live/${id}`);
      addActivity(d, { type: 'sessionAttended', title: s.title, subtitle: course.title, xp: XP.session, link: `/learning/live/${id}` });
      addStudyMinutes(d, minutes);
      d.notifications.filter((n) => n.link === `/learning/live/${id}`).forEach((n) => (n.read = true));
    } else {
      const minutes = Math.max(1, Math.round((Date.now() - joined) / MIN));
      s.attendance = { status: 'partial', minutes: s.attendance.minutes + minutes };
      addStudyMinutes(d, minutes);
    }
  });
}

export function setRecordingPosition(sessionId: ID, positionSec: number) {
  mutate(
    (d) => {
      const r = d.sessions[sessionId]?.recording;
      if (!r) return;
      r.positionSec = Math.max(0, Math.min(r.durationSec, Math.round(positionSec)));
      if (r.positionSec >= r.durationSec * 0.95) r.watched = true;
    },
    { sync: false },
  );
}

/* ───────────── YARA ───────────── */

export function appendYara(context: string, message: Omit<YaraMessage, 'id' | 'at'>) {
  useDb.setState(
    produce((d: Draft<Db>) => {
      (d.yara[context] ??= []).push({ id: uid('y'), at: nowIso(), ...message });
    }),
  );
}
export function clearYara(context: string) {
  mutate((d) => void delete d.yara[context], { sync: false });
}

/* ───────────── Demo helpers ───────────── */

/** A fresh notification for the "send test push" control. */
export function simulateIncomingNotification(): AppNotification | undefined {
  let note: AppNotification | undefined;
  mutate(
    (d) => {
      const teacher = d.teachers['t-phys'] ?? Object.values(d.teachers)[0];
      note = addNotification(d, {
        type: 'live',
        title: L('Starting soon: Circuits Q&A', 'تبدأ قريباً: أسئلة وأجوبة عن الدارات'),
        body: L(`${teacher.name.en} opens the room in a few minutes. Tap to see the details.`, `تفتح ${teacher.name.ar} الغرفة بعد دقائق. اضغط لعرض التفاصيل.`),
        link: d.sessions['ls-2'] ? '/learning/live/ls-2' : '/learning/live',
      });
    },
    { sync: false },
  );
  return note;
}

export { isCourseComplete };
