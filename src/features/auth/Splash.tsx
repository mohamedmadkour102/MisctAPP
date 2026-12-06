import { LogoMark, Spinner } from '@/components';

/** A1 — shown once per launch while the stored session is restored. */
export function Splash() {
  return (
    <div className="flex h-full flex-col items-center justify-center bg-bar text-white">
      <div className="flex flex-col items-center gap-4 animate-pop-in" dir="ltr">
        <LogoMark size={64} />
        <span className="text-display font-extrabold tracking-[0.18em]">MISCT</span>
      </div>
      <Spinner size={22} className="mt-10 text-white/60" />
    </div>
  );
}
