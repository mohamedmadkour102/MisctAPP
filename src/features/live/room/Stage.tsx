import { useEffect, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Heart, Lightbulb, PartyPopper, Radio, ThumbsUp, type LucideIcon } from 'lucide-react';
import { Badge, Spinner, cn } from '@/components';
import { useT } from '@/i18n';
import type { ReactionKind } from '../script';

export const reactionKinds: ReactionKind[] = ['thumb', 'heart', 'clap', 'idea'];
export const reactionIcon: Record<ReactionKind, LucideIcon> = { thumb: ThumbsUp, heart: Heart, clap: PartyPopper, idea: Lightbulb };
export const reactionTone: Record<ReactionKind, string> = { thumb: 'text-cyan-ink', heart: 'text-danger-ink', clap: 'text-orange-ink', idea: 'text-warning-ink' };

export interface FloatItem {
  id: number;
  kind: ReactionKind;
  /** Horizontal position, percent from the start edge. */
  left: number;
}

/** A reaction that drifts up over the slide and fades; stays put when motion is reduced. */
function FloatingReaction({ item, still }: { item: FloatItem; still: boolean }) {
  const [up, setUp] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setUp(true), 30);
    return () => window.clearTimeout(id);
  }, []);
  const Icon = reactionIcon[item.kind];
  const moving = up && !still;
  return (
    <span
      className={cn('absolute bottom-12 grid h-9 w-9 place-items-center rounded-full border border-line bg-surface shadow-float', reactionTone[item.kind])}
      style={{
        insetInlineStart: `${item.left}%`,
        transform: moving ? 'translateY(-84px) scale(1.12)' : 'none',
        opacity: moving ? 0 : 1,
        transition: still ? undefined : 'transform 1100ms ease-out, opacity 1100ms ease-in',
      }}
    >
      <Icon size={18} aria-hidden />
    </span>
  );
}

/* ───────────── Slides ───────────── */

interface Deck {
  title: string;
  courseTitle: string;
  teacherName: string;
  agenda: string[];
}

/** Small sketch in the corner of the title slide — the same curve the teacher draws on the board. */
function TitleMotif() {
  return (
    <svg viewBox="0 0 120 80" className="pointer-events-none absolute bottom-11 end-2 h-16 w-24" aria-hidden>
      <path d="M8 70 H112 M16 76 V8" fill="none" stroke="rgb(var(--c-line2))" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M20 66 C40 6 78 6 102 58" fill="none" stroke="rgb(var(--c-cyan))" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M38 22 H86" fill="none" stroke="rgb(var(--c-orange))" strokeWidth="2" strokeLinecap="round" />
      <circle cx="62" cy="22" r="3.5" fill="rgb(var(--c-orange))" />
    </svg>
  );
}

function Slide({ index, deck }: { index: number; deck: Deck }) {
  const t = useT();
  const parts = deck.agenda.length;

  if (index === 0) {
    return (
      <div className="flex h-full flex-col justify-center gap-1 p-4 pb-12">
        <p className="overline auto-dir truncate pe-28">{deck.courseTitle}</p>
        <h2 className="auto-dir line-clamp-2 text-title font-bold text-ink">{deck.title}</h2>
        <p className="truncate pe-28 text-caption text-ink3">{deck.teacherName}</p>
        <TitleMotif />
      </div>
    );
  }

  if (index > parts) {
    const shown = deck.agenda.slice(0, 3);
    return (
      <div className="flex h-full flex-col justify-center gap-1.5 p-4 pb-12">
        <p className="overline pe-28">{t('live.room.slide.wrapUp')}</p>
        <h2 className="text-heading font-bold text-ink">{t('live.room.slide.wrapUpTitle')}</h2>
        <ul className="space-y-0.5">
          {shown.map((item, i) => (
            <li key={i} className="flex items-center gap-1.5 text-caption text-ink2">
              <Check size={13} className="text-success" aria-hidden />
              <span className="auto-dir min-w-0 flex-1 truncate">{item}</span>
            </li>
          ))}
          {parts > shown.length && <li className="tnum ps-5 text-micro text-ink3">{t('live.room.slide.more', { n: parts - shown.length })}</li>}
        </ul>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col p-4 pb-12">
      <p className="overline tnum pe-28">{t('live.room.slide.part', { n: index, total: parts })}</p>
      <div className="flex min-h-0 flex-1 items-center gap-3">
        <span className="h-12 w-1 shrink-0 rounded-full bg-orange" aria-hidden />
        <h2 className="auto-dir line-clamp-3 min-w-0 flex-1 text-heading font-bold text-ink">{deck.agenda[index - 1]}</h2>
      </div>
      <div className="flex gap-1.5" aria-hidden>
        {deck.agenda.map((_, i) => (
          <span key={i} className={cn('h-1 flex-1 rounded-full', i < index - 1 ? 'bg-cyan' : i === index - 1 ? 'bg-orange' : 'bg-line')} />
        ))}
      </div>
    </div>
  );
}

/* ───────────── Stage ───────────── */

export function Stage({
  deck,
  total,
  teacherIndex,
  viewing,
  onView,
  liveClock,
  floats,
  still,
  ending,
}: {
  deck: Deck;
  total: number;
  /** The slide the teacher is presenting. */
  teacherIndex: number;
  /** The slide the learner is browsing, or null when following the teacher. */
  viewing: number | null;
  onView: (index: number | null) => void;
  liveClock: string;
  floats: FloatItem[];
  still: boolean;
  ending: boolean;
}) {
  const t = useT();
  const index = viewing ?? teacherIndex;
  const synced = viewing == null;
  const go = (next: number) => onView(next === teacherIndex ? null : next);

  const pagerBtn = 'press relative grid h-8 w-8 place-items-center rounded-full text-ink2 after:absolute after:-inset-2 active:bg-sunken disabled:text-ink4';

  return (
    <div className="relative aspect-video max-h-[36vh] w-full overflow-hidden rounded-card border border-line bg-surface text-ink">
      <div key={index} className="h-full animate-fade-in">
        <Slide index={index} deck={deck} />
      </div>

      <Badge tone="success" dot pulse className="tnum absolute end-2.5 top-2.5">
        {t('live.room.live')} · {liveClock}
      </Badge>

      <div className="pointer-events-none absolute inset-0" aria-hidden>
        {floats.map((f) => (
          <FloatingReaction key={f.id} item={f} still={still} />
        ))}
      </div>

      <div className="absolute inset-x-0 bottom-0 flex h-10 items-center gap-2 border-t border-line bg-surface pe-1.5 ps-3">
        {synced ? (
          <span className="flex min-w-0 flex-1 items-center gap-1.5 text-micro font-semibold text-success-ink">
            <Radio size={14} aria-hidden />
            <span className="truncate">{t('live.room.slide.synced')}</span>
          </span>
        ) : (
          <button type="button" onClick={() => onView(null)} className="press relative flex min-w-0 flex-1 flex-col items-start justify-center text-start after:absolute after:-inset-y-1 after:inset-x-0">
            <span className="tnum max-w-full truncate text-micro text-ink3">{t('live.room.slide.viewing', { n: index + 1 })}</span>
            <span className="max-w-full truncate text-micro font-bold text-orange-ink">{t('live.room.slide.returnToLive')}</span>
          </button>
        )}
        <div className="flex shrink-0 items-center gap-0.5">
          <button type="button" className={pagerBtn} disabled={index === 0} aria-label={t('live.room.slide.previous')} onClick={() => go(index - 1)}>
            <ChevronLeft size={18} className="rtl:-scale-x-100" aria-hidden />
          </button>
          <span className="tnum min-w-[40px] text-center text-micro font-semibold text-ink2" dir="ltr" aria-label={t('live.room.slide.position', { n: index + 1, total })}>
            {index + 1} / {total}
          </span>
          <button type="button" className={pagerBtn} disabled={index === total - 1} aria-label={t('live.room.slide.next')} onClick={() => go(index + 1)}>
            <ChevronRight size={18} className="rtl:-scale-x-100" aria-hidden />
          </button>
        </div>
      </div>

      {ending && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-scrim/70 px-6 text-center text-white animate-fade-in" role="status">
          <Spinner size={22} />
          <p className="text-caption font-semibold">{t('live.room.ending')}</p>
        </div>
      )}
    </div>
  );
}
