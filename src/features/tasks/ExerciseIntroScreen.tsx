import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Dumbbell, Play, RotateCcw, Timer } from 'lucide-react';
import {
  Badge,
  Button,
  ChevronEnd,
  EmptyState,
  IconTile,
  ListGroup,
  ListRow,
  NavBar,
  Notice,
  Screen,
  SectionHeader,
  SkeletonDetail,
  StateSwitch,
  StickyFooter,
  SubjectIcon,
  Switch,
  useAction,
  useScreenState,
} from '@/components';
import { bestAttempt, submittedAttempts } from '@/data/derive';
import { useFmt, useL, useT } from '@/i18n';
import { useDb } from '@/state/db';
import { secondsTaken } from './logic';
import { FactGrid, NumberedList, joinDot } from './shared';

export function ExerciseIntroScreen() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const { id = '' } = useParams();
  const db = useDb();
  const screen = useScreenState('tasks.exercise');
  const [timed, setTimed] = useState(false);
  const begin = useAction(() => true, { delay: 320 });

  const exercise = db.exercises[id];
  const history = useMemo(() => [...submittedAttempts(db, id)].reverse(), [db, id]);
  const best = useMemo(() => bestAttempt(db, id), [db, id]);
  const running = useMemo(() => Object.values(db.attempts).find((a) => a.refId === id && a.status === 'inProgress'), [db, id]);

  if (!exercise) {
    return (
      <Screen bar={<NavBar title={t('common.taskType.exercise')} fallback="/learning/tasks?view=exercises" />}>
        <EmptyState icon={Dumbbell} title={t('tasks.exercise.notFoundTitle')} body={t('tasks.exercise.notFoundBody')} actionLabel={t('tasks.backToTasks')} onAction={() => navigate('/learning/tasks?view=exercises', { replace: true })} />
      </Screen>
    );
  }

  const course = db.courses[exercise.courseId];
  const teacher = course ? db.teachers[course.teacherId] : undefined;
  const total = exercise.questions.length;
  const timerSec = exercise.optionalTimerSec;

  const start = async () => {
    if (running) {
      navigate(`/learning/exercise/${exercise.id}/run`);
      return;
    }
    if (!(await begin.run())) return;
    navigate(`/learning/exercise/${exercise.id}/run${timed && timerSec ? '?timed=1' : ''}`);
  };

  return (
    <Screen
      bar={<NavBar title={t('common.taskType.exercise')} subtitle={course ? L(course.title) : undefined} fallback="/learning/tasks?view=exercises" />}
      footer={
        screen.state === 'ready' ? (
          <StickyFooter>
            <Button block icon={running ? Play : history.length ? RotateCcw : undefined} loading={begin.pending} onClick={start}>
              {t(running ? 'tasks.exercise.resume' : history.length ? 'tasks.exercise.again' : 'tasks.exercise.start')}
            </Button>
          </StickyFooter>
        ) : undefined
      }
    >
      <StateSwitch {...screen} skeleton={<SkeletonDetail />}>
        <section className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="brand" icon={Dumbbell}>
              {t('tasks.exercise.practiceBadge')}
            </Badge>
            <Badge tone="neutral">{t(`common.level.${exercise.difficulty}`)}</Badge>
          </div>
          <h2 className="auto-dir text-title font-bold text-ink">{L(exercise.title)}</h2>
          <p className="auto-dir text-body text-ink2">{L(exercise.description)}</p>
          {course && (
            <button type="button" onClick={() => navigate(`/learning/course/${course.id}`)} className="press flex w-full items-center gap-3 rounded-card border border-line bg-surface px-3.5 py-3 text-start active:bg-sunken">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-ctl bg-tint-slate text-ink2">
                <SubjectIcon subject={course.subject} size={20} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="auto-dir block truncate text-body font-semibold text-ink">{L(course.title)}</span>
                {teacher && <span className="block truncate text-caption text-ink3">{L(teacher.name)}</span>}
              </span>
              <ChevronEnd />
            </button>
          )}
        </section>

        {running && (
          <Notice tone="warning" icon={Play} title={t('tasks.exercise.runningTitle')}>
            <span className="tnum">{t('tasks.exercise.runningBody', { n: Math.min(running.currentIndex + 1, total), total })}</span>
          </Notice>
        )}

        <section className="space-y-3">
          <SectionHeader title={t('tasks.assessment.factsTitle')} />
          <FactGrid
            facts={[
              { label: t('tasks.assessment.factQuestions'), value: total },
              { label: t('tasks.exercise.factTime'), value: t('common.minutesShort', { n: exercise.estimatedMin }) },
              { label: t('tasks.exercise.factLevel'), value: t(`common.level.${exercise.difficulty}`) },
              { label: t('tasks.exercise.factBest'), value: best ? fmt.pct(best.scorePercent ?? 0) : t('tasks.exercise.none') },
              { label: t('common.attempts'), value: history.length },
              { label: t('tasks.assessment.factXp'), value: t('common.xpGain', { n: exercise.xp }) },
            ]}
          />
          <p className="text-caption text-ink3">{t(history.length ? 'tasks.exercise.xpEarnedNote' : 'tasks.exercise.xpFirstNote')}</p>
        </section>

        {timerSec && !running ? (
          <section className="space-y-3">
            <SectionHeader title={t('tasks.exercise.optionsTitle')} />
            <ListGroup>
              <ListRow
                leading={<IconTile icon={Timer} tone={timed ? 'cyan' : 'slate'} />}
                title={t('tasks.exercise.timerTitle')}
                subtitle={t('tasks.exercise.timerBody', { time: fmt.duration(timerSec) })}
                trailing={<Switch checked={timed} onChange={setTimed} label={t('tasks.exercise.timerTitle')} />}
              />
            </ListGroup>
          </section>
        ) : null}

        <section className="space-y-3">
          <SectionHeader title={t('tasks.exercise.howTitle')} />
          <NumberedList items={[t('tasks.exercise.how1'), t('tasks.exercise.how2'), t('tasks.exercise.how3')]} />
        </section>

        {history.length > 0 && (
          <section className="space-y-3">
            <SectionHeader title={t('tasks.exercise.historyTitle')} count={history.length} />
            <ListGroup>
              {history.map((a, i) => (
                <ListRow
                  key={a.id}
                  title={t('tasks.attemptN', { n: history.length - i })}
                  subtitle={joinDot([a.submittedAt ? fmt.when(a.submittedAt) : null, t('tasks.result.tookTime', { time: fmt.clock(secondsTaken(a)) })])}
                  meta={<span className="font-bold text-ink">{fmt.pct(a.scorePercent ?? 0)}</span>}
                  trailing={best?.id === a.id && history.length > 1 ? <Badge tone="success">{t('tasks.exercise.bestBadge')}</Badge> : undefined}
                  chevron
                  onClick={() => navigate(`/learning/attempt/${a.id}`)}
                />
              ))}
            </ListGroup>
          </section>
        )}
      </StateSwitch>
    </Screen>
  );
}
