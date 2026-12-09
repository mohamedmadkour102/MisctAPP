/**
 * The drawn shape of route 7 on a 360 × 280 canvas, in morning order (first pick-up → school).
 * It is a diagram, not a map: streets on a grid, the route along them with rounded corners.
 */

export type Pt = readonly [number, number];

export const MAP_W = 360;
export const MAP_H = 280;

/** Street grid the route runs on. */
export const STREETS_X = [40, 104, 176, 248, 316];
export const STREETS_Y = [60, 120, 180, 236];

const CORNERS: Pt[] = [
  [40, 236],
  [104, 236],
  [104, 180],
  [176, 180],
  [176, 120],
  [104, 120],
  [104, 60],
  [248, 60],
  [248, 180],
  [316, 180],
  [316, 236],
];

/** Where each stop sits, in the order of `TransportState.stops` (six stops, then the school). */
export const STOP_POINTS: Pt[] = [
  [40, 236],
  [104, 208],
  [176, 150],
  [104, 90],
  [176, 60],
  [248, 120],
  [316, 236],
];

/** The learner's home, a short walk from stop 4. */
export const HOME_POINT: Pt = [58, 90];

const RADIUS = 12;
const dist = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const toward = (from: Pt, to: Pt, len: number): Pt => {
  const d = dist(from, to) || 1;
  return [from[0] + ((to[0] - from[0]) * len) / d, from[1] + ((to[1] - from[1]) * len) / d];
};

function roundedPath(): Pt[] {
  const out: Pt[] = [CORNERS[0]];
  for (let i = 1; i < CORNERS.length - 1; i++) {
    const a = toward(CORNERS[i], CORNERS[i - 1], RADIUS);
    const b = toward(CORNERS[i], CORNERS[i + 1], RADIUS);
    const c = CORNERS[i];
    for (let s = 0; s <= 8; s++) {
      const t = s / 8;
      const u = 1 - t;
      out.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]);
    }
  }
  out.push(CORNERS[CORNERS.length - 1]);
  return out;
}

/** The route as a dense polyline, and the distance travelled at each of its points. */
export const PATH: Pt[] = roundedPath();
const CUM: number[] = PATH.reduce<number[]>((acc, p, i) => {
  acc.push(i === 0 ? 0 : acc[i - 1] + dist(PATH[i - 1], p));
  return acc;
}, []);
export const TOTAL = CUM[CUM.length - 1];

/** Distance along the route of the point on it nearest to `p`. */
function project(p: Pt): number {
  let best = 0;
  let bestGap = Infinity;
  for (let i = 1; i < PATH.length; i++) {
    const a = PATH[i - 1];
    const b = PATH[i];
    const len2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1;
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / len2));
    const q: Pt = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const gap = dist(p, q);
    if (gap < bestGap) {
      bestGap = gap;
      best = CUM[i - 1] + dist(a, q);
    }
  }
  return best;
}

/** Distance from the first pick-up to each stop. */
export const STOP_DIST: number[] = STOP_POINTS.map(project);

export function pointAt(d: number): Pt {
  const x = Math.max(0, Math.min(TOTAL, d));
  let i = 1;
  while (i < CUM.length - 1 && CUM[i] < x) i++;
  const span = CUM[i] - CUM[i - 1] || 1;
  const t = (x - CUM[i - 1]) / span;
  return [PATH[i - 1][0] + (PATH[i][0] - PATH[i - 1][0]) * t, PATH[i - 1][1] + (PATH[i][1] - PATH[i - 1][1]) * t];
}

/** The part of the route between two distances, as an SVG `points` string. */
export function slice(from: number, to: number): string {
  const a = Math.max(0, Math.min(from, to));
  const b = Math.min(TOTAL, Math.max(from, to));
  const pts: Pt[] = [pointAt(a)];
  for (let i = 0; i < PATH.length; i++) if (CUM[i] > a && CUM[i] < b) pts.push(PATH[i]);
  pts.push(pointAt(b));
  return pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
}

export const FULL_PATH = slice(0, TOTAL);

const DWELL = 0.5;
const ease = (t: number) => t * t * (3 - 2 * t);

/**
 * Where the bus is at minute `m`, as a distance along the route (morning direction), given when it
 * is at each stop. It waits half a minute at every stop and eases in and out of them.
 */
export function busDistance(stops: { index: number; time: number }[], m: number): number {
  const first = stops[0];
  const last = stops[stops.length - 1];
  if (m <= first.time) return STOP_DIST[first.index];
  if (m >= last.time) return STOP_DIST[last.index];
  let i = 0;
  while (i < stops.length - 2 && stops[i + 1].time <= m) i++;
  const a = stops[i];
  const b = stops[i + 1];
  const leave = a.time + (i === 0 ? 0 : Math.min(DWELL, (b.time - a.time) / 3));
  const t = Math.max(0, Math.min(1, (m - leave) / (b.time - leave || 1)));
  return STOP_DIST[a.index] + (STOP_DIST[b.index] - STOP_DIST[a.index]) * ease(t);
}
