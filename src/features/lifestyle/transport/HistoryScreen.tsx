import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Route, Sunrise, Sunset } from 'lucide-react';
import { Badge, EmptyState, IconTile, ListGroup, ListRow, NavBar, Screen, SectionHeader, SkeletonList, StateSwitch, useScreenState } from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import { startOfDay } from '@/lib/time';
import { useBoard } from './hooks';
import { atMinute, buildJourney, punctuality, schoolDaysBefore, type Journey } from './logic';
import { useTransport } from './store';

function JourneyRow({ journey }: { journey: Journey }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const am = journey.dir === 'am';
  const clock = (m: number) => fmt.time(atMinute(journey.date, m));
  const leading = <IconTile icon={am ? Sunrise : Sunset} tone={am ? 'amber' : 'blue'} />;

  if (journey.status !== 'done') {
    return <ListRow leading={leading} title={t(`transport.journey.${journey.dir}`)} subtitle={t(journey.status === 'notRiding' ? 'transport.history.notRiding' : 'transport.history.absent')} titleClassName="text-ink2" />;
  }
  const mine = journey.run[journey.mine];
  const diff = mine.time - mine.planned;
  const last = journey.run[journey.run.length - 1];
  return (
    <ListRow
      leading={leading}
      title={<span className="tnum">{t(am ? 'transport.history.boardedAt' : 'transport.history.droppedAt', { time: clock(mine.time) })}</span>}
      subtitle={
        <span className="tnum">
          {am
            ? t('transport.history.amDetail', { planned: clock(mine.planned), arrived: clock(last.time) })
            : t('transport.history.pmDetail', { planned: clock(mine.planned), left: clock(journey.start), stop: L(mine.stop.name) })}
        </span>
      }
      trailing={Math.abs(diff) <= 2 ? <Badge tone="success">{t('transport.history.onTime')}</Badge> : <Badge tone="warning">{t(diff > 0 ? 'transport.late' : 'transport.early', { n: Math.abs(diff) })}</Badge>}
      chevron
      onClick={() => navigate(`/lifestyle/transport/track/${journey.id}`)}
    />
  );
}

/** The last school days: when the bus was due at the stop and when the card was actually scanned. */
export function TransportHistoryScreen() {
  const t = useT();
  const fmt = useFmt();
  const navigate = useNavigate();
  const st = useTransport();
  const { board, now } = useBoard(30_000);
  const screen = useScreenState('life.transport.history');

  const days = useMemo(() => {
    const dates = [startOfDay(now), ...schoolDaysBefore(now, Math.max(0, st.logs.length - 1))];
    return dates
      .map((date) => ({
        date,
        journeys: (['am', 'pm'] as const).map((dir) => buildJourney(st, date, dir, now)).filter((j): j is Journey => !!j && (j.ago > 0 || j.status === 'done')),
      }))
      .filter((d) => d.journeys.length > 0);
  }, [st, now]);

  const stats = useMemo(() => punctuality(days.flatMap((d) => d.journeys).filter((j) => j.dir === 'am')), [days]);
  const sample = board.upcoming ?? board.next[0];

  return (
    <Screen bar={<NavBar title={t('transport.history.title')} fallback="/lifestyle/transport" />}>
      <StateSwitch {...screen} skeleton={<SkeletonList rows={6} />}>
        {days.length === 0 ? (
          <EmptyState
            icon={Route}
            title={t('transport.history.emptyTitle')}
            body={t('transport.history.emptyBody')}
            actionLabel={sample ? t('transport.hero.seeRoute') : undefined}
            onAction={sample ? () => navigate(`/lifestyle/transport/track/${sample.id}`) : undefined}
          />
        ) : (
          <>
            {stats.days > 0 && (
              <section>
                <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line bg-line">
                  <div className="min-w-0 bg-surface px-4 py-3">
                    <dt className="text-micro font-medium text-ink3">{t('transport.history.onTimeLabel')}</dt>
                    <dd className="tnum mt-0.5 text-heading font-bold text-ink">{t('transport.history.onTimeValue', { n: stats.onTime, total: stats.days })}</dd>
                  </div>
                  <div className="min-w-0 bg-surface px-4 py-3">
                    <dt className="text-micro font-medium text-ink3">{t('transport.history.averageLabel')}</dt>
                    <dd className="tnum mt-0.5 text-heading font-bold text-ink">
                      {stats.average === 0 ? t('transport.history.onTime') : t(stats.average > 0 ? 'transport.late' : 'transport.early', { n: Math.abs(stats.average) })}
                    </dd>
                  </div>
                </dl>
                <p className="mt-2 px-1 text-caption text-ink3">{t('transport.history.note')}</p>
              </section>
            )}
            {days.map((d) => (
              <section key={d.date.getTime()} className="space-y-3">
                <SectionHeader title={fmt.when(d.date, false)} />
                <ListGroup>
                  {d.journeys.map((j) => (
                    <JourneyRow key={j.id} journey={j} />
                  ))}
                </ListGroup>
              </section>
            ))}
          </>
        )}
      </StateSwitch>
    </Screen>
  );
}
