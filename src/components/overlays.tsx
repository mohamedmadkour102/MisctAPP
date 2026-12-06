import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { create } from 'zustand';
import { AlertTriangle, CheckCircle2, Info, WifiOff, X, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useT } from '@/i18n';
import { Button, IconButton } from './ui';

/* ───────────── Portal root ───────────── */

function overlayRoot(): HTMLElement {
  let el = document.getElementById('overlays');
  if (!el) {
    el = document.createElement('div');
    el.id = 'overlays';
    document.body.appendChild(el);
  }
  return el;
}

function useEscape(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
}

/* ───────────── Bottom sheet ───────────── */

export function BottomSheet({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  /** Take the full height (long forms, conversations). */
  tall,
  padded = true,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  tall?: boolean;
  padded?: boolean;
}) {
  const t = useT();
  const panel = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; dy: number } | null>(null);
  useEscape(open, onClose);

  useEffect(() => {
    if (open) panel.current?.focus();
  }, [open]);

  if (!open) return null;

  const onPointerDown = (e: React.PointerEvent) => {
    drag.current = { y: e.clientY, dy: 0 };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current || !panel.current) return;
    drag.current.dy = Math.max(0, e.clientY - drag.current.y);
    panel.current.style.transform = `translateY(${drag.current.dy}px)`;
    panel.current.style.transition = 'none';
  };
  const onPointerUp = () => {
    if (!drag.current || !panel.current) return;
    const { dy } = drag.current;
    drag.current = null;
    panel.current.style.transition = 'transform .2s ease';
    panel.current.style.transform = '';
    if (dy > 90) onClose();
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="presentation">
      <div className="absolute inset-0 bg-scrim/50 animate-fade-in" onClick={onClose} aria-hidden />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={cn('relative flex w-full max-w-app flex-col rounded-t-sheet bg-surface shadow-float animate-sheet-in', tall ? 'h-[92%]' : 'max-h-[88%]')}
      >
        <div className="shrink-0 cursor-grab touch-none pt-2.5" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
          <div className="mx-auto h-1 w-9 rounded-full bg-line2" />
          {title ? (
            <div className="flex items-center gap-2 ps-4 pe-1 pt-1">
              <div className="min-w-0 flex-1 py-2">
                <h2 className="truncate text-heading font-bold text-ink">{title}</h2>
                {subtitle && <p className="truncate text-caption text-ink3">{subtitle}</p>}
              </div>
              <IconButton icon={X} label={t('common.close')} onClick={onClose} onPointerDown={(e) => e.stopPropagation()} />
            </div>
          ) : (
            <div className="h-3" />
          )}
        </div>
        <div className={cn('min-h-0 flex-1 overflow-y-auto overscroll-contain', padded && 'px-4 pb-4 pt-1', !footer && 'pb-safe')}>{children}</div>
        {footer && (
          <div className="shrink-0 border-t border-line pb-safe">
            <div className="px-4 py-3">{footer}</div>
          </div>
        )}
      </div>
    </div>,
    overlayRoot(),
  );
}

/* ───────────── Dialog ───────────── */

export function Dialog({
  open,
  onClose,
  title,
  body,
  icon: Icon,
  tone = 'default',
  confirmLabel,
  cancelLabel,
  onConfirm,
  loading,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  body?: ReactNode;
  icon?: LucideIcon;
  tone?: 'default' | 'danger' | 'success';
  confirmLabel?: string;
  /** Pass null to render a single-button dialog. */
  cancelLabel?: string | null;
  onConfirm?: () => void;
  loading?: boolean;
  children?: ReactNode;
}) {
  const t = useT();
  useEscape(open, onClose);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[60] grid place-items-center p-6" role="presentation">
      <div className="absolute inset-0 bg-scrim/50 animate-fade-in" onClick={onClose} aria-hidden />
      <div role="alertdialog" aria-modal="true" aria-label={title} className="relative w-full max-w-[340px] rounded-sheet bg-surface p-5 shadow-float animate-pop-in">
        {Icon && (
          <span
            className={cn(
              'mb-3 grid h-11 w-11 place-items-center rounded-full',
              tone === 'danger' && 'bg-tint-red text-danger-ink',
              tone === 'success' && 'bg-tint-green text-success-ink',
              tone === 'default' && 'bg-tint-cyan text-cyan-ink',
            )}
          >
            <Icon size={22} aria-hidden />
          </span>
        )}
        <h2 className="text-heading font-bold text-ink">{title}</h2>
        {body && <div className="mt-1.5 text-body text-ink2">{body}</div>}
        {children && <div className="mt-4">{children}</div>}
        <div className={cn('mt-5 grid gap-2.5', cancelLabel !== null && 'grid-cols-2')}>
          {cancelLabel !== null && (
            <Button variant="outline" block onClick={onClose} disabled={loading}>
              {cancelLabel ?? t('common.cancel')}
            </Button>
          )}
          <Button variant={tone === 'danger' ? 'danger' : 'primary'} block onClick={onConfirm ?? onClose} loading={loading}>
            {confirmLabel ?? t('common.confirm')}
          </Button>
        </div>
      </div>
    </div>,
    overlayRoot(),
  );
}

/* ───────────── Toasts (snackbars) ───────────── */

export type ToastTone = 'default' | 'success' | 'danger' | 'offline';
interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
  actionLabel?: string;
  onAction?: () => void;
}
const useToasts = create<{ items: ToastItem[] }>(() => ({ items: [] }));
let toastSeq = 1;

export function toast(message: string, opts: { tone?: ToastTone; actionLabel?: string; onAction?: () => void; duration?: number } = {}) {
  const id = toastSeq++;
  useToasts.setState((s) => ({ items: [...s.items.slice(-1), { id, message, tone: opts.tone ?? 'default', actionLabel: opts.actionLabel, onAction: opts.onAction }] }));
  window.setTimeout(() => useToasts.setState((s) => ({ items: s.items.filter((x) => x.id !== id) })), opts.duration ?? 3200);
}

const toastIcons: Record<ToastTone, LucideIcon> = { default: Info, success: CheckCircle2, danger: AlertTriangle, offline: WifiOff };

/** Rendered once by the app shell, above the tab bar. */
export function ToastHost({ bottomOffset = 16 }: { bottomOffset?: number }) {
  const items = useToasts((s) => s.items);
  if (!items.length) return null;
  return createPortal(
    <div className="pointer-events-none fixed inset-x-0 z-[70] flex flex-col items-center gap-2 px-4" style={{ bottom: `calc(${bottomOffset}px + env(safe-area-inset-bottom, 0px))` }} aria-live="polite">
      {items.map((it) => {
        const Icon = toastIcons[it.tone];
        return (
          <div key={it.id} role="status" className="pointer-events-auto flex w-full max-w-[420px] items-center gap-3 rounded-card bg-navy px-4 py-3 text-white shadow-float animate-pop-in">
            <Icon size={18} aria-hidden className={cn(it.tone === 'success' && 'text-success', it.tone === 'danger' && 'text-danger')} />
            <span className="min-w-0 flex-1 text-caption font-medium">{it.message}</span>
            {it.actionLabel && (
              <button
                type="button"
                className="shrink-0 text-caption font-bold text-orange"
                onClick={() => {
                  it.onAction?.();
                  useToasts.setState((s) => ({ items: s.items.filter((x) => x.id !== it.id) }));
                }}
              >
                {it.actionLabel}
              </button>
            )}
          </div>
        );
      })}
    </div>,
    overlayRoot(),
  );
}

/* ───────────── Simulated push notification banner ───────────── */

interface PushItem {
  id: number;
  title: string;
  body: string;
  onOpen?: () => void;
}
const usePush = create<{ item: PushItem | null }>(() => ({ item: null }));
let pushSeq = 1;

export function showPush(p: Omit<PushItem, 'id'>) {
  const id = pushSeq++;
  usePush.setState({ item: { ...p, id } });
  window.setTimeout(() => usePush.getState().item?.id === id && usePush.setState({ item: null }), 6000);
}

export function PushHost({ appName }: { appName: string }) {
  const item = usePush((s) => s.item);
  const t = useT();
  if (!item) return null;
  return createPortal(
    <div className="fixed inset-x-0 top-0 z-[80] flex justify-center px-3 pt-safe">
      <button
        type="button"
        onClick={() => {
          usePush.setState({ item: null });
          item.onOpen?.();
        }}
        className="mt-2 flex w-full max-w-[440px] items-start gap-3 rounded-sheet border border-line bg-surface p-3.5 text-start shadow-float animate-drop-in"
      >
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-ctl bg-navy">
          <svg viewBox="0 0 32 32" width="20" height="20" aria-hidden>
            <path d="M8 22V10l8 7 8-7v12" fill="none" stroke="rgb(var(--c-orange))" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center justify-between gap-2 text-micro font-semibold uppercase tracking-wide text-ink3">
            {appName}
            <span className="normal-case">{t('common.now')}</span>
          </span>
          <span className="auto-dir mt-0.5 block truncate text-body font-semibold text-ink">{item.title}</span>
          <span className="auto-dir line-clamp-2 text-caption text-ink2">{item.body}</span>
        </span>
      </button>
    </div>,
    overlayRoot(),
  );
}

/* ───────────── Small helper: confirm via state ───────────── */

export function useDisclosure(initial = false) {
  const [open, setOpen] = useState(initial);
  return { open, show: () => setOpen(true), hide: () => setOpen(false), toggle: () => setOpen((v) => !v), setOpen };
}
