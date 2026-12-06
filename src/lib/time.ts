import type { Day, ISO } from '@/data/types';
import type { Rel } from '@/data/content/seedTypes';

export const MIN = 60_000;
export const HOUR = 60 * MIN;
export const DAY = 24 * HOUR;

/** Local calendar day key (YYYY-MM-DD). */
export function dayKey(d: Date | ISO): Day {
  const x = typeof d === 'string' ? new Date(d) : d;
  const p = (n: number) => String(n).padStart(2, '0');
  return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}`;
}
export function parseDay(day: Day): Date {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d);
}
export function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}
export function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}
export function startOfWeek(d: Date, weekStartsOn = 0): Date {
  const x = startOfDay(d);
  const diff = (x.getDay() - weekStartsOn + 7) % 7;
  return addDays(x, -diff);
}
export function daysBetween(a: Date, b: Date): number {
  return Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / DAY);
}
export const isSameDay = (a: Date | ISO, b: Date | ISO) => dayKey(a) === dayKey(b);

/** Resolve a relative seed time against "now". */
export function resolveRel(rel: Rel, now: Date): Date {
  const x = new Date(now);
  if (rel.d) x.setDate(x.getDate() + rel.d);
  if (rel.h) x.setTime(x.getTime() + rel.h * HOUR);
  if (rel.min) x.setTime(x.getTime() + rel.min * MIN);
  if (rel.t) {
    const [h, m] = rel.t.split(':').map(Number);
    x.setHours(h, m, 0, 0);
  } else if (rel.h || rel.min) {
    // keep "today-ish" times on tidy 5-minute marks
    x.setMinutes(Math.round(x.getMinutes() / 5) * 5, 0, 0);
  } else {
    x.setSeconds(0, 0);
  }
  return x;
}
export const relIso = (rel: Rel, now: Date): ISO => resolveRel(rel, now).toISOString();

const ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Shift every ISO date-time / day string inside a JSON-like value by whole days (keeps the demo "current"). */
export function shiftDatesDeep<T>(value: T, days: number): T {
  if (!days) return value;
  const walk = (v: unknown): unknown => {
    if (typeof v === 'string') {
      if (ISO_RE.test(v)) return addDays(new Date(v), days).toISOString();
      if (DAY_RE.test(v)) return dayKey(addDays(parseDay(v), days));
      return v;
    }
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === 'object') {
      const out: Record<string, unknown> = {};
      for (const [k, val] of Object.entries(v)) out[k] = k === 'dateOfBirth' || k === 'dataUrl' ? val : walk(val);
      return out;
    }
    return v;
  };
  return walk(value) as T;
}
