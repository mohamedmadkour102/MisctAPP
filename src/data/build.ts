/**
 * Builds the mock database for a demo scenario.
 *
 * The static content (src/data/content) describes the *active* learner. Each scenario adjusts that
 * plan (who is enrolled, what is finished, what is late) and the same builder turns the plan into
 * records, so scores, XP, activity, certificates and analytics are always computed — never typed in.
 */
import { content, learnerSeed } from './content';
import type { FeedbackSeed, NotificationSeed, ProgressSeed, Rel, SessionSeed } from './content/seedTypes';
import { hasPassed, isCourseComplete, lessonsOf, syncDerived } from './derive';
import { XP } from './rules';
import type { Activity, Attempt, Db, ID, LText, LearningDay, ScenarioId, XpEvent } from './types';
import { correctAnswer, scoreQuestions, wrongAnswer } from '@/lib/scoring';
import { hash, prng } from '@/lib/ids';
import { MIN, addDays, dayKey, relIso, resolveRel } from '@/lib/time';

export const DB_VERSION = 4;

const L = (en: string, ar: string): LText => ({ en, ar });
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

interface Plan {
  progress: ProgressSeed;
  sessions: SessionSeed[];
  notifications: NotificationSeed[];
  feedback: FeedbackSeed[];
  keepThreads: (id: ID) => boolean;
  keepLibrary: boolean;
  keepSupport: boolean;
  /** Multiplier for the generated study-time history; 0 = none. */
  intensity: number;
  streak: number;
  /** Days at the end of the log with no study at all. */
  idleDays: number;
}

const lessonIds = (courseId: ID) => content.courses.find((c) => c.id === courseId)?.chapters.flatMap((ch) => ch.lessons.map((l) => l.id)) ?? [];
const questionIds = (refId: ID) => (content.assessments.find((a) => a.id === refId) ?? content.exercises.find((e) => e.id === refId))?.questions.map((q) => q.id) ?? [];
const lastQ = (refId: ID, n: number) => (n ? questionIds(refId).slice(-n) : []);

function activePlan(): Plan {
  return {
    progress: clone(content.progress),
    sessions: clone(content.sessions),
    notifications: clone(content.notifications),
    feedback: clone(content.feedback),
    keepThreads: () => true,
    keepLibrary: true,
    keepSupport: true,
    intensity: 1,
    streak: 7,
    idleDays: 0,
  };
}

/* ───────────── Scenario plans ───────────── */

function newLearnerPlan(): Plan {
  const p = activePlan();
  const enrolled = Object.entries(p.progress.enrollment).filter(([, e]) => e.state === 'enrolled');
  p.progress.enrollment = Object.fromEntries([
    ...Object.entries(p.progress.enrollment).map(([id, e]) => [id, e.state === 'pending' ? { state: 'requestable' as const, assigned: false } : e]),
    ...enrolled.map(([id]) => [id, { state: 'enrolled' as const, assigned: true, enrolled: { d: -2, t: '09:00' } }]),
  ]);
  p.progress.lessons = [];
  p.progress.attempts = [];
  p.progress.assignments = [
    { id: 'asg-math-1', assigned: { d: -1, t: '10:00' }, due: { d: 4, t: '23:59' } },
    { id: 'asg-phys-1', assigned: { d: -1, t: '11:00' }, due: { d: 6, t: '18:00' } },
    { id: 'asg-cs-1', assigned: { d: -1, t: '12:00' }, due: { d: 8, t: '23:59' } },
  ];
  p.progress.assessmentDates = [{ id: 'as-math-1', due: { d: 7, t: '23:59' } }];
  p.progress.handsOnDone = {};
  p.progress.downloads = [];
  p.sessions = p.sessions.filter((s) => s.status === 'live' || s.status === 'upcoming');
  p.feedback = [
    {
      id: 'fb-welcome',
      teacherId: 't-math',
      kind: 'note',
      title: L('Welcome to Grade 12-B', 'أهلاً بك في الثاني عشر ب'),
      body: L(
        'Welcome, Ahmed. I am your homeroom teacher this year. Your courses are ready — start with the first calculus lesson and join our live workshop today. Message me any time you need help.',
        'أهلاً بك يا أحمد. أنا معلّم الصف هذا العام. موادك جاهزة، ابدأ بالدرس الأول في التفاضل وانضم إلى ورشتنا المباشرة اليوم. راسلني متى احتجت إلى مساعدة.',
      ),
      at: { h: -5 },
      read: false,
    },
  ];
  p.notifications = [
    { id: 'n-new-1', type: 'live', title: L('Live now: Optimization Workshop', 'مباشر الآن: ورشة مسائل القيم القصوى'), body: L('Mr. Sami Haddad has started the session. Join now.', 'بدأ أ. سامي حداد الحصة. انضم الآن.'), at: { min: -11 }, read: false, link: '/learning/live/ls-1' },
    { id: 'n-new-2', type: 'teacher', teacherId: 't-math', title: L('A note from your homeroom teacher', 'رسالة من معلّم الصف'), body: L('Welcome to Grade 12-B. Your courses are ready.', 'أهلاً بك في الثاني عشر ب. موادك جاهزة.'), at: { h: -5 }, read: false, link: '/teachers/feedback/fb-welcome' },
    { id: 'n-new-3', type: 'course', title: L('7 courses were added to your plan', 'أُضيفت 7 مواد إلى خطتك'), body: L('Your school assigned this term’s courses. Start with Calculus.', 'أسندت مدرستك مواد هذا الفصل. ابدأ بمادة التفاضل والتكامل.'), at: { d: -2, t: '09:05' }, read: false, link: '/learning/course/c-math' },
    { id: 'n-new-4', type: 'system', title: L('Welcome to MISCT Learner', 'أهلاً بك في تطبيق MISCT للمتعلّم'), body: L('Set your language, theme and notification preferences in Account.', 'اضبط اللغة والمظهر وتفضيلات الإشعارات من «حسابي».'), at: { d: -2, t: '09:00' }, read: true, link: '/account' },
  ];
  p.keepThreads = () => false;
  p.keepLibrary = false;
  p.keepSupport = false;
  p.intensity = 0;
  p.streak = 0;
  return p;
}

function highPerformerPlan(): Plan {
  const p = activePlan();
  const done: [ID, number][] = [
    ['c-bio', 99], ['c-eng', 99], ['c-ar', 99], ['c-math', 10], ['c-phys', 7], ['c-chem', 5], ['c-cs', 2],
  ];
  const lessons: ProgressSeed['lessons'] = [];
  for (const [courseId, count] of done) {
    const ids = lessonIds(courseId);
    ids.slice(0, count).forEach((id, i, arr) => {
      const daysAgo = Math.round(62 - (i / Math.max(1, arr.length - 1)) * (courseId === 'c-bio' || courseId === 'c-eng' ? 30 : 60));
      lessons.push({ id, status: 'completed', at: { d: -Math.max(1, daysAgo), t: i % 2 ? '17:30' : '19:10' } });
    });
    const next = ids[count];
    if (next) lessons.push({ id: next, status: 'inProgress', at: { h: -20 }, positionSec: 150 });
  }
  p.progress.lessons = lessons;
  const att = (id: ID, refId: ID, d: number, wrong: number, kind: 'assessment' | 'exercise' = 'assessment') => ({ id, kind, refId, at: { d: -d, t: '18:20' } as Rel, durationMin: kind === 'exercise' ? 7 : 11, wrongQuestionIds: lastQ(refId, wrong) });
  p.progress.attempts = [
    att('at-h-1', 'as-math-1', 48, 0), att('at-h-2', 'as-math-2', 33, 1), att('at-h-3', 'as-math-3', 9, 0), att('at-h-4', 'as-phys-1', 40, 1),
    att('at-h-5', 'as-chem-1', 21, 1), att('at-h-6', 'as-bio-1', 34, 0), att('at-h-7', 'as-eng-1', 31, 1), att('at-h-8', 'as-ar-1', 26, 0),
    att('at-h-9', 'ex-math-1', 30, 0, 'exercise'), att('at-h-10', 'ex-phys-1', 18, 1, 'exercise'), att('at-h-11', 'ex-chem-1', 15, 0, 'exercise'),
    att('at-h-12', 'ex-ar-1', 12, 0, 'exercise'), att('at-h-13', 'ex-cs-1', 3, 1, 'exercise'),
  ];
  const max = (id: ID) => content.assignments.find((a) => a.id === id)?.maxScore ?? 20;
  const graded = (id: ID, due: number, ratio: number, fb?: ID) => ({
    id, assigned: { d: -(due + 7), t: '10:00' } as Rel, due: { d: -due, t: '23:59' } as Rel,
    submission: { at: { d: -(due + 2), t: '20:15' } as Rel, files: [{ name: `${id}.pdf`, sizeKb: 420, kind: 'pdf' as const }] },
    grade: { score: Math.round(max(id) * ratio), at: { d: -(due - 2), t: '14:00' } as Rel, feedbackId: fb },
  });
  p.progress.assignments = [
    graded('asg-math-0', 44, 0.95), graded('asg-phys-0', 36, 0.95, 'fb-h-4'), graded('asg-bio-1', 30, 1), graded('asg-eng-1', 24, 0.95, 'fb-h-3'),
    graded('asg-chem-1', 12, 0.9), graded('asg-ar-1', 8, 0.95),
    { id: 'asg-math-1', assigned: { d: -5, t: '10:00' }, due: { d: 2, t: '23:59' }, submission: { at: { h: -26 }, files: [{ name: 'Optimization_Solutions_Ahmed.pdf', sizeKb: 612, kind: 'pdf' }] } },
    { id: 'asg-phys-1', assigned: { d: -6, t: '09:00' }, due: { d: 1, t: '18:00' }, submission: { at: { h: -3 }, files: [{ name: 'Circuit_Lab_Report.pdf', sizeKb: 880, kind: 'pdf' }] } },
    { id: 'asg-cs-1', assigned: { d: -2, t: '09:00' }, due: { d: 6, t: '23:59' } },
  ];
  p.progress.assessmentDates = p.progress.assessmentDates.filter((x) => x.id !== 'as-math-3' && x.id !== 'as-chem-1');
  p.progress.handsOnDone = { 'c-phys': ['hs-phys-1', 'hs-phys-2', 'hs-phys-3', 'hs-phys-4'], 'c-cs': ['hs-cs-1', 'hs-cs-2'] };
  p.sessions = p.sessions.map((s) => (s.status === 'missed' || s.attendance?.status === 'partial' ? { ...s, status: 'ended' as const, attendance: { status: 'present' as const, minutes: s.durationMin - 2 }, recording: s.recording ? { ...s.recording, watched: true } : s.recording } : s));
  p.feedback = [
    { id: 'fb-h-1', teacherId: 't-math', kind: 'praise', title: L('Outstanding term so far', 'أداء متميّز هذا الفصل'), body: L('Ahmed, you are top of 12-B this month. Full marks on the applications quiz and every assignment on time. Keep the same rhythm going into the integrals chapter.', 'أحمد، أنت في صدارة الثاني عشر ب هذا الشهر. علامة كاملة في اختبار التطبيقات وكل الواجبات في موعدها. حافظ على هذا الإيقاع مع وحدة التكامل.'), at: { h: -4 }, read: false },
    { id: 'fb-h-2', teacherId: 't-math', courseId: 'c-math', ref: { type: 'assessment', id: 'as-math-3' }, kind: 'praise', title: L('Full marks on the applications quiz', 'علامة كاملة في اختبار التطبيقات'), body: L('Every answer correct, including the matching question most students miss. Your working on the optimisation problem was clear and complete.', 'جميع الإجابات صحيحة، بما فيها سؤال المطابقة الذي يخطئ فيه أغلب الطلبة. خطوات حلّك لمسألة القيم القصوى واضحة وكاملة.'), at: { d: -8, t: '15:10' }, read: true },
    { id: 'fb-h-3', teacherId: 't-eng', courseId: 'c-eng', ref: { type: 'assignment', id: 'asg-eng-1' }, kind: 'grade', title: L('Argumentative essay — 19/20', 'المقال الجدلي — 19/20'), body: L('A confident thesis and well-chosen evidence. The counter-argument paragraph is the strongest part. Vary your sentence openings to lift the style further.', 'أطروحة واثقة وأدلة مختارة بعناية. فقرة الرأي المخالف أقوى ما في المقال. نوّع بدايات جملك ليرتقي الأسلوب أكثر.'), at: { d: -22, t: '14:00' }, read: true, score: { value: 19, max: 20 } },
    { id: 'fb-h-4', teacherId: 't-phys', courseId: 'c-phys', ref: { type: 'assignment', id: 'asg-phys-0' }, kind: 'grade', title: L('Coulomb’s law problems — 19/20', 'مسائل قانون كولوم — 19/20'), body: L('Accurate and well laid out. You lost one mark for a missing unit in question 4. Consider helping classmates in the next Q&A session.', 'حلّ دقيق ومرتّب. خسرت علامة واحدة لنسيان الوحدة في السؤال 4. فكّر في مساعدة زملائك في حصة الأسئلة القادمة.'), at: { d: -34, t: '14:00' }, read: true, score: { value: 19, max: 20 } },
  ];
  p.notifications = [
    { id: 'n-h-1', type: 'live', title: L('Live now: Optimization Workshop', 'مباشر الآن: ورشة مسائل القيم القصوى'), body: L('The session has started. Join now.', 'بدأت الحصة. انضم الآن.'), at: { min: -11 }, read: false, link: '/learning/live/ls-1' },
    { id: 'n-h-2', type: 'teacher', teacherId: 't-math', title: L('Mr. Sami Haddad sent you feedback', 'أرسل لك أ. سامي حداد ملاحظة'), body: L('Outstanding term so far — you are top of 12-B this month.', 'أداء متميّز هذا الفصل — أنت في صدارة الثاني عشر ب هذا الشهر.'), at: { h: -4 }, read: false, link: '/teachers/feedback/fb-h-1' },
    { id: 'n-h-3', type: 'achievement', title: L('21-day learning streak', 'سلسلة تعلّم 21 يوماً'), body: L('Three weeks without missing a day. +50 XP.', 'ثلاثة أسابيع دون انقطاع يوم واحد. ‎+50 نقطة.'), at: { d: -1, t: '20:00' }, read: false, link: '/progress/xp' },
    { id: 'n-h-4', type: 'achievement', title: L('You are #1 on the leaderboard', 'أنت في المركز الأول'), body: L('You passed Lina this week. Hold the lead.', 'تجاوزت لينا هذا الأسبوع. حافظ على الصدارة.'), at: { d: -2, t: '18:30' }, read: true, link: '/progress/leaderboard' },
    { id: 'n-h-5', type: 'certificate', title: L('Certificate earned: Arabic Literature & Rhetoric', 'حصلت على شهادة: الأدب العربي والبلاغة'), body: L('Your certificate is ready to download and share.', 'شهادتك جاهزة للتنزيل والمشاركة.'), at: { d: -6, t: '19:00' }, read: true, link: '/progress/certificates/cert-ar' },
    { id: 'n-h-6', type: 'grade', title: L('Grade published: Literary analysis', 'صدرت علامة: تحليل نص أدبي'), body: L('You scored 19/20.', 'حصلت على 19/20.'), at: { d: -6, t: '14:00' }, read: true, link: '/learning/assignment/asg-ar-1' },
    { id: 'n-h-7', type: 'deadline', title: L('Due in 6 days: Python — your first program', 'يُسلَّم بعد 6 أيام: بايثون — برنامجك الأول'), body: L('Your only open assignment.', 'واجبك المفتوح الوحيد.'), at: { d: -1, t: '09:00' }, read: true, link: '/learning/assignment/asg-cs-1' },
  ];
  p.keepThreads = (id) => id === 'th-3';
  p.intensity = 1.5;
  p.streak = 21;
  return p;
}

function overduePlan(): Plan {
  const p = activePlan();
  const keep = new Set([...lessonIds('c-math').slice(0, 4), ...lessonIds('c-phys').slice(0, 2), ...lessonIds('c-chem').slice(0, 1), ...lessonIds('c-bio'), ...lessonIds('c-eng'), ...lessonIds('c-ar').slice(0, 1)]);
  p.progress.lessons = p.progress.lessons.filter((l) => l.status === 'completed' && keep.has(l.id)).map((l) => ({ ...l, at: { d: Math.min(-9, (l.at.d ?? 0) - 6), t: l.at.t ?? '18:00' } }));
  p.progress.lessons.push({ id: lessonIds('c-math')[4], status: 'inProgress', at: { d: -8, t: '21:10' }, positionSec: 95 });
  const firstMath2 = p.progress.attempts.filter((a) => a.refId === 'as-math-2')[0];
  p.progress.attempts = p.progress.attempts.filter((a) => a.refId !== 'as-math-2' || a === firstMath2).filter((a) => a.refId !== 'as-ar-1' && a.kind === 'assessment');
  const late = (id: ID, d: number, t = '23:59') => {
    const row = p.progress.assignments.find((a) => a.id === id);
    if (row) {
      row.due = { d: -d, t };
      row.assigned = { d: -(d + 7), t: '10:00' };
      delete row.submission;
      delete row.grade;
    }
  };
  late('asg-math-1', 1);
  late('asg-phys-1', 3, '18:00');
  late('asg-chem-1', 5);
  late('asg-ar-1', 2);
  const cs = p.progress.assignments.find((a) => a.id === 'asg-cs-1');
  if (cs) cs.due = { d: 1, t: '23:59' };
  p.progress.assessmentDates = p.progress.assessmentDates.map((x) => (x.id === 'as-chem-1' ? { ...x, due: { d: -1, t: '23:59' } } : x));
  p.progress.handsOnDone = {};
  p.sessions = p.sessions.map((s) => (s.id === 'ls-5' || s.id === 'ls-6' ? { ...s, status: 'missed' as const, attendance: { status: 'absent' as const, minutes: 0 }, recording: s.recording ? { ...s.recording, watched: false, positionSec: 0 } : s.recording } : s));
  p.feedback = [
    { id: 'fb-o-1', teacherId: 't-math', kind: 'improve', title: L('Let’s get you back on track', 'لنعُد معاً إلى المسار'), body: L('Ahmed, four assignments are now past their due date and you missed the last two live sessions. Nothing is lost yet: hand in the optimisation set first, then the lab report. I can extend one deadline if you message me today.', 'أحمد، لديك الآن أربعة واجبات تجاوزت موعدها وغبت عن آخر حصتين مباشرتين. لم يفت الأوان: سلّم مسائل القيم القصوى أولاً ثم تقرير المختبر. أستطيع تمديد موعد واحد إن راسلتني اليوم.'), at: { h: -6 }, read: false, threadId: 'th-1' },
    { id: 'fb-o-2', teacherId: 't-chem', courseId: 'c-chem', ref: { type: 'assignment', id: 'asg-chem-1' }, kind: 'improve', title: L('Functional groups worksheet is 5 days late', 'ورقة المجموعات الوظيفية متأخرة 5 أيام'), body: L('I have not received your worksheet. Late work is still accepted this week with a small deduction. Watch the recording of the lab walkthrough before you start.', 'لم أستلم ورقة العمل بعد. ما زلت أقبل التسليم المتأخر هذا الأسبوع مع خصم بسيط. شاهد تسجيل شرح المختبر قبل أن تبدأ.'), at: { d: -1, t: '13:20' }, read: false },
    { id: 'fb-o-3', teacherId: 't-phys', courseId: 'c-phys', ref: { type: 'session', id: 'ls-6' }, kind: 'attendance', title: L('Missed: Electric Fields Problem Solving', 'غياب: حلّ مسائل المجال الكهربائي'), body: L('You were marked absent. The recording is available — the second half covers exactly what the circuits test will ask.', 'سُجّل غيابك. التسجيل متاح، ونصفه الثاني يغطي ما سيرد في اختبار الدارات تماماً.'), at: { d: -8, t: '18:00' }, read: true },
    ...p.feedback.filter((f) => ['fb-eng-1', 'fb-bio-1', 'fb-math-0', 'fb-phys-0', 'fb-chem-quiz'].includes(f.id)).map((f) => ({ ...f, read: true })),
  ];
  p.notifications = [
    { id: 'n-o-1', type: 'live', title: L('Live now: Optimization Workshop', 'مباشر الآن: ورشة مسائل القيم القصوى'), body: L('The session has started. Join now.', 'بدأت الحصة. انضم الآن.'), at: { min: -11 }, read: false, link: '/learning/live/ls-1' },
    { id: 'n-o-2', type: 'teacher', teacherId: 't-math', title: L('Mr. Sami Haddad: let’s get you back on track', 'أ. سامي حداد: لنعُد معاً إلى المسار'), body: L('Four assignments are past their due date. I can extend one deadline if you message me today.', 'لديك أربعة واجبات تجاوزت موعدها. أستطيع تمديد موعد واحد إن راسلتني اليوم.'), at: { h: -6 }, read: false, link: '/teachers/feedback/fb-o-1' },
    { id: 'n-o-3', type: 'deadline', title: L('Overdue: Optimization problem set', 'متأخر: مسائل القيم القصوى'), body: L('Due yesterday. Submit as soon as you can.', 'كان موعده أمس. سلّمه في أقرب وقت.'), at: { h: -9 }, read: false, link: '/learning/assignment/asg-math-1' },
    { id: 'n-o-4', type: 'deadline', title: L('Due tomorrow: Python — your first program', 'يُسلَّم غداً: بايثون — برنامجك الأول'), body: L('One day left.', 'بقي يوم واحد.'), at: { h: -10 }, read: false, link: '/learning/assignment/asg-cs-1' },
    { id: 'n-o-5', type: 'teacher', teacherId: 't-chem', title: L('Ms. Rana Al-Khatib sent you feedback', 'أرسلت لك أ. رنا الخطيب ملاحظة'), body: L('Functional groups worksheet is 5 days late.', 'ورقة المجموعات الوظيفية متأخرة 5 أيام.'), at: { d: -1, t: '13:20' }, read: false, link: '/teachers/feedback/fb-o-2' },
    { id: 'n-o-6', type: 'deadline', title: L('Overdue: Literary analysis', 'متأخر: تحليل نص أدبي'), body: L('Due 2 days ago.', 'كان موعده قبل يومين.'), at: { d: -1, t: '08:00' }, read: false, link: '/learning/assignment/asg-ar-1' },
    { id: 'n-o-7', type: 'system', title: L('Your guardian was notified', 'تم إشعار وليّ أمرك'), body: L('A weekly summary with overdue work was sent to Khaled Mansour.', 'أُرسل ملخص أسبوعي يتضمن الواجبات المتأخرة إلى خالد منصور.'), at: { d: -2, t: '17:00' }, read: true, link: '/account/profile' },
    { id: 'n-o-8', type: 'deadline', title: L('Overdue: Circuit lab report', 'متأخر: تقرير مختبر الدارات'), body: L('Due 3 days ago.', 'كان موعده قبل 3 أيام.'), at: { d: -2, t: '08:00' }, read: true, link: '/learning/assignment/asg-phys-1' },
    { id: 'n-o-9', type: 'live', title: L('Missed session: Derivatives Recap', 'حصة فائتة: مراجعة المشتقات'), body: L('The recording is ready to watch.', 'التسجيل جاهز للمشاهدة.'), at: { d: -4, t: '18:10' }, read: true, link: '/learning/live/ls-5' },
  ];
  p.intensity = 0.55;
  p.streak = 0;
  p.idleDays = 6;
  return p;
}

function completedCoursePlan(): Plan {
  const p = activePlan();
  const ids = lessonIds('c-ar');
  const done = new Set(p.progress.lessons.filter((l) => l.status === 'completed').map((l) => l.id));
  const rest = ids.filter((id) => !done.has(id));
  p.progress.lessons = p.progress.lessons.filter((l) => !rest.includes(l.id));
  rest.forEach((id, i) => p.progress.lessons.push({ id, status: 'completed', at: { min: -(12 + (rest.length - 1 - i) * 22) } }));
  p.notifications.unshift({ id: 'n-c-1', type: 'certificate', title: L('Certificate earned: Arabic Literature & Rhetoric', 'حصلت على شهادة: الأدب العربي والبلاغة'), body: L('You completed the course. Your certificate is ready to download and share.', 'أتممت المادة. شهادتك جاهزة للتنزيل والمشاركة.'), at: { min: -10 }, read: false, link: '/progress/certificates/cert-ar' });
  return p;
}

function planFor(scenario: ScenarioId): Plan {
  switch (scenario) {
    case 'new':
      return newLearnerPlan();
    case 'high':
      return highPerformerPlan();
    case 'overdue':
      return overduePlan();
    case 'completed':
      return completedCoursePlan();
    default:
      return activePlan();
  }
}

/* ───────────── Builder ───────────── */

export function buildDb(scenario: ScenarioId, now = new Date()): Db {
  const plan = planFor(scenario);
  const at = (rel: Rel) => relIso(rel, now);
  const { progress } = plan;

  const db: Db = {
    meta: { version: DB_VERSION, scenario, seededAt: now.toISOString(), anchorDay: dayKey(now) },
    learner: { ...clone(learnerSeed), enrolledAt: at({ d: -460, t: '08:00' }), xp: 0, streakDays: 0 },
    teachers: Object.fromEntries(content.teachers.map((t) => [t.id, clone(t)])),
    classmates: clone(content.classmates),
    courses: {},
    courseOrder: content.courses.map((c) => c.id),
    lessons: {},
    assessments: {},
    exercises: Object.fromEntries(content.exercises.map((e) => [e.id, clone(e)])),
    attempts: {},
    assignments: {},
    sessions: {},
    events: content.events.map(({ starts, ends, ...e }) => ({ ...clone(e), startsAt: at(starts), endsAt: at(ends) })),
    feedback: plan.feedback.map((f) => ({ ...f, at: at(f.at) })).sort((a, b) => (a.at < b.at ? 1 : -1)),
    threads: content.threads
      .filter((t) => plan.keepThreads(t.id))
      .map((t) => ({ id: t.id, teacherId: t.teacherId, courseId: t.courseId, subject: t.subject, unread: t.unread, messages: t.messages.map((m) => ({ ...m, at: at(m.at) })) })),
    notifications: plan.notifications.map((n) => ({ ...n, at: at(n.at) })).sort((a, b) => (a.at < b.at ? 1 : -1)),
    certificates: Object.fromEntries(content.certificates.map((c) => [c.id, { ...clone(c), status: 'locked' as const, progressPercent: 0, requirements: (c.requirements ?? []).map((r) => ({ ...r, done: false })) }])),
    notes: [],
    sharedNotes: [],
    bookmarks: [],
    downloads: [],
    learningLog: [],
    xpEvents: [],
    activities: [],
    devices: (plan.keepSupport ? content.devices : content.devices.filter((d) => d.current)).map(({ lastActive, ...d }) => ({ ...d, lastActiveAt: d.current ? now.toISOString() : at(lastActive) })),
    tickets: plan.keepSupport
      ? content.tickets.map((t) => {
          const messages = t.messages.map((m) => ({ ...m, at: at(m.at) }));
          return { id: t.id, number: t.number, subject: t.subject, category: t.category, status: t.status, createdAt: at(t.created), updatedAt: messages[messages.length - 1]?.at ?? at(t.created), messages };
        })
      : [],
    faq: clone(content.faq),
    yara: {},
    security: { twoFactorEnabled: false, passwordChangedAt: at({ d: -96, t: '19:40' }) },
  };

  // Courses and lessons
  const lessonProgress = new Map(progress.lessons.map((l) => [l.id, l]));
  for (const seed of content.courses) {
    const enrol = progress.enrollment[seed.id] ?? { state: 'available' as const, assigned: false };
    let order = 0;
    const chapters = seed.chapters.map((ch) => {
      for (const ls of ch.lessons) {
        const p = lessonProgress.get(ls.id);
        const enrolled = enrol.state === 'enrolled';
        db.lessons[ls.id] = {
          id: ls.id,
          courseId: seed.id,
          chapterId: ch.id,
          order: ++order,
          title: ls.title,
          kind: ls.kind,
          durationSec: ls.durationSec,
          summary: ls.summary,
          points: ls.points,
          interactiveKey: ls.interactiveKey,
          xp: ls.xp ?? XP.lesson,
          downloadSizeMb: Math.max(6, Math.round((ls.durationSec / 60) * 3.4)),
          status: enrolled && p ? p.status : 'notStarted',
          positionSec: enrolled && p ? (p.status === 'completed' ? ls.durationSec : p.positionSec ?? Math.round(ls.durationSec * 0.4)) : 0,
          completedAt: enrolled && p?.status === 'completed' ? at(p.at) : undefined,
        };
      }
      return { id: ch.id, title: ch.title, assessmentId: ch.assessmentId, lessonIds: ch.lessons.map((l) => l.id) };
    });
    const { handsOn, chapters: _c, ...rest } = seed;
    void _c;
    db.courses[seed.id] = {
      ...clone(rest),
      chapters,
      enrollment: enrol.state,
      assigned: enrol.assigned,
      enrolledAt: enrol.state === 'enrolled' ? at(enrol.enrolled ?? { d: -70, t: '09:00' }) : undefined,
      requestedAt: enrol.state === 'pending' ? at(enrol.requested ?? { d: -2, t: '16:00' }) : undefined,
      handsOn: handsOn ? { ...clone(handsOn), doneStepIds: enrol.state === 'enrolled' ? progress.handsOnDone[seed.id] ?? [] : [] } : undefined,
    };
    // most recently touched lesson
    const touched = progress.lessons.filter((l) => db.lessons[l.id]?.courseId === seed.id).sort((a, b) => resolveRel(b.at, now).getTime() - resolveRel(a.at, now).getTime());
    const inProg = touched.find((l) => l.status === 'inProgress');
    db.courses[seed.id].lastLessonId = enrol.state === 'enrolled' ? (inProg ?? touched[0])?.id : undefined;
  }

  // Assessments
  const dates = new Map(progress.assessmentDates.map((d) => [d.id, d]));
  for (const seed of content.assessments) {
    const d = dates.get(seed.id);
    db.assessments[seed.id] = { ...clone(seed), dueAt: d?.due ? at(d.due) : undefined, scheduledAt: d?.scheduled ? at(d.scheduled) : undefined };
  }

  // Mock exams: one per course with a large enough question bank, drawn from its quizzes and exercises.
  for (const course of content.courses) {
    const mock = buildMockExam(course.id, db);
    if (mock) db.assessments[mock.id] = mock;
  }
  for (const m of mockHistory[scenario] ?? []) {
    if (db.assessments[m.refId]) progress.attempts.push({ id: m.id, kind: 'assessment', refId: m.refId, at: m.at, durationMin: m.durationMin, wrongQuestionIds: spread(db.assessments[m.refId].questions.map((q) => q.id), m.wrong, m.id + scenario) });
  }

  // Attempts (answers are generated, scores are computed by the app's own scoring)
  for (const a of progress.attempts) {
    const ref = a.kind === 'assessment' ? db.assessments[a.refId] : db.exercises[a.refId];
    if (!ref || db.courses[ref.courseId]?.enrollment !== 'enrolled') continue;
    const wrong = new Set(a.wrongQuestionIds);
    const answers = Object.fromEntries(ref.questions.map((q) => [q.id, wrong.has(q.id) ? wrongAnswer(q) : correctAnswer(q)]));
    const score = scoreQuestions(ref.questions, answers);
    const submitted = resolveRel(a.at, now);
    const attempt: Attempt = {
      id: a.id,
      kind: a.kind,
      refId: a.refId,
      status: 'submitted',
      startedAt: new Date(submitted.getTime() - a.durationMin * MIN).toISOString(),
      submittedAt: submitted.toISOString(),
      answers,
      flagged: [],
      currentIndex: ref.questions.length - 1,
      ...score,
      passed: a.kind === 'assessment' ? score.scorePercent >= (db.assessments[a.refId].passPercent ?? 60) : true,
    };
    db.attempts[a.id] = attempt;
  }

  // Assignments (only those in the plan exist for this learner)
  for (const row of progress.assignments) {
    const seed = content.assignments.find((x) => x.id === row.id);
    if (!seed || db.courses[seed.courseId]?.enrollment !== 'enrolled') continue;
    const fbExists = row.grade?.feedbackId && db.feedback.some((f) => f.id === row.grade!.feedbackId);
    db.assignments[row.id] = {
      ...clone(seed),
      assignedAt: at(row.assigned),
      dueAt: at(row.due),
      submissions: row.submission ? [{ id: `${row.id}-s1`, at: at(row.submission.at), text: row.submission.text, files: row.submission.files ?? [], link: row.submission.link, late: !!row.submission.late }] : [],
      grade: row.grade ? { score: row.grade.score, gradedAt: at(row.grade.at), feedbackId: fbExists ? row.grade.feedbackId : undefined } : undefined,
    };
  }
  // Feedback that points at records this learner does not have is dropped.
  db.feedback = db.feedback.filter((f) => {
    if (!f.ref) return true;
    if (f.ref.type === 'assignment') return !!db.assignments[f.ref.id];
    if (f.ref.type === 'assessment') return !!db.assessments[f.ref.id];
    if (f.ref.type === 'session') return plan.sessions.some((s) => s.id === f.ref!.id);
    return true;
  });
  db.feedback.forEach((f) => {
    if (f.threadId && !db.threads.some((t) => t.id === f.threadId)) f.threadId = undefined;
  });

  // Live sessions
  for (const { starts, attendance, recording, ...s } of plan.sessions) {
    const relMin = starts.d == null && starts.t == null ? (starts.h ?? 0) * 60 + (starts.min ?? 0) : undefined;
    db.sessions[s.id] = {
      ...clone(s),
      startsAt: at(starts),
      relMin,
      attendance: attendance ? { ...attendance } : undefined,
      recording: recording ? { durationSec: recording.durationSec, positionSec: recording.positionSec ?? 0, watched: !!recording.watched } : undefined,
    };
  }

  // Library
  if (plan.keepLibrary) {
    const completed = (id?: ID) => !id || db.lessons[id]?.status !== 'notStarted';
    db.notes = content.notes.filter((n) => completed(n.lessonId)).map(({ at: when, sharedWith, ...n }) => ({ ...n, createdAt: at(when), updatedAt: at(when), sharedWith: sharedWith ?? [] }));
    db.sharedNotes = content.sharedNotes.map(({ at: when, ...n }) => ({ ...n, at: at(when) }));
    db.bookmarks = content.bookmarks.filter((b) => db.lessons[b.lessonId]).map((b) => ({ id: b.id, lessonId: b.lessonId, courseId: db.lessons[b.lessonId].courseId, createdAt: at(b.at) }));
    db.downloads = progress.downloads.filter((d) => db.lessons[d.lessonId]).map((d, i) => ({ id: `dl-${i + 1}`, lessonId: d.lessonId, sizeMb: db.lessons[d.lessonId].downloadSizeMb, at: at(d.at) }));
  }

  // Course completion dates come from the records, not from "now".
  for (const course of Object.values(db.courses)) {
    if (course.enrollment !== 'enrolled' || !isCourseComplete(db, course)) continue;
    const stamps = lessonsOf(db, course.id).map((l) => l.completedAt!).concat(
      Object.values(db.attempts).filter((a) => a.passed && db.assessments[a.refId]?.courseId === course.id).map((a) => a.submittedAt!),
    );
    course.completedAt = stamps.sort().pop();
  }

  finalize(db, plan, now);

  if (scenario === 'exam') startSeededAttempt(db, now);
  return db;
}

/** Pick `count` ids pseudo-randomly (stable per seed), so seeded mistakes fall unevenly across units like real ones. */
function spread(ids: ID[], count: number, seed: string): ID[] {
  const rand = prng(hash(seed));
  return ids
    .map((id) => ({ id, r: rand() }))
    .sort((x, y) => x.r - y.r)
    .slice(0, Math.min(count, ids.length))
    .map((x) => x.id);
}

const subjectName: Record<string, LText> = {
  math: L('Mathematics', 'الرياضيات'),
  physics: L('Physics', 'الفيزياء'),
  chemistry: L('Chemistry', 'الكيمياء'),
  biology: L('Biology', 'الأحياء'),
  english: L('English', 'اللغة الإنجليزية'),
  arabic: L('Arabic', 'اللغة العربية'),
  cs: L('Computer Science', 'علوم الحاسوب'),
};

/** Seeded practice history per scenario: how many answers were wrong in each past mock sitting. */
const mockHistory: Partial<Record<ScenarioId, { id: ID; refId: ID; at: Rel; durationMin: number; wrong: number }[]>> = {
  active: [{ id: 'at-mock-1', refId: 'mock-math', at: { d: -9, t: '17:40' }, durationMin: 16, wrong: 5 }],
  exam: [{ id: 'at-mock-1', refId: 'mock-math', at: { d: -9, t: '17:40' }, durationMin: 16, wrong: 5 }],
  completed: [{ id: 'at-mock-1', refId: 'mock-math', at: { d: -9, t: '17:40' }, durationMin: 16, wrong: 5 }],
  overdue: [{ id: 'at-mock-1', refId: 'mock-math', at: { d: -15, t: '20:10' }, durationMin: 11, wrong: 8 }],
  high: [
    { id: 'at-mock-1', refId: 'mock-math', at: { d: -12, t: '17:00' }, durationMin: 17, wrong: 2 },
    { id: 'at-mock-2', refId: 'mock-math', at: { d: -4, t: '17:10' }, durationMin: 15, wrong: 1 },
    { id: 'at-mock-3', refId: 'mock-phys', at: { d: -6, t: '18:30' }, durationMin: 16, wrong: 2 },
  ],
};

/**
 * A mock exam is assembled from the course's own question bank (unit quizzes + practice sets),
 * balanced across units, under exam conditions. It never counts toward the grade.
 */
function buildMockExam(courseId: ID, db: Db): Db['assessments'][string] | undefined {
  const course = db.courses[courseId];
  const sources = content.assessments.filter((a) => a.courseId === courseId);
  const practice = content.exercises.filter((e) => e.courseId === courseId);
  const pool = [
    ...sources.flatMap((a) => a.questions.map((q) => ({ q, unitId: a.chapterId }))),
    ...practice.flatMap((e) => e.questions.map((q) => ({ q, unitId: undefined as ID | undefined }))),
  ];
  if (!course || pool.length < 8) return undefined;

  // deterministic shuffle, then round-robin over units so every unit is represented
  const rand = prng(hash(courseId));
  const shuffled = pool.map((x) => ({ x, r: rand() })).sort((a, b) => a.r - b.r).map((o) => o.x);
  const byUnit = new Map<string, typeof shuffled>();
  for (const item of shuffled) byUnit.set(item.unitId ?? '', [...(byUnit.get(item.unitId ?? '') ?? []), item]);
  const size = Math.min(15, pool.length);
  const picked: typeof shuffled = [];
  while (picked.length < size) {
    for (const list of byUnit.values()) {
      const next = list.shift();
      if (next && picked.length < size) picked.push(next);
    }
  }
  const unitOrder = (u?: ID) => (u ? course.chapters.findIndex((c) => c.id === u) : 99);
  picked.sort((a, b) => unitOrder(a.unitId) - unitOrder(b.unitId));

  const suffix = courseId.replace(/^c-/, '');
  const id = `mock-${suffix}`;
  const subject = subjectName[course.subject];
  const minutes = Math.max(10, Math.round((size * 75) / 300) * 5);
  return {
    id,
    courseId,
    kind: 'mock',
    title: subject ? L(`${subject.en} Mock Exam`, `امتحان تجريبي في ${subject.ar}`) : L(`Mock Exam: ${course.title.en}`, `امتحان تجريبي: ${course.title.ar}`),
    description: L(
      `A full practice paper for ${course.title.en}: ${size} questions drawn from every unit, under real exam conditions.`,
      `ورقة تدريبية كاملة لمادة ${course.title.ar}: ${size} سؤالاً من جميع الوحدات وفي ظروف الامتحان الحقيقي.`,
    ),
    instructions: [
      L('Sit the mock in one go, without your notes, as you would in the real exam.', 'أدِّ الامتحان دفعة واحدة ومن دون ملاحظاتك، كما في الامتحان الحقيقي.'),
      L('The timer starts when you begin and cannot be paused.', 'يبدأ المؤقّت عند البدء ولا يمكن إيقافه.'),
      L('Your result is for practice only and does not affect your grades.', 'نتيجتك للتدريب فقط ولا تؤثر في علاماتك.'),
      L('You can repeat the mock as many times as you like and review every answer afterwards.', 'يمكنك إعادة الامتحان التجريبي متى شئت ومراجعة كل إجابة بعده.'),
    ],
    timeLimitSec: minutes * 60,
    passPercent: 60,
    maxAttempts: 99,
    xp: 30,
    questions: picked.map(({ q, unitId }, i) => ({ ...clone(q), id: `${id}-q${i + 1}`, unitId })),
  };
}

/** "Learner currently taking an examination": a timed quiz that is under way with three answers saved. */
function startSeededAttempt(db: Db, now: Date) {
  const a = db.assessments['as-math-3'];
  if (!a) return;
  const started = new Date(now.getTime() - 4 * MIN);
  const answered = a.questions.slice(0, 3);
  db.attempts['at-live'] = {
    id: 'at-live',
    kind: 'assessment',
    refId: a.id,
    status: 'inProgress',
    startedAt: started.toISOString(),
    expiresAt: new Date(started.getTime() + a.timeLimitSec * 1000).toISOString(),
    answers: Object.fromEntries(answered.map((q) => [q.id, correctAnswer(q)])),
    flagged: a.questions[4] ? [a.questions[4].id] : [],
    currentIndex: 3,
  };
}

/* ───────────── Derived history: XP, activity, study time ───────────── */

function finalize(db: Db, plan: Plan, now: Date) {
  const xp: XpEvent[] = [];
  const acts: Activity[] = [];
  let n = 0;
  const addXp = (at: string, amount: number, reason: XpEvent['reason'], label: LText, link?: string) => xp.push({ id: `xp-${++n}`, at, amount, reason, label, link });
  const addAct = (a: Omit<Activity, 'id'>) => acts.push({ id: `act-${++n}`, ...a });

  for (const l of Object.values(db.lessons)) {
    if (l.status !== 'completed' || !l.completedAt) continue;
    addXp(l.completedAt, l.xp, 'lesson', l.title, `/learning/lesson/${l.id}`);
    addAct({ type: 'lessonCompleted', at: l.completedAt, title: l.title, subtitle: db.courses[l.courseId].title, xp: l.xp, link: `/learning/lesson/${l.id}` });
  }
  const rewarded = new Set<ID>();
  for (const a of Object.values(db.attempts).sort((x, y) => ((x.submittedAt ?? '') < (y.submittedAt ?? '') ? -1 : 1))) {
    if (a.status !== 'submitted') continue;
    const ref = a.kind === 'assessment' ? db.assessments[a.refId] : db.exercises[a.refId];
    const first = !rewarded.has(a.refId) && (a.kind === 'exercise' || a.passed);
    if (first) {
      rewarded.add(a.refId);
      a.xpEarned = ref.xp;
      addXp(a.submittedAt!, ref.xp, a.kind, ref.title, `/learning/attempt/${a.id}`);
    } else a.xpEarned = 0;
    addAct({
      type: a.kind === 'exercise' ? 'exerciseCompleted' : a.passed ? 'assessmentPassed' : 'assessmentFailed',
      at: a.submittedAt!,
      title: ref.title,
      subtitle: L(`Score ${a.scorePercent}%`, `النتيجة ${a.scorePercent}%`),
      xp: a.xpEarned || undefined,
      link: `/learning/attempt/${a.id}`,
    });
  }
  for (const a of Object.values(db.assignments)) {
    const first = a.submissions[0];
    if (first) {
      addXp(first.at, a.xp, 'assignment', a.title, `/learning/assignment/${a.id}`);
      addAct({ type: 'assignmentSubmitted', at: first.at, title: a.title, subtitle: db.courses[a.courseId].title, xp: a.xp, link: `/learning/assignment/${a.id}` });
    }
    if (a.grade) addAct({ type: 'assignmentGraded', at: a.grade.gradedAt, title: a.title, subtitle: L(`Grade ${a.grade.score}/${a.maxScore}`, `العلامة ${a.grade.score}/${a.maxScore}`), link: `/learning/assignment/${a.id}` });
  }
  for (const s of Object.values(db.sessions)) {
    if (s.status !== 'ended' || !s.attendance || s.attendance.status === 'absent') continue;
    const end = new Date(new Date(s.startsAt).getTime() + s.durationMin * MIN).toISOString();
    addXp(end, XP.session, 'attendance', s.title, `/learning/live/${s.id}`);
    addAct({ type: 'sessionAttended', at: end, title: s.title, subtitle: db.courses[s.courseId].title, xp: XP.session, link: `/learning/live/${s.id}` });
  }
  for (const c of Object.values(db.courses)) {
    if (!c.completedAt) continue;
    addXp(c.completedAt, XP.courseComplete, 'course', c.title, `/learning/course/${c.id}`);
    addAct({ type: 'courseCompleted', at: c.completedAt, title: c.title, xp: XP.courseComplete, link: `/learning/course/${c.id}` });
  }

  db.learningLog = studyLog(db, plan, now);
  db.xpEvents = xp;
  syncDerived(db, now);

  for (const cert of Object.values(db.certificates)) {
    if (cert.status !== 'earned' || !cert.issuedAt) continue;
    addXp(cert.issuedAt, XP.certificate, 'certificate', cert.title, `/progress/certificates/${cert.id}`);
    addAct({ type: 'certificateEarned', at: cert.issuedAt, title: cert.title, xp: XP.certificate, link: `/progress/certificates/${cert.id}` });
  }
  if (plan.streak >= 7) addXp(relIso({ d: -1, t: '20:00' }, now), XP.streak, 'streak', L('7-day learning streak', 'سلسلة تعلّم 7 أيام'));
  if (plan.streak >= 21) addXp(relIso({ d: -1, t: '20:01' }, now), XP.streak, 'streak', L('21-day learning streak', 'سلسلة تعلّم 21 يوماً'));

  db.xpEvents = xp.sort((a, b) => (a.at < b.at ? 1 : -1));
  db.activities = acts.sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 60);
  syncDerived(db, now);
}

/** 120 days of plausible study time: weekday rhythm + the minutes of every lesson actually completed. */
function studyLog(db: Db, plan: Plan, now: Date): LearningDay[] {
  const rand = prng(20261203 + plan.intensity * 100);
  const minutes = new Map<string, number>();
  const days = 120;
  if (plan.intensity > 0) {
    for (let i = days - 1; i >= 0; i--) {
      const date = addDays(now, -i);
      const weekday = date.getDay();
      const weekend = weekday === 5 || weekday === 6;
      const r = rand();
      const skip = r < (weekend ? 0.45 : 0.16);
      const base = (weekend ? 22 : 38) * plan.intensity * (0.55 + rand() * 0.95);
      minutes.set(dayKey(date), skip ? 0 : Math.round(base));
    }
  }
  for (const l of Object.values(db.lessons)) {
    if (!l.completedAt) continue;
    const k = dayKey(l.completedAt);
    minutes.set(k, Math.max(minutes.get(k) ?? 0, Math.round(l.durationSec / 60) + 6));
  }
  // shape the tail: an unbroken streak of N days, or N idle days
  for (let i = 0; i < Math.max(plan.streak, plan.idleDays) + 1; i++) {
    const k = dayKey(addDays(now, -i));
    if (plan.idleDays) {
      if (i < plan.idleDays) minutes.set(k, 0);
    } else if (plan.streak) {
      if (i < plan.streak) minutes.set(k, Math.max(minutes.get(k) ?? 0, i === 0 ? 14 : 24 + ((i * 7) % 19)));
      else if (i === plan.streak) minutes.set(k, 0);
    }
  }
  return [...minutes.entries()].map(([date, m]) => ({ date, minutes: m })).sort((a, b) => (a.date < b.date ? -1 : 1));
}

export { hasPassed };
