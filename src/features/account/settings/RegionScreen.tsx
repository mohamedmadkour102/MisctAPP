import { useEffect, useMemo, useState } from 'react';
import { Clock3, Globe } from 'lucide-react';
import { BottomSheet, IconTile, ListGroup, ListRow, NavBar, Screen, cn, useDisclosure } from '@/components';
import { makeFmt, useFmt, useLang, useT } from '@/i18n';
import type { Lang } from '@/data/types';
import { useSettings, type DateFormat, type Settings } from '@/state/settings';
import { ChoiceGroup, ChoiceRow, Group, Ltr } from '../shared';

export const ZONES: { id: string; key: string }[] = [
  { id: 'Asia/Amman', key: 'amman' },
  { id: 'Asia/Riyadh', key: 'riyadh' },
  { id: 'Asia/Dubai', key: 'dubai' },
  { id: 'Africa/Cairo', key: 'cairo' },
  { id: 'Europe/London', key: 'london' },
  { id: 'America/New_York', key: 'newYork' },
];

/** i18n key of the label for a stored time-zone setting. */
export function zoneLabelKey(timezone: string): string {
  if (timezone === 'auto') return 'account.region.auto';
  const zone = ZONES.find((z) => z.id === timezone);
  return zone ? `account.region.zones.${zone.key}` : 'account.region.otherZone';
}

const DATE_FORMATS: DateFormat[] = ['dmy', 'mdy', 'ymd'];
const WEEK_STARTS: Settings['weekStartsOn'][] = [6, 0, 1];

const deviceZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return 'UTC';
  }
};

/** "GMT+3" for a zone at a given moment (empty when the browser cannot tell). */
function offsetOf(zone: string | undefined, at: Date): string {
  try {
    return new Intl.DateTimeFormat('en-US', { timeZone: zone, timeZoneName: 'shortOffset' }).formatToParts(at).find((p) => p.type === 'timeZoneName')?.value ?? '';
  } catch {
    return '';
  }
}

function timeIn(zone: string | undefined, at: Date, lang: Lang, hour12: boolean): string {
  try {
    return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-u-nu-latn' : 'en-GB', { timeZone: zone, hour: 'numeric', minute: '2-digit', hour12 }).format(at);
  } catch {
    return '';
  }
}

function useNow(everyMs: number) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), everyMs);
    return () => window.clearInterval(id);
  }, [everyMs]);
  return now;
}

export function RegionScreen() {
  const t = useT();
  const lang = useLang();
  const fmt = useFmt();
  const now = useNow(20_000);
  const zones = useDisclosure();

  const timezone = useSettings((s) => s.timezone);
  const dateFormat = useSettings((s) => s.dateFormat);
  const hour12 = useSettings((s) => s.hour12);
  const weekStartsOn = useSettings((s) => s.weekStartsOn);
  const set = useSettings((s) => s.set);

  const device = useMemo(deviceZone, []);
  const activeZone = timezone === 'auto' ? undefined : timezone;
  const examples = useMemo(
    () => Object.fromEntries(DATE_FORMATS.map((f) => [f, makeFmt(lang, { timezone, dateFormat: f, hour12 }, t).dateNum(now)])) as Record<DateFormat, string>,
    [lang, timezone, hour12, t, now],
  );

  /** Seven consecutive days starting on a Sunday, at noon so the chosen zone cannot shift the weekday. */
  const week = useMemo(() => Array.from({ length: 7 }, (_, i) => new Date(2026, 0, 4 + ((weekStartsOn + i) % 7), 12)), [weekStartsOn]);

  const pickZone = (value: string) => {
    set({ timezone: value });
    zones.hide();
  };

  return (
    <Screen bar={<NavBar title={t('account.region.title')} fallback="/account" />}>
      <div className="rounded-card border border-line bg-surface p-4">
        <p className="overline">{t('account.region.now')}</p>
        <p className="tnum mt-1 text-display font-bold text-ink">{fmt.time(now)}</p>
        <p className="mt-0.5 text-body text-ink2">
          {fmt.dateLong(now)} · <span className="tnum">{fmt.dateNum(now)}</span>
        </p>
        <p className="mt-2 flex flex-wrap items-center gap-x-2 text-caption text-ink3">
          <Globe size={14} aria-hidden />
          {t(zoneLabelKey(timezone))}
          <Ltr>{offsetOf(activeZone, now)}</Ltr>
        </p>
      </div>

      <Group title={t('account.region.timeZone')} footnote={t('account.region.timeZoneNote')}>
        <ListRow
          leading={<IconTile icon={Clock3} tone="slate" size={36} />}
          title={t(zoneLabelKey(timezone))}
          subtitle={
            <>
              {timezone === 'auto' ? `${t('account.region.autoHint')} · ` : null}
              <Ltr>{(activeZone ?? device).replace(/_/g, ' ')}</Ltr>
            </>
          }
          chevron
          onClick={zones.show}
        />
      </Group>

      <ChoiceGroup title={t('account.region.dateFormat')}>
        {DATE_FORMATS.map((f) => (
          <ChoiceRow key={f} title={t(`account.region.formats.${f}`)} meta={<Ltr>{examples[f]}</Ltr>} selected={dateFormat === f} onSelect={() => set({ dateFormat: f })} />
        ))}
      </ChoiceGroup>

      <ChoiceGroup title={t('account.region.clock')}>
        <ChoiceRow title={t('account.region.clock12')} meta={timeIn(activeZone, now, lang, true)} selected={hour12} onSelect={() => set({ hour12: true })} />
        <ChoiceRow title={t('account.region.clock24')} meta={timeIn(activeZone, now, lang, false)} selected={!hour12} onSelect={() => set({ hour12: false })} />
      </ChoiceGroup>

      <section className="space-y-2">
        <ChoiceGroup title={t('account.region.weekStart')} footnote={t('account.region.weekStartNote')}>
          {WEEK_STARTS.map((d) => (
            <ChoiceRow key={d} title={t(`account.region.weekdays.${d}`)} selected={weekStartsOn === d} onSelect={() => set({ weekStartsOn: d })} />
          ))}
        </ChoiceGroup>
        <div className="flex rounded-card border border-line bg-surface px-1 py-2.5" aria-hidden>
          {week.map((d, i) => (
            <span key={i} className={cn('min-w-0 flex-1 truncate text-center text-micro font-semibold', i === 0 ? 'text-orange-ink' : 'text-ink3')}>
              {fmt.weekdayShort(d)}
            </span>
          ))}
        </div>
      </section>

      <BottomSheet open={zones.open} onClose={zones.hide} title={t('account.region.timeZone')} subtitle={t('account.region.timeZoneSheetHint')}>
        <div role="radiogroup" aria-label={t('account.region.timeZone')}>
          <ListGroup>
            <ChoiceRow
              title={t('account.region.auto')}
              subtitle={
                <>
                  {t('account.region.autoHint')} · <Ltr>{device.replace(/_/g, ' ')}</Ltr>
                </>
              }
              meta={timeIn(undefined, now, lang, hour12)}
              selected={timezone === 'auto'}
              onSelect={() => pickZone('auto')}
            />
            {ZONES.map((z) => (
              <ChoiceRow
                key={z.id}
                title={t(`account.region.zones.${z.key}`)}
                subtitle={<Ltr>{offsetOf(z.id, now)}</Ltr>}
                meta={timeIn(z.id, now, lang, hour12)}
                selected={timezone === z.id}
                onSelect={() => pickZone(z.id)}
              />
            ))}
          </ListGroup>
        </div>
      </BottomSheet>
    </Screen>
  );
}
