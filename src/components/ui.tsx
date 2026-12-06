import { forwardRef, useId, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { AlertTriangle, Check, ChevronDown, ChevronRight, Inbox, Loader2, Lock, Search, X, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import { hash } from '@/lib/ids';
import { useT } from '@/i18n';
import type { AvatarRef, Tone } from '@/data/types';

/* ───────────── Icons ───────────── */

/** Chevron pointing to the "end" side of the layout (flips in RTL). Use for disclosure / navigation rows. */
export function ChevronEnd({ className, size = 18 }: { className?: string; size?: number }) {
  return <ChevronRight size={size} className={cn('text-ink4 rtl:-scale-x-100', className)} aria-hidden />;
}

export function Spinner({ size = 18, className }: { size?: number; className?: string }) {
  return <Loader2 size={size} className={cn('animate-spin', className)} aria-hidden />;
}

/* ───────────── Buttons ───────────── */

type ButtonVariant = 'primary' | 'secondary' | 'tonal' | 'outline' | 'ghost' | 'danger' | 'dangerTonal';
type ButtonSize = 'sm' | 'md' | 'lg';

const buttonVariants: Record<ButtonVariant, string> = {
  primary: 'bg-orange text-onaccent active:bg-orange-press',
  secondary: 'bg-navy text-white active:bg-navy-2',
  tonal: 'bg-tint-cyan text-cyan-ink active:bg-cyan/20',
  outline: 'border border-line2 bg-surface text-ink active:bg-sunken',
  ghost: 'text-cyan-ink active:bg-tint-cyan',
  danger: 'bg-danger text-white active:opacity-90',
  dangerTonal: 'bg-tint-red text-danger-ink active:opacity-80',
};
const buttonSizes: Record<ButtonSize, string> = {
  sm: 'h-10 px-3.5 text-caption',
  md: 'h-12 px-4 text-body',
  lg: 'h-13 px-5 text-body',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: LucideIcon;
  iconEnd?: LucideIcon;
  /** Mirror the trailing icon in RTL (arrows, chevrons). */
  flipIcon?: boolean;
  loading?: boolean;
  block?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', icon: Icon, iconEnd: IconEnd, flipIcon, loading, block, disabled, className, children, type = 'button', ...rest },
  ref,
) {
  const off = disabled || loading;
  return (
    <button
      ref={ref}
      type={type}
      disabled={off}
      aria-busy={loading || undefined}
      className={cn(
        'press inline-flex shrink-0 select-none items-center justify-center gap-2 rounded-ctl font-semibold',
        buttonSizes[size],
        off && !loading ? 'bg-line text-ink4 border-transparent' : buttonVariants[variant],
        loading && 'opacity-80',
        block && 'w-full',
        className,
      )}
      {...rest}
    >
      {loading ? <Spinner size={18} /> : Icon ? <Icon size={18} aria-hidden /> : null}
      {children != null && <span className="truncate">{children}</span>}
      {IconEnd && !loading ? <IconEnd size={18} aria-hidden className={cn(flipIcon && 'rtl:-scale-x-100')} /> : null}
    </button>
  );
});

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: LucideIcon;
  label: string;
  /** on = sits on the navy app bar. */
  tone?: 'default' | 'on' | 'accent' | 'danger';
  size?: number;
  flip?: boolean;
  active?: boolean;
  badge?: number;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { icon: Icon, label, tone = 'default', size = 22, flip, active, badge, className, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      aria-pressed={active}
      className={cn(
        'press relative inline-grid h-12 w-12 shrink-0 place-items-center rounded-full',
        tone === 'on' && 'text-white active:bg-white/10',
        tone === 'default' && (active ? 'text-orange-ink' : 'text-ink2 active:bg-sunken'),
        tone === 'accent' && 'text-cyan-ink active:bg-tint-cyan',
        tone === 'danger' && 'text-danger-ink active:bg-tint-red',
        rest.disabled && 'opacity-40',
        className,
      )}
      {...rest}
    >
      <Icon size={size} aria-hidden className={cn(flip && 'rtl:-scale-x-100')} fill={active ? 'currentColor' : 'none'} />
      {badge ? (
        <span className="tnum absolute end-1.5 top-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-orange px-1 text-micro font-bold text-onaccent">
          {badge > 99 ? '99+' : badge}
        </span>
      ) : null}
    </button>
  );
});

/* ───────────── Surfaces ───────────── */

export function Card({
  children,
  className,
  onClick,
  as,
  padded = true,
  ...rest
}: {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  as?: 'div' | 'section' | 'article';
  padded?: boolean;
} & Record<string, unknown>) {
  const cls = cn('rounded-card border border-line bg-surface', padded && 'p-4', className);
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cn(cls, 'press block w-full text-start active:bg-sunken')} {...rest}>
        {children}
      </button>
    );
  }
  const Tag = as ?? 'div';
  return (
    <Tag className={cls} {...rest}>
      {children}
    </Tag>
  );
}

export function Divider({ className }: { className?: string }) {
  return <div role="separator" className={cn('h-px bg-line', className)} />;
}

export function SectionHeader({
  title,
  action,
  onAction,
  count,
  className,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
  count?: number;
  className?: string;
}) {
  return (
    <div className={cn('flex min-h-[28px] items-center justify-between gap-3', className)}>
      <h2 className="overline flex items-center gap-2">
        {title}
        {count != null && <span className="tnum rounded-full bg-tint-slate px-1.5 py-px text-micro font-semibold normal-case text-ink2">{count}</span>}
      </h2>
      {action && (
        <button type="button" onClick={onAction} className="press -my-2 -me-2 inline-flex min-h-[44px] items-center gap-0.5 px-2 text-caption font-semibold text-cyan-ink">
          {action}
          <ChevronEnd size={16} className="text-cyan-ink" />
        </button>
      )}
    </div>
  );
}

/* ───────────── Status ───────────── */

export type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'brand' | 'blue' | 'navy';
const badgeTones: Record<BadgeTone, string> = {
  neutral: 'bg-tint-slate text-ink2',
  success: 'bg-tint-green text-success-ink',
  warning: 'bg-tint-amber text-warning-ink',
  danger: 'bg-tint-red text-danger-ink',
  info: 'bg-tint-cyan text-cyan-ink',
  brand: 'bg-tint-orange text-orange-ink',
  blue: 'bg-tint-blue text-cyan-ink',
  navy: 'bg-navy text-white',
};

export function Badge({
  children,
  tone = 'neutral',
  icon: Icon,
  dot,
  pulse,
  className,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  icon?: LucideIcon;
  dot?: boolean;
  pulse?: boolean;
  className?: string;
}) {
  return (
    <span className={cn('inline-flex h-6 shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 text-micro font-semibold', badgeTones[tone], className)}>
      {dot && <span className={cn('h-1.5 w-1.5 rounded-full bg-current', pulse && 'animate-pulse-dot')} />}
      {Icon && <Icon size={12} aria-hidden />}
      {children}
    </span>
  );
}

export function Chip({
  children,
  selected,
  onClick,
  icon: Icon,
  count,
}: {
  children: ReactNode;
  selected?: boolean;
  onClick?: () => void;
  icon?: LucideIcon;
  count?: number;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        'press relative inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-caption font-semibold after:absolute after:-inset-y-1.5 after:inset-x-0',
        selected ? 'border-navy bg-navy text-white' : 'border-line2 bg-surface text-ink2',
      )}
    >
      {Icon && <Icon size={15} aria-hidden />}
      {children}
      {count != null && <span className={cn('tnum text-micro', selected ? 'text-white/80' : 'text-ink3')}>{count}</span>}
    </button>
  );
}

/** Horizontal, scrollable row of chips that bleeds to the screen edges. */
export function ChipRow({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1.5', className)}>{children}</div>;
}

/* ───────────── Tabs ───────────── */

export interface TabItem<T extends string> {
  value: T;
  label: string;
  count?: number;
}

/** Underlined tabs for switching sections of a screen. Active = orange across the whole app. */
export function Tabs<T extends string>({
  items,
  value,
  onChange,
  className,
  scroll,
}: {
  items: TabItem<T>[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
  scroll?: boolean;
}) {
  return (
    <div role="tablist" className={cn('flex border-b border-line bg-surface', scroll && 'no-scrollbar overflow-x-auto', className)}>
      {items.map((it) => {
        const on = it.value === value;
        return (
          <button
            key={it.value}
            role="tab"
            type="button"
            aria-selected={on}
            onClick={() => onChange(it.value)}
            className={cn(
              'relative inline-flex min-h-[48px] items-center justify-center gap-1.5 whitespace-nowrap px-3 text-caption font-semibold transition-colors',
              scroll ? 'shrink-0 px-4' : 'flex-1',
              on ? 'text-orange-ink' : 'text-ink3',
            )}
          >
            {it.label}
            {it.count != null && it.count > 0 && (
              <span className={cn('tnum rounded-full px-1.5 py-px text-micro', on ? 'bg-tint-orange' : 'bg-tint-slate text-ink2')}>{it.count}</span>
            )}
            <span className={cn('absolute inset-x-3 bottom-0 h-0.5 rounded-full transition-opacity', on ? 'bg-orange opacity-100' : 'opacity-0')} />
          </button>
        );
      })}
    </div>
  );
}

/** Compact two-to-four option switch (Week / Month, All / Unread). */
export function Segmented<T extends string>({
  items,
  value,
  onChange,
  className,
}: {
  items: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div role="radiogroup" className={cn('inline-flex rounded-ctl bg-sunken p-1', className)}>
      {items.map((it) => {
        const on = it.value === value;
        return (
          <button
            key={it.value}
            role="radio"
            type="button"
            aria-checked={on}
            onClick={() => onChange(it.value)}
            className={cn(
              'relative min-h-[36px] flex-1 whitespace-nowrap rounded-[6px] px-3 text-caption font-semibold transition-colors after:absolute after:-inset-y-1.5 after:inset-x-0',
              on ? 'bg-surface text-ink shadow-[0_1px_2px_rgb(15_23_42/0.12)]' : 'text-ink3',
            )}
          >
            {it.label}
          </button>
        );
      })}
    </div>
  );
}

/* ───────────── Progress ───────────── */

export function ProgressBar({
  value,
  tone = 'cyan',
  className,
  label,
  thick,
}: {
  value: number;
  tone?: 'cyan' | 'orange' | 'success' | 'danger';
  className?: string;
  label?: string;
  thick?: boolean;
}) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(v)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={cn('w-full overflow-hidden rounded-full bg-line', thick ? 'h-2' : 'h-1.5', className)}
    >
      <div
        className={cn(
          'h-full rounded-full transition-[width] duration-500 ease-out',
          tone === 'cyan' && 'bg-cyan',
          tone === 'orange' && 'bg-orange',
          tone === 'success' && 'bg-success',
          tone === 'danger' && 'bg-danger',
        )}
        style={{ width: `${v}%` }}
      />
    </div>
  );
}

export function StatRing({
  value,
  size = 48,
  stroke = 4,
  tone = 'cyan',
  children,
  label,
}: {
  value: number;
  size?: number;
  stroke?: number;
  tone?: 'cyan' | 'orange' | 'success';
  children?: ReactNode;
  label?: string;
}) {
  const v = Math.max(0, Math.min(100, value));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={label ?? `${Math.round(v)}%`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-line" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v / 100)}
          className={cn('transition-[stroke-dashoffset] duration-700 ease-out', tone === 'cyan' && 'stroke-cyan', tone === 'orange' && 'stroke-orange', tone === 'success' && 'stroke-success')}
        />
      </svg>
      <div className="tnum absolute inset-0 grid place-items-center text-micro font-bold text-ink">{children ?? `${Math.round(v)}%`}</div>
    </div>
  );
}

/* ───────────── Avatar ───────────── */

const avatarTones: Record<Tone, string> = {
  navy: 'bg-navy text-white',
  cyan: 'bg-tint-cyan text-cyan-ink',
  orange: 'bg-tint-orange text-orange-ink',
  slate: 'bg-tint-slate text-ink2',
  green: 'bg-tint-green text-success-ink',
};
const toneList: Tone[] = ['navy', 'cyan', 'orange', 'slate', 'green'];

export function initials(name: string): string {
  const parts = name
    .replace(/^(Mr\.|Ms\.|Mrs\.|Dr\.|أ\.|د\.)\s*/u, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const letters = parts.slice(0, 2).map((p) => Array.from(p)[0] ?? '');
  // U+200C keeps Arabic initials from joining into one glyph.
  return letters.join('‌').toUpperCase();
}

export function Avatar({
  name,
  tone,
  size = 40,
  src,
  avatar,
  className,
  ring,
}: {
  name: string;
  tone?: Tone;
  size?: number;
  src?: string;
  avatar?: AvatarRef;
  className?: string;
  ring?: boolean;
}) {
  const image = src ?? (avatar?.kind === 'upload' ? avatar.dataUrl : undefined);
  const presetTone = avatar?.kind === 'preset' ? (avatar.preset as Tone) : undefined;
  const t = tone ?? presetTone ?? toneList[hash(name) % toneList.length];
  return (
    <span
      className={cn('inline-grid shrink-0 select-none place-items-center overflow-hidden rounded-full font-semibold', avatarTones[t], ring && 'ring-2 ring-surface', className)}
      style={{ width: size, height: size, fontSize: Math.max(11, Math.round(size * 0.36)) }}
      aria-hidden
    >
      {image ? <img src={image} alt="" className="h-full w-full object-cover" /> : initials(name)}
    </span>
  );
}

/* ───────────── Lists ───────────── */

export function IconTile({ icon: Icon, tone = 'slate', size = 40 }: { icon: LucideIcon; tone?: 'slate' | 'cyan' | 'orange' | 'green' | 'red' | 'amber' | 'navy' | 'blue'; size?: number }) {
  const tones = {
    slate: 'bg-tint-slate text-ink2',
    cyan: 'bg-tint-cyan text-cyan-ink',
    orange: 'bg-tint-orange text-orange-ink',
    green: 'bg-tint-green text-success-ink',
    red: 'bg-tint-red text-danger-ink',
    amber: 'bg-tint-amber text-warning-ink',
    blue: 'bg-tint-blue text-cyan-ink',
    navy: 'bg-navy text-white',
  } as const;
  return (
    <span className={cn('inline-grid shrink-0 place-items-center rounded-ctl', tones[tone])} style={{ width: size, height: size }}>
      <Icon size={Math.round(size * 0.5)} aria-hidden />
    </span>
  );
}

export function ListRow({
  leading,
  title,
  subtitle,
  meta,
  trailing,
  chevron,
  onClick,
  className,
  unread,
  destructive,
  titleClassName,
}: {
  leading?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  /** Small text shown at the end of the title line (time, score). */
  meta?: ReactNode;
  trailing?: ReactNode;
  chevron?: boolean;
  onClick?: () => void;
  className?: string;
  unread?: boolean;
  destructive?: boolean;
  titleClassName?: string;
}) {
  const body = (
    <>
      {leading}
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <span className={cn('auto-dir min-w-0 flex-1 truncate text-body', unread ? 'font-semibold' : 'font-medium', destructive ? 'text-danger-ink' : 'text-ink', titleClassName)}>{title}</span>
          {meta != null && <span className="tnum shrink-0 text-caption text-ink3">{meta}</span>}
        </span>
        {subtitle != null && <span className="auto-dir mt-0.5 line-clamp-2 text-caption text-ink3">{subtitle}</span>}
      </span>
      {trailing}
      {unread && <span className="h-2 w-2 shrink-0 rounded-full bg-orange" aria-hidden />}
      {chevron && <ChevronEnd />}
    </>
  );
  const cls = cn('flex min-h-[56px] w-full items-center gap-3 px-4 py-3 text-start', className);
  return onClick ? (
    <button type="button" onClick={onClick} className={cn(cls, 'press active:bg-sunken')}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/** A bordered group of rows separated by hairlines (settings, grouped lists). */
export function ListGroup({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('divide-y divide-line overflow-hidden rounded-card border border-line bg-surface', className)}>{children}</div>;
}

export function KeyValue({ label, value, className }: { label: string; value: ReactNode; className?: string }) {
  return (
    <div className={cn('flex items-start justify-between gap-4 px-4 py-3', className)}>
      <span className="text-caption text-ink3">{label}</span>
      <span className="auto-dir min-w-0 text-end text-body font-medium text-ink">{value}</span>
    </div>
  );
}

/* ───────────── Form controls ───────────── */

export function Field({ label, hint, error, children, htmlFor, optional }: { label?: string; hint?: string; error?: string; children: ReactNode; htmlFor?: string; optional?: string }) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={htmlFor} className="flex items-center justify-between text-caption font-semibold text-ink2">
          {label}
          {optional && <span className="font-normal text-ink3">{optional}</span>}
        </label>
      )}
      {children}
      {error ? (
        <p role="alert" className="flex items-center gap-1 text-caption text-danger-ink">
          <AlertTriangle size={13} aria-hidden />
          {error}
        </p>
      ) : hint ? (
        <p className="text-caption text-ink3">{hint}</p>
      ) : null}
    </div>
  );
}

const controlBase =
  'w-full rounded-ctl border bg-surface px-3.5 text-body text-ink transition-colors placeholder:text-ink4 focus:border-cyan focus:outline-none focus:ring-2 focus:ring-cyan/25 disabled:bg-sunken disabled:text-ink3';

export interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  optional?: string;
  icon?: LucideIcon;
  trailing?: ReactNode;
  locked?: boolean;
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField({ label, hint, error, optional, icon: Icon, trailing, locked, className, id, ...rest }, ref) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <Field label={label} hint={hint} error={error} htmlFor={fid} optional={optional}>
      <div className="relative">
        {Icon && <Icon size={18} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-ink4" aria-hidden />}
        <input
          ref={ref}
          id={fid}
          disabled={locked || rest.disabled}
          aria-invalid={!!error}
          className={cn(controlBase, 'h-12', Icon && 'ps-11', (trailing || locked) && 'pe-12', error ? 'border-danger' : 'border-line2', className)}
          {...rest}
        />
        {locked ? <Lock size={16} className="absolute end-3.5 top-1/2 -translate-y-1/2 text-ink4" aria-hidden /> : trailing ? <div className="absolute end-0 top-0 grid h-12 w-12 place-items-center">{trailing}</div> : null}
      </div>
    </Field>
  );
});

export interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
  optional?: string;
}
export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(function TextArea({ label, hint, error, optional, className, id, rows = 4, ...rest }, ref) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <Field label={label} hint={hint} error={error} htmlFor={fid} optional={optional}>
      <textarea ref={ref} id={fid} rows={rows} aria-invalid={!!error} className={cn(controlBase, 'auto-dir resize-none py-3 leading-relaxed', error ? 'border-danger' : 'border-line2', className)} {...rest} />
    </Field>
  );
});

export interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
  error?: string;
  options: { value: string; label: string }[];
}
export const SelectField = forwardRef<HTMLSelectElement, SelectFieldProps>(function SelectField({ label, hint, error, options, className, id, ...rest }, ref) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <Field label={label} hint={hint} error={error} htmlFor={fid}>
      <div className="relative">
        <select ref={ref} id={fid} className={cn(controlBase, 'h-12 appearance-none pe-10', error ? 'border-danger' : 'border-line2', className)} {...rest}>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown size={18} className="pointer-events-none absolute end-3.5 top-1/2 -translate-y-1/2 text-ink3" aria-hidden />
      </div>
    </Field>
  );
});

export function SearchField({
  value,
  onChange,
  placeholder,
  autoFocus,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
  className?: string;
}) {
  const t = useT();
  return (
    <div className={cn('relative', className)}>
      <Search size={18} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-ink4" aria-hidden />
      <input
        type="search"
        enterKeyHint="search"
        value={value}
        autoFocus={autoFocus}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? t('common.search')}
        aria-label={placeholder ?? t('common.search')}
        className={cn(controlBase, 'h-12 border-line2 ps-11 pe-11 [&::-webkit-search-cancel-button]:hidden')}
      />
      {value && (
        <button type="button" onClick={() => onChange('')} aria-label={t('common.clear')} className="absolute end-0 top-0 grid h-12 w-12 place-items-center text-ink3">
          <X size={18} aria-hidden />
        </button>
      )}
    </div>
  );
}

export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn('relative h-7 w-12 shrink-0 rounded-full transition-colors after:absolute after:-inset-2.5', checked ? 'bg-cyan' : 'bg-line2', disabled && 'opacity-50')}
    >
      <span className={cn('absolute top-0.5 h-6 w-6 rounded-full bg-white shadow-[0_1px_3px_rgb(15_23_42/0.3)] transition-all', checked ? 'start-[22px]' : 'start-0.5')} />
    </button>
  );
}

export function Checkbox({ checked, onChange, children, disabled }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode; disabled?: boolean }) {
  return (
    <label className={cn('flex min-h-[48px] cursor-pointer items-center gap-3', disabled && 'opacity-50')}>
      <input type="checkbox" className="peer sr-only" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span className={cn('grid h-5 w-5 shrink-0 place-items-center rounded-[5px] border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-cyan/40', checked ? 'border-navy bg-navy text-white' : 'border-line2 bg-surface')}>
        {checked && <Check size={14} strokeWidth={3} aria-hidden />}
      </span>
      <span className="text-body text-ink">{children}</span>
    </label>
  );
}

/* ───────────── Screen states ───────────── */

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton', className)} aria-hidden />;
}

export function SkeletonList({ rows = 5, avatar = true }: { rows?: number; avatar?: boolean }) {
  return (
    <div className="space-y-3" aria-busy="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-card border border-line bg-surface p-4">
          {avatar && <Skeleton className="h-10 w-10" />}
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-3/5" />
            <Skeleton className="h-3 w-2/5" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonCards({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-3" aria-busy="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="space-y-3 rounded-card border border-line bg-surface p-4">
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-3 w-4/5" />
          <Skeleton className="h-2 w-full" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonDetail() {
  return (
    <div className="space-y-4" aria-busy="true">
      <Skeleton className="h-40 w-full rounded-card" />
      <Skeleton className="h-5 w-2/3" />
      <Skeleton className="h-3.5 w-full" />
      <Skeleton className="h-3.5 w-5/6" />
      <SkeletonList rows={3} />
    </div>
  );
}

function StateBlock({ icon: Icon, tone, title, body, action }: { icon: LucideIcon; tone: string; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-[320px] flex-col items-center px-4 py-12 text-center animate-fade-in">
      <span className={cn('mb-4 grid h-14 w-14 place-items-center rounded-full', tone)}>
        <Icon size={26} strokeWidth={1.75} aria-hidden />
      </span>
      <h3 className="text-heading font-bold text-ink">{title}</h3>
      {body && <p className="mt-1.5 text-caption text-ink3">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function EmptyState({
  icon = Inbox,
  title,
  body,
  actionLabel,
  onAction,
}: {
  icon?: LucideIcon;
  title: string;
  body?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <StateBlock
      icon={icon}
      tone="bg-tint-slate text-ink2"
      title={title}
      body={body}
      action={
        actionLabel ? (
          <Button variant="outline" size="sm" onClick={onAction}>
            {actionLabel}
          </Button>
        ) : undefined
      }
    />
  );
}

export function ErrorState({ title, body, onRetry }: { title?: string; body?: string; onRetry?: () => void }) {
  const t = useT();
  return (
    <StateBlock
      icon={AlertTriangle}
      tone="bg-tint-red text-danger-ink"
      title={title ?? t('common.errorTitle')}
      body={body ?? t('common.errorBody')}
      action={
        onRetry ? (
          <Button variant="outline" size="sm" onClick={onRetry}>
            {t('common.retry')}
          </Button>
        ) : undefined
      }
    />
  );
}

export function RestrictedState({ title, body, actionLabel, onAction }: { title?: string; body?: string; actionLabel?: string; onAction?: () => void }) {
  const t = useT();
  return (
    <StateBlock
      icon={Lock}
      tone="bg-tint-amber text-warning-ink"
      title={title ?? t('common.restrictedTitle')}
      body={body ?? t('common.restrictedBody')}
      action={
        actionLabel ? (
          <Button variant="outline" size="sm" onClick={onAction}>
            {actionLabel}
          </Button>
        ) : undefined
      }
    />
  );
}

/** Inline notice inside a screen (info, warning, success, danger). */
export function Notice({ tone = 'info', icon: Icon, title, children, action }: { tone?: 'info' | 'warning' | 'success' | 'danger' | 'brand'; icon?: LucideIcon; title?: string; children?: ReactNode; action?: ReactNode }) {
  const tones = {
    info: 'bg-tint-cyan text-cyan-ink',
    warning: 'bg-tint-amber text-warning-ink',
    success: 'bg-tint-green text-success-ink',
    danger: 'bg-tint-red text-danger-ink',
    brand: 'bg-tint-orange text-orange-ink',
  } as const;
  return (
    <div className={cn('flex items-start gap-3 rounded-card p-3.5', tones[tone])}>
      {Icon && <Icon size={18} className="mt-0.5" aria-hidden />}
      <div className="min-w-0 flex-1">
        {title && <p className="text-caption font-bold">{title}</p>}
        {children && <div className={cn('text-caption', title && 'mt-0.5 opacity-90')}>{children}</div>}
      </div>
      {action}
    </div>
  );
}
