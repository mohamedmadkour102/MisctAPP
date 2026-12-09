import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Bookmark, BookmarkPlus, Check, ListChecks, Sparkles, Ticket } from 'lucide-react';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Chip,
  ChipRow,
  EmptyState,
  IconButton,
  IconTile,
  ListGroup,
  ListRow,
  NavBar,
  Screen,
  SectionHeader,
  SkeletonDetail,
  StatRing,
  StateSwitch,
  toast,
  useAction,
  useScreenState,
} from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import { ParentStrip } from '../shared';
import { Cover, TYPE_ICON } from './art';
import { EVENT_ICON, EventSheet } from './sheets';
import { ListStatusBadge, RecRow, useLength, useTeacher } from './shared';
import { attendEvent, booksFinished, eventEnded, isUnseen, isWatch, seatsLeft, setListStatus, useCulture } from './store';
import { REC_TYPES, type CultureEvent, type RecType, type Recommendation } from './types';

/* ───────────── This week's recommendation ───────────── */

function PickCard({ rec, onShowEvent }: { rec: Recommendation; onShowEvent: (id: string) => void }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const length = useLength();
  const teacher = useTeacher(rec.teacherId);
  const entry = useCulture((s) => s.entries[rec.id]);
  const event = useCulture((s) => (rec.eventId ? s.events.find((e) => e.id === rec.eventId) : undefined));
  const screening = event && !eventEnded(event) ? event : undefined;
  const left = screening ? seatsLeft(screening) : undefined;
  const open = () => navigate(`/lifestyle/culture/${rec.id}`);

  const book = useAction(() => {
    if (!screening) return;
    if (attendEvent(screening.id)) toast(t('culture.events.booked', { when: fmt.when(screening.at) }), { tone: 'success' });
    else toast(t('culture.events.fullToast'), { tone: 'danger' });
  });
  const add = useAction(() => setListStatus(rec.id, 'want'), { success: t('culture.detail.added'), offlineOk: true });

  return (
    <Card padded={false}>
      <button type="button" onClick={open} className="press block w-full p-4 text-start active:bg-sunken">
        <span className="overline flex items-center gap-1.5 text-orange-ink">
          <Sparkles size={13} aria-hidden />
          {t('culture.pick.label')}
        </span>
        <span className="mt-3 flex gap-3.5">
          <Cover rec={rec} size="lg" />
          <span className="min-w-0 flex-1">
            <Badge tone="blue" icon={TYPE_ICON[rec.type]}>
              {t(`culture.type.${rec.type}`)}
            </Badge>
            <span className="auto-dir mt-1.5 line-clamp-2 text-title font-bold text-ink">{L(rec.title)}</span>
            <span className="tnum mt-0.5 block truncate text-caption text-ink3">
              {L(rec.creator)} · {length(rec)}
            </span>
            {screening && (
              <span className="tnum mt-2 flex items-center gap-1.5 text-caption font-semibold text-ink2">
                <Ticket size={14} className="shrink-0" aria-hidden />
                <span className="min-w-0 truncate">{fmt.when(screening.at)}</span>
              </span>
            )}
          </span>
        </span>
        <span className="mt-3.5 flex items-start gap-2.5">
          <Avatar name={teacher.name} tone={teacher.tone} size={28} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-caption font-semibold text-ink">{t('culture.recommendedBy', { name: teacher.name })}</span>
            <span className="auto-dir mt-0.5 line-clamp-3 text-caption text-ink2">{L(rec.note)}</span>
          </span>
        </span>
      </button>
      <div className="flex items-center gap-3 border-t border-line p-3">
        {screening?.going ? (
          <>
            <Badge tone="success" icon={Check}>
              {t('culture.events.seatBooked')}
            </Badge>
            <span className="flex-1" />
            <Button size="sm" variant="outline" onClick={() => onShowEvent(screening.id)}>
              {t('culture.events.viewBooking')}
            </Button>
          </>
        ) : screening ? (
          <>
            <span className="tnum min-w-0 flex-1 truncate text-caption text-ink3">{left === 0 ? t('culture.events.full') : t('culture.events.seatsLeft', { count: left ?? 0 })}</span>
            <Button size="sm" icon={Ticket} loading={book.pending} disabled={left === 0} onClick={() => book.run()}>
              {t('culture.events.book')}
            </Button>
          </>
        ) : entry ? (
          <>
            <ListStatusBadge status={entry.status} watch={isWatch(rec)} />
            <span className="flex-1" />
            <Button size="sm" variant="outline" onClick={open}>
              {t('common.open')}
            </Button>
          </>
        ) : (
          <>
            <span className="min-w-0 flex-1 truncate text-caption text-ink3">{L(rec.where)}</span>
            <Button size="sm" icon={BookmarkPlus} loading={add.pending} onClick={() => add.run()}>
              {t('culture.detail.add')}
            </Button>
          </>
        )}
      </div>
    </Card>
  );
}

/* ───────────── The learner's list, in short ───────────── */

function MyListStrip() {
  const t = useT();
  const navigate = useNavigate();
  const recs = useCulture((s) => s.recs);
  const entries = useCulture((s) => s.entries);
  const goal = useCulture((s) => s.goal);
  const finished = useCulture(booksFinished);
  const now = recs.filter((r) => entries[r.id]?.status === 'now');
  const wanted = recs.filter((r) => entries[r.id]?.status === 'want').length;
  const total = Object.keys(entries).length;
  const toList = () => navigate('/lifestyle/culture/list');

  return (
    <section className="space-y-3">
      <SectionHeader title={t('culture.list.title')} action={total ? t('common.seeAll') : undefined} onAction={toList} />
      <ListGroup>
        {now.map((rec) => (
          <RecRow key={rec.id} rec={rec} entry={entries[rec.id]} />
        ))}
        {total === 0 ? (
          <ListRow leading={<IconTile icon={Bookmark} tone="slate" />} title={t('culture.list.emptyTitle')} subtitle={t('culture.list.emptyHint')} chevron onClick={toList} />
        ) : (
          <ListRow
            leading={
              goal ? (
                <StatRing value={(finished / goal) * 100} size={40} tone="orange" label={t('culture.goal.progress', { done: finished, goal })}>
                  <span dir="ltr">
                    {finished}/{goal}
                  </span>
                </StatRing>
              ) : (
                <IconTile icon={ListChecks} tone="cyan" />
              )
            }
            title={goal ? t('culture.goal.progress', { done: finished, goal }) : t('culture.goal.none')}
            subtitle={now.length === 0 && wanted > 0 ? t('culture.list.waiting', { count: wanted }) : goal ? t('culture.goal.caption') : t('culture.goal.noneHint')}
            chevron
            onClick={toList}
          />
        )}
      </ListGroup>
    </section>
  );
}

/* ───────────── School events ───────────── */

function EventRow({ event, onOpen }: { event: CultureEvent; onOpen: () => void }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const left = seatsLeft(event);
  const seated = event.seats != null;
  return (
    <ListRow
      leading={<IconTile icon={EVENT_ICON[event.kind]} tone={event.going ? 'green' : 'slate'} />}
      title={L(event.title)}
      subtitle={
        <span className="tnum">
          {fmt.when(event.at)} · {L(event.venue)}
        </span>
      }
      trailing={
        event.going ? (
          <Badge tone="success" icon={Check}>
            {t(seated ? 'culture.events.bookedBadge' : 'culture.events.goingBadge')}
          </Badge>
        ) : left != null && left <= 10 ? (
          <Badge tone={left === 0 ? 'neutral' : 'warning'}>{left === 0 ? t('culture.events.full') : t('culture.events.seatsLeft', { count: left })}</Badge>
        ) : undefined
      }
      chevron
      onClick={onOpen}
    />
  );
}

/* ───────────── Root ───────────── */

type Filter = RecType | 'all';
/** The unfiltered feed starts short so the events below stay within reach. */
const FEED_PREVIEW = 6;

export function CultureScreen() {
  const t = useT();
  const navigate = useNavigate();
  const screen = useScreenState('life.culture.root');
  const [params, setParams] = useSearchParams();
  const [filter, setFilter] = useState<Filter>('all');
  const [expanded, setExpanded] = useState(false);
  const state = useCulture();
  const { recs, entries, events, pickId } = state;

  const pick = recs.find((r) => r.id === pickId);
  const feed = useMemo(() => [...recs].sort((a, b) => (a.recommendedAt < b.recommendedAt ? 1 : -1)), [recs]);
  const counts = useMemo(() => {
    const out: Record<string, number> = {};
    for (const r of recs) out[r.type] = (out[r.type] ?? 0) + 1;
    return out;
  }, [recs]);
  const matching = feed.filter((r) => filter === 'all' || r.type === filter);
  const foldable = filter === 'all' && matching.length > FEED_PREVIEW;
  const shown = foldable && !expanded ? matching.slice(0, FEED_PREVIEW) : matching;
  const unseen = recs.filter((r) => isUnseen(state, r)).length;
  const upcoming = events.filter((e) => !eventEnded(e)).sort((a, b) => (a.at < b.at ? -1 : 1));

  // An event opens in a sheet; agenda items and parent answers link straight to it with ?event=<id>.
  const linked = params.get('event');
  const [openId, setOpenId] = useState<string | null>(linked);
  useEffect(() => {
    if (linked) setOpenId(linked);
  }, [linked]);
  const openEvent = openId ? events.find((e) => e.id === openId) : undefined;
  const closeEvent = () => {
    setOpenId(null);
    if (linked) setParams({}, { replace: true });
  };

  return (
    <Screen bar={<NavBar title={t('culture.title')} fallback="/lifestyle" actions={<IconButton icon={Bookmark} label={t('culture.list.title')} onClick={() => navigate('/lifestyle/culture/list')} />} />}>
      <StateSwitch {...screen} skeleton={<SkeletonDetail />}>
        {pick && <PickCard rec={pick} onShowEvent={setOpenId} />}

        <MyListStrip />

        <section className="space-y-2">
          <SectionHeader title={t('culture.feed.title')} count={unseen || undefined} />
          <p className="text-caption text-ink3">{unseen ? t('culture.feed.newHint', { count: unseen }) : t('culture.feed.hint')}</p>
          <ChipRow>
            <Chip selected={filter === 'all'} onClick={() => setFilter('all')} count={recs.length}>
              {t('common.all')}
            </Chip>
            {REC_TYPES.filter((type) => counts[type]).map((type) => (
              <Chip key={type} icon={TYPE_ICON[type]} selected={filter === type} onClick={() => setFilter(type)} count={counts[type]}>
                {t(`culture.types.${type}`)}
              </Chip>
            ))}
          </ChipRow>
          {shown.length ? (
            <ListGroup>
              {shown.map((rec) => (
                <RecRow key={rec.id} rec={rec} entry={entries[rec.id]} isNew={isUnseen(state, rec)} />
              ))}
              {foldable && (
                <button type="button" aria-expanded={expanded} onClick={() => setExpanded((v) => !v)} className="press flex min-h-[48px] w-full items-center justify-center gap-1.5 px-4 text-caption font-semibold text-cyan-ink active:bg-sunken">
                  {expanded ? t('common.showLess') : t('culture.feed.showAll')}
                  {!expanded && <span className="tnum text-ink3">{matching.length}</span>}
                </button>
              )}
            </ListGroup>
          ) : (
            <EmptyState title={t('culture.feed.emptyTitle')} body={t('culture.feed.emptyBody')} actionLabel={t('culture.feed.showAll')} onAction={() => setFilter('all')} />
          )}
        </section>

        <section className="space-y-3">
          <SectionHeader title={t('culture.events.title')} />
          {upcoming.length ? (
            <ListGroup>
              {upcoming.map((event) => (
                <EventRow key={event.id} event={event} onOpen={() => setOpenId(event.id)} />
              ))}
            </ListGroup>
          ) : (
            <p className="rounded-card bg-tint-slate p-3.5 text-caption text-ink2">{t('culture.events.none')}</p>
          )}
        </section>

        <ParentStrip what={t('culture.parentNote')} />
      </StateSwitch>
      <EventSheet event={openEvent} onClose={closeEvent} />
    </Screen>
  );
}
