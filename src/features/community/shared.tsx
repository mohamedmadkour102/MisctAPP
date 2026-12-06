import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ArrowDown,
  Atom,
  Ban,
  Check,
  CheckCircle2,
  Flag,
  FlaskConical,
  GraduationCap,
  Handshake,
  Heart,
  Languages,
  School,
  ShieldCheck,
  Sigma,
  Target,
  Timer,
  UsersRound,
  X,
  type LucideIcon,
} from 'lucide-react';
import { Avatar, BottomSheet, Button, ChatBubble, IconTile, ListGroup, SearchField, cn, useAction, useBack } from '@/components';
import { assignmentStatus } from '@/data/derive';
import type { Assignment, AssignmentStatus, AvatarRef, Course, ID, Tone } from '@/data/types';
import { useFmt, useL, useT } from '@/i18n';
import { DAY, dayKey } from '@/lib/time';
import { useDb } from '@/state/db';
import { isFeminine } from './script';
import { acceptGuidelines, useCommunity } from './store';
import { ME, REPORT_REASONS, type ChatMessage, type ReportReason, type SpaceKey, type SystemEvent } from './types';

/* ───────────── People ───────────── */

export interface Person {
  id: ID;
  name: string;
  /** How classmates address them in a preview line ("Lina"). */
  first: string;
  role: 'me' | 'classmate' | 'teacher' | 'unknown';
  tone?: Tone;
  avatar?: AvatarRef;
  /** Teacher's job title. */
  title?: string;
  feminine: boolean;
}

/** Resolve a member id (the learner, a classmate or a teacher) to a displayable person. */
export function usePeople(): (id: ID) => Person {
  const L = useL();
  const t = useT();
  const learner = useDb((s) => s.learner);
  const classmates = useDb((s) => s.classmates);
  const teachers = useDb((s) => s.teachers);
  return useMemo(() => {
    const cache = new Map<ID, Person>();
    return (id: ID) => {
      let person = cache.get(id);
      if (person) return person;
      const mate = classmates.find((c) => c.id === id);
      const teacher = teachers[id];
      if (id === ME) person = { id, name: L(learner.name), first: L(learner.firstName), role: 'me', tone: learner.avatar.kind === 'preset' ? undefined : 'orange', avatar: learner.avatar, feminine: false };
      else if (mate) person = { id, name: L(mate.name), first: L(mate.name).split(' ')[0], role: 'classmate', tone: mate.tone, feminine: isFeminine(id) };
      else if (teacher) person = { id, name: L(teacher.name), first: L(teacher.name), role: 'teacher', tone: teacher.tone, title: L(teacher.title), feminine: false };
      else person = { id, name: t('community.formerMember'), first: t('community.formerMember'), role: 'unknown', tone: 'slate', feminine: false };
      cache.set(id, person);
      return person;
    };
  }, [L, t, learner, classmates, teachers]);
}

export function PersonAvatar({ person, size = 40, ring, className }: { person: Person; size?: number; ring?: boolean; className?: string }) {
  return <Avatar name={person.name} tone={person.tone} avatar={person.avatar} size={size} ring={ring} className={className} />;
}

/** Overlapping member avatars with a "+N" for the rest. */
export function AvatarStack({ ids, max = 4, size = 24 }: { ids: ID[]; max?: number; size?: number }) {
  const people = usePeople();
  const shown = ids.slice(0, max);
  const more = ids.length - shown.length;
  return (
    <span className="flex shrink-0 items-center" aria-hidden>
      {shown.map((id, i) => (
        <PersonAvatar key={id} person={people(id)} size={size} ring className={i ? '-ms-2' : undefined} />
      ))}
      {more > 0 && (
        <span className="tnum -ms-2 grid place-items-center rounded-full bg-tint-slate px-1 text-micro font-semibold text-ink2 ring-2 ring-surface" style={{ height: size, minWidth: size }}>
          +{more}
        </span>
      )}
    </span>
  );
}

/** The picture of a group in a list: two members stacked, the way messaging apps show a group. */
export function GroupMark({ ids }: { ids: ID[] }) {
  const people = usePeople();
  const others = ids.filter((id) => id !== ME);
  const back = others[0] ?? ME;
  const front = others[1] ?? ME;
  const rest = ids.length - 2;
  return (
    <span className="relative block h-11 w-11 shrink-0" aria-hidden>
      <PersonAvatar person={people(back)} size={30} className="absolute start-0 top-0" />
      <PersonAvatar person={people(front)} size={30} ring className="absolute bottom-0 end-0" />
      {rest > 0 && <span className="tnum absolute -bottom-1 start-0 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-navy px-1 text-micro font-bold text-white ring-2 ring-surface">+{rest}</span>}
    </span>
  );
}

/* ───────────── Spaces ───────────── */

const spaceIcons: Record<SpaceKey, { icon: LucideIcon; tone: 'navy' | 'orange' | 'cyan' | 'amber' | 'green' | 'blue' }> = {
  class: { icon: UsersRound, tone: 'navy' },
  school: { icon: School, tone: 'orange' },
  math: { icon: Sigma, tone: 'cyan' },
  physics: { icon: Atom, tone: 'cyan' },
  chemistry: { icon: FlaskConical, tone: 'cyan' },
  exam: { icon: Target, tone: 'amber' },
  lang: { icon: Languages, tone: 'green' },
};
export function SpaceTile({ space, size = 44 }: { space: SpaceKey; size?: number }) {
  const { icon, tone } = spaceIcons[space];
  return <IconTile icon={icon} tone={tone} size={size} />;
}

/** "Moderated by teachers" marker shown wherever an open space is listed. */
export function ModeratedMark({ className }: { className?: string }) {
  const t = useT();
  return (
    <span className={cn('inline-flex min-w-0 items-center gap-1', className)}>
      <ShieldCheck size={12} className="shrink-0" aria-hidden />
      <span className="truncate">{t('community.moderated')}</span>
    </span>
  );
}

/* ───────────── Assignment a group works on ───────────── */

export interface AssignmentInfo {
  assignment: Assignment;
  course?: Course;
  status: AssignmentStatus;
  /** "Due Tomorrow · 6:00 PM", "Was due 2 days ago", "Submitted". */
  label: string;
  /** Without the time of day — for list rows. */
  shortLabel: string;
  tone: 'danger' | 'warning' | 'neutral' | 'success';
  open: boolean;
}

/** Live status of an assignment for the learner — always read from the main store, never copied. */
export function useAssignmentInfo(assignmentId?: ID): AssignmentInfo | undefined {
  const t = useT();
  const fmt = useFmt();
  const assignment = useDb((s) => (assignmentId ? s.assignments[assignmentId] : undefined));
  const course = useDb((s) => (assignment ? s.courses[assignment.courseId] : undefined));
  if (!assignment) return undefined;
  const status = assignmentStatus(assignment);
  const open = status === 'pending' || status === 'overdue';
  const soon = new Date(assignment.dueAt).getTime() - Date.now() < 2 * DAY;
  const done = t(`common.status.assignment.${status}`);
  return {
    assignment,
    course,
    status,
    open,
    label: status === 'overdue' ? t('common.overdueSince', { when: fmt.rel(assignment.dueAt) }) : status === 'pending' ? t('common.dueOn', { when: fmt.when(assignment.dueAt) }) : done,
    shortLabel: status === 'overdue' ? t('common.overdueSince', { when: fmt.rel(assignment.dueAt) }) : status === 'pending' ? t('common.dueOn', { when: fmt.when(assignment.dueAt, false) }) : done,
    tone: status === 'overdue' ? 'danger' : status === 'pending' ? (soon ? 'warning' : 'neutral') : status === 'graded' ? 'success' : 'neutral',
  };
}

const dueTones = { danger: 'text-danger-ink', warning: 'text-warning-ink', neutral: 'text-ink2', success: 'text-success-ink' } as const;

export function DueLabel({ info, short, className }: { info: AssignmentInfo; short?: boolean; className?: string }) {
  const Icon = info.open ? Timer : CheckCircle2;
  return (
    <span className={cn('inline-flex min-w-0 items-center gap-1 font-semibold', dueTones[info.tone], className)}>
      <Icon size={13} className="shrink-0" aria-hidden />
      <span className="truncate">{short ? info.shortLabel : info.label}</span>
    </span>
  );
}

/* ───────────── Text helpers ───────────── */

export function useSystemText(): (event: SystemEvent) => string {
  const t = useT();
  const L = useL();
  const people = usePeople();
  return useCallback(
    (event: SystemEvent) => {
      const person = people(event.who);
      const mine = event.who === ME;
      const name = person.name;
      switch (event.type) {
        case 'created':
          return mine ? t('community.system.createdYou') : t(person.feminine ? 'community.system.createdF' : 'community.system.created', { name });
        case 'joined':
          return mine ? t('community.system.joinedYou') : t(person.feminine ? 'community.system.joinedF' : 'community.system.joined', { name });
        case 'left':
          return t(person.feminine ? 'community.system.leftF' : 'community.system.left', { name });
        case 'renamed':
          return mine ? t('community.system.renamedYou', { group: L(event.name) }) : t(person.feminine ? 'community.system.renamedF' : 'community.system.renamed', { name, group: L(event.name) });
      }
    },
    [t, L, people],
  );
}

/** One-line preview of a conversation's last message, with its sender. */
export function usePreview(): (message: ChatMessage | undefined) => string {
  const t = useT();
  const L = useL();
  const people = usePeople();
  const system = useSystemText();
  return useCallback(
    (message: ChatMessage | undefined) => {
      if (!message) return t('community.preview.none');
      if (message.system) return system(message.system);
      const text = L(message.body) || t('community.preview.file');
      return message.from === ME ? t('community.preview.you', { text }) : t('community.preview.other', { name: people(message.from).first, text });
    },
    [t, L, people, system],
  );
}

/** Unread counter of a list row. */
export function UnreadPill({ count, muted }: { count: number; muted?: boolean }) {
  const t = useT();
  if (count <= 0) return null;
  return (
    <span aria-label={t('community.hub.unread', { n: count })} className={cn('tnum grid h-5 min-w-[20px] shrink-0 place-items-center rounded-full px-1.5 text-micro font-bold', muted ? 'bg-tint-slate text-ink2' : 'bg-orange text-onaccent')}>
      {count > 99 ? '99+' : count}
    </span>
  );
}

/* ───────────── Scripted timers ───────────── */

/**
 * Timers owned by a chat screen. `stop()` (called on unmount) clears them all; the ones marked
 * `deliver` — a classmate's answer that was already on its way — are applied at that moment instead,
 * so no timer ever writes to the store after the learner has left the screen.
 */
export function useScriptTimers() {
  const pending = useRef(new Map<number, { run: () => void; deliver: boolean }>());
  return useMemo(
    () => ({
      after(ms: number, run: () => void, deliver = false): number {
        const id = window.setTimeout(() => {
          pending.current.delete(id);
          run();
        }, ms);
        pending.current.set(id, { run, deliver });
        return id;
      },
      stop() {
        const items = [...pending.current.entries()];
        pending.current.clear();
        for (const [id, item] of items) {
          window.clearTimeout(id);
          if (item.deliver) item.run();
        }
      },
    }),
    [],
  );
}

/* ───────────── Conversation ───────────── */

function Quote({ author, text, mine }: { author: string; text: string; mine?: boolean }) {
  return (
    <span className={cn('mb-1.5 block rounded-ctl border-s-2 px-2 py-1 text-caption', mine ? 'border-white/60 bg-white/10 text-white/80' : 'border-cyan bg-sunken text-ink2')}>
      <span className="block truncate font-semibold">{author}</span>
      <span className="auto-dir line-clamp-2">{text}</span>
    </span>
  );
}

/**
 * The scrolling message list shared by group chats and open spaces: day separators, system lines,
 * who-said-what with avatars, quoted replies, likes, the typing indicator and a "new messages" jump
 * when the learner has scrolled up.
 */
export function ChatLog({
  messages,
  typing,
  label,
  onPick,
  onLike,
}: {
  messages: ChatMessage[];
  /** Someone who is writing right now. */
  typing?: ID | null;
  label: string;
  /** Tapping a message opens its actions (open spaces). */
  onPick?: (message: ChatMessage) => void;
  onLike?: (message: ChatMessage) => void;
}) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const people = usePeople();
  const system = useSystemText();
  const list = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const seen = useRef(messages.length);
  const [fresh, setFresh] = useState(false);
  const count = messages.length;
  const last = messages[count - 1];

  const toBottom = useCallback(() => {
    const el = list.current;
    if (el) el.scrollTop = el.scrollHeight;
    stick.current = true;
    setFresh(false);
  }, []);

  useLayoutEffect(() => {
    const grew = count > seen.current;
    seen.current = count;
    if (stick.current || (grew && last?.from === ME)) toBottom();
    else if (grew) setFresh(true);
  }, [count, last?.id, last?.from, typing, toBottom]);

  const rows: ReactNode[] = [];
  let prevDay = '';
  let prevFrom = '';
  for (const m of messages) {
    const day = dayKey(m.at);
    if (day !== prevDay) {
      rows.push(
        <p key={`day-${m.id}`} className="py-1 text-center">
          <span className="rounded-full bg-tint-slate px-2.5 py-1 text-micro font-semibold text-ink2">{fmt.when(m.at, false)}</span>
        </p>,
      );
      prevDay = day;
      prevFrom = '';
    }
    if (m.system) {
      rows.push(
        <p key={m.id} className="tnum py-0.5 text-center text-micro font-medium text-ink3">
          {system(m.system)} · {fmt.time(m.at)}
        </p>,
      );
      prevFrom = '';
      continue;
    }
    const mine = m.from === ME;
    const person = people(m.from);
    const head = !mine && m.from !== prevFrom;
    prevFrom = m.from;
    const text = L(m.body) || (m.attachments?.length ? t('community.preview.file') : '');
    const bubble = (
      <ChatBubble mine={mine} time={fmt.time(m.at)} attachments={m.attachments}>
        {m.replyTo && <Quote mine={mine} author={people(m.replyTo.from).name} text={L(m.replyTo.body)} />}
        {text}
      </ChatBubble>
    );
    const marks = (m.likes || m.reported) && (
      <div className={cn('mt-1 flex items-center gap-2 px-1', mine && 'justify-end')}>
        {m.likes ? (
          <button
            type="button"
            disabled={!onLike}
            aria-pressed={!!m.liked}
            aria-label={t('community.space.likes', { n: m.likes })}
            onClick={() => onLike?.(m)}
            className={cn('tnum relative inline-flex h-6 items-center gap-1 rounded-full px-2 text-micro font-semibold after:absolute after:-inset-2.5', m.liked ? 'bg-tint-orange text-orange-ink' : 'bg-tint-slate text-ink2', onLike && 'press')}
          >
            <Heart size={12} aria-hidden fill={m.liked ? 'currentColor' : 'none'} />
            {m.likes}
          </button>
        ) : null}
        {m.reported && (
          <span className="inline-flex items-center gap-1 text-micro font-semibold text-warning-ink">
            <Flag size={11} aria-hidden />
            {t('community.space.reportedMark')}
          </span>
        )}
      </div>
    );
    const body = onPick ? (
      <div
        role="button"
        tabIndex={0}
        aria-label={t('community.space.actions')}
        onClick={() => onPick(m)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onPick(m);
          }
        }}
        className="press cursor-pointer rounded-[16px]"
      >
        {bubble}
      </div>
    ) : (
      bubble
    );
    rows.push(
      mine ? (
        <div key={m.id}>
          {body}
          {marks}
        </div>
      ) : (
        <div key={m.id} className="flex items-start gap-2">
          {head ? <PersonAvatar person={person} size={28} className="mt-5" /> : <span className="w-7 shrink-0" aria-hidden />}
          <div className="min-w-0 flex-1">
            {head && (
              <p className="mb-1 flex items-center gap-1.5 px-1 text-micro font-semibold text-ink3">
                <span className="truncate">{person.name}</span>
                {person.role === 'teacher' && (
                  <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-tint-cyan px-1.5 py-px text-cyan-ink">
                    <GraduationCap size={11} aria-hidden />
                    {t('common.teacher')}
                  </span>
                )}
              </p>
            )}
            {body}
            {marks}
          </div>
        </div>
      ),
    );
  }

  const writer = typing ? people(typing) : undefined;

  return (
    <div className="relative min-h-0 flex-1">
      <div
        ref={list}
        role="log"
        aria-label={label}
        className="h-full space-y-3 overflow-y-auto overscroll-contain px-4 py-4"
        onScroll={(e) => {
          const el = e.currentTarget;
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 72;
          if (stick.current && fresh) setFresh(false);
        }}
      >
        {rows}
        {writer && (
          <div className="flex items-start gap-2" role="status" aria-label={t('community.group.typing', { name: writer.name })}>
            <PersonAvatar person={writer} size={28} className="mt-5" />
            <div className="min-w-0 flex-1">
              <ChatBubble author={writer.name} typing />
            </div>
          </div>
        )}
      </div>
      {fresh && (
        <button type="button" onClick={toBottom} className="press absolute inset-x-0 bottom-3 mx-auto flex h-9 w-fit items-center gap-1.5 rounded-full bg-navy px-3.5 text-caption font-semibold text-white shadow-float animate-pop-in">
          <ArrowDown size={15} aria-hidden />
          {t('community.group.newMessages')}
        </button>
      )}
    </div>
  );
}

/* ───────────── Selectable rows ───────────── */

function Mark({ on, multi }: { on: boolean; multi?: boolean }) {
  return (
    <span className={cn('grid h-5 w-5 shrink-0 place-items-center border transition-colors', multi ? 'rounded-[5px]' : 'rounded-full', on ? 'border-navy bg-navy text-white' : 'border-line2 bg-surface')}>
      {on && <Check size={13} strokeWidth={3} aria-hidden />}
    </span>
  );
}

/** A bordered option of a single-choice list (assignment, report reason, who takes a step). */
export function ChoiceRow({ selected, onClick, leading, title, subtitle, trailing }: { selected: boolean; onClick: () => void; leading?: ReactNode; title: string; subtitle?: ReactNode; trailing?: ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className={cn('press flex min-h-[56px] w-full items-center gap-3 rounded-card border px-3 py-2.5 text-start transition-colors', selected ? 'border-cyan bg-tint-cyan' : 'border-line bg-surface active:bg-sunken')}
    >
      {leading}
      <span className="min-w-0 flex-1">
        <span className="auto-dir block truncate text-body font-semibold text-ink">{title}</span>
        {subtitle != null && <span className="mt-0.5 flex min-w-0 items-center gap-1.5 text-caption text-ink3">{subtitle}</span>}
      </span>
      {trailing}
      <Mark on={selected} />
    </button>
  );
}

/**
 * Search + multi-select over classmates, with the chosen ones kept in a strip on top.
 * `suggested` ids are listed first under their own heading.
 */
export function ClassmatePicker({
  candidates,
  suggested,
  selected,
  onToggle,
  suggestedLabel,
}: {
  candidates: ID[];
  suggested?: Set<ID>;
  selected: ID[];
  onToggle: (id: ID) => void;
  suggestedLabel?: string;
}) {
  const t = useT();
  const people = usePeople();
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const match = (id: ID) => !q || people(id).name.toLowerCase().includes(q);
  const first = candidates.filter((id) => suggested?.has(id) && match(id));
  const rest = candidates.filter((id) => !suggested?.has(id) && match(id));

  const list = (ids: ID[]) => (
    <ListGroup>
      {ids.map((id) => {
        const person = people(id);
        const on = selected.includes(id);
        return (
          <button key={id} type="button" role="checkbox" aria-checked={on} onClick={() => onToggle(id)} className={cn('press flex min-h-[56px] w-full items-center gap-3 px-4 py-2.5 text-start', on ? 'bg-tint-cyan' : 'active:bg-sunken')}>
            <PersonAvatar person={person} size={36} />
            <span className="min-w-0 flex-1 truncate text-body font-medium text-ink">{person.name}</span>
            <Mark on={on} multi />
          </button>
        );
      })}
    </ListGroup>
  );

  return (
    <div className="space-y-3">
      <SearchField value={query} onChange={setQuery} placeholder={t('community.create.search')} />
      {selected.length > 0 && <p className="tnum text-caption font-semibold text-ink2">{t('community.create.selected', { n: selected.length })}</p>}
      {selected.length > 0 && (
        <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pt-1">
          {selected.map((id) => {
            const person = people(id);
            return (
              <button key={id} type="button" onClick={() => onToggle(id)} aria-label={t('community.create.remove', { name: person.name })} className="press flex w-14 shrink-0 flex-col items-center gap-1">
                <span className="relative">
                  <PersonAvatar person={person} size={44} />
                  <span className="absolute -end-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-navy text-white ring-2 ring-app">
                    <X size={11} strokeWidth={3} aria-hidden />
                  </span>
                </span>
                <span className="w-full truncate text-center text-micro font-medium text-ink2">{person.first}</span>
              </button>
            );
          })}
        </div>
      )}
      {first.length > 0 && (
        <>
          {suggestedLabel && <p className="overline pt-1">{suggestedLabel}</p>}
          {list(first)}
        </>
      )}
      {rest.length > 0 && (
        <>
          {first.length > 0 && <p className="overline pt-1">{t('community.create.others')}</p>}
          {list(rest)}
        </>
      )}
      {first.length + rest.length === 0 && <p className="py-6 text-center text-caption text-ink3">{t('community.create.noMatch', { q: query.trim() })}</p>}
    </div>
  );
}

/* ───────────── Guidelines ───────────── */

const rules: { key: 'respect' | 'answers' | 'teachers' | 'report'; icon: LucideIcon; tone: 'cyan' | 'amber' | 'green' | 'orange' }[] = [
  { key: 'respect', icon: Handshake, tone: 'cyan' },
  { key: 'answers', icon: Ban, tone: 'amber' },
  { key: 'teachers', icon: ShieldCheck, tone: 'green' },
  { key: 'report', icon: Flag, tone: 'orange' },
];

export function GuidelineRules() {
  const t = useT();
  return (
    <ul className="space-y-4">
      {rules.map((r) => (
        <li key={r.key} className="flex items-start gap-3">
          <IconTile icon={r.icon} tone={r.tone} size={36} />
          <div className="min-w-0 flex-1">
            <p className="text-body font-semibold text-ink">{t(`community.guidelines.${r.key}.title`)}</p>
            <p className="mt-0.5 text-caption text-ink2">{t(`community.guidelines.${r.key}.body`)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** The community guidelines. Until they are accepted the only way forward is "I agree". */
export function GuidelinesSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const accepted = useCommunity((s) => s.guidelinesAccepted);
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={t('community.guidelines.title')}
      subtitle={t('community.guidelines.subtitle')}
      footer={
        accepted ? (
          <Button block variant="outline" onClick={onClose}>
            {t('common.gotIt')}
          </Button>
        ) : (
          <Button block onClick={acceptGuidelines}>
            {t('community.guidelines.accept')}
          </Button>
        )
      }
    >
      <GuidelineRules />
      <p className={cn('mt-5 flex items-center gap-1.5 text-caption', accepted ? 'font-medium text-success-ink' : 'text-ink3')}>
        {accepted && <CheckCircle2 size={14} className="shrink-0" aria-hidden />}
        {t(accepted ? 'community.guidelines.agreed' : 'community.guidelines.required')}
      </p>
    </BottomSheet>
  );
}

/** First visit to any community screen: the guidelines must be accepted once; dismissing leaves the community. */
export function GuidelinesGate({ fallback = '/home' }: { fallback?: string }) {
  const accepted = useCommunity((s) => s.guidelinesAccepted);
  const leave = useBack(fallback);
  if (accepted) return null;
  return <GuidelinesSheet open onClose={leave} />;
}

/* ───────────── Reporting ───────────── */

export function ReportSheet({ open, onClose, title, onSubmit }: { open: boolean; onClose: () => void; title: string; onSubmit: (reason: ReportReason) => void }) {
  const t = useT();
  const [reason, setReason] = useState<ReportReason>();
  const send = useAction(
    () => {
      if (!reason) return false;
      onSubmit(reason);
      return true;
    },
    { success: t('community.report.sent') },
  );
  useEffect(() => {
    if (open) setReason(undefined);
  }, [open]);

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <Button
          block
          disabled={!reason}
          loading={send.pending}
          onClick={async () => {
            if (await send.run()) onClose();
          }}
        >
          {t('community.report.submit')}
        </Button>
      }
    >
      <p className="text-caption text-ink2">{t('community.report.intro')}</p>
      <div role="radiogroup" aria-label={title} className="mt-3 space-y-2">
        {REPORT_REASONS.map((r) => (
          <ChoiceRow key={r} selected={reason === r} onClick={() => setReason(r)} title={t(`community.report.reasons.${r}`)} />
        ))}
      </div>
    </BottomSheet>
  );
}
