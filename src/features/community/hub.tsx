import { useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { BellOff, FileText, ListChecks, MessagesSquare, Plus, ShieldCheck, UserPlus, UsersRound } from 'lucide-react';
import {
  Button,
  Card,
  EmptyState,
  IconButton,
  IconTile,
  ListGroup,
  ListRow,
  NavBar,
  Screen,
  SectionHeader,
  SkeletonList,
  StateSwitch,
  StickyFooter,
  Tabs,
  cn,
  toast,
  useAction,
  useDisclosure,
  useScreenState,
} from '@/components';
import { useFmt, useL, useT, type Fmt } from '@/i18n';
import { isSameDay } from '@/lib/time';
import { AvatarStack, DueLabel, GroupMark, GuidelinesGate, GuidelinesSheet, ModeratedMark, PersonAvatar, SpaceTile, UnreadPill, useAssignmentInfo, usePeople, usePreview } from './shared';
import { acceptInvitation, declineInvitation, deliverHubAmbient, joinSpace, lastMessage, restoreInvitation, setHubTab, useCommunity } from './store';
import type { Group, HubTab, Invitation, Space } from './types';

/** Time of the last message the way messaging apps show it: the hour today, the day before that. */
const stamp = (fmt: Fmt, iso: string) => (isSameDay(iso, new Date()) ? fmt.time(iso) : fmt.when(iso, false));

/**
 * The community keeps moving while the learner looks at the hub: every 14–22 s a message lands in a
 * space or a group and its unread count rises. Stops with the screen, and after a handful of messages.
 */
function useHubAmbience(active: boolean) {
  useEffect(() => {
    if (!active) return;
    let tick = 0;
    let id = 0;
    const next = (ms: number) => {
      id = window.setTimeout(() => {
        deliverHubAmbient(tick);
        tick += 1;
        if (tick < 6) next(14_000 + Math.random() * 8000);
      }, ms);
    };
    next(9000 + Math.random() * 4000);
    return () => window.clearTimeout(id);
  }, [active]);
}

/* ───────────── My groups ───────────── */

function InvitationCard({ invitation }: { invitation: Invitation }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const people = usePeople();
  const group = invitation.group;
  const inviter = people(invitation.from);
  const info = useAssignmentInfo(group.assignmentId);
  const accept = useAction(() => acceptInvitation(invitation.id));

  const onAccept = async () => {
    const id = await accept.run();
    if (id) toast(t('community.hub.joinedGroup', { group: L(group.name) }), { tone: 'success', actionLabel: t('common.open'), onAction: () => navigate(`/community/groups/${id}`) });
  };
  const onDecline = () => {
    const removed = declineInvitation(invitation.id);
    if (removed) toast(t('community.hub.declined'), { actionLabel: t('community.undo'), onAction: () => restoreInvitation(removed) });
  };

  return (
    <Card padded={false}>
      <div className="flex items-start gap-3 p-4">
        <PersonAvatar person={inviter} size={40} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-caption text-ink3">
            {t(inviter.feminine ? 'community.hub.invitedByF' : 'community.hub.invitedBy', { name: inviter.name })} · {fmt.rel(invitation.at)}
          </p>
          <p className="auto-dir mt-0.5 truncate text-body font-semibold text-ink">{L(group.name)}</p>
          {info ? (
            <>
              <p className="mt-1 flex items-center gap-1.5 text-caption text-ink2">
                <FileText size={13} className="shrink-0" aria-hidden />
                <span className="auto-dir truncate">{L(info.assignment.title)}</span>
              </p>
              <p className="mt-0.5 flex text-caption">
                <DueLabel info={info} />
              </p>
            </>
          ) : (
            <p className="mt-1 text-caption text-ink2">{t('community.generalStudy')}</p>
          )}
          <div className="mt-2.5 flex items-center gap-2">
            <AvatarStack ids={group.members} />
            <span className="tnum text-caption text-ink3">{t('community.members', { count: group.members.length })}</span>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2.5 border-t border-line p-3">
        <Button variant="outline" size="sm" disabled={accept.pending} onClick={onDecline}>
          {t('community.hub.decline')}
        </Button>
        <Button variant="tonal" size="sm" loading={accept.pending} onClick={onAccept}>
          {t('community.hub.accept')}
        </Button>
      </div>
    </Card>
  );
}

function GroupRow({ group }: { group: Group }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const preview = usePreview();
  const info = useAssignmentInfo(group.assignmentId);
  const last = lastMessage(group.messages);
  const size = group.members.length + group.joining.length;
  return (
    <button type="button" onClick={() => navigate(`/community/groups/${group.id}`)} className="press flex w-full items-center gap-3 px-4 py-3 text-start active:bg-sunken">
      <GroupMark ids={[...group.members, ...group.joining]} />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <span className={cn('auto-dir min-w-0 flex-1 truncate text-body text-ink', group.unread ? 'font-bold' : 'font-semibold')}>{L(group.name)}</span>
          {group.muted && <BellOff size={13} className="shrink-0 self-center text-ink4" aria-label={t('community.hub.muted')} />}
          {last && <span className="tnum shrink-0 text-micro text-ink3">{stamp(fmt, last.at)}</span>}
        </span>
        <span className="mt-0.5 flex min-w-0 items-center gap-1.5 text-caption">
          {info ? (
            <>
              <span className="auto-dir min-w-0 truncate text-ink2">{L(info.assignment.title)}</span>
              <span className="text-ink4" aria-hidden>
                ·
              </span>
              <DueLabel info={info} short className="shrink-0" />
            </>
          ) : (
            <span className="tnum truncate text-ink2">
              {t('community.generalStudy')} · {t('community.members', { count: size })}
            </span>
          )}
        </span>
        <span className="mt-0.5 flex items-center gap-2">
          <span className={cn('auto-dir min-w-0 flex-1 truncate text-caption', group.unread ? 'font-medium text-ink' : 'text-ink3')}>{preview(last)}</span>
          <UnreadPill count={group.unread} muted={group.muted} />
        </span>
      </span>
    </button>
  );
}

/** Shown instead of an empty list: what a study group is for, in three steps. */
function GroupsOnboarding() {
  const t = useT();
  return (
    <section className="space-y-4">
      <div className="px-2 pt-2 text-center">
        <span className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-full bg-tint-cyan text-cyan-ink">
          <UsersRound size={26} strokeWidth={1.75} aria-hidden />
        </span>
        <h2 className="text-heading font-bold text-ink">{t('community.hub.onboarding.title')}</h2>
        <p className="mx-auto mt-1.5 max-w-[320px] text-caption text-ink3">{t('community.hub.onboarding.body')}</p>
      </div>
      <ListGroup>
        <ListRow leading={<IconTile icon={FileText} tone="orange" />} title={t('community.hub.onboarding.pick.title')} subtitle={t('community.hub.onboarding.pick.body')} />
        <ListRow leading={<IconTile icon={UserPlus} tone="cyan" />} title={t('community.hub.onboarding.invite.title')} subtitle={t('community.hub.onboarding.invite.body')} />
        <ListRow leading={<IconTile icon={ListChecks} tone="green" />} title={t('community.hub.onboarding.work.title')} subtitle={t('community.hub.onboarding.work.body')} />
      </ListGroup>
    </section>
  );
}

function GroupsTab() {
  const t = useT();
  const invitations = useCommunity((s) => s.invitations);
  const groups = useCommunity((s) => s.groups);
  const sorted = useMemo(() => [...groups].sort((a, b) => ((lastMessage(a.messages)?.at ?? a.createdAt) < (lastMessage(b.messages)?.at ?? b.createdAt) ? 1 : -1)), [groups]);
  return (
    <>
      {invitations.length > 0 && (
        <section className="space-y-3">
          <SectionHeader title={t('community.hub.invitations')} count={invitations.length} />
          {invitations.map((inv) => (
            <InvitationCard key={inv.id} invitation={inv} />
          ))}
        </section>
      )}
      {sorted.length > 0 ? (
        <section className="space-y-3">
          <SectionHeader title={t('community.hub.groups')} count={sorted.length} />
          <ListGroup>
            {sorted.map((g) => (
              <GroupRow key={g.id} group={g} />
            ))}
          </ListGroup>
        </section>
      ) : (
        <GroupsOnboarding />
      )}
    </>
  );
}

/* ───────────── Community (open spaces) ───────────── */

function SpaceRow({ space }: { space: Space }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const preview = usePreview();
  const last = lastMessage(space.messages);
  const join = useAction(() => joinSpace(space.id), { success: t('community.hub.joinedSpace', { space: L(space.name) }) });
  return (
    <div className="flex items-center">
      <button type="button" onClick={() => navigate(`/community/spaces/${space.id}`)} className="press flex min-w-0 flex-1 items-center gap-3 px-4 py-3 text-start active:bg-sunken">
        <SpaceTile space={space.key} />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline gap-2">
            <span className={cn('auto-dir min-w-0 flex-1 truncate text-body text-ink', space.unread ? 'font-bold' : 'font-semibold')}>{L(space.name)}</span>
            {space.joined && last && <span className="tnum shrink-0 text-micro text-ink3">{stamp(fmt, last.at)}</span>}
          </span>
          <span className="mt-0.5 flex min-w-0 items-center gap-1.5 text-micro font-medium text-ink3">
            <span className="tnum shrink-0">{t('community.members', { count: space.members })}</span>
            <span aria-hidden>·</span>
            <ModeratedMark />
          </span>
          <span className="mt-0.5 flex items-center gap-2">
            <span className={cn('auto-dir min-w-0 flex-1 truncate text-caption', space.unread ? 'font-medium text-ink' : 'text-ink3')}>{preview(last)}</span>
            {space.joined && <UnreadPill count={space.unread} />}
          </span>
        </span>
      </button>
      {!space.joined && (
        <Button size="sm" variant="tonal" className="me-3" loading={join.pending} onClick={() => join.run()}>
          {t('community.hub.join')}
        </Button>
      )}
    </div>
  );
}

function SpacesTab() {
  const t = useT();
  const spaces = useCommunity((s) => s.spaces);
  const mine = spaces.filter((s) => s.joined);
  const more = spaces.filter((s) => !s.joined);
  return (
    <>
      <section className="space-y-3">
        <SectionHeader title={t('community.hub.yourSpaces')} count={mine.length} />
        <ListGroup>
          {mine.map((s) => (
            <SpaceRow key={s.id} space={s} />
          ))}
        </ListGroup>
      </section>
      {more.length > 0 && (
        <section className="space-y-3">
          <SectionHeader title={t('community.hub.moreSpaces')} count={more.length} />
          <p className="text-caption text-ink3">{t('community.hub.spacesHint')}</p>
          <ListGroup>
            {more.map((s) => (
              <SpaceRow key={s.id} space={s} />
            ))}
          </ListGroup>
        </section>
      )}
    </>
  );
}

/* ───────────── Hub ───────────── */

export function CommunityHub() {
  const t = useT();
  const navigate = useNavigate();
  const screen = useScreenState('community.hub');
  const [params] = useSearchParams();
  const tab = useCommunity((s) => s.hubTab);
  const accepted = useCommunity((s) => s.guidelinesAccepted);
  const groupsUnread = useCommunity((s) => s.groups.reduce((n, g) => n + g.unread, 0));
  const spacesUnread = useCommunity((s) => s.spaces.reduce((n, sp) => n + (sp.joined ? sp.unread : 0), 0));
  const guide = useDisclosure();
  const wanted = params.get('tab');

  // deep link from Home / notifications: /community?tab=spaces
  useEffect(() => {
    if (wanted === 'groups' || wanted === 'spaces') setHubTab(wanted);
  }, [wanted]);
  useHubAmbience(accepted && screen.state === 'ready');

  const tabs: { value: HubTab; label: string; count?: number }[] = [
    { value: 'groups', label: t('community.tabs.groups'), count: groupsUnread },
    { value: 'spaces', label: t('community.tabs.spaces'), count: spacesUnread },
  ];

  return (
    <Screen
      padded={false}
      bar={
        <>
          <NavBar title={t('community.title')} fallback="/home" border={false} actions={<IconButton icon={ShieldCheck} label={t('community.guidelines.open')} onClick={guide.show} />} />
          <Tabs items={tabs} value={tab} onChange={setHubTab} />
        </>
      }
      footer={
        tab === 'groups' && screen.state === 'ready' ? (
          <StickyFooter>
            <Button block icon={Plus} onClick={() => navigate('/community/groups/new')}>
              {t('community.hub.newGroup')}
            </Button>
          </StickyFooter>
        ) : undefined
      }
    >
      <div className="space-y-6 px-4 pb-8 pt-4">
        <StateSwitch {...screen} skeleton={<SkeletonList rows={4} />} empty={<EmptyState icon={MessagesSquare} title={t('community.hub.emptyTitle')} body={t('community.hub.emptyBody')} />}>
          {tab === 'groups' ? <GroupsTab /> : <SpacesTab />}
        </StateSwitch>
      </div>
      <GuidelinesSheet open={guide.open && accepted} onClose={guide.hide} />
      <GuidelinesGate />
    </Screen>
  );
}
