import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, ClipboardList, LayoutGrid, Trophy } from 'lucide-react';
import { Button, Card, ChevronEnd, IconTile, ListGroup, ListRow, NavBar, Screen, SectionHeader, Skeleton, SkeletonList, StatRing, StateSwitch, useScreenState } from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import { dayKey } from '@/lib/time';
import { ParentStrip } from '../shared';
import { AnswerBar, AnswerMark, KindBadge, SessionFacts, SessionSheet, SportTile } from './shared';
import { WEEK_MS, inSquad, isMine, planProgress, upcomingItems, useSports, type WeekItem } from './store';
import type { SportKey } from './types';

function useSportOf(): (programId: string) => SportKey {
  const programs = useSports((s) => s.programs);
  return (programId) => programs.find((p) => p.id === programId)?.sport ?? 'pe';
}

/* ───────────── Next up ───────────── */

function NextUp({ item }: { item: WeekItem }) {
  const L = useL();
  const sportOf = useSportOf();
  return (
    <Card as="section" className="space-y-4">
      <div className="flex items-start gap-3">
        <SportTile sport={sportOf(item.programId)} size={44} />
        <div className="min-w-0 flex-1">
          <h2 className="auto-dir text-heading font-bold text-ink">{L(item.title)}</h2>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <KindBadge kind={item.kind} />
            {item.competition && <span className="auto-dir min-w-0 truncate text-caption text-ink3">{L(item.competition)}</span>}
          </div>
        </div>
      </div>
      <SessionFacts item={item} />
      <AnswerBar item={item} />
    </Card>
  );
}

/* ───────────── My week ───────────── */

function WeekRow({ item, onOpen }: { item: WeekItem; onOpen: () => void }) {
  const L = useL();
  const fmt = useFmt();
  return (
    <button type="button" onClick={onOpen} className="press flex min-h-[60px] w-full items-center gap-3 px-4 py-3 text-start active:bg-sunken">
      <span className="tnum w-[4.25rem] shrink-0 text-caption font-semibold text-ink2">{fmt.time(item.at)}</span>
      <span className="min-w-0 flex-1">
        <span className="auto-dir block truncate text-body font-medium text-ink">{L(item.title)}</span>
        <span className="auto-dir mt-0.5 block truncate text-caption text-ink3">{L(item.place)}</span>
      </span>
      <AnswerMark item={item} />
      <ChevronEnd />
    </button>
  );
}

function MyWeek({ items, onOpen }: { items: WeekItem[]; onOpen: (key: string) => void }) {
  const t = useT();
  const fmt = useFmt();
  const days = useMemo(() => {
    const map = new Map<string, WeekItem[]>();
    for (const it of items) {
      const k = dayKey(it.at);
      map.set(k, [...(map.get(k) ?? []), it]);
    }
    return [...map.entries()];
  }, [items]);

  return (
    <section className="space-y-3">
      <SectionHeader title={t('sports.home.week')} count={items.length} />
      {days.map(([day, list]) => (
        <div key={day} className="space-y-1.5">
          <p className="text-caption font-semibold text-ink2">{fmt.when(list[0].at, false)}</p>
          <ListGroup>
            {list.map((it) => (
              <WeekRow key={it.key} item={it} onOpen={() => onOpen(it.key)} />
            ))}
          </ListGroup>
        </div>
      ))}
    </section>
  );
}

/* ───────────── Training plan teaser ───────────── */

function PlanTeaser() {
  const t = useT();
  const L = useL();
  const navigate = useNavigate();
  const plan = useSports((s) => s.plan);
  const today = dayKey(new Date());

  if (!plan) {
    return (
      <section className="space-y-3">
        <SectionHeader title={t('sports.plan.title')} />
        <div className="rounded-card border border-dashed border-line2 bg-surface p-4">
          <div className="flex items-start gap-3">
            <IconTile icon={ClipboardList} tone="slate" />
            <div className="min-w-0 flex-1">
              <p className="text-body font-semibold text-ink">{t('sports.plan.noneTitle')}</p>
              <p className="mt-0.5 text-caption text-ink3">{t('sports.plan.noneBody')}</p>
            </div>
          </div>
          <Button variant="outline" size="sm" className="mt-3" onClick={() => navigate('/lifestyle/sports/programs')}>
            {t('sports.browse')}
          </Button>
        </div>
      </section>
    );
  }

  const progress = planProgress(plan);
  const day = plan.days.find((d) => d.day === today);
  const todayDone = day?.exercises.filter((e) => e.done).length ?? 0;
  const todayLine = !day
    ? t('sports.plan.weekCount', { done: progress.done, total: progress.total })
    : day.kind === 'rest'
      ? t('sports.plan.todayRest')
      : day.kind === 'match'
        ? t('sports.plan.todayMatch')
        : todayDone === day.exercises.length
          ? t('sports.plan.todayComplete')
          : t('sports.plan.todayCount', { done: todayDone, total: day.exercises.length });

  return (
    <section className="space-y-3">
      <SectionHeader title={t('sports.plan.title')} />
      <Card onClick={() => navigate('/lifestyle/sports/plan')}>
        <span className="flex items-center gap-3.5">
          <StatRing value={progress.percent} size={52} stroke={5} tone={progress.percent === 100 ? 'success' : 'orange'} label={t('sports.plan.ringLabel', { percent: progress.percent })} />
          <span className="min-w-0 flex-1">
            <span className="auto-dir block truncate text-body font-semibold text-ink">{L(plan.title)}</span>
            <span className="tnum mt-0.5 block text-caption text-ink3">{t('sports.plan.weekOf', { week: plan.week, weeks: plan.weeks })}</span>
            <span className="tnum mt-0.5 block text-caption font-semibold text-ink2">{todayLine}</span>
          </span>
          <ChevronEnd />
        </span>
      </Card>
    </section>
  );
}

/* ───────────── Screen ───────────── */

function HomeSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <Skeleton className="h-56 w-full rounded-card" />
      <SkeletonList rows={3} avatar={false} />
    </div>
  );
}

export function SportsHome() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const screen = useScreenState('life.sports.home');
  const state = useSports();
  const [openKey, setOpenKey] = useState<string | null>(null);

  const upcoming = useMemo(() => upcomingItems(state), [state]);
  const week = upcoming.filter((i) => new Date(i.at).getTime() < Date.now() + WEEK_MS);
  const next = week[0] ?? upcoming[0];
  const open = upcoming.find((i) => i.key === openKey);

  const mine = state.programs.filter(isMine).length;
  const squad = inSquad(state);
  const nextMatch = upcoming.find((i) => i.kind === 'match');
  const lastTest = state.fitness[state.fitness.length - 1];
  const lastScore = lastTest ? Math.round((lastTest.scores.sprint + lastTest.scores.beep + lastTest.scores.pushups + lastTest.scores.reach) / 4) : undefined;

  return (
    <Screen bar={<NavBar title={t('sports.title')} fallback="/lifestyle" />}>
      <StateSwitch {...screen} skeleton={<HomeSkeleton />}>
        {next ? (
          <section className="space-y-3">
            <SectionHeader title={t('sports.home.next')} />
            <NextUp item={next} />
          </section>
        ) : (
          <section className="rounded-card border border-dashed border-line2 bg-surface p-4">
            <p className="text-body font-semibold text-ink">{t('sports.home.nothingTitle')}</p>
            <p className="mt-0.5 text-caption text-ink3">{t('sports.home.nothingBody')}</p>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => navigate('/lifestyle/sports/programs')}>
              {t('sports.browse')}
            </Button>
          </section>
        )}

        {week.length > 0 && <MyWeek items={week} onOpen={setOpenKey} />}

        <PlanTeaser />

        <section className="space-y-3">
          <SectionHeader title={t('sports.home.more')} />
          <ListGroup>
            <ListRow
              leading={<IconTile icon={LayoutGrid} tone="orange" />}
              title={t('sports.programs.title')}
              subtitle={t('sports.home.programsLine', { mine, total: state.programs.length })}
              chevron
              onClick={() => navigate('/lifestyle/sports/programs')}
            />
            <ListRow
              leading={<IconTile icon={Trophy} tone="amber" />}
              title={t('sports.matches.title')}
              subtitle={!squad ? t('sports.home.noTeam') : nextMatch ? `${L(nextMatch.title)} · ${fmt.when(nextMatch.at, false)}` : t('sports.home.noFixture')}
              chevron
              onClick={() => navigate('/lifestyle/sports/matches')}
            />
            <ListRow
              leading={<IconTile icon={Activity} tone="cyan" />}
              title={t('sports.fitness.title')}
              subtitle={lastTest && lastScore != null ? t('sports.home.fitnessLine', { score: lastScore, term: L(lastTest.label) }) : t('sports.home.fitnessFirst', { when: fmt.day(state.nextFitnessTest) })}
              chevron
              onClick={() => navigate('/lifestyle/sports/fitness')}
            />
          </ListGroup>
        </section>

        <ParentStrip what={t('sports.parentNote')} />
      </StateSwitch>
      <SessionSheet item={open} onClose={() => setOpenKey(null)} />
    </Screen>
  );
}
