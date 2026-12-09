import { cn } from '@/components';
import type { TripArtKey } from './types';

const c = (name: string, alpha?: number) => (alpha == null ? `rgb(var(--c-${name}))` : `rgb(var(--c-${name}) / ${alpha})`);

const bg: Record<TripArtKey, string> = {
  sea: 'bg-tint-cyan',
  campus: 'bg-tint-blue',
  desert: 'bg-tint-orange',
  city: 'bg-tint-slate',
  museum: 'bg-tint-amber',
};

function Scene({ art }: { art: TripArtKey }) {
  switch (art) {
    case 'sea':
      // still water under a low sun, salt shelves at the shore
      return (
        <>
          <circle cx="124" cy="22" r="10" fill={c('orange')} />
          <path d="M0 40 L26 30 L48 37 L74 26 L104 36 L132 29 L160 38 V44 H0 Z" fill={c('ink3', 0.28)} />
          <rect x="0" y="43" width="160" height="29" fill={c('cyan', 0.3)} />
          <path d="M110 47 h28 M116 52 h16 M121 57 h7" stroke={c('orange', 0.7)} strokeWidth="2" strokeLinecap="round" />
          <path d="M8 52 q6 -3 12 0 t12 0 M52 58 q6 -3 12 0 t12 0 M20 65 q6 -3 12 0 t12 0" fill="none" stroke={c('cyan-ink', 0.6)} strokeWidth="1.6" strokeLinecap="round" />
          <path d="M0 72 V64 q14 -6 30 -2 q10 3 22 0 q10 -2 18 2 V72 Z" fill={c('surface', 0.85)} />
        </>
      );
    case 'campus':
      // a faculty building with a pediment and a flag
      return (
        <>
          <rect x="0" y="58" width="160" height="14" fill={c('ink3', 0.18)} />
          <path d="M48 30 L80 14 L112 30 Z" fill={c('navy', 0.85)} />
          <rect x="46" y="30" width="68" height="5" fill={c('navy')} />
          {[54, 67, 80, 93, 106].map((x) => (
            <rect key={x} x={x - 2.5} y="35" width="5" height="21" fill={c('surface')} stroke={c('navy', 0.5)} strokeWidth="1" />
          ))}
          <rect x="42" y="56" width="76" height="4" fill={c('navy')} />
          <rect x="36" y="60" width="88" height="4" fill={c('navy', 0.6)} />
          <line x1="80" y1="14" x2="80" y2="4" stroke={c('ink2')} strokeWidth="1.5" />
          <path d="M80 4 h10 l-3 3 l3 3 h-10 Z" fill={c('orange')} />
          <circle cx="24" cy="46" r="9" fill={c('success', 0.45)} />
          <rect x="23" y="52" width="2" height="8" fill={c('ink3')} />
          <circle cx="138" cy="48" r="7" fill={c('success', 0.45)} />
          <rect x="137" y="53" width="2" height="7" fill={c('ink3')} />
        </>
      );
    case 'desert':
      // sandstone mesas, a rock arch and a long dune
      return (
        <>
          <circle cx="30" cy="20" r="9" fill={c('orange')} />
          <path d="M58 56 V30 q0 -6 6 -6 h14 q5 0 6 5 l2 9 h10 l3 -12 q1 -4 6 -4 h12 q6 0 6 6 V56 Z" fill={c('orange', 0.45)} />
          <path d="M98 56 V44 q0 -7 7 -7 q7 0 7 7 V56 Z" fill={c('tint-orange')} />
          <path d="M0 56 V44 l12 -6 h16 l8 8 V56 Z M132 56 V40 l10 -5 h18 V56 Z" fill={c('ink3', 0.3)} />
          <path d="M0 72 V58 q40 -10 82 -2 q40 7 78 -4 V72 Z" fill={c('orange', 0.28)} />
          <path d="M14 64 q30 -6 60 0 M92 66 q26 4 52 -3" fill="none" stroke={c('orange-ink', 0.5)} strokeWidth="1.4" strokeLinecap="round" />
        </>
      );
    case 'city':
      // domes and slim towers above the water, a ferry crossing
      return (
        <>
          <circle cx="132" cy="18" r="8" fill={c('orange', 0.9)} />
          <g fill={c('navy', 0.85)}>
            <path d="M34 48 a16 16 0 0 1 32 0 Z" />
            <rect x="30" y="48" width="40" height="6" />
            <rect x="22" y="22" width="3" height="32" />
            <path d="M23.5 14 l2.5 8 h-5 Z" />
            <rect x="75" y="26" width="3" height="28" />
            <path d="M76.5 18 l2.5 8 h-5 Z" />
            <path d="M92 50 a10 10 0 0 1 20 0 Z" />
            <rect x="90" y="50" width="24" height="4" />
          </g>
          <rect x="48.5" y="27" width="3" height="6" fill={c('navy', 0.85)} />
          <rect x="0" y="54" width="160" height="18" fill={c('cyan', 0.3)} />
          <path d="M118 60 h22 l-3 5 h-16 Z" fill={c('surface')} stroke={c('ink3')} strokeWidth="1" />
          <rect x="124" y="56" width="9" height="4" fill={c('orange')} />
          <path d="M10 62 q6 -3 12 0 t12 0 M56 66 q6 -3 12 0 t12 0" fill="none" stroke={c('cyan-ink', 0.6)} strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    default:
      // a gallery: columns, a plinth and an old jar
      return (
        <>
          <rect x="0" y="60" width="160" height="12" fill={c('ink3', 0.2)} />
          <rect x="20" y="12" width="120" height="6" fill={c('navy', 0.85)} />
          {[30, 130].map((x) => (
            <rect key={x} x={x - 4} y="18" width="8" height="42" fill={c('surface')} stroke={c('navy', 0.5)} strokeWidth="1" />
          ))}
          <rect x="66" y="50" width="28" height="10" fill={c('navy', 0.7)} />
          <path d="M74 50 q-8 -10 0 -20 v-4 h12 v4 q8 10 0 20 Z" fill={c('orange', 0.85)} />
          <path d="M72 38 h16" stroke={c('onaccent', 0.6)} strokeWidth="1.5" />
          <rect x="44" y="26" width="14" height="18" fill="none" stroke={c('ink3')} strokeWidth="1.5" />
          <rect x="102" y="26" width="14" height="18" fill="none" stroke={c('ink3')} strokeWidth="1.5" />
          <path d="M47 40 l4 -6 l4 6 Z" fill={c('cyan', 0.7)} />
          <circle cx="109" cy="35" r="4" fill={c('cyan', 0.7)} />
        </>
      );
  }
}

/** Original line art for a trip — a banner on the trip screen, a thumbnail in lists. */
export function TripArt({ art, className }: { art: TripArtKey; className?: string }) {
  return (
    <div className={cn('relative overflow-hidden', bg[art], className)} aria-hidden dir="ltr">
      <svg viewBox="0 0 160 72" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
        <Scene art={art} />
      </svg>
    </div>
  );
}
