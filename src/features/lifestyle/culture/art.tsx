import { BookOpen, Drama, Feather, Film, Projector, type LucideIcon } from 'lucide-react';
import { cn } from '@/components';
import { hash } from '@/lib/ids';
import type { CoverTone, RecType, Recommendation } from './types';

export const TYPE_ICON: Record<RecType, LucideIcon> = { book: BookOpen, story: Feather, film: Film, screening: Projector, play: Drama };

const c = (name: string, alpha?: number) => (alpha == null ? `rgb(var(--c-${name}))` : `rgb(var(--c-${name}) / ${alpha})`);

/** Token colours of a cover: paper, the drawn marks, and one accent. */
const TONES: Record<CoverTone, { bg: string; mark: string; accent: string; icon: string }> = {
  navy: { bg: c('navy'), mark: 'rgb(255 255 255 / 0.28)', accent: c('orange'), icon: 'text-white' },
  cyan: { bg: c('tint-cyan'), mark: c('cyan-ink', 0.35), accent: c('cyan'), icon: 'text-cyan-ink' },
  orange: { bg: c('tint-orange'), mark: c('orange-ink', 0.35), accent: c('orange'), icon: 'text-orange-ink' },
  slate: { bg: c('tint-slate'), mark: c('ink3', 0.45), accent: c('cyan'), icon: 'text-ink2' },
  green: { bg: c('tint-green'), mark: c('success-ink', 0.35), accent: c('success'), icon: 'text-success-ink' },
  amber: { bg: c('tint-amber'), mark: c('warning-ink', 0.35), accent: c('orange'), icon: 'text-warning-ink' },
};

/** The drawn part of a cover, in a 60 × 84 box. Each type has its own motif; `v` varies it per title. */
function Motif({ type, mark, accent, v }: { type: RecType; mark: string; accent: string; v: number }) {
  switch (type) {
    case 'book':
      return (
        <>
          <rect x="7" y="0" width="2" height="84" fill={mark} />
          <rect x="16" y={10 + (v % 3) * 2} width={26 + (v % 4) * 3} height="3" rx="1.5" fill={mark} />
          <rect x="16" y={17 + (v % 3) * 2} width={16 + (v % 5) * 2} height="3" rx="1.5" fill={mark} />
          <rect x="16" y="70" width="12" height="4" rx="2" fill={accent} />
        </>
      );
    case 'play':
      return (
        <>
          <path d="M0 0h60v10c-10 9-20 9-30 0C20 19 10 19 0 10Z" fill={mark} />
          <path d="M0 10c5 20 5 44 0 64Z" fill={mark} />
          <path d="M60 10c-5 20-5 44 0 64Z" fill={mark} />
          <rect x="14" y="72" width="32" height="3" rx="1.5" fill={accent} />
        </>
      );
    case 'story':
      return (
        <>
          <path d="M44 0h16v16Z" fill={mark} />
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x="10" y={58 + i * 5} width={i === 3 ? 18 + (v % 4) * 3 : 40} height="2" rx="1" fill={mark} />
          ))}
          <rect x="10" y="10" width="10" height="4" rx="2" fill={accent} />
        </>
      );
    case 'screening':
      return (
        <>
          <path d="M0 84 60 12v46L0 84Z" fill={mark} />
          <rect x="34" y="8" width="18" height="12" rx="2" fill={accent} />
        </>
      );
    case 'film':
      return (
        <>
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <g key={i}>
              <rect x="4" y={5 + i * 11.5} width="5" height="6" rx="1" fill={mark} />
              <rect x="51" y={5 + i * 11.5} width="5" height="6" rx="1" fill={mark} />
            </g>
          ))}
          <rect x="18" y="70" width={14 + (v % 3) * 4} height="4" rx="2" fill={accent} />
        </>
      );
  }
}

const SIZES = { sm: 'w-11', md: 'w-16', lg: 'w-24' } as const;
const ICON = { sm: 18, md: 24, lg: 34 } as const;

/**
 * Cover tile for a recommendation. No artwork is reproduced: it is a drawn tile in token colours
 * with the icon of the type, so a book, a story, a film, a screening and a play read differently
 * at a glance.
 */
export function Cover({ rec, size = 'md', className }: { rec: Pick<Recommendation, 'id' | 'type' | 'tone'>; size?: keyof typeof SIZES; className?: string }) {
  const tone = TONES[rec.tone];
  const Icon = TYPE_ICON[rec.type];
  return (
    <span className={cn('relative block aspect-[5/7] shrink-0 overflow-hidden rounded-[6px]', SIZES[size], className)} aria-hidden>
      <svg viewBox="0 0 60 84" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <rect width="60" height="84" fill={tone.bg} />
        <Motif type={rec.type} mark={tone.mark} accent={tone.accent} v={hash(rec.id) % 60} />
      </svg>
      <span className={cn('absolute inset-0 grid place-items-center', tone.icon)}>
        <Icon size={ICON[size]} strokeWidth={1.75} />
      </span>
    </span>
  );
}
