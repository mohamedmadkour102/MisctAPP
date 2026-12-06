import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Bell, BookOpen, CalendarDays, ChartColumn, House, UserRound, UsersRound, WifiOff, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useL, useT } from '@/i18n';
import { useDemo, type ForcedState } from '@/state/demo';
import { useDb } from '@/state/db';
import { useCommunityUnread } from '@/features/community/store';
import { Avatar, EmptyState, ErrorState, IconButton, RestrictedState, SkeletonList } from './ui';
import { toast } from './overlays';

/* ───────────── Brand ───────────── */

export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden>
      <rect width="32" height="32" rx="8" fill="rgb(255 255 255 / 0.1)" />
      <path d="M8 22V10l8 7 8-7v12" fill="none" stroke="rgb(var(--c-orange))" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ onDark = true }: { onDark?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2" dir="ltr">
      <LogoMark />
      <span className={cn('text-heading font-extrabold tracking-[0.14em]', onDark ? 'text-white' : 'text-ink')}>MISCT</span>
    </span>
  );
}

/* ───────────── Screen scaffold ───────────── */

const scrollMemory = new Map<string, number>();

/**
 * One screen = optional app bar + scrolling body + optional sticky footer.
 * The scroll position is remembered per history entry, so "back" returns to where the learner was.
 */
export function Screen({
  bar,
  footer,
  children,
  padded = true,
  className,
  bodyClassName,
  tone = 'app',
}: {
  bar?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  /** Adds the standard 16px gutters and section spacing. Turn off for full-bleed layouts. */
  padded?: boolean;
  className?: string;
  bodyClassName?: string;
  tone?: 'app' | 'surface';
}) {
  const { key } = useLocation();
  const body = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = body.current;
    if (!el) return;
    el.scrollTop = scrollMemory.get(key) ?? 0;
    return () => {
      scrollMemory.set(key, el.scrollTop);
    };
  }, [key]);

  return (
    <div className={cn('flex h-full min-h-0 flex-col animate-page-in', tone === 'app' ? 'bg-app' : 'bg-surface', className)}>
      {bar}
      <main ref={body} className={cn('min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain', bodyClassName)}>
        {padded ? <div className="space-y-6 px-4 pb-8 pt-4">{children}</div> : children}
      </main>
      {footer}
    </div>
  );
}

/** Sticky action area at the bottom of a screen (primary button, composer). */
export function StickyFooter({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('shrink-0 border-t border-line bg-surface pb-safe', className)}>
      <div className="px-4 py-3">{children}</div>
    </div>
  );
}

/* ───────────── App bars ───────────── */

/** Top-level bar on the five tab roots: navy, brand or tab title, notifications and profile. */
export function BrandBar({ title, actions }: { title?: string; actions?: ReactNode }) {
  const t = useT();
  const L = useL();
  const navigate = useNavigate();
  const learner = useDb((s) => s.learner);
  const unread = useDb((s) => s.notifications.reduce((n, x) => n + (x.read ? 0 : 1), 0));
  const communityUnread = useCommunityUnread();
  return (
    <header className="shrink-0 bg-bar pt-safe text-white">
      <div className="flex h-14 items-center gap-2 ps-4 pe-1.5">
        <div className="min-w-0 flex-1">{title ? <h1 className="truncate text-title font-bold">{title}</h1> : <Logo />}</div>
        {actions}
        <IconButton icon={UsersRound} tone="on" label={t('common.community')} badge={communityUnread} onClick={() => navigate('/community')} className="-me-1.5" />
        <IconButton icon={Bell} tone="on" label={t('common.notifications')} badge={unread} onClick={() => navigate('/notifications')} className="-me-1" />
        <button type="button" aria-label={t('common.profile')} onClick={() => navigate('/account/profile')} className="press grid h-12 w-11 place-items-center rounded-full">
          <Avatar name={L(learner.name)} avatar={learner.avatar} size={32} tone={learner.avatar.kind === 'preset' ? undefined : 'orange'} />
        </button>
      </div>
    </header>
  );
}

/** Bar for pushed screens: back, title, contextual actions. */
export function NavBar({
  title,
  subtitle,
  actions,
  onBack,
  fallback = '/home',
  tone = 'surface',
  border = true,
  close,
}: {
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
  onBack?: () => void;
  /** Where "back" goes when the screen was opened directly (deep link, refresh). */
  fallback?: string;
  tone?: 'surface' | 'navy' | 'transparent';
  border?: boolean;
  /** Render a close (X) affordance instead of a back arrow — for modal flows. */
  close?: LucideIcon;
}) {
  const t = useT();
  const goBack = useBack(fallback);
  const on = tone === 'navy';
  return (
    <header className={cn('shrink-0 pt-safe', tone === 'surface' && 'bg-surface', on && 'bg-bar text-white', tone === 'surface' && border && 'border-b border-line')}>
      <div className="flex h-14 items-center gap-1 px-1">
        <IconButton icon={close ?? ArrowLeft} flip={!close} tone={on ? 'on' : 'default'} label={close ? t('common.close') : t('common.back')} onClick={onBack ?? goBack} />
        <div className="min-w-0 flex-1">
          {title && <h1 className={cn('auto-dir truncate text-heading font-bold', on ? 'text-white' : 'text-ink')}>{title}</h1>}
          {subtitle && <p className={cn('auto-dir truncate text-caption', on ? 'text-white/70' : 'text-ink3')}>{subtitle}</p>}
        </div>
        {actions}
      </div>
    </header>
  );
}

/** navigate(-1) when there is in-app history, otherwise go to a sensible parent. */
export function useBack(fallback = '/home') {
  const navigate = useNavigate();
  const location = useLocation();
  return useCallback(() => {
    if (location.key !== 'default' && window.history.length > 1) navigate(-1);
    else navigate(fallback, { replace: true });
  }, [navigate, location.key, fallback]);
}

/* ───────────── Bottom navigation ───────────── */

const tabs: { to: string; key: string; icon: LucideIcon; match: RegExp }[] = [
  { to: '/home', key: 'home', icon: House, match: /^\/home/ },
  { to: '/learning', key: 'learning', icon: BookOpen, match: /^\/learning/ },
  { to: '/calendar', key: 'calendar', icon: CalendarDays, match: /^\/calendar/ },
  { to: '/progress', key: 'progress', icon: ChartColumn, match: /^\/progress/ },
  { to: '/account', key: 'account', icon: UserRound, match: /^\/account/ },
];

export function TabBar() {
  const t = useT();
  const { pathname } = useLocation();
  return (
    <nav className="shrink-0 border-t border-line bg-surface pb-safe" aria-label={t('common.mainNav')}>
      <ul className="mx-auto flex h-[60px] max-w-[520px] items-stretch">
        {tabs.map(({ to, key, icon: Icon, match }) => {
          const on = match.test(pathname);
          return (
            <li key={key} className="flex-1">
              <NavLink to={to} aria-current={on ? 'page' : undefined} className="press flex h-full flex-col items-center justify-center gap-0.5">
                <span className={cn('grid h-7 w-14 place-items-center rounded-full transition-colors', on ? 'bg-tint-orange text-orange-ink' : 'text-ink3')}>
                  <Icon size={21} strokeWidth={on ? 2.3 : 1.8} aria-hidden />
                </span>
                <span className={cn('text-micro', on ? 'font-bold text-orange-ink' : 'font-medium text-ink3')}>{t(`common.tabs.${key}`)}</span>
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/* ───────────── Offline banner ───────────── */

export function OfflineBanner() {
  const t = useT();
  return (
    <div role="status" className="flex shrink-0 items-center justify-center gap-2 bg-ink px-4 py-1.5 text-micro font-semibold text-surface">
      <WifiOff size={13} aria-hidden />
      {t('common.offlineBanner')}
    </div>
  );
}

/* ───────────── Screen state handling ───────────── */

export type ScreenState = 'ready' | 'loading' | 'empty' | 'error' | 'restricted';

const visited = new Set<string>();

/**
 * Simulates the first network load of a screen (skeleton for ~450 ms, once per session per key)
 * and applies the state forced from the presentation control panel.
 *
 *   const s = useScreenState('learning.courses');
 *   <StateSwitch {...s} skeleton={<SkeletonCards />} empty={<EmptyState … />}>{content}</StateSwitch>
 */
export function useScreenState(key: string): { state: ScreenState; retry: () => void } {
  const forced = useDemo((s) => s.forced);
  const [phase, setPhase] = useState<'loading' | 'ready'>(visited.has(key) ? 'ready' : 'loading');
  const [dismissed, setDismissed] = useState<ForcedState | null>(null);

  useEffect(() => {
    if (phase !== 'loading') return;
    const id = window.setTimeout(() => {
      visited.add(key);
      setPhase('ready');
    }, 420);
    return () => window.clearTimeout(id);
  }, [phase, key]);

  useEffect(() => setDismissed(null), [forced]);

  const retry = useCallback(() => {
    setDismissed(forced);
    setPhase('loading');
  }, [forced]);

  let state: ScreenState = phase;
  if (forced === 'loading') state = 'loading';
  else if (forced !== dismissed && (forced === 'error' || forced === 'empty' || forced === 'restricted')) state = forced;
  return { state, retry };
}

export function StateSwitch({
  state,
  retry,
  skeleton,
  empty,
  restricted,
  children,
}: {
  state: ScreenState;
  retry?: () => void;
  skeleton?: ReactNode;
  /** Shown when the control panel forces the empty state; screens still handle their own real empty data. */
  empty?: ReactNode;
  restricted?: ReactNode;
  children: ReactNode;
}) {
  const t = useT();
  if (state === 'loading') return <>{skeleton ?? <SkeletonList />}</>;
  if (state === 'error') return <ErrorState onRetry={retry} />;
  if (state === 'empty') return <>{empty ?? <EmptyState title={t('common.emptyTitle')} body={t('common.emptyBody')} />}</>;
  if (state === 'restricted') return <>{restricted ?? <RestrictedState />}</>;
  return <>{children}</>;
}

/* ───────────── Simulated mutations ───────────── */

/**
 * Wraps a mutation with network-like latency, a pending flag and outcome toasts.
 * Mutations fail while the control panel forces "offline" or "error" — exactly like the real app would.
 *
 *   const submit = useAction(() => services.assignments.submit(id, draft), { success: t('tasks.submitted') });
 *   <Button loading={submit.pending} onClick={() => submit.run()}>…</Button>
 */
export function useAction<A extends unknown[], R>(
  fn: (...args: A) => R | Promise<R>,
  opts: { success?: string; delay?: number; /** allow while offline (queued locally, e.g. notes) */ offlineOk?: boolean } = {},
): { run: (...args: A) => Promise<R | undefined>; pending: boolean } {
  const t = useT();
  const [pending, setPending] = useState(false);
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
    },
    [],
  );
  const fnRef = useRef(fn);
  fnRef.current = fn;

  const run = useCallback(
    async (...args: A) => {
      const forced = useDemo.getState().forced;
      setPending(true);
      await new Promise((r) => window.setTimeout(r, opts.delay ?? 520));
      try {
        if (forced === 'offline' && !opts.offlineOk) {
          toast(t('common.offlineAction'), { tone: 'offline' });
          return undefined;
        }
        if (forced === 'error') {
          toast(t('common.actionFailed'), { tone: 'danger' });
          return undefined;
        }
        const result = await fnRef.current(...args);
        if (opts.success) toast(opts.success, { tone: 'success' });
        return result;
      } finally {
        if (alive.current) setPending(false);
      }
    },
    [opts.delay, opts.offlineOk, opts.success, t],
  );

  return { run, pending };
}
