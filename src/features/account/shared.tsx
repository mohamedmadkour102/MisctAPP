import { useCallback, type ReactNode } from 'react';
import { Check, type LucideIcon } from 'lucide-react';
import { Avatar, IconTile, ListGroup, SectionHeader, Switch, cn, toast } from '@/components';
import { useL, useT } from '@/i18n';
import { useDb } from '@/state/db';
import type { AvatarRef } from '@/data/types';

export type TileTone = 'slate' | 'cyan' | 'orange' | 'green' | 'red' | 'amber' | 'navy' | 'blue';

/** A titled group of rows with an optional explanatory footnote — the building block of every settings screen. */
export function Group({ title, count, footnote, children }: { title?: string; count?: number; footnote?: ReactNode; children: ReactNode }) {
  return (
    <section className="space-y-2">
      {title && <SectionHeader title={title} count={count} />}
      <ListGroup>{children}</ListGroup>
      {footnote && <p className="px-1 text-caption text-ink3">{footnote}</p>}
    </section>
  );
}

/** Same as Group, but its rows are mutually exclusive choices (ChoiceRow). */
export function ChoiceGroup({ title, footnote, children }: { title: string; footnote?: ReactNode; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <SectionHeader title={title} />
      <div role="radiogroup" aria-label={title}>
        <ListGroup>{children}</ListGroup>
      </div>
      {footnote && <p className="px-1 text-caption text-ink3">{footnote}</p>}
    </section>
  );
}

export function ChoiceRow({
  title,
  subtitle,
  selected,
  onSelect,
  leading,
  meta,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  selected: boolean;
  onSelect: () => void;
  leading?: ReactNode;
  /** Small value shown before the check mark (an example, a time). */
  meta?: ReactNode;
}) {
  return (
    <button type="button" role="radio" aria-checked={selected} onClick={onSelect} className="press flex min-h-[56px] w-full items-center gap-3 px-4 py-3 text-start active:bg-sunken">
      {leading}
      <span className="min-w-0 flex-1">
        <span className={cn('block text-body text-ink', selected ? 'font-semibold' : 'font-medium')}>{title}</span>
        {subtitle != null && <span className="mt-0.5 block text-caption text-ink3">{subtitle}</span>}
      </span>
      {meta != null && <span className="tnum shrink-0 text-caption text-ink3">{meta}</span>}
      <span className={cn('grid h-6 w-6 shrink-0 place-items-center rounded-full', selected ? 'bg-cyan text-onaccent' : 'border border-line2')}>
        {selected && <Check size={14} strokeWidth={3} aria-hidden />}
      </span>
    </button>
  );
}

export function ToggleRow({
  icon,
  tone = 'slate',
  title,
  subtitle,
  checked,
  onChange,
  disabled,
}: {
  icon?: LucideIcon;
  tone?: TileTone;
  title: string;
  subtitle?: ReactNode;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex min-h-[56px] items-center gap-3 px-4 py-3">
      {icon && <IconTile icon={icon} tone={tone} size={36} />}
      <span className="min-w-0 flex-1">
        <span className={cn('block text-body font-medium', disabled ? 'text-ink3' : 'text-ink')}>{title}</span>
        {subtitle != null && <span className="mt-0.5 block text-caption text-ink3">{subtitle}</span>}
      </span>
      <Switch checked={checked} onChange={onChange} label={title} disabled={disabled} />
    </div>
  );
}

/** Read-only label / value pair, stacked so long values (emails, school names) never collide with the label. */
export function InfoRow({ label, value, ltr, trailing }: { label: string; value: ReactNode; /** Latin identifiers: ids, emails, phone numbers. */ ltr?: boolean; trailing?: ReactNode }) {
  return (
    <div className="flex min-h-[56px] items-center gap-3 px-4 py-2.5">
      <span className="min-w-0 flex-1">
        <span className="block text-caption text-ink3">{label}</span>
        <span className="mt-0.5 block text-body font-medium text-ink">
          {ltr ? (
            <span dir="ltr" className="tnum inline-block max-w-full break-all">
              {value}
            </span>
          ) : (
            <span className="auto-dir block break-words">{value}</span>
          )}
        </span>
      </span>
      {trailing}
    </div>
  );
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const el = document.createElement('textarea');
      el.value = text;
      el.setAttribute('readonly', '');
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      const ok = document.execCommand('copy');
      el.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

/** Copies to the clipboard and tells the learner whether it worked. */
export function useCopy() {
  const t = useT();
  return useCallback(
    async (text: string, message?: string) => {
      const ok = await copyText(text);
      toast(ok ? message ?? t('common.copied') : t('account.copyFailed'), { tone: ok ? 'success' : 'danger' });
    },
    [t],
  );
}

/** The learner's avatar exactly as the app bar shows it (orange initials unless a style or photo is chosen). */
export function LearnerAvatar({ size = 40, avatar, name }: { size?: number; avatar?: AvatarRef; name?: string }) {
  const L = useL();
  const learner = useDb((s) => s.learner);
  const a = avatar ?? learner.avatar;
  return <Avatar name={name ?? L(learner.name)} avatar={a} tone={a.kind === 'preset' ? undefined : 'orange'} size={size} />;
}

/** Latin, left-to-right inline text inside an Arabic sentence (ids, numbers with symbols). */
export function Ltr({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <bdi dir="ltr" className={cn('tnum', className)}>
      {children}
    </bdi>
  );
}
