import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Hand, Info, LogOut, Mic, MicOff, MoreVertical, Power, SmilePlus, Video, VideoOff, type LucideIcon } from 'lucide-react';
import { Badge, BottomSheet, Button, Dialog, EmptyState, IconButton, IconTile, ListGroup, ListRow, NavBar, Screen, SectionHeader, Tabs, cn, toast } from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import type { LiveSession } from '@/data/types';
import { leaveSession } from '@/state/actions';
import { getDb, useDb } from '@/state/db';
import { announcements, buildChat, buildPolls, classmateHands, classmateReactions, handRaised, slideCount, teacherSlide, BOARD_INVITE_AT, type Cast, type ChatItem, type ReactionKind } from '../script';
import { detailsPath, isJoined, toolName, useNow, useReducedMotion } from '../shared';
import { enterRoom, finishRoom, lowerHand, raiseHand, roomClock, sendRoomMessage, useLive, type RoomData } from '../store';
import { BoardPanel } from './Board';
import { ChatPanel, PeoplePanel, PollPanel } from './panels';
import { Stage, reactionIcon, reactionKinds, reactionTone, type FloatItem } from './Stage';
import { RoomSummary } from './Summary';

type RoomTab = 'chat' | 'poll' | 'board' | 'people';

/**
 * /learning/live/:sessionId/room — gate in front of the classroom companion.
 * In class → the room. Just left or class ended → the summary. Anything else → session details.
 */
export function RoomRoute() {
  const t = useT();
  const navigate = useNavigate();
  const { sessionId = '' } = useParams();
  const session = useDb((s) => s.sessions[sessionId]);
  const room = useLive((s) => s.rooms[sessionId]);

  // A learner who joined from another screen (or rejoined) gets their room before the first paint.
  const [ready, setReady] = useState(false);
  useLayoutEffect(() => {
    const s = getDb().sessions[sessionId];
    if (s && isJoined(s)) enterRoom(sessionId, new Date(s.startsAt).getTime());
    setReady(true);
  }, [sessionId]);

  if (!ready) return null;
  if (!session) {
    return (
      <Screen bar={<NavBar tone="navy" title={t('live.details.title')} fallback="/learning/live" />}>
        <EmptyState icon={VideoOff} title={t('live.details.notFoundTitle')} body={t('live.details.notFoundBody')} actionLabel={t('live.details.notFoundAction')} onAction={() => navigate('/learning/live', { replace: true })} />
      </Screen>
    );
  }
  if (room?.finished) return <RoomSummary session={session} room={room} />;
  if (isJoined(session) && room) return <LiveRoom key={session.id} session={session} room={room} />;
  return <Navigate to={detailsPath(sessionId)} replace />;
}

/* ───────────── Stage controls ───────────── */

function StageButton({ icon: Icon, label, active, muted, onClick, children }: { icon: LucideIcon; label: string; active?: boolean; muted?: boolean; onClick: () => void; children?: string }) {
  return (
    <button
      type="button"
      aria-label={children ? undefined : label}
      title={label}
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'press relative inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full text-caption font-semibold after:absolute after:-inset-y-0.5 after:inset-x-0',
        children ? 'px-4' : 'w-11',
        active ? 'bg-orange text-onaccent' : 'bg-white/10 active:bg-white/20',
        !active && (muted ? 'text-white/60' : 'text-white'),
      )}
    >
      <Icon size={19} aria-hidden />
      {children}
    </button>
  );
}

/* ───────────── The room ───────────── */

export function LiveRoom({ session, room }: { session: LiveSession; room: RoomData }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const id = session.id;
  const teacher = useDb((s) => s.teachers[session.teacherId]);
  const course = useDb((s) => s.courses[session.courseId]);
  const classmates = useDb((s) => s.classmates);
  const learner = useDb((s) => s.learner);
  const reduced = useReducedMotion();
  const tool = toolName[session.tool];

  const now = useNow(1000);
  const elapsed = Math.max(0, (now - room.enteredAt) / 1000);

  const cast = useMemo<Cast>(
    () => ({
      teacher: L(teacher?.name),
      me: L(learner.firstName),
      classmates: classmates.map((c) => ({ id: c.id, name: L(c.name), tone: c.tone })),
      agenda: session.agenda.map((a) => L(a)),
    }),
    [L, teacher, learner.firstName, classmates, session.agenda],
  );

  const [tab, setTab] = useState<RoomTab>('chat');
  const [viewing, setViewing] = useState<number | null>(null);
  const [tray, setTray] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [endingAt, setEndingAt] = useState<number | null>(null);
  const [floats, setFloats] = useState<FloatItem[]>([]);

  /* One-shot timers (floating reactions, the closing sequence) — all cleared on unmount. */
  const timers = useRef(new Set<number>());
  useEffect(() => {
    const set = timers.current;
    return () => {
      set.forEach((x) => window.clearTimeout(x));
      set.clear();
    };
  }, []);
  const later = useCallback((fn: () => void, ms: number) => {
    const x = window.setTimeout(() => {
      timers.current.delete(x);
      fn();
    }, ms);
    timers.current.add(x);
  }, []);

  const floatSeq = useRef(0);
  const float = useCallback(
    (kind: ReactionKind) => {
      const item: FloatItem = { id: floatSeq.current++, kind, left: 8 + Math.random() * 72 };
      setFloats((list) => [...list.slice(-8), item]);
      later(() => setFloats((list) => list.filter((f) => f.id !== item.id)), 1500);
    },
    [later],
  );

  /* The class as it stands at this second. */
  const teacherIndex = teacherSlide(elapsed, cast);
  const total = slideCount(cast);
  const polls = useMemo(() => buildPolls(t, cast), [t, cast]);
  const chat = useMemo(() => {
    const extra: ChatItem[] = endingAt != null ? [{ id: 's-end', at: endingAt, from: 'teacher', text: t('live.script.endLine') }] : [];
    return buildChat(t, cast, room, elapsed, extra);
  }, [t, cast, room, elapsed, endingAt]);
  const myHand = handRaised(room, elapsed);
  const hands = classmateHands(elapsed, cast);
  const openPolls = polls.filter((p) => elapsed >= p.at && !room.votes[p.id]).length;
  const boardWaiting = elapsed >= BOARD_INVITE_AT && room.strokes.length === 0 && room.drewAt == null;

  /* Unread chat while another tab is open. */
  const [chatSeenAt, setChatSeenAt] = useState(0);
  const prevTab = useRef<RoomTab>(tab);
  useEffect(() => {
    if (prevTab.current === 'chat' && tab !== 'chat') setChatSeenAt(roomClock(room));
    prevTab.current = tab;
    setTray(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);
  const unread = tab === 'chat' ? 0 : chat.filter((m) => (m.from === 'teacher' || m.from === 'classmate') && !m.typing && m.at > chatSeenAt).length;

  /* The learner follows the teacher again as soon as both are on the same slide. */
  useEffect(() => {
    if (viewing != null && viewing === teacherIndex) setViewing(null);
  }, [viewing, teacherIndex]);

  /* Things that happen between two ticks: announcements and classmates' reactions. */
  const tabRef = useRef(tab);
  tabRef.current = tab;
  const prevElapsed = useRef(elapsed);
  useEffect(() => {
    const from = prevElapsed.current;
    prevElapsed.current = elapsed;
    if (elapsed <= from || elapsed - from > 5 || endingAt != null) return;
    for (const a of announcements(from, elapsed, room)) {
      if (a === 'poll' && tabRef.current !== 'poll') toast(t('live.room.toast.poll'), { actionLabel: t('live.room.toast.pollAction'), onAction: () => setTab('poll'), duration: 5200 });
      if (a === 'invite' && tabRef.current !== 'board') toast(t('live.room.toast.invite'), { actionLabel: t('live.room.toast.inviteAction'), onAction: () => setTab('board'), duration: 5200 });
      if (a === 'calledOn') toast(t('live.room.toast.calledOn', { teacher: cast.teacher }));
    }
    classmateReactions(from, elapsed, cast).forEach(float);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elapsed]);

  /* Actions */
  const toggleHand = () => {
    if (myHand) return lowerHand(id);
    raiseHand(id);
    toast(t('live.room.toast.handUp'));
  };
  const avNote = () => toast(t('live.room.avNote', { tool }));

  const finish = (ended: boolean) => {
    finishRoom(id, ended);
    leaveSession(id, { ended });
  };
  const endForEveryone = () => {
    setMenuOpen(false);
    setLeaveOpen(false);
    setEndingAt(roomClock(room));
    setTab('chat');
    later(() => finish(true), 2800);
  };

  const joinedAt = session.attendance?.joinedAt ? new Date(session.attendance.joinedAt).getTime() : now;
  const minutesSoFar = (session.attendance?.minutes ?? 0) + Math.max(1, Math.round((now - joinedAt) / 60_000));
  const liveClock = fmt.clock(Math.max(0, (now - new Date(session.startsAt).getTime()) / 1000));
  const ending = endingAt != null;

  return (
    <div className="flex h-full min-h-0 flex-col bg-app animate-page-in">
      <NavBar
        tone="navy"
        title={L(session.title)}
        subtitle={t('live.room.subtitle', { teacher: cast.teacher, n: session.participantsCount })}
        fallback={detailsPath(id)}
        actions={
          <>
            <Button variant="danger" size="sm" disabled={ending} onClick={() => setLeaveOpen(true)}>
              {t('live.room.leave')}
            </Button>
            <IconButton icon={MoreVertical} tone="on" label={t('common.more')} disabled={ending} onClick={() => setMenuOpen(true)} />
          </>
        }
      />

      <div className="shrink-0 bg-bar px-3 pb-2.5 text-white">
        <Stage
          deck={{ title: L(session.title), courseTitle: L(course?.title), teacherName: cast.teacher, agenda: cast.agenda }}
          total={total}
          teacherIndex={teacherIndex}
          viewing={viewing}
          onView={setViewing}
          liveClock={liveClock}
          floats={floats}
          still={reduced}
          ending={ending}
        />
        <div className="mt-2.5 flex items-center gap-2">
          <StageButton icon={Hand} label={t(myHand ? 'live.room.hand.lower' : 'live.room.hand.raise')} active={myHand} onClick={toggleHand}>
            {t(myHand ? 'live.room.hand.lower' : 'live.room.hand.raise')}
          </StageButton>
          <div className="relative">
            <StageButton icon={SmilePlus} label={t('live.room.react.open')} active={tray} onClick={() => setTray((v) => !v)} />
            {tray && (
              <div role="group" aria-label={t('live.room.react.open')} className="absolute bottom-full start-0 z-20 mb-2 flex gap-0.5 rounded-full border border-line bg-surface p-1 shadow-float animate-pop-in">
                {reactionKinds.map((kind) => {
                  const Icon = reactionIcon[kind];
                  return (
                    <button key={kind} type="button" aria-label={t(`live.room.react.${kind}`)} title={t(`live.room.react.${kind}`)} onClick={() => float(kind)} className={cn('press grid h-11 w-11 place-items-center rounded-full active:bg-sunken', reactionTone[kind])}>
                      <Icon size={21} aria-hidden />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          <span className="flex-1" />
          <StageButton icon={room.mic ? Mic : MicOff} label={t(room.mic ? 'live.room.people.micOn' : 'live.room.people.micOff')} muted={!room.mic} onClick={avNote} />
          <StageButton icon={room.cam ? Video : VideoOff} label={t(room.cam ? 'live.room.people.camOn' : 'live.room.people.camOff')} muted={!room.cam} onClick={avNote} />
        </div>
      </div>

      <Tabs<RoomTab>
        className="shrink-0"
        value={tab}
        onChange={setTab}
        items={[
          { value: 'chat', label: t('live.room.tabs.chat'), count: unread },
          { value: 'poll', label: t('live.room.tabs.poll'), count: openPolls },
          { value: 'board', label: t('live.room.tabs.board'), count: boardWaiting ? 1 : 0 },
          { value: 'people', label: t('live.room.tabs.people') },
        ]}
      />

      <div role="tabpanel" className="min-h-0 flex-1">
        {tab === 'chat' && <ChatPanel items={chat} cast={cast} teacher={teacher} enteredAt={room.enteredAt} onSend={(text) => sendRoomMessage(id, text)} />}
        {tab === 'poll' && <PollPanel sessionId={id} polls={polls} room={room} elapsed={elapsed} classSize={session.participantsCount} />}
        {tab === 'board' && <BoardPanel sessionId={id} room={room} elapsed={elapsed} />}
        {tab === 'people' && <PeoplePanel session={session} teacher={teacher} cast={cast} room={room} myName={L(learner.name)} myHand={myHand} hands={hands} />}
      </div>

      <Dialog
        open={leaveOpen}
        onClose={() => setLeaveOpen(false)}
        tone="danger"
        icon={LogOut}
        title={t('live.room.leaveDialog.title')}
        body={t('live.room.leaveDialog.body', { n: minutesSoFar })}
        cancelLabel={t('live.room.leaveDialog.stay')}
        confirmLabel={t('live.room.leaveDialog.leave')}
        onConfirm={() => finish(false)}
      />

      <BottomSheet open={menuOpen} onClose={() => setMenuOpen(false)} title={t('live.room.menu.title')}>
        <div className="space-y-4">
          <ListGroup>
            <ListRow leading={<IconTile icon={Info} tone="slate" />} title={t('live.room.menu.details')} subtitle={t('live.room.menu.detailsHint')} chevron onClick={() => navigate(detailsPath(id))} />
          </ListGroup>
          <div className="space-y-2">
            <SectionHeader title={t('live.room.menu.presenter')} />
            <ListGroup>
              <ListRow leading={<IconTile icon={Power} tone="amber" />} title={t('live.room.menu.end')} subtitle={t('live.room.menu.endHint')} trailing={<Badge tone="warning">{t('live.room.menu.demo')}</Badge>} onClick={endForEveryone} />
            </ListGroup>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}
