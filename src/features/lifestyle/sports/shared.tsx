import { useState, type ReactNode } from 'react';
import { Backpack, CalendarX, Check, CheckCircle2, Clock, Dumbbell, MapPin, PersonStanding, Timer, Waves, type LucideIcon } from 'lucide-react';
import { Avatar, Badge, BottomSheet, Button, cn, toast, useAction, type BadgeTone } from '@/components';
import type { ID, ISO, LText } from '@/data/types';
import { useFmt, useL, useT } from '@/i18n';
import { useGuardian } from '../shared';
import { answerEvent, endOf, useSports, type WeekItem } from './store';
import type { AbsenceReason, Coach, Exercise, SessionKind, SportKey } from './types';

/* ───────────── Sport marks (original glyphs, token colours) ───────────── */

const lucideSport: Partial<Record<SportKey, LucideIcon>> = { pe: PersonStanding, swimming: Waves, athletics: Timer, fitness: Dumbbell };

function SportGlyph({ sport, size }: { sport: SportKey; size: number }) {
  const Icon = lucideSport[sport];
  if (Icon) return <Icon size={size} aria-hidden />;
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {sport === 'football' && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8.2l3.4 2.5-1.3 4H9.9l-1.3-4z" />
          <path d="M12 3v5.2M20.4 9.5l-5 1.2M17.4 19.2l-3.3-4.5M6.6 19.2l3.3-4.5M3.6 9.5l5 1.2" />
        </>
      )}
      {sport === 'basketball' && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3v18M5.6 5.6c3 3.4 3 9.4 0 12.8M18.4 5.6c-3 3.4-3 9.4 0 12.8" />
        </>
      )}
      {sport === 'tennis' && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M5 6.3c4.2 1.6 6 6.3 4.3 11.9M19 17.7c-4.2-1.6-6-6.3-4.3-11.9" />
        </>
      )}
      {sport === 'karate' && (
        <>
          <path d="M7 3.5l5 6.5 5-6.5M7 3.5L4 6v14h16V6l-3-2.5" />
          <path d="M4 14h16M10.5 14l-1.5 5M13.5 14l1.5 5" />
        </>
      )}
    </svg>
  );
}

const sportTone: Record<SportKey, string> = {
  pe: 'bg-tint-slate text-ink2',
  football: 'bg-tint-green text-success-ink',
  basketball: 'bg-tint-orange text-orange-ink',
  swimming: 'bg-tint-cyan text-cyan-ink',
  athletics: 'bg-tint-amber text-warning-ink',
  tennis: 'bg-tint-green text-success-ink',
  karate: 'bg-tint-red text-danger-ink',
  fitness: 'bg-tint-blue text-cyan-ink',
};

export function SportTile({ sport, size = 40 }: { sport: SportKey; size?: number }) {
  return (
    <span className={cn('inline-grid shrink-0 place-items-center rounded-ctl', sportTone[sport])} style={{ width: size, height: size }}>
      <SportGlyph sport={sport} size={Math.round(size * 0.52)} />
    </span>
  );
}

const INK = 'rgb(255 255 255 / 0.22)';
const CYAN = 'rgb(var(--c-cyan))';
const ORANGE = 'rgb(var(--c-orange))';

function ArtMotif({ sport }: { sport: SportKey }) {
  switch (sport) {
    case 'football':
      return (
        <>
          <rect x="24" y="12" width="272" height="96" rx="3" fill="none" stroke={INK} strokeWidth="2" />
          <line x1="160" y1="12" x2="160" y2="108" stroke={INK} strokeWidth="2" />
          <circle cx="160" cy="60" r="20" fill="none" stroke={CYAN} strokeWidth="2" />
          <rect x="24" y="34" width="34" height="52" fill="none" stroke={INK} strokeWidth="2" />
          <rect x="262" y="34" width="34" height="52" fill="none" stroke={INK} strokeWidth="2" />
          <circle cx="160" cy="60" r="4" fill={ORANGE} />
          <path d="M92 82 L132 66 L176 40 L232 52" fill="none" stroke={ORANGE} strokeWidth="2" strokeDasharray="4 5" strokeLinecap="round" />
        </>
      );
    case 'basketball':
      return (
        <>
          <rect x="24" y="12" width="272" height="96" rx="3" fill="none" stroke={INK} strokeWidth="2" />
          <line x1="160" y1="12" x2="160" y2="108" stroke={INK} strokeWidth="2" />
          <circle cx="160" cy="60" r="16" fill="none" stroke={INK} strokeWidth="2" />
          <path d="M24 26 H70 A34 34 0 0 1 70 94 H24" fill="none" stroke={CYAN} strokeWidth="2" />
          <path d="M296 26 H250 A34 34 0 0 0 250 94 H296" fill="none" stroke={INK} strokeWidth="2" />
          <circle cx="40" cy="60" r="5" fill="none" stroke={ORANGE} strokeWidth="2.5" />
        </>
      );
    case 'swimming':
      return (
        <>
          {[30, 50, 70, 90].map((y) => (
            <line key={y} x1="20" x2="300" y1={y} y2={y} stroke={INK} strokeWidth="2" strokeDasharray="10 6" />
          ))}
          <path d="M40 40 q10 -8 20 0 t20 0 t20 0 t20 0" fill="none" stroke={CYAN} strokeWidth="2.5" strokeLinecap="round" />
          <path d="M150 80 q10 -8 20 0 t20 0 t20 0 t20 0 t20 0" fill="none" stroke={CYAN} strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="128" cy="40" r="5" fill={ORANGE} />
        </>
      );
    case 'athletics':
      return (
        <>
          {[0, 12, 24].map((i) => (
            <rect key={i} x={30 + i} y={14 + i} width={260 - i * 2} height={92 - i * 2} rx={46 - i} fill="none" stroke={i === 12 ? CYAN : INK} strokeWidth="2" />
          ))}
          <line x1="160" y1="82" x2="160" y2="106" stroke={ORANGE} strokeWidth="3" strokeLinecap="round" />
        </>
      );
    case 'tennis':
      return (
        <>
          <rect x="40" y="14" width="240" height="92" fill="none" stroke={INK} strokeWidth="2" />
          <line x1="40" y1="28" x2="280" y2="28" stroke={INK} strokeWidth="2" />
          <line x1="40" y1="92" x2="280" y2="92" stroke={INK} strokeWidth="2" />
          <line x1="100" y1="28" x2="100" y2="92" stroke={INK} strokeWidth="2" />
          <line x1="220" y1="28" x2="220" y2="92" stroke={INK} strokeWidth="2" />
          <line x1="100" y1="60" x2="220" y2="60" stroke={INK} strokeWidth="2" />
          <line x1="160" y1="8" x2="160" y2="112" stroke={CYAN} strokeWidth="2.5" />
          <circle cx="196" cy="46" r="4.5" fill={ORANGE} />
        </>
      );
    case 'karate':
      return (
        <>
          {[60, 120, 180, 240].map((x) => (
            <line key={x} x1={x} x2={x} y1="10" y2="110" stroke={INK} strokeWidth="2" />
          ))}
          <line x1="20" x2="300" y1="60" y2="60" stroke={INK} strokeWidth="2" />
          <rect x="96" y="52" width="128" height="16" rx="3" fill={CYAN} />
          <path d="M152 68 l-10 26 M168 68 l10 26" stroke={CYAN} strokeWidth="8" strokeLinecap="round" />
          <rect x="150" y="50" width="20" height="20" rx="3" fill={ORANGE} />
        </>
      );
    case 'fitness':
      return (
        <>
          <line x1="70" y1="60" x2="250" y2="60" stroke={INK} strokeWidth="6" strokeLinecap="round" />
          <rect x="84" y="30" width="16" height="60" rx="4" fill={CYAN} />
          <rect x="104" y="40" width="10" height="40" rx="3" fill={INK} />
          <rect x="220" y="30" width="16" height="60" rx="4" fill={CYAN} />
          <rect x="206" y="40" width="10" height="40" rx="3" fill={INK} />
          <circle cx="160" cy="60" r="5" fill={ORANGE} />
        </>
      );
    default:
      return (
        <>
          <line x1="20" x2="300" y1="92" y2="92" stroke={INK} strokeWidth="2" />
          <circle cx="96" cy="52" r="24" fill="none" stroke={CYAN} strokeWidth="2.5" />
          <path d="M150 92 V40 h44 v52" fill="none" stroke={INK} strokeWidth="2" />
          <line x1="150" y1="58" x2="194" y2="58" stroke={INK} strokeWidth="2" />
          <circle cx="240" cy="78" r="12" fill="none" stroke={ORANGE} strokeWidth="2.5" />
        </>
      );
  }
}

/** Banner for a programme: a plan view of where the sport is played. */
export function SportArt({ sport, className }: { sport: SportKey; className?: string }) {
  return (
    <div className={cn('relative aspect-[8/3] w-full overflow-hidden rounded-card bg-navy', className)} aria-hidden>
      <svg viewBox="0 0 320 120" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
        <ArtMotif sport={sport} />
      </svg>
    </div>
  );
}

/* ───────────── People, labels, small formatters ───────────── */

export function useCoach(id: ID | undefined): Coach | undefined {
  return useSports((s) => (id ? s.coaches[id] : undefined));
}

export function CoachLine({ coachId, size = 36 }: { coachId: ID; size?: number }) {
  const L = useL();
  const coach = useCoach(coachId);
  if (!coach) return null;
  return (
    <span className="flex min-w-0 items-center gap-3">
      <Avatar name={L(coach.name)} tone={coach.tone} size={size} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-body font-medium text-ink">{L(coach.name)}</span>
        <span className="block truncate text-caption text-ink3">{L(coach.role)}</span>
      </span>
    </span>
  );
}

const kindTone: Record<SessionKind, BadgeTone> = { pe: 'neutral', training: 'info', academy: 'blue', tryout: 'brand', match: 'navy' };

export function KindBadge({ kind }: { kind: SessionKind }) {
  const t = useT();
  return <Badge tone={kindTone[kind]}>{t(`sports.kind.${kind}`)}</Badge>;
}

/** "3 × 12", "4 × 45 s", "20 min", "6 × 30 m". */
export function useDose(): (e: Pick<Exercise, 'sets' | 'amount' | 'unit'>) => string {
  const t = useT();
  return (e) => {
    const amount = t(`sports.dose.${e.unit}`, { n: e.amount });
    return e.sets > 1 ? t('sports.dose.sets', { sets: e.sets, amount }) : amount;
  };
}

/** "3:30 – 5:00 PM" for a start and a length. */
export function useTimeRange(): (at: ISO, durationMin: number) => string {
  const t = useT();
  const fmt = useFmt();
  return (at, durationMin) => t('sports.timeRange', { from: fmt.time(at), to: fmt.time(new Date(endOf(at, durationMin))) });
}

export function BringList({ items }: { items: LText[] }) {
  const L = useL();
  const t = useT();
  if (!items.length) return null;
  return (
    <div className="flex items-start gap-2.5">
      <Backpack size={16} className="mt-1 shrink-0 text-ink3" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="text-micro font-semibold uppercase tracking-wide text-ink3">{t('sports.bring')}</p>
        <ul className="mt-1.5 flex flex-wrap gap-1.5">
          {items.map((b) => (
            <li key={b.en} className="rounded-full bg-tint-slate px-2.5 py-1 text-caption font-medium text-ink2">
              {L(b)}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function MetaLine({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <p className="flex items-start gap-2.5 text-caption text-ink2">
      <Icon size={16} className="mt-px shrink-0 text-ink3" aria-hidden />
      <span className="min-w-0 flex-1">{children}</span>
    </p>
  );
}

/* ───────────── "I'll be there" / "I can't make it" ───────────── */

const REASONS: AbsenceReason[] = ['unwell', 'study', 'family', 'other'];

function AbsenceSheet({ item, open, onClose }: { item: WeekItem; open: boolean; onClose: () => void }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const guardian = useGuardian();
  const coach = useCoach(item.coachId);
  const [reason, setReason] = useState<AbsenceReason>('unwell');
  const send = useAction(() => answerEvent(item.source, item.id, false, item.title, reason));
  const names = { coach: coach ? L(coach.name) : t('sports.theCoach'), parent: guardian.name };

  const submit = async () => {
    await send.run();
    onClose();
    toast(t('sports.answer.toldBoth', names), { tone: 'success' });
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={t('sports.answer.cantTitle')}
      subtitle={`${L(item.title)} · ${fmt.when(item.at)}`}
      footer={
        <Button block loading={send.pending} onClick={submit}>
          {t('sports.answer.tellCoach')}
        </Button>
      }
    >
      <p className="text-caption text-ink2">{t('sports.answer.cantBody', names)}</p>
      <div role="radiogroup" aria-label={t('sports.answer.reason')} className="mt-3 divide-y divide-line overflow-hidden rounded-card border border-line">
        {REASONS.map((r) => {
          const on = r === reason;
          return (
            <button key={r} type="button" role="radio" aria-checked={on} onClick={() => setReason(r)} className={cn('press flex min-h-[52px] w-full items-center gap-3 px-4 py-2.5 text-start', on ? 'bg-tint-cyan' : 'bg-surface active:bg-sunken')}>
              <span className={cn('grid h-5 w-5 shrink-0 place-items-center rounded-full border-2', on ? 'border-cyan-ink' : 'border-line2')}>{on && <span className="h-2.5 w-2.5 rounded-full bg-cyan-ink" />}</span>
              <span className="min-w-0 flex-1 text-body font-medium text-ink">{t(`sports.reason.${r}`)}</span>
            </button>
          );
        })}
      </div>
    </BottomSheet>
  );
}

/**
 * The learner's answer to one session or match, with the way to change it. Timetabled lessons and
 * try-outs do not ask for one.
 */
export function AnswerBar({ item, compact }: { item: WeekItem; compact?: boolean }) {
  const t = useT();
  const L = useL();
  const guardian = useGuardian();
  const coach = useCoach(item.coachId);
  const [absent, setAbsent] = useState(false);
  const coachName = coach ? L(coach.name) : t('sports.theCoach');
  const go = useAction(() => answerEvent(item.source, item.id, true, item.title), { success: t('sports.answer.goingToast', { coach: coachName }), delay: 320 });

  if (!item.answerable) return null;
  const answer = item.answer;

  return (
    <>
      {!answer ? (
        <div className="grid grid-cols-2 gap-2.5">
          <Button variant="outline" size={compact ? 'sm' : 'md'} disabled={go.pending} onClick={() => setAbsent(true)}>
            {t('sports.answer.cant')}
          </Button>
          <Button size={compact ? 'sm' : 'md'} icon={Check} loading={go.pending} onClick={() => go.run()}>
            {t('sports.answer.going')}
          </Button>
        </div>
      ) : answer.going ? (
        <div className="flex items-center gap-2.5">
          <CheckCircle2 size={18} className="shrink-0 text-success" aria-hidden />
          <p className="min-w-0 flex-1 text-caption font-semibold text-success-ink">{t('sports.answer.saidGoing')}</p>
          <Button variant="ghost" size="sm" onClick={() => setAbsent(true)}>
            {t('sports.answer.cant')}
          </Button>
        </div>
      ) : (
        <div className="rounded-card bg-tint-amber p-3.5">
          <div className="flex items-start gap-2.5">
            <CalendarX size={18} className="mt-0.5 shrink-0 text-warning-ink" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="text-caption font-bold text-warning-ink">{t('sports.answer.saidOut')}</p>
              <p className="mt-0.5 text-caption text-warning-ink">
                {answer.reason ? `${t(`sports.reason.${answer.reason}`)} · ` : ''}
                {t('sports.answer.bothKnow', { coach: coachName, parent: guardian.name })}
              </p>
            </div>
          </div>
          <Button variant="outline" size="sm" block className="mt-3" loading={go.pending} onClick={() => go.run()}>
            {t('sports.answer.comeAfterAll')}
          </Button>
        </div>
      )}
      <AbsenceSheet item={item} open={absent} onClose={() => setAbsent(false)} />
    </>
  );
}

/** Small state mark for a row in the week list. */
export function AnswerMark({ item }: { item: WeekItem }) {
  const t = useT();
  if (item.kind === 'tryout') return <Badge tone="brand">{t('sports.answer.booked')}</Badge>;
  if (!item.answerable) return null;
  if (!item.answer) return <Badge tone="warning">{t('sports.answer.pending')}</Badge>;
  return item.answer.going ? (
    <Badge tone="success" icon={Check}>
      {t('sports.answer.goingShort')}
    </Badge>
  ) : (
    <Badge tone="neutral" icon={CalendarX}>
      {t('sports.answer.outShort')}
    </Badge>
  );
}

/** Where, when, who and what to bring — shared by the "next up" card and the session sheet. */
export function SessionFacts({ item }: { item: WeekItem }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const range = useTimeRange();
  const coach = useCoach(item.coachId);
  const meetAt = item.meetBeforeMin ? new Date(new Date(item.at).getTime() - item.meetBeforeMin * 60_000) : undefined;
  return (
    <div className="space-y-2.5">
      <MetaLine icon={Clock}>
        <span className="tnum font-semibold text-ink">{fmt.when(item.at, false)}</span> · <span className="tnum">{range(item.at, item.durationMin)}</span>
        {meetAt && <span className="tnum block text-ink3">{t('sports.match.meetAt', { time: fmt.time(meetAt) })}</span>}
      </MetaLine>
      <MetaLine icon={MapPin}>
        {L(item.place)}
        {item.home != null && <span className="text-ink3"> · {t(item.home ? 'sports.match.home' : 'sports.match.away')}</span>}
      </MetaLine>
      {coach && (
        <div className="flex items-center gap-2.5">
          <Avatar name={L(coach.name)} tone={coach.tone} size={24} />
          <p className="min-w-0 flex-1 truncate text-caption text-ink2">{L(coach.name)}</p>
        </div>
      )}
      {(item.focus || item.note) && <p className="auto-dir rounded-ctl bg-sunken px-3 py-2 text-caption text-ink2">{L(item.focus ?? item.note)}</p>}
      <BringList items={item.bring} />
    </div>
  );
}

export function SessionSheet({ item, onClose }: { item: WeekItem | undefined; onClose: () => void }) {
  const L = useL();
  const t = useT();
  if (!item) return null;
  return (
    <BottomSheet open onClose={onClose} title={L(item.title)} subtitle={item.competition ? L(item.competition) : t(`sports.kind.${item.kind}`)}>
      <div className="space-y-4 pb-2">
        <SessionFacts item={item} />
        {item.kind === 'pe' && <p className="text-caption text-ink3">{t('sports.session.peNote')}</p>}
        {item.kind === 'tryout' && <p className="text-caption text-ink3">{t('sports.session.tryoutNote')}</p>}
        <AnswerBar item={item} />
      </div>
    </BottomSheet>
  );
}
