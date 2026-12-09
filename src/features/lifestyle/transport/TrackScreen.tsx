import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Check, Footprints, GraduationCap, History, Info, Pause, Play, RotateCcw, Route } from 'lucide-react';
import { Badge, EmptyState, IconButton, NavBar, Notice, Screen, SectionHeader, Skeleton, SkeletonList, StateSwitch, cn, useDisclosure, useScreenState } from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import { parseDay } from '@/lib/time';
import { atMinute, buildBoard, buildJourney, minuteOfDay, parseJourneyId, progressAt, replayWindow, type Journey } from './logic';
import { useNow, useReducedMotion } from './hooks';
import { RouteMap } from './RouteMap';
import { BusSheet, JourneyTimeline, useHeadline } from './shared';
import { useTransport } from './store';
import type { TransportState } from './types';

type Mode = 'live' | 'replay' | 'sample';

/** A whole journey plays back in about this long. */
const REPLAY_SECONDS = 26;

/**
 * Which journey the screen shows: the one asked for when it is under way or over, otherwise whatever
 * is under way now, otherwise the last completed one, otherwise a sample run of the route.
 */
function pick(st: TransportState, tripId: string | undefined, now: Date): { journey: Journey; mode: Mode } | undefined {
  const board = buildBoard(st, now);
  const want = parseJourneyId(tripId);
  const asked = want ? buildJourney(st, parseDay(want.day), want.dir, now) : undefined;
  if (asked?.status === 'live') return { journey: asked, mode: 'live' };
  if (asked?.status === 'done') return { journey: asked, mode: 'replay' };
  if (board.live) return { journey: board.live, mode: 'live' };
  if (board.lastDone) return { journey: board.lastDone, mode: 'replay' };
  const sample = board.upcoming ?? board.next[0];
  return sample ? { journey: sample, mode: 'sample' } : undefined;
}

export function TrackScreen() {
  const t = useT();
  const L = useL();
  const navigate = useNavigate();
  const { tripId } = useParams();
  const st = useTransport();
  const now = useNow(1000);
  const screen = useScreenState('life.transport.track');
  const info = useDisclosure();
  const picked = useMemo(() => pick(st, tripId, now), [st, tripId, now]);

  return (
    <Screen bar={<NavBar title={t('transport.bus.title', { n: st.bus.number })} subtitle={L(st.bus.route)} fallback="/lifestyle/transport" actions={<IconButton icon={Info} label={t('transport.bus.open')} onClick={info.show} />} />}>
      <StateSwitch
        {...screen}
        skeleton={
          <div className="space-y-4" aria-busy="true">
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="aspect-[9/7] w-full rounded-card" />
            <SkeletonList rows={4} avatar={false} />
          </div>
        }
      >
        {picked ? (
          <Tracker key={`${picked.journey.id}:${picked.mode}`} journey={picked.journey} mode={picked.mode} now={now} state={st} />
        ) : (
          <EmptyState icon={Route} title={t('transport.track.noneTitle')} body={t('transport.track.noneBody')} actionLabel={t('transport.track.back')} onAction={() => navigate('/lifestyle/transport', { replace: true })} />
        )}
      </StateSwitch>
      <BusSheet open={info.open} onClose={info.hide} />
    </Screen>
  );
}

function Tracker({ journey, mode, now, state }: { journey: Journey; mode: Mode; now: Date; state: TransportState }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const reduced = useReducedMotion();
  const headline = useHeadline();
  const live = mode === 'live';
  const win = useMemo(() => replayWindow(journey), [journey]);

  // Replay position in minutes after midnight. With reduced motion nothing moves by itself:
  // the journey is shown as it ended, and the slider still lets the learner step through it.
  const [sim, setSim] = useState(() => (reduced ? win.to : win.from));
  const [playing, setPlaying] = useState(() => !reduced && !live);
  const atEnd = sim >= win.to - 0.01;

  useEffect(() => {
    if (reduced) setPlaying(false);
  }, [reduced]);

  const frame = useRef(0);
  const position = useRef(sim);
  position.current = sim;
  useEffect(() => {
    if (live || !playing) return;
    let last = performance.now();
    const perSecond = (win.to - win.from) / REPLAY_SECONDS;
    const step = (ts: number) => {
      const dt = Math.min(0.1, (ts - last) / 1000);
      last = ts;
      const next = Math.min(win.to, position.current + dt * perSecond);
      position.current = next;
      setSim(next);
      if (next >= win.to) setPlaying(false);
      else frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame.current);
  }, [live, playing, win.from, win.to]);

  const minute = live ? minuteOfDay(now) : sim;
  const head = headline(journey, minute);
  const progress = progressAt(journey, minute);
  const homeIndex = Math.max(0, state.stops.findIndex((s) => s.id === state.myStopId));
  const clock = (m: number) => fmt.time(atMinute(journey.date, m));
  const dayLabel = fmt.when(journey.date, false);
  const runLabel = t(`transport.journey.${journey.dir}`);
  const minutesAway = Math.max(0, Math.ceil(head.at - minute));
  // When to leave the house: while the bus is still on its way to the stop, and always on the sample run.
  const stillComing = progress.phase === 'before' || progress.phase === 'approaching';
  const leaveBy = journey.dir === 'am' && (mode === 'sample' || (live && stillComing)) ? journey.run[journey.mine].time - state.walkMin : undefined;

  const toggle = () => {
    if (atEnd) {
      setSim(win.from);
      setPlaying(true);
    } else setPlaying((p) => !p);
  };

  // The learner's part of the run; on the way home the bus carries on after his stop.
  const shown = journey.dir === 'am' ? journey.run : journey.run.slice(0, journey.mine + 1);
  const after = journey.run.length - shown.length;

  return (
    <>
      <section className="space-y-3">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {live ? (
            <Badge tone="success" dot pulse>
              {t('transport.track.live')}
            </Badge>
          ) : mode === 'replay' ? (
            <Badge tone="navy" icon={History}>
              {t('transport.track.replay')}
            </Badge>
          ) : (
            <Badge tone="warning" icon={Route}>
              {t('transport.track.sample')}
            </Badge>
          )}
          <span className="min-w-0 flex-1 truncate text-caption text-ink3">{mode === 'sample' ? t('transport.track.sampleOf', { day: fmt.day(journey.date) }) : t('transport.track.journeyOf', { day: dayLabel, run: runLabel })}</span>
          {!live && (
            <span className="tnum shrink-0 text-caption font-bold text-ink" aria-label={t('transport.track.clock')}>
              {clock(minute)}
            </span>
          )}
        </div>

        <div aria-live={live ? 'polite' : 'off'}>
          <h2 className="auto-dir text-title font-bold text-ink">{head.title}</h2>
          <p className="tnum mt-0.5 text-body text-ink2">
            {head.detail}
            {live && progress.phase !== 'over' && minutesAway > 0 && <span className="text-ink3"> · {t('transport.head.inMin', { n: minutesAway })}</span>}
          </p>
        </div>

        <RouteMap journey={journey} minute={minute} homeIndex={homeIndex} pulsing={live || playing} label={t('transport.track.mapLabel', { n: state.bus.number })} />

        {!live && (
          <div className="flex items-center gap-1" dir="ltr">
            <IconButton
              icon={atEnd ? RotateCcw : playing ? Pause : Play}
              tone="accent"
              label={atEnd ? t('transport.track.playAgain') : playing ? t('transport.track.pause') : t('transport.track.play')}
              onClick={toggle}
              className={cn('-ms-2', reduced && 'hidden')}
            />
            <input
              type="range"
              min={win.from}
              max={win.to}
              step={0.05}
              value={sim}
              onChange={(e) => {
                setPlaying(false);
                setSim(Number(e.target.value));
              }}
              aria-label={t('transport.track.scrub')}
              aria-valuetext={clock(sim)}
              className="h-12 min-w-0 flex-1"
              style={{ accentColor: 'rgb(var(--c-cyan))' }}
            />
            <span className="tnum w-[4.5rem] shrink-0 text-end text-micro text-ink3">{clock(win.to)}</span>
          </div>
        )}

        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-micro text-ink3">
          <li className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-orange" aria-hidden />
            {t(journey.dir === 'pm' && journey.place ? 'transport.track.legendDropoff' : 'transport.track.legendYourStop')}
          </li>
          <li className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-cyan" aria-hidden />
            {t('transport.track.legendPassed')}
          </li>
          <li className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[3px] bg-ink" aria-hidden />
            {t('transport.track.legendSchool')}
          </li>
        </ul>

        {mode === 'sample' && <Notice tone="warning" icon={Route} title={t('transport.track.sampleTitle')}>{t('transport.track.sampleBody', { day: fmt.day(journey.date) })}</Notice>}
        {leaveBy != null && (
          <Notice tone="info" icon={Footprints} title={t('transport.leaveBy', { time: clock(leaveBy) })}>
            {t('transport.walk', { n: state.walkMin })}
          </Notice>
        )}
      </section>

      <section className="space-y-3">
        <SectionHeader title={t('transport.track.stops')} />
        <div className="relative rounded-card border border-line bg-surface px-4 py-2">
          <span className="absolute bottom-8 start-[29px] top-8 w-px bg-line" aria-hidden />
          <ol>
            {shown.map((r, i) => {
              const passed = r.time <= minute;
              const isNext = i === progress.nextIndex && progress.phase !== 'over' && progress.phase !== 'before';
              const isMine = i === journey.mine;
              // Small drifts along the way are noise; the learner's stop and the school always show theirs.
              const drift = journey.recorded ? r.time - r.planned : 0;
              const diff = isMine || r.stop.school || Math.abs(drift) >= 2 ? drift : 0;
              return (
                <li key={r.stop.id} className="relative flex min-h-[48px] items-center gap-3 py-1.5">
                  <span
                    className={cn(
                      'tnum relative grid h-7 w-7 shrink-0 place-items-center text-micro font-bold',
                      r.stop.school ? 'rounded-[8px]' : 'rounded-full',
                      r.stop.school ? (passed ? 'bg-cyan text-onaccent' : 'bg-ink text-surface') : isMine ? 'bg-orange text-onaccent' : passed ? 'bg-cyan text-onaccent' : 'border border-line2 bg-surface text-ink2',
                    )}
                  >
                    {r.stop.school ? <GraduationCap size={14} aria-hidden /> : passed && !isMine ? <Check size={14} strokeWidth={3} aria-hidden /> : r.stop.no}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cn('auto-dir block truncate text-body', isMine || isNext ? 'font-semibold text-ink' : passed ? 'text-ink2' : 'text-ink')}>{L(r.stop.name)}</span>
                    {(isMine || isNext) && (
                      <span className="flex flex-wrap items-center gap-x-2 text-micro font-medium">
                        {isMine && !r.stop.school && <span className="text-orange-ink">{t(journey.dir === 'pm' && journey.place ? 'transport.track.dropoffHere' : journey.dir === 'am' ? 'transport.track.youBoardHere' : 'transport.track.youGetOffHere')}</span>}
                        {isNext && <span className="text-cyan-ink">{t('transport.track.nextStop')}</span>}
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 text-end">
                    <span className={cn('tnum block text-caption', passed ? 'font-semibold text-ink2' : 'text-ink3')}>{clock(r.time)}</span>
                    {diff !== 0 && <span className={cn('tnum block text-micro', diff > 2 ? 'text-warning-ink' : 'text-ink3')}>{t(diff > 0 ? 'transport.late' : 'transport.early', { n: Math.abs(diff) })}</span>}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
        {after > 0 && <p className="px-1 text-caption text-ink3">{t('transport.track.moreStops', { count: after })}</p>}
      </section>

      {mode !== 'sample' && (
        <section className="space-y-3">
          <SectionHeader title={t('transport.track.alerts')} />
          <div className="rounded-card border border-line bg-surface p-4">
            <JourneyTimeline journey={journey} minute={minute} />
          </div>
        </section>
      )}
    </>
  );
}
