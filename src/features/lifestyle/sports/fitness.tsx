import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, CalendarClock, Minus, TrendingDown, TrendingUp } from 'lucide-react';
import { Badge, Chip, ChipRow, EmptyState, LineChart, NavBar, ProgressBar, Screen, SectionHeader, Skeleton, SkeletonList, StateSwitch, cn, useScreenState } from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import { useSports } from './store';
import type { FitnessMetric, FitnessTest } from './types';

const METRICS: FitnessMetric[] = ['sprint', 'beep', 'pushups', 'reach'];
/** For the sprint a lower time is the better result. */
const LOWER_IS_BETTER: Record<FitnessMetric, boolean> = { sprint: true, beep: false, pushups: false, reach: false };
const DECIMALS: Record<FitnessMetric, number> = { sprint: 1, beep: 1, pushups: 0, reach: 0 };
const TARGET = 60;

const overall = (test: FitnessTest) => Math.round(METRICS.reduce((n, m) => n + test.scores[m], 0) / METRICS.length);

function MetricRow({ metric, test, previous }: { metric: FitnessMetric; test: FitnessTest; previous?: FitnessTest }) {
  const t = useT();
  const value = test.values[metric];
  const score = test.scores[metric];
  const raw = previous ? value - previous.values[metric] : 0;
  const diff = Math.abs(raw);
  const improved = previous ? (LOWER_IS_BETTER[metric] ? raw < 0 : raw > 0) : false;
  const same = !previous || diff < 0.05;
  const Icon = same ? Minus : improved ? TrendingUp : TrendingDown;
  const change = !previous ? t('sports.fitness.first') : same ? t('sports.fitness.same') : t(`sports.fitness.delta.${metric}.${improved ? 'better' : 'worse'}`, { n: diff.toFixed(DECIMALS[metric]) });

  return (
    <div className="px-4 py-3.5">
      <div className="flex items-baseline justify-between gap-3">
        <p className="min-w-0 truncate text-body font-semibold text-ink">{t(`sports.fitness.metric.${metric}`)}</p>
        <p className="tnum shrink-0 text-body font-bold text-ink">{t(`sports.fitness.unit.${metric}`, { n: value.toFixed(DECIMALS[metric]) })}</p>
      </div>
      <ProgressBar className="mt-2" value={score} tone={score >= TARGET ? 'success' : 'cyan'} thick label={t(`sports.fitness.metric.${metric}`)} />
      <div className="mt-1.5 flex items-center justify-between gap-3 text-caption">
        <span className={cn('flex min-w-0 items-center gap-1.5 font-medium', same ? 'text-ink3' : improved ? 'text-success-ink' : 'text-warning-ink')}>
          <Icon size={14} className="shrink-0" aria-hidden />
          <span className="tnum truncate">{change}</span>
        </span>
        <span className="tnum shrink-0 text-ink3">{t('sports.fitness.scoreOf', { score })}</span>
      </div>
    </div>
  );
}

function FitnessSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <Skeleton className="h-16 w-2/3" />
      <Skeleton className="h-40 w-full rounded-card" />
      <SkeletonList rows={4} avatar={false} />
    </div>
  );
}

export function FitnessScreen() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const screen = useScreenState('life.sports.fitness');
  const tests = useSports((s) => s.fitness);
  const nextTest = useSports((s) => s.nextFitnessTest);
  const [picked, setPicked] = useState<string | null>(null);

  const bar = <NavBar title={t('sports.fitness.title')} fallback="/lifestyle/sports" />;

  if (!tests.length) {
    return (
      <Screen bar={bar}>
        <StateSwitch {...screen} skeleton={<FitnessSkeleton />}>
          <EmptyState icon={Activity} title={t('sports.fitness.emptyTitle')} body={t('sports.fitness.emptyBody', { when: fmt.day(nextTest) })} actionLabel={t('sports.fitness.emptyAction')} onAction={() => navigate('/lifestyle/sports')} />
        </StateSwitch>
      </Screen>
    );
  }

  const latest = tests[tests.length - 1];
  const index = Math.max(0, picked ? tests.findIndex((x) => x.id === picked) : tests.length - 1);
  const test = tests[index] ?? latest;
  const previous = index > 0 ? tests[index - 1] : undefined;
  const score = overall(latest);
  const before = tests.length > 1 ? overall(tests[tests.length - 2]) : undefined;
  const gain = before != null ? score - before : 0;

  return (
    <Screen bar={bar}>
      <StateSwitch {...screen} skeleton={<FitnessSkeleton />}>
        <section>
          <p className="text-caption text-ink3">{t('sports.fitness.overall')}</p>
          <div className="mt-1 flex flex-wrap items-end gap-x-3 gap-y-1">
            <p className="tnum text-hero font-bold text-ink">
              {score}
              <span className="text-heading font-semibold text-ink3"> / 100</span>
            </p>
            {before != null && gain !== 0 && (
              <Badge tone={gain > 0 ? 'success' : 'warning'} icon={gain > 0 ? TrendingUp : TrendingDown} className="mb-2">
                {t(gain > 0 ? 'sports.fitness.gainUp' : 'sports.fitness.gainDown', { n: Math.abs(gain) })}
              </Badge>
            )}
          </div>
          <p className="auto-dir tnum mt-1 text-caption text-ink2">
            {L(latest.label)} · {t('sports.fitness.testedOn', { when: fmt.dateLong(latest.at) })}
          </p>
        </section>

        {tests.length > 1 && (
          <section className="rounded-card border border-line bg-surface p-4">
            <LineChart data={tests.map((x) => ({ label: L(x.label), value: overall(x) }))} threshold={TARGET} thresholdLabel={t('sports.fitness.target')} height={140} />
          </section>
        )}

        <section className="space-y-3">
          <SectionHeader title={t('sports.fitness.results')} />
          {tests.length > 1 && (
            <ChipRow>
              {tests
                .slice()
                .reverse()
                .map((x) => (
                  <Chip key={x.id} selected={x.id === test.id} onClick={() => setPicked(x.id)}>
                    {L(x.label)}
                  </Chip>
                ))}
            </ChipRow>
          )}
          <div className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
            {METRICS.map((m) => (
              <MetricRow key={m} metric={m} test={test} previous={previous} />
            ))}
          </div>
          <p className="text-caption text-ink3">{t('sports.fitness.scoreHint')}</p>
        </section>

        <p className="flex items-start gap-2.5 rounded-card bg-tint-slate p-3.5 text-caption text-ink2">
          <CalendarClock size={16} className="mt-px shrink-0 text-ink3" aria-hidden />
          <span className="tnum min-w-0 flex-1">{t('sports.fitness.next', { when: fmt.day(nextTest) })}</span>
        </p>
      </StateSwitch>
    </Screen>
  );
}
