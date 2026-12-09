import { useNavigate, useParams } from 'react-router-dom';
import { Check, CheckCircle2, Copy, FileSignature, LogOut, MapPin, Phone, Plane, Send, Wallet } from 'lucide-react';
import {
  Avatar,
  Badge,
  BottomSheet,
  Button,
  Checkbox,
  Dialog,
  EmptyState,
  FileChip,
  FileUpload,
  IconButton,
  KeyValue,
  ListGroup,
  ListRow,
  NavBar,
  Notice,
  ProgressBar,
  Screen,
  SectionHeader,
  SkeletonDetail,
  StateSwitch,
  StickyFooter,
  toast,
  useAction,
  useDisclosure,
  useScreenState,
} from '@/components';
import type { FileRef } from '@/data/types';
import { useFmt, useL, useT } from '@/i18n';
import { addDays } from '@/lib/time';
import { useDb } from '@/state/db';
import { useMoney } from '../kit';
import { useParentRequestFor } from '../parent';
import { ParentRequestNote, ParentStrip, useGuardian } from '../shared';
import { TripArt } from './art';
import { Stars, TripStatusBadge, daysUntil, inDays, useCost, useTripDates } from './shared';
import { activeRequest, missingFor, rateTrip, requestToJoin, setPassport, togglePacked, tripStatus, useTravel, withdrawFromTrip } from './store';
import type { Trip } from './types';

const CONSENT_FORM: FileRef = { name: 'Consent_form_signed.pdf', sizeKb: 212, kind: 'pdf' };

/** 'HH:MM' on the n-th day of the trip, as a Date. */
function itineraryTime(trip: Trip, dayIndex: number, clock: string): Date {
  const [h, m] = clock.split(':').map(Number);
  const d = addDays(new Date(trip.startsAt), dayIndex);
  d.setHours(h, m, 0, 0);
  return d;
}

function Facts({ items }: { items: { label: string; value: string; tone?: 'warning' }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line bg-line">
      {items.map((f) => (
        <div key={f.label} className="min-w-0 bg-surface px-3.5 py-3">
          <dt className="text-micro font-medium text-ink3">{f.label}</dt>
          <dd className={f.tone === 'warning' ? 'tnum mt-0.5 break-words text-body font-semibold text-warning-ink' : 'tnum mt-0.5 break-words text-body font-semibold text-ink'}>{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function TripScreen() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const money = useMoney();
  const navigate = useNavigate();
  const { id = '' } = useParams();
  const trip = useTravel((s) => s.trips.find((x) => x.id === id));
  const teachers = useDb((s) => s.teachers);
  const learner = useDb((s) => s.learner);
  const guardian = useGuardian();
  const latest = useParentRequestFor('travel', id, 'tripConsent');
  const screen = useScreenState('life.travel.trip');
  const dates = useTripDates();
  const cost = useCost();

  const joinSheet = useDisclosure();
  const consentSheet = useDisclosure();
  const callSheet = useDisclosure();
  const withdrawDialog = useDisclosure();

  const join = useAction(() => requestToJoin(id), { success: t('travel.join.sent', { name: guardian.name }) });
  const withdraw = useAction(() => withdrawFromTrip(id), { success: t('travel.withdraw.done') });
  const rate = useAction((n: number) => rateTrip(id, n), { success: t('travel.rating.saved'), delay: 200, offlineOk: true });

  if (!trip) {
    return (
      <Screen bar={<NavBar title={t('travel.title')} fallback="/lifestyle/travel" />}>
        <EmptyState icon={Plane} title={t('travel.trip.missingTitle')} body={t('travel.trip.missingBody')} actionLabel={t('travel.trip.backToTrips')} onAction={() => navigate('/lifestyle/travel', { replace: true })} />
      </Screen>
    );
  }

  const request = activeRequest(trip, latest);
  const status = tripStatus(trip, latest);
  const confirmed = status === 'confirmed';
  const left = trip.seats - trip.taken;
  const days = daysUntil(trip.startsAt);
  const missing = missingFor(trip);
  const leader = teachers[trip.teacherIds[0]];
  const canJoin = status === 'open' || status === 'declined';
  const paid = trip.cost > 0;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(trip.leaderPhone);
      toast(t('common.copied'), { tone: 'success' });
    } catch {
      toast(t('travel.contact.copyFailed'));
    }
  };

  return (
    <Screen
      bar={<NavBar title={L(trip.short)} fallback="/lifestyle/travel" />}
      footer={
        status === 'open' || status === 'declined' || status === 'full' || status === 'closed' ? (
          <StickyFooter>
            <Button block iconEnd={canJoin ? Send : undefined} flipIcon disabled={!canJoin} onClick={joinSheet.show}>
              {t(status === 'full' ? 'travel.join.full' : status === 'closed' ? 'travel.join.closed' : 'travel.join.action')}
            </Button>
          </StickyFooter>
        ) : undefined
      }
    >
      <StateSwitch {...screen} skeleton={<SkeletonDetail />}>
        <section className="space-y-3">
          <TripArt art={trip.art} className="aspect-[20/8] w-full rounded-card" />
          <div className="flex flex-wrap items-center gap-2">
            <TripStatusBadge status={status} />
            {trip.international && (
              <Badge tone="blue" icon={Plane}>
                {t('travel.abroad')}
              </Badge>
            )}
            {status !== 'attended' && days >= 0 && <span className="tnum text-caption font-medium text-ink3">{inDays(t, days)}</span>}
          </div>
          <div>
            <h2 className="auto-dir text-title font-bold text-ink">{L(trip.title)}</h2>
            <p className="auto-dir mt-0.5 text-caption text-ink3">{L(trip.place)}</p>
          </div>
          <p className="auto-dir text-body text-ink2">{L(trip.summary)}</p>
          {request && <ParentRequestNote request={request} />}
        </section>

        <Facts
          items={[
            { label: t('travel.trip.dates'), value: dates(trip) },
            { label: t('travel.trip.cost'), value: cost(trip) },
            ...(status === 'attended'
              ? []
              : [
                  { label: t('travel.trip.seats'), value: t('travel.trip.seatsValue', { left, total: trip.seats }), tone: !confirmed && left <= 5 ? ('warning' as const) : undefined },
                  { label: t('travel.trip.deadline'), value: fmt.when(trip.deadline) },
                ]),
          ]}
        />

        {/* ── the learner is going ── */}
        {confirmed && (
          <>
            <section className="space-y-3">
              <SectionHeader title={t('travel.mine.title')} />
              <ListGroup>
                <ListRow leading={<CheckCircle2 size={20} className="shrink-0 text-success" aria-hidden />} title={t('travel.mine.consent', { name: guardian.name })} subtitle={trip.consentAt ? fmt.when(trip.consentAt) : undefined} />
                <ListRow
                  leading={<CheckCircle2 size={20} className="shrink-0 text-success" aria-hidden />}
                  title={paid ? t('travel.mine.paid', { amount: money(trip.cost) }) : t('travel.mine.noFee')}
                  subtitle={paid && trip.paidAt ? fmt.when(trip.paidAt) : undefined}
                />
              </ListGroup>
            </section>

            <section className="space-y-3">
              <SectionHeader title={t('travel.pack.title')} />
              <div className="rounded-card border border-line bg-surface px-4 py-3">
                <div className="mb-1 flex items-center justify-between gap-3 text-caption">
                  <span className="font-semibold text-ink">{missing.toPack === 0 ? t('travel.pack.done') : t('travel.next.toPack', { count: missing.toPack })}</span>
                  <span className="tnum text-ink3">{t('travel.pack.count', { done: trip.packed.length, total: trip.bring.length })}</span>
                </div>
                <ProgressBar value={(trip.packed.length / Math.max(1, trip.bring.length)) * 100} tone={missing.toPack === 0 ? 'success' : 'cyan'} label={t('travel.pack.title')} />
                <div className="mt-2 divide-y divide-line">
                  {trip.bring.map((b) => (
                    <Checkbox key={b.id} checked={trip.packed.includes(b.id)} onChange={() => togglePacked(trip.id, b.id)}>
                      <span className="auto-dir">{L(b.text)}</span>
                    </Checkbox>
                  ))}
                </div>
              </div>
            </section>

            <section className="space-y-3">
              <SectionHeader title={t('travel.docs.title')} />
              <FileChip file={CONSENT_FORM} onOpen={consentSheet.show} />
              {trip.international && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-caption font-semibold text-ink">{t('travel.docs.passport')}</p>
                    {missing.passport ? <Badge tone="warning">{t('travel.docs.needed')}</Badge> : <Badge tone="success" icon={Check}>{t('travel.docs.uploaded')}</Badge>}
                  </div>
                  <FileUpload files={trip.passport} max={1} sampleName="Passport_copy.pdf" onChange={(files) => setPassport(trip.id, files)} />
                  <p className="text-caption text-ink3">{t('travel.docs.passportHint', { name: guardian.name })}</p>
                </div>
              )}
            </section>
          </>
        )}

        {/* ── after the trip ── */}
        {status === 'attended' && (
          <section className="space-y-3">
            <SectionHeader title={t('travel.rating.title')} />
            <div className="rounded-card border border-line bg-surface p-4">
              <p className="text-caption text-ink2">{trip.rating ? t('travel.rating.thanks') : t('travel.rating.ask')}</p>
              <div className="mt-2">
                <Stars
                  value={trip.rating ?? 0}
                  size={28}
                  onRate={(n) => rate.run(n)}
                />
              </div>
            </div>
          </section>
        )}

        <section className="space-y-3">
          <SectionHeader title={t('travel.trip.itinerary')} />
          <div className="space-y-4 rounded-card border border-line bg-surface p-4">
            {trip.itinerary.map((items, dayIndex) => (
              <div key={dayIndex}>
                {trip.itinerary.length > 1 && (
                  <p className="tnum mb-2 text-caption font-bold text-ink">
                    {t('travel.trip.day', { n: dayIndex + 1 })} <span className="font-medium text-ink3">· {fmt.day(addDays(new Date(trip.startsAt), dayIndex))}</span>
                  </p>
                )}
                <ol className="space-y-2.5">
                  {items.map((it) => (
                    <li key={it.t} className="flex gap-3">
                      <span className="tnum w-[4.75rem] shrink-0 text-caption font-semibold text-cyan-ink">{fmt.time(itineraryTime(trip, dayIndex, it.t))}</span>
                      <span className="auto-dir min-w-0 flex-1 text-caption text-ink">{L(it.text)}</span>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <SectionHeader title={t('travel.trip.meeting')} />
          <div className="flex items-start gap-3 rounded-card border border-line bg-surface p-4">
            <MapPin size={18} className="mt-0.5 shrink-0 text-ink3" aria-hidden />
            <p className="auto-dir min-w-0 flex-1 text-body text-ink">{L(trip.meetingPoint)}</p>
          </div>
        </section>

        <section className="space-y-3">
          <SectionHeader title={t('travel.trip.teachers')} count={trip.teacherIds.length} />
          <ListGroup>
            {trip.teacherIds.map((tid, i) => {
              const teacher = teachers[tid];
              if (!teacher) return null;
              const isLeader = i === 0;
              return (
                <div key={tid} className="flex min-h-[56px] items-center gap-3 py-2 ps-4 pe-1.5">
                  <Avatar name={L(teacher.name)} tone={teacher.tone} size={40} />
                  <span className="min-w-0 flex-1">
                    <span className="auto-dir block truncate text-body font-medium text-ink">{L(teacher.name)}</span>
                    <span className="block truncate text-caption text-ink3">{isLeader ? t('travel.trip.leader') : L(teacher.title)}</span>
                  </span>
                  {isLeader && confirmed ? <IconButton icon={Phone} tone="accent" label={t('travel.contact.call', { name: L(teacher.name) })} onClick={callSheet.show} /> : <span className="w-2.5" />}
                </div>
              );
            })}
          </ListGroup>
          {confirmed && <p className="px-1 text-caption text-ink3">{t('travel.contact.hint')}</p>}
        </section>

        <section className="space-y-3">
          <SectionHeader title={t('travel.trip.includes')} />
          <div className="rounded-card border border-line bg-surface p-4">
            <p className="flex items-center gap-2 text-body font-semibold text-ink">
              <Wallet size={17} className="shrink-0 text-ink3" aria-hidden />
              <span className="tnum">{paid ? t('travel.trip.costLine', { amount: money(trip.cost) }) : t('travel.trip.freeLine')}</span>
            </p>
            <ul className="mt-2.5 space-y-1.5">
              {trip.includes.map((x, i) => (
                <li key={i} className="flex items-start gap-2 text-caption text-ink2">
                  <Check size={14} className="mt-0.5 shrink-0 text-success" aria-hidden />
                  <span className="auto-dir min-w-0 flex-1">{L(x)}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {!confirmed && status !== 'attended' && (
          <section className="space-y-3">
            <SectionHeader title={t('travel.trip.bring')} />
            <ul className="space-y-2 rounded-card border border-line bg-surface p-4">
              {trip.bring.map((b) => (
                <li key={b.id} className="flex items-start gap-2.5 text-caption text-ink">
                  <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-ink4" aria-hidden />
                  <span className="auto-dir min-w-0 flex-1">{L(b.text)}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {confirmed && (
          <ListGroup>
            <ListRow leading={<LogOut size={20} className="shrink-0 text-danger-ink rtl:-scale-x-100" aria-hidden />} title={t('travel.withdraw.action')} destructive onClick={withdrawDialog.show} />
          </ListGroup>
        )}

        {!confirmed && status !== 'attended' && <ParentStrip what={t('travel.parentNote')} />}
      </StateSwitch>

      {/* Request to join */}
      <BottomSheet
        open={joinSheet.open}
        onClose={joinSheet.hide}
        title={t('travel.join.title')}
        subtitle={L(trip.title)}
        footer={
          <Button
            block
            iconEnd={Send}
            flipIcon
            loading={join.pending}
            onClick={async () => {
              await join.run();
              joinSheet.hide();
            }}
          >
            {t('travel.join.send', { name: guardian.name })}
          </Button>
        }
      >
        <div className="space-y-4 pb-2">
          <ol className="space-y-3">
            {[
              { icon: FileSignature, text: t('travel.join.step1', { name: guardian.name }) },
              { icon: Wallet, text: paid ? t('travel.join.step2Paid', { amount: money(trip.cost) }) : t('travel.join.step2Free') },
              { icon: CheckCircle2, text: t('travel.join.step3') },
            ].map(({ icon: Icon, text }, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-tint-cyan text-cyan-ink">
                  <Icon size={16} aria-hidden />
                </span>
                <span className="min-w-0 flex-1 pt-1 text-body text-ink2">{text}</span>
              </li>
            ))}
          </ol>
          <ListGroup>
            <KeyValue label={t('travel.trip.dates')} value={<span className="tnum">{dates(trip)}</span>} />
            <KeyValue label={t('travel.trip.cost')} value={<span className="tnum">{cost(trip)}</span>} />
            <KeyValue label={t('travel.trip.seats')} value={<span className="tnum">{t('travel.seatsLeft', { count: left })}</span>} />
          </ListGroup>
          {trip.international && <Notice tone="info" icon={Plane}>{t('travel.join.passportNote')}</Notice>}
        </div>
      </BottomSheet>

      {/* Signed consent form */}
      <BottomSheet open={consentSheet.open} onClose={consentSheet.hide} title={t('travel.docs.consentTitle')} subtitle={L(trip.title)}>
        <div className="space-y-4 pb-2">
          <ListGroup>
            <KeyValue label={t('travel.docs.student')} value={L(learner.name)} />
            <KeyValue label={t('travel.docs.studentId')} value={<bdi dir="ltr" className="tnum">{learner.studentId}</bdi>} />
            <KeyValue label={t('travel.docs.signedBy')} value={t('travel.docs.signedByValue', { name: guardian.name, relation: guardian.relation })} />
            {trip.consentAt && <KeyValue label={t('travel.docs.signedOn')} value={<span className="tnum">{fmt.when(trip.consentAt)}</span>} />}
            <KeyValue label={t('travel.docs.fee')} value={<span className="tnum">{paid ? t('travel.docs.feePaid', { amount: money(trip.cost) }) : t('travel.free')}</span>} />
          </ListGroup>
          <p className="px-1 text-caption text-ink3">{t('travel.docs.consentNote')}</p>
        </div>
      </BottomSheet>

      {/* Trip leader's number */}
      <BottomSheet open={callSheet.open} onClose={callSheet.hide} title={leader ? L(leader.name) : undefined} subtitle={t('travel.trip.leader')}>
        <div className="space-y-4 pb-2 pt-2 text-center">
          <p className="text-display font-bold text-ink">
            <bdi dir="ltr" className="tnum">
              {trip.leaderPhone}
            </bdi>
          </p>
          <p className="mx-auto max-w-[300px] text-caption text-ink3">{t('travel.contact.sheetHint')}</p>
          <Button variant="outline" block icon={Copy} onClick={copy}>
            {t('travel.contact.copy')}
          </Button>
        </div>
      </BottomSheet>

      <Dialog
        open={withdrawDialog.open}
        onClose={withdrawDialog.hide}
        tone="danger"
        icon={LogOut}
        title={t('travel.withdraw.title')}
        body={paid ? t('travel.withdraw.bodyPaid', { amount: money(trip.cost), name: guardian.name }) : t('travel.withdraw.bodyFree', { name: guardian.name })}
        confirmLabel={t('travel.withdraw.confirm')}
        loading={withdraw.pending}
        onConfirm={async () => {
          await withdraw.run();
          withdrawDialog.hide();
        }}
      />
    </Screen>
  );
}
