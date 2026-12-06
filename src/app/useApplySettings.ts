import { useEffect } from 'react';
import { resolveTheme, useSettings } from '@/state/settings';

/** Reflects language, direction, theme, text scale and motion preference on <html>. */
export function useApplySettings() {
  const lang = useSettings((s) => s.lang);
  const theme = useSettings((s) => s.theme);
  const textScale = useSettings((s) => s.textScale);
  const reduceMotion = useSettings((s) => s.reduceMotion);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const resolved = resolveTheme(theme);
      root.dataset.theme = resolved;
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', resolved === 'dark' ? '#101D38' : '#1B3058');
    };
    apply();
    if (theme !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);

  useEffect(() => {
    document.documentElement.style.setProperty('--ts', String(textScale));
  }, [textScale]);

  useEffect(() => {
    if (reduceMotion) document.documentElement.dataset.motion = 'reduced';
    else delete document.documentElement.dataset.motion;
  }, [reduceMotion]);
}
