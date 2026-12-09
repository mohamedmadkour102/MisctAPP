import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ClipboardList, Lock, Moon, Trophy } from 'lucide-react';
import { Avatar, Card, EmptyState, MeterRow, NavBar, Screen, SectionHeader, Segmented, Skeleton, SkeletonList, StatRing, StateSwitch, cn, toast, useScreenState } from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import { dayKey, parseDay } from '@/lib/time';
import { useCoach, useDose } from './shared';
import { dayDone, planProgress, setFeel, toggleExercise, useSports } from './store';
import type { Exercise, Feel, Plan, PlanDay } from './types';

const FEELS: Feel[] = ['easy', 'right', 'hard'];

/* ───────────── Day strip ───────────── */

function DayPill({ day, selected, today, onSelect }: { day: PlanDay; selected: boolean; today: boolean; onSelect: () => void }) {
  const t = useT();
  const fmt = useFmt();
  const date = parseDay(day.day);
  const done = day.exercises.filter((e) => e.done).length;
  const complete = dayDone(day);

  const state =
    day.kind === 'rest'
      ? t('sports.plan.rest')
      : day.kind === 'match'
        ? t('sports.plan.match')
        : complete
          ? t('sports.plan.complete')
          : t('sports.plan.countShort', { done, total: day.exercises.length });

  return (
    <button
      type="button"
      data-today={today || undefined}
      aria-pressed={selected}
      aria-label={`${fmt.day(date)} · ${state}`}
      onClick={onSelect}
      className={cn(
        'press flex min-h-[76px] min-w-[3.75rem] shrink-0 flex-col items-center justify-center gap-1 rounded-card border px-1.5 py-2',
        selected ? 'border-navy bg-navy text-white' : today ? 'border-orange bg-surface text-ink' : 'border-line bg-surface text-ink2',
      )}
    >
      <span className={cn('max-w-full truncate text-micro font-semibold', selected ? 'text-white/80' : 'text-ink3')}>{today ? t('common.today') : fmt.weekdayShort(date)}</span>
      <span className="tnum text-heading font-bold">{date.getDate()}</span>
      <span className="grid h-4 place-items-center">
        {day.kind === 'rest' ? (
          <Moon size={13} aria-hidden className={selected ? 'text-white/80' : 'text-ink4'} />
        ) : day.kind === 'match' ? (
          <Trophy size={13} aria-hidden className={selected ? 'text-white/80' : 'text-warning-ink'} />
        ) : complete ? (
          <span className="grid h-4 w-4 place-items-center rounded-full bg-success text-white">
            <Check size={11} strokeWidth={3.5} aria-hidden />
          </span>
        ) : (
          <span className={cn('tnum text-micro font-semibold', selected ? 'text-white/80' : 'text-ink3')}>
            {done}/{day.exercises.length}
          </span>
        )}
      </span>
    </button>
  );
}

/* ───────────── Exercises ───────────── */

function ExerciseRow({ exercise, locked, onToggle }: { exercise: Exercise; locked: boolean; onToggle: () => void }) {
  const L = useL();
  const dose = useDose();
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={exercise.done}
      disabled={locked}
      onClick={onToggle}
      className={cn('flex min-h-[64px] w-full items-center gap-3.5 px-4 py-3 text-start transition-colors', !locked && 'press active:bg-sunken', exercise.done && 'bg-tint-green/40')}
    >
      <span
        className={cn(
          'grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 transition-colors',
          exercise.done ? 'border-success bg-success text-white' : locked ? 'border-line text-ink4' : 'border-line2 text-transparent',
        )}
      >
        {locked && !exercise.done ? <Lock size={13} aria-hidden /> : <Check key={String(exercise.done)} size={17} strokeWidth={3} aria-hidden className={exercise.done ? 'animate-pop-in' : undefined} />}
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn('auto-dir block text-body font-semibold', exercise.done ? 'text-ink2' : 'text-ink')}>{L(exercise.name)}</span>
        {exercise.cue && <span className="auto-dir mt-0.5 block text-caption text-ink3">{L(exercise.cue)}</span>}
      </span>
      <span className={cn('tnum shrink-0 rounded-ctl px-2 py-1 text-caption font-bold', exercise.done ? 'bg-tint-green text-success-ink' : 'bg-tint-slate text-ink2')}>
        {dose(exercise)}
      </span>
    </button>
  );
}

function DayPanel({ plan, day }: { plan: Plan; day: PlanDay }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const coach = useCoach(plan.coachId);
  const today = dayKey(new Date());
  const locked = day.day > today;
  const done = day.exercises.filter((e) => e.done).length;
  const complete = dayDone(day);
  const coachName = coach ? L(coach.name) : t('sports.theCoach');

  const tick = (id: string) => {
    const finished = toggleExercise(day.day, id);
    if (finished === 'week') toast(t('sports.plan.weekDoneToast', { week: plan.week }), { tone: 'success' });
    else if (finished === 'day') toast(t('sports.plan.dayDoneToast', { coach: coachName }), { tone: 'success' });
  };

  return (
    <section className="space-y-3">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-caption text-ink3">{fmt.when(parseDay(day.day), false)}</p>
          <h2 className="auto-dir text-heading font-bold text-ink">{L(day.title)}</h2>
        </div>
        {day.kind === 'work' && (
          <p className="tnum shrink-0 text-caption font-semibold text-ink2">
            {t('sports.plan.dayMeta', { done, total: day.exercises.length, min: day.durationMin })}
          </p>
        )}
      </div>

      {day.note && <p className="auto-dir rounded-card bg-tint-slate p-3.5 text-caption text-ink2">{L(day.note)}</p>}

      {day.exercises.length > 0 && (
        <div className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
          {day.exercises.map((e) => (
            <ExerciseRow key={e.id} exercise={e} locked={locked} onToggle={() => tick(e.id)} />
          ))}
        </div>
      )}

      {locked && day.kind === 'work' && <p className="text-caption text-ink3">{t('sports.plan.locked', { day: fmt.day(parseDay(day.day)) })}</p>}

      {complete && (
        <div className="rounded-card bg-tint-green p-3.5 animate-fade-in">
          <p className="text-caption font-bold text-success-ink">{t('sports.plan.dayDone')}</p>
          <p className="mt-0.5 text-caption text-success-ink">{t('sports.plan.feelAsk', { coach: coachName })}</p>
          <Segmented<Feel | 'none'> className="mt-3 w-full" items={FEELS.map((f) => ({ value: f, label: t(`sports.plan.feel.${f}`) }))} value={day.feel ?? 'none'} onChange={(f) => f !== 'none' && setFeel(day.day, f)} />
          {day.feel && <p className="mt-2 text-micro font-semibold text-success-ink">{t('sports.plan.feelSent', { coach: coachName })}</p>}
        </div>
      )}
    </section>
  );
}

/* ───────────── Screen ───────────── */

function PlanSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="flex items-center gap-4">
        <Skeleton className="h-[76px] w-[76px] rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-3/5" />
          <Skeleton className="h-3 w-2/5" />
        </div>
      </div>
      <Skeleton className="h-[76px] w-full rounded-card" />
      <SkeletonList rows={4} avatar />
    </div>
  );
}

export function PlanScreen() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const screen = useScreenState('life.sports.plan');
  const plan = useSports((s) => s.plan);
  const coach = useCoach(plan?.coachId);
  const today = dayKey(new Date());
  const [picked, setPicked] = useState<string | null>(null);
  const strip = useRef<HTMLDivElement>(null);
  const ready = screen.state === 'ready' && !!plan;

  // on a narrow phone the week strip scrolls: start with today in the middle (works in both directions)
  useEffect(() => {
    const el = strip.current;
    const pill = el?.querySelector<HTMLElement>('[data-today]');
    if (!ready || !el || !pill) return;
    const a = el.getBoundingClientRect();
    const b = pill.getBoundingClientRect();
    el.scrollLeft += b.left + b.width / 2 - (a.left + a.width / 2);
  }, [ready]);

  const bar = <NavBar title={t('sports.plan.title')} fallback="/lifestyle/sports" />;

  if (!plan) {
    return (
      <Screen bar={bar}>
        <StateSwitch {...screen} skeleton={<PlanSkeleton />}>
          <EmptyState icon={ClipboardList} title={t('sports.plan.noneTitle')} body={t('sports.plan.noneBody')} actionLabel={t('sports.browse')} onAction={() => navigate('/lifestyle/sports/programs')} />
        </StateSwitch>
      </Screen>
    );
  }

  const progress = planProgress(plan);
  const fallbackDay = plan.days.find((d) => d.day === today) ?? plan.days.find((d) => d.kind === 'work' && !dayDone(d)) ?? plan.days[0];
  const day = plan.days.find((d) => d.day === picked) ?? fallbackDay;
  const weeksLeft = Math.max(0, plan.weeks - plan.week);

  return (
    <Screen bar={bar}>
      <StateSwitch {...screen} skeleton={<PlanSkeleton />}>
        <section className="flex items-center gap-4">
          <StatRing value={progress.percent} size={76} stroke={7} tone={progress.percent === 100 ? 'success' : 'orange'} label={t('sports.plan.ringLabel', { percent: progress.percent })}>
            <span className="text-body font-bold">{progress.percent}%</span>
          </StatRing>
          <div className="min-w-0 flex-1">
            <p className="tnum text-caption font-semibold text-orange-ink">{t('sports.plan.weekOf', { week: plan.week, weeks: plan.weeks })}</p>
            <h2 className="auto-dir text-title font-bold text-ink">{L(plan.title)}</h2>
            <p className="tnum mt-0.5 text-caption text-ink3">{t('sports.plan.weekCount', { done: progress.done, total: progress.total })}</p>
          </div>
        </section>

        <p className="auto-dir text-body text-ink2">{L(plan.focus)}</p>

        <div ref={strip} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" role="group" aria-label={t('sports.plan.days')}>
          {plan.days.map((d) => (
            <DayPill key={d.day} day={d} selected={d.day === day.day} today={d.day === today} onSelect={() => setPicked(d.day)} />
          ))}
        </div>

        <DayPanel plan={plan} day={day} />

        <section className="space-y-3">
          <SectionHeader title={t('sports.plan.coachNote')} />
          <Card>
            {coach && (
              <div className="flex items-center gap-3">
                <Avatar name={L(coach.name)} tone={coach.tone} size={36} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-caption font-semibold text-ink">{L(coach.name)}</p>
                  <p className="truncate text-micro text-ink3">{fmt.rel(plan.noteAt)}</p>
                </div>
              </div>
            )}
            <p className="auto-dir mt-3 text-body text-ink">{L(plan.note)}</p>
          </Card>
        </section>

        <section className="space-y-2">
          <SectionHeader title={t('sports.plan.progress')} />
          <div className="rounded-card border border-line bg-surface px-4 py-2">
            {plan.history.map((value, i) => (
              <MeterRow key={i} label={t('sports.plan.weekN', { n: i + 1 })} value={value} tone={value >= 85 ? 'success' : 'cyan'} />
            ))}
            <MeterRow label={t('sports.plan.thisWeek', { n: plan.week })} value={progress.percent} tone="orange" hint={weeksLeft > 0 ? t('sports.plan.weeksLeft', { count: weeksLeft }) : t('sports.plan.lastWeek')} />
          </div>
        </section>
      </StateSwitch>
    </Screen>
  );
}
