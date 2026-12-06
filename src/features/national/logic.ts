/**
 * Pure rules of the module: scoring, mastery, knowledge gaps, the practice plan, the recommended
 * next step and university guidance. Seeded history and live attempts go through the same functions.
 */
import type { ID, ISO, LText } from '@/data/types';
import { hash, prng } from '@/lib/ids';
import {
  DIAGNOSTIC_ID,
  chapterById,
  examById,
  exams,
  majors,
  questionById,
  questionsByChapter,
  referenceByChapter,
  subjectIds,
  type MasteryRow,
  type NAttempt,
  type NExam,
  type NMajor,
  type NMode,
  type NProfile,
  type NResult,
  type NSubjectId,
  type RefProgress,
  type Track,
} from './data';

export const GAP_THRESHOLD = 60;
export const STRONG_THRESHOLD = 80;
export const GUIDANCE_MIN_ATTEMPTS = 2;
export const PRACTICE_SIZE = 5;
export const CHALLENGE_SIZE = 5;
export const CHALLENGE_SECONDS = 180;
/** How much each kind of work counts toward mastery. */
export const MODE_WEIGHT: Record<NMode, number> = { exam: 1, practice: 0.8, challenge: 0.5 };

export type Level = 'strong' | 'developing' | 'weak';
export const levelOf = (percent: number): Level => (percent >= STRONG_THRESHOLD ? 'strong' : percent >= GAP_THRESHOLD ? 'developing' : 'weak');

/* ───────────── Scoring ───────────── */

export interface Score {
  results: Record<ID, boolean>;
  correct: number;
  total: number;
  answered: number;
  percent: number;
  byChapter: MasteryRow[];
  byStandard: MasteryRow[];
}

const weakestFirst = (a: MasteryRow, b: MasteryRow) => a.percent - b.percent || b.total - a.total;

/** The single scoring routine — used for seeded history, exams, practice and challenges alike. */
export function scoreAnswers(questionIds: ID[], answers: Record<ID, number>): Score {
  const results: Record<ID, boolean> = {};
  const chapters = new Map<ID, MasteryRow>();
  const standards = new Map<ID, MasteryRow>();
  let correct = 0;
  let answered = 0;
  const bump = (map: Map<ID, MasteryRow>, id: ID, ok: boolean) => {
    const row = map.get(id) ?? { id, correct: 0, total: 0, percent: 0 };
    row.total += 1;
    if (ok) row.correct += 1;
    map.set(id, row);
  };
  for (const id of questionIds) {
    const question = questionById[id];
    if (!question) continue;
    const given = answers[id];
    if (given != null) answered += 1;
    const ok = given === question.answer;
    results[id] = ok;
    if (ok) correct += 1;
    bump(chapters, question.chapterId, ok);
    bump(standards, question.standardId, ok);
  }
  const finish = (map: Map<ID, MasteryRow>) => [...map.values()].map((r) => ({ ...r, percent: Math.round((r.correct / r.total) * 100) })).sort(weakestFirst);
  const total = questionIds.length;
  return { results, correct, total, answered, percent: total ? Math.round((correct / total) * 100) : 0, byChapter: finish(chapters), byStandard: finish(standards) };
}

/** Turns an attempt in progress into a submitted one with its full result. */
export function finalizeAttempt(a: NAttempt, submittedAt: ISO, auto = false): NAttempt {
  const score = scoreAnswers(a.questionIds, a.answers);
  const exam = a.mode === 'exam' && a.examId ? examById[a.examId] : undefined;
  const passMark = exam?.passMark ?? GAP_THRESHOLD;
  const passed = score.percent >= passMark;
  const started = new Date(a.startedAt).getTime();
  const limit = a.deadline ? new Date(a.deadline).getTime() - started : Infinity;
  const durationSec = Math.max(1, Math.round(Math.min(new Date(submittedAt).getTime() - started, limit) / 1000));
  const xp = a.mode === 'exam' ? (passed ? (exam?.xp ?? 40) : Math.round((exam?.xp ?? 40) / 4)) : a.mode === 'practice' ? 10 + 3 * score.correct : 5 + 4 * score.correct;
  const result: NResult = { ...score, passMark, passed, durationSec, hintsUsed: a.hints.length, xp };
  return { ...a, status: 'submitted', submittedAt, autoSubmitted: auto || undefined, pinned: undefined, result };
}

/* ───────────── Attempt lists ───────────── */

/** Display title of any piece of work: the exam, "Practice: chapter" or "Challenge: exam". */
export function attemptTitle(a: Pick<NAttempt, 'mode' | 'examId' | 'chapterId'>): LText {
  if (a.mode === 'practice') {
    const c = chapterById[a.chapterId ?? ''];
    return { en: `Practice: ${c?.title.en ?? ''}`, ar: `تدريب: ${c?.title.ar ?? ''}` };
  }
  const e = examById[a.examId ?? ''];
  if (a.mode === 'challenge') return { en: `Challenge: ${e?.title.en ?? ''}`, ar: `تحدٍّ: ${e?.title.ar ?? ''}` };
  return e?.title ?? { en: '', ar: '' };
}

/** Submitted work of every mode, oldest first. */
export function submittedOf(attempts: Record<ID, NAttempt>): NAttempt[] {
  return Object.values(attempts)
    .filter((a) => a.status === 'submitted' && a.result && a.submittedAt)
    .sort((x, y) => (x.submittedAt! < y.submittedAt! ? -1 : 1));
}

export const answeredCount = (a: NAttempt) => a.questionIds.reduce((n, id) => n + (a.answers[id] != null ? 1 : 0), 0);

export interface ExamStatus {
  exam: NExam;
  /** Newest first. */
  submitted: NAttempt[];
  inProgress?: NAttempt;
  best?: number;
  attemptsLeft: number;
}
export function examStatus(attempts: Record<ID, NAttempt>, exam: NExam): ExamStatus {
  const mine = Object.values(attempts).filter((a) => a.mode === 'exam' && a.examId === exam.id);
  const submitted = mine.filter((a) => a.status === 'submitted' && a.result).sort((x, y) => (x.submittedAt! < y.submittedAt! ? 1 : -1));
  const inProgress = mine.find((a) => a.status === 'inProgress');
  return {
    exam,
    submitted,
    inProgress,
    best: submitted.length ? Math.max(...submitted.map((a) => a.result!.percent)) : undefined,
    attemptsLeft: Math.max(0, exam.maxAttempts - submitted.length - (inProgress ? 1 : 0)),
  };
}

export const examsForTrack = (track: Track) => exams.filter((e) => e.tracks.includes(track));

/* ───────────── Mastery ───────────── */

interface Tally {
  score: number;
  weight: number;
  seen: number;
}
export interface MasteryEntry {
  percent: number;
  seen: number;
}
export interface Mastery {
  chapters: Record<ID, MasteryEntry>;
  subjects: Partial<Record<NSubjectId, MasteryEntry>>;
  /** Overall mastery across every chapter worked on; absent before any work is submitted. */
  average?: number;
}

function tally(list: NAttempt[]): { chapters: Record<ID, Tally>; subjects: Record<string, Tally> } {
  const chapters: Record<ID, Tally> = {};
  const subjects: Record<string, Tally> = {};
  const add = (map: Record<string, Tally>, key: string, w: number, ok: boolean) => {
    const t = (map[key] ??= { score: 0, weight: 0, seen: 0 });
    t.weight += w;
    t.seen += 1;
    if (ok) t.score += w;
  };
  for (const a of list) {
    if (!a.result) continue;
    const w = MODE_WEIGHT[a.mode];
    for (const id of a.questionIds) {
      const question = questionById[id];
      if (!question) continue;
      const ok = !!a.result.results[id];
      add(chapters, question.chapterId, w, ok);
      add(subjects, question.subjectId, w, ok);
    }
  }
  return { chapters, subjects };
}
const pct = (t: Tally) => Math.round((t.score / t.weight) * 100);

/** A subject seen in only a few questions is pulled toward the learner's overall level by this much evidence. */
const PRIOR_WEIGHT = 3;

/**
 * Mastery over a set of submitted attempts. Practice and challenges count with their own weight.
 * Chapter figures are the plain weighted ratio. Subject figures (used for guidance) are steadied
 * with a small prior so that two lucky answers do not read as 100% mastery of a subject.
 */
export function computeMastery(list: NAttempt[]): Mastery {
  const t = tally(list);
  const chapters: Record<ID, MasteryEntry> = {};
  for (const [id, row] of Object.entries(t.chapters)) chapters[id] = { percent: pct(row), seen: row.seen };
  const all = Object.values(t.subjects).reduce((n, row) => ({ score: n.score + row.score, weight: n.weight + row.weight }), { score: 0, weight: 0 });
  const overall = all.weight ? all.score / all.weight : 0;
  const subjects: Partial<Record<NSubjectId, MasteryEntry>> = {};
  for (const id of subjectIds) {
    const row = t.subjects[id];
    if (row) subjects[id] = { percent: Math.round(((row.score + PRIOR_WEIGHT * overall) / (row.weight + PRIOR_WEIGHT)) * 100), seen: row.seen };
  }
  return { chapters, subjects, average: all.weight ? Math.round(overall * 100) : undefined };
}

/* ───────────── Knowledge gaps ───────────── */

export interface Gap {
  chapterId: ID;
  subjectId: NSubjectId;
  percent: number;
  seen: number;
  /** Change in percentage points since the previous piece of work on this chapter; null when there is none. */
  trend: number | null;
}

const touches = (a: NAttempt, chapterId: ID) => a.questionIds.some((id) => questionById[id]?.chapterId === chapterId);

export function computeGaps(submitted: NAttempt[], mastery: Mastery): Gap[] {
  return Object.entries(mastery.chapters)
    .filter(([, m]) => m.percent < GAP_THRESHOLD)
    .map(([chapterId, m]) => {
      const lastIndex = submitted.map((a) => touches(a, chapterId)).lastIndexOf(true);
      const before = computeMastery(submitted.filter((_, i) => i !== lastIndex)).chapters[chapterId];
      return { chapterId, subjectId: chapterById[chapterId].subjectId, percent: m.percent, seen: m.seen, trend: before ? m.percent - before.percent : null };
    })
    .sort((a, b) => a.percent - b.percent || b.seen - a.seen);
}

/* ───────────── Practice plan ───────────── */

export interface PlanStep {
  id: string;
  kind: 'read' | 'practice' | 'exam';
  chapterId?: ID;
  refId?: ID;
  examId?: ID;
  /** exam steps: the learner has already sat this exam. */
  retake?: boolean;
  done: boolean;
  link: string;
}

const PLAN_CHAPTERS = 3;

/**
 * The plan is driven by exam evidence only: a chapter stays in it until an exam shows it is secure.
 * Reading and practising tick steps off; retaking the exam is what closes the chapter.
 */
export function buildPlan(submitted: NAttempt[], attempts: Record<ID, NAttempt>, refs: Record<ID, RefProgress>, track: Track): PlanStep[] {
  const examWork = submitted.filter((a) => a.mode === 'exam');
  const evidence = computeMastery(examWork).chapters;
  const targets = Object.entries(evidence)
    .filter(([, m]) => m.percent < GAP_THRESHOLD)
    // Chapters with solid evidence (three or more questions) come before those seen once or twice.
    .sort((a, b) => Number(a[1].seen < 3) - Number(b[1].seen < 3) || a[1].percent - b[1].percent || b[1].seen - a[1].seen)
    .slice(0, PLAN_CHAPTERS)
    .map(([id]) => id);

  const steps: PlanStep[] = [];
  const examSteps: PlanStep[] = [];
  for (const chapterId of targets) {
    const ref = referenceByChapter[chapterId];
    if (ref) steps.push({ id: `read:${ref.id}`, kind: 'read', chapterId, refId: ref.id, done: !!refs[ref.id]?.read, link: `/national/references/${ref.id}` });
    const lastExamAt = examWork.filter((a) => touches(a, chapterId)).reduce((max, a) => (a.submittedAt! > max ? a.submittedAt! : max), '');
    const practised = submitted.some((a) => a.mode === 'practice' && a.chapterId === chapterId && a.submittedAt! > lastExamAt);
    steps.push({ id: `practice:${chapterId}`, kind: 'practice', chapterId, done: practised, link: `/national/practice/${chapterId}` });

    const candidates = examsForTrack(track)
      .filter((e) => e.questionIds.some((id) => questionById[id]?.chapterId === chapterId))
      .map((e) => examStatus(attempts, e))
      .filter((s) => s.attemptsLeft > 0 || s.inProgress)
      // Prefer the subject's own exam over the diagnostic, and a chapter test over a full mock.
      .sort((a, b) => rankExam(a.exam) - rankExam(b.exam));
    const pick = candidates[0];
    if (pick && examSteps.length < 2 && !examSteps.some((s) => s.examId === pick.exam.id)) {
      examSteps.push({ id: `exam:${pick.exam.id}`, kind: 'exam', chapterId, examId: pick.exam.id, retake: pick.submitted.length > 0, done: false, link: `/national/exams/${pick.exam.id}` });
    }
  }
  return [...steps, ...examSteps];
}
const rankExam = (e: NExam) => (e.type === 'chapter' ? 0 : e.type === 'mock' ? 1 : 2);

/* ───────────── Recommended next step ───────────── */

export interface NextStep {
  kind: 'resume' | 'diagnostic' | 'read' | 'practice' | 'exam' | 'challenge';
  text: LText;
  link: string;
}

function nextStepOf(active: NAttempt | undefined, examWork: NAttempt[], plan: PlanStep[], attempts: Record<ID, NAttempt>, track: Track): NextStep {
  if (active?.examId) {
    const e = examById[active.examId];
    return { kind: 'resume', text: { en: `Resume ${e.title.en}`, ar: `أكمل «${e.title.ar}»` }, link: `/national/attempt/${active.id}` };
  }
  if (!examWork.length) {
    return { kind: 'diagnostic', text: { en: 'Take the Diagnostic Test to find your starting point', ar: 'أدِّ الاختبار التشخيصي لتعرف نقطة انطلاقك' }, link: `/national/exams/${DIAGNOSTIC_ID}` };
  }
  const step = plan.find((s) => !s.done);
  if (step?.kind === 'read' && step.refId && step.chapterId) {
    const c = chapterById[step.chapterId];
    return { kind: 'read', text: { en: `Read the ${c.title.en} review`, ar: `اقرأ مرجع «${c.title.ar}»` }, link: step.link };
  }
  if (step?.kind === 'practice' && step.chapterId) {
    const c = chapterById[step.chapterId];
    return { kind: 'practice', text: { en: `Practise ${c.title.en}`, ar: `تدرّب على «${c.title.ar}»` }, link: step.link };
  }
  if (step?.kind === 'exam' && step.examId) {
    const e = examById[step.examId];
    return { kind: 'exam', text: step.retake ? { en: `Retake ${e.title.en}`, ar: `أعد محاولة «${e.title.ar}»` } : { en: `Take ${e.title.en}`, ar: `تقدّم إلى «${e.title.ar}»` }, link: step.link };
  }
  const untaken = examsForTrack(track).find((e) => !examWork.some((a) => a.examId === e.id) && examStatus(attempts, e).attemptsLeft > 0);
  if (untaken) return { kind: 'exam', text: { en: `Take ${untaken.title.en}`, ar: `تقدّم إلى «${untaken.title.ar}»` }, link: `/national/exams/${untaken.id}` };
  return { kind: 'challenge', text: { en: 'Keep your speed up with a timed challenge', ar: 'حافظ على سرعتك بتحدٍّ موقوت' }, link: '/national/challenge' };
}

/* ───────────── University guidance ───────────── */

export interface Requirement {
  kind: 'track' | 'overall' | 'subject';
  subjectId?: NSubjectId;
  required?: number;
  /** The learner's current figure; absent when the subject has not been assessed yet. */
  current?: number;
  met: boolean;
}
export interface MajorMatch {
  major: NMajor;
  match: number;
  trackOk: boolean;
  requirements: Requirement[];
  subjects: { subjectId: NSubjectId; weight: number; mastery?: number }[];
  /** Key subjects where the learner is already strong, strongest first. */
  strengths: { subjectId: NSubjectId; mastery: number }[];
  allMet: boolean;
  /** The single most useful thing to improve; absent when every requirement is met. */
  improve?: Requirement;
}
export interface Guidance {
  eligible: boolean;
  attemptsNeeded: number;
  matches: MajorMatch[];
}

export function matchMajor(major: NMajor, mastery: Mastery, track: Track): MajorMatch {
  const subjects = major.keySubjects.map((k) => ({ ...k, mastery: mastery.subjects[k.subjectId]?.percent }));
  const totalWeight = subjects.reduce((n, s) => n + s.weight, 0);
  const weighted = subjects.reduce((n, s) => n + s.weight * (s.mastery ?? 0), 0) / totalWeight;
  const trackOk = major.tracks.includes(track);
  const requirements: Requirement[] = [
    { kind: 'track', met: trackOk },
    { kind: 'overall', required: major.minOverall, current: mastery.average, met: (mastery.average ?? 0) >= major.minOverall },
    ...major.subjectMins.map((r): Requirement => {
      const current = mastery.subjects[r.subjectId]?.percent;
      return { kind: 'subject', subjectId: r.subjectId, required: r.min, current, met: (current ?? 0) >= r.min };
    }),
  ];
  const metRatio = requirements.filter((r) => r.met).length / requirements.length;
  let match = Math.round(0.7 * weighted + 30 * metRatio);
  if (!trackOk) match = Math.min(match, 40);
  const unmet = requirements.filter((r) => !r.met && r.kind !== 'track');
  // Unassessed subjects first (nothing can be said until an exam is taken), then the largest shortfall.
  const improve = unmet.sort((a, b) => (a.current == null ? -1 : b.current == null ? 1 : b.required! - b.current - (a.required! - a.current)))[0];
  const strengths = subjects
    .filter((s): s is { subjectId: NSubjectId; weight: number; mastery: number } => s.mastery != null && s.mastery >= 70)
    .sort((a, b) => b.mastery - a.mastery)
    .map((s) => ({ subjectId: s.subjectId, mastery: s.mastery }));
  return { major, match, trackOk, requirements, subjects, strengths, allMet: requirements.every((r) => r.met), improve };
}

export function computeGuidance(examCount: number, mastery: Mastery, track: Track): Guidance {
  const matches = majors.map((major) => matchMajor(major, mastery, track)).sort((a, b) => b.match - a.match);
  return { eligible: examCount >= GUIDANCE_MIN_ATTEMPTS, attemptsNeeded: Math.max(0, GUIDANCE_MIN_ATTEMPTS - examCount), matches };
}

/* ───────────── Everything a screen needs, in one pass ───────────── */

export interface Insights {
  submitted: NAttempt[];
  /** Submitted exam attempts, oldest first. */
  examWork: NAttempt[];
  /** The exam the learner is sitting right now. */
  active?: NAttempt;
  mastery: Mastery;
  gaps: Gap[];
  plan: PlanStep[];
  next: NextStep;
  guidance: Guidance;
}

export function buildInsights(s: { profile: NProfile; attempts: Record<ID, NAttempt>; refs: Record<ID, RefProgress> }): Insights {
  const submitted = submittedOf(s.attempts);
  const examWork = submitted.filter((a) => a.mode === 'exam');
  const active = Object.values(s.attempts).find((a) => a.mode === 'exam' && a.status === 'inProgress');
  const mastery = computeMastery(submitted);
  const gaps = computeGaps(submitted, mastery);
  const plan = buildPlan(submitted, s.attempts, s.refs, s.profile.track);
  const next = nextStepOf(active, examWork, plan, s.attempts, s.profile.track);
  const guidance = computeGuidance(examWork.length, mastery, s.profile.track);
  return { submitted, examWork, active, mastery, gaps, plan, next, guidance };
}

/* ───────────── Question selection ───────────── */

/** Five questions for gap practice: answered wrong last time first, then never seen, then the rest. */
export function pickPracticeQuestions(chapterId: ID, attempts: Record<ID, NAttempt>): ID[] {
  const submitted = submittedOf(attempts);
  const last: Record<ID, boolean> = {};
  for (const a of submitted) for (const id of a.questionIds) last[id] = !!a.result?.results[id];
  const round = submitted.filter((a) => a.mode === 'practice' && a.chapterId === chapterId).length;
  const rank = (id: ID) => (last[id] === false ? 0 : last[id] === undefined ? 1 : 2);
  return questionsByChapter(chapterId)
    .map((x) => x.id)
    .sort((a, b) => rank(a) - rank(b) || hash(`${a}:${round}`) - hash(`${b}:${round}`))
    .slice(0, PRACTICE_SIZE);
}

export function pickChallengeQuestions(examId: ID, seed: number): ID[] {
  const rand = prng(seed);
  return [...(examById[examId]?.questionIds ?? [])]
    .map((id) => ({ id, r: rand() }))
    .sort((a, b) => a.r - b.r)
    .slice(0, CHALLENGE_SIZE)
    .map((x) => x.id);
}

/** Best challenge on a question pool: most correct answers, then the shortest time. */
export function challengeBest(submitted: NAttempt[], examId: ID, excludeId?: ID): NAttempt | undefined {
  return submitted
    .filter((a) => a.mode === 'challenge' && a.examId === examId && a.id !== excludeId && a.result)
    .sort((x, y) => y.result!.correct - x.result!.correct || x.result!.durationSec - y.result!.durationSec)[0];
}
export const beatsChallenge = (a: NAttempt, best: NAttempt | undefined) =>
  !best || a.result!.correct > best.result!.correct || (a.result!.correct === best.result!.correct && a.result!.durationSec < best.result!.durationSec);
