import { useEffect, useState } from 'react';
import { Captions, Play, SkipForward, Square } from 'lucide-react';
import { Button, NavBar, Screen, SectionHeader, Segmented, toast } from '@/components';
import { translate, useT } from '@/i18n';
import type { Lang } from '@/data/types';
import { useSettings } from '@/state/settings';
import { ChoiceGroup, ChoiceRow, Group, ToggleRow } from '../shared';

const LANGS: Lang[] = ['en', 'ar'];
const VOICES = ['female', 'male'] as const;
const RATES = [0.75, 1, 1.25, 1.5, 2];

export function NarrationScreen() {
  const t = useT();
  const narrationLang = useSettings((s) => s.narrationLang);
  const narrationVoice = useSettings((s) => s.narrationVoice);
  const captions = useSettings((s) => s.captions);
  const playbackRate = useSettings((s) => s.playbackRate);
  const autoplayNext = useSettings((s) => s.autoplayNext);
  const set = useSettings((s) => s.set);
  const [playing, setPlaying] = useState(false);

  const sample = translate(narrationLang, 'account.narration.sampleText');

  const stop = () => {
    window.speechSynthesis?.cancel();
    setPlaying(false);
  };
  useEffect(() => () => window.speechSynthesis?.cancel(), []);
  // A sample that is playing no longer matches the settings once they change.
  useEffect(() => {
    window.speechSynthesis?.cancel();
    setPlaying(false);
  }, [narrationLang, narrationVoice, playbackRate]);

  const play = () => {
    const synth = window.speechSynthesis;
    if (!synth || typeof SpeechSynthesisUtterance === 'undefined') {
      toast(t('account.narration.sampleUnavailable'));
      return;
    }
    synth.cancel();
    const u = new SpeechSynthesisUtterance(sample);
    u.lang = narrationLang === 'ar' ? 'ar-SA' : 'en-GB';
    u.rate = playbackRate;
    u.pitch = narrationVoice === 'male' ? 0.8 : 1.15;
    u.onend = () => setPlaying(false);
    u.onerror = () => setPlaying(false);
    setPlaying(true);
    synth.speak(u);
  };

  return (
    <Screen bar={<NavBar title={t('account.narration.title')} fallback="/account" />}>
      {/* Preview: what a narrated lesson will sound and look like with the current choices. */}
      <div className="rounded-card bg-navy p-4 text-white">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-micro font-semibold uppercase tracking-wide text-white/70">{t('account.narration.preview')}</p>
            <p className="mt-0.5 text-body font-semibold">
              {t(`account.lang.${narrationLang}`)} · {t(`account.narration.voices.${narrationVoice}`)} · <bdi dir="ltr" className="tnum">{`${playbackRate}×`}</bdi>
            </p>
          </div>
          <Button variant="primary" size="sm" icon={playing ? Square : Play} onClick={playing ? stop : play}>
            {t(playing ? 'account.narration.stop' : 'account.narration.play')}
          </Button>
        </div>
        <div className="mt-4 flex min-h-[64px] items-end justify-center rounded-ctl bg-black/25 p-3">
          {captions ? (
            <p dir={narrationLang === 'ar' ? 'rtl' : 'ltr'} className="rounded-sm bg-black/60 px-2 py-1 text-center text-caption font-medium text-white">
              {sample}
            </p>
          ) : (
            <p className="text-center text-caption text-white/60">{t('account.narration.captionsOff')}</p>
          )}
        </div>
      </div>

      <ChoiceGroup title={t('account.narration.language')} footnote={t('account.narration.languageNote')}>
        {LANGS.map((code) => (
          <ChoiceRow key={code} title={t(`account.lang.${code}`)} subtitle={t(`account.language.name.${code}`) !== t(`account.lang.${code}`) ? t(`account.language.name.${code}`) : undefined} selected={narrationLang === code} onSelect={() => set({ narrationLang: code })} />
        ))}
      </ChoiceGroup>

      <ChoiceGroup title={t('account.narration.voice')}>
        {VOICES.map((v) => (
          <ChoiceRow key={v} title={t(`account.narration.voices.${v}`)} subtitle={t(`account.narration.voiceHints.${v}`)} selected={narrationVoice === v} onSelect={() => set({ narrationVoice: v })} />
        ))}
      </ChoiceGroup>

      <section className="space-y-2">
        <SectionHeader title={t('account.narration.speed')} />
        <div dir="ltr">
          <Segmented className="w-full" value={String(playbackRate)} onChange={(v) => set({ playbackRate: Number(v) })} items={RATES.map((r) => ({ value: String(r), label: `${r}×` }))} />
        </div>
        <p className="px-1 text-caption text-ink3">{t('account.narration.speedNote')}</p>
      </section>

      <Group title={t('account.narration.playback')}>
        <ToggleRow icon={Captions} title={t('account.narration.captions')} subtitle={t('account.narration.captionsHint')} checked={captions} onChange={(v) => set({ captions: v })} />
        <ToggleRow icon={SkipForward} title={t('account.narration.autoplay')} subtitle={t('account.narration.autoplayHint')} checked={autoplayNext} onChange={(v) => set({ autoplayNext: v })} />
      </Group>
    </Screen>
  );
}
