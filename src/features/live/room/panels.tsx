import { useLayoutEffect, useRef, useState } from 'react';
import { ChartColumn, Check, Hand, Info, Mic, MicOff, MonitorUp, Video, VideoOff } from 'lucide-react';
import { Avatar, Badge, Button, ChatBubble, ChatComposer, EmptyState, ListGroup, Notice, ProgressBar, QuizOption, SectionHeader, useAction } from '@/components';
import { useFmt, useT } from '@/i18n';
import type { ID, LiveSession, Teacher } from '@/data/types';
import { pollResults, type Cast, type ChatItem, type PollDef } from '../script';
import { toolName } from '../shared';
import { voteInPoll, type Offset, type RoomData } from '../store';

/* ───────────── Chat ───────────── */

export function ChatPanel({ items, cast, teacher, enteredAt, onSend }: { items: ChatItem[]; cast: Cast; teacher?: Teacher; enteredAt: number; onSend: (text: string) => void }) {
  const t = useT();
  const fmt = useFmt();
  const list = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const last = items[items.length - 1]?.id;

  useLayoutEffect(() => {
    const el = list.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [items.length, last]);

  const timeOf = (at: Offset) => fmt.time(new Date(enteredAt + at * 1000));

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div
        ref={list}
        role="log"
        aria-label={t('live.room.tabs.chat')}
        className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-3"
        onScroll={(e) => {
          const el = e.currentTarget;
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 72;
        }}
      >
        {items.map((m) => {
          if (m.from === 'system') {
            return (
              <p key={m.id} className="tnum py-1 text-center text-micro font-medium text-ink3">
                {m.text} · {timeOf(m.at)}
              </p>
            );
          }
          if (m.from === 'me') {
            return (
              <ChatBubble key={m.id} mine time={timeOf(m.at)}>
                {m.text}
              </ChatBubble>
            );
          }
          const mate = m.from === 'classmate' ? cast.classmates[m.who ?? 0] : undefined;
          const name = mate ? mate.name : cast.teacher;
          return (
            <div key={m.id} className="flex items-start gap-2">
              <Avatar name={name} tone={mate ? mate.tone : teacher?.tone} size={28} className="mt-5" />
              <div className="min-w-0 flex-1">
                <ChatBubble author={mate ? name : `${name} · ${t('common.teacher')}`} time={m.typing ? undefined : timeOf(m.at)} typing={m.typing}>
                  {m.text}
                </ChatBubble>
              </div>
            </div>
          );
        })}
      </div>
      <ChatComposer
        placeholder={t('live.room.chat.placeholder')}
        onSend={(text) => {
          if (!text) return;
          stick.current = true;
          onSend(text);
        }}
      />
    </div>
  );
}

/* ───────────── Polls ───────────── */

function PollCard({ sessionId, poll, number, vote, elapsed, classSize, primary }: { sessionId: ID; poll: PollDef; number: number; vote?: { option: number; at: Offset }; elapsed: Offset; classSize: number; primary: boolean }) {
  const t = useT();
  const [picked, setPicked] = useState<number | null>(null);
  const submit = useAction(() => {
    if (picked != null) voteInPoll(sessionId, poll.id, picked);
  });
  const results = vote ? pollResults(poll, vote, elapsed, classSize) : undefined;

  return (
    <section>
      <div className="flex items-center gap-2">
        <span className="overline tnum">{t('live.room.poll.label', { n: number })}</span>
        <span className="flex-1" />
        {!results ? (
          <Badge tone="brand">{t('live.room.poll.open')}</Badge>
        ) : results.settled ? (
          <Badge tone="neutral" icon={Check}>
            {t('live.room.poll.voted')}
          </Badge>
        ) : (
          <Badge tone="success" dot pulse>
            {t('live.room.poll.liveResults')}
          </Badge>
        )}
      </div>
      <p className="auto-dir mt-2 text-body font-semibold text-ink">{poll.question}</p>

      {results && vote ? (
        <>
          <div className="mt-3 space-y-3">
            {poll.options.map((option, i) => {
              const percent = results.total ? Math.round((results.counts[i] / results.total) * 100) : 0;
              const mine = vote.option === i;
              return (
                <div key={i} className="space-y-1.5">
                  <div className="flex items-baseline gap-2 text-caption">
                    <span className={mine ? 'auto-dir min-w-0 flex-1 font-semibold text-ink' : 'auto-dir min-w-0 flex-1 text-ink2'}>{option}</span>
                    {mine && (
                      <span className="inline-flex shrink-0 items-center gap-0.5 text-micro font-semibold text-orange-ink">
                        <Check size={12} aria-hidden />
                        {t('live.room.poll.yourVote')}
                      </span>
                    )}
                    <span className="tnum w-9 shrink-0 text-end font-bold text-ink">{percent}%</span>
                  </div>
                  <ProgressBar value={percent} tone={mine ? 'orange' : 'cyan'} thick label={option} />
                </div>
              );
            })}
          </div>
          <p className="tnum mt-3 text-micro text-ink3">{t(results.settled ? 'live.room.poll.total' : 'live.room.poll.counting', { n: results.total })}</p>
        </>
      ) : (
        <>
          <div role="radiogroup" aria-label={poll.question} className="mt-3 space-y-2">
            {poll.options.map((option, i) => (
              <QuizOption key={i} label={option} marker={String(i + 1)} state={picked === i ? 'selected' : 'idle'} disabled={submit.pending} onClick={() => setPicked(i)} />
            ))}
          </div>
          <Button block variant={primary ? 'primary' : 'secondary'} className="mt-3" disabled={picked == null} loading={submit.pending} onClick={() => submit.run()}>
            {t('live.room.poll.submit')}
          </Button>
          <p className="mt-2 text-center text-micro text-ink3">{t('live.room.poll.once')}</p>
        </>
      )}
    </section>
  );
}

export function PollPanel({ sessionId, polls, room, elapsed, classSize }: { sessionId: ID; polls: PollDef[]; room: RoomData; elapsed: Offset; classSize: number }) {
  const t = useT();
  const launched = polls.filter((p) => elapsed >= p.at).reverse();
  // newest open poll carries the screen's one primary action
  const firstOpen = launched.find((p) => !room.votes[p.id])?.id;
  return (
    <div className="h-full divide-y divide-line overflow-y-auto overscroll-contain px-4 pb-safe [&>section]:py-4">
      {launched.length === 0 ? (
        <EmptyState icon={ChartColumn} title={t('live.room.poll.emptyTitle')} body={t('live.room.poll.emptyBody')} />
      ) : (
        launched.map((poll) => <PollCard key={poll.id} sessionId={sessionId} poll={poll} number={polls.indexOf(poll) + 1} vote={room.votes[poll.id]} elapsed={elapsed} classSize={classSize} primary={poll.id === firstOpen} />)
      )}
    </div>
  );
}

/* ───────────── People ───────────── */

function HandMark() {
  const t = useT();
  return (
    <Badge tone="brand" icon={Hand}>
      {t('live.room.people.handUp')}
    </Badge>
  );
}

export function PeoplePanel({ session, teacher, cast, room, myName, myHand, hands }: { session: LiveSession; teacher?: Teacher; cast: Cast; room: RoomData; myName: string; myHand: boolean; hands: Set<number> }) {
  const t = useT();
  const MicIcon = room.mic ? Mic : MicOff;
  const CamIcon = room.cam ? Video : VideoOff;
  // raised hands float to the top, like every meeting app
  const mates = cast.classmates.map((c, i) => ({ ...c, hand: hands.has(i) })).sort((a, b) => Number(b.hand) - Number(a.hand));
  const others = Math.max(0, session.participantsCount - mates.length - 2);

  const row = 'flex min-h-[56px] items-center gap-3 px-4 py-2.5';
  return (
    <div className="h-full space-y-3 overflow-y-auto overscroll-contain px-4 pb-safe pt-4">
      <SectionHeader title={t('live.room.people.title')} count={session.participantsCount} />
      <ListGroup>
        <div className={row}>
          <Avatar name={cast.teacher} tone={teacher?.tone} size={36} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-body font-medium text-ink">{cast.teacher}</p>
            <p className="flex items-center gap-1 truncate text-caption text-ink3">
              <MonitorUp size={13} aria-hidden />
              {t('live.room.people.presenting')}
            </p>
          </div>
          <Badge tone="navy">{t('live.room.people.host')}</Badge>
        </div>
        <div className={`${row} bg-tint-blue`}>
          <Avatar name={myName} tone="orange" size={36} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-body font-medium text-ink">
              {myName} <span className="text-caption font-semibold text-cyan-ink">{t('common.you')}</span>
            </p>
            <p className="flex items-center gap-2 text-caption text-ink3">
              <span className="flex items-center gap-1">
                <MicIcon size={13} aria-hidden />
                {t(room.mic ? 'live.room.people.micOn' : 'live.room.people.micOff')}
              </span>
              <span className="flex items-center gap-1">
                <CamIcon size={13} aria-hidden />
                {t(room.cam ? 'live.room.people.camOn' : 'live.room.people.camOff')}
              </span>
            </p>
          </div>
          {myHand && <HandMark />}
        </div>
        {mates.map((c) => (
          <div key={c.id} className={row}>
            <Avatar name={c.name} tone={c.tone} size={36} />
            <p className="min-w-0 flex-1 truncate text-body font-medium text-ink">{c.name}</p>
            {c.hand && <HandMark />}
          </div>
        ))}
        {others > 0 && (
          <div className={row}>
            <p className="tnum text-caption text-ink3">{t('live.room.people.more', { n: others })}</p>
          </div>
        )}
      </ListGroup>
      <Notice tone="info" icon={Info}>
        {t('live.room.avNote', { tool: toolName[session.tool] })}
      </Notice>
      <div className="h-4" aria-hidden />
    </div>
  );
}
