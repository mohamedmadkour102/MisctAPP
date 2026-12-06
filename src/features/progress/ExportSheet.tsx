import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, FileSpreadsheet, FileText, type LucideIcon } from 'lucide-react';
import { BottomSheet, Button, FileChip, ProgressBar, Segmented, cn, toast } from '@/components';
import type { FileRef, ISO } from '@/data/types';
import { DAY } from '@/lib/time';
import { useFmt, useT } from '@/i18n';
import { useDb } from '@/state/db';
import { derive, useGradeRows } from '@/state/selectors';
import { useMinutesLabel, useSimulatedProgress } from './shared';

export type RangeKey = '7' | '30' | '90';
export const RANGE_DAYS: Record<RangeKey, number> = { '7': 7, '30': 30, '90': 90 };

export type ExportFormat = 'pdf' | 'xlsx';
export interface ExportResult {
  file: FileRef;
  format: ExportFormat;
  range: RangeKey;
  at: ISO;
}

const formats: { value: ExportFormat; icon: LucideIcon }[] = [
  { value: 'pdf', icon: FileText },
  { value: 'xlsx', icon: FileSpreadsheet },
];

/** GET /learner/me/analytics/export?format — simulated: nothing is written to the device. */
export function ExportSheet({
  open,
  onClose,
  defaultRange,
  last,
  onExported,
}: {
  open: boolean;
  onClose: () => void;
  defaultRange: RangeKey;
  last: ExportResult | null;
  onExported: (result: ExportResult) => void;
}) {
  const t = useT();
  const fmt = useFmt();
  const minutesLabel = useMinutesLabel();
  const db = useDb();
  const rows = useGradeRows();
  const [format, setFormat] = useState<ExportFormat>('pdf');
  const [range, setRange] = useState<RangeKey>(defaultRange);
  const [justDone, setJustDone] = useState(false);
  const task = useSimulatedProgress(2000);

  useEffect(() => {
    if (open) {
      setRange(defaultRange);
      setJustDone(false);
    }
  }, [open, defaultRange]);

  const days = RANGE_DAYS[range];
  const scope = useMemo(() => {
    const from = Date.now() - days * DAY;
    const inRange = (iso: string) => new Date(iso).getTime() >= from;
    return {
      minutes: derive.learningMinutes(db, days),
      grades: rows.filter((r) => inRange(r.at)).length,
      sessions: Object.values(db.sessions).filter((s) => (s.status === 'ended' || s.status === 'missed') && inRange(s.startsAt)).length,
    };
  }, [db, rows, days]);

  const generate = () => {
    task.start(() => {
      const name = `Progress_Report_${db.learner.firstName.en}.${format}`;
      const sizeKb = format === 'pdf' ? 148 + scope.grades * 9 + days * 2 : 16 + scope.grades * 2 + scope.sessions;
      onExported({ file: { name, sizeKb, kind: format === 'pdf' ? 'pdf' : 'sheet' }, format, range, at: new Date().toISOString() });
      setJustDone(true);
      toast(t('progress.export.ready', { name }), { tone: 'success' });
    });
  };

  const rangeItems: { value: RangeKey; label: string }[] = [
    { value: '7', label: t('progress.range.d7') },
    { value: '30', label: t('progress.range.d30') },
    { value: '90', label: t('progress.range.d90') },
  ];

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={t('progress.export.title')}
      subtitle={t('progress.export.subtitle')}
      footer={
        justDone ? (
          <div className="flex gap-2.5">
            <Button variant="outline" className="min-w-0 flex-1" onClick={() => setJustDone(false)}>
              {t('progress.export.another')}
            </Button>
            <Button className="min-w-0 flex-1" onClick={onClose}>
              {t('common.done')}
            </Button>
          </div>
        ) : (
          <Button block loading={task.running} onClick={generate}>
            {task.running ? t('progress.export.generating') : t('progress.export.generate')}
          </Button>
        )
      }
    >
      {justDone && last ? (
        <div className="space-y-4 pb-1 animate-fade-in">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-tint-green text-success-ink">
              <CheckCircle2 size={22} aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="text-body font-semibold text-ink">{t('progress.export.doneTitle')}</p>
              <p className="text-caption text-ink3">{t('progress.export.doneBody', { range: t(`progress.range.last${last.range}`) })}</p>
            </div>
          </div>
          <FileChip file={last.file} />
          <p className="text-micro text-ink3">{t('progress.export.simulatedNote')}</p>
        </div>
      ) : task.running ? (
        <div className="space-y-3 py-4" role="status" aria-live="polite">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-body font-semibold text-ink">{t('progress.export.preparing', { format: t(`progress.export.format.${format}.name`) })}</p>
            <span className="tnum text-body font-bold text-ink">{fmt.pct(task.percent)}</span>
          </div>
          <ProgressBar value={task.percent} thick label={t('progress.export.generating')} />
          <p className="text-caption text-ink3">{t(task.percent < 40 ? 'progress.export.stepCollect' : task.percent < 80 ? 'progress.export.stepCharts' : 'progress.export.stepFile')}</p>
        </div>
      ) : (
        <div className="space-y-5">
          <fieldset>
            <legend className="mb-2 text-caption font-semibold text-ink2">{t('progress.export.formatLabel')}</legend>
            <div role="radiogroup" aria-label={t('progress.export.formatLabel')} className="grid grid-cols-2 gap-2.5">
              {formats.map(({ value, icon: Icon }) => {
                const on = format === value;
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setFormat(value)}
                    className={cn('press flex min-h-[88px] flex-col items-start rounded-card border p-3 text-start transition-colors', on ? 'border-cyan bg-tint-cyan' : 'border-line2 bg-surface')}
                  >
                    <span className="flex w-full items-center justify-between">
                      <Icon size={20} className={on ? 'text-cyan-ink' : 'text-ink3'} aria-hidden />
                      <span className={cn('grid h-5 w-5 place-items-center rounded-full border', on ? 'border-cyan-ink bg-cyan-ink' : 'border-line2')}>{on && <span className="h-2 w-2 rounded-full bg-surface" />}</span>
                    </span>
                    <span className="mt-2 text-body font-semibold text-ink">{t(`progress.export.format.${value}.name`)}</span>
                    <span className="text-micro text-ink3">{t(`progress.export.format.${value}.hint`)}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div>
            <p className="mb-2 text-caption font-semibold text-ink2">{t('progress.export.rangeLabel')}</p>
            <Segmented items={rangeItems} value={range} onChange={setRange} className="w-full" />
          </div>

          <div className="rounded-card bg-sunken p-3.5">
            <p className="text-caption font-semibold text-ink">{t('progress.export.includes')}</p>
            <ul className="mt-1.5 space-y-1 text-caption text-ink2">
              <li className="flex justify-between gap-3">
                <span>{t('progress.export.incTime')}</span>
                <span className="tnum font-semibold text-ink">{minutesLabel(scope.minutes)}</span>
              </li>
              <li className="flex justify-between gap-3">
                <span>{t('progress.export.incGrades')}</span>
                <span className="tnum font-semibold text-ink">{scope.grades}</span>
              </li>
              <li className="flex justify-between gap-3">
                <span>{t('progress.export.incAttendance')}</span>
                <span className="tnum font-semibold text-ink">{scope.sessions}</span>
              </li>
            </ul>
          </div>

          {last && (
            <div className="space-y-2">
              <p className="text-caption font-semibold text-ink2">{t('progress.export.lastTitle', { when: fmt.rel(last.at) })}</p>
              <FileChip file={last.file} />
            </div>
          )}
        </div>
      )}
    </BottomSheet>
  );
}
