import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { Eraser, Eye, PenLine, RotateCcw, Undo2 } from 'lucide-react';
import { Badge, IconButton, cn } from '@/components';
import { useT } from '@/i18n';
import type { ID } from '@/data/types';
import { BOARD_H, BOARD_INVITE_AT, BOARD_W, teacherStrokes, type BoardStroke } from '../script';
import { useReducedMotion } from '../shared';
import { addBoardStroke, clearBoardStrokes, undoBoardStroke, type Offset, type RoomData } from '../store';

const ink: Record<BoardStroke['ink'], string> = {
  axis: 'rgb(var(--c-ink4))',
  curve: 'rgb(var(--c-cyan))',
  tangent: 'rgb(var(--c-ink))',
};
const MY_INK = 'rgb(var(--c-orange))';

const toPath = (pts: number[]) => {
  let d = `M${pts[0]} ${pts[1]}`;
  for (let i = 2; i < pts.length; i += 2) d += ` L${pts[i]} ${pts[i + 1]}`;
  // a tap leaves a dot
  return pts.length === 2 ? `${d} l0.1 0` : d;
};

/**
 * Shared whiteboard. The teacher's strokes are drawn stroke by stroke: what was already on the board
 * replays quickly when the tab opens, anything newer appears as the teacher draws it. Once invited,
 * the learner draws in orange and can undo or clear their own strokes only.
 */
export function BoardPanel({ sessionId, room, elapsed }: { sessionId: ID; room: RoomData; elapsed: Offset }) {
  const t = useT();
  const reduced = useReducedMotion();
  const invited = elapsed >= BOARD_INVITE_AT;
  const strokes = useMemo(() => teacherStrokes(room), [room]);

  // Strokes finished before `from` are replayed; `run` flips after a frame so the transition starts.
  const [replay, setReplay] = useState({ from: elapsed, n: 0 });
  const [run, setRun] = useState(false);
  useEffect(() => {
    setRun(false);
    const id = window.setTimeout(() => setRun(true), 40);
    return () => window.clearTimeout(id);
  }, [replay]);

  const svg = useRef<SVGSVGElement>(null);
  const [current, setCurrent] = useState<number[] | null>(null);
  const drawing = useRef<number[] | null>(null);

  const point = (e: ReactPointerEvent): [number, number] => {
    const r = svg.current!.getBoundingClientRect();
    const clamp = (v: number, max: number) => Math.round(Math.max(0, Math.min(max, v)));
    return [clamp(((e.clientX - r.left) / r.width) * BOARD_W, BOARD_W), clamp(((e.clientY - r.top) / r.height) * BOARD_H, BOARD_H)];
  };
  const onDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!invited) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = point(e);
    setCurrent(drawing.current);
  };
  const onMove = (e: ReactPointerEvent) => {
    const pts = drawing.current;
    if (!pts) return;
    const [x, y] = point(e);
    if (Math.hypot(x - pts[pts.length - 2], y - pts[pts.length - 1]) < 6) return;
    drawing.current = [...pts, x, y];
    setCurrent(drawing.current);
  };
  const onUp = () => {
    const pts = drawing.current;
    drawing.current = null;
    setCurrent(null);
    if (pts) addBoardStroke(sessionId, pts);
  };

  let replayIndex = 0;
  const styleFor = (s: BoardStroke): CSSProperties => {
    if (s.at + s.dur <= replay.from) {
      const delay = reduced ? 0 : replayIndex++ * 380;
      if (!run) return { strokeDashoffset: 1, opacity: 0, transition: 'none' };
      return { strokeDashoffset: 0, opacity: 1, transition: `stroke-dashoffset ${s.dot ? 1 : 800}ms ease-out ${delay}ms, opacity 1ms linear ${delay}ms` };
    }
    const p = Math.max(0, Math.min(1, (elapsed - s.at) / s.dur));
    return { strokeDashoffset: 1 - p, opacity: p > 0 ? 1 : 0, transition: 'stroke-dashoffset 1000ms linear' };
  };

  const empty = elapsed < strokes[0].at && room.strokes.length === 0;

  return (
    <div className="h-full overflow-y-auto overscroll-contain px-4 pb-safe pt-2">
      <div className="flex items-center gap-1">
        <Badge tone={invited ? 'brand' : 'neutral'} icon={invited ? PenLine : Eye}>
          {t(invited ? 'live.room.board.canDraw' : 'live.room.board.viewOnly')}
        </Badge>
        <span className="flex-1" />
        <IconButton icon={RotateCcw} label={t('live.room.board.replay')} onClick={() => setReplay({ from: elapsed, n: replay.n + 1 })} />
        {invited && (
          <>
            <IconButton icon={Undo2} flip label={t('live.room.board.undo')} disabled={!room.strokes.length} onClick={() => undoBoardStroke(sessionId)} />
            <IconButton icon={Eraser} label={t('live.room.board.clear')} disabled={!room.strokes.length} onClick={() => clearBoardStrokes(sessionId)} />
          </>
        )}
      </div>

      <div className="relative overflow-hidden rounded-card border border-line bg-surface" dir="ltr">
        <svg
          ref={svg}
          viewBox={`0 0 ${BOARD_W} ${BOARD_H}`}
          className={cn('block h-auto w-full select-none', invited && 'cursor-crosshair touch-none')}
          role="img"
          aria-label={t('live.room.board.label')}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        >
          {[100, 200, 300, 400, 500].map((y) => (
            <line key={`h${y}`} x1="0" x2={BOARD_W} y1={y} y2={y} stroke="rgb(var(--c-line))" strokeWidth="2" />
          ))}
          {[100, 200, 300, 400, 500, 600, 700, 800, 900].map((x) => (
            <line key={`v${x}`} y1="0" y2={BOARD_H} x1={x} x2={x} stroke="rgb(var(--c-line))" strokeWidth="2" />
          ))}

          {strokes.map((s) =>
            s.dot ? (
              <circle key={s.id} cx={s.dot[0]} cy={s.dot[1]} r="13" fill={ink[s.ink]} style={{ ...styleFor(s), strokeDashoffset: undefined }} />
            ) : (
              <path key={s.id} d={s.d} pathLength={1} fill="none" stroke={ink[s.ink]} strokeWidth={s.ink === 'axis' ? 5 : 8} strokeDasharray="1" style={styleFor(s)} />
            ),
          )}

          {room.strokes.map((pts, i) => (
            <path key={i} d={toPath(pts)} fill="none" stroke={MY_INK} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
          ))}
          {current && <path d={toPath(current)} fill="none" stroke={MY_INK} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />}
        </svg>
        {empty && <p className="pointer-events-none absolute inset-0 grid place-items-center px-6 text-center text-caption text-ink3">{t('live.room.board.empty')}</p>}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-micro text-ink3">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-cyan" aria-hidden />
          {t('live.room.board.legendTeacher')}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-orange" aria-hidden />
          {t('live.room.board.legendYou')}
        </span>
      </div>
      <p className="mt-1.5 pb-4 text-caption text-ink2">{t(invited ? 'live.room.board.hintDraw' : 'live.room.board.hintWait')}</p>
    </div>
  );
}
