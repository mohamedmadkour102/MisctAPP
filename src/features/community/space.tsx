import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Check, Flag, Heart, Info, LogOut, MessagesSquare, Reply, ShieldCheck, Trash2, X } from 'lucide-react';
import { Badge, BottomSheet, Button, ChatComposer, EmptyState, IconButton, IconTile, ListGroup, ListRow, NavBar, Screen, SectionHeader, toast, useAction } from '@/components';
import type { ID } from '@/data/types';
import { useL, useT } from '@/i18n';
import { useDb } from '@/state/db';
import { nextSpaceLine, planSpaceReaction } from './script';
import { ChatLog, GuidelinesGate, GuidelinesSheet, PersonAvatar, ReportSheet, SpaceTile, usePeople, useScriptTimers } from './shared';
import { addLikes, deleteOwnMessage, deliverSpaceAmbient, deliverToSpace, joinSpace, leaveSpace, markSpaceRead, reportMessage, sendSpaceMessage, setViewing, toggleLike, useCommunity, useSpace } from './store';
import { ME, type ChatMessage, type Space } from './types';

type Sheet = 'info' | 'guidelines' | null;

const ruleKeys = ['respect', 'answers', 'report'] as const;

/* ───────────── About the space ───────────── */

function SpaceInfoSheet({ space, open, onClose, onGuidelines, onJoin, joining }: { space: Space; open: boolean; onClose: () => void; onGuidelines: () => void; onJoin: () => void; joining: boolean }) {
  const t = useT();
  const L = useL();
  const people = usePeople();
  const name = L(space.name);

  const leave = () => {
    leaveSpace(space.id);
    onClose();
    toast(t('community.space.left', { space: name }));
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={t('community.space.info')}
      footer={
        !space.canLeave ? undefined : space.joined ? (
          <Button variant="dangerTonal" block icon={LogOut} onClick={leave}>
            {t('community.space.leave')}
          </Button>
        ) : (
          <Button block loading={joining} onClick={onJoin}>
            {t('community.space.joinCta')}
          </Button>
        )
      }
    >
      <div className="space-y-5">
        <header className="flex items-center gap-3">
          <SpaceTile space={space.key} size={48} />
          <div className="min-w-0 flex-1">
            <p className="auto-dir truncate text-heading font-bold text-ink">{name}</p>
            <p className="tnum truncate text-caption text-ink3">{t('community.members', { count: space.members })}</p>
          </div>
        </header>

        <section className="space-y-2">
          <SectionHeader title={t('community.space.about')} />
          <p className="text-body text-ink2">{L(space.about)}</p>
          {!space.canLeave && <p className="text-caption text-ink3">{t(space.key === 'class' ? 'community.space.fixedClass' : 'community.space.fixedSchool')}</p>}
        </section>

        <section className="space-y-3">
          <SectionHeader title={t('community.space.moderators')} count={space.moderators.length} />
          <ListGroup>
            {space.moderators.map((id) => {
              const teacher = people(id);
              return <ListRow key={id} leading={<PersonAvatar person={teacher} size={40} />} title={teacher.name} subtitle={teacher.title} trailing={<Badge tone="info" icon={ShieldCheck}>{t('community.space.moderator')}</Badge>} />;
            })}
          </ListGroup>
        </section>

        <section className="space-y-2">
          <SectionHeader title={t('community.space.rules')} action={t('community.space.readGuidelines')} onAction={onGuidelines} />
          <ul className="space-y-2">
            {ruleKeys.map((key) => (
              <li key={key} className="flex items-start gap-2 text-caption text-ink2">
                <Check size={15} className="mt-0.5 shrink-0 text-success-ink" aria-hidden />
                {t(`community.guidelines.${key}.title`)}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </BottomSheet>
  );
}

/* ───────────── The space ───────────── */

function SpaceRoom({ space }: { space: Space }) {
  const t = useT();
  const L = useL();
  const people = usePeople();
  const me = useDb((s) => s.learner.firstName);
  const classmates = useDb((s) => s.classmates);
  const classmateIds = useMemo(() => classmates.map((c) => c.id), [classmates]);
  const [typing, setTyping] = useState<ID | null>(null);
  const [picked, setPicked] = useState<ID | null>(null);
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [reporting, setReporting] = useState<ID | null>(null);
  const [sheet, setSheet] = useState<Sheet>(null);
  const timers = useScriptTimers();
  const alive = useRef(true);
  const spaceId = space.id;
  const name = L(space.name);

  useEffect(() => {
    alive.current = true;
    setViewing({ kind: 'space', id: spaceId });
    return () => {
      alive.current = false;
      setViewing(null);
      timers.stop();
    };
  }, [spaceId, timers]);

  useEffect(() => {
    markSpaceRead(spaceId);
  }, [spaceId, space.unread]);

  // the space is alive: someone writes every 10–20 s for as long as the screen is open
  useEffect(() => {
    let wait = 0;
    let write = 0;
    const schedule = (ms: number) => {
      wait = window.setTimeout(() => {
        const current = useCommunity.getState().spaces.find((s) => s.id === spaceId);
        if (!current) return;
        setTyping(nextSpaceLine(current.key, current.cursor).from);
        write = window.setTimeout(() => {
          setTyping(null);
          deliverSpaceAmbient(spaceId);
          schedule(8400 + Math.random() * 10_000);
        }, 1600);
      }, ms);
    };
    schedule(6500 + Math.random() * 4000);
    return () => {
      window.clearTimeout(wait);
      window.clearTimeout(write);
    };
  }, [spaceId]);

  const join = useAction(() => joinSpace(spaceId), { success: t('community.hub.joinedSpace', { space: name }) });

  const send = (text: string) => {
    const current = useCommunity.getState().spaces.find((s) => s.id === spaceId);
    if (!current || !text) return;
    const reaction = planSpaceReaction(current, text, me, classmateIds);
    const messageId = sendSpaceMessage(spaceId, text, replyTo ? { from: replyTo.from, body: replyTo.body } : undefined);
    setReplyTo(null);
    timers.after(reaction.likeDelay, () => addLikes(spaceId, messageId, reaction.likes), true);
    const reply = reaction.reply;
    if (!reply) return;
    timers.after(reply.delay - 1500, () => {
      if (alive.current) setTyping(reply.from);
    });
    timers.after(
      reply.delay,
      () => {
        if (alive.current) setTyping((cur) => (cur === reply.from ? null : cur));
        deliverToSpace(spaceId, { from: reply.from, body: reply.body, replyTo: reply.replyTo });
      },
      true,
    );
  };

  const message = picked ? space.messages.find((m) => m.id === picked) : undefined;
  const author = message ? people(message.from) : undefined;
  const closeActions = () => setPicked(null);

  return (
    <div className="flex h-full min-h-0 flex-col bg-app animate-page-in">
      <NavBar
        title={name}
        subtitle={`${t('community.members', { count: space.members })} · ${t('community.moderated')}`}
        fallback="/community"
        actions={<IconButton icon={Info} label={t('community.space.info')} onClick={() => setSheet('info')} />}
      />

      <ChatLog messages={space.messages} typing={typing} label={name} onPick={space.joined ? (m) => setPicked(m.id) : undefined} onLike={space.joined ? (m) => toggleLike(spaceId, m.id) : undefined} />

      {space.joined ? (
        <>
          {replyTo && (
            <div className="flex shrink-0 items-center gap-2 border-t border-line bg-surface py-1.5 pe-1 ps-4">
              <Reply size={16} className="shrink-0 text-cyan-ink rtl:-scale-x-100" aria-hidden />
              <div className="min-w-0 flex-1 border-s-2 border-cyan ps-2">
                <p className="truncate text-micro font-semibold text-cyan-ink">{t('community.space.replyingTo', { name: people(replyTo.from).name })}</p>
                <p className="auto-dir truncate text-caption text-ink3">{L(replyTo.body)}</p>
              </div>
              <IconButton icon={X} label={t('community.space.cancelReply')} size={18} className="h-10 w-10" onClick={() => setReplyTo(null)} />
            </div>
          )}
          <ChatComposer placeholder={t('community.space.placeholder')} onSend={send} />
        </>
      ) : (
        <div className="shrink-0 border-t border-line bg-surface pb-safe">
          <div className="flex items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="text-caption font-semibold text-ink">{t('community.space.previewTitle')}</p>
              <p className="text-caption text-ink3">{t('community.space.previewBody')}</p>
            </div>
            <Button loading={join.pending} onClick={() => join.run()}>
              {t('community.space.joinCta')}
            </Button>
          </div>
        </div>
      )}

      <BottomSheet open={!!message} onClose={closeActions} title={author?.name} subtitle={message ? L(message.body) : undefined}>
        {message && (
          <ListGroup>
            {message.from === ME ? (
              <ListRow
                leading={<IconTile icon={Trash2} tone="red" />}
                title={t('community.space.delete')}
                destructive
                onClick={() => {
                  deleteOwnMessage(spaceId, message.id);
                  closeActions();
                  toast(t('community.space.deleted'));
                }}
              />
            ) : (
              <>
                <ListRow
                  leading={<IconTile icon={Heart} tone={message.liked ? 'orange' : 'slate'} />}
                  title={t(message.liked ? 'community.space.unlike' : 'community.space.like')}
                  onClick={() => {
                    toggleLike(spaceId, message.id);
                    closeActions();
                  }}
                />
                <ListRow
                  leading={
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-ctl bg-tint-slate text-ink2">
                      <Reply size={20} className="rtl:-scale-x-100" aria-hidden />
                    </span>
                  }
                  title={t('community.space.reply')}
                  onClick={() => {
                    setReplyTo(message);
                    closeActions();
                  }}
                />
                {message.reported ? (
                  <ListRow leading={<IconTile icon={Flag} tone="amber" />} title={t('community.space.alreadyReported')} titleClassName="text-ink2" />
                ) : (
                  <ListRow
                    leading={<IconTile icon={Flag} tone="slate" />}
                    title={t('community.space.report')}
                    onClick={() => {
                      setReporting(message.id);
                      closeActions();
                    }}
                  />
                )}
              </>
            )}
          </ListGroup>
        )}
      </BottomSheet>

      <ReportSheet
        open={!!reporting}
        onClose={() => setReporting(null)}
        title={t('community.report.titleMessage')}
        onSubmit={(reason) => {
          if (reporting) reportMessage(spaceId, reporting, reason);
        }}
      />
      <SpaceInfoSheet
        space={space}
        open={sheet === 'info'}
        onClose={() => setSheet(null)}
        onGuidelines={() => setSheet('guidelines')}
        joining={join.pending}
        onJoin={async () => {
          await join.run();
          setSheet(null);
        }}
      />
      <GuidelinesSheet open={sheet === 'guidelines'} onClose={() => setSheet(null)} />
      <GuidelinesGate fallback="/community" />
    </div>
  );
}

export function SpaceScreen() {
  const t = useT();
  const navigate = useNavigate();
  const { id = '' } = useParams();
  const space = useSpace(id);
  if (!space)
    return (
      <Screen bar={<NavBar title={t('community.title')} fallback="/community" />}>
        <EmptyState icon={MessagesSquare} title={t('community.space.missingTitle')} body={t('community.space.missingBody')} actionLabel={t('community.backToCommunity')} onAction={() => navigate('/community', { replace: true })} />
      </Screen>
    );
  return <SpaceRoom key={space.id} space={space} />;
}
