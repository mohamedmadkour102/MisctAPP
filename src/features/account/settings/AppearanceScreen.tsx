import type { CSSProperties } from 'react';
import { Check, Moon, Sun, SunMoon, Zap, type LucideIcon } from 'lucide-react';
import { NavBar, Screen, SectionHeader, Segmented, cn } from '@/components';
import { useT } from '@/i18n';
import { resolveTheme, useSettings, type Settings, type ThemePref } from '@/state/settings';
import { Group, ToggleRow } from '../shared';

/**
 * Each theme tile has to show a theme other than the active one, so it re-declares the handful of
 * tokens the miniature uses. The values mirror src/design/tokens.css — keep them in step with it.
 */
const PREVIEW_TOKENS: Record<'light' | 'dark', CSSProperties> = {
  light: { '--c-app': '248 250 252', '--c-surface': '255 255 255', '--c-bar': '27 48 88', '--c-line': '226 232 240', '--c-ink4': '148 163 184', '--c-orange': '255 106 0' } as CSSProperties,
  dark: { '--c-app': '11 20 38', '--c-surface': '19 32 59', '--c-bar': '16 29 56', '--c-line': '36 54 92', '--c-ink4': '100 116 145', '--c-orange': '255 125 32' } as CSSProperties,
};

function Miniature({ scheme, className }: { scheme: 'light' | 'dark'; className?: string }) {
  return (
    <span style={PREVIEW_TOKENS[scheme]} className={cn('flex h-full min-w-0 flex-col bg-app', className)}>
      <span className="block h-3 shrink-0 bg-bar" />
      <span className="block flex-1 space-y-1.5 p-2">
        <span className="block h-6 rounded-sm border border-line bg-surface" />
        <span className="block h-1.5 w-4/5 rounded-full bg-ink4" />
        <span className="block h-1.5 w-1/2 rounded-full bg-line" />
        <span className="block h-3 w-3/5 rounded-sm bg-orange" />
      </span>
    </span>
  );
}

const THEMES: { value: ThemePref; icon: LucideIcon }[] = [
  { value: 'light', icon: Sun },
  { value: 'dark', icon: Moon },
  { value: 'system', icon: SunMoon },
];

const SCALES: { value: string; scale: Settings['textScale'] }[] = [
  { value: '100', scale: 1 },
  { value: '115', scale: 1.15 },
  { value: '130', scale: 1.3 },
];

export function AppearanceScreen() {
  const t = useT();
  const theme = useSettings((s) => s.theme);
  const textScale = useSettings((s) => s.textScale);
  const reduceMotion = useSettings((s) => s.reduceMotion);
  const set = useSettings((s) => s.set);
  const scaleValue = SCALES.find((x) => x.scale === textScale)?.value ?? '100';

  return (
    <Screen bar={<NavBar title={t('account.appearance.title')} fallback="/account" />}>
      <section className="space-y-2">
        <SectionHeader title={t('account.appearance.themeTitle')} />
        <div role="radiogroup" aria-label={t('account.appearance.themeTitle')} className="grid grid-cols-3 gap-3">
          {THEMES.map(({ value, icon: Icon }) => {
            const on = theme === value;
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => set({ theme: value })}
                className={cn('press flex min-w-0 flex-col rounded-card border-2 bg-surface p-1.5 text-start', on ? 'border-cyan' : 'border-line')}
              >
                <span className="block h-24 w-full overflow-hidden rounded-ctl border border-line" aria-hidden dir="ltr">
                  {value === 'system' ? (
                    <span className="flex h-full">
                      <Miniature scheme="light" className="flex-1" />
                      <Miniature scheme="dark" className="flex-1" />
                    </span>
                  ) : (
                    <Miniature scheme={value} />
                  )}
                </span>
                <span className="flex min-h-[40px] w-full items-center gap-1.5 px-1 pt-1.5">
                  <Icon size={15} className="text-ink3" aria-hidden />
                  <span className={cn('min-w-0 flex-1 truncate text-caption text-ink', on ? 'font-bold' : 'font-medium')}>{t(`account.appearance.theme.${value}`)}</span>
                  {on && (
                    <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-cyan text-onaccent">
                      <Check size={11} strokeWidth={3} aria-hidden />
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
        <p className="px-1 text-caption text-ink3">
          {theme === 'system' ? t('account.appearance.systemNote', { theme: t(`account.appearance.theme.${resolveTheme('system')}`) }) : t('account.appearance.themeNote')}
        </p>
      </section>

      <section className="space-y-3">
        <SectionHeader title={t('account.appearance.textSize')} />
        <Segmented
          className="w-full"
          value={scaleValue}
          onChange={(v) => set({ textScale: SCALES.find((x) => x.value === v)?.scale ?? 1 })}
          items={SCALES.map((x) => ({ value: x.value, label: `${x.value}%` }))}
        />
        <div className="rounded-card border border-line bg-surface p-4">
          <p className="text-heading font-bold text-ink">{t('account.appearance.sampleTitle')}</p>
          <p className="mt-1 text-body text-ink2">{t('account.appearance.sampleBody')}</p>
          <p className="mt-2 text-caption text-ink3">{t('account.appearance.sampleCaption')}</p>
        </div>
        <p className="px-1 text-caption text-ink3">{t('account.appearance.textSizeNote')}</p>
      </section>

      <Group title={t('account.appearance.motion')} footnote={t('account.appearance.reduceMotionNote')}>
        <ToggleRow icon={Zap} title={t('account.appearance.reduceMotion')} subtitle={t('account.appearance.reduceMotionHint')} checked={reduceMotion} onChange={(v) => set({ reduceMotion: v })} />
      </Group>
    </Screen>
  );
}
