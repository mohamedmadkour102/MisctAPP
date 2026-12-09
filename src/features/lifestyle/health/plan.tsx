import type { ReactNode } from 'react';
import { Activity, Check, CheckCircle2, EggFried, Flame, GlassWater, Moon, RotateCcw, type LucideIcon } from 'lucide-react';
import { Avatar, Button, Card, Chip, IconButton, NavBar, ProgressBar, Screen, SectionHeader, Skeleton, SkeletonList, StatRing, StateSwitch, cn, toast, useScreenState } from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import { addDays, dayKey } from '@/lib/time';
import { STREAK_GOALS, addActive, emptyLog, goalsMet, habitMet, habitStreak, resetActive, setSleep, setWater, toggleBreakfast, useHealth } from './store';
import type { HabitKey, HabitLog } from './types';

const HABITS: HabitKey[] = ['water', 'sleep', 'active', 'breakfast'];
const habitIcon: Record<HabitKey, LucideIcon> = { water: GlassWater, sleep: Moon, active: Activity, breakfast: EggFried };
const SLEEP_HOURS = [5, 6, 7, 8, 9];
const ACTIVE_STEPS = [10, 20, 30];

/** One habit of today: what it is, where it stands, and the control that logs it. */
function HabitBlock({ habit, value, met, children }: { habit: HabitKey; value: string; met: boolean; children: ReactNode }) {
  const t = useT();
  const Icon = habitIcon[habit];
  return (
    <div className="space-y-3 px-4 py-3.5">
      <div className="flex items-center gap-3">
        <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-ctl', met ? 'bg-tint-green text-success-ink' : 'bg-tint-cyan text-cyan-ink')}>
          <Icon size={18} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-body font-semibold text-ink">{t(`health.plan.habit.${habit}`)}</p>
          <p className="tnum truncate text-caption text-ink3">{value}</p>
        </div>
        {met && (
          <span className="flex shrink-0 items-center gap-1 text-caption font-semibold text-success-ink animate-fade-in">
            <CheckCircle2 size={16} aria-hidden />
            {t('health.plan.met')}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}

/* ───────────── This week ───────────── */

function WeekGrid({ logs, days }: { logs: Map<string, HabitLog>; days: Date[] }) {
  const t = useT();
  const fmt = useFmt();
  const targets = useHealth((s) => s.habits.targets);
  const todayKey = dayKey(new Date());
  return (
    <div dir="ltr" className="rounded-card border border-line bg-surface p-3">
      <div className="grid grid-cols-[1.75rem_repeat(7,minmax(0,1fr))] items-center gap-x-1 gap-y-2">
        <span />
        {days.map((d) => {
          const isToday = dayKey(d) === todayKey;
          return (
            <span key={dayKey(d)} className={cn('flex flex-col items-center text-micro', isToday ? 'font-bold text-orange-ink' : 'font-medium text-ink3')} aria-label={fmt.day(d)}>
              <span>{t(`health.plan.dow.${d.getDay()}`)}</span>
              <span className="tnum">{d.getDate()}</span>
            </span>
          );
        })}
        {HABITS.map((h) => {
          const Icon = habitIcon[h];
          return (
            <div key={h} className="contents">
              <span className="grid h-7 w-7 place-items-center text-ink3" role="img" aria-label={t(`health.plan.habit.${h}`)}>
                <Icon size={15} aria-hidden />
              </span>
              {days.map((d) => {
                const log = logs.get(dayKey(d));
                const met = habitMet(log, targets)[h];
                const some = !!log && (h === 'breakfast' ? log.breakfast : log[h] > 0);
                return (
                  <span key={dayKey(d)} className="grid place-items-center" aria-label={`${fmt.day(d)}: ${t(met ? 'health.plan.met' : 'health.plan.notMet')}`}>
                    <span className={cn('grid h-6 w-6 place-items-center rounded-full', met ? 'bg-success text-white' : some ? 'border-2 border-cyan' : 'bg-sunken')}>{met && <Check size={13} strokeWidth={3.5} aria-hidden />}</span>
                  </span>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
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
      <SkeletonList rows={4} />
    </div>
  );
}

export function HabitsScreen() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const screen = useScreenState('life.health.plan');
  const habits = useHealth((s) => s.habits);
  const nurse = useHealth((s) => s.nurse);

  const now = new Date();
  const todayKey = dayKey(now);
  const logs = new Map(habits.log.map((l) => [l.day, l]));
  const log = logs.get(todayKey) ?? emptyLog(todayKey);
  const targets = habits.targets;
  const met = habitMet(log, targets);
  const count = goalsMet(log, targets);
  const streak = habitStreak(habits, now);
  const days = Array.from({ length: 7 }, (_, i) => addDays(now, i - 6));
  const hasHistory = habits.log.some((l) => l.day !== todayKey);

  /** Run a one-tap log and mark the moment the day reaches all four habits. */
  const log1 = (fn: () => void) => {
    fn();
    const after = useHealth.getState().habits;
    const next = goalsMet(after.log.find((l) => l.day === todayKey), after.targets);
    if (next === 4 && count < 4) toast(t('health.plan.allMet'), { tone: 'success' });
  };

  return (
    <Screen bar={<NavBar title={t('health.plan.title')} fallback="/lifestyle/health" />}>
      <StateSwitch {...screen} skeleton={<PlanSkeleton />}>
        <section className="flex items-center gap-4">
          <StatRing value={(count / 4) * 100} size={76} stroke={7} tone={count === 4 ? 'success' : 'cyan'} label={t('health.plan.todayMet', { met: count })}>
            <span className="text-body font-bold">{count}/4</span>
          </StatRing>
          <div className="min-w-0 flex-1">
            <h2 className="auto-dir text-title font-bold text-ink">{L(habits.title)}</h2>
            <p className="mt-0.5 text-caption text-ink3">{t('health.plan.setBy', { nurse: L(nurse.name) })}</p>
            <p className={cn('tnum mt-1.5 flex items-center gap-1.5 text-caption font-semibold', streak > 0 ? 'text-orange-ink' : 'text-ink2')}>
              <Flame size={15} className="shrink-0" aria-hidden />
              {streak > 0 ? t('health.plan.streak', { count: streak }) : t('health.plan.streakStart')}
            </p>
          </div>
        </section>

        <section className="space-y-3">
          <SectionHeader title={t('health.plan.today')} />
          <div className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
            <HabitBlock habit="water" met={met.water} value={t('health.plan.waterValue', { n: log.water, target: targets.water })}>
              <div className="grid grid-cols-8 gap-1" role="group" aria-label={t('health.plan.habit.water')}>
                {Array.from({ length: targets.water }, (_, i) => {
                  const filled = i < log.water;
                  return (
                    <button
                      key={i}
                      type="button"
                      aria-pressed={filled}
                      aria-label={t('health.plan.glass', { n: i + 1 })}
                      onClick={() => log1(() => setWater(i + 1))}
                      className={cn('press grid min-h-[48px] place-items-center rounded-ctl transition-colors', filled ? 'bg-cyan text-onaccent' : 'bg-sunken text-ink4')}
                    >
                      <GlassWater size={18} aria-hidden />
                    </button>
                  );
                })}
              </div>
            </HabitBlock>

            <HabitBlock habit="sleep" met={met.sleep} value={log.sleep ? t('health.plan.sleepValue', { n: log.sleep, target: targets.sleep }) : t('health.plan.sleepAsk', { target: targets.sleep })}>
              <div className="flex flex-wrap gap-2">
                {SLEEP_HOURS.map((h) => (
                  <Chip key={h} selected={log.sleep === h} onClick={() => log1(() => setSleep(h))}>
                    <span className="tnum">{t(h === 9 ? 'health.plan.hoursPlus' : 'health.plan.hours', { n: h })}</span>
                  </Chip>
                ))}
              </div>
            </HabitBlock>

            <HabitBlock habit="active" met={met.active} value={t('health.plan.activeValue', { n: log.active, target: targets.active })}>
              <ProgressBar value={(log.active / targets.active) * 100} tone={met.active ? 'success' : 'cyan'} thick label={t('health.plan.habit.active')} />
              <div className="flex items-center gap-2">
                {ACTIVE_STEPS.map((m) => (
                  <Button key={m} variant="tonal" size="sm" className="flex-1" onClick={() => log1(() => addActive(m))}>
                    <span className="tnum">{t('health.plan.addMinutes', { n: m })}</span>
                  </Button>
                ))}
                <IconButton icon={RotateCcw} label={t('health.plan.resetActive')} size={18} disabled={log.active === 0} onClick={resetActive} className="h-10 w-10" />
              </div>
            </HabitBlock>

            <HabitBlock habit="breakfast" met={met.breakfast} value={t(log.breakfast ? 'health.plan.breakfastYes' : 'health.plan.breakfastAsk')}>
              <Button variant={log.breakfast ? 'outline' : 'tonal'} size="sm" block icon={log.breakfast ? Check : undefined} onClick={() => log1(toggleBreakfast)}>
                {t(log.breakfast ? 'health.plan.breakfastUndo' : 'health.plan.breakfastLog')}
              </Button>
            </HabitBlock>
          </div>
        </section>

        <section className="space-y-3">
          <SectionHeader title={t('health.plan.week')} />
          <WeekGrid logs={logs} days={days} />
          <p className="text-caption text-ink3">{hasHistory ? t('health.plan.weekHint', { n: STREAK_GOALS }) : t('health.plan.noHistory')}</p>
        </section>

        <section className="space-y-3">
          <SectionHeader title={t('health.plan.noteTitle')} />
          <Card>
            <div className="flex items-center gap-3">
              <Avatar name={L(nurse.name)} tone="cyan" size={36} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-caption font-semibold text-ink">{L(nurse.name)}</p>
                <p className="truncate text-micro text-ink3">{fmt.rel(habits.noteAt)}</p>
              </div>
            </div>
            <p className="auto-dir mt-3 text-body text-ink">{L(habits.note)}</p>
          </Card>
        </section>
      </StateSwitch>
    </Screen>
  );
}
