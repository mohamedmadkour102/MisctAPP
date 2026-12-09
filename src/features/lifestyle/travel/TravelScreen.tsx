import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, FileWarning, Luggage, MapPin, Plane, Star } from 'lucide-react';
import { Badge, Button, Card, ChevronEnd, EmptyState, ListGroup, NavBar, Screen, SectionHeader, SkeletonCards, StateSwitch, useScreenState } from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import { useParentLink, type ParentRequest } from '../parent';
import { ParentStrip, useGuardian } from '../shared';
import { TripArt } from './art';
import { Stars, TripStatusBadge, daysUntil, useCost, useTripDates } from './shared';
import { missingFor, tripPath, tripStatus, useTravel, type TripStatus } from './store';
import type { Trip } from './types';

interface Row {
  trip: Trip;
  status: TripStatus;
}

/* ───────────── The trip the learner is going on next ───────────── */

function NextTrip({ trip }: { trip: Trip }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const days = daysUntil(trip.startsAt);
  const missing = missingFor(trip);
  const ready = !missing.passport && missing.toPack === 0;
  const open = () => navigate(tripPath(trip.id));

  return (
    <Card padded={false} className="overflow-hidden">
      <TripArt art={trip.art} className="aspect-[20/7] w-full" />
      <div className="p-4">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="overline">{t('travel.next.label')}</p>
            <h2 className="auto-dir mt-1 text-heading font-bold text-ink">{L(trip.title)}</h2>
            <p className="tnum mt-0.5 text-caption text-ink2">{fmt.when(trip.startsAt)}</p>
          </div>
          <div className="min-w-[64px] shrink-0 rounded-ctl bg-tint-cyan px-2.5 py-2 text-center text-cyan-ink">
            {days > 0 ? (
              <>
                <span className="tnum block text-display font-bold">{days}</span>
                <span className="block text-micro font-semibold">{t('travel.next.daysLeft', { count: days })}</span>
              </>
            ) : (
              <span className="block py-2 text-caption font-bold">{t('common.today')}</span>
            )}
          </div>
        </div>

        <ul className="mt-3 space-y-2 border-t border-line pt-3 text-caption">
          <li className="flex items-start gap-2 text-ink2">
            <MapPin size={15} className="mt-0.5 shrink-0 text-ink3" aria-hidden />
            <span className="auto-dir min-w-0 flex-1">{L(trip.meetingPoint)}</span>
          </li>
          <li className="flex items-start gap-2 text-success-ink">
            <CheckCircle2 size={15} className="mt-0.5 shrink-0" aria-hidden />
            <span className="min-w-0 flex-1 font-medium">{t(trip.cost > 0 ? 'travel.next.signedPaid' : 'travel.next.signed')}</span>
          </li>
          {missing.passport && (
            <li className="flex items-start gap-2 text-warning-ink">
              <FileWarning size={15} className="mt-0.5 shrink-0" aria-hidden />
              <span className="min-w-0 flex-1 font-semibold">{t('travel.next.passportMissing')}</span>
            </li>
          )}
          {missing.toPack > 0 && (
            <li className="flex items-start gap-2 text-ink">
              <Luggage size={15} className="mt-0.5 shrink-0 text-ink3" aria-hidden />
              <span className="tnum min-w-0 flex-1 font-semibold">{t('travel.next.toPack', { count: missing.toPack })}</span>
            </li>
          )}
          {ready && (
            <li className="flex items-start gap-2 text-success-ink">
              <CheckCircle2 size={15} className="mt-0.5 shrink-0" aria-hidden />
              <span className="min-w-0 flex-1 font-medium">{t('travel.next.ready')}</span>
            </li>
          )}
        </ul>

        <Button block className="mt-4" onClick={open}>
          {t(missing.passport ? 'travel.next.uploadPassport' : missing.toPack > 0 ? 'travel.next.continuePacking' : 'travel.next.open')}
        </Button>
      </div>
    </Card>
  );
}

/* ───────────── A trip in a list ───────────── */

function TripRow({ trip, status }: Row) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const dates = useTripDates();
  const cost = useCost();
  const left = trip.seats - trip.taken;
  const registering = status === 'open' || status === 'declined';

  return (
    <button type="button" onClick={() => navigate(tripPath(trip.id))} className="press flex w-full items-center gap-3 px-4 py-3 text-start active:bg-sunken">
      <TripArt art={trip.art} className="h-14 w-[72px] shrink-0 self-start rounded-ctl" />
      <span className="min-w-0 flex-1">
        <span className="auto-dir line-clamp-2 text-body font-semibold text-ink">{L(trip.title)}</span>
        <span className="tnum mt-0.5 block truncate text-caption text-ink3">
          {dates(trip)} · {cost(trip)}
        </span>
        <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
          {status === 'attended' ? trip.rating ? <Stars value={trip.rating} size={14} /> : <Badge tone="brand" icon={Star}>{t('travel.rating.rateIt')}</Badge> : status !== 'open' ? <TripStatusBadge status={status} /> : null}
          {registering && <Badge tone={left <= 5 ? 'warning' : 'neutral'}>{t('travel.seatsLeft', { count: left })}</Badge>}
          {trip.international && status !== 'attended' && (
            <Badge tone="blue" icon={Plane}>
              {t('travel.abroad')}
            </Badge>
          )}
          {registering && <span className="tnum text-micro text-ink3">{t('travel.registerBy', { day: fmt.day(trip.deadline) })}</span>}
        </span>
      </span>
      <ChevronEnd className="shrink-0" />
    </button>
  );
}

/* ───────────── Screen ───────────── */

const latestFor = (requests: ParentRequest[], tripId: string) => requests.find((r) => r.area === 'travel' && r.kind === 'tripConsent' && r.refId === tripId);

export function TravelScreen() {
  const t = useT();
  const navigate = useNavigate();
  const guardian = useGuardian();
  const trips = useTravel((s) => s.trips);
  const requests = useParentLink((s) => s.requests);
  const screen = useScreenState('life.travel.root');

  const { mine, open, past } = useMemo(() => {
    const now = new Date();
    const rows: Row[] = trips.map((trip) => ({ trip, status: tripStatus(trip, latestFor(requests, trip.id), now) }));
    const byStart = (a: Row, b: Row) => (a.trip.startsAt < b.trip.startsAt ? -1 : 1);
    return {
      mine: rows.filter((r) => r.status === 'confirmed').sort(byStart),
      open: rows.filter((r) => r.status !== 'confirmed' && r.status !== 'attended').sort(byStart),
      past: rows.filter((r) => r.status === 'attended').sort((a, b) => -byStart(a, b)),
    };
  }, [trips, requests]);

  const [next, ...alsoBooked] = mine;

  return (
    <Screen bar={<NavBar title={t('travel.title')} fallback="/lifestyle" />}>
      <StateSwitch {...screen} skeleton={<SkeletonCards count={3} />}>
        {next ? (
          <NextTrip trip={next.trip} />
        ) : (
          <section className="flex items-start gap-3 rounded-card bg-tint-cyan p-4 text-cyan-ink">
            <Plane size={20} className="mt-0.5 shrink-0" aria-hidden />
            <div className="min-w-0 flex-1">
              <h2 className="text-body font-bold">{t('travel.none.title')}</h2>
              <p className="mt-0.5 text-caption opacity-90">{t('travel.none.body', { name: guardian.name })}</p>
            </div>
          </section>
        )}

        {alsoBooked.length > 0 && (
          <section className="space-y-3">
            <SectionHeader title={t('travel.alsoBooked')} count={alsoBooked.length} />
            <ListGroup>
              {alsoBooked.map((r) => (
                <TripRow key={r.trip.id} {...r} />
              ))}
            </ListGroup>
          </section>
        )}

        <section className="space-y-3">
          <SectionHeader title={t('travel.open.title')} count={open.length || undefined} />
          {open.length > 0 ? (
            <ListGroup>
              {open.map((r) => (
                <TripRow key={r.trip.id} {...r} />
              ))}
            </ListGroup>
          ) : (
            <EmptyState icon={Plane} title={t('travel.open.emptyTitle')} body={t('travel.open.emptyBody')} actionLabel={next ? t('travel.next.open') : undefined} onAction={next ? () => navigate(tripPath(next.trip.id)) : undefined} />
          )}
        </section>

        <section className="space-y-3">
          <SectionHeader title={t('travel.past.title')} count={past.length || undefined} />
          {past.length > 0 ? (
            <ListGroup>
              {past.map((r) => (
                <TripRow key={r.trip.id} {...r} />
              ))}
            </ListGroup>
          ) : (
            <p className="rounded-card border border-dashed border-line2 px-4 py-4 text-caption text-ink3">{t('travel.past.empty')}</p>
          )}
        </section>

        <ParentStrip what={t('travel.parentNote')} />
      </StateSwitch>
    </Screen>
  );
}
