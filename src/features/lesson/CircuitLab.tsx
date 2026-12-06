import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowRight, Check, CheckCircle2, Circle, Power, TriangleAlert } from 'lucide-react';
import { Badge, BottomSheet, Button, Notice, ProgressBar, cn } from '@/components';
import { useT } from '@/i18n';
import { useSettings } from '@/state/settings';
import type { ID } from '@/data/types';
import { EMPTY_LAB, useLab } from './labStore';

/**
 * Interactive lesson "circuit": a series loop the learner can operate.
 * Battery (12 V) → switch → resistor → bulb → ammeter. Closing the switch lets current flow;
 * the ammeter follows Ohm's law, I = V / R, as the resistance slider moves.
 */

export const CIRCUIT_PARTS = ['battery', 'switch', 'resistor', 'bulb', 'ammeter'] as const;
export type CircuitPart = (typeof CIRCUIT_PARTS)[number];
/** Hotspots plus "close the circuit once". */
export const CIRCUIT_GOALS = CIRCUIT_PARTS.length + 1;

const VOLTS = 12;
const R_MIN = 2;
const R_MAX = 24;
const I_MAX = VOLTS / R_MIN;
/** Above this current the bulb is being over-driven. */
const I_SAFE = 4;

const HOTSPOTS: Record<CircuitPart, { x: number; y: number }> = {
  battery: { x: 32, y: 113 },
  switch: { x: 135, y: 88 },
  resistor: { x: 223, y: 88 },
  bulb: { x: 318, y: 113 },
  ammeter: { x: 175, y: 136 },
};

const ZIG = 'l4.5 -8 l9 16 l9 -16 l9 16 l9 -16 l9 16 l4.5 -8';
/** The whole loop in the direction of conventional current: out of +, round, back to −. */
const FLOW = `M70 100 V56 H196 ${ZIG} H280 V170 H70 V126`;

const wire = 'rgb(255 255 255 / 0.55)';
const ink = 'rgb(255 255 255 / 0.92)';
const solid = 'rgb(255 255 255)';
const cyan = 'rgb(var(--c-cyan))';
const orange = 'rgb(var(--c-orange))';
const stage = 'rgb(var(--c-bar))';

const activate = (fn: () => void) => (e: KeyboardEvent<SVGGElement>) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    fn();
  }
};

export function CircuitLab({ lessonId, completed, onGoalsMet }: { lessonId: ID; completed: boolean; /** Every part explored and the circuit closed once (fires when no explanation is open). */ onGoalsMet: () => void }) {
  const t = useT();
  const lab = useLab((s) => s.labs[lessonId]) ?? EMPTY_LAB;
  const patch = useLab((s) => s.patch);
  const reduceSetting = useSettings((s) => s.reduceMotion);
  const [closed, setClosed] = useState(false);
  const [open, setOpen] = useState<CircuitPart | null>(null);
  const flow = useRef<SVGPathElement>(null);
  const offset = useRef(0);

  const resistance = Math.max(R_MIN, Math.min(R_MAX, lab.resistance));
  const current = closed ? VOLTS / resistance : 0;
  const glow = Math.sqrt(current / I_MAX);
  const amps = current.toFixed(2);
  const done = lab.explored.length + (lab.closedOnce ? 1 : 0);

  /* Charge drifting round the loop: faster when the current is larger. */
  useEffect(() => {
    const el = flow.current;
    if (!el || !closed) return;
    const reduce = reduceSetting || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    const speed = 14 + current * 15;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      offset.current = (offset.current - ((now - last) / 1000) * speed) % 14;
      last = now;
      el.style.strokeDashoffset = offset.current.toFixed(2);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [closed, current, reduceSetting]);

  const goalsMet = useRef(onGoalsMet);
  goalsMet.current = onGoalsMet;
  useEffect(() => {
    if (done === CIRCUIT_GOALS && open === null && !completed) goalsMet.current();
  }, [done, open, completed]);

  const toggle = () => {
    const next = !closed;
    setClosed(next);
    if (next && !lab.closedOnce) patch(lessonId, (p) => ({ ...p, closedOnce: true }));
  };
  const explore = (part: CircuitPart) => {
    const n = CIRCUIT_PARTS.indexOf(part) + 1;
    setOpen(part);
    if (!lab.explored.includes(n)) patch(lessonId, (p) => ({ ...p, explored: [...p.explored, n].sort((a, b) => a - b) }));
  };

  const openIdx = open ? CIRCUIT_PARTS.indexOf(open) : -1;
  const nextPart = openIdx >= 0 ? CIRCUIT_PARTS.slice(openIdx + 1).concat(CIRCUIT_PARTS.slice(0, openIdx)).find((p) => !lab.explored.includes(CIRCUIT_PARTS.indexOf(p) + 1)) : undefined;

  return (
    <section>
      <div dir="ltr" className="bg-bar">
        <svg viewBox="0 0 340 220" className="mx-auto block h-auto w-full max-w-[560px] select-none" role="group" aria-label={t('lesson.circuit.diagram')}>
          {/* wires */}
          <g fill="none" stroke={wire} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M70 100 V56 H112" />
            <path d="M158 56 H196" />
            <path d="M250 56 H280 V96" />
            <path d="M280 130 V170 H191" />
            <path d="M159 170 H70 V126" />
          </g>
          {/* resistor */}
          <path d={`M196 56 ${ZIG}`} fill="none" stroke={ink} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <text x="223" y="36" textAnchor="middle" fontSize="11" fontWeight="600" fill={ink} style={{ fontVariantNumeric: 'tabular-nums' }}>
            R = {resistance} Ω
          </text>

          {/* current */}
          {closed && <path ref={flow} d={FLOW} fill="none" stroke={cyan} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="4 10" />}

          {/* battery: two cells, long plate = positive */}
          <g stroke={ink} strokeLinecap="round">
            <line x1="54" x2="86" y1="100" y2="100" strokeWidth="2.4" />
            <line x1="62" x2="78" y1="108" y2="108" strokeWidth="4.4" />
            <line x1="54" x2="86" y1="118" y2="118" strokeWidth="2.4" />
            <line x1="62" x2="78" y1="126" y2="126" strokeWidth="4.4" />
          </g>
          <text x="97" y="98" textAnchor="middle" fontSize="13" fontWeight="700" fill={orange}>
            +
          </text>
          <text x="97" y="133" textAnchor="middle" fontSize="13" fontWeight="700" fill={ink}>
            −
          </text>
          <text x="32" y="150" textAnchor="middle" fontSize="11" fontWeight="600" fill={ink}>
            {VOLTS} V
          </text>

          {/* bulb */}
          <circle cx="280" cy="113" r="30" fill={orange} style={{ opacity: closed ? 0.1 + 0.3 * glow : 0, transition: 'opacity .25s ease' }} />
          <circle cx="280" cy="113" r="17" fill={closed ? `rgb(var(--c-orange) / ${(0.35 + 0.65 * glow).toFixed(2)})` : stage} stroke={ink} strokeWidth="2.2" />
          <path d="M268 101 L292 125 M292 101 L268 125" fill="none" stroke={closed ? 'rgb(var(--c-onaccent))' : wire} strokeWidth="2" strokeLinecap="round" />

          {/* ammeter */}
          <circle cx="175" cy="170" r="16" fill={stage} stroke={ink} strokeWidth="2.2" />
          <text x="175" y="175" textAnchor="middle" fontSize="14" fontWeight="700" fill={ink}>
            A
          </text>
          <text x="175" y="206" textAnchor="middle" fontSize="12" fontWeight="700" fill={closed ? cyan : wire} style={{ fontVariantNumeric: 'tabular-nums' }}>
            {amps} A
          </text>

          {/* switch (operable) */}
          <g role="switch" aria-checked={closed} aria-label={t('lesson.circuit.switchLabel')} tabIndex={0} onClick={toggle} onKeyDown={activate(toggle)} className="cursor-pointer">
            <rect x="98" y="14" width="74" height="52" fill="transparent" />
            <line x1="112" y1="56" x2="158" y2="56" stroke={orange} strokeWidth="3.2" strokeLinecap="round" style={{ transform: `rotate(${closed ? 0 : -28}deg)`, transformOrigin: '112px 56px', transition: 'transform .25s ease' }} />
            <circle cx="112" cy="56" r="3.8" fill={solid} />
            <circle cx="158" cy="56" r="3.8" fill={solid} />
          </g>

          {/* numbered hotspots */}
          {CIRCUIT_PARTS.map((part, i) => {
            const { x, y } = HOTSPOTS[part];
            const seen = lab.explored.includes(i + 1);
            return (
              <g key={part} role="button" tabIndex={0} aria-label={t(seen ? 'lesson.circuit.hotspotSeen' : 'lesson.circuit.hotspot', { n: i + 1, name: t(`lesson.circuit.parts.${part}.name`) })} onClick={() => explore(part)} onKeyDown={activate(() => explore(part))} className="cursor-pointer">
                <circle cx={x} cy={y} r="22" fill="transparent" />
                {!seen && <circle cx={x} cy={y} r="15.5" fill="none" stroke="rgb(var(--c-orange) / 0.55)" strokeWidth="1.6" className="animate-pulse-dot" />}
                <circle cx={x} cy={y} r="11.5" fill={seen ? 'rgb(var(--c-success))' : orange} stroke={solid} strokeWidth={seen ? 1.6 : 0} />
                <text x={x} y={y + 4.3} textAnchor="middle" fontSize="12.5" fontWeight="700" fill={seen ? solid : 'rgb(var(--c-onaccent))'}>
                  {i + 1}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="space-y-4 border-b border-line bg-surface px-4 pb-5 pt-4">
        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <p className="tnum text-body font-semibold text-ink">{t('lesson.circuit.explored', { n: lab.explored.length, total: CIRCUIT_PARTS.length })}</p>
            {completed && (
              <Badge tone="success" icon={Check}>
                {t('common.status.lesson.completed')}
              </Badge>
            )}
          </div>
          <ProgressBar value={(done / CIRCUIT_GOALS) * 100} tone={done === CIRCUIT_GOALS ? 'success' : 'cyan'} label={t('lesson.circuit.progress')} />
          <ul className="mt-3 space-y-1.5">
            {[
              { ok: lab.explored.length === CIRCUIT_PARTS.length, text: t('lesson.circuit.goalExplore') },
              { ok: lab.closedOnce, text: t('lesson.circuit.goalClose') },
            ].map((g) => (
              <li key={g.text} className={cn('flex items-center gap-2 text-caption', g.ok ? 'font-medium text-success-ink' : 'text-ink2')}>
                {g.ok ? <CheckCircle2 size={16} aria-hidden /> : <Circle size={16} className="text-line2" aria-hidden />}
                {g.text}
              </li>
            ))}
          </ul>
        </div>

        <dl className="grid grid-cols-3 gap-2">
          {[
            { k: t('lesson.circuit.voltage'), v: `${VOLTS} V` },
            { k: t('lesson.circuit.resistance'), v: `${resistance} Ω` },
            { k: t('lesson.circuit.current'), v: `${amps} A`, on: closed },
          ].map((r) => (
            <div key={r.k} className={cn('min-w-0 rounded-ctl px-2.5 py-2', r.on ? 'bg-tint-cyan' : 'bg-sunken')}>
              <dt className="truncate text-micro font-semibold text-ink3">{r.k}</dt>
              <dd className={cn('tnum text-heading font-bold', r.on ? 'text-cyan-ink' : 'text-ink')}>
                <span dir="ltr">{r.v}</span>
              </dd>
            </div>
          ))}
        </dl>

        <div>
          <label htmlFor="circuit-r" className="flex items-center justify-between text-caption font-semibold text-ink2">
            {t('lesson.circuit.slider')}
            <span dir="ltr" className="tnum text-ink">
              {resistance} Ω
            </span>
          </label>
          <input
            id="circuit-r"
            type="range"
            dir="ltr"
            min={R_MIN}
            max={R_MAX}
            step={1}
            value={resistance}
            onChange={(e) => patch(lessonId, (p) => ({ ...p, resistance: Number(e.target.value) }))}
            aria-valuetext={`${resistance} Ω`}
            className="h-12 w-full cursor-pointer accent-cyan"
          />
          <p dir="ltr" className="tnum rounded-ctl bg-sunken px-3 py-2 text-center text-caption font-semibold text-ink">
            {closed ? `I = V ÷ R = ${VOLTS} V ÷ ${resistance} Ω = ${amps} A` : `I = V ÷ R = 0 A`}
          </p>
          <p className="mt-1.5 text-caption text-ink3">{t(closed ? 'lesson.circuit.closedHint' : 'lesson.circuit.openHint')}</p>
        </div>

        {closed && current > I_SAFE && (
          <Notice tone="warning" icon={TriangleAlert} title={t('lesson.circuit.highTitle')}>
            {t('lesson.circuit.highBody')}
          </Notice>
        )}

        <Button block variant={closed ? 'outline' : 'primary'} icon={Power} onClick={toggle}>
          {t(closed ? 'lesson.circuit.open' : 'lesson.circuit.close')}
        </Button>
      </div>

      <BottomSheet
        open={!!open}
        onClose={() => setOpen(null)}
        title={open ? t('lesson.circuit.partTitle', { n: openIdx + 1, name: t(`lesson.circuit.parts.${open}.name`) }) : undefined}
        subtitle={t('lesson.circuit.explored', { n: lab.explored.length, total: CIRCUIT_PARTS.length })}
        footer={
          nextPart ? (
            <Button block variant="tonal" iconEnd={ArrowRight} flipIcon onClick={() => explore(nextPart)}>
              {t('lesson.circuit.nextPart', { name: t(`lesson.circuit.parts.${nextPart}.name`) })}
            </Button>
          ) : (
            <Button block variant="tonal" onClick={() => setOpen(null)}>
              {t('common.done')}
            </Button>
          )
        }
      >
        {open && (
          <div className="space-y-3 pt-1">
            <p className="text-body text-ink">{t(`lesson.circuit.parts.${open}.body`)}</p>
            <Notice tone="info" title={t('lesson.circuit.tryIt')}>
              {t(`lesson.circuit.parts.${open}.try`)}
            </Notice>
            {(open === 'ammeter' || open === 'bulb' || open === 'switch') && (
              <p className="flex items-center justify-between gap-3 rounded-ctl bg-sunken px-3 py-2.5 text-caption">
                <span className="font-semibold text-ink2">{t(closed ? 'lesson.circuit.stateClosed' : 'lesson.circuit.stateOpen')}</span>
                <span dir="ltr" className="tnum font-bold text-ink">
                  I = {amps} A
                </span>
              </p>
            )}
          </div>
        )}
      </BottomSheet>
    </section>
  );
}
