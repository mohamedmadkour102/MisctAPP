import { BookOpen, Car, Clapperboard, Dumbbell, Laptop, Maximize2, UtensilsCrossed, type LucideIcon } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Avatar, BottomSheet } from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import { useDb } from '@/state/db';
import type { PerkCategory } from './types';

export const CATEGORY_META: Record<PerkCategory, { icon: LucideIcon; tone: 'blue' | 'amber' | 'green' | 'orange' | 'cyan' | 'slate' }> = {
  cinema: { icon: Clapperboard, tone: 'blue' },
  food: { icon: UtensilsCrossed, tone: 'amber' },
  books: { icon: BookOpen, tone: 'green' },
  sports: { icon: Dumbbell, tone: 'orange' },
  tech: { icon: Laptop, tone: 'cyan' },
  transport: { icon: Car, tone: 'slate' },
};

/** What the card says about the learner — all of it from the school record. */
export function useCardIdentity() {
  const L = useL();
  const fmt = useFmt();
  const learner = useDb((s) => s.learner);
  // The card runs to the end of the academic year ("2026 / 2027" → August 2027).
  const years = learner.academicYear.match(/\d{4}/g) ?? [];
  const endYear = Number(years[years.length - 1] ?? new Date().getFullYear());
  return {
    name: L(learner.name),
    avatar: learner.avatar,
    school: L(learner.school),
    cohort: L(learner.cohort),
    studentId: learner.studentId,
    validThrough: fmt.monthYear(new Date(endYear, 7, 31)),
    qr: `misct:student:${learner.studentId}`,
  };
}

/** The digital student card. The pattern is drawn here; the text stays real text so it scales and mirrors. */
export function StudentCard({ onOpen }: { onOpen: () => void }) {
  const t = useT();
  const id = useCardIdentity();
  return (
    <button type="button" onClick={onOpen} aria-label={t('perks.card.open')} className="press relative block w-full overflow-hidden rounded-sheet bg-navy p-4 text-start text-white">
      <svg viewBox="0 0 200 200" className="pointer-events-none absolute end-0 top-0 h-[200px] w-[200px] rtl:-scale-x-100" aria-hidden>
        {[44, 76, 108, 140, 172].map((r) => (
          <circle key={r} cx="190" cy="6" r={r} fill="none" stroke="rgb(255 255 255 / 0.07)" strokeWidth="1.5" />
        ))}
      </svg>
      <span className="pointer-events-none absolute inset-x-0 bottom-0 flex h-1.5" aria-hidden>
        <span className="w-2/3 bg-orange" />
        <span className="flex-1 bg-cyan" />
      </span>

      <div className="relative">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="auto-dir truncate text-caption font-bold">{id.school}</p>
            <p className="text-micro font-semibold text-white/65 ltr:uppercase ltr:tracking-[0.14em]">{t('perks.card.kind')}</p>
          </div>
          <Maximize2 size={16} className="mt-0.5 shrink-0 text-white/65" aria-hidden />
        </div>

        <div className="mt-5 flex items-center gap-3">
          <Avatar name={id.name} avatar={id.avatar} size={48} tone={id.avatar.kind === 'preset' ? undefined : 'orange'} ring />
          <div className="min-w-0 flex-1">
            <p className="auto-dir truncate text-heading font-bold">{id.name}</p>
            <p className="auto-dir truncate text-caption text-white/75">{id.cohort}</p>
          </div>
        </div>

        <div className="mt-5 flex items-end justify-between gap-3 pb-1">
          <dl className="flex min-w-0 flex-1 flex-wrap gap-x-5 gap-y-1.5">
            <div className="min-w-0">
              <dt className="text-micro text-white/65">{t('perks.card.id')}</dt>
              <dd className="truncate text-caption font-bold">
                <bdi dir="ltr" className="tnum">
                  {id.studentId}
                </bdi>
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-micro text-white/65">{t('perks.card.validThrough')}</dt>
              <dd className="tnum truncate text-caption font-bold">{id.validThrough}</dd>
            </div>
          </dl>
          <span className="shrink-0 rounded-ctl bg-white p-1.5">
            <QRCodeSVG value={id.qr} size={52} level="M" title={t('perks.card.qrLabel')} />
          </span>
        </div>
      </div>
    </button>
  );
}

/** The card's QR, large, for showing at a counter. */
export function CardSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const id = useCardIdentity();
  return (
    <BottomSheet open={open} onClose={onClose} title={t('perks.card.sheetTitle')} subtitle={id.school}>
      <div className="flex flex-col items-center gap-4 pb-4 pt-2 text-center">
        <span className="rounded-card bg-white p-4">
          <QRCodeSVG value={id.qr} size={208} level="M" title={t('perks.card.qrLabel')} />
        </span>
        <div>
          <p className="auto-dir text-heading font-bold text-ink">{id.name}</p>
          <p className="text-body font-semibold text-ink2">
            <bdi dir="ltr" className="tnum">
              {id.studentId}
            </bdi>
          </p>
          <p className="auto-dir mt-0.5 text-caption text-ink3">
            {id.cohort} · {t('perks.card.validLine', { date: id.validThrough })}
          </p>
        </div>
        <p className="max-w-[300px] text-caption text-ink3">{t('perks.card.sheetHint')}</p>
      </div>
    </BottomSheet>
  );
}
