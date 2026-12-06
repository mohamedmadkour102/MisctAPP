import { useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CalendarClock, CheckCircle2, ClipboardCheck, Dumbbell, FileText, Landmark, Lock, Play, ScrollText } from 'lucide-react';
import {
  AssessmentStatusBadge,
  AssignmentStatusBadge,
  Badge,
  Button,
  Chip,
  ChipRow,
  EmptyState,
  IconTile,
  ListGroup,
  Notice,
  ProgressBar,
  SectionHeader,
  SkeletonList,
  StateSwitch,
  TimerPill,
  cn,
  toast,
  useCountdown,
  useScreenState,
} from '@/components';
import { assessmentState, assignmentStatus, bestAttempt, submittedAttempts, type AssessmentState } from '@/data/derive';
import type { Assessment, Assignment, AssignmentStatus, Attempt, Course, Db, Exercise } from '@/data/types';
import { useFmt, useL, useT, type Fmt, type TFn } from '@/i18n';
import { DAY } from '@/lib/time';
import { bridge } from '@/state/bridge';
import { submitAttempt } from '@/state/actions';
import { useDb } from '@/state/db';
import { lockReason } from './logic';
import { countAnswered } from './questions';
import { TaskListRow, joinDot } from './shared';

type View = 'assignments' | 'quizzes' | 'mocks' | 'exercises';
const VIEWS: View[] = ['assignments', 'quizzes', 'mocks', 'exercises'];

interface AssignmentItem {
  a: Assignment;
  status: AssignmentStatus;
  course: Course;
}
interface QuizItem {
  a: Assessment;
  state: AssessmentState;
  course: Course;
  gate?: Assessment;
}
interface ExerciseItem {
  e: Exercise;
  course: Course;
  best?: Attempt;
  tries: number;
  inProgress?: Attempt;
}
interface Model {
  assignments: Record<AssignmentStatus, AssignmentItem[]>;
  assignmentsTotal: number;
  assignmentsOpen: number;
  resume: QuizItem[];
  toTake: QuizItem[];
  finished: QuizItem[];
  locked: QuizItem[];
  quizzesTotal: number;
  quizzesOpen: number;
  mocks: QuizItem[];
  mocksNew: number;
  exercises: ExerciseItem[];
  exercisesOpen: number;
}

function buildModel(db: Db): Model {
  const now = Date.now();
  const courseOf = (id: string) => (db.courses[id]?.enrollment === 'enrolled' ? db.courses[id] : undefined);

  const assignments: Record<AssignmentStatus, AssignmentItem[]> = { overdue: [], pending: [], submitted: [], graded: [] };
  for (const a of Object.values(db.assignments)) {
    const course = courseOf(a.courseId);
    if (!course) continue;
    const status = assignmentStatus(a, now);
    assignments[status].push({ a, status, course });
  }
  const byDue = (x: AssignmentItem, y: AssignmentItem) => (x.a.dueAt < y.a.dueAt ? -1 : 1);
  const lastAt = (x: AssignmentItem) => x.a.grade?.gradedAt ?? x.a.submissions[x.a.submissions.length - 1]?.at ?? x.a.dueAt;
  assignments.overdue.sort(byDue);
  assignments.pending.sort(byDue);
  assignments.submitted.sort((x, y) => (lastAt(x) < lastAt(y) ? 1 : -1));
  assignments.graded.sort((x, y) => (lastAt(x) < lastAt(y) ? 1 : -1));

  const quizzes: QuizItem[] = [];
  const mocks: QuizItem[] = [];
  for (const a of Object.values(db.assessments)) {
    const course = courseOf(a.courseId);
    if (!course) continue;
    const state = assessmentState(db, a, now);
    if (a.kind === 'mock') mocks.push({ a, state, course });
    else quizzes.push({ a, state, course, gate: state.status === 'locked' ? lockReason(db, a).gate : undefined });
  }
  mocks.sort((x, y) => db.courseOrder.indexOf(x.course.id) - db.courseOrder.indexOf(y.course.id));
  const when = (q: QuizItem) => q.a.dueAt ?? q.a.scheduledAt ?? '9999';
  const order = (q: QuizItem) => db.courseOrder.indexOf(q.course.id) * 100 + q.course.chapters.findIndex((c) => c.id === q.a.chapterId);
  const resume = quizzes.filter((q) => q.state.status === 'inProgress');
  const toTake = quizzes.filter((q) => ['available', 'failed', 'scheduled'].includes(q.state.status)).sort((x, y) => (when(x) === when(y) ? order(x) - order(y) : when(x) < when(y) ? -1 : 1));
  const finished = quizzes.filter((q) => q.state.status === 'passed' || q.state.status === 'exhausted').sort((x, y) => ((x.state.last?.submittedAt ?? '') < (y.state.last?.submittedAt ?? '') ? 1 : -1));
  const locked = quizzes.filter((q) => q.state.status === 'locked').sort((x, y) => order(x) - order(y));

  const exercises: ExerciseItem[] = [];
  for (const e of Object.values(db.exercises)) {
    const course = courseOf(e.courseId);
    if (!course) continue;
    exercises.push({ e, course, best: bestAttempt(db, e.id), tries: submittedAttempts(db, e.id).length, inProgress: Object.values(db.attempts).find((x) => x.refId === e.id && x.status === 'inProgress') });
  }
  exercises.sort((x, y) => Number(!!y.inProgress) - Number(!!x.inProgress) || x.tries - y.tries || db.courseOrder.indexOf(x.course.id) - db.courseOrder.indexOf(y.course.id));

  return {
    assignments,
    assignmentsTotal: Object.values(assignments).reduce((n, list) => n + list.length, 0),
    assignmentsOpen: assignments.overdue.length + assignments.pending.length,
    resume,
    toTake,
    finished,
    locked,
    quizzesTotal: quizzes.length,
    quizzesOpen: resume.length + toTake.filter((q) => q.state.canStart).length,
    mocks,
    mocksNew: mocks.filter((m) => m.state.attemptsUsed === 0 && m.state.status !== 'inProgress').length,
    exercises,
    exercisesOpen: exercises.filter((x) => x.tries === 0).length,
  };
}

/** Learning hub → Tasks: assignments, quizzes and practice exercises of the enrolled courses. */
export function TasksTab() {
  const t = useT();
  const db = useDb();
  const [params, setParams] = useSearchParams();
  const screen = useScreenState('tasks.list');
  const model = useMemo(() => buildModel(db), [db]);
  const requested = params.get('view');
  const view: View = VIEWS.find((v) => v === requested) ?? (model.resume.length ? 'quizzes' : 'assignments');
  const counts: Record<View, number> = { assignments: model.assignmentsOpen, quizzes: model.quizzesOpen, mocks: 0, exercises: model.exercisesOpen };

  return (
    <>
      <ChipRow className="-my-1.5">
        {VIEWS.map((v) => (
          <Chip key={v} selected={view === v} count={counts[v] || undefined} onClick={() => setParams({ view: v }, { replace: true })}>
            {t(`tasks.tab.${v}`)}
          </Chip>
        ))}
      </ChipRow>
      <StateSwitch {...screen} skeleton={<SkeletonList rows={5} />}>
        {view === 'assignments' && <AssignmentsView model={model} />}
        {view === 'quizzes' && <QuizzesView model={model} />}
        {view === 'mocks' && <MocksView model={model} />}
        {view === 'exercises' && <ExercisesView model={model} />}
      </StateSwitch>
    </>
  );
}

/* ───────────── Assignments ───────────── */

const assignmentTile: Record<AssignmentStatus, 'red' | 'orange' | 'cyan' | 'green'> = { overdue: 'red', pending: 'orange', submitted: 'cyan', graded: 'green' };

function assignmentNote(item: AssignmentItem, t: TFn, fmt: Fmt): { note: string; tone: 'neutral' | 'danger' | 'warning' | 'success' } {
  const { a, status } = item;
  if (status === 'overdue') return { note: t('common.overdueSince', { when: fmt.rel(a.dueAt) }), tone: 'danger' };
  if (status === 'pending') return { note: t('common.dueOn', { when: fmt.when(a.dueAt) }), tone: new Date(a.dueAt).getTime() - Date.now() < 2 * DAY ? 'warning' : 'neutral' };
  if (status === 'graded' && a.grade) return { note: t('tasks.tab.scoreOf', { score: a.grade.score, max: a.maxScore, percent: fmt.pct((a.grade.score / a.maxScore) * 100) }), tone: 'success' };
  const last = a.submissions[a.submissions.length - 1];
  return { note: t(last?.late ? 'tasks.tab.submittedLate' : 'tasks.tab.submittedWhen', { when: last ? fmt.rel(last.at) : '' }), tone: last?.late ? 'warning' : 'neutral' };
}

function AssignmentsView({ model }: { model: Model }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();

  if (!model.assignmentsTotal) {
    return <EmptyState icon={FileText} title={t('tasks.tab.assignmentsEmptyTitle')} body={t('tasks.tab.assignmentsEmptyBody')} actionLabel={t('tasks.tab.goCourses')} onAction={() => navigate('/learning/courses')} />;
  }

  const groups: { key: AssignmentStatus; title: string }[] = [
    { key: 'overdue', title: t('tasks.tab.groupOverdue') },
    { key: 'pending', title: t('tasks.tab.groupTodo') },
    { key: 'submitted', title: t('tasks.tab.groupSubmitted') },
    { key: 'graded', title: t('tasks.tab.groupGraded') },
  ];

  return (
    <>
      {model.assignmentsOpen === 0 && (
        <Notice tone="success" icon={CheckCircle2} title={t('tasks.tab.caughtUpTitle')}>
          {t('tasks.tab.caughtUpBody')}
        </Notice>
      )}
      {groups.map(({ key, title }) => {
        const list = model.assignments[key];
        if (!list.length) return null;
        return (
          <section key={key} className="space-y-3">
            <SectionHeader title={title} count={list.length} />
            <div className={cn('divide-y divide-line overflow-hidden rounded-card border bg-surface', key === 'overdue' ? 'border-danger/40' : 'border-line')}>
              {list.map((item) => {
                const { note, tone } = assignmentNote(item, t, fmt);
                return (
                  <TaskListRow
                    key={item.a.id}
                    leading={<IconTile icon={FileText} tone={assignmentTile[item.status]} />}
                    title={L(item.a.title)}
                    context={L(item.course.title)}
                    badge={<AssignmentStatusBadge status={item.status} />}
                    note={note}
                    noteTone={tone}
                    onClick={() => navigate(`/learning/assignment/${item.a.id}`)}
                  />
                );
              })}
            </div>
          </section>
        );
      })}
    </>
  );
}

/* ───────────── Quizzes ───────────── */

function ResumeCard({ item }: { item: QuizItem }) {
  const t = useT();
  const L = useL();
  const navigate = useNavigate();
  const attempt = item.state.inProgress;
  const left = useCountdown(attempt?.expiresAt, () => {
    if (!attempt) return;
    if (submitAttempt(attempt.id, { auto: true })) toast(t('tasks.runner.timeUpToast'));
  });
  if (!attempt) return null;
  const total = item.a.questions.length;
  const answered = countAnswered(item.a.questions, attempt.answers);
  return (
    <div className="space-y-3 rounded-card border border-warning/60 bg-surface p-4">
      <div className="flex items-center justify-between gap-3">
        <AssessmentStatusBadge status="inProgress" />
        {left != null && <TimerPill seconds={left} />}
      </div>
      <div>
        <h3 className="auto-dir text-heading font-bold text-ink">{L(item.a.title)}</h3>
        <p className="auto-dir mt-0.5 truncate text-caption text-ink3">{L(item.course.title)}</p>
      </div>
      <div>
        <div className="mb-1.5 flex items-center justify-between text-caption">
          <span className="text-ink2">{t('tasks.runner.answeredOf', { n: answered, total })}</span>
          <span className="text-ink3">{t('tasks.tab.timerRunning')}</span>
        </div>
        <ProgressBar value={(answered / Math.max(1, total)) * 100} label={t('tasks.runner.answeredOf', { n: answered, total })} />
      </div>
      <Button block icon={Play} onClick={() => navigate(`/learning/assessment/${item.a.id}/run`)}>
        {t('tasks.tab.resumeQuiz')}
      </Button>
    </div>
  );
}

function quizNote(item: QuizItem, t: TFn, fmt: Fmt, L: (x: Assessment['title']) => string): { note?: string; tone: 'neutral' | 'danger' | 'warning' | 'success' } {
  const { a, state, gate } = item;
  const best = state.best?.scorePercent ?? 0;
  switch (state.status) {
    case 'passed':
      return { note: t('tasks.tab.best', { score: fmt.pct(best) }), tone: 'success' };
    case 'exhausted':
      return { note: t('tasks.tab.best', { score: fmt.pct(best) }), tone: 'danger' };
    case 'failed':
      return { note: joinDot([t('tasks.tab.best', { score: fmt.pct(best) }), t('tasks.attemptsLeft', { count: state.attemptsLeft })]), tone: 'warning' };
    case 'scheduled':
      return { note: a.scheduledAt ? t('common.opensOn', { when: fmt.when(a.scheduledAt) }) : undefined, tone: 'neutral' };
    case 'locked':
      return { note: gate ? t('tasks.lock.passFirstShort', { title: L(gate.title) }) : t('tasks.lock.generic'), tone: 'neutral' };
    default: {
      if (!a.dueAt) return { tone: 'neutral' };
      const ms = new Date(a.dueAt).getTime() - Date.now();
      if (ms < 0) return { note: t('common.overdueSince', { when: fmt.rel(a.dueAt) }), tone: 'danger' };
      return { note: t('common.dueOn', { when: fmt.when(a.dueAt) }), tone: ms < 2 * DAY ? 'warning' : 'neutral' };
    }
  }
}

function QuizRows({ items }: { items: QuizItem[] }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  return (
    <ListGroup>
      {items.map((item) => {
        const { note, tone } = quizNote(item, t, fmt, L);
        const s = item.state.status;
        return (
          <TaskListRow
            key={item.a.id}
            leading={
              <IconTile
                icon={s === 'locked' ? Lock : s === 'scheduled' ? CalendarClock : ClipboardCheck}
                tone={s === 'passed' ? 'green' : s === 'failed' || s === 'exhausted' ? 'red' : s === 'available' ? 'cyan' : 'slate'}
              />
            }
            title={L(item.a.title)}
            context={L(item.course.title)}
            meta={joinDot([t(`tasks.kind.${item.a.kind}`), t('common.questionsCount', { count: item.a.questions.length }), fmt.duration(item.a.timeLimitSec)])}
            badge={<AssessmentStatusBadge status={s} />}
            note={note}
            noteTone={tone}
            onClick={() => navigate(`/learning/assessment/${item.a.id}`)}
          />
        );
      })}
    </ListGroup>
  );
}

function QuizzesView({ model }: { model: Model }) {
  const t = useT();
  const navigate = useNavigate();

  if (!model.quizzesTotal) {
    return <EmptyState icon={ClipboardCheck} title={t('tasks.tab.quizzesEmptyTitle')} body={t('tasks.tab.quizzesEmptyBody')} actionLabel={t('tasks.tab.goCourses')} onAction={() => navigate('/learning/courses')} />;
  }

  return (
    <>
      {model.resume.map((item) => (
        <ResumeCard key={item.a.id} item={item} />
      ))}
      {model.toTake.length > 0 && (
        <section className="space-y-3">
          <SectionHeader title={t('tasks.tab.groupToTake')} count={model.toTake.length} />
          <QuizRows items={model.toTake} />
        </section>
      )}
      {model.finished.length > 0 && (
        <section className="space-y-3">
          <SectionHeader title={t('tasks.tab.groupFinished')} count={model.finished.length} />
          <QuizRows items={model.finished} />
        </section>
      )}
      {model.locked.length > 0 && (
        <section className="space-y-3">
          <SectionHeader title={t('tasks.tab.groupLocked')} count={model.locked.length} />
          <QuizRows items={model.locked} />
        </section>
      )}
    </>
  );
}

/* ───────────── Mock exams ───────────── */

function MocksView({ model }: { model: Model }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const national = bridge.nationalSummary?.();
  const running = model.mocks.filter((m) => m.state.status === 'inProgress');
  const rest = model.mocks.filter((m) => m.state.status !== 'inProgress');

  if (!model.mocks.length) {
    return <EmptyState icon={ScrollText} title={t('tasks.mock.emptyTitle')} body={t('tasks.mock.emptyBody')} actionLabel={t('tasks.tab.goCourses')} onAction={() => navigate('/learning/courses')} />;
  }

  return (
    <>
      <Notice tone="info" icon={ScrollText} title={t('tasks.mock.introTitle')}>
        {t('tasks.mock.introBody')}
      </Notice>
      {running.map((item) => (
        <ResumeCard key={item.a.id} item={item} />
      ))}
      <section className="space-y-3">
        <SectionHeader title={t('tasks.mock.groupCourses')} count={rest.length} />
        <ListGroup>
          {rest.map((item) => {
            const { a, state, course } = item;
            const tried = state.attemptsUsed > 0;
            const best = state.best?.scorePercent ?? 0;
            const last = state.last?.scorePercent ?? 0;
            return (
              <TaskListRow
                key={a.id}
                leading={<IconTile icon={ScrollText} tone={!tried ? 'orange' : state.best?.passed ? 'green' : 'red'} />}
                title={L(a.title)}
                context={L(course.title)}
                meta={joinDot([t('common.questionsCount', { count: a.questions.length }), fmt.duration(a.timeLimitSec), t('tasks.mock.unitsCovered', { n: new Set(a.questions.map((q) => q.unitId ?? '')).size })])}
                badge={<Badge tone={tried ? 'neutral' : 'brand'}>{t(tried ? 'tasks.mock.again' : 'tasks.mock.start')}</Badge>}
                note={tried ? joinDot([t('tasks.tab.best', { score: fmt.pct(best) }), t('tasks.mock.lastScore', { score: fmt.pct(last) }), t('tasks.mock.sittings', { count: state.attemptsUsed })]) : t('tasks.mock.notTried')}
                noteTone={!tried ? 'neutral' : state.best?.passed ? 'success' : 'warning'}
                onClick={() => navigate(`/learning/assessment/${a.id}`)}
              />
            );
          })}
        </ListGroup>
      </section>
      {national?.available && (
        <ListGroup>
          <TaskListRow
            leading={<IconTile icon={Landmark} tone="navy" />}
            title={t('tasks.mock.nationalTitle')}
            context={t('tasks.mock.nationalBody', { count: national.examsAvailable })}
            onClick={() => navigate('/national/exams')}
          />
        </ListGroup>
      )}
    </>
  );
}

/* ───────────── Exercises ───────────── */

function ExercisesView({ model }: { model: Model }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();

  if (!model.exercises.length) {
    return <EmptyState icon={Dumbbell} title={t('tasks.tab.exercisesEmptyTitle')} body={t('tasks.tab.exercisesEmptyBody')} actionLabel={t('tasks.tab.goCourses')} onAction={() => navigate('/learning/courses')} />;
  }

  return (
    <section className="space-y-3">
      <SectionHeader title={t('tasks.tab.groupPractice')} count={model.exercises.length} />
      <ListGroup>
        {model.exercises.map(({ e, course, best, tries, inProgress }) => (
          <TaskListRow
            key={e.id}
            leading={<IconTile icon={Dumbbell} tone={best ? 'green' : 'orange'} />}
            title={L(e.title)}
            context={L(course.title)}
            meta={joinDot([t(`common.level.${e.difficulty}`), t('common.minutesShort', { n: e.estimatedMin }), t('common.questionsCount', { count: e.questions.length })])}
            badge={<Badge tone={inProgress ? 'warning' : tries ? 'neutral' : 'brand'}>{t(inProgress ? 'tasks.tab.exerciseResume' : tries ? 'tasks.tab.exerciseAgain' : 'tasks.tab.exerciseStart')}</Badge>}
            note={best ? t('tasks.tab.best', { score: fmt.pct(best.scorePercent ?? 0) }) : undefined}
            noteTone="success"
            onClick={() => navigate(`/learning/exercise/${e.id}`)}
          />
        ))}
      </ListGroup>
    </section>
  );
}
