import { useCallback, useMemo } from 'react';
import type { Lang, Txt } from '@/data/types';
import { useSettings } from '@/state/settings';
import en from './locales/en';
import ar from './locales/ar';

type Dict = { [key: string]: string | Dict };
type Params = Record<string, string | number>;

function flatten(dict: Dict, prefix = '', out: Record<string, string> = {}): Record<string, string> {
  for (const [k, v] of Object.entries(dict)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'string') out[key] = v;
    else flatten(v, key, out);
  }
  return out;
}

const tables: Record<Lang, Record<string, string>> = { en: flatten(en as Dict), ar: flatten(ar as Dict) };
const plural: Record<Lang, Intl.PluralRules> = { en: new Intl.PluralRules('en'), ar: new Intl.PluralRules('ar') };
const warned = new Set<string>();

/**
 * translate('home.greeting', { name }) → interpolates {name}.
 * With a numeric `count` param it first looks for `key_zero|one|two|few|many|other` (CLDR plural category).
 */
export function translate(lang: Lang, key: string, params?: Params): string {
  const table = tables[lang];
  let text: string | undefined;
  if (params && typeof params.count === 'number') {
    text = table[`${key}_${plural[lang].select(params.count)}`] ?? table[`${key}_other`];
  }
  text ??= table[key] ?? tables.en[key];
  if (text === undefined) {
    if (import.meta.env.DEV && !warned.has(key)) {
      warned.add(key);
      console.warn(`[i18n] missing key: ${key}`);
    }
    return key;
  }
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (_, p: string) => (p in params ? String(params[p]) : `{${p}}`));
}

export type TFn = (key: string, params?: Params) => string;

export function useLang(): Lang {
  return useSettings((s) => s.lang);
}
export function useDir(): 'ltr' | 'rtl' {
  return useLang() === 'ar' ? 'rtl' : 'ltr';
}

/** UI strings. */
export function useT(): TFn {
  const lang = useLang();
  return useCallback((key, params) => translate(lang, key, params), [lang]);
}

/** Localise seeded bilingual content; learner-written strings pass through unchanged. */
export function useL(): (text: Txt | undefined | null) => string {
  const lang = useLang();
  return useCallback((text) => (text == null ? '' : typeof text === 'string' ? text : text[lang] || text.en), [lang]);
}

export const pickL = (text: Txt | undefined | null, lang: Lang) => (text == null ? '' : typeof text === 'string' ? text : text[lang] || text.en);

/* ───────────── Formatting ───────────── */

export interface Fmt {
  lang: Lang;
  /** "Thu, 3 Dec" */
  day: (iso: string | Date) => string;
  /** "3 December 2026" */
  dateLong: (iso: string | Date) => string;
  /** Numeric date in the learner's preferred order: 03/12/2026 · 12/03/2026 · 2026-12-03 */
  dateNum: (iso: string | Date) => string;
  time: (iso: string | Date) => string;
  /** "Today · 4:00 PM", "Tomorrow · 4:00 PM", "Thu, 3 Dec · 4:00 PM" */
  when: (iso: string | Date, withTime?: boolean) => string;
  /** "in 2 days" · "3 hours ago" */
  rel: (iso: string | Date) => string;
  monthYear: (d: Date) => string;
  weekdayShort: (d: Date) => string;
  /** 754 → "12:34" · 3754 → "1:02:34" */
  clock: (sec: number) => string;
  /** 540 → "9 min" · 4500 → "1 h 15 min" */
  duration: (sec: number) => string;
  num: (n: number) => string;
  pct: (n: number) => string;
  fileSize: (kb: number) => string;
}

export function makeFmt(lang: Lang, opts: { timezone: string; dateFormat: 'dmy' | 'mdy' | 'ymd'; hour12: boolean }, t: TFn): Fmt {
  // Latin digits + Gregorian calendar in both languages, matching the web portal.
  const locale = lang === 'ar' ? 'ar-u-nu-latn-ca-gregory' : 'en-GB';
  const timeZone = opts.timezone === 'auto' ? undefined : opts.timezone;
  const df = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { ...o, timeZone });
  const fDay = df({ weekday: 'short', day: 'numeric', month: 'short' });
  const fLong = df({ day: 'numeric', month: 'long', year: 'numeric' });
  const fTime = df({ hour: 'numeric', minute: '2-digit', hour12: opts.hour12 });
  const fMonthYear = df({ month: 'long', year: 'numeric' });
  const fWeekday = df({ weekday: 'short' });
  const fParts = df({ day: '2-digit', month: '2-digit', year: 'numeric' });
  const fDayKey = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
  const rtf = new Intl.RelativeTimeFormat(lang === 'ar' ? 'ar-u-nu-latn' : 'en', { numeric: 'auto' });
  const nf = new Intl.NumberFormat('en-US');
  const toDate = (x: string | Date) => (typeof x === 'string' ? new Date(x) : x);
  const p2 = (n: number) => String(n).padStart(2, '0');

  const dateNum = (x: string | Date) => {
    const parts = Object.fromEntries(fParts.formatToParts(toDate(x)).map((p) => [p.type, p.value]));
    if (opts.dateFormat === 'ymd') return `${parts.year}-${parts.month}-${parts.day}`;
    if (opts.dateFormat === 'mdy') return `${parts.month}/${parts.day}/${parts.year}`;
    return `${parts.day}/${parts.month}/${parts.year}`;
  };

  const dayDiff = (x: Date) => {
    const a = new Date(`${fDayKey.format(new Date())}T00:00:00`);
    const b = new Date(`${fDayKey.format(x)}T00:00:00`);
    return Math.round((b.getTime() - a.getTime()) / 86_400_000);
  };

  return {
    lang,
    day: (x) => fDay.format(toDate(x)),
    dateLong: (x) => fLong.format(toDate(x)),
    dateNum,
    time: (x) => fTime.format(toDate(x)),
    when: (x, withTime = true) => {
      const d = toDate(x);
      const diff = dayDiff(d);
      const label = diff === 0 ? t('common.today') : diff === 1 ? t('common.tomorrow') : diff === -1 ? t('common.yesterday') : fDay.format(d);
      return withTime ? `${label} · ${fTime.format(d)}` : label;
    },
    rel: (x) => {
      const ms = toDate(x).getTime() - Date.now();
      const abs = Math.abs(ms);
      if (abs < 60_000) return t('common.justNow');
      if (abs < 3_600_000) return rtf.format(Math.round(ms / 60_000), 'minute');
      if (abs < 86_400_000) return rtf.format(Math.round(ms / 3_600_000), 'hour');
      if (abs < 30 * 86_400_000) return rtf.format(Math.round(ms / 86_400_000), 'day');
      return fDay.format(toDate(x));
    },
    monthYear: (d) => fMonthYear.format(d),
    weekdayShort: (d) => fWeekday.format(d),
    clock: (sec) => {
      const s = Math.max(0, Math.floor(sec));
      const h = Math.floor(s / 3600);
      const m = Math.floor((s % 3600) / 60);
      return h > 0 ? `${h}:${p2(m)}:${p2(s % 60)}` : `${m}:${p2(s % 60)}`;
    },
    duration: (sec) => {
      const m = Math.max(1, Math.round(sec / 60));
      if (m < 60) return t('common.minutesShort', { n: m });
      const h = Math.floor(m / 60);
      const r = m % 60;
      return r ? t('common.hoursMinutesShort', { h, m: r }) : t('common.hoursShort', { n: h });
    },
    num: (n) => nf.format(n),
    pct: (n) => `${Math.round(n)}%`,
    fileSize: (kb) => (kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${Math.round(kb)} KB`),
  };
}

export function useFmt(): Fmt {
  const lang = useLang();
  const timezone = useSettings((s) => s.timezone);
  const dateFormat = useSettings((s) => s.dateFormat);
  const hour12 = useSettings((s) => s.hour12);
  const t = useT();
  return useMemo(() => makeFmt(lang, { timezone, dateFormat, hour12 }, t), [lang, timezone, dateFormat, hour12, t]);
}
