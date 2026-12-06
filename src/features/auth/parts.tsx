import { useRef, type ReactNode } from 'react';
import { Languages } from 'lucide-react';
import { Logo, cn } from '@/components';
import { useLang, useT } from '@/i18n';
import { useSettings } from '@/state/settings';

/** Shared frame for signed-out screens: navy brand band, then the form on a surface sheet. */
export function AuthFrame({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: ReactNode; footer?: ReactNode }) {
  const t = useT();
  const lang = useLang();
  const set = useSettings((s) => s.set);
  return (
    <div className="flex h-full flex-col bg-bar animate-fade-in">
      <div className="shrink-0 pt-safe">
       <div className="flex items-center justify-between px-5 pb-7 pt-8">
        <Logo />
        <button
          type="button"
          onClick={() => set({ lang: lang === 'ar' ? 'en' : 'ar' })}
          className="press inline-flex h-10 items-center gap-2 rounded-full border border-white/25 px-3.5 text-caption font-semibold text-white"
          aria-label={t('auth.switchLanguage')}
        >
          <Languages size={16} aria-hidden />
          {lang === 'ar' ? 'English' : 'العربية'}
        </button>
       </div>
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto rounded-t-sheet bg-surface">
        <div className="flex-1 px-5 pb-6 pt-7">
          <h1 className="text-display font-bold text-ink">{title}</h1>
          {subtitle && <p className="mt-1.5 text-body text-ink2">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
        {footer && (
          <div className="shrink-0 pb-safe">
            <div className="px-5 pb-5 text-center">{footer}</div>
          </div>
        )}
      </div>
    </div>
  );
}

/** Six-box one-time-code input. Accepts paste and Arabic-Indic digits. */
export function CodeInput({ value, onChange, error, autoFocus, label }: { value: string; onChange: (v: string) => void; error?: boolean; autoFocus?: boolean; label: string }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const clean = (s: string) => s.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/\D/g, '');
  const setAt = (i: number, raw: string) => {
    const digits = clean(raw);
    if (!digits) return;
    const next = (value.slice(0, i) + digits + value.slice(i + digits.length)).slice(0, 6);
    onChange(next);
    refs.current[Math.min(5, i + digits.length)]?.focus();
  };
  return (
    <div dir="ltr" role="group" aria-label={label} className="flex justify-between gap-2">
      {Array.from({ length: 6 }, (_, i) => (
        <input
          key={i}
          ref={(el) => (refs.current[i] = el)}
          value={value[i] ?? ''}
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          autoFocus={autoFocus && i === 0}
          aria-label={`${label} ${i + 1}`}
          maxLength={6}
          onChange={(e) => setAt(i, e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Backspace') {
              e.preventDefault();
              if (value[i]) onChange(value.slice(0, i) + value.slice(i + 1));
              else if (i > 0) {
                onChange(value.slice(0, i - 1) + value.slice(i));
                refs.current[i - 1]?.focus();
              }
            }
            if (e.key === 'ArrowLeft') refs.current[i - 1]?.focus();
            if (e.key === 'ArrowRight') refs.current[i + 1]?.focus();
          }}
          onPaste={(e) => {
            e.preventDefault();
            setAt(0, e.clipboardData.getData('text'));
          }}
          className={cn(
            'tnum h-14 w-full min-w-0 rounded-ctl border bg-surface text-center text-title font-bold text-ink focus:border-cyan focus:outline-none focus:ring-2 focus:ring-cyan/25',
            error ? 'border-danger' : 'border-line2',
          )}
        />
      ))}
    </div>
  );
}
