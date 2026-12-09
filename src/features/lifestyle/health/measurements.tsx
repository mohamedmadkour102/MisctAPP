import { useState } from 'react';
import { CalendarClock, Ear, Eye, Smile, type LucideIcon } from 'lucide-react';
import { Badge, BottomSheet, ChevronEnd, IconTile, KeyValue, ListGroup, NavBar, Screen, SectionHeader, Segmented, Skeleton, SkeletonList, StateSwitch, useScreenState } from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import { PrivacyLine, TrendChart } from './shared';
import { SCREENING_NAME, bmi, useHealth } from './store';
import type { Measurement, ScreeningKind } from './types';

type Metric = 'height' | 'weight' | 'bmi';
const METRICS: Metric[] = ['height', 'weight', 'bmi'];
const valueOf = (m: Measurement, metric: Metric) => (metric === 'height' ? m.heightCm : metric === 'weight' ? m.weightKg : Math.round(bmi(m) * 10) / 10);
const one = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

const screeningIcon: Record<ScreeningKind, LucideIcon> = { vision: Eye, dental: Smile, hearing: Ear };

function MeasuresSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-44 w-full rounded-card" />
      <SkeletonList rows={3} avatar={false} />
    </div>
  );
}

export function MeasurementsScreen() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const screen = useScreenState('life.health.measurements');
  const measurements = useHealth((s) => s.measurements);
  const screenings = useHealth((s) => s.screenings);
  const nurse = useHealth((s) => s.nurse);
  const [metric, setMetric] = useState<Metric>('height');
  const [openId, setOpenId] = useState<string | null>(null);

  const latest = measurements[measurements.length - 1];
  const first = measurements[0];
  const unit = metric === 'height' ? t('health.unit.cm') : metric === 'weight' ? t('health.unit.kg') : '';
  const growth = latest && first && measurements.length > 1 ? valueOf(latest, metric) - valueOf(first, metric) : undefined;
  const opened = screenings.find((s) => s.id === openId);
  const soon = (iso: string) => new Date(iso).getTime() < Date.now() + 30 * 24 * 60 * 60_000;

  return (
    <Screen bar={<NavBar title={t('health.measures.title')} fallback="/lifestyle/health" />}>
      <StateSwitch {...screen} skeleton={<MeasuresSkeleton />}>
        <section className="space-y-3">
          <SectionHeader title={t('health.measures.growth')} />
          <Segmented className="w-full" items={METRICS.map((m) => ({ value: m, label: t(`health.measures.metric.${m}`) }))} value={metric} onChange={setMetric} />
          {latest && (
            <div className="rounded-card border border-line bg-surface p-4">
              <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
                <p className="tnum text-display font-bold text-ink">
                  {one(valueOf(latest, metric))}
                  {unit && <span className="text-body font-semibold text-ink3"> {unit}</span>}
                </p>
                {growth != null && Math.abs(growth) >= 0.05 && (
                  <p className="tnum pb-1 text-caption font-semibold text-ink2">{t('health.measures.change', { n: `${growth > 0 ? '+' : '−'}${one(Math.round(Math.abs(growth) * 10) / 10)}${unit ? ` ${unit}` : ''}`, label: L(first.label) })}</p>
                )}
              </div>
              {measurements.length > 1 ? (
                <div className="mt-3">
                  <TrendChart points={measurements.map((m) => ({ label: L(m.label), value: valueOf(m, metric) }))} unit={unit} />
                </div>
              ) : (
                <p className="mt-2 text-caption text-ink3">{t('health.measures.firstOnly')}</p>
              )}
            </div>
          )}
          <ListGroup>
            {measurements
              .slice()
              .reverse()
              .map((m) => (
                <div key={m.id} className="flex items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="auto-dir truncate text-body font-medium text-ink">{L(m.label)}</p>
                    <p className="tnum mt-0.5 text-caption text-ink3">{fmt.dateLong(m.at)}</p>
                  </div>
                  <div className="shrink-0 text-end">
                    <p className="tnum text-caption font-semibold text-ink">
                      {one(m.heightCm)} {t('health.unit.cm')} · {one(m.weightKg)} {t('health.unit.kg')}
                    </p>
                    <p className="tnum mt-0.5 text-caption text-ink3">{t('health.measures.bmiValue', { n: bmi(m).toFixed(1) })}</p>
                  </div>
                </div>
              ))}
          </ListGroup>
          <p className="text-caption text-ink3">{t('health.measures.note', { nurse: L(nurse.name) })}</p>
        </section>

        <section className="space-y-3">
          <SectionHeader title={t('health.measures.screenings')} count={screenings.length} />
          <ListGroup>
            {screenings.map((s) => {
              const dueSoon = soon(s.nextDue);
              return (
                <button key={s.id} type="button" onClick={() => setOpenId(s.id)} className="press flex min-h-[64px] w-full items-center gap-3 px-4 py-3 text-start active:bg-sunken">
                  <IconTile icon={screeningIcon[s.kind]} tone="blue" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-body font-medium text-ink">{L(SCREENING_NAME[s.kind])}</span>
                    <span className="auto-dir mt-0.5 block truncate text-caption text-ink2">{s.result ? L(s.result) : t('health.measures.notYet')}</span>
                    <span className="tnum mt-0.5 block truncate text-caption text-ink3">{t('health.measures.nextDue', { when: fmt.dateLong(s.nextDue) })}</span>
                  </span>
                  {dueSoon && (
                    <Badge tone="warning" icon={CalendarClock}>
                      {t('health.measures.dueSoon')}
                    </Badge>
                  )}
                  <ChevronEnd />
                </button>
              );
            })}
          </ListGroup>
          <PrivacyLine />
        </section>
      </StateSwitch>

      {opened && (
        <BottomSheet open onClose={() => setOpenId(null)} title={L(SCREENING_NAME[opened.kind])} subtitle={L(nurse.room)}>
          <div className="space-y-4 pb-2">
            <ListGroup>
              <KeyValue label={t('health.measures.result')} value={opened.result ? L(opened.result) : t('health.measures.notYet')} />
              {opened.lastAt && <KeyValue label={t('health.measures.lastDone')} value={<span className="tnum">{fmt.dateLong(opened.lastAt)}</span>} />}
              <KeyValue label={t('health.measures.next')} value={<span className="tnum">{fmt.dateLong(opened.nextDue)}</span>} />
            </ListGroup>
            {opened.note && <p className="auto-dir rounded-card bg-tint-slate p-3.5 text-caption text-ink2">{L(opened.note)}</p>}
            <p className="text-caption text-ink3">{t('health.measures.screeningHint')}</p>
          </div>
        </BottomSheet>
      )}
    </Screen>
  );
}
