import { useMemo, useState, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, Ban, CalendarClock, CheckCircle2, ClipboardCheck, Clock, Lock, MessageSquare, Play, RotateCcw, Timer } from 'lucide-react';
import {
  AssessmentStatusBadge,
  Badge,
  Button,
  Card,
  ChevronEnd,
  Dialog,
  EmptyState,
  ListGroup,
  ListRow,
  NavBar,
  Notice,
  Screen,
  SectionHeader,
  SkeletonDetail,
  StatRing,
  StateSwitch,
  StickyFooter,
  SubjectIcon,
  toast,
  useAction,
  useCountdown,
  useScreenState,
} from '@/components';
import { assessmentState, submittedAttempts } from '@/data/derive';
import { useFmt, useL, useT } from '@/i18n';
import { openThread, submitAttempt } from '@/state/actions';
import { useDb } from '@/state/db';
import { attemptNumber, chapterOf, lockReason, secondsTaken } from './logic';
import { countAnswered } from './questions';
import { FactGrid, NumberedList, joinDot } from './shared';

export function AssessmentIntroScreen() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const { id = '' } = useParams();
  const db = useDb();
  const screen = useScreenState('tasks.assessment');
  const [confirmOpen, setConfirmOpen] = useState(false);

  const assessment = db.assessments[id];
  const state = useMemo(() => (assessment ? assessmentState(db, assessment) : undefined), [db, assessment]);
  const history = useMemo(() => [...submittedAttempts(db, id)].reverse(), [db, id]);
  const lock = useMemo(() => (assessment && state?.status === 'locked' ? lockReason(db, assessment) : undefined), [db, assessment, state?.status]);

  const running = state?.inProgress;
  const left = useCountdown(running?.expiresAt, () => {
    if (!running) return;
    if (submitAttempt(running.id, { auto: true })) {
      toast(t('tasks.runner.timeUpToast'));
      navigate(`/learning/attempt/${running.id}`);
    }
  });
  const begin = useAction(() => true, { delay: 320 });

  if (!assessment || !state) {
    return (
      <Screen bar={<NavBar title={t('tasks.kind.quiz')} fallback="/learning/tasks?view=quizzes" />}>
        <EmptyState icon={ClipboardCheck} title={t('tasks.assessment.notFoundTitle')} body={t('tasks.assessment.notFoundBody')} actionLabel={t('tasks.backToTasks')} onAction={() => navigate('/learning/tasks?view=quizzes', { replace: true })} />
      </Screen>
    );
  }

  const course = db.courses[assessment.courseId];
  const teacher = course ? db.teachers[course.teacherId] : undefined;
  const unit = chapterOf(course, assessment.chapterId);
  const kind = t(`tasks.kind.${assessment.kind}`);
  const isMock = assessment.kind === 'mock';
  const listPath = `/learning/tasks?view=${isMock ? 'mocks' : 'quizzes'}`;
  const total = assessment.questions.length;
  const totalPoints = assessment.questions.reduce((n, q) => n + q.points, 0);
  const best = state.best;
  const s = state.status;
  const runPath = `/learning/assessment/${assessment.id}/run`;
  const overdue = !!assessment.dueAt && new Date(assessment.dueAt).getTime() < Date.now();

  const onStart = async () => {
    const ok = await begin.run();
    if (!ok) return;
    setConfirmOpen(false);
    navigate(runPath);
  };
  const messageTeacher = () => {
    if (!course) return;
    navigate(`/teachers/messages/${openThread(course.teacherId, assessment.title, { courseId: course.id })}`);
  };

  let footer: ReactNode = null;
  if (s === 'inProgress') {
    footer = (
      <Button block icon={Play} onClick={() => navigate(runPath)}>
        {t('tasks.assessment.resume')}
      </Button>
    );
  } else if (s === 'available') {
    footer = (
      <Button block onClick={() => setConfirmOpen(true)}>
        {t(`tasks.assessment.start.${assessment.kind}`)}
      </Button>
    );
  } else if (s === 'failed') {
    footer = (
      <Button block icon={RotateCcw} onClick={() => setConfirmOpen(true)}>
        {t(isMock ? 'tasks.mock.sitAgain' : 'tasks.assessment.retake')}
      </Button>
    );
  } else if (s === 'passed' && state.canStart) {
    footer = (
      <Button block variant="outline" icon={RotateCcw} onClick={() => setConfirmOpen(true)}>
        {t(isMock ? 'tasks.mock.sitAgain' : 'tasks.assessment.retakeImprove')}
      </Button>
    );
  } else if (s !== 'passed') {
    footer = (
      <Button block disabled icon={s === 'scheduled' ? CalendarClock : Lock}>
        {s === 'scheduled' && assessment.scheduledAt ? t('common.opensOn', { when: fmt.when(assessment.scheduledAt) }) : s === 'exhausted' ? t('common.status.assessment.exhausted') : t('common.status.assessment.locked')}
      </Button>
    );
  }

  return (
    <Screen
      bar={<NavBar title={kind} subtitle={course ? L(course.title) : undefined} fallback={listPath} />}
      footer={screen.state === 'ready' && footer ? <StickyFooter>{footer}</StickyFooter> : undefined}
    >
      <StateSwitch {...screen} skeleton={<SkeletonDetail />}>
        {/* Header */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="navy">{kind}</Badge>
            <AssessmentStatusBadge status={s} />
          </div>
          <h2 className="auto-dir text-title font-bold text-ink">{L(assessment.title)}</h2>
          <p className="auto-dir text-body text-ink2">{L(assessment.description)}</p>
          {course && (
            <button type="button" onClick={() => navigate(`/learning/course/${course.id}`)} className="press flex w-full items-center gap-3 rounded-card border border-line bg-surface px-3.5 py-3 text-start active:bg-sunken">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-ctl bg-tint-slate text-ink2">
                <SubjectIcon subject={course.subject} size={20} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="auto-dir block truncate text-body font-semibold text-ink">{L(course.title)}</span>
                <span className="auto-dir block truncate text-caption text-ink3">{joinDot([unit ? t('tasks.unitN', { n: unit.number, title: L(unit.chapter.title) }) : null, !unit && teacher ? L(teacher.name) : null])}</span>
              </span>
              <ChevronEnd />
            </button>
          )}
        </section>

        {isMock && (
          <Notice tone="info" icon={ClipboardCheck} title={t('tasks.mock.practiceTitle')}>
            {t('tasks.mock.practiceBody')}
          </Notice>
        )}

        {/* State */}
        {s === 'inProgress' && running && (
          <Notice tone="warning" icon={Timer} title={t('tasks.assessment.inProgressTitle')}>
            <span className="tnum">{left != null ? t('tasks.assessment.inProgressBody', { time: fmt.clock(left), n: countAnswered(assessment.questions, running.answers), total }) : t('tasks.assessment.inProgressUntimed', { n: countAnswered(assessment.questions, running.answers), total })}</span>
          </Notice>
        )}
        {s === 'locked' && (
          <Notice tone="warning" icon={Lock} title={t('tasks.assessment.lockedTitle')}>
            <p>{lock?.gate ? t('tasks.lock.passFirst', { title: L(lock.gate.title) }) : lock?.notEnrolled ? t('tasks.lock.notEnrolled') : t('tasks.lock.generic')}</p>
            {lock?.gate && (
              <Button size="sm" variant="outline" className="mt-2.5" onClick={() => navigate(`/learning/assessment/${lock.gate!.id}`)}>
                {t('tasks.lock.openGate')}
              </Button>
            )}
          </Notice>
        )}
        {s === 'scheduled' && assessment.scheduledAt && (
          <Notice tone="info" icon={CalendarClock} title={t('tasks.assessment.scheduledTitle', { when: fmt.when(assessment.scheduledAt) })}>
            <p>{t('tasks.assessment.scheduledBody', { rel: fmt.rel(assessment.scheduledAt) })}</p>
            <Button size="sm" variant="outline" className="mt-2.5" onClick={() => navigate('/calendar')}>
              {t('tasks.assessment.viewCalendar')}
            </Button>
          </Notice>
        )}
        {s === 'exhausted' && (
          <Notice tone="danger" icon={Ban} title={t('tasks.assessment.exhaustedTitle')}>
            <p>{t('tasks.assessment.exhaustedBody', { n: assessment.maxAttempts })}</p>
            {course && (
              <Button size="sm" variant="outline" icon={MessageSquare} className="mt-2.5" onClick={messageTeacher}>
                {t('tasks.assessment.messageTeacher')}
              </Button>
            )}
          </Notice>
        )}
        {s === 'failed' && !isMock && (
          <Notice tone="warning" icon={RotateCcw} title={t('tasks.assessment.failedTitle')}>
            {t('tasks.assessment.failedBody', { pass: fmt.pct(assessment.passPercent), left: t('tasks.attemptsLeft', { count: state.attemptsLeft }) })}
          </Notice>
        )}
        {s === 'failed' && isMock && (
          <Notice tone="warning" icon={RotateCcw} title={t('tasks.mock.belowTitle')}>
            {t('tasks.mock.belowBody', { pass: fmt.pct(assessment.passPercent) })}
          </Notice>
        )}
        {s === 'passed' && !isMock && (
          <Notice tone="success" icon={CheckCircle2} title={t('tasks.assessment.passedTitle')}>
            {t(state.canStart ? 'tasks.assessment.passedBodyRetake' : 'tasks.assessment.passedBody')}
          </Notice>
        )}
        {s === 'available' && assessment.dueAt && (
          <Notice tone={overdue ? 'danger' : 'info'} icon={overdue ? AlertTriangle : Clock}>
            <span className="font-semibold">{t(overdue ? 'tasks.assignment.wasDueLine' : 'tasks.assignment.dueLineRel', { when: fmt.when(assessment.dueAt), rel: fmt.rel(assessment.dueAt) })}</span>
          </Notice>
        )}

        {/* Best result */}
        {best && (
          <section className="space-y-3">
            <SectionHeader title={t('tasks.assessment.bestTitle')} />
            <Card onClick={() => navigate(`/learning/attempt/${best.id}`)}>
              <span className="flex items-center gap-3">
              <StatRing value={best.scorePercent ?? 0} size={60} stroke={6} tone={best.passed ? 'success' : 'orange'}>
                <span className="text-caption font-bold">{fmt.pct(best.scorePercent ?? 0)}</span>
              </StatRing>
              <span className="min-w-0 flex-1">
                <span className="tnum block text-body font-semibold text-ink">{t('tasks.assessment.pointsOf', { earned: best.earnedPoints ?? 0, total: best.totalPoints ?? totalPoints })}</span>
                <span className="tnum block truncate text-caption text-ink3">{joinDot([t('tasks.attemptN', { n: attemptNumber(db, best) }), best.submittedAt ? fmt.when(best.submittedAt, false) : null])}</span>
              </span>
              <Badge tone={best.passed ? 'success' : 'danger'}>{t(best.passed ? 'common.status.assessment.passed' : 'common.status.assessment.failed')}</Badge>
              <ChevronEnd />
              </span>
            </Card>
          </section>
        )}

        {/* Key facts */}
        <section className="space-y-3">
          <SectionHeader title={t('tasks.assessment.factsTitle')} />
          <FactGrid
            facts={[
              { label: t('tasks.assessment.factQuestions'), value: total },
              { label: t('tasks.assessment.factTime'), value: fmt.duration(assessment.timeLimitSec) },
              { label: t('tasks.assessment.factPass'), value: fmt.pct(assessment.passPercent) },
              { label: t('common.attempts'), value: isMock ? t('tasks.mock.sittings', { count: state.attemptsUsed }) : t('tasks.assessment.attemptsUsed', { used: state.attemptsUsed, max: assessment.maxAttempts }) },
              { label: t('tasks.assessment.factPoints'), value: totalPoints },
              { label: t('tasks.assessment.factXp'), value: t('common.xpGain', { n: assessment.xp }) },
            ]}
          />
          {isMock ? (
            <p className="text-caption text-ink3">{t('tasks.mock.unlimited')}</p>
          ) : (
            state.attemptsLeft > 0 && s !== 'locked' && <p className="text-caption text-ink3">{joinDot([t('tasks.attemptsLeft', { count: state.attemptsLeft }), t('tasks.assessment.bestCounts')])}</p>
          )}
        </section>

        {assessment.instructions.length > 0 && (
          <section className="space-y-3">
            <SectionHeader title={t('tasks.instructions')} />
            <NumberedList items={assessment.instructions.map((x) => L(x))} />
          </section>
        )}

        {/* History */}
        {history.length > 0 && (
          <section className="space-y-3">
            <SectionHeader title={t('tasks.assessment.historyTitle')} count={history.length} />
            <ListGroup>
              {history.map((a, i) => (
                <ListRow
                  key={a.id}
                  title={t('tasks.attemptN', { n: history.length - i })}
                  subtitle={joinDot([a.submittedAt ? fmt.when(a.submittedAt) : null, t('tasks.result.tookTime', { time: fmt.clock(secondsTaken(a)) }), a.autoSubmitted ? t('tasks.result.autoShort') : null])}
                  meta={<span className="font-bold text-ink">{fmt.pct(a.scorePercent ?? 0)}</span>}
                  trailing={<Badge tone={a.passed ? 'success' : 'danger'}>{t(a.passed ? 'common.status.assessment.passed' : 'common.status.assessment.failed')}</Badge>}
                  chevron
                  onClick={() => navigate(`/learning/attempt/${a.id}`)}
                />
              ))}
            </ListGroup>
          </section>
        )}
      </StateSwitch>

      <Dialog
        open={confirmOpen}
        onClose={() => !begin.pending && setConfirmOpen(false)}
        icon={Timer}
        title={t('tasks.assessment.confirmTitle', { kind })}
        body={t('tasks.assessment.confirmBody', { time: fmt.duration(assessment.timeLimitSec), questions: t('common.questionsCount', { count: total }) })}
        confirmLabel={t('tasks.assessment.confirmStart')}
        cancelLabel={t('tasks.assessment.notNow')}
        onConfirm={onStart}
        loading={begin.pending}
      >
        <p className="tnum rounded-card bg-sunken p-3 text-caption text-ink2">{isMock ? t('tasks.mock.confirmSitting', { n: state.attemptsUsed + 1 }) : t('tasks.assessment.confirmAttempt', { n: state.attemptsUsed + 1, max: assessment.maxAttempts })}</p>
      </Dialog>
    </Screen>
  );
}
