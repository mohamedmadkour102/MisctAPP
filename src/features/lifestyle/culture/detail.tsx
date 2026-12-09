import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { BookmarkPlus, Check, GraduationCap, Library, MessageSquareText, PenLine, Play, Send, Ticket, Trash2 } from 'lucide-react';
import {
  Avatar,
  Badge,
  Button,
  Dialog,
  EmptyState,
  IconTile,
  ListGroup,
  ListRow,
  NavBar,
  Notice,
  ProgressBar,
  Screen,
  SectionHeader,
  Segmented,
  SkeletonDetail,
  StateSwitch,
  StickyFooter,
  toast,
  useAction,
  useDisclosure,
  useScreenState,
} from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import { useDb } from '@/state/db';
import { Cover, TYPE_ICON } from './art';
import { EventSheet, ProgressSheet, ReflectionSheet } from './sheets';
import { Stars, useLength, useTeacher } from './shared';
import { attendEvent, cancelReservation, eventEnded, isWatch, markSeen, removeFromList, reserveCopy, seatsLeft, setListStatus, useCulture } from './store';
import type { CultureEvent, Entry, ListStatus, Recommendation } from './types';

/* ───────────── Where to find it ───────────── */

function LibraryBlock({ rec }: { rec: Recommendation }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const reservation = useCulture((s) => s.reservations[rec.id]);
  const confirm = useDisclosure();
  const library = rec.library;
  const reserve = useAction(() => {
    const made = reserveCopy(rec.id);
    if (made) toast(t('culture.library.reservedToast', { when: fmt.when(made.pickupBy) }), { tone: 'success' });
    else toast(t('culture.library.noneToast'), { tone: 'danger' });
  });
  const cancel = useAction(
    () => {
      cancelReservation(rec.id);
      confirm.hide();
    },
    { success: t('culture.library.cancelled') },
  );
  if (!library) return null;

  if (reservation) {
    return (
      <div className="p-4">
        <div className="flex items-start gap-3">
          <IconTile icon={Library} tone="green" />
          <div className="min-w-0 flex-1">
            <p className="text-body font-semibold text-ink">{t('culture.library.reserved')}</p>
            <p className="tnum mt-0.5 text-caption text-ink2">{t('culture.library.pickupBy', { when: fmt.when(reservation.pickupBy) })}</p>
            <p className="mt-0.5 text-caption text-ink3">
              {t('culture.library.code')}{' '}
              <bdi dir="ltr" className="tnum font-semibold text-ink">
                {reservation.code}
              </bdi>{' '}
              · {t('culture.library.shelf')}{' '}
              <bdi dir="ltr" className="tnum">
                {library.shelf}
              </bdi>
            </p>
          </div>
        </div>
        <Button block size="sm" variant="outline" className="mt-3" onClick={confirm.show}>
          {t('culture.library.cancel')}
        </Button>
        <Dialog open={confirm.open} onClose={confirm.hide} title={t('culture.library.cancelTitle')} body={t('culture.library.cancelBody')} tone="danger" confirmLabel={t('culture.library.cancel')} cancelLabel={t('culture.library.keep')} onConfirm={() => cancel.run()} loading={cancel.pending} />
      </div>
    );
  }

  const free = library.available;
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <IconTile icon={Library} tone={free ? 'cyan' : 'slate'} />
      <div className="min-w-0 flex-1">
        <p className="auto-dir text-body font-medium text-ink">{L(rec.where)}</p>
        <p className="tnum mt-0.5 text-caption text-ink3">
          {free ? t('culture.library.available', { count: free, total: library.copies }) : t('culture.library.none', { total: library.copies })} · {t('culture.library.shelf')}{' '}
          <bdi dir="ltr">{library.shelf}</bdi>
        </p>
      </div>
      <Button size="sm" variant="tonal" loading={reserve.pending} disabled={!free} onClick={() => reserve.run()}>
        {t('culture.library.reserve')}
      </Button>
    </div>
  );
}

function ScreeningBlock({ event, onOpen }: { event: CultureEvent; onOpen: () => void }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const left = seatsLeft(event) ?? 0;
  const ended = eventEnded(event);
  return (
    <ListRow
      leading={<IconTile icon={Ticket} tone={event.going ? 'green' : ended ? 'slate' : 'orange'} />}
      title={<span className="tnum">{fmt.when(event.at)}</span>}
      subtitle={
        <span className="tnum">
          {L(event.venue)} · {ended ? t('culture.events.endedShort') : event.going ? t('culture.events.seatBooked') : left ? t('culture.events.seatsLeft', { count: left }) : t('culture.events.full')}
        </span>
      }
      chevron
      onClick={onOpen}
    />
  );
}

/* ───────────── The learner's own record ───────────── */

function MyRecord({ rec, entry, onLog }: { rec: Recommendation; entry: Entry; onLog: () => void }) {
  const t = useT();
  const fmt = useFmt();
  const watch = isWatch(rec);
  const items: { value: ListStatus; label: string }[] = [
    { value: 'want', label: t('culture.status.want') },
    { value: 'now', label: t(watch ? 'culture.status.watching' : 'culture.status.reading') },
    { value: 'done', label: t('culture.status.done') },
  ];
  const pct = (entry.progress / rec.length) * 100;
  return (
    <section className="space-y-3">
      <SectionHeader title={t('culture.detail.mine')} />
      <Segmented items={items} value={entry.status} onChange={(status) => status !== entry.status && setListStatus(rec.id, status)} className="w-full" />
      {entry.status === 'now' && (
        <button type="button" onClick={onLog} className="press block w-full rounded-card border border-line bg-surface p-4 text-start active:bg-sunken">
          <span className="flex items-baseline justify-between gap-3">
            <span className="tnum text-body font-semibold text-ink">{t(watch ? 'culture.progress.minutesOf' : 'culture.progress.pagesOf', { done: entry.progress, total: rec.length })}</span>
            <span className="tnum text-caption font-bold text-ink">{fmt.pct(pct)}</span>
          </span>
          <ProgressBar value={pct} thick className="mt-2.5" label={t('culture.progress.label')} />
        </button>
      )}
      {entry.status === 'done' && entry.finishedAt && (
        <p className="tnum flex items-center gap-2 text-caption text-ink2">
          <Check size={15} className="shrink-0 text-success-ink" aria-hidden />
          {t(watch ? 'culture.detail.watchedOn' : 'culture.detail.finishedOn', { when: fmt.dateLong(entry.finishedAt) })}
        </p>
      )}
    </section>
  );
}

function Reflection({ rec, entry, onEdit }: { rec: Recommendation; entry: Entry; onEdit: () => void }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const teacher = useTeacher(rec.teacherId);
  if (!entry.rating) {
    return (
      <section className="space-y-3">
        <SectionHeader title={t('culture.reflect.title')} />
        <Notice tone="info" icon={MessageSquareText}>
          {t('culture.reflect.prompt', { name: teacher.name })}
        </Notice>
      </section>
    );
  }
  return (
    <section className="space-y-3">
      <SectionHeader title={t('culture.reflect.title')} action={t('common.edit')} onAction={onEdit} />
      <div className="rounded-card border border-line bg-surface p-4">
        <Stars value={entry.rating} size={18} />
        {entry.reflection ? <p className="auto-dir mt-2.5 whitespace-pre-line text-body text-ink">{L(entry.reflection)}</p> : <p className="mt-2 text-caption text-ink3">{t('culture.reflect.noText')}</p>}
        {entry.reflection && (
          <p className="tnum mt-2.5 flex items-center gap-1.5 text-micro font-medium text-ink3">
            {entry.sentAt ? (
              <>
                <Send size={12} className="shrink-0 rtl:-scale-x-100" aria-hidden />
                {t('culture.reflect.sentTo', { name: teacher.name, when: fmt.when(entry.sentAt, false) })}
              </>
            ) : (
              t('culture.reflect.private')
            )}
          </p>
        )}
        {entry.reply && (
          <div className="mt-3 flex items-start gap-2.5 border-t border-line pt-3">
            <Avatar name={teacher.name} tone={teacher.tone} size={28} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-caption font-semibold text-ink">{teacher.name}</p>
              <p className="auto-dir mt-0.5 text-caption text-ink2">{L(entry.reply)}</p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/* ───────────── Screen ───────────── */

export function RecommendationScreen() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const { id = '' } = useParams();
  const screen = useScreenState('life.culture.detail');
  const rec = useCulture((s) => s.recs.find((r) => r.id === id));
  const entry = useCulture((s) => s.entries[id]);
  const event = useCulture((s) => (rec?.eventId ? s.events.find((e) => e.id === rec.eventId) : undefined));
  const teacher = useTeacher(rec?.teacherId ?? '');
  const course = useDb((s) => (rec?.courseId ? s.courses[rec.courseId] : undefined));
  const length = useLength();
  const logSheet = useDisclosure();
  const reflectSheet = useDisclosure();
  const removeDialog = useDisclosure();
  const [eventOpen, setEventOpen] = useState(false);

  useEffect(() => {
    if (rec) markSeen(rec.id);
  }, [rec]);

  const add = useAction(() => setListStatus(id, 'want'), { success: t('culture.detail.added'), offlineOk: true });
  const book = useAction(() => {
    if (!event) return;
    if (attendEvent(event.id)) toast(t('culture.events.booked', { when: fmt.when(event.at) }), { tone: 'success' });
    else toast(t('culture.events.fullToast'), { tone: 'danger' });
  });
  const start = useAction(() => setListStatus(id, 'now'), { offlineOk: true });
  const remove = useAction(
    () => {
      removeFromList(id);
      removeDialog.hide();
    },
    { success: t('culture.detail.removed'), offlineOk: true },
  );

  if (!rec) {
    return (
      <Screen bar={<NavBar title={t('culture.title')} fallback="/lifestyle/culture" />}>
        <EmptyState title={t('culture.detail.missingTitle')} body={t('culture.detail.missingBody')} actionLabel={t('culture.detail.backToPicks')} onAction={() => navigate('/lifestyle/culture', { replace: true })} />
      </Screen>
    );
  }

  const watch = isWatch(rec);
  const Icon = TYPE_ICON[rec.type];
  // a film that has not been shown yet cannot be started: the one thing to do is to get a seat
  const screening = event && !eventEnded(event) ? event : undefined;
  const full = screening ? seatsLeft(screening) === 0 : false;

  let footer: ReactNode = null;
  if (screen.state === 'ready' && screening) {
    if (!screening.going) {
      footer = (
        <Button block icon={Ticket} loading={book.pending} disabled={full} onClick={() => book.run()}>
          {t(full ? 'culture.events.full' : 'culture.events.book')}
        </Button>
      );
    }
  } else if (screen.state === 'ready') {
    if (!entry) {
      footer = (
        <Button block icon={BookmarkPlus} loading={add.pending} onClick={() => add.run()}>
          {t('culture.detail.add')}
        </Button>
      );
    } else if (entry.status === 'want') {
      footer = (
        <Button block icon={Play} loading={start.pending} onClick={() => start.run()}>
          {t(watch ? 'culture.detail.startWatch' : 'culture.detail.startRead')}
        </Button>
      );
    } else if (entry.status === 'now') {
      footer = (
        <Button block icon={PenLine} onClick={logSheet.show}>
          {t('culture.progress.log')}
        </Button>
      );
    } else if (!entry.rating) {
      footer = (
        <Button block icon={MessageSquareText} onClick={reflectSheet.show}>
          {t('culture.reflect.write')}
        </Button>
      );
    }
  }

  return (
    <Screen bar={<NavBar title={t('culture.title')} fallback="/lifestyle/culture" />} footer={footer ? <StickyFooter>{footer}</StickyFooter> : undefined}>
      <StateSwitch {...screen} skeleton={<SkeletonDetail />}>
        <header className="flex gap-4">
          <Cover rec={rec} size="lg" />
          <div className="min-w-0 flex-1">
            <Badge tone="blue" icon={Icon}>
              {t(`culture.type.${rec.type}`)}
            </Badge>
            <h2 className="auto-dir mt-2 text-title font-bold text-ink">{L(rec.title)}</h2>
            <p className="mt-1 text-body text-ink2">{L(rec.creator)}</p>
            <p className="tnum mt-0.5 text-caption text-ink3">
              {rec.year} · {length(rec)}
            </p>
          </div>
        </header>

        <p className="auto-dir text-body text-ink2">{L(rec.about)}</p>

        <section className="space-y-3">
          <SectionHeader title={t('culture.detail.why')} />
          <div className="rounded-card border border-line bg-surface p-4">
            <div className="flex items-center gap-3">
              <Avatar name={teacher.name} tone={teacher.tone} size={40} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-body font-semibold text-ink">{teacher.name}</p>
                <p className="tnum truncate text-caption text-ink3">
                  {teacher.title} · {fmt.rel(rec.recommendedAt)}
                </p>
              </div>
            </div>
            <p className="auto-dir mt-3 border-s-2 border-cyan ps-3 text-body text-ink">{L(rec.note)}</p>
          </div>
          {course && (
            <ListGroup>
              <ListRow
                leading={<IconTile icon={GraduationCap} tone="slate" />}
                title={L(course.title)}
                subtitle={t('culture.detail.goesWith')}
                chevron={course.enrollment === 'enrolled'}
                onClick={course.enrollment === 'enrolled' ? () => navigate(`/learning/course/${course.id}`) : undefined}
              />
            </ListGroup>
          )}
        </section>

        {entry && <MyRecord rec={rec} entry={entry} onLog={logSheet.show} />}
        {entry?.status === 'done' && <Reflection rec={rec} entry={entry} onEdit={reflectSheet.show} />}

        <section className="space-y-3">
          <SectionHeader title={t('culture.detail.where')} />
          <ListGroup>
            {event && <ScreeningBlock event={event} onOpen={() => setEventOpen(true)} />}
            {rec.library ? <LibraryBlock rec={rec} /> : !event && <ListRow leading={<IconTile icon={Icon} tone="slate" />} title={L(rec.where)} />}
          </ListGroup>
        </section>

        {entry ? (
          <Button block variant="ghost" icon={Trash2} onClick={removeDialog.show}>
            {t('culture.detail.remove')}
          </Button>
        ) : screening ? (
          <Button block variant="outline" icon={BookmarkPlus} loading={add.pending} onClick={() => add.run()}>
            {t('culture.detail.add')}
          </Button>
        ) : null}
      </StateSwitch>

      <ProgressSheet open={logSheet.open} rec={rec} entry={entry} onClose={logSheet.hide} />
      <ReflectionSheet open={reflectSheet.open} rec={rec} entry={entry} onClose={reflectSheet.hide} />
      <EventSheet event={eventOpen ? event : undefined} onClose={() => setEventOpen(false)} linkRec={false} />
      <Dialog
        open={removeDialog.open}
        onClose={removeDialog.hide}
        title={t('culture.detail.removeTitle')}
        body={t('culture.detail.removeBody')}
        tone="danger"
        icon={Trash2}
        confirmLabel={t('common.remove')}
        onConfirm={() => remove.run()}
        loading={remove.pending}
      />
    </Screen>
  );
}
