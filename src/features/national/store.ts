/**
 * The module's own persisted store (key `misct.national`) and its write side.
 * It talks to the rest of the app only through the bridge and the draft helpers of state/actions.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { produce, type Draft } from 'immer';
import { showPush } from '@/components/overlays';
import type { FileRef, ID, ISO, LText, ScenarioId } from '@/data/types';
import { pickL } from '@/i18n';
import { hash, uid } from '@/lib/ids';
import { MIN, addDays, dayKey, daysBetween, parseDay, shiftDatesDeep } from '@/lib/time';
import { addActivity, addNotification, addStudyMinutes, addXp } from '@/state/actions';
import { bridge, onDemoReset } from '@/state/bridge';
import { mutate } from '@/state/db';
import { useDemo } from '@/state/demo';
import { useSettings } from '@/state/settings';
import {
  chapterById,
  examById,
  questionById,
  referenceById,
  subjectById,
  teacherReplies,
  tx,
  type NAttempt,
  type NMode,
  type NProfile,
  type NSubjectId,
  type NThread,
  type NationalState,
  type NudgeState,
  type RefProgress,
} from './data';
import { CHALLENGE_SECONDS, answeredCount, attemptTitle, buildInsights, examStatus, examsForTrack, finalizeAttempt, pickChallengeQuestions, pickPracticeQuestions } from './logic';

const STORE_VERSION = 1;
const nowIso = () => new Date().toISOString();

/* ───────────── Seeding ───────────── */

/** A wall-clock time `daysAgo` days before now. */
function at(now: Date, daysAgo: number, time: string): Date {
  const d = addDays(now, -daysAgo);
  const [h, mi] = time.split(':').map(Number);
  d.setHours(h, mi, 0, 0);
  return d;
}

/** A deterministic wrong option for seeded history. */
const wrongOption = (questionId: ID) => (questionById[questionId].answer + 1 + (hash(questionId) % 3)) % 4;

interface SeedSpec {
  id: ID;
  mode: NMode;
  examId?: ID;
  chapterId?: ID;
  questionIds?: ID[];
  daysAgo: number;
  time: string;
  usedSec: number;
  wrong: ID[];
  hints?: ID[];
  flagged?: ID[];
}

/**
 * Seeded history is produced the way real history is: the questions are answered (right or wrong)
 * and the attempt is closed with finalizeAttempt — no score or mastery figure is typed in.
 */
function seedSubmitted(now: Date, spec: SeedSpec): NAttempt {
  const exam = spec.examId ? examById[spec.examId] : undefined;
  const questionIds = spec.questionIds ?? exam?.questionIds ?? [];
  const started = at(now, spec.daysAgo, spec.time);
  const answers: Record<ID, number> = {};
  for (const id of questionIds) answers[id] = spec.wrong.includes(id) ? wrongOption(id) : questionById[id].answer;
  const limitSec = spec.mode === 'exam' ? (exam?.durationMin ?? 0) * 60 : spec.mode === 'challenge' ? CHALLENGE_SECONDS : 0;
  const draft: NAttempt = {
    id: spec.id,
    mode: spec.mode,
    examId: spec.examId,
    chapterId: spec.chapterId,
    questionIds,
    status: 'inProgress',
    startedAt: started.toISOString(),
    deadline: limitSec ? new Date(started.getTime() + limitSec * 1000).toISOString() : undefined,
    answers,
    flagged: spec.flagged ?? [],
    hints: spec.hints ?? [],
    index: questionIds.length - 1,
    clientSeq: questionIds.length,
  };
  return finalizeAttempt(draft, new Date(started.getTime() + spec.usedSec * 1000).toISOString());
}

const baseHistory: SeedSpec[] = [
  { id: 'na-diag-1', mode: 'exam', examId: 'diag', daysAgo: 19, time: '16:10', usedSec: 790, wrong: ['m-int-2', 'p-mech-2', 'p-elec-2', 'c-acid-2', 'b-phys-2'], hints: ['c-acid-2'], flagged: ['b-phys-2'] },
  { id: 'na-math-1', mode: 'exam', examId: 'math-mock-1', daysAgo: 11, time: '17:30', usedSec: 1385, wrong: ['m-int-2', 'm-int-3', 'm-int-4', 'm-alg-4'], hints: ['m-int-3', 'm-int-4'], flagged: ['m-int-4'] },
  { id: 'np-int-1', mode: 'practice', chapterId: 'm-int', questionIds: ['m-int-2', 'm-int-3', 'm-int-4', 'm-int-5', 'm-int-1'], daysAgo: 9, time: '18:20', usedSec: 372, wrong: ['m-int-4', 'm-int-5'], hints: ['m-int-5'] },
  { id: 'nc-math-1', mode: 'challenge', examId: 'math-mock-1', questionIds: ['m-diff-1', 'm-alg-1', 'm-prob-1', 'm-int-1', 'm-alg-2'], daysAgo: 6, time: '19:45', usedSec: 131, wrong: ['m-alg-2'] },
  { id: 'na-phys-1', mode: 'exam', examId: 'phys-mock-1', daysAgo: 4, time: '18:05', usedSec: 1450, wrong: ['p-mech-5', 'p-elec-2', 'p-elec-3', 'p-elec-5', 'p-wave-4'], hints: ['p-elec-5'], flagged: ['p-elec-3', 'p-wave-4'] },
];

const highHistory: SeedSpec[] = [
  { id: 'na-diag-1', mode: 'exam', examId: 'diag', daysAgo: 26, time: '16:00', usedSec: 640, wrong: ['m-int-2'] },
  { id: 'na-math-1', mode: 'exam', examId: 'math-mock-1', daysAgo: 20, time: '17:15', usedSec: 1190, wrong: ['m-alg-4'], flagged: ['m-alg-4'] },
  { id: 'na-phys-1', mode: 'exam', examId: 'phys-mock-1', daysAgo: 14, time: '17:40', usedSec: 1260, wrong: ['p-mech-5', 'p-wave-4'], hints: ['p-mech-5'] },
  { id: 'na-chem-1', mode: 'exam', examId: 'chem-mock-1', daysAgo: 8, time: '18:10', usedSec: 905, wrong: ['c-org-4'] },
  { id: 'nc-phys-1', mode: 'challenge', examId: 'phys-mock-1', questionIds: ['p-mech-1', 'p-elec-1', 'p-wave-1', 'p-mech-4', 'p-elec-3'], daysAgo: 5, time: '20:05', usedSec: 96, wrong: [] },
  { id: 'na-eng-1', mode: 'exam', examId: 'eng-mock', daysAgo: 3, time: '16:45', usedSec: 610, wrong: ['e-read-4'] },
];

const overdueHistory: SeedSpec[] = [
  { id: 'na-diag-1', mode: 'exam', examId: 'diag', daysAgo: 16, time: '19:30', usedSec: 548, wrong: ['m-int-2', 'p-elec-2', 'c-stoich-2', 'c-acid-2', 'b-phys-2', 'e-read-2', 'a-rhet-1'], flagged: ['c-acid-2'] },
];

const readRef = (now: Date, daysAgo: number, seconds: number): RefProgress => ({ progress: 1, seconds, views: 2, read: true, lastViewedAt: at(now, daysAgo, '20:10').toISOString() });

function seedThreads(now: Date, attempts: Record<ID, NAttempt>): NThread[] {
  const linked = attempts['na-math-1']?.result?.results['m-int-4'] === false ? { attemptId: 'na-math-1', questionId: 'm-int-4' } : undefined;
  return [
    {
      id: 'nt-1',
      teacherId: 't-math',
      subjectId: 'math',
      chapterId: 'm-int',
      link: linked,
      title: tx('Area under a curve — where did I go wrong?', 'المساحة تحت المنحنى: أين أخطأت؟'),
      createdAt: at(now, 10, '19:05').toISOString(),
      unread: 1,
      messages: [
        {
          id: 'nm-1',
          from: 'me',
          at: at(now, 10, '19:05').toISOString(),
          body: tx(
            'Hello Mr. Sami. For the area under y = x² from x = 1 to x = 3 I got 28/3, but the answer is 26/3. I think my integration is right. I attached a photo of my working.',
            'مرحباً أستاذ سامي. في سؤال المساحة تحت المنحنى y = x² من x = 1 إلى x = 3 حصلت على 28/3 لكن الجواب 26/3. أظن أن تكاملي صحيح. أرفقت صورة لخطوات حلّي.',
          ),
          attachments: [{ name: 'integration_working.jpg', sizeKb: 642, kind: 'image' }],
        },
        {
          id: 'nm-2',
          from: 'teacher',
          at: at(now, 10, '20:40').toISOString(),
          body: tx(
            'Hello Ahmed. Your antiderivative x³/3 is correct. Look at your last line: you added F(1) instead of subtracting it. The area is F(3) − F(1) = 27/3 − 1/3 = 26/3.',
            'مرحباً أحمد. الدالة الأصلية x³/3 صحيحة. انظر إلى سطرك الأخير: جمعت F(1) بدل أن تطرحها. المساحة هي F(3) − F(1) = 27/3 − 1/3 = 26/3.',
          ),
        },
        {
          id: 'nm-3',
          from: 'me',
          at: at(now, 9, '16:30').toISOString(),
          body: tx('I see it now — upper limit minus lower limit. Thank you!', 'اتّضح الأمر الآن: قيمة الحدّ العلوي ناقص قيمة الحدّ السفلي. شكراً لك!'),
        },
        {
          id: 'nm-4',
          from: 'teacher',
          at: at(now, 1, '08:20').toISOString(),
          body: tx(
            'Well done. I have recommended the integration practice set for you — try to finish it before our revision class on Thursday.',
            'أحسنت. أوصيت لك بمجموعة تدريب التكامل؛ حاول إنهاءها قبل حصة المراجعة يوم الخميس.',
          ),
        },
      ],
    },
    {
      id: 'nt-2',
      teacherId: 't-phys',
      subjectId: 'physics',
      chapterId: 'p-elec',
      title: tx('Series or parallel — how do I tell quickly?', 'توالٍ أم توازٍ: كيف أميّز بسرعة؟'),
      createdAt: at(now, 3, '17:50').toISOString(),
      unread: 0,
      messages: [
        {
          id: 'nm-5',
          from: 'me',
          at: at(now, 3, '17:50').toISOString(),
          body: tx(
            'Dr. Laila, in circuit questions I keep mixing up the two formulas for equivalent resistance. Is there a quick way to check my answer?',
            'دكتورة ليلى، في أسئلة الدارات أخلط دائماً بين قانونَي المقاومة المكافئة. هل من طريقة سريعة للتحقق من إجابتي؟',
          ),
        },
        {
          id: 'nm-6',
          from: 'teacher',
          at: at(now, 3, '19:15').toISOString(),
          body: tx(
            'Yes. In series the total must be larger than the largest resistor; in parallel it must be smaller than the smallest. If your answer breaks that rule, you used the wrong formula.',
            'نعم. في التوالي يجب أن تكون المقاومة الكلية أكبر من أكبر مقاومة، وفي التوازي أصغر من أصغر مقاومة. إن خالفت إجابتك هذه القاعدة فقد استخدمت القانون الخطأ.',
          ),
        },
      ],
    },
  ];
}

export function seedNational(scenario: ScenarioId, now: Date = new Date()): NationalState {
  const history = scenario === 'new' ? [] : scenario === 'high' ? highHistory : scenario === 'overdue' ? overdueHistory : baseHistory;
  const attempts: Record<ID, NAttempt> = {};
  for (const spec of history) attempts[spec.id] = seedSubmitted(now, spec);

  if (scenario === 'exam') {
    // "Learner currently taking an examination": started six minutes ago, four questions answered.
    const exam = examById['chem-mock-1'];
    const started = new Date(now.getTime() - 6 * MIN);
    attempts['na-chem-live'] = {
      id: 'na-chem-live',
      mode: 'exam',
      examId: exam.id,
      questionIds: exam.questionIds,
      status: 'inProgress',
      startedAt: started.toISOString(),
      deadline: new Date(started.getTime() + exam.durationMin * MIN).toISOString(),
      answers: { 'c-stoich-1': questionById['c-stoich-1'].answer, 'c-stoich-2': questionById['c-stoich-2'].answer, 'c-stoich-3': wrongOption('c-stoich-3'), 'c-stoich-4': questionById['c-stoich-4'].answer },
      flagged: ['c-stoich-3'],
      hints: ['c-stoich-3'],
      index: 4,
      clientSeq: 5,
      savedAt: new Date(now.getTime() - 40_000).toISOString(),
      pinned: true,
    };
  }

  const nudge = (id: ID, daysAgo: number, time: string, read: boolean): NudgeState => ({ id, at: at(now, daysAgo, time).toISOString(), read });
  let nudges: NudgeState[];
  let refs: Record<ID, RefProgress> = {};
  let profile: NProfile = { grade: 12, track: 'scientific' };

  switch (scenario) {
    case 'new':
      nudges = [{ id: 'ng-welcome', at: new Date(now.getTime() - 130 * MIN).toISOString(), read: false }];
      break;
    case 'high':
      nudges = [nudge('ng-challenge', 1, '09:10', false), nudge('ng-guidance', 5, '10:30', true)];
      refs = { 'ref-m-diff': readRef(now, 24, 380), 'ref-m-int': readRef(now, 22, 455), 'ref-p-mech': readRef(now, 16, 362), 'ref-p-elec': readRef(now, 15, 371), 'ref-c-acid': readRef(now, 9, 348) };
      profile = { grade: 12, track: 'scientific', targetMajorId: 'medicine' };
      break;
    case 'overdue':
      nudges = [nudge('ng-gaps-plan', 1, '08:05', false), nudge('ng-acid-practice', 2, '13:40', false), nudge('ng-chem-mock', 4, '09:20', false)];
      profile = { grade: 12, track: 'scientific', targetMajorId: 'civil-eng' };
      break;
    default:
      nudges = [nudge('ng-int-practice', 1, '08:15', false), nudge('ng-elec-read', 2, '14:05', false), nudge('ng-chem-mock', 6, '09:30', true), nudge('ng-eng-mock', 17, '11:20', true)];
      refs = {
        'ref-m-diff': readRef(now, 12, 340),
        'ref-p-mech': readRef(now, 5, 365),
        'ref-m-int': { progress: 0.45, seconds: 150, views: 1, read: false, lastViewedAt: at(now, 9, '18:05').toISOString() },
      };
      profile = { grade: 12, track: 'scientific', targetMajorId: 'comp-eng' };
  }

  return { scenario, anchorDay: dayKey(now), profile, attempts, refs, nudges, threads: scenario === 'new' ? [] : seedThreads(now, attempts) };
}

/* ───────────── Store ───────────── */

export const useNational = create<NationalState>()(
  persist(() => seedNational(useDemo.getState().scenario), {
    name: 'misct.national',
    version: STORE_VERSION,
    migrate: () => seedNational(useDemo.getState().scenario),
  }),
);

export const getNational = () => useNational.getState();
const update = (recipe: (d: Draft<NationalState>) => void) => useNational.setState(produce(recipe));
const scoreLabel = (percent: number): LText => ({ en: `Score ${percent}%`, ar: `النتيجة ${percent}%` });

/* ───────────── Profile ───────────── */

/** PUT /learner/national-exams/profile — the track is locked once the first exam has been started. */
export function updateProfile(patch: Partial<NProfile>) {
  update((d) => {
    const locked = Object.values(d.attempts).some((a) => a.mode === 'exam');
    if (patch.track && !locked) d.profile.track = patch.track;
    if ('targetMajorId' in patch) d.profile.targetMajorId = patch.targetMajorId;
  });
}

/* ───────────── Attempts ───────────── */

/** POST exams/{id}/attempts — resumes the attempt in progress when there is one. */
export function startExam(examId: ID): ID | undefined {
  const exam = examById[examId];
  const state = getNational();
  if (!exam) return undefined;
  const status = examStatus(state.attempts, exam);
  if (status.inProgress) return status.inProgress.id;
  if (status.attemptsLeft <= 0) return undefined;
  if (Object.values(state.attempts).some((a) => a.mode === 'exam' && a.status === 'inProgress')) return undefined;
  const id = uid('na');
  const now = Date.now();
  const attempt: NAttempt = {
    id,
    mode: 'exam',
    examId,
    questionIds: exam.questionIds,
    status: 'inProgress',
    startedAt: new Date(now).toISOString(),
    deadline: new Date(now + exam.durationMin * MIN).toISOString(),
    answers: {},
    flagged: [],
    hints: [],
    index: 0,
    clientSeq: 0,
  };
  update((d) => void (d.attempts[id] = attempt));
  return id;
}

/** POST gaps/{chapterId}/practice — an untimed set of five questions; resumes an unfinished set. */
export function startPractice(chapterId: ID): ID | undefined {
  if (!chapterById[chapterId]) return undefined;
  const state = getNational();
  const open = Object.values(state.attempts).find((a) => a.mode === 'practice' && a.chapterId === chapterId && a.status === 'inProgress');
  if (open) return open.id;
  const questionIds = pickPracticeQuestions(chapterId, state.attempts);
  if (!questionIds.length) return undefined;
  const id = uid('np');
  update((d) => void (d.attempts[id] = { id, mode: 'practice', chapterId, questionIds, status: 'inProgress', startedAt: nowIso(), answers: {}, flagged: [], hints: [], index: 0, clientSeq: 0 }));
  return id;
}

/** POST challenges — five questions from an exam's pool against a three-minute clock. */
export function startChallenge(examId: ID): ID | undefined {
  if (!examById[examId]) return undefined;
  const open = Object.values(getNational().attempts).find((a) => a.mode === 'challenge' && a.status === 'inProgress');
  if (open) return open.id;
  const id = uid('nc');
  const now = Date.now();
  update(
    (d) =>
      void (d.attempts[id] = {
        id,
        mode: 'challenge',
        examId,
        questionIds: pickChallengeQuestions(examId, now),
        status: 'inProgress',
        startedAt: new Date(now).toISOString(),
        deadline: new Date(now + CHALLENGE_SECONDS * 1000).toISOString(),
        answers: {},
        flagged: [],
        hints: [],
        index: 0,
        clientSeq: 0,
      }),
  );
  return id;
}

/** Practice sets and challenges can be abandoned; an exam cannot — its clock keeps running. */
export function abandonAttempt(attemptId: ID) {
  update((d) => {
    const a = d.attempts[attemptId];
    if (a && a.status === 'inProgress' && a.mode !== 'exam') delete d.attempts[attemptId];
  });
}

/** PUT attempts/{id}/answers/{questionId} — every answer is saved on its own with a client sequence number. */
export function saveAnswer(attemptId: ID, questionId: ID, option: number): number | undefined {
  let seq: number | undefined;
  update((d) => {
    const a = d.attempts[attemptId];
    if (!a || a.status !== 'inProgress' || !a.questionIds.includes(questionId)) return;
    if (a.deadline && new Date(a.deadline).getTime() <= Date.now()) return;
    a.answers[questionId] = option;
    a.clientSeq += 1;
    a.savedAt = nowIso();
    a.pinned = undefined;
    seq = a.clientSeq;
  });
  return seq;
}

export function setAttemptIndex(attemptId: ID, index: number) {
  update((d) => {
    const a = d.attempts[attemptId];
    if (a?.status !== 'inProgress') return;
    a.index = Math.max(0, Math.min(a.questionIds.length - 1, index));
    a.pinned = undefined;
  });
}

export function toggleFlag(attemptId: ID, questionId: ID) {
  update((d) => {
    const a = d.attempts[attemptId];
    if (a?.status !== 'inProgress') return;
    a.flagged = a.flagged.includes(questionId) ? a.flagged.filter((x) => x !== questionId) : [...a.flagged, questionId];
    a.pinned = undefined;
  });
}

/** GET attempts/{id}/questions/{questionId}/hint — hints cost nothing but are counted in the result. */
export function recordHint(attemptId: ID, questionId: ID) {
  update((d) => {
    const a = d.attempts[attemptId];
    if (a?.status !== 'inProgress' || a.hints.includes(questionId)) return;
    a.hints.push(questionId);
    a.pinned = undefined;
  });
}

/**
 * POST attempts/{id}/submit — closes the attempt with the shared scoring routine and tells the rest
 * of the app: XP, recent activity, study minutes and (for exams) a result notification.
 */
export function submitAttempt(attemptId: ID, opts: { auto?: boolean } = {}): NAttempt | undefined {
  const current = getNational().attempts[attemptId];
  if (!current) return undefined;
  if (current.status !== 'inProgress') return current;
  const done = finalizeAttempt(current, nowIso(), opts.auto);
  update((d) => void (d.attempts[attemptId] = done));

  const result = done.result!;
  const title = attemptTitle(done);
  const link = `/national/attempt/${attemptId}/result`;
  mutate((d) => {
    addXp(d, result.xp, 'national', title, link);
    addActivity(d, { type: 'nationalExam', title, subtitle: scoreLabel(result.percent), xp: result.xp, link });
    addStudyMinutes(d, Math.max(1, Math.round(result.durationSec / 60)));
    if (done.mode === 'exam') {
      const note = addNotification(d, {
        type: 'grade',
        title: { en: `Result ready: ${title.en}`, ar: `صدرت نتيجتك: ${title.ar}` },
        body: opts.auto
          ? { en: `Time ran out and the exam was submitted automatically. You scored ${result.percent}%.`, ar: `انتهى الوقت وسُلّم الامتحان تلقائياً. نتيجتك ${result.percent}%.` }
          : result.passed
            ? { en: `You scored ${result.percent}% and passed. See your mastery by chapter.`, ar: `نتيجتك ${result.percent}% وقد نجحت. اطّلع على نسبة إتقانك لكل وحدة.` }
            : { en: `You scored ${result.percent}%. Open the result to see which chapters to work on.`, ar: `نتيجتك ${result.percent}%. افتح النتيجة لتعرف الوحدات التي تحتاج إلى عمل.` },
        link,
      });
      // The learner who submits by hand is taken straight to the result, so it is not "new" to them.
      note.read = !opts.auto;
    }
  });
  return done;
}

/**
 * Attempts whose clock ran out — while the app was closed or while the learner was on another
 * screen — are submitted as they stand. The runner itself submits at zero; the grace period keeps
 * the two from racing.
 */
export function sweepExpired(opts: { push?: boolean; graceMs?: number; skipPinned?: boolean } = {}) {
  const limit = Date.now() - (opts.graceMs ?? 0);
  for (const a of Object.values(getNational().attempts)) {
    if (a.status !== 'inProgress' || !a.deadline || (a.pinned && opts.skipPinned) || new Date(a.deadline).getTime() > limit) continue;
    const done = submitAttempt(a.id, { auto: true });
    if (opts.push && done?.mode === 'exam' && done.result) {
      const lang = useSettings.getState().lang;
      const link = `/national/attempt/${a.id}/result`;
      showPush({
        title: pickL({ en: 'Time is up — exam submitted', ar: 'انتهى الوقت — سُلّم الامتحان' }, lang),
        body: pickL({ en: `${attemptTitle(done).en}: you scored ${done.result.percent}%.`, ar: `${attemptTitle(done).ar}: نتيجتك ${done.result.percent}%.` }, lang),
        onOpen: () => {
          window.location.hash = `#${link}`;
        },
      });
    }
  }
}

/* ───────────── References ───────────── */

const blankRef = (): RefProgress => ({ progress: 0, seconds: 0, views: 0, read: false });

/** POST references/{id}/views — one call when the article is opened, then time and progress while it is read. */
export function recordReferenceView(id: ID, patch: { opened?: boolean; seconds?: number; progress?: number }) {
  if (!referenceById[id]) return;
  let minutes = 0;
  update((d) => {
    const r = (d.refs[id] ??= blankRef());
    if (patch.opened) r.views += 1;
    if (patch.seconds) {
      minutes = Math.floor((r.seconds + patch.seconds) / 60) - Math.floor(r.seconds / 60);
      r.seconds += patch.seconds;
    }
    if (patch.progress != null) r.progress = Math.max(r.progress, Math.min(1, patch.progress));
    r.lastViewedAt = nowIso();
  });
  if (minutes > 0) mutate((d) => addStudyMinutes(d, minutes), { sync: false });
}

export const READ_XP = 5;
/** Marking an article as read is one-way and earns a little XP the first time. */
export function markReferenceRead(id: ID): boolean {
  const ref = referenceById[id];
  if (!ref || getNational().refs[id]?.read) return false;
  update((d) => {
    const r = (d.refs[id] ??= blankRef());
    r.read = true;
    r.progress = 1;
    r.lastViewedAt = nowIso();
  });
  mutate((d) => addXp(d, READ_XP, 'national', ref.title, `/national/references/${id}`));
  return true;
}

/* ───────────── Nudges ───────────── */

export function markNudgeRead(id: ID) {
  update((d) => void d.nudges.filter((n) => n.id === id).forEach((n) => (n.read = true)));
}
export function markAllNudgesRead() {
  update((d) => void d.nudges.forEach((n) => (n.read = true)));
}

/* ───────────── Ask the teacher ───────────── */

let viewingThread: ID | null = null;
/** The open conversation — a reply that arrives while it is on screen is not counted as unread. */
export function setViewingThread(id: ID | null) {
  viewingThread = id;
}

const REPLY_DELAY = 4200;
const pendingReplies = new Set<ID>();

function scheduleReply(threadId: ID) {
  if (pendingReplies.has(threadId)) return;
  pendingReplies.add(threadId);
  window.setTimeout(() => {
    pendingReplies.delete(threadId);
    const thread = getNational().threads.find((t) => t.id === threadId);
    if (!thread?.awaitingReply) return;
    const pool = teacherReplies[thread.subjectId];
    const reply = pool[thread.messages.filter((m) => m.from === 'teacher').length % pool.length];
    const seen = viewingThread === threadId;
    update((d) => {
      const t = d.threads.find((x) => x.id === threadId);
      if (!t) return;
      t.messages.push({ id: uid('nm'), from: 'teacher', body: reply, at: nowIso() });
      t.awaitingReply = false;
      if (!seen) t.unread += 1;
    });
    if (!seen) {
      mutate(
        (d) => {
          const teacher = d.teachers[thread.teacherId];
          if (!teacher) return;
          addNotification(d, { type: 'teacher', teacherId: teacher.id, title: { en: `${teacher.name.en} replied`, ar: `وصلك ردّ من ${teacher.name.ar}` }, body: reply, link: `/national/threads/${threadId}` });
        },
        { sync: false },
      );
    }
  }, REPLY_DELAY);
}

/** POST threads — a new question to the subject teacher, optionally about one exam question. */
export function createThread(input: { subjectId: NSubjectId; chapterId?: ID; link?: { attemptId: ID; questionId: ID }; body: string; attachments?: FileRef[] }): ID {
  const id = uid('nt');
  const body = input.body.trim();
  const at: ISO = nowIso();
  const fallback = input.chapterId ? chapterById[input.chapterId].title : { en: 'Question for the teacher', ar: 'سؤال للمعلّم' };
  update((d) => {
    d.threads.unshift({
      id,
      teacherId: subjectById[input.subjectId].teacherId,
      subjectId: input.subjectId,
      chapterId: input.chapterId,
      link: input.link,
      title: body ? (body.length > 64 ? `${body.slice(0, 63)}…` : body) : fallback,
      createdAt: at,
      unread: 0,
      awaitingReply: true,
      messages: [{ id: uid('nm'), from: 'me', body, at, attachments: input.attachments?.length ? input.attachments : undefined }],
    });
  });
  scheduleReply(id);
  return id;
}

/** POST threads/{id}/messages — the teacher "replies" a few seconds later. */
export function sendThreadMessage(threadId: ID, body: string, attachments: FileRef[] = []) {
  update((d) => {
    const t = d.threads.find((x) => x.id === threadId);
    if (!t) return;
    t.messages.push({ id: uid('nm'), from: 'me', body: body.trim(), at: nowIso(), attachments: attachments.length ? attachments : undefined });
    t.awaitingReply = true;
  });
  scheduleReply(threadId);
}

/** POST threads/{id}/read */
export function markThreadRead(threadId: ID) {
  if (!getNational().threads.some((t) => t.id === threadId && t.unread > 0)) return;
  update((d) => void d.threads.filter((t) => t.id === threadId).forEach((t) => (t.unread = 0)));
  mutate((d) => void d.notifications.filter((n) => n.link === `/national/threads/${threadId}`).forEach((n) => (n.read = true)), { sync: false });
}

/* ───────────── Boot: keep the demo current, settle expired attempts ───────────── */

function boot() {
  const scenario = useDemo.getState().scenario;
  if (getNational().scenario !== scenario) useNational.setState(seedNational(scenario), true);

  // Anything that expired while the app was closed is submitted with its real times first…
  sweepExpired({ skipPinned: true });
  // …then, like the main dataset, every date moves forward when the demo is reopened on a later day.
  // Work in progress keeps its real clock.
  const now = new Date();
  const before = getNational();
  const delta = daysBetween(parseDay(before.anchorDay), now);
  if (delta > 0) {
    const shifted = shiftDatesDeep(before, delta);
    const attempts = { ...shifted.attempts };
    for (const a of Object.values(before.attempts)) if (a.status === 'inProgress') attempts[a.id] = a;
    useNational.setState({ ...shifted, attempts, anchorDay: dayKey(now) }, true);
  }
  // The seeded "taking an exam right now" attempt stays six minutes old until the learner touches it.
  update((d) => {
    for (const a of Object.values(d.attempts)) {
      if (!a.pinned || a.status !== 'inProgress' || !a.examId) continue;
      a.startedAt = new Date(now.getTime() - 6 * MIN).toISOString();
      a.deadline = new Date(now.getTime() - 6 * MIN + examById[a.examId].durationMin * MIN).toISOString();
      a.savedAt = new Date(now.getTime() - 40_000).toISOString();
    }
  });
  // A teacher reply that was pending when the page was closed still arrives.
  getNational().threads.filter((t) => t.awaitingReply).forEach((t) => scheduleReply(t.id));
}

boot();
onDemoReset((scenario) => {
  useNational.setState(seedNational(scenario), true);
  // The main dataset derives a few things from this module (through the bridge); let it catch up.
  mutate(() => {});
});
window.setInterval(() => sweepExpired({ push: true, graceMs: 2500 }), 5000);

/* ───────────── Bridge: what the rest of the app may ask ───────────── */

bridge.nationalSummary = () => {
  const state = getNational();
  const insights = buildInsights(state);
  const last = insights.examWork[insights.examWork.length - 1];
  const active = insights.active;
  const running = active?.deadline && active.examId && new Date(active.deadline).getTime() > Date.now() ? active : undefined;
  return {
    available: true,
    examsAvailable: examsForTrack(state.profile.track).length,
    attemptsCount: insights.examWork.length,
    averageMastery: insights.examWork.length ? insights.mastery.average : undefined,
    lastScorePercent: last?.result?.percent,
    activeAttempt: running
      ? { id: running.id, title: examById[running.examId!].title, deadline: running.deadline!, answered: answeredCount(running), total: running.questionIds.length, link: `/national/attempt/${running.id}` }
      : undefined,
    nextStep: insights.next.text,
    weakChaptersCount: insights.gaps.length,
  };
};

bridge.nationalGrades = () =>
  buildInsights(getNational())
    .examWork.map((a) => ({ id: a.id, title: attemptTitle(a), at: a.submittedAt!, percent: a.result!.percent, passed: a.result!.passed, link: `/national/attempt/${a.id}/result` }))
    .reverse();

// The main dataset was built before the bridge existed; one sync lets what it derives from the summary catch up.
mutate(() => {});
