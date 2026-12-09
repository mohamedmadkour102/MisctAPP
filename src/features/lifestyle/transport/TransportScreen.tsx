import { Fragment, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bus, CalendarOff, Check, Footprints, History, Info, MapPin, Navigation, Route, Sunrise, Sunset } from 'lucide-react';
import {
  Badge,
  BottomSheet,
  Button,
  Card,
  Dialog,
  IconButton,
  IconTile,
  ListGroup,
  ListRow,
  NavBar,
  Notice,
  Screen,
  SectionHeader,
  Segmented,
  SkeletonCards,
  StateSwitch,
  cn,
  useAction,
  useDisclosure,
  useScreenState,
} from '@/components';
import type { ID } from '@/data/types';
import { useFmt, useL, useT } from '@/i18n';
import { ParentRequestNote, ParentStrip, useGuardian } from '../shared';
import { useBoard, useDropoff } from './hooks';
import { atMinute, isChangeable, minuteOfDay, type Board, type Journey } from './logic';
import { BusSheet, JourneyStatusBadge, JourneyTimeline, useHeadline } from './shared';
import { clearDropoff, requestDropoff, setNotRiding, useTransport } from './store';

const trackPath = (j: Journey) => `/lifestyle/transport/track/${j.id}`;

/* ───────────── What matters now ───────────── */

/** The learner's part of the run as a line of dots: covered, still to come, and the stop that matters. */
function StopsStrip({ journey, minute }: { journey: Journey; minute: number }) {
  const shown = journey.dir === 'am' ? journey.run : journey.run.slice(0, journey.mine + 1);
  return (
    <div className="mt-3 flex items-center" aria-hidden>
      {shown.map((r, i) => {
        const passed = r.time <= minute;
        const dot = r.stop.school ? 'h-3 w-3 rounded-[3px] bg-ink' : i === journey.mine ? 'h-3 w-3 rounded-full bg-orange' : passed ? 'h-2 w-2 rounded-full bg-cyan' : 'h-2 w-2 rounded-full bg-line2';
        return (
          <Fragment key={r.stop.id}>
            {i > 0 && <span className={cn('h-0.5 flex-1', passed ? 'bg-cyan' : 'bg-line2')} />}
            <span className={cn('shrink-0', dot)} />
          </Fragment>
        );
      })}
    </div>
  );
}

function Hero({ board, now }: { board: Board; now: Date }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const headline = useHeadline();
  const walkMin = useTransport((s) => s.walkMin);
  const hasHistory = useTransport((s) => s.logs.length > 0);
  const minute = minuteOfDay(now);
  const clock = (j: Journey, m: number) => fmt.time(atMinute(j.date, m));

  const live = board.live;
  if (live) {
    const head = headline(live, minute);
    const boardAt = live.run[live.mine].time;
    const minutesAway = Math.max(0, Math.ceil(head.at - minute));
    return (
      <Card>
        <div className="flex items-center gap-2">
          <Badge tone="success" dot pulse>
            {t('transport.status.live')}
          </Badge>
          <span className="min-w-0 flex-1 truncate text-caption text-ink3">{t(`transport.path.${live.dir}`)}</span>
        </div>
        <h2 className="auto-dir mt-3 text-title font-bold text-ink">{head.title}</h2>
        <p className="tnum mt-0.5 text-body text-ink2">
          {head.detail}
          {minutesAway > 0 && <span className="text-ink3"> · {t('transport.head.inMin', { n: minutesAway })}</span>}
        </p>
        <StopsStrip journey={live} minute={minute} />
        {live.dir === 'am' && minute < boardAt && (
          <p className="tnum mt-2 flex items-center gap-1.5 text-caption font-semibold text-orange-ink">
            <Footprints size={15} className="shrink-0" aria-hidden />
            {t('transport.leaveBy', { time: clock(live, boardAt - walkMin) })}
          </p>
        )}
        <Button block className="mt-4" icon={Navigation} onClick={() => navigate(trackPath(live))}>
          {t('transport.hero.track')}
        </Button>
      </Card>
    );
  }

  const next = board.upcoming;
  const watch = board.lastDone ?? next ?? board.next[0];
  const watchButton = watch && (
    <Button block className="mt-4" icon={board.lastDone ? History : Route} onClick={() => navigate(trackPath(watch))}>
      {t(board.lastDone ? 'transport.hero.replay' : 'transport.hero.seeRoute')}
    </Button>
  );

  if (!next) {
    return (
      <Card>
        <h2 className="text-heading font-bold text-ink">{t('transport.hero.noneTitle')}</h2>
        <p className="mt-1 text-caption text-ink3">{t('transport.hero.noneBody')}</p>
        {watchButton}
      </Card>
    );
  }

  const am = next.dir === 'am';
  const mine = next.run[next.mine];
  const time = am ? mine.time : next.start;
  return (
    <Card>
      {board.today.length === 0 && (
        <p className="mb-3 flex items-center gap-1.5 text-caption font-medium text-ink3">
          {hasHistory ? <CalendarOff size={14} className="shrink-0" aria-hidden /> : <Bus size={14} className="shrink-0" aria-hidden />}
          {t(hasHistory ? 'transport.hero.noBusToday' : 'transport.hero.startsSoon')}
        </p>
      )}
      <p className="overline">{t(am ? 'transport.hero.nextPickup' : 'transport.hero.nextHome')}</p>
      <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
        <span className="tnum text-display font-bold text-ink">{clock(next, time)}</span>
        <span className="text-body font-medium text-ink2">{fmt.when(next.date, false)}</span>
      </p>
      <p className="auto-dir mt-1 text-caption text-ink2">{am ? t('transport.hero.atStop', { n: mine.stop.no, stop: L(mine.stop.name) }) : t('transport.hero.homeAbout', { stop: L(mine.stop.name), time: clock(next, mine.time) })}</p>
      {am && (
        <p className="tnum mt-2 flex items-center gap-1.5 text-caption font-semibold text-orange-ink">
          <Footprints size={15} className="shrink-0" aria-hidden />
          <span>
            {t('transport.leaveBy', { time: clock(next, time - walkMin) })}
            <span className="font-normal text-ink3"> · {t('transport.walk', { n: walkMin })}</span>
          </span>
        </p>
      )}
      {watchButton}
    </Card>
  );
}

/* ───────────── One journey ───────────── */

function JourneyBlock({ journey, now, onSkip, onUndo, undoing }: { journey: Journey; now: Date; onSkip: () => void; onUndo: () => void; undoing: boolean }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const guardian = useGuardian();
  const drop = useDropoff(journey);
  const am = journey.dir === 'am';
  const mine = journey.run[journey.mine];
  const clock = (m: number) => fmt.time(atMinute(journey.date, m));
  const minute = journey.ago > 0 ? Infinity : minuteOfDay(now);
  const { status } = journey;

  return (
    <div className="space-y-3 p-4">
      <div className="flex items-center gap-3">
        <IconTile icon={am ? Sunrise : Sunset} tone={am ? 'amber' : 'blue'} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-body font-semibold text-ink">{t(`transport.journey.${journey.dir}`)}</span>
          <span className="block truncate text-caption text-ink3">{t(`transport.path.${journey.dir}`)}</span>
        </span>
        <JourneyStatusBadge status={status} />
      </div>

      {status === 'upcoming' && (
        <p className="auto-dir tnum text-caption text-ink2">
          {am ? t('transport.block.pickup', { time: clock(mine.time), stop: L(mine.stop.name) }) : t('transport.block.leaves', { time: clock(journey.start), home: clock(mine.time), stop: L(mine.stop.name) })}
        </p>
      )}
      {(status === 'live' || status === 'done') && <JourneyTimeline journey={journey} minute={minute} />}
      {status === 'notRiding' && <p className="text-caption text-ink2">{t('transport.block.notRiding', { name: guardian.name })}</p>}
      {status === 'absent' && <p className="text-caption text-ink3">{t('transport.block.absent')}</p>}

      {drop?.status === 'approved' && status !== 'notRiding' && (
        <Notice tone="success" icon={MapPin} title={t('transport.dropoff.applied', { place: L(drop.place.name) })}>
          {t('transport.dropoff.appliedStop', { n: mine.stop.no, stop: L(mine.stop.name) })}
        </Notice>
      )}
      {drop?.status === 'pending' && <ParentRequestNote request={drop.request} />}

      {(status === 'live' || status === 'done' || status === 'upcoming' || (status === 'notRiding' && isChangeable(journey, now))) && (
        <div className="-mb-1 flex flex-wrap gap-2">
          {status === 'live' && (
            <Button size="sm" variant="tonal" icon={Navigation} onClick={() => navigate(trackPath(journey))}>
              {t('transport.block.track')}
            </Button>
          )}
          {status === 'done' && (
            <Button size="sm" variant="outline" icon={History} onClick={() => navigate(trackPath(journey))}>
              {t('transport.block.replay')}
            </Button>
          )}
          {status === 'upcoming' && (
            <Button size="sm" variant="outline" onClick={onSkip}>
              {t('transport.notRiding.action')}
            </Button>
          )}
          {status === 'notRiding' && (
            <Button size="sm" variant="outline" loading={undoing} onClick={onUndo}>
              {t('transport.notRiding.undo')}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

/* ───────────── Another drop-off for one day ───────────── */

function DropoffSheet({ open, onClose, board }: { open: boolean; onClose: () => void; board: Board }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const guardian = useGuardian();
  const places = useTransport((s) => s.places);
  const stops = useTransport((s) => s.stops);
  const candidates = [...board.today, ...board.next].filter((j) => j.dir === 'pm' && j.status === 'upcoming');
  const [day, setDay] = useState<string | null>(null);
  const journey = candidates.find((j) => j.day === day) ?? candidates[0];
  const drop = useDropoff(journey);
  const [placeId, setPlaceId] = useState<ID | null>(null);

  const send = useAction(
    () => {
      if (journey && placeId) requestDropoff(journey.day, placeId);
      setPlaceId(null);
    },
    { success: t('transport.dropoff.sent', { name: guardian.name }) },
  );
  const back = useAction(() => journey && clearDropoff(journey.day), { success: t('transport.dropoff.cleared') });

  const choosing = !!journey && !drop;
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={t('transport.dropoff.title')}
      subtitle={journey ? t('transport.dropoff.subtitle', { day: fmt.when(journey.date, false) }) : undefined}
      footer={
        choosing ? (
          <Button block disabled={!placeId} loading={send.pending} onClick={() => send.run()}>
            {t('transport.dropoff.ask', { name: guardian.name })}
          </Button>
        ) : undefined
      }
    >
      {!journey ? (
        <p className="py-6 text-center text-caption text-ink3">{t('transport.dropoff.none')}</p>
      ) : (
        <div className="space-y-4 pb-2">
          {candidates.length > 1 && <Segmented className="w-full" items={candidates.map((j) => ({ value: j.day, label: fmt.when(j.date, false) }))} value={journey.day} onChange={setDay} />}

          {drop?.status === 'pending' && (
            <>
              <ParentRequestNote request={drop.request} />
              <p className="text-caption text-ink2">{t('transport.dropoff.pendingBody', { place: L(drop.place.name), address: L(drop.place.address) })}</p>
            </>
          )}
          {drop?.status === 'approved' && (
            <>
              <Notice tone="success" icon={Check} title={t('transport.dropoff.applied', { place: L(drop.place.name) })}>
                {L(drop.place.address)}
              </Notice>
              <Button variant="outline" block loading={back.pending} onClick={() => back.run()}>
                {t('transport.dropoff.backToUsual')}
              </Button>
            </>
          )}
          {choosing && (
            <>
              <p className="text-caption text-ink2">{t('transport.dropoff.hint', { name: guardian.name })}</p>
              <div role="radiogroup" aria-label={t('transport.dropoff.title')} className="divide-y divide-line overflow-hidden rounded-card border border-line">
                {places.map((p) => {
                  const on = p.id === placeId;
                  const stop = stops.find((s) => s.id === p.stopId);
                  return (
                    <button key={p.id} type="button" role="radio" aria-checked={on} onClick={() => setPlaceId(p.id)} className={cn('press flex min-h-[64px] w-full items-center gap-3 px-4 py-3 text-start', on ? 'bg-tint-blue' : 'bg-surface active:bg-sunken')}>
                      <span className={cn('grid h-5 w-5 shrink-0 place-items-center rounded-full border', on ? 'border-navy bg-navy' : 'border-line2 bg-surface')} aria-hidden>
                        {on && <span className="h-2 w-2 rounded-full bg-white" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="auto-dir block text-body font-medium text-ink">{L(p.name)}</span>
                        <span className="auto-dir block text-caption text-ink3">{L(p.address)}</span>
                        {stop && <span className="auto-dir mt-0.5 block text-micro font-medium text-cyan-ink">{t('transport.dropoff.getOffAt', { n: stop.no, stop: L(stop.name) })}</span>}
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}
    </BottomSheet>
  );
}

/* ───────────── Screen ───────────── */

export function TransportScreen() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const guardian = useGuardian();
  const bus = useTransport((s) => s.bus);
  const { board, now } = useBoard();
  const screen = useScreenState('life.transport.root');
  const busSheet = useDisclosure();
  const dropoffSheet = useDisclosure();
  const [skipping, setSkipping] = useState<Journey | null>(null);
  const [undoingId, setUndoingId] = useState<string | null>(null);

  const skip = useAction((j: Journey) => setNotRiding(j.day, j.dir, true), { success: t('transport.notRiding.done', { name: guardian.name }) });
  const undo = useAction((j: Journey) => setNotRiding(j.day, j.dir, false), { success: t('transport.notRiding.undone') });

  const block = (j: Journey) => (
    <JourneyBlock
      key={j.id}
      journey={j}
      now={now}
      onSkip={() => setSkipping(j)}
      undoing={undo.pending && undoingId === j.id}
      onUndo={async () => {
        setUndoingId(j.id);
        await undo.run(j);
        setUndoingId(null);
      }}
    />
  );

  return (
    <Screen bar={<NavBar title={t('transport.title')} fallback="/lifestyle" actions={<IconButton icon={Info} label={t('transport.bus.open')} onClick={busSheet.show} />} />}>
      <StateSwitch {...screen} skeleton={<SkeletonCards count={3} />}>
        <Hero board={board} now={now} />

        {board.today.length > 0 && (
          <section className="space-y-3">
            <SectionHeader title={t('common.today')} />
            <ListGroup>{board.today.map(block)}</ListGroup>
          </section>
        )}

        {board.next.length > 0 && (
          <section className="space-y-3">
            <SectionHeader title={fmt.when(board.next[0].date, false)} />
            <ListGroup>{board.next.map(block)}</ListGroup>
          </section>
        )}

        <section className="space-y-3">
          <SectionHeader title={t('transport.links.title')} />
          <ListGroup>
            <ListRow leading={<IconTile icon={Bus} tone="green" />} title={t('transport.bus.title', { n: bus.number })} subtitle={t('transport.links.busHint', { driver: L(bus.driver.name), plate: bus.plate })} chevron onClick={busSheet.show} />
            <ListRow leading={<IconTile icon={MapPin} tone="orange" />} title={t('transport.links.dropoff')} subtitle={t('transport.links.dropoffHint', { name: guardian.name })} chevron onClick={dropoffSheet.show} />
            <ListRow leading={<IconTile icon={History} tone="slate" />} title={t('transport.links.history')} subtitle={t('transport.links.historyHint')} chevron onClick={() => navigate('/lifestyle/transport/history')} />
          </ListGroup>
        </section>

        <ParentStrip what={t('transport.parentNote')} />
      </StateSwitch>

      <BusSheet open={busSheet.open} onClose={busSheet.hide} />
      <DropoffSheet open={dropoffSheet.open} onClose={dropoffSheet.hide} board={board} />
      <Dialog
        open={!!skipping}
        onClose={() => setSkipping(null)}
        icon={CalendarOff}
        title={skipping ? t('transport.notRiding.title', { run: t(`transport.run.${skipping.dir}`) }) : ''}
        body={skipping ? t('transport.notRiding.body', { day: fmt.when(skipping.date, false), name: guardian.name }) : undefined}
        confirmLabel={t('transport.notRiding.confirm')}
        loading={skip.pending}
        onConfirm={async () => {
          if (skipping) await skip.run(skipping);
          setSkipping(null);
        }}
      />
    </Screen>
  );
}
