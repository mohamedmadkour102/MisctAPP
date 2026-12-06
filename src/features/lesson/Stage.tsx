import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { Captions, CaptionsOff, Check, Maximize, Minimize, Pause, Play, RotateCcw, RotateCw, type LucideIcon } from 'lucide-react';
import { Spinner, SubjectIcon, cn } from '@/components';
import { useFmt, useT } from '@/i18n';
import type { SubjectKey } from '@/data/types';
import { cueAt, headlineOf, slideIndexAt, type Cue, type Slide, type SlideDeck } from './slides';
import type { SimMedia } from './useSimMedia';

/**
 * The "video": a navy 16:9 stage that renders the lesson film from data and carries the transport
 * controls. Everything drawn on the picture is sized in stage units (--su = 1% of the picture
 * width), so it scales like real video in theatre and full-screen mode instead of reflowing.
 */

export const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5, 2];

export interface StageMeta {
  /** Direction of the narration language (independent of the UI language). */
  dir: 'ltr' | 'rtl';
  subject: SubjectKey;
  /** Small label above the title on the opening slide (subject, "Recorded session"). */
  kicker: string;
  title: string;
  subtitle: string;
  /** Who is speaking: "Narration · Female voice" or the teacher's name. */
  narrator: string;
  pointLabel: (n: number, total: number) => string;
  recapKicker: string;
  recapTitle: string;
  /** Stable number used to vary the backdrop between lessons. */
  seed: number;
}

const u = (n: number) => `calc(var(--su, 3.6px) * ${n})`;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const white = (a: number) => `rgb(255 255 255 / ${a})`;

/* ───────────── Picture ───────────── */

function Backdrop({ time, flip, seed, quiet }: { time: number; flip: boolean; seed: number; quiet: boolean }) {
  const angle = (seed % 360) + time * 5;
  const orbit = (deg: number): CSSProperties => ({ transform: `rotate(${deg}deg)`, transformOrigin: '126px 45px', transition: 'transform 140ms linear' });
  return (
    <svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" className={cn('absolute inset-0 h-full w-full transition-opacity duration-300', flip && '-scale-x-100', quiet ? 'opacity-50' : 'opacity-100')} aria-hidden>
      {[16, 32, 48, 64, 80, 96, 112, 128, 144].map((x) => (
        <line key={`v${x}`} x1={x} x2={x} y1="0" y2="90" stroke={white(0.045)} strokeWidth="0.4" />
      ))}
      {[15, 30, 45, 60, 75].map((y) => (
        <line key={`h${y}`} x1="0" x2="160" y1={y} y2={y} stroke={white(0.045)} strokeWidth="0.4" />
      ))}
      <circle cx="126" cy="45" r="31" fill="none" stroke={white(0.09)} strokeWidth="0.6" />
      <circle cx="126" cy="45" r="20" fill="none" stroke="rgb(var(--c-cyan) / 0.4)" strokeWidth="0.6" strokeDasharray="1.4 3.2" />
      <g style={orbit(angle)}>
        <circle cx="157" cy="45" r="1.9" fill="rgb(var(--c-orange))" />
      </g>
      <g style={orbit(-angle * 1.6)}>
        <circle cx="146" cy="45" r="1.2" fill="rgb(var(--c-cyan))" />
      </g>
    </svg>
  );
}

function VoiceBars({ time, active }: { time: number; active: boolean }) {
  return (
    <span className="flex shrink-0 items-end" style={{ gap: u(0.55), height: u(3.2) }} aria-hidden>
      {[0, 1, 2, 3].map((i) => {
        const h = active ? 0.3 + 0.7 * Math.abs(Math.sin(time * (5.3 + i * 1.9) + i * 1.3)) : 0.28;
        return <span key={i} className="h-full origin-bottom rounded-full bg-cyan transition-transform duration-100" style={{ width: u(0.75), transform: `scaleY(${h.toFixed(3)})` }} />;
      })}
    </span>
  );
}

function pointSizes(chars: number): { head: number; body: number } {
  if (chars <= 120) return { head: 5, body: 3.8 };
  if (chars <= 180) return { head: 4.3, body: 3.4 };
  if (chars <= 240) return { head: 3.9, body: 3.1 };
  return { head: 3.6, body: 2.9 };
}

function SlideView({ deck, slide, time, meta, unit }: { deck: SlideDeck; slide: Slide; time: number; meta: StageMeta; unit: number }) {
  const frac = clamp01((time - slide.start) / Math.max(0.001, slide.end - slide.start));
  const frame = 'absolute inset-0 animate-fade-in overflow-hidden';

  if (slide.kind === 'intro') {
    const size = meta.title.length <= 26 ? 7 : meta.title.length <= 46 ? 6 : 5;
    return (
      <div dir={meta.dir} className={frame} style={{ padding: `${u(13)} ${u(6)} ${u(5)}` }}>
        <div className="flex h-full flex-col justify-center" style={{ maxWidth: '74%' }}>
          <span className="grid animate-pop-in place-items-center rounded-full bg-white/10 text-cyan" style={{ width: u(9), height: u(9) }}>
            <SubjectIcon subject={meta.subject} size={Math.max(14, Math.round(unit * 4.6))} />
          </span>
          <h3 className="animate-page-in font-bold text-white" style={{ fontSize: u(size), lineHeight: 1.2, marginTop: u(2.6), animationDelay: '80ms' }}>
            {meta.title}
          </h3>
          <p className="animate-page-in text-white/70" style={{ fontSize: u(3.2), lineHeight: 1.4, marginTop: u(1.6), animationDelay: '180ms' }}>
            {meta.subtitle}
          </p>
          <p className="animate-page-in font-medium text-white/55" style={{ fontSize: u(2.8), marginTop: u(1), animationDelay: '260ms' }}>
            {meta.narrator}
          </p>
        </div>
      </div>
    );
  }

  if (slide.kind === 'recap') {
    const items = deck.slides.filter((s) => s.kind === 'point').slice(0, 5);
    return (
      <div dir={meta.dir} className={frame} style={{ padding: `${u(12.5)} ${u(6)} ${u(4)}` }}>
        <h3 className="animate-page-in font-bold text-white" style={{ fontSize: u(4.6), lineHeight: 1.25 }}>
          {meta.recapTitle}
        </h3>
        <ul style={{ marginTop: u(2.2) }}>
          {items.map((s, i) => {
            const on = frac >= (i / Math.max(1, items.length)) * 0.6;
            return (
              <li key={s.index} className={cn('flex items-center transition-opacity duration-300', on ? 'opacity-100' : 'opacity-0')} style={{ gap: u(1.6), marginTop: i ? u(1.2) : 0 }}>
                <span className="grid shrink-0 place-items-center rounded-full bg-cyan text-onaccent" style={{ width: u(3.6), height: u(3.6) }}>
                  <Check size={Math.max(8, Math.round(unit * 2.4))} strokeWidth={3} aria-hidden />
                </span>
                <span className="min-w-0 flex-1 truncate text-white/90" style={{ fontSize: u(3.1), lineHeight: 1.5 }}>
                  {headlineOf(s.text)}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  const [first, ...rest] = slide.sentences;
  const sizes = pointSizes(slide.text.length);
  const current = slide.sentences.reduce((idx, s, i) => (s.start <= time + 1e-6 ? i : idx), 0);
  return (
    <div dir={meta.dir} className={frame} style={{ padding: `${u(10)} ${u(6)} ${u(3)}` }}>
      <div className="overflow-hidden rounded-full bg-white/15" style={{ height: u(0.5) }} aria-hidden>
        <div className="h-full rounded-full bg-cyan" style={{ width: `${(frac * 100).toFixed(2)}%` }} />
      </div>
      <p className="animate-page-in font-bold text-white" style={{ fontSize: u(sizes.head), lineHeight: 1.3, marginTop: u(2.6) }}>
        {first?.text ?? slide.text}
      </p>
      {rest.map((s, i) => {
        const shown = s.start <= time + 1e-6;
        return (
          <p key={i} className={cn('text-white transition-opacity duration-300', !shown ? 'opacity-0' : i + 1 === current ? 'opacity-95' : 'opacity-60')} style={{ fontSize: u(sizes.body), lineHeight: 1.45, marginTop: u(1.5) }}>
            {s.text}
          </p>
        );
      })}
    </div>
  );
}

function CaptionStrip({ cue, time, dir, hidden, raised }: { cue: Cue; time: number; dir: 'ltr' | 'rtl'; hidden: boolean; raised: boolean }) {
  const words = cue.text.split(' ');
  const spoken = Math.max(1, Math.ceil(clamp01((time - cue.start) / Math.max(0.001, cue.end - cue.start)) * words.length));
  return (
    <div
      className={cn('pointer-events-none absolute inset-x-0 bottom-0 flex justify-center transition-[opacity,transform] duration-200', hidden && 'opacity-0', raised && '-translate-y-[84px]')}
      style={{ padding: `0 ${u(4)} ${u(3)}` }}
    >
      <p
        key={cue.start}
        dir={dir}
        className="max-w-full animate-fade-in rounded-[6px] bg-scrim/85 text-center font-medium text-white"
        style={{ fontSize: `max(12px, calc(var(--su, 3.6px) * 3.6 * var(--ts, 1)))`, lineHeight: 1.4, padding: `${u(0.9)} ${u(2.2)}` }}
      >
        {words.map((w, i) => (
          <span key={i} className={cn('transition-opacity duration-200', i < spoken ? 'opacity-100' : 'opacity-55')}>
            {w}{' '}
          </span>
        ))}
      </p>
    </div>
  );
}

/* ───────────── Scrubber ───────────── */

function Scrubber({
  value,
  max,
  buffered,
  marks,
  label,
  onScrubStart,
  onScrub,
  onScrubEnd,
}: {
  value: number;
  max: number;
  buffered: number;
  /** Slide boundaries as fractions of the duration. */
  marks: number[];
  label: string;
  onScrubStart: () => void;
  onScrub: (sec: number) => void;
  onScrubEnd: (sec: number) => void;
}) {
  const fmt = useFmt();
  const t = useT();
  const track = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const last = useRef(value);
  const pct = clamp01(value / max) * 100;

  const at = (clientX: number) => {
    const r = track.current?.getBoundingClientRect();
    if (!r || r.width <= 0) return value;
    return clamp01((clientX - r.left) / r.width) * max;
  };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    onScrubStart();
    last.current = at(e.clientX);
    onScrub(last.current);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    last.current = at(e.clientX);
    onScrub(last.current);
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    setDragging(false);
    onScrubEnd(last.current);
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const step: Record<string, number> = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, PageUp: 30, PageDown: -30 };
    let next: number | undefined;
    if (e.key in step) next = value + step[e.key];
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = max;
    if (next === undefined) return;
    e.preventDefault();
    e.stopPropagation();
    const v = Math.max(0, Math.min(max, next));
    onScrub(v);
    onScrubEnd(v);
  };

  return (
    <div
      ref={track}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-orientation="horizontal"
      aria-valuemin={0}
      aria-valuemax={Math.round(max)}
      aria-valuenow={Math.round(value)}
      aria-valuetext={t('lesson.player.timeOf', { current: fmt.clock(value), total: fmt.clock(max) })}
      className="relative h-9 cursor-pointer touch-none select-none"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onKeyDown={key}
    >
      <div className={cn('absolute inset-x-0 top-1/2 -translate-y-1/2 overflow-hidden rounded-full bg-white/25 transition-[height] duration-150', dragging ? 'h-1.5' : 'h-1')}>
        <div className="absolute inset-y-0 start-0 bg-white/35" style={{ width: `${clamp01(buffered / max) * 100}%` }} />
        <div className="absolute inset-y-0 start-0 bg-cyan" style={{ width: `${pct}%` }} />
        {marks.map((m) => (
          <span key={m} className="absolute inset-y-0 w-0.5 bg-scrim/70" style={{ insetInlineStart: `${m * 100}%` }} />
        ))}
      </div>
      <span
        className={cn('absolute top-1/2 block rounded-full bg-white shadow-float transition-transform duration-150', dragging ? 'scale-125' : 'scale-100')}
        style={{ insetInlineStart: `${pct}%`, width: 14, height: 14, marginTop: -7, marginInlineStart: -7 }}
      />
      {dragging && (
        <span className="tnum pointer-events-none absolute -top-5 -translate-x-1/2 rounded-[6px] bg-white px-1.5 py-0.5 text-micro font-bold text-onaccent" style={{ insetInlineStart: `${Math.max(6, Math.min(94, pct))}%` }}>
          {fmt.clock(value)}
        </span>
      )}
    </div>
  );
}

/* ───────────── Controls ───────────── */

function CtlButton({ icon: Icon, label, onClick, active, size = 22 }: { icon: LucideIcon; label: string; onClick: () => void; active?: boolean; size?: number }) {
  return (
    <button type="button" aria-label={label} title={label} aria-pressed={active} onClick={onClick} className="press relative grid h-12 w-12 shrink-0 place-items-center rounded-full text-white active:bg-white/10">
      <Icon size={size} aria-hidden />
      {active && <span className="absolute bottom-2 h-0.5 w-4 rounded-full bg-orange" aria-hidden />}
    </button>
  );
}

function SkipButton({ icon: Icon, label, onClick }: { icon: LucideIcon; label: string; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} className="press relative grid h-12 w-12 shrink-0 place-items-center rounded-full text-white active:bg-white/10">
      <Icon size={32} strokeWidth={1.5} aria-hidden />
      <span className="tnum absolute pt-0.5 text-[9px] font-bold leading-none" aria-hidden>
        10
      </span>
    </button>
  );
}

/* ───────────── Stage ───────────── */

export function MediaStage({
  media,
  deck,
  meta,
  title,
  captions,
  onToggleCaptions,
  onRate,
  immersive,
  onImmersive,
  onSeekCommit,
}: {
  media: SimMedia;
  deck: SlideDeck;
  meta: StageMeta;
  /** Shown beside the exit button in theatre mode. */
  title: string;
  captions: boolean;
  onToggleCaptions: () => void;
  onRate: (rate: number) => void;
  immersive: boolean;
  onImmersive: (on: boolean) => void;
  /** The learner finished a seek (scrub released, ±10 s, keyboard): time to save the position. */
  onSeekCommit: (sec: number) => void;
}) {
  const t = useT();
  const fmt = useFmt();
  const root = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const [visible, setVisible] = useState(true);
  const [pokes, setPokes] = useState(0);
  const [scrubbing, setScrubbing] = useState(false);
  const [speedOpen, setSpeedOpen] = useState(false);
  const { playing, currentTime: time } = media;

  /* Size of the 16:9 picture inside whatever box the stage has been given. */
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const measure = () => setBox((b) => (b && b.w === el.clientWidth && b.h === el.clientHeight ? b : { w: el.clientWidth, h: el.clientHeight }));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const cw = box ? Math.min(box.w, (box.h * 16) / 9) : 0;
  const ch = (cw * 9) / 16;
  const unit = cw > 0 ? cw / 100 : 3.6;
  const margin = box ? (box.h - ch) / 2 : 0;

  /* Controls: stay while paused, slip away three seconds after the last touch while playing. */
  const poke = useCallback(() => {
    setVisible(true);
    setPokes((n) => n + 1);
  }, []);
  useEffect(() => {
    if (!playing) setVisible(true);
  }, [playing]);
  useEffect(() => {
    if (!playing || scrubbing || speedOpen || !visible) return;
    const id = window.setTimeout(() => setVisible(false), 3000);
    return () => window.clearTimeout(id);
  }, [playing, scrubbing, speedOpen, visible, pokes]);
  useEffect(() => {
    if (!visible) setSpeedOpen(false);
  }, [visible]);

  /* Theatre mode: the in-app layout always works; the Fullscreen API is used on top when allowed. */
  const enter = useCallback(() => {
    onImmersive(true);
    const el = root.current;
    if (el && document.fullscreenEnabled && typeof el.requestFullscreen === 'function') el.requestFullscreen().catch(() => undefined);
  }, [onImmersive]);
  const exit = useCallback(() => {
    if (document.fullscreenElement && document.fullscreenElement === root.current) document.exitFullscreen().catch(() => undefined);
    onImmersive(false);
  }, [onImmersive]);
  useEffect(() => {
    // The parent can leave theatre mode on its own (e.g. when the lesson ends).
    if (!immersive && document.fullscreenElement && document.fullscreenElement === root.current) document.exitFullscreen().catch(() => undefined);
  }, [immersive]);
  useEffect(() => {
    const el = root.current;
    let was = false;
    const onChange = () => {
      const now = document.fullscreenElement === el;
      if (was && !now) onImmersive(false); // left with Esc or the system gesture
      was = now;
    };
    document.addEventListener('fullscreenchange', onChange);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      if (el && document.fullscreenElement === el) document.exitFullscreen().catch(() => undefined);
    };
  }, [onImmersive]);
  useEffect(() => {
    if (!immersive) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') onImmersive(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [immersive, onImmersive]);

  const skip = (delta: number) => {
    media.seekBy(delta);
    onSeekCommit(media.getTime());
    poke();
  };
  const onStageClick = () => {
    if (speedOpen) {
      setSpeedOpen(false);
      poke();
      return;
    }
    if (!visible) {
      poke();
      return;
    }
    media.toggle();
    poke();
  };
  const onStageKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    const k = e.key.toLowerCase();
    if (k === ' ' || k === 'enter' || k === 'k') media.toggle();
    else if (k === 'arrowleft') skip(-5);
    else if (k === 'arrowright') skip(5);
    else if (k === 'f') (immersive ? exit : enter)();
    else if (k === 'c') onToggleCaptions();
    else return;
    e.preventDefault();
    poke();
  };

  const slideIdx = slideIndexAt(deck, time);
  const slide = deck.slides[slideIdx];
  const cue = cueAt(slide, time);
  const crowded = visible && margin < 84; // the controls sit on top of the picture's edges
  const compact = ch > 0 && ch < 300;
  const label = slide.kind === 'intro' ? meta.kicker : slide.kind === 'recap' ? meta.recapKicker : meta.pointLabel(slide.pointNo, deck.pointCount);
  const rateLabel = (r: number) => t('lesson.player.rateValue', { n: r });
  const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();
  const live = visible && 'pointer-events-auto';
  const PlayIcon = media.ended ? RotateCcw : playing ? Pause : Play;

  return (
    <div
      ref={root}
      role="group"
      tabIndex={0}
      aria-label={t('lesson.player.stage')}
      className={cn('relative w-full select-none overflow-hidden bg-scrim text-white focus-visible:[outline-offset:-3px]', immersive ? 'min-h-0 flex-1' : 'aspect-video max-h-[62vh] shrink-0')}
      style={{ '--su': `${unit}px` } as CSSProperties}
      onClick={onStageClick}
      onKeyDown={onStageKey}
      onPointerMove={(e) => {
        if (e.pointerType === 'mouse' && !visible) poke();
      }}
    >
      {/* Picture */}
      <div className="absolute inset-0 m-auto overflow-hidden bg-bar" style={box ? { width: cw, height: ch } : undefined}>
        <Backdrop time={time} flip={meta.dir === 'rtl'} seed={meta.seed} quiet={slide.kind !== 'intro'} />
        <SlideView key={slide.index} deck={deck} slide={slide} time={time} meta={meta} unit={unit} />
        <div dir={meta.dir} className={cn('pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between transition-opacity duration-200', crowded && 'opacity-0')} style={{ padding: `${u(4)} ${u(6)} 0`, gap: u(2) }}>
          <span className="flex min-w-0 items-center" style={{ gap: u(1.6) }}>
            <VoiceBars time={time} active={playing && !media.buffering} />
            <span className={cn('truncate font-semibold text-cyan', meta.dir === 'ltr' && 'uppercase tracking-[0.08em]')} style={{ fontSize: u(2.9) }}>
              {label}
            </span>
          </span>
          <span className="tnum shrink-0 rounded-full bg-white/10 font-semibold text-white/80" dir="ltr" style={{ fontSize: u(2.7), padding: `${u(0.5)} ${u(1.8)}` }} aria-label={t('lesson.player.slideOf', { n: slideIdx + 1, total: deck.slides.length })}>
            {slideIdx + 1} / {deck.slides.length}
          </span>
        </div>
        {captions && cue && <CaptionStrip cue={cue} time={time} dir={meta.dir} hidden={crowded && compact} raised={crowded && !compact} />}
      </div>

      {/* Controls (media transport is never mirrored) */}
      <div dir="ltr" className={cn('absolute inset-0 transition-opacity duration-200', visible ? 'opacity-100' : 'pointer-events-none opacity-0')} onFocusCapture={() => !visible && poke()}>
        <div className="absolute inset-0 bg-scrim/45" aria-hidden />

        <div className={cn('absolute inset-x-0 top-0 flex h-12 items-center px-1', live)} onClick={stop}>
          {immersive && (
            <>
              <CtlButton icon={Minimize} label={t('lesson.player.exitFullscreen')} onClick={exit} />
              <span className="auto-dir min-w-0 flex-1 truncate px-1 text-caption font-semibold text-white">{title}</span>
            </>
          )}
          <span className="ms-auto flex items-center">
            <CtlButton icon={captions ? Captions : CaptionsOff} label={t(captions ? 'lesson.player.captionsOff' : 'lesson.player.captionsOn')} active={captions} onClick={() => { onToggleCaptions(); poke(); }} />
            <button
              type="button"
              aria-label={t('lesson.player.speedNow', { rate: rateLabel(media.rate) })}
              aria-haspopup="menu"
              aria-expanded={speedOpen}
              onClick={() => { setSpeedOpen((v) => !v); poke(); }}
              className="press tnum grid h-12 min-w-[48px] shrink-0 place-items-center rounded-full px-2 text-caption font-bold text-white active:bg-white/10"
            >
              {rateLabel(media.rate)}
            </button>
          </span>
        </div>

        {speedOpen && (
          <div role="menu" aria-label={t('lesson.player.speed')} className={cn('absolute inset-x-0 top-0 flex h-12 animate-fade-in items-center justify-center gap-1 bg-scrim/95 px-1', live)} onClick={stop}>
            {PLAYBACK_RATES.map((r) => (
              <button
                key={r}
                type="button"
                role="menuitemradio"
                aria-checked={r === media.rate}
                onClick={() => { onRate(r); setSpeedOpen(false); poke(); }}
                className={cn('tnum relative h-9 min-w-[52px] rounded-full px-2 text-caption font-bold after:absolute after:-inset-y-1.5 after:inset-x-0', r === media.rate ? 'bg-white text-onaccent' : 'text-white active:bg-white/10')}
              >
                {rateLabel(r)}
              </button>
            ))}
          </div>
        )}

        <div className="pointer-events-none absolute inset-0 flex items-center justify-center gap-5">
          <span className={cn(live)} onClick={stop}>
            <SkipButton icon={RotateCcw} label={t('lesson.player.back10')} onClick={() => skip(-10)} />
          </span>
          <span className={cn(live)} onClick={stop}>
            <button
              type="button"
              aria-label={t(media.ended ? 'lesson.player.replay' : playing ? 'lesson.player.pause' : 'lesson.player.play')}
              onClick={() => { media.toggle(); poke(); }}
              className="press grid h-14 w-14 place-items-center rounded-full bg-orange text-onaccent shadow-float active:bg-orange-press"
            >
              {media.buffering ? <Spinner size={26} /> : <PlayIcon size={26} fill={media.ended ? 'none' : 'currentColor'} strokeWidth={media.ended ? 2.4 : 1.5} className={cn(!playing && !media.ended && 'ms-0.5')} aria-hidden />}
            </button>
          </span>
          <span className={cn(live)} onClick={stop}>
            <SkipButton icon={RotateCw} label={t('lesson.player.forward10')} onClick={() => skip(10)} />
          </span>
        </div>

        <div className={cn('absolute inset-x-0 bottom-0 px-1', immersive ? 'pb-2' : 'pb-0.5', live)} onClick={stop}>
          <div className="flex h-10 items-center">
            <span className="tnum ps-2 text-micro font-semibold text-white" aria-hidden>
              {fmt.clock(time)} <span className="text-white/60">/ {fmt.clock(media.duration)}</span>
            </span>
            {media.buffering && <span className="ps-2 text-micro font-medium text-white/70">{t('lesson.player.buffering')}</span>}
            <span className="ms-auto">
              <CtlButton icon={immersive ? Minimize : Maximize} label={t(immersive ? 'lesson.player.exitFullscreen' : 'lesson.player.fullscreen')} onClick={immersive ? exit : enter} size={20} />
            </span>
          </div>
          <div className="px-2">
            <Scrubber
              value={time}
              max={media.duration}
              buffered={media.buffered}
              marks={deck.slides.slice(1).map((s) => s.start / media.duration)}
              label={t('lesson.player.seek')}
              onScrubStart={() => setScrubbing(true)}
              onScrub={media.seek}
              onScrubEnd={(sec) => {
                setScrubbing(false);
                onSeekCommit(sec);
                poke();
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
