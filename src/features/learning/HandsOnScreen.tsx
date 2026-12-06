import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Check, Clock, FlaskConical, ListChecks, SearchX } from 'lucide-react';
import { Button, EmptyState, IconTile, NavBar, ProgressBar, Screen, SectionHeader, SkeletonDetail, StateSwitch, StickyFooter, cn, useAction, useBack, useScreenState } from '@/components';
import type { ID } from '@/data/types';
import { useFmt, useL, useT } from '@/i18n';
import { toggleHandsOnStep } from '@/state/actions';
import { useDb } from '@/state/db';
import { SuccessMark } from './shared';

/** L2 — the hands-on activity of a course: an ordered checklist the learner ticks off while doing the work. */
export function HandsOnScreen() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const { courseId = '' } = useParams();
  const course = useDb((s) => s.courses[courseId]);
  const screen = useScreenState('learning.handsOn');
  // Ticking a step is saved on the device first, so it also works offline.
  const toggle = useAction((stepId: ID) => toggleHandsOnStep(courseId, stepId), { offlineOk: true, delay: 0 });

  const coursePath = `/learning/course/${courseId}`;
  const backToCourse = useBack(coursePath);

  if (!course) {
    return (
      <Screen bar={<NavBar title={t('learning.handsOn.title')} fallback="/learning/courses" />}>
        <EmptyState
          icon={SearchX}
          title={t('learning.notFound.title')}
          body={t('learning.notFound.body')}
          actionLabel={t('learning.notFound.toCourses')}
          onAction={() => navigate('/learning/courses', { replace: true })}
        />
      </Screen>
    );
  }
  if (course.enrollment !== 'enrolled') return <Navigate to={`/learning/explore/${course.id}`} replace />;

  const handsOn = course.handsOn;
  if (!handsOn || handsOn.steps.length === 0) {
    return (
      <Screen bar={<NavBar title={t('learning.handsOn.title')} subtitle={L(course.title)} fallback={coursePath} />}>
        <EmptyState
          icon={FlaskConical}
          title={t('learning.handsOn.noneTitle')}
          body={t('learning.handsOn.noneBody')}
          actionLabel={t('learning.handsOn.backToCourse')}
          onAction={() => navigate(coursePath, { replace: true })}
        />
      </Screen>
    );
  }

  const total = handsOn.steps.length;
  const isDone = (id: ID) => handsOn.doneStepIds.includes(id);
  const done = handsOn.steps.filter((s) => isDone(s.id)).length;
  const complete = done === total;
  const nextIndex = handsOn.steps.findIndex((s) => !isDone(s.id));

  return (
    <Screen
      bar={<NavBar title={t('learning.handsOn.title')} subtitle={L(course.title)} fallback={coursePath} />}
      footer={
        screen.state === 'ready' ? (
          <StickyFooter>
            {complete ? (
              <Button block onClick={backToCourse}>
                {t('learning.handsOn.backToCourse')}
              </Button>
            ) : (
              <Button block icon={Check} onClick={() => toggle.run(handsOn.steps[nextIndex].id)}>
                {t('learning.handsOn.markStep', { n: nextIndex + 1 })}
              </Button>
            )}
          </StickyFooter>
        ) : undefined
      }
    >
      <StateSwitch {...screen} skeleton={<SkeletonDetail />}>
        {complete && (
          <div role="status" className="flex animate-pop-in items-center gap-3 rounded-card bg-tint-green p-4">
            <SuccessMark size={48} />
            <div className="min-w-0 flex-1">
              <p className="text-body font-bold text-success-ink">{t('learning.handsOn.completeTitle')}</p>
              <p className="mt-0.5 text-caption text-success-ink">{t('learning.handsOn.completeBody', { count: total })}</p>
            </div>
          </div>
        )}

        <header className="space-y-3">
          <div className="flex items-start gap-3">
            <IconTile icon={FlaskConical} tone="orange" size={44} />
            <h2 className="auto-dir min-w-0 flex-1 text-title font-bold text-ink">{L(handsOn.title)}</h2>
          </div>
          <p className="auto-dir text-body text-ink2">{L(handsOn.description)}</p>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-caption font-medium text-ink2">
            <span className="inline-flex items-center gap-1.5">
              <Clock size={15} className="text-ink3" aria-hidden />
              <span className="tnum">{t('learning.handsOn.estimated', { n: handsOn.estimatedMin })}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ListChecks size={15} className="text-ink3" aria-hidden />
              <span className="tnum">{t('learning.handsOn.stepsCount', { count: total })}</span>
            </span>
          </p>
        </header>

        <section className="space-y-3">
          <SectionHeader title={t('learning.handsOn.steps')} />
          <div>
            <div className="mb-1.5 flex items-center justify-between text-caption font-semibold">
              <span className="tnum text-ink2">{t('learning.handsOn.stepsProgress', { done, total })}</span>
              <span className="tnum text-ink3">{fmt.pct((done / total) * 100)}</span>
            </div>
            <ProgressBar value={(done / total) * 100} tone={complete ? 'success' : 'orange'} thick label={t('learning.handsOn.progressLabel')} />
          </div>
          <ol className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
            {handsOn.steps.map((step, i) => {
              const checked = isDone(step.id);
              return (
                <li key={step.id}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    onClick={() => toggle.run(step.id)}
                    className={cn('press flex min-h-[64px] w-full items-start gap-3 px-4 py-3.5 text-start active:bg-sunken', !checked && i === nextIndex && 'bg-tint-blue')}
                  >
                    <span
                      className={cn(
                        'tnum mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border text-caption font-bold transition-colors duration-200',
                        checked ? 'border-success bg-success text-white' : 'border-line2 bg-surface text-ink2',
                      )}
                    >
                      {checked ? <Check size={15} strokeWidth={3} aria-hidden /> : i + 1}
                    </span>
                    <span className={cn('auto-dir min-w-0 flex-1 text-body', checked ? 'text-ink3' : 'text-ink')}>{L(step.text)}</span>
                  </button>
                </li>
              );
            })}
          </ol>
          <p className="text-caption text-ink3">{t('learning.handsOn.hint')}</p>
        </section>
      </StateSwitch>
    </Screen>
  );
}
