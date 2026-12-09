import { useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { CalendarDays, CheckCircle2, ChevronLeft, ChevronRight } from 'lucide-react';
import { Badge, BrandBar, Button, ChevronEnd, Chip, ChipRow, EmptyState, IconButton, ListGroup, Screen, SectionHeader, Segmented, Skeleton, SkeletonList, StateSwitch, cn, useScreenState } from '@/components';
import { useDir, useFmt, useL, useLang, useT } from '@/i18n';
import type { CalendarItem, CalendarKind } from '@/data/types';
import { addDays, dayKey, startOfDay, startOfWeek } from '@/lib/time';
import { derive, useCalendarItems } from '@/state/selectors';
import { useSettings } from '@/state/settings';
import { EventSheet } from './EventSheet';
import { useLifestyleOverview } from '@/features/lifestyle/overview';
import { applyFilter, filterDot, kindFilters, kindMeta, kindsByDay, noon, type KindFilter } from './kinds';
import { setCalendarView, useCalendarPrefs, type CalendarView } from './store';

/* ───────────── Helpers ───────────── */

/** Horizontal swipe → previous / next period. Follows reading direction. */
function useSwipe(onSwipe: (step: 1 | -1) => void) {
  const dir = useDir();
  const from = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  return {
    /** True right after a swipe, so the tap that ends it does not also select a day. */
    swiped,
    handlers: {
      onPointerDown: (e: ReactPointerEvent) => {
        from.current = { x: e.clientX, y: e.clientY };
        swiped.current = false;
      },
      onPointerUp: (e: ReactPointerEvent) => {
        const s = from.current;
        from.current = null;
        if (!s) return;
        const dx = e.clientX - s.x;
        const dy = e.clientY - s.y;
        if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
        swiped.current = true;
        onSwipe(dx < 0 === (dir === 'ltr') ? 1 : -1);
      },
      onPointerCancel: () => {
        from.current = null;
      },
    },
  };
}

function Dots({ kinds }: { kinds: CalendarKind[] | undefined }) {
  return (
    <span className="flex h-1.5 items-center justify-center gap-[3px]" aria-hidden>
      {kinds?.slice(0, 3).map((k) => (
        <span key={k} className={cn('h-1.5 w-1.5 rounded-full', kindMeta[k].dot)} />
      ))}
    </span>
  );
}

type Period = 'allDay' | 'morning' | 'afternoon' | 'evening';
const periods: Period[] = ['allDay', 'morning', 'afternoon', 'evening'];

/** Where an item sits on a given day: all-day (or spilling over from another day), or by its start hour. */
function periodOf(item: CalendarItem, day: Date): Period {
  if (item.allDay || dayKey(item.startsAt) !== dayKey(day)) return 'allDay';
  const h = new Date(item.startsAt).getHours();
  return h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
}

/* ───────────── Screen ───────────── */

export function CalendarScreen() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const lang = useLang();
  const base = useCalendarItems();
  const life = useLifestyleOverview().week;
  // training sessions, trips, pre-ordered meals… planned in Lifestyle sit next to the school calendar
  const items = useMemo<CalendarItem[]>(
    () => [
      ...base,
      ...life.map((x) => ({
        id: `cal-life-${x.section}-${x.id}`,
        kind: 'life' as const,
        source: { type: 'lifestyle' as const, id: x.id },
        title: { en: x.title, ar: x.title },
        subtitle: x.detail ? { en: x.detail, ar: x.detail } : undefined,
        startsAt: x.at,
        endsAt: x.at,
        allDay: false,
        link: x.link,
      })),
    ],
    [base, life],
  );
  const view = useCalendarPrefs((s) => s.view);
  const weekStartsOn = useSettings((s) => s.weekStartsOn);
  const screen = useScreenState('calendar.root');

  const [selected, setSelected] = useState(() => startOfDay(new Date()));
  const [filter, setFilter] = useState<KindFilter>('all');
  const [open, setOpen] = useState<CalendarItem | null>(null);

  const today = startOfDay(new Date());
  const todayKey = dayKey(today);
  const selectedKey = dayKey(selected);

  const visible = useMemo(() => applyFilter(items, filter), [items, filter]);
  const dots = useMemo(() => kindsByDay(visible), [visible]);
  const dayItems = useMemo(() => derive.itemsOnDay(visible, selected), [visible, selected]);

  const weekday = useMemo(() => {
    // Arabic day names are long; calendars conventionally show their first letter.
    const f = new Intl.DateTimeFormat(lang === 'ar' ? 'ar' : 'en-GB', { weekday: lang === 'ar' ? 'narrow' : 'short' });
    return (d: Date) => f.format(d);
  }, [lang]);
  const monthShort = useMemo(() => {
    const f = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-u-nu-latn-ca-gregory' : 'en-GB', { month: 'short' });
    return (d: Date) => f.format(d);
  }, [lang]);

  /* Paging */
  const page = (step: 1 | -1) => {
    if (view === 'week') return setSelected(addDays(selected, step * 7));
    const first = new Date(selected.getFullYear(), selected.getMonth() + step, 1);
    setSelected(first.getFullYear() === today.getFullYear() && first.getMonth() === today.getMonth() ? today : first);
  };
  const swipe = useSwipe(page);
  const pick = (day: Date) => {
    if (!swipe.swiped.current) setSelected(day);
  };

  /* Grid cells */
  const weekStart = startOfWeek(selected, weekStartsOn);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const monthFirst = new Date(selected.getFullYear(), selected.getMonth(), 1);
  const gridStart = startOfWeek(monthFirst, weekStartsOn);
  const daysInMonth = new Date(selected.getFullYear(), selected.getMonth() + 1, 0).getDate();
  const lead = Math.round((monthFirst.getTime() - gridStart.getTime()) / 86_400_000);
  const monthCells = Array.from({ length: Math.ceil((lead + daysInMonth) / 7) * 7 }, (_, i) => addDays(gridStart, i));

  const dayLabel = (d: Date) => {
    const n = derive.itemsOnDay(visible, d).length;
    return n ? t('calendar.dayLabel', { date: fmt.day(noon(d)), n }) : fmt.day(noon(d));
  };

  /* Agenda */
  const groups = periods
    .map((p) => ({
      period: p,
      rows: dayItems.filter((it) => periodOf(it, selected) === p),
    }))
    .filter((g) => g.rows.length > 0);

  const now = Date.now();
  const ahead = visible.filter((it) => new Date(it.startsAt).getTime() > now);
  const nextUp = (selectedKey >= todayKey ? ahead.find((it) => dayKey(it.startsAt) > selectedKey) : undefined) ?? ahead[0];
  const upcoming = visible.filter((it) => dayKey(it.startsAt) > todayKey).slice(0, 5);

  const timeCol = 'w-[calc(3.75rem*var(--ts,1))] shrink-0 tnum';

  const agendaRow = (it: CalendarItem) => {
    const meta = kindMeta[it.kind];
    const Icon = meta.icon;
    const timed = periodOf(it, selected) !== 'allDay';
    const ends = timed && it.endsAt !== it.startsAt && dayKey(it.endsAt) === selectedKey;
    return (
      <button key={it.id} type="button" onClick={() => setOpen(it)} className="press flex min-h-[64px] w-full items-stretch gap-3 px-4 py-3 text-start active:bg-sunken">
        <span className={cn(timeCol, 'flex flex-col justify-center text-caption')}>
          {timed ? (
            <>
              <span className={cn('font-semibold', it.done ? 'text-ink3' : 'text-ink')}>{fmt.time(it.startsAt)}</span>
              {ends && <span className="text-micro text-ink3">{fmt.time(it.endsAt)}</span>}
            </>
          ) : (
            <span className="font-semibold text-ink3">{t('calendar.agenda.allDay')}</span>
          )}
        </span>
        <span className={cn('w-1 shrink-0 rounded-full', meta.dot, it.done && 'opacity-40')} aria-hidden />
        <span className="flex min-w-0 flex-1 flex-col justify-center">
          <span className={cn('auto-dir line-clamp-2 text-body font-semibold', it.done ? 'text-ink3' : 'text-ink')}>{L(it.title)}</span>
          <span className="mt-0.5 flex items-center gap-1.5 text-caption text-ink3">
            <Icon size={14} aria-hidden />
            <span className="auto-dir min-w-0 truncate">{[t(`calendar.kind.${it.kind}`), L(it.subtitle)].filter(Boolean).join(' · ')}</span>
          </span>
        </span>
        <span className="flex shrink-0 items-center">
          {it.canJoin ? (
            <Badge tone="success" dot pulse>
              {t('calendar.agenda.liveNow')}
            </Badge>
          ) : it.done ? (
            <CheckCircle2 size={20} className="text-success" aria-label={t('calendar.agenda.done')} />
          ) : (
            <ChevronEnd />
          )}
        </span>
      </button>
    );
  };

  return (
    <Screen bar={<BrandBar title={t('common.tabs.calendar')} />}>
      <StateSwitch
        {...screen}
        skeleton={
          <div className="space-y-4" aria-busy="true">
            <Skeleton className="h-11 w-40" />
            <Skeleton className="h-20 w-full rounded-card" />
            <SkeletonList rows={3} avatar={false} />
          </div>
        }
      >
        <section className="space-y-2">
          <div className="flex min-h-[44px] items-center gap-2">
            <Segmented<CalendarView>
              value={view}
              onChange={setCalendarView}
              items={[
                { value: 'week', label: t('calendar.view.week') },
                { value: 'month', label: t('calendar.view.month') },
              ]}
            />
            <span className="flex-1" />
            {selectedKey !== todayKey && (
              <Button variant="ghost" size="sm" icon={CalendarDays} onClick={() => setSelected(today)}>
                {t('common.today')}
              </Button>
            )}
          </div>

          <div className="-mx-2 flex items-center">
            <IconButton icon={ChevronLeft} flip label={t(view === 'week' ? 'calendar.nav.prevWeek' : 'calendar.nav.prevMonth')} onClick={() => page(-1)} />
            <h2 className="min-w-0 flex-1 truncate text-center text-heading font-bold text-ink" aria-live="polite">
              {fmt.monthYear(noon(selected))}
            </h2>
            <IconButton icon={ChevronRight} flip label={t(view === 'week' ? 'calendar.nav.nextWeek' : 'calendar.nav.nextMonth')} onClick={() => page(1)} />
          </div>

          {view === 'week' ? (
            <div className="-mx-3 grid touch-pan-y select-none grid-cols-7" {...swipe.handlers}>
              {weekDays.map((d) => {
                const key = dayKey(d);
                const on = key === selectedKey;
                const isToday = key === todayKey;
                return (
                  <button key={key} type="button" aria-pressed={on} aria-current={isToday ? 'date' : undefined} aria-label={dayLabel(d)} onClick={() => pick(d)} className="press flex min-h-[76px] min-w-0 flex-col items-center gap-1 rounded-card py-1.5">
                    <span className={cn('max-w-full truncate px-0.5 text-micro font-semibold', isToday ? 'text-orange-ink' : on ? 'text-ink' : 'text-ink3')}>{weekday(d)}</span>
                    <span className={cn('tnum grid h-9 w-9 place-items-center rounded-full text-body font-semibold transition-colors', on ? 'bg-navy text-white' : isToday ? 'border border-orange text-orange-ink' : 'text-ink')}>{d.getDate()}</span>
                    <Dots kinds={dots.get(key)} />
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="-mx-3 touch-pan-y select-none" {...swipe.handlers}>
              <div className="grid grid-cols-7 pb-1" aria-hidden>
                {monthCells.slice(0, 7).map((d) => (
                  <span key={d.getDay()} className="truncate px-0.5 text-center text-micro font-semibold text-ink3">
                    {weekday(d)}
                  </span>
                ))}
              </div>
              <div className="grid grid-cols-7">
                {monthCells.map((d) => {
                  const key = dayKey(d);
                  const on = key === selectedKey;
                  const isToday = key === todayKey;
                  const outside = d.getMonth() !== selected.getMonth();
                  return (
                    <button key={key} type="button" aria-pressed={on} aria-current={isToday ? 'date' : undefined} aria-label={dayLabel(d)} onClick={() => pick(d)} className="press flex min-h-[48px] min-w-0 flex-col items-center justify-center gap-0.5">
                      <span
                        className={cn(
                          'tnum grid h-8 w-8 place-items-center rounded-full text-caption font-semibold transition-colors',
                          on ? 'bg-navy text-white' : isToday ? 'border border-orange text-orange-ink' : outside ? 'text-ink4' : 'text-ink',
                        )}
                      >
                        {d.getDate()}
                      </span>
                      <span className={cn(outside && !on && 'opacity-50')}>
                        <Dots kinds={dots.get(key)} />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <ChipRow>
            {kindFilters.map((f) => (
              <Chip key={f} selected={filter === f} onClick={() => setFilter(f)}>
                {f !== 'all' && <span className={cn('h-2 w-2 rounded-full', filterDot[f], filter === f && 'ring-1 ring-white/80')} aria-hidden />}
                {f === 'all' ? t('common.all') : t(`calendar.filter.${f}`)}
              </Chip>
            ))}
          </ChipRow>
        </section>

        <section className="space-y-3">
          <SectionHeader title={selectedKey === todayKey ? t('common.today') : fmt.dateLong(noon(selected))} count={dayItems.length || undefined} />
          {dayItems.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title={t(filter === 'all' ? 'calendar.empty.title' : 'calendar.empty.titleFiltered')}
              body={nextUp ? t('calendar.empty.next', { title: L(nextUp.title), when: fmt.when(nextUp.allDay ? noon(new Date(nextUp.startsAt)) : nextUp.startsAt, !nextUp.allDay) }) : t('calendar.empty.none')}
              actionLabel={nextUp ? t('calendar.empty.goNext') : filter !== 'all' ? t('calendar.empty.showAll') : undefined}
              onAction={() => (nextUp ? setSelected(startOfDay(new Date(nextUp.startsAt))) : setFilter('all'))}
            />
          ) : (
            groups.map((g) => (
              <div key={g.period} className="space-y-1.5">
                <p className="ps-1 text-micro font-semibold text-ink3">{t(`calendar.agenda.${g.period}`)}</p>
                <ListGroup>{g.rows.map(agendaRow)}</ListGroup>
              </div>
            ))
          )}
        </section>

        {upcoming.length > 0 && (
          <section className="space-y-3">
            <SectionHeader title={t('calendar.upcoming.title')} />
            <ListGroup>
              {upcoming.map((it) => {
                const meta = kindMeta[it.kind];
                const Icon = meta.icon;
                const d = new Date(it.startsAt);
                return (
                  <button key={it.id} type="button" onClick={() => setOpen(it)} className="press flex min-h-[60px] w-full items-center gap-3 px-4 py-2.5 text-start active:bg-sunken">
                    <span className="flex w-11 shrink-0 flex-col items-center rounded-ctl bg-sunken py-1">
                      <span className="tnum text-body font-bold leading-tight text-ink">{d.getDate()}</span>
                      <span className="max-w-full truncate text-micro font-semibold text-ink3">{monthShort(d)}</span>
                    </span>
                    <span className={cn('h-9 w-1 shrink-0 rounded-full', meta.dot, it.done && 'opacity-40')} aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className={cn('auto-dir block truncate text-body font-semibold', it.done ? 'text-ink3' : 'text-ink')}>{L(it.title)}</span>
                      <span className="mt-0.5 flex items-center gap-1.5 text-caption text-ink3">
                        <Icon size={14} aria-hidden />
                        <span className="tnum min-w-0 truncate">
                          {t(`calendar.kind.${it.kind}`)} · {it.allDay ? t('calendar.agenda.allDay') : fmt.time(it.startsAt)}
                        </span>
                      </span>
                    </span>
                    {it.done ? <CheckCircle2 size={20} className="shrink-0 text-success" aria-label={t('calendar.agenda.done')} /> : <ChevronEnd />}
                  </button>
                );
              })}
            </ListGroup>
          </section>
        )}
      </StateSwitch>

      <EventSheet item={open ? (items.find((it) => it.id === open.id) ?? open) : null} onClose={() => setOpen(null)} />
    </Screen>
  );
}
