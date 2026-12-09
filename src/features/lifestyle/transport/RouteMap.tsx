import { Bus, GraduationCap, House } from 'lucide-react';
import { cn } from '@/components';
import { FULL_PATH, HOME_POINT, MAP_H, MAP_W, STOP_POINTS, STREETS_X, STREETS_Y, TOTAL, busDistance, pointAt, slice } from './geometry';
import type { Journey } from './logic';

const c = (name: string, alpha?: number) => (alpha == null ? `rgb(var(--c-${name}))` : `rgb(var(--c-${name}) / ${alpha})`);

/** Buildings between the streets — just enough to read as a neighbourhood. */
const BLOCKS: [number, number, number, number][] = [
  [118, 74, 22, 32],
  [146, 74, 16, 18],
  [190, 74, 44, 14],
  [190, 96, 20, 12],
  [262, 76, 40, 30],
  [190, 134, 26, 32],
  [224, 152, 10, 14],
  [262, 134, 18, 32],
  [54, 134, 36, 14],
  [54, 194, 18, 28],
  [118, 194, 44, 12],
  [190, 196, 44, 26],
  [262, 196, 40, 12],
  [118, 250, 30, 16],
  [190, 250, 44, 16],
];

/**
 * The route as a stylised street diagram: the line, its numbered stops, home, the school and the
 * bus where it is at `minute`. Always left-to-right, in token colours, with no map tiles.
 */
export function RouteMap({ journey, minute, homeIndex, pulsing, label, className }: { journey: Journey; minute: number; homeIndex: number; pulsing: boolean; label: string; className?: string }) {
  const d = busDistance(journey.run, minute);
  const [bx, by] = pointAt(d);
  const started = minute >= journey.run[0].time;
  const travelled = journey.dir === 'am' ? slice(0, d) : slice(d, TOTAL);
  const target = journey.run[journey.mine];
  const home = STOP_POINTS[homeIndex];

  return (
    <div dir="ltr" className={cn('overflow-hidden rounded-card border border-line', className)}>
      <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className="block h-auto w-full" role="img" aria-label={label}>
        <rect width={MAP_W} height={MAP_H} fill={c('sunken')} />

        {/* streets */}
        <g stroke={c('surface')} strokeWidth="9" strokeLinecap="round">
          {STREETS_Y.map((y) => (
            <line key={`h${y}`} x1={-10} x2={MAP_W + 10} y1={y} y2={y} />
          ))}
          {STREETS_X.map((x) => (
            <line key={`v${x}`} x1={x} x2={x} y1={-10} y2={MAP_H + 10} />
          ))}
        </g>
        <circle cx={40} cy={236} r={15} fill={c('surface')} />
        <circle cx={40} cy={236} r={6} fill={c('tint-green')} />

        {/* blocks and the park */}
        <g fill={c('line', 0.6)}>
          {BLOCKS.map(([x, y, w, h]) => (
            <rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} rx="3" />
          ))}
        </g>
        <rect x={115} y={131} width={50} height={38} rx="7" fill={c('tint-green')} />
        <g fill={c('success', 0.4)}>
          <circle cx={128} cy={143} r={5} />
          <circle cx={150} cy={157} r={6} />
          <circle cx={152} cy={141} r={3.5} />
          <circle cx={130} cy={159} r={3.5} />
        </g>

        {/* the route: what is left, then what the bus has covered */}
        <polyline points={FULL_PATH} fill="none" stroke={c('ink4')} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 7" />
        {started && <polyline points={travelled} fill="none" stroke={c('cyan')} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />}

        {/* home, a short walk from the stop */}
        <line x1={HOME_POINT[0]} y1={HOME_POINT[1]} x2={home[0]} y2={home[1]} stroke={c('orange-ink')} strokeWidth="2" strokeLinecap="round" strokeDasharray="0.5 5" />
        <circle cx={HOME_POINT[0]} cy={HOME_POINT[1]} r={11} fill={c('surface')} stroke={c('orange')} strokeWidth="1.5" />
        <House x={HOME_POINT[0] - 6.5} y={HOME_POINT[1] - 6.5} size={13} color={c('orange-ink')} strokeWidth={2.2} />

        {/* stops */}
        {journey.run.map((r) => {
          const [x, y] = STOP_POINTS[r.index];
          const passed = r.time <= minute;
          const isTarget = r === target && !r.stop.school;
          if (r.stop.school) {
            return (
              <g key={r.stop.id}>
                {target === r && <rect x={x - 17} y={y - 17} width={34} height={34} rx={10} fill={c('orange', 0.22)} />}
                <rect x={x - 12} y={y - 12} width={24} height={24} rx={7} fill={c('ink')} />
                <GraduationCap x={x - 7.5} y={y - 7.5} size={15} color={c('surface')} strokeWidth={2.2} />
              </g>
            );
          }
          return (
            <g key={r.stop.id}>
              {isTarget && <circle cx={x} cy={y} r={15} fill={c('orange', 0.22)} />}
              <circle cx={x} cy={y} r={9.5} fill={isTarget ? c('orange') : passed ? c('cyan') : c('surface')} stroke={isTarget || passed ? 'none' : c('ink3')} strokeWidth="1.5" />
              <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize="10.5" fontWeight="700" fill={isTarget || passed ? c('onaccent') : c('ink2')}>
                {r.stop.no}
              </text>
            </g>
          );
        })}

        {/* the bus */}
        <g transform={`translate(${bx.toFixed(2)} ${by.toFixed(2)})`}>
          <circle r={18} fill={c('navy', 0.2)} className={pulsing ? 'animate-pulse-dot' : undefined} />
          <circle r={12} fill={c('navy')} stroke={c('surface')} strokeWidth="2.5" />
          <Bus x={-7} y={-7} size={14} color="white" strokeWidth={2.2} />
        </g>
      </svg>
    </div>
  );
}
