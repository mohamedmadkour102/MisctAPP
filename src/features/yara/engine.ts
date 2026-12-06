/**
 * YARA reply simulation. No model is called: replies are composed from the learner's own data and
 * the lesson being watched, which is what makes the assistant feel aware of context in the demo.
 * The real app swaps this for POST /learner/yara/chat.
 */
import { assignmentStatus, averageAssessmentScore, continueLearning, courseGrade, enrolledCourses, gradeRows, openTasks, overallStats, sessionsSorted } from '@/data/derive';
import type { Db, ID, Lang } from '@/data/types';
import { makeFmt, pickL, translate } from '@/i18n';
import { useSettings } from '@/state/settings';

export interface YaraReply {
  text: string;
  suggestions: string[];
}

const has = (q: string, words: string[]) => words.some((w) => q.includes(w));

export function yaraSuggestions(lang: Lang, lessonId?: ID): string[] {
  const t = (k: string) => translate(lang, k);
  return lessonId ? [t('yara.s.summarize'), t('yara.s.explain'), t('yara.s.quiz'), t('yara.s.example')] : [t('yara.s.today'), t('yara.s.deadlines'), t('yara.s.grades'), t('yara.s.nextClass')];
}

export function yaraReply(db: Db, lang: Lang, question: string, lessonId?: ID): YaraReply {
  const s = useSettings.getState();
  const t = (k: string, p?: Record<string, string | number>) => translate(lang, k, p);
  const fmt = makeFmt(lang, { timezone: s.timezone, dateFormat: s.dateFormat, hour12: s.hour12 }, t);
  const L = (x: Parameters<typeof pickL>[0]) => pickL(x, lang);
  const q = question.toLowerCase();
  const bullets = (items: string[]) => items.map((x) => `• ${x}`).join('\n');
  const suggestions = yaraSuggestions(lang, lessonId);

  const lesson = lessonId ? db.lessons[lessonId] : undefined;
  if (lesson) {
    const points = lesson.points.map(L);
    if (has(q, ['summar', 'recap', 'لخ', 'ملخص', 'خلاصة'])) return { text: `${t('yara.r.summaryIntro', { title: L(lesson.title) })}\n${bullets(points)}`, suggestions };
    if (has(q, ['quiz', 'test me', 'question', 'اختبر', 'سؤال', 'اسأل'])) {
      const i = question.length % points.length;
      return { text: `${t('yara.r.quizIntro')}\n\n${t('yara.r.quizPrompt', { n: i + 1 })}\n\n${t('yara.r.quizHint', { hint: points[i] })}`, suggestions };
    }
    if (has(q, ['example', 'مثال', 'تطبيق'])) return { text: `${t('yara.r.exampleIntro')}\n${points[Math.min(1, points.length - 1)]}\n\n${t('yara.r.exampleTip')}`, suggestions };
    if (has(q, ['explain', 'why', 'how', 'what', 'اشرح', 'لماذا', 'كيف', 'ما ', 'ماذا'])) {
      // pick the point that shares the most words with the question
      const words = q.split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 3);
      const scored = points.map((p, i) => ({ i, n: words.filter((w) => p.toLowerCase().includes(w)).length })).sort((a, b) => b.n - a.n);
      const best = points[scored[0]?.n ? scored[0].i : 0];
      return { text: `${t('yara.r.explainIntro')}\n${best}\n\n${L(lesson.summary)}`, suggestions };
    }
    return { text: `${t('yara.r.lessonDefault', { title: L(lesson.title) })}\n${L(lesson.summary)}`, suggestions };
  }

  const tasks = openTasks(db);
  const taskLine = (x: (typeof tasks)[number]) => `${L(x.title)} — ${x.overdue ? t('yara.r.overdue') : fmt.when(x.dueAt)}`;

  if (has(q, ['today', 'plan', 'should i', 'what now', 'اليوم', 'خطة', 'ماذا أفعل', 'أبدأ'])) {
    const parts: string[] = [];
    const live = sessionsSorted(db).find((x) => x.status === 'live');
    if (live) parts.push(t('yara.r.planLive', { title: L(live.title) }));
    const overdue = tasks.filter((x) => x.overdue);
    if (overdue.length) parts.push(t('yara.r.planOverdue', { title: L(overdue[0].title) }));
    const soon = tasks.find((x) => !x.overdue);
    if (soon) parts.push(t('yara.r.planDue', { title: L(soon.title), when: fmt.when(soon.dueAt) }));
    const cont = continueLearning(db);
    if (cont) parts.push(t('yara.r.planLesson', { lesson: L(cont.lesson.title), course: L(cont.course.title) }));
    return { text: parts.length ? `${t('yara.r.planIntro')}\n${parts.map((p, i) => `${i + 1}. ${p}`).join('\n')}` : t('yara.r.planEmpty'), suggestions };
  }
  if (has(q, ['deadline', 'due', 'assignment', 'homework', 'واجب', 'تسليم', 'موعد', 'مهام'])) {
    if (!tasks.length) return { text: t('yara.r.noTasks'), suggestions };
    return { text: `${t('yara.r.tasksIntro', { n: tasks.length })}\n${bullets(tasks.slice(0, 5).map(taskLine))}`, suggestions };
  }
  if (has(q, ['grade', 'score', 'mark', 'average', 'علام', 'درج', 'معدل', 'نتيج'])) {
    const avg = averageAssessmentScore(db);
    if (avg == null) return { text: t('yara.r.noGrades'), suggestions };
    const rows = gradeRows(db);
    const grades = enrolledCourses(db).map((c) => ({ c, g: courseGrade(db, c.id, rows) })).filter((x) => x.g.percent != null).sort((a, b) => a.g.percent! - b.g.percent!);
    const weakest = grades[0];
    const strongest = grades[grades.length - 1];
    return { text: [t('yara.r.gradesAvg', { n: avg }), strongest && t('yara.r.gradesBest', { course: L(strongest.c.title), n: strongest.g.percent! }), weakest && weakest !== strongest && t('yara.r.gradesWeak', { course: L(weakest.c.title), n: weakest.g.percent! })].filter(Boolean).join('\n'), suggestions };
  }
  if (has(q, ['class', 'live', 'session', 'حصة', 'حصص', 'مباشر'])) {
    const list = sessionsSorted(db).filter((x) => x.status === 'live' || x.status === 'upcoming');
    if (!list.length) return { text: t('yara.r.noSessions'), suggestions };
    return { text: `${t('yara.r.sessionsIntro')}\n${bullets(list.slice(0, 3).map((x) => `${L(x.title)} — ${x.status === 'live' ? t('common.status.session.live') : fmt.when(x.startsAt)}`))}`, suggestions };
  }
  if (has(q, ['progress', 'xp', 'streak', 'rank', 'تقد', 'نقاط', 'ترتيب', 'سلسلة'])) {
    const o = overallStats(db);
    return { text: t('yara.r.progress', { percent: o.progressPercent, done: o.coursesCompleted, total: o.coursesTotal, xp: fmt.num(db.learner.xp), streak: o.streak }), suggestions };
  }
  if (has(q, ['late', 'overdue', 'متأخر'])) {
    const late = Object.values(db.assignments).filter((a) => assignmentStatus(a) === 'overdue');
    return { text: late.length ? `${t('yara.r.lateIntro', { n: late.length })}\n${bullets(late.map((a) => L(a.title)))}` : t('yara.r.noLate'), suggestions };
  }
  return { text: t('yara.r.default'), suggestions };
}
