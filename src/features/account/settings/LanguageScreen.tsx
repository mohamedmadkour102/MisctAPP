import { useNavigate } from 'react-router-dom';
import { AudioLines } from 'lucide-react';
import { ChevronEnd, IconTile, ListRow, NavBar, Screen, SectionHeader, toast } from '@/components';
import { translate, useT } from '@/i18n';
import type { Lang } from '@/data/types';
import { useSettings } from '@/state/settings';
import { ChoiceGroup, ChoiceRow, Group } from '../shared';

const LANGS: Lang[] = ['en', 'ar'];

export function LanguageScreen() {
  const t = useT();
  const navigate = useNavigate();
  const lang = useSettings((s) => s.lang);
  const narrationLang = useSettings((s) => s.narrationLang);
  const set = useSettings((s) => s.set);

  const choose = (next: Lang) => {
    if (next === lang) return;
    set({ lang: next });
    // Confirm in the language the learner has just chosen.
    toast(translate(next, 'account.language.changed'), { tone: 'success' });
  };

  return (
    <Screen bar={<NavBar title={t('account.language.title')} fallback="/account" />}>
      <ChoiceGroup title={t('account.language.interface')} footnote={t('account.language.note')}>
        {LANGS.map((code) => (
          <ChoiceRow
            key={code}
            leading={
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-ctl bg-tint-slate text-caption font-bold text-ink2" aria-hidden>
                {t(`account.language.glyph.${code}`)}
              </span>
            }
            title={t(`account.lang.${code}`)}
            subtitle={t(`account.language.name.${code}`) !== t(`account.lang.${code}`) ? t(`account.language.name.${code}`) : undefined}
            selected={lang === code}
            onSelect={() => choose(code)}
          />
        ))}
      </ChoiceGroup>

      <section className="space-y-2">
        <SectionHeader title={t('account.language.direction')} />
        {/* A live sample: it mirrors itself the moment the language changes. */}
        <div className="rounded-card border border-line bg-surface p-4" aria-hidden>
          <div className="flex items-center gap-3">
            <span className="h-10 w-10 shrink-0 rounded-ctl bg-tint-cyan" />
            <span className="min-w-0 flex-1 space-y-2">
              <span className="block h-2.5 w-3/5 rounded-full bg-ink4" />
              <span className="block h-2 w-2/5 rounded-full bg-line2" />
            </span>
            <ChevronEnd />
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-line">
            <div className="h-full w-2/5 rounded-full bg-cyan" />
          </div>
        </div>
        <p className="px-1 text-caption text-ink3">{t(`account.language.directionValue.${lang}`)}</p>
      </section>

      <Group footnote={t('account.language.narrationNote')}>
        <ListRow
          leading={<IconTile icon={AudioLines} tone="slate" size={36} />}
          title={t('account.language.narration')}
          meta={t(`account.lang.${narrationLang}`)}
          chevron
          onClick={() => navigate('/account/settings/narration')}
        />
      </Group>
    </Screen>
  );
}
