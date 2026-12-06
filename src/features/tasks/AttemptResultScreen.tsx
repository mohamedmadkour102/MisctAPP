import { useMemo, useState } from 'react';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Award, Check, CheckCircle2, ClipboardCheck, Dumbbell, LockOpen, RotateCcw, Timer, X } from 'lucide-react';
import { Badge, Button, Dialog, EmptyState, MeterRow, NavBar, Notice, Screen, SectionHeader, Skeleton, StatRing, StateSwitch, StickyFooter, cn, useAction, useScreenState } from '@/components';
import { assessmentState, unitBreakdown } from '@/data/derive';
import { useFmt, useL, useT } from '@/i18n';
import { useDb } from '@/state/db';
import { attemptNumber, attemptRef, secondsTaken, unlockedBy } from './logic';
import { StatCell, joinDot } from './shared';

export const runnerPath = (kind: 'assessment' | 'exercise', refId: string) => `/learning/${kind}/${refId}/run`;

/** /learning/attempt/:attemptId — the result of any submitted quiz or practice attempt. */
export function AttemptResultScreen() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const location = useLocation();
  const { attemptId = '' } = useParams();
  const db = useDb();
  const screen = useScreenState('tasks.result');
  const [retakeOpen, setRetakeOpen] = useState(false);
  const begin = useAction(() => true, { delay: 320 });

  const attempt = db.attempts[attemptId];
  const ref = attempt ? attemptRef(db, attempt) : undefined;
  const assessment = attempt?.kind === 'assessment' ? db.assessments[attempt.refId] : undefined;
  const state = useMemo(() => (assessment ? assessmentState(db, assessment) : undefined), [db, assessment]);
  const unlocked = useMemo(() => (attempt ? unlockedBy(db, attempt) : undefined), [db, attempt]);
  const isMock = assessment?.kind === 'mock';
  const units = useMemo(() => (attempt && isMock ? unitBreakdown(db, attempt) : []), [db, attempt, isMock]);

  if (!attempt || !ref) {
    return (
      <Screen bar={<NavBar title={t('tasks.result.title')} fallback="/learning/tasks" />}>
        <EmptyState icon={ClipboardCheck} title={t('tasks.result.notFoundTitle')} body={t('tasks.result.notFoundBody')} actionLabel={t('tasks.backToTasks')} onAction={() => navigate('/learning/tasks', { replace: true })} />
      </Screen>
    );
  }
  if (attempt.status === 'inProgress') return <Navigate replace to={runnerPath(attempt.kind, attempt.refId)} />;

  const fresh = !!(location.state as { fresh?: boolean } | null)?.fresh;
  const isExercise = attempt.kind === 'exercise';
  const course = db.courses[ref.courseId];
  const introPath = `/learning/${attempt.kind}/${attempt.refId}`;
  const reviewPath = `/learning/attempt/${attempt.id}/review`;
  const percent = attempt.scorePercent ?? 0;
  const passed = !!attempt.passed;
  const xp = attempt.xpEarned ?? 0;
  const questions = ref.questions;
  const correct = attempt.correctCount ?? 0;
  const total = attempt.totalCount ?? questions.length;
  const courseDone = !isExercise && passed && !!course?.completedAt;
  const retakeRunning = state?.status === 'inProgress';
  const canRetake = isExercise || !!state?.canStart;
  const good = isExercise || passed;

  const headline = isExercise ? t('tasks.result.exerciseTitle') : passed ? t(percent === 100 ? 'tasks.result.perfectTitle' : 'tasks.result.passedTitle') : t('tasks.result.failedTitle');
  const sub = isExercise
    ? t(percent >= 80 ? 'tasks.result.exerciseHigh' : percent >= 50 ? 'tasks.result.exerciseMid' : 'tasks.result.exerciseLow')
    : passed
      ? t(isMock ? 'tasks.mock.resultPassed' : 'tasks.result.passedBody', { pass: fmt.pct(assessment?.passPercent ?? 0) })
      : isMock
        ? t('tasks.mock.resultBelow', { pass: fmt.pct(assessment?.passPercent ?? 0) })
        : state && state.attemptsLeft > 0
        ? t('tasks.result.failedBody', { pass: fmt.pct(assessment?.passPercent ?? 0), left: t('tasks.attemptsLeft', { count: state.attemptsLeft }) })
        : t('tasks.result.failedBodyNoAttempts', { pass: fmt.pct(assessment?.passPercent ?? 0) });

  const goCourse = () => {
    if (!course) navigate('/learning/courses');
    else navigate(courseDone ? `/learning/course/${course.id}/complete` : `/learning/course/${course.id}`);
  };
  const onRetake = () => {
    if (isExercise) navigate(introPath);
    else if (retakeRunning) navigate(runnerPath('assessment', attempt.refId));
    else setRetakeOpen(true);
  };
  const confirmRetake = async () => {
    if (!(await begin.run())) return;
    setRetakeOpen(false);
    navigate(runnerPath('assessment', attempt.refId));
  };

  const retakeLabel = isExercise ? t('tasks.exercise.again') : retakeRunning ? t('tasks.assessment.resume') : t(isMock ? 'tasks.mock.again' : 'tasks.assessment.retake');

  return (
    <Screen
      bar={<NavBar title={t('tasks.result.title')} subtitle={L(ref.title)} fallback={introPath} />}
      footer={
        screen.state === 'ready' ? (
          <StickyFooter>
            <div className="space-y-2.5">
              {good ? (
                <Button block onClick={goCourse}>
                  {t(courseDone ? 'tasks.result.finishCourse' : 'tasks.result.continueCourse')}
                </Button>
              ) : (
                <Button block onClick={() => navigate(reviewPath)}>
                  {t('tasks.result.review')}
                </Button>
              )}
              <div className="flex gap-2.5">
                {good ? (
                  <Button variant="outline" className="min-w-0 flex-1" onClick={() => navigate(reviewPath)}>
                    {t('tasks.result.review')}
                  </Button>
                ) : (
                  <Button variant="outline" className="min-w-0 flex-1" onClick={goCourse}>
                    {t('tasks.result.backToCourse')}
                  </Button>
                )}
                {canRetake && (
                  <Button variant="outline" icon={RotateCcw} className="min-w-0 flex-1" onClick={onRetake}>
                    {retakeLabel}
                  </Button>
                )}
              </div>
            </div>
          </StickyFooter>
        ) : undefined
      }
    >
      <StateSwitch
        {...screen}
        skeleton={
          <div className="flex flex-col items-center gap-4 pt-4" aria-busy="true">
            <Skeleton className="h-40 w-40 rounded-full" />
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-20 w-full rounded-card" />
          </div>
        }
      >
        {/* The moment */}
        <section className={cn('flex flex-col items-center pt-2 text-center', fresh && 'animate-pop-in')}>
          <Badge tone={isExercise ? 'info' : passed ? 'success' : 'danger'} icon={isExercise ? Dumbbell : passed ? CheckCircle2 : X}>
            {isExercise ? t('tasks.result.completed') : t(passed ? 'common.status.assessment.passed' : 'common.status.assessment.failed')}
          </Badge>
          <div className="mt-4">
            <StatRing value={percent} size={164} stroke={10} tone={isExercise ? 'cyan' : passed ? 'success' : 'orange'} label={t('tasks.result.scoreLabel', { percent: fmt.pct(percent) })}>
              <span className="flex flex-col items-center">
                <span className="text-hero font-bold text-ink">{fmt.pct(percent)}</span>
                <span className="text-micro font-medium text-ink3">{t('common.score')}</span>
              </span>
            </StatRing>
          </div>
          <h2 className="mt-4 text-title font-bold text-ink">{headline}</h2>
          <p className="mt-1 max-w-[320px] text-body text-ink2">{sub}</p>
          <p className="tnum mt-2 text-caption text-ink3">
            {joinDot([isExercise ? t('common.taskType.exercise') : t(`tasks.kind.${assessment?.kind ?? 'quiz'}`), t('tasks.attemptN', { n: attemptNumber(db, attempt) }), attempt.submittedAt ? fmt.when(attempt.submittedAt) : null])}
          </p>
        </section>

        {/* Numbers */}
        <section className="space-y-2">
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line bg-line">
            <StatCell label={t('tasks.result.points')} value={t('tasks.runner.countOf', { n: attempt.earnedPoints ?? 0, total: attempt.totalPoints ?? 0 })} />
            <StatCell label={t('tasks.result.correct')} value={t('tasks.runner.countOf', { n: correct, total })} />
            <StatCell label={t('tasks.result.time')} value={fmt.clock(secondsTaken(attempt))} />
            <StatCell label={t('tasks.result.xp')} value={xp > 0 ? t('common.xpGain', { n: xp }) : t('common.xpValue', { n: 0 })} tone={xp > 0 ? 'brand' : undefined} />
          </dl>
          {xp === 0 && good && <p className="text-center text-caption text-ink3">{t(isExercise ? 'tasks.result.xpOnceExercise' : 'tasks.result.xpOnce')}</p>}
        </section>

        {/* What it changed */}
        {attempt.autoSubmitted && (
          <Notice tone="warning" icon={Timer} title={t('tasks.result.autoTitle')}>
            {t('tasks.result.autoBody')}
          </Notice>
        )}
        {unlocked && course && (
          <Notice tone="success" icon={LockOpen} title={t('tasks.result.unlockedTitle')}>
            <p className="auto-dir">{t('tasks.result.unlockedBody', { unit: t('tasks.unitN', { n: unlocked.number, title: L(unlocked.chapter.title) }) })}</p>
            {!courseDone && (
              <Button size="sm" variant="outline" className="mt-2.5" onClick={() => navigate(`/learning/course/${course.id}`)}>
                {t('tasks.result.openUnit')}
              </Button>
            )}
          </Notice>
        )}
        {courseDone && (
          <Notice tone="success" icon={Award} title={t('tasks.result.courseDoneTitle')}>
            <span className="auto-dir">{t('tasks.result.courseDoneBody', { course: L(course?.title) })}</span>
          </Notice>
        )}

        {/* Mock exams: where the marks were won and lost, unit by unit */}
        {isMock && (
          <>
            <Notice tone="info" icon={ClipboardCheck}>
              {t('tasks.mock.resultNote')}
            </Notice>
            {units.length > 1 && (
              <section className="space-y-2">
                <SectionHeader title={t('tasks.mock.byUnit')} />
                <div className="rounded-card border border-line bg-surface px-4 py-1.5">
                  {units.map((u) => (
                    <MeterRow key={u.unitId ?? 'general'} label={u.title ? L(u.title) : t('tasks.mock.generalPractice')} value={u.percent} hint={t('tasks.mock.unitScore', { correct: u.correct, total: u.total })} />
                  ))}
                </div>
                {units.some((u) => u.percent < 60) && course && (
                  <Button size="sm" variant="tonal" onClick={() => navigate(`/learning/course/${course.id}`)}>
                    {t('tasks.mock.reviseWeak')}
                  </Button>
                )}
              </section>
            )}
          </>
        )}

        {/* Per-question strip */}
        <section className="space-y-3">
          <SectionHeader title={t('tasks.result.breakdown')} action={t('tasks.result.reviewShort')} onAction={() => navigate(reviewPath)} />
          <ol className="grid grid-cols-5 gap-2.5">
            {questions.map((q, i) => {
              const ok = attempt.results?.[q.id] ?? false;
              return (
                <li key={q.id}>
                  <button
                    type="button"
                    aria-label={t(ok ? 'tasks.result.qCorrect' : 'tasks.result.qIncorrect', { n: i + 1 })}
                    onClick={() => navigate(`${reviewPath}?q=${i + 1}`)}
                    className={cn('press flex h-14 w-full flex-col items-center justify-center gap-0.5 rounded-ctl border', ok ? 'border-success/40 bg-tint-green text-success-ink' : 'border-danger/40 bg-tint-red text-danger-ink')}
                  >
                    <span className="tnum text-caption font-bold">{i + 1}</span>
                    {ok ? <Check size={14} strokeWidth={3} aria-hidden /> : <X size={14} strokeWidth={3} aria-hidden />}
                  </button>
                </li>
              );
            })}
          </ol>
          <p className="text-caption text-ink3">{t('tasks.result.breakdownHint')}</p>
        </section>
      </StateSwitch>

      {assessment && state && (
        <Dialog
          open={retakeOpen}
          onClose={() => !begin.pending && setRetakeOpen(false)}
          icon={Timer}
          title={t('tasks.assessment.confirmTitle', { kind: t(`tasks.kind.${assessment.kind}`) })}
          body={t('tasks.assessment.confirmBody', { time: fmt.duration(assessment.timeLimitSec), questions: t('common.questionsCount', { count: assessment.questions.length }) })}
          confirmLabel={t('tasks.assessment.confirmStart')}
          cancelLabel={t('tasks.assessment.notNow')}
          onConfirm={confirmRetake}
          loading={begin.pending}
        >
          <p className="tnum rounded-card bg-sunken p-3 text-caption text-ink2">{isMock ? t('tasks.mock.confirmSitting', { n: state.attemptsUsed + 1 }) : t('tasks.assessment.confirmAttempt', { n: state.attemptsUsed + 1, max: assessment.maxAttempts })}</p>
        </Dialog>
      )}
    </Screen>
  );
}
