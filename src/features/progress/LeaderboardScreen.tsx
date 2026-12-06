import { useEffect, useRef, useState } from 'react';
import { TrendingUp, Users } from 'lucide-react';
import { Avatar, EmptyState, LeaderRowView, ListGroup, NavBar, Notice, Screen, SectionHeader, Segmented, Skeleton, SkeletonList, StateSwitch, cn, useScreenState } from '@/components';
import type { LeaderRow } from '@/data/derive';
import { useFmt, useL, useT } from '@/i18n';
import { useDb } from '@/state/db';
import { useLeaderboard } from '@/state/selectors';

type Period = 'week' | 'month' | 'all';

/** Visual slot (2nd · 1st · 3rd, the way a podium stands) and plinth per rank; the DOM stays in rank order. */
const slot: Record<number, string> = { 1: 'order-2', 2: 'order-1', 3: 'order-3' };
const plinth: Record<number, string> = { 1: 'min-h-[72px] bg-tint-orange text-orange-ink', 2: 'min-h-[48px] bg-tint-slate text-ink2', 3: 'min-h-[36px] bg-tint-slate text-ink3' };

function Podium({ top }: { top: LeaderRow[] }) {
  const L = useL();
  const t = useT();
  const fmt = useFmt();
  return (
    <ol className="flex items-end gap-2 border-b border-line px-1" aria-label={t('progress.leaderboard.podiumLabel')}>
      {top.map((row) => (
        <li key={row.id} className={cn('flex min-w-0 flex-1 flex-col items-center', slot[row.rank])}>
          <span className="relative">
            <Avatar name={L(row.name)} tone={row.tone} size={row.rank === 1 ? 64 : 52} className={cn(row.isMe && 'ring-2 ring-cyan ring-offset-2 ring-offset-app')} />
            <span className={cn('tnum absolute inset-x-0 -bottom-2 mx-auto grid h-6 w-6 place-items-center rounded-full text-micro font-bold ring-2 ring-app', row.rank === 1 ? 'bg-orange text-onaccent' : 'bg-navy text-white')}>{row.rank}</span>
          </span>
          <span className="mt-3.5 w-full truncate text-center text-caption font-semibold text-ink">{L(row.name)}</span>
          {row.isMe && <span className="text-micro font-semibold text-cyan-ink">{t('common.you')}</span>}
          <span className="tnum text-micro font-bold text-orange-ink">{t('common.xpValue', { n: fmt.num(row.xp) })}</span>
          <span className={cn('tnum mt-2 flex w-full items-start justify-center rounded-t-ctl pt-1.5 text-title font-bold', plinth[row.rank])} aria-hidden>
            {row.rank}
          </span>
        </li>
      ))}
    </ol>
  );
}

export function LeaderboardScreen() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const screen = useScreenState('progress.leaderboard');
  const cohort = useDb((s) => s.learner.cohort);
  const [period, setPeriod] = useState<Period>('all');
  const rows = useLeaderboard(period);
  const meRow = useRef<HTMLDivElement>(null);
  const [meVisible, setMeVisible] = useState(true);

  const index = rows.findIndex((r) => r.isMe);
  const me = rows[index];
  const ahead = index > 0 ? rows[index - 1] : undefined;
  const behind = index === 0 ? rows[1] : undefined;
  const ready = screen.state === 'ready';

  // Pin the learner's own row once it leaves the visible part of the list.
  useEffect(() => {
    const el = meRow.current;
    if (!ready || !el || typeof IntersectionObserver === 'undefined') {
      setMeVisible(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => setMeVisible(entry.isIntersecting), { root: el.closest('main'), threshold: 0.6 });
    observer.observe(el);
    return () => observer.disconnect();
  }, [ready, period, index]);

  let gap: string | undefined;
  if (me && rows.length > 1) {
    if (behind) gap = me.xp === behind.xp ? t('progress.leaderboard.tiedTop', { name: L(behind.name) }) : t('progress.leaderboard.leadBy', { n: fmt.num(me.xp - behind.xp), name: L(behind.name) });
    else if (ahead) gap = ahead.xp === me.xp ? t('progress.leaderboard.tiedWith', { name: L(ahead.name) }) : t('progress.leaderboard.toPass', { n: fmt.num(ahead.xp - me.xp), name: L(ahead.name), rank: ahead.rank });
  }

  const periods: { value: Period; label: string }[] = [
    { value: 'week', label: t('progress.leaderboard.week') },
    { value: 'month', label: t('progress.leaderboard.month') },
    { value: 'all', label: t('progress.leaderboard.all') },
  ];

  return (
    <Screen
      bar={<NavBar title={t('progress.leaderboard.title')} subtitle={L(cohort)} fallback="/progress" />}
      footer={
        ready && me && !meVisible ? (
          <div className="shrink-0 border-t border-line bg-surface pb-safe animate-fade-in">
            <button type="button" onClick={() => meRow.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })} aria-label={t('progress.leaderboard.jumpToMe', { rank: me.rank })} className="press block w-full text-start">
              <LeaderRowView row={me} />
            </button>
          </div>
        ) : undefined
      }
    >
      <StateSwitch
        {...screen}
        skeleton={
          <div className="space-y-6" aria-busy="true">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-44 w-full rounded-card" />
            <SkeletonList rows={6} />
          </div>
        }
        empty={<EmptyState icon={Users} title={t('progress.leaderboard.emptyTitle')} body={t('progress.leaderboard.emptyBody')} />}
      >
        <section className="space-y-3">
          <Segmented items={periods} value={period} onChange={setPeriod} className="w-full" />
          <p className="text-caption text-ink3">{t(`progress.leaderboard.rule.${period}`)}</p>
        </section>

        {rows.length >= 3 && <Podium top={rows.slice(0, 3)} />}

        {gap && (
          <Notice tone="info" icon={TrendingUp}>
            <span className="tnum">{gap}</span>
          </Notice>
        )}

        <section className="space-y-3">
          <SectionHeader title={t('progress.leaderboard.listTitle')} count={rows.length} />
          <ListGroup>
            {rows.map((row) => (
              <div key={row.id} ref={row.isMe ? meRow : undefined} aria-current={row.isMe ? 'true' : undefined}>
                <LeaderRowView row={row} />
              </div>
            ))}
          </ListGroup>
          {rows.length <= 1 && <p className="text-center text-caption text-ink3">{t('progress.leaderboard.alone')}</p>}
        </section>
      </StateSwitch>
    </Screen>
  );
}
