import { useMemo, useState } from 'react';
import { Info, Lock } from 'lucide-react';
import { BottomSheet, Button, Chip, Notice, TextArea, cn, toast, useAction } from '@/components';
import type { ISO } from '@/data/types';
import { useFmt, useL, useT } from '@/i18n';
import { isSameDay } from '@/lib/time';
import { useDb } from '@/state/db';
import { useGuardian } from '../shared';
import { bookClinic, clinicSlots, useHealth } from './store';
import type { Contact, Symptom } from './types';

/** Who can see the record — said plainly wherever medical data is shown. */
export function PrivacyLine({ className }: { className?: string }) {
  const t = useT();
  const guardian = useGuardian();
  return (
    <p className={cn('flex items-start gap-2 text-caption text-ink3', className)}>
      <Lock size={14} className="mt-0.5 shrink-0" aria-hidden />
      <span className="min-w-0 flex-1">{t('health.privacy', { parent: guardian.name })}</span>
    </p>
  );
}

export interface ContactView {
  id: string;
  name: string;
  relation: string;
  phone: string;
  primary: boolean;
}

/** Emergency contacts, with the linked parent read from the learner's profile. */
export function useContacts(): ContactView[] {
  const L = useL();
  const contacts = useHealth((s) => s.record.contacts);
  const guardian = useDb((s) => s.learner.guardian);
  return contacts.map((c: Contact, i) =>
    c.guardian
      ? { id: c.id, name: L(guardian.name), relation: L(guardian.relation), phone: guardian.phone, primary: i === 0 }
      : { id: c.id, name: L(c.name), relation: L(c.relation), phone: c.phone ?? '', primary: i === 0 },
  );
}

/* ───────────── "I don't feel well" ───────────── */

const SYMPTOMS: Symptom[] = ['headache', 'stomach', 'dizzy', 'breathing', 'injury', 'other'];

export function FeelUnwellSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const guardian = useGuardian();
  const nurse = useHealth((s) => s.nurse);
  const appointments = useHealth((s) => s.appointments);
  const [symptom, setSymptom] = useState<Symptom | null>(null);
  const [slot, setSlot] = useState<ISO | null>(null);
  const [note, setNote] = useState('');

  // computed when the sheet opens, so the first slot is always a few minutes ahead
  const slots = useMemo(() => (open ? clinicSlots(appointments.map((a) => a.at)) : []), [open, appointments]);
  const chosen = slot && slots.includes(slot) ? slot : null;
  const today = slots.length > 0 && isSameDay(slots[0], new Date());

  const book = useAction(() => {
    if (symptom && chosen) bookClinic(chosen, symptom, note);
  });

  const submit = async () => {
    if (!symptom || !chosen) return;
    const when = fmt.when(chosen);
    await book.run();
    setSymptom(null);
    setSlot(null);
    setNote('');
    onClose();
    toast(t('health.unwell.booked', { when, parent: guardian.name }), { tone: 'success' });
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={t('health.unwell.title')}
      subtitle={L(nurse.name)}
      footer={
        <Button block disabled={!symptom || !chosen} loading={book.pending} onClick={submit}>
          {t('health.unwell.confirm')}
        </Button>
      }
    >
      <div className="space-y-5 pb-2">
        <Notice tone="info" icon={Info}>
          {t('health.unwell.urgent')}
        </Notice>

        <div>
          <p className="mb-2 text-caption font-semibold text-ink2">{t('health.unwell.what')}</p>
          <div className="flex flex-wrap gap-2">
            {SYMPTOMS.map((s) => (
              <Chip key={s} selected={symptom === s} onClick={() => setSymptom(s)}>
                {t(`health.symptom.${s}`)}
              </Chip>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-1 text-caption font-semibold text-ink2">{t('health.unwell.when')}</p>
          <p className="mb-2 text-caption text-ink3">{today ? t('health.unwell.today', { room: L(nurse.room) }) : t('health.unwell.closed')}</p>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={t('health.unwell.when')}>
            {slots.map((at) => {
              const on = at === chosen;
              return (
                <button
                  key={at}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setSlot(at)}
                  className={cn('press tnum min-h-[48px] rounded-ctl border px-2 text-caption font-semibold', on ? 'border-navy bg-navy text-white' : 'border-line2 bg-surface text-ink')}
                >
                  {fmt.time(at)}
                </button>
              );
            })}
          </div>
        </div>

        <TextArea label={t('health.unwell.note')} optional={t('common.optional')} rows={2} value={note} maxLength={160} onChange={(e) => setNote(e.target.value)} placeholder={t('health.unwell.notePlaceholder')} />
      </div>
    </BottomSheet>
  );
}

/* ───────────── Trend chart for measurements (centimetres, kilograms) ───────────── */

/** A small line chart for real units. Like the kit charts it reads left to right in both languages. */
export function TrendChart({ points, unit, height = 150 }: { points: { label: string; value: number }[]; unit: string; height?: number }) {
  const [active, setActive] = useState<number | null>(null);
  const W = 320;
  const H = height;
  const padX = 18;
  const padTop = 26;
  const padBottom = 10;
  const values = points.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const lo = min - span * 0.25;
  const hi = max + span * 0.25;
  const x = (i: number) => (points.length === 1 ? W / 2 : padX + (i / (points.length - 1)) * (W - padX * 2));
  const y = (v: number) => padTop + (1 - (v - lo) / (hi - lo)) * (H - padTop - padBottom);
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ');
  const sel = Math.min(active ?? points.length - 1, points.length - 1);
  const show = (v: number) => `${Number.isInteger(v) ? v : v.toFixed(1)} ${unit}`;

  return (
    <div dir="ltr" className="w-full select-none">
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full overflow-visible">
        {[0, 0.5, 1].map((g) => (
          <line key={g} x1={padX} x2={W - padX} y1={padTop + g * (H - padTop - padBottom)} y2={padTop + g * (H - padTop - padBottom)} stroke="rgb(var(--c-line))" strokeDasharray={g === 1 ? undefined : '3 4'} />
        ))}
        {points.length > 1 && <path d={path} fill="none" stroke="rgb(var(--c-cyan))" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />}
        {points.map((p, i) => (
          <g key={i} onClick={() => setActive(i)} className="cursor-pointer">
            <circle cx={x(i)} cy={y(p.value)} r="16" fill="transparent" />
            <circle cx={x(i)} cy={y(p.value)} r={sel === i ? 5 : 3.5} fill={sel === i ? 'rgb(var(--c-orange))' : 'rgb(var(--c-surface))'} stroke={sel === i ? 'rgb(var(--c-orange))' : 'rgb(var(--c-cyan))'} strokeWidth="2">
              <title>{`${p.label}: ${show(p.value)}`}</title>
            </circle>
            {sel === i && (
              <text x={Math.max(34, Math.min(W - 34, x(i)))} y={Math.max(12, y(p.value) - 11)} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="rgb(var(--c-ink))" className="tnum">
                {show(p.value)}
              </text>
            )}
          </g>
        ))}
      </svg>
      {points[sel] && <p className="auto-dir mt-1 truncate text-center text-micro font-medium text-ink3">{points[sel].label}</p>}
    </div>
  );
}
