import { useState } from 'react';
import { cn } from '@/lib/cn';
import { ProgressBar } from './ui';

/**
 * Small, token-driven SVG charts. They render left-to-right in both languages (time axes are not
 * mirrored), and every chart exposes its values to assistive tech through an aria-label per mark.
 */

export interface BarDatum {
  label: string;
  value: number;
  /** Shown in the bubble when the bar is selected (e.g. "42 min"). */
  display?: string;
}

export function BarChart({ data, height = 148, tone = 'cyan', highlightLast, className }: { data: BarDatum[]; height?: number; tone?: 'cyan' | 'orange'; highlightLast?: boolean; className?: string }) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  const sel = active ?? (highlightLast ? data.length - 1 : null);
  const dense = data.length > 12;
  return (
    <div dir="ltr" className={cn('w-full select-none', className)}>
      <div className="relative flex items-end gap-[3px]" style={{ height }}>
        {[0.25, 0.5, 0.75, 1].map((g) => (
          <span key={g} className="pointer-events-none absolute inset-x-0 border-t border-dashed border-line" style={{ bottom: `${g * (height - 22)}px` }} />
        ))}
        {data.map((d, i) => {
          const h = Math.max(d.value > 0 ? 4 : 2, (d.value / max) * (height - 22));
          const on = sel === i;
          return (
            <button key={i} type="button" aria-label={`${d.label}: ${d.display ?? d.value}`} onClick={() => setActive(on && active !== null ? null : i)} className="relative flex h-full min-w-0 flex-1 items-end justify-center">
              {on && d.value > 0 && (
                <span className="tnum absolute z-10 whitespace-nowrap rounded-[6px] bg-ink px-1.5 py-0.5 text-micro font-bold text-surface" style={{ bottom: h + 4 }}>
                  {d.display ?? d.value}
                </span>
              )}
              <span
                className={cn('w-full max-w-[26px] rounded-t-[4px] transition-[height,background-color] duration-500', d.value === 0 ? 'bg-line' : on ? (tone === 'cyan' ? 'bg-cyan' : 'bg-orange') : tone === 'cyan' ? 'bg-cyan/45' : 'bg-orange/45')}
                style={{ height: h }}
              />
            </button>
          );
        })}
      </div>
      <div className="mt-1.5 flex gap-[3px]">
        {data.map((d, i) => (
          <span key={i} className={cn('min-w-0 flex-1 truncate text-center text-micro', sel === i ? 'font-bold text-ink' : 'text-ink3')}>
            {dense && i % Math.ceil(data.length / 6) !== 0 ? '' : d.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export interface LinePoint {
  label: string;
  value: number;
}

/** Percent trend (0–100) with an optional pass-mark guide. */
export function LineChart({ data, height = 150, threshold, thresholdLabel, className }: { data: LinePoint[]; height?: number; threshold?: number; thresholdLabel?: string; className?: string }) {
  const [active, setActive] = useState<number | null>(null);
  const W = 320;
  const H = height;
  const padX = 14;
  const padTop = 16;
  const padBottom = 8;
  const x = (i: number) => (data.length === 1 ? W / 2 : padX + (i / (data.length - 1)) * (W - padX * 2));
  const y = (v: number) => padTop + (1 - Math.max(0, Math.min(100, v)) / 100) * (H - padTop - padBottom);
  const path = data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.value).toFixed(1)}`).join(' ');
  const sel = active ?? data.length - 1;
  return (
    <div dir="ltr" className={cn('w-full select-none', className)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full overflow-visible">
        {[0, 25, 50, 75, 100].map((g) => (
          <g key={g}>
            <line x1={padX} x2={W - padX} y1={y(g)} y2={y(g)} stroke="rgb(var(--c-line))" strokeDasharray={g === 0 ? undefined : '3 4'} />
          </g>
        ))}
        {threshold != null && (
          <>
            <line x1={padX} x2={W - padX} y1={y(threshold)} y2={y(threshold)} stroke="rgb(var(--c-warning))" strokeWidth="1.2" strokeDasharray="5 4" />
            {thresholdLabel && (
              <text x={W - padX} y={y(threshold) - 4} textAnchor="end" fontSize="9.5" fontWeight="600" fill="rgb(var(--c-warning-ink))">
                {thresholdLabel}
              </text>
            )}
          </>
        )}
        {data.length > 1 && <path d={path} fill="none" stroke="rgb(var(--c-cyan))" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />}
        {data.map((d, i) => (
          <g key={i} onClick={() => setActive(i)} className="cursor-pointer">
            <circle cx={x(i)} cy={y(d.value)} r="14" fill="transparent" />
            <circle cx={x(i)} cy={y(d.value)} r={sel === i ? 5 : 3.5} fill={sel === i ? 'rgb(var(--c-orange))' : 'rgb(var(--c-surface))'} stroke={sel === i ? 'rgb(var(--c-orange))' : 'rgb(var(--c-cyan))'} strokeWidth="2">
              <title>{`${d.label}: ${Math.round(d.value)}%`}</title>
            </circle>
            {sel === i && (
              <text x={Math.max(22, Math.min(W - 22, x(i)))} y={Math.max(11, y(d.value) - 10)} textAnchor="middle" fontSize="11" fontWeight="700" fill="rgb(var(--c-ink))" className="tnum">
                {Math.round(d.value)}%
              </text>
            )}
          </g>
        ))}
      </svg>
      {data[sel] && <p className="auto-dir mt-1 truncate text-center text-micro font-medium text-ink3">{data[sel].label}</p>}
    </div>
  );
}

/** Labelled horizontal bar — mastery per chapter, grade per course. */
export function MeterRow({ label, value, hint, tone, onClick }: { label: string; value: number; hint?: string; tone?: 'cyan' | 'orange' | 'success' | 'danger'; onClick?: () => void }) {
  const auto = tone ?? (value >= 75 ? 'success' : value >= 50 ? 'cyan' : 'danger');
  const body = (
    <>
      <span className="mb-1.5 flex items-baseline justify-between gap-3">
        <span className="auto-dir min-w-0 truncate text-caption font-semibold text-ink">{label}</span>
        <span className="tnum shrink-0 text-caption font-bold text-ink">{Math.round(value)}%</span>
      </span>
      <ProgressBar value={value} tone={auto} thick />
      {hint && <span className="mt-1 block text-micro text-ink3">{hint}</span>}
    </>
  );
  return onClick ? (
    <button type="button" onClick={onClick} className="press block w-full py-2 text-start">
      {body}
    </button>
  ) : (
    <div className="py-2">{body}</div>
  );
}

/** 7-column heat strip of study days (most recent week last). */
export function StreakDots({ days, labels }: { days: { date: string; minutes: number }[]; labels: string[] }) {
  return (
    <div dir="ltr" className="flex justify-between gap-1.5">
      {days.map((d, i) => (
        <div key={d.date} className="flex flex-1 flex-col items-center gap-1.5">
          <span className={cn('grid h-8 w-8 place-items-center rounded-full text-micro font-bold', d.minutes > 0 ? 'bg-orange text-onaccent' : 'bg-sunken text-ink4')} aria-label={`${labels[i]}: ${d.minutes}`}>
            {d.minutes > 0 ? '✓' : ''}
          </span>
          <span className="text-micro text-ink3">{labels[i]}</span>
        </div>
      ))}
    </div>
  );
}
