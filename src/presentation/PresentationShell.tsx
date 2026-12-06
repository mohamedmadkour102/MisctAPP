import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { BatteryFull, PanelRightClose, PanelRightOpen, Signal, Wifi } from 'lucide-react';
import { IconButton, LogoMark, PushHost, ToastHost, cn } from '@/components';
import { useT } from '@/i18n';
import { useDemo, type DevicePreview } from '@/state/demo';
import type { AnyShellCommand } from '@/state/sync';
import { ControlPanel } from './ControlPanel';

const devices: Record<DevicePreview, { w: number; h: number; phone: boolean } | null> = {
  m360: { w: 360, h: 760, phone: true },
  m390: { w: 390, h: 844, phone: true },
  m430: { w: 430, h: 932, phone: true },
  tablet: { w: 820, h: 1100, phone: false },
  browser: null,
};
const STATUS_BAR = 34;
const HOME_BAR = 18;

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 20_000);
    return () => window.clearInterval(id);
  }, []);
  return <span className="tnum">{`${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`}</span>;
}

/**
 * Desktop presentation mode: the learner app runs untouched inside an iframe sized like a real
 * device (so its own breakpoints apply), with the review controls kept outside the product.
 */
export function PresentationShell() {
  const t = useT();
  const device = useDemo((s) => s.device);
  const panelOpen = useDemo((s) => s.panelOpen);
  const setDemo = useDemo((s) => s.set);
  const frame = useRef<HTMLIFrameElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const spec = devices[device];
  const src = useRef(`${window.location.pathname}?embed=1${window.location.hash || '#/'}`).current;

  const send = useCallback((cmd: AnyShellCommand) => frame.current?.contentWindow?.postMessage(cmd, window.location.origin), []);
  const sendChrome = useCallback(() => send({ type: 'misct:chrome', top: spec?.phone ? STATUS_BAR : 0, bottom: spec?.phone ? HOME_BAR : 0 }), [send, spec?.phone]);

  useEffect(() => {
    sendChrome();
    const onMessage = (e: MessageEvent) => {
      if (e.origin === window.location.origin && (e.data as { type?: string } | null)?.type === 'misct:ready') sendChrome();
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [sendChrome]);

  useLayoutEffect(() => {
    const el = stage.current;
    if (!el || !spec) return setScale(1);
    const fit = () => {
      const bezel = spec.phone ? 28 : 24;
      const s = Math.min(1, (el.clientHeight - 48) / (spec.h + bezel), (el.clientWidth - 48) / (spec.w + bezel));
      setScale(Math.max(0.4, s));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [spec, panelOpen]);

  const iframe = <iframe ref={frame} src={src} title={t('common.appName')} className="block h-full w-full border-0 bg-app" allow="clipboard-write; fullscreen" />;

  return (
    <div className="flex h-full bg-sunken text-ink">
      <div ref={stage} className="relative flex min-w-0 flex-1 items-center justify-center overflow-hidden">
        <div className="absolute end-3 top-3 z-10">
          <IconButton icon={panelOpen ? PanelRightClose : PanelRightOpen} flip label={t(panelOpen ? 'presentation.hidePanel' : 'presentation.showPanel')} onClick={() => setDemo({ panelOpen: !panelOpen })} />
        </div>
        {spec ? (
          <div style={{ width: (spec.w + (spec.phone ? 28 : 24)) * scale, height: (spec.h + (spec.phone ? 28 : 24)) * scale }}>
            <div className={cn('origin-top-left bg-black shadow-float rtl:origin-top-right', spec.phone ? 'rounded-[54px] p-3.5' : 'rounded-[30px] p-3')} style={{ width: spec.w + (spec.phone ? 28 : 24), height: spec.h + (spec.phone ? 28 : 24), transform: `scale(${scale})` }}>
              <div className={cn('relative h-full w-full overflow-hidden bg-app', spec.phone ? 'rounded-[40px]' : 'rounded-[18px]')}>
                {iframe}
                {spec.phone && (
                  <>
                    <div dir="ltr" className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between px-7 text-[13px] font-semibold text-white mix-blend-difference" style={{ height: STATUS_BAR }} aria-hidden>
                      <Clock />
                      <span className="flex items-center gap-1.5">
                        <Signal size={14} />
                        <Wifi size={14} />
                        <BatteryFull size={18} />
                      </span>
                    </div>
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-center mix-blend-difference" style={{ height: HOME_BAR }} aria-hidden>
                      <span className="h-1 w-28 rounded-full bg-white/80" />
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="h-full w-full p-4">
            <div className="h-full w-full overflow-hidden rounded-card border border-line bg-app">{iframe}</div>
          </div>
        )}
      </div>

      {panelOpen && (
        <aside className="flex w-[348px] shrink-0 flex-col border-s border-line bg-surface">
          <header className="flex shrink-0 items-center gap-3 border-b border-line bg-bar px-5 py-4 text-white">
            <LogoMark size={34} />
            <div className="min-w-0">
              <p className="truncate text-heading font-bold">{t('presentation.title')}</p>
              <p className="truncate text-caption text-white/70">{t('presentation.subtitle')}</p>
            </div>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <ControlPanel send={send} showDevice />
          </div>
          <p className="shrink-0 border-t border-line px-5 py-3 text-micro text-ink3">{t('presentation.footer')}</p>
        </aside>
      )}
      <ToastHost />
      <PushHost appName={t('common.appName')} />
    </div>
  );
}
