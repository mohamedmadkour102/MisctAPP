import { useState } from 'react';
import { BellRing, Check, Copy, Phone } from 'lucide-react';
import { Avatar, Badge, BottomSheet, Button, IconButton, KeyValue, ListGroup, cn, toast, type BadgeTone } from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import { atMinute, journeyEvents, progressAt, type Journey, type JourneyStatus } from './logic';
import { useTransport } from './store';
import type { CrewMember } from './types';

/* ───────────── Status ───────────── */

const statusTone: Record<JourneyStatus, BadgeTone> = { upcoming: 'neutral', live: 'success', done: 'neutral', notRiding: 'warning', absent: 'neutral' };

export function JourneyStatusBadge({ status }: { status: JourneyStatus }) {
  const t = useT();
  return (
    <Badge tone={statusTone[status]} dot={status === 'live'} pulse={status === 'live'} icon={status === 'done' ? Check : undefined}>
      {t(`transport.status.${status}`)}
    </Badge>
  );
}

/* ───────────── The one-line answer: where is the bus ───────────── */

export interface Headline {
  title: string;
  detail: string;
  /** The time the detail line is about, minutes after midnight. */
  at: number;
}

/** "3 stops away · At your stop at 6:52 AM", for any minute of a journey. */
export function useHeadline(): (journey: Journey, minute: number) => Headline {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  return (j, minute) => {
    const p = progressAt(j, minute);
    const time = (m: number) => fmt.time(atMinute(j.date, m));
    const stop = L(p.target.stop.name);
    const at = p.target.time;
    if (j.dir === 'am') {
      if (p.phase === 'before') return { title: t('transport.head.notLeft'), detail: t('transport.head.leavesFirstStop', { time: time(j.start) }), at: j.start };
      if (p.phase === 'approaching') return { title: t('transport.head.stopsAway', { count: p.stopsLeft }), detail: t('transport.head.atYourStop', { time: time(at) }), at };
      if (p.phase === 'aboard') return { title: t('transport.head.onBoard'), detail: t('transport.head.atSchool', { time: time(at) }), at };
      return { title: t('transport.head.arrivedSchool'), detail: time(at), at };
    }
    if (p.phase === 'before') return { title: t('transport.head.atGate'), detail: t('transport.head.leavesSchool', { time: time(j.start) }), at: j.start };
    if (p.phase === 'aboard') return { title: t('transport.head.stopsToGo', { count: p.stopsLeft }), detail: t('transport.head.atStop', { stop, time: time(at) }), at };
    return { title: t('transport.head.gotOff', { stop }), detail: time(at), at };
  };
}

/* ───────────── Boarding timeline ───────────── */

/**
 * What the card reader and the gate recorded on a journey, with the alerts the parent received.
 * Events after `minute` are shown as expected.
 */
export function JourneyTimeline({ journey, minute, className }: { journey: Journey; minute: number; className?: string }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const stop = L(journey.run[journey.mine].stop.name);
  return (
    <ol className={cn('space-y-2', className)}>
      {journeyEvents(journey).map((e) => {
        const done = e.at <= minute;
        const time = fmt.time(atMinute(journey.date, e.at));
        return (
          <li key={e.key} className="flex items-start gap-2.5">
            <span className={cn('mt-[7px] h-2 w-2 shrink-0 rounded-full', done ? 'bg-cyan' : 'border border-line2 bg-surface')} aria-hidden />
            <span className="min-w-0 flex-1">
              <span className={cn('auto-dir block text-caption', done ? 'font-medium text-ink' : 'text-ink3')}>{t(`transport.event.${e.key}`, { stop })}</span>
              {e.parent && done && (
                <span className="mt-0.5 flex items-center gap-1 text-micro font-medium text-success-ink">
                  <BellRing size={11} aria-hidden />
                  {t('transport.event.parentNotified')}
                </span>
              )}
            </span>
            <span className={cn('tnum shrink-0 text-caption', done ? 'font-semibold text-ink2' : 'text-ink3')}>{done ? time : t('transport.event.expected', { time })}</span>
          </li>
        );
      })}
    </ol>
  );
}

/* ───────────── Bus and crew ───────────── */

function CrewRow({ person, role, onCall }: { person: CrewMember; role: string; onCall: () => void }) {
  const t = useT();
  const L = useL();
  const name = L(person.name);
  return (
    <div className="flex items-center gap-3 py-1.5 ps-4 pe-1.5">
      <Avatar name={name} size={40} />
      <span className="min-w-0 flex-1">
        <span className="auto-dir block truncate text-body font-medium text-ink">{name}</span>
        <span className="block text-caption text-ink3">{role}</span>
      </span>
      <IconButton icon={Phone} tone="accent" label={t('transport.bus.call', { name })} onClick={onCall} />
    </div>
  );
}

/** Who drives the bus and what it is. Calling shows the number rather than dialling it. */
export function BusSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const L = useL();
  const bus = useTransport((s) => s.bus);
  const stops = useTransport((s) => s.stops);
  const myStop = useTransport((s) => s.stops.find((x) => x.id === s.myStopId));
  const [calling, setCalling] = useState<{ person: CrewMember; role: string } | null>(null);

  const copy = async (phone: string) => {
    try {
      await navigator.clipboard.writeText(phone);
      toast(t('common.copied'), { tone: 'success' });
    } catch {
      toast(t('transport.bus.copyFailed'));
    }
  };

  return (
    <>
      <BottomSheet open={open} onClose={onClose} title={t('transport.bus.title', { n: bus.number })} subtitle={L(bus.route)}>
        <div className="space-y-4 pb-2">
          <ListGroup>
            <KeyValue label={t('transport.bus.number')} value={<span className="tnum">{bus.number}</span>} />
            <KeyValue
              label={t('transport.bus.plate')}
              value={
                <bdi dir="ltr" className="tnum">
                  {bus.plate}
                </bdi>
              }
            />
            <KeyValue label={t('transport.bus.route')} value={L(bus.route)} />
            <KeyValue label={t('transport.bus.stops')} value={<span className="tnum">{t('transport.bus.stopsValue', { count: stops.filter((s) => !s.school).length })}</span>} />
            <KeyValue label={t('transport.bus.capacity')} value={<span className="tnum">{t('transport.bus.capacityValue', { seats: bus.capacity, riders: bus.riders })}</span>} />
            {myStop && <KeyValue label={t('transport.bus.yourStop')} value={t('transport.bus.yourStopValue', { n: myStop.no, stop: L(myStop.name) })} />}
          </ListGroup>
          <ListGroup>
            <CrewRow person={bus.driver} role={t('transport.bus.driver')} onCall={() => setCalling({ person: bus.driver, role: t('transport.bus.driver') })} />
            <CrewRow person={bus.supervisor} role={t('transport.bus.supervisor')} onCall={() => setCalling({ person: bus.supervisor, role: t('transport.bus.supervisor') })} />
          </ListGroup>
          <p className="px-1 text-caption text-ink3">{t('transport.bus.note')}</p>
        </div>
      </BottomSheet>

      <BottomSheet open={!!calling} onClose={() => setCalling(null)} title={calling ? L(calling.person.name) : undefined} subtitle={calling?.role}>
        {calling && (
          <div className="space-y-4 pb-2 pt-2 text-center">
            <p className="text-display font-bold text-ink">
              <bdi dir="ltr" className="tnum">
                {calling.person.phone}
              </bdi>
            </p>
            <p className="mx-auto max-w-[300px] text-caption text-ink3">{t('transport.bus.callHint')}</p>
            <Button variant="outline" block icon={Copy} onClick={() => copy(calling.person.phone)}>
              {t('transport.bus.copyNumber')}
            </Button>
          </div>
        )}
      </BottomSheet>
    </>
  );
}
