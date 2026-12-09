import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CalendarCheck, CalendarClock, CheckCircle2, Info, DoorOpen, MapPin, SearchX, UsersRound } from 'lucide-react';
import {
  Badge,
  BottomSheet,
  Button,
  ChevronEnd,
  Dialog,
  EmptyState,
  KeyValue,
  ListGroup,
  NavBar,
  Notice,
  ProgressBar,
  Screen,
  SectionHeader,
  SkeletonDetail,
  SkeletonList,
  StateSwitch,
  StickyFooter,
  cn,
  toast,
  useAction,
  useScreenState,
} from '@/components';
import type { ISO } from '@/data/types';
import { useFmt, useL, useT } from '@/i18n';
import { useMoney } from '../kit';
import { useParentRequestFor, type ParentRequest } from '../parent';
import { ParentRequestNote, ParentStatusBadge, useGuardian } from '../shared';
import { BringList, CoachLine, MetaLine, SportArt, SportTile, useTimeRange } from './shared';
import { bookTryout, cancelTryout, leaveProgram, requestEnrol, useSports } from './store';
import type { Program } from './types';

type View = 'timetable' | 'member' | 'tryout' | 'pending' | 'declined' | 'none';

function viewOf(p: Program, request: ParentRequest | undefined): View {
  if (p.compulsory) return 'timetable';
  if (p.status === 'member') return 'member';
  if (p.status === 'tryout') return 'tryout';
  if (request?.status === 'pending') return 'pending';
  if (request?.status === 'declined') return 'declined';
  return 'none';
}

/** "Sun, Tue · 3:30 PM" — the weekdays come from the dates, so they are always right. */
function useSlotsLine(): (p: Program) => string {
  const t = useT();
  const fmt = useFmt();
  return (p) => {
    if (!p.slots.length) return '';
    const days = [...new Set(p.slots.map((s) => fmt.weekdayShort(new Date(s.at))))];
    return `${days.join(t('sports.sep'))} · ${fmt.time(p.slots[0].at)}`;
  };
}

/* ───────────── List ───────────── */

function ProgramRow({ program }: { program: Program }) {
  const t = useT();
  const L = useL();
  const money = useMoney();
  const navigate = useNavigate();
  const slotsLine = useSlotsLine();
  const request = useParentRequestFor('sports', program.id, 'programEnrol');
  const view = viewOf(program, request);
  const low = program.seatsLeft != null && program.seatsLeft <= 4;

  return (
    <button type="button" onClick={() => navigate(`/lifestyle/sports/programs/${program.id}`)} className="press flex w-full items-center gap-3 px-4 py-3 text-start active:bg-sunken">
      <SportTile sport={program.sport} />
      <span className="min-w-0 flex-1">
        <span className="auto-dir block truncate text-body font-semibold text-ink">{L(program.name)}</span>
        <span className="tnum mt-0.5 block truncate text-caption text-ink3">
          {slotsLine(program)} · {L(program.place)}
        </span>
        <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
          {view === 'timetable' && <Badge tone="neutral">{t('sports.programs.timetable')}</Badge>}
          {view === 'member' && (
            <Badge tone="success" icon={CheckCircle2}>
              {t(program.group === 'school' ? 'sports.programs.inSquad' : 'sports.programs.enrolled')}
            </Badge>
          )}
          {view === 'tryout' && (
            <Badge tone="brand" icon={CalendarCheck}>
              {t('sports.programs.tryoutBooked')}
            </Badge>
          )}
          {(view === 'pending' || view === 'declined') && request && <ParentStatusBadge status={request.status} />}
          {program.fee != null && view !== 'member' && <span className="tnum text-caption font-semibold text-ink2">{t('sports.programs.feePerTerm', { fee: money(program.fee) })}</span>}
          {program.fee != null && view === 'none' && program.seatsLeft != null && (
            <span className={cn('tnum text-caption', low ? 'font-semibold text-warning-ink' : 'text-ink3')}>{t('sports.programs.seatsLeft', { count: program.seatsLeft })}</span>
          )}
          {program.fee == null && view === 'none' && <span className="text-caption text-ink3">{t('sports.programs.free')}</span>}
        </span>
      </span>
      <ChevronEnd />
    </button>
  );
}

export function ProgramsScreen() {
  const t = useT();
  const guardian = useGuardian();
  const screen = useScreenState('life.sports.programs');
  const programs = useSports((s) => s.programs);
  const school = programs.filter((p) => p.group === 'school');
  const extra = programs.filter((p) => p.group === 'extra');

  return (
    <Screen bar={<NavBar title={t('sports.programs.title')} fallback="/lifestyle/sports" />}>
      <StateSwitch {...screen} skeleton={<SkeletonList rows={6} />}>
        <section className="space-y-3">
          <SectionHeader title={t('sports.programs.school')} count={school.length} />
          <p className="text-caption text-ink3">{t('sports.programs.schoolHint')}</p>
          <ListGroup>
            {school.map((p) => (
              <ProgramRow key={p.id} program={p} />
            ))}
          </ListGroup>
        </section>
        <section className="space-y-3">
          <SectionHeader title={t('sports.programs.extra')} count={extra.length} />
          <p className="text-caption text-ink3">{t('sports.programs.extraHint', { parent: guardian.name })}</p>
          <ListGroup>
            {extra.map((p) => (
              <ProgramRow key={p.id} program={p} />
            ))}
          </ListGroup>
        </section>
      </StateSwitch>
    </Screen>
  );
}

/* ───────────── Detail ───────────── */

function TryoutSheet({ program, open, onClose }: { program: Program; open: boolean; onClose: () => void }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const guardian = useGuardian();
  const options = (program.tryouts ?? []).filter((at) => new Date(at).getTime() > Date.now());
  const [picked, setPicked] = useState<ISO | null>(null);
  const choice = picked && options.includes(picked) ? picked : options[0];
  const book = useAction(() => {
    if (choice) bookTryout(program.id, choice);
  });

  const submit = async () => {
    await book.run();
    onClose();
    toast(t('sports.programs.tryoutToast'), { tone: 'success' });
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={t('sports.programs.tryoutTitle')}
      subtitle={L(program.name)}
      footer={
        <Button block disabled={!choice} loading={book.pending} onClick={submit}>
          {t('sports.programs.tryoutConfirm')}
        </Button>
      }
    >
      <p className="text-caption text-ink2">{t('sports.programs.tryoutBody', { parent: guardian.name })}</p>
      <div role="radiogroup" aria-label={t('sports.programs.tryoutTitle')} className="mt-3 divide-y divide-line overflow-hidden rounded-card border border-line">
        {options.map((at) => {
          const on = at === choice;
          return (
            <button key={at} type="button" role="radio" aria-checked={on} onClick={() => setPicked(at)} className={cn('press flex min-h-[56px] w-full items-center gap-3 px-4 py-2.5 text-start', on ? 'bg-tint-cyan' : 'bg-surface active:bg-sunken')}>
              <span className={cn('grid h-5 w-5 shrink-0 place-items-center rounded-full border-2', on ? 'border-cyan-ink' : 'border-line2')}>{on && <span className="h-2.5 w-2.5 rounded-full bg-cyan-ink" />}</span>
              <span className="min-w-0 flex-1">
                <span className="tnum block text-body font-medium text-ink">{fmt.when(at)}</span>
                <span className="block truncate text-caption text-ink3">{L(program.place)}</span>
              </span>
            </button>
          );
        })}
      </div>
    </BottomSheet>
  );
}

function EnrolSheet({ program, open, onClose }: { program: Program; open: boolean; onClose: () => void }) {
  const t = useT();
  const L = useL();
  const money = useMoney();
  const guardian = useGuardian();
  const slotsLine = useSlotsLine();
  const send = useAction(() => requestEnrol(program.id));

  const submit = async () => {
    await send.run();
    onClose();
    toast(t('sports.programs.requestToast', { parent: guardian.name }), { tone: 'success' });
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={t('sports.programs.enrolTitle', { parent: guardian.name })}
      subtitle={L(program.name)}
      footer={
        <Button block loading={send.pending} onClick={submit}>
          {t('sports.programs.enrolConfirm')}
        </Button>
      }
    >
      <p className="text-caption text-ink2">{t('sports.programs.enrolBody', { parent: guardian.name })}</p>
      <ListGroup className="mt-3">
        <KeyValue label={t('sports.programs.fee')} value={<span className="tnum">{program.fee != null ? money(program.fee) : ''}</span>} />
        <KeyValue label={t('sports.programs.when')} value={<span className="tnum">{slotsLine(program)}</span>} />
        <KeyValue label={t('sports.programs.where')} value={L(program.place)} />
      </ListGroup>
    </BottomSheet>
  );
}

export function ProgramScreen() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const money = useMoney();
  const navigate = useNavigate();
  const guardian = useGuardian();
  const range = useTimeRange();
  const { id = '' } = useParams();
  const screen = useScreenState('life.sports.program');
  const program = useSports((s) => s.programs.find((p) => p.id === id));
  const request = useParentRequestFor('sports', id, 'programEnrol');
  const [sheet, setSheet] = useState<'tryout' | 'enrol' | null>(null);
  const [confirm, setConfirm] = useState<'leave' | 'cancelTryout' | null>(null);
  const leave = useAction(() => leaveProgram(id), { success: t('sports.programs.leftToast') });
  const cancel = useAction(() => cancelTryout(id), { success: t('sports.programs.tryoutCancelled') });

  if (!program) {
    return (
      <Screen bar={<NavBar title={t('sports.programs.title')} fallback="/lifestyle/sports/programs" />}>
        <EmptyState icon={SearchX} title={t('sports.programs.missingTitle')} body={t('sports.programs.missingBody')} actionLabel={t('sports.browse')} onAction={() => navigate('/lifestyle/sports/programs', { replace: true })} />
      </Screen>
    );
  }

  const view = viewOf(program, request);
  const school = program.group === 'school';
  const full = program.seatsLeft === 0;
  const taken = program.seatsTotal != null && program.seatsLeft != null ? program.seatsTotal - program.seatsLeft : undefined;

  const footer =
    screen.state !== 'ready' ? undefined : school && view === 'none' ? (
      <StickyFooter>
        <Button block icon={CalendarClock} onClick={() => setSheet('tryout')}>
          {t('sports.programs.bookTryout')}
        </Button>
      </StickyFooter>
    ) : !school && (view === 'none' || view === 'declined') ? (
      <StickyFooter>
        <Button block disabled={full} onClick={() => setSheet('enrol')}>
          {full ? t('sports.programs.full') : t('sports.programs.askParent', { parent: guardian.name })}
        </Button>
      </StickyFooter>
    ) : undefined;

  return (
    <Screen bar={<NavBar title={L(program.name)} fallback="/lifestyle/sports/programs" />} footer={footer}>
      <StateSwitch {...screen} skeleton={<SkeletonDetail />}>
        <section className="space-y-4">
          <SportArt sport={program.sport} />
          <div className="flex items-start gap-3">
            <SportTile sport={program.sport} size={44} />
            <div className="min-w-0 flex-1">
              <h2 className="auto-dir text-title font-bold text-ink">{L(program.name)}</h2>
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                <Badge tone={school ? 'info' : 'blue'}>{t(school ? 'sports.programs.schoolTag' : 'sports.programs.extraTag')}</Badge>
                {program.fee != null ? <span className="tnum text-caption font-semibold text-ink2">{t('sports.programs.feePerTerm', { fee: money(program.fee) })}</span> : <span className="text-caption text-ink3">{t('sports.programs.free')}</span>}
              </div>
            </div>
          </div>
          <p className="auto-dir text-body text-ink2">{L(program.summary)}</p>
        </section>

        {view === 'timetable' && (
          <Notice tone="info" icon={Info} title={t('sports.programs.timetableTitle')}>
            {t('sports.programs.timetableBody')}
          </Notice>
        )}
        {view === 'tryout' && program.tryoutAt && (
          <Notice
            tone="brand"
            icon={CalendarCheck}
            title={t('sports.programs.tryoutBooked')}
            action={
              <Button size="sm" variant="ghost" onClick={() => setConfirm('cancelTryout')}>
                {t('common.cancel')}
              </Button>
            }
          >
            <span className="tnum">{fmt.when(program.tryoutAt)}</span> · {L(program.place)}
          </Notice>
        )}
        {view === 'member' &&
          (request?.status === 'approved' ? (
            <ParentRequestNote request={request} />
          ) : (
            <Notice tone="success" icon={CheckCircle2} title={t(school ? 'sports.programs.inSquad' : 'sports.programs.enrolled')}>
              {program.joinedAt ? t(school ? 'sports.programs.sinceSquad' : 'sports.programs.sinceEnrolled', { when: fmt.dateLong(program.joinedAt), parent: guardian.name }) : null}
            </Notice>
          ))}
        {(view === 'pending' || view === 'declined') && <ParentRequestNote request={request} />}

        <section className="space-y-3">
          <SectionHeader title={t('sports.programs.details')} />
          <ListGroup>
            <div className="px-4 py-3">
              <CoachLine coachId={program.coachId} />
            </div>
            <div className="space-y-1.5 px-4 py-3">
              <p className="text-caption text-ink3">{t('sports.programs.when')}</p>
              {program.slots.map((s) => (
                <p key={s.at} className="tnum text-body font-medium text-ink">
                  {fmt.weekdayShort(new Date(s.at))} · {range(s.at, s.durationMin)}
                </p>
              ))}
            </div>
            <div className="px-4 py-3">
              <MetaLine icon={MapPin}>
                <span className="text-body font-medium text-ink">{L(program.place)}</span>
              </MetaLine>
            </div>
            {program.provider && <KeyValue label={t('sports.programs.provider')} value={L(program.provider)} />}
            {program.level && <KeyValue label={t('sports.programs.level')} value={L(program.level)} />}
            {program.fee != null && <KeyValue label={t('sports.programs.fee')} value={<span className="tnum">{money(program.fee)}</span>} />}
            {program.seatsTotal != null && program.seatsLeft != null && taken != null && (
              <div className="px-4 py-3">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <span className="flex items-center gap-1.5 text-caption text-ink3">
                    <UsersRound size={14} aria-hidden />
                    {t('sports.programs.seats')}
                  </span>
                  <span className={cn('tnum text-caption font-semibold', program.seatsLeft <= 4 ? 'text-warning-ink' : 'text-ink2')}>{t('sports.programs.seatsOf', { left: program.seatsLeft, total: program.seatsTotal })}</span>
                </div>
                <ProgressBar value={(taken / program.seatsTotal) * 100} tone={program.seatsLeft <= 4 ? 'orange' : 'cyan'} label={t('sports.programs.seats')} />
              </div>
            )}
          </ListGroup>
        </section>

        <section className="space-y-3">
          <SectionHeader title={t('sports.programs.about')} />
          <p className="auto-dir text-body text-ink2">{L(program.about)}</p>
          <ul className="space-y-2">
            {program.includes.map((line) => (
              <li key={line.en} className="flex items-start gap-2.5 text-body text-ink">
                <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-cyan-ink" aria-hidden />
                <span className="auto-dir min-w-0 flex-1">{L(line)}</span>
              </li>
            ))}
          </ul>
        </section>

        <BringList items={program.bring} />

        {view === 'member' && (
          <Button variant="dangerTonal" block icon={DoorOpen} onClick={() => setConfirm('leave')}>
            {t(school ? 'sports.programs.leaveTeam' : 'sports.programs.leave')}
          </Button>
        )}
      </StateSwitch>

      <TryoutSheet program={program} open={sheet === 'tryout'} onClose={() => setSheet(null)} />
      <EnrolSheet program={program} open={sheet === 'enrol'} onClose={() => setSheet(null)} />
      <Dialog
        open={confirm === 'leave'}
        onClose={() => setConfirm(null)}
        tone="danger"
        icon={DoorOpen}
        title={t('sports.programs.leaveTitle', { name: L(program.name) })}
        body={t(school ? 'sports.programs.leaveBodySchool' : 'sports.programs.leaveBodyExtra', { parent: guardian.name })}
        confirmLabel={t('sports.programs.leaveConfirm')}
        loading={leave.pending}
        onConfirm={async () => {
          await leave.run();
          setConfirm(null);
        }}
      />
      <Dialog
        open={confirm === 'cancelTryout'}
        onClose={() => setConfirm(null)}
        tone="danger"
        icon={CalendarClock}
        title={t('sports.programs.cancelTryoutTitle')}
        body={t('sports.programs.cancelTryoutBody')}
        confirmLabel={t('sports.programs.cancelTryoutConfirm')}
        cancelLabel={t('sports.programs.keep')}
        loading={cancel.pending}
        onConfirm={async () => {
          await cancel.run();
          setConfirm(null);
        }}
      />
    </Screen>
  );
}
