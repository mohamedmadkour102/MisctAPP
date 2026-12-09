import { useState, type ReactNode } from 'react';
import { BellRing, CheckCircle2, ClipboardCheck, Clock, Link2, RotateCcw, ShieldAlert, type LucideIcon } from 'lucide-react';
import { Button, Dialog, Segmented, SelectField, cn, useDisclosure } from '@/components';
import { useT } from '@/i18n';
import type { ScenarioId } from '@/data/types';
import { useDemo, type DevicePreview, type ForcedState } from '@/state/demo';
import { useSettings } from '@/state/settings';
import type { AnyShellCommand } from '@/state/sync';

const scenarios: ScenarioId[] = ['active', 'new', 'high', 'overdue', 'exam', 'completed'];
const forcedStates: ForcedState[] = ['none', 'loading', 'empty', 'error', 'offline', 'restricted'];
const deepLinks = ['/home', '/learning/lesson/l-math-08', '/learning/assignment/asg-math-1', '/learning/assessment/as-math-3', '/learning/live/ls-1', '/teachers/feedback', '/community', '/learning/tasks?view=mocks', '/lifestyle', '/lifestyle/sports', '/lifestyle/transport', '/lifestyle/parent', '/calendar', '/progress/grades', '/progress/certificates', '/national', '/account/notes', '/account/settings/appearance'];

function Group({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="space-y-2.5 border-b border-line px-5 py-4 last:border-b-0">
      <div>
        <h3 className="overline">{title}</h3>
        {hint && <p className="mt-1 text-caption text-ink3">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function Action({ icon: Icon, label, onClick }: { icon: LucideIcon; label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="press flex min-h-[44px] w-full items-center gap-3 rounded-ctl border border-line bg-surface px-3 text-start text-caption font-semibold text-ink active:bg-sunken">
      <Icon size={17} className="text-cyan-ink" aria-hidden />
      {label}
    </button>
  );
}

/**
 * Presentation and QA controls. Deliberately outside the learner product: it lives in the desktop
 * shell next to the device frame, or on the unlinked /demo page when the app is opened on a phone.
 */
export function ControlPanel({ send, showDevice }: { send: (cmd: AnyShellCommand) => void; showDevice?: boolean }) {
  const t = useT();
  const settings = useSettings();
  const demo = useDemo();
  const confirm = useDisclosure();
  const [link, setLink] = useState(deepLinks[1]);

  const pickScenario = (scenario: ScenarioId) => {
    demo.set({ scenario, forced: 'none' });
    send({ type: 'misct:reset', scenario });
  };

  return (
    <div className="text-ink">
      {showDevice && (
        <Group title={t('presentation.device.title')}>
          <Segmented<DevicePreview>
            className="flex w-full"
            value={demo.device}
            onChange={(device) => demo.set({ device })}
            items={[
              { value: 'm360', label: '360' },
              { value: 'm390', label: '390' },
              { value: 'm430', label: '430' },
              { value: 'tablet', label: t('presentation.device.tablet') },
              { value: 'browser', label: t('presentation.device.browser') },
            ]}
          />
        </Group>
      )}

      <Group title={t('presentation.look.title')}>
        <div className="grid grid-cols-2 gap-2">
          <Segmented className="flex" value={settings.lang} onChange={(lang) => settings.set({ lang })} items={[{ value: 'en', label: 'English' }, { value: 'ar', label: 'العربية' }]} />
          <Segmented className="flex" value={settings.theme === 'dark' ? 'dark' : 'light'} onChange={(theme) => settings.set({ theme })} items={[{ value: 'light', label: t('presentation.look.light') }, { value: 'dark', label: t('presentation.look.dark') }]} />
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-caption font-medium text-ink2">{t('presentation.look.textSize')}</span>
          <Segmented value={String(settings.textScale)} onChange={(v) => settings.set({ textScale: Number(v) as 1 | 1.15 | 1.3 })} items={[{ value: '1', label: '100%' }, { value: '1.15', label: '115%' }, { value: '1.3', label: '130%' }]} />
        </div>
      </Group>

      <Group title={t('presentation.scenario.title')} hint={t('presentation.scenario.hint')}>
        <div className="space-y-1.5" role="radiogroup">
          {scenarios.map((id) => {
            const on = demo.scenario === id;
            return (
              <button key={id} type="button" role="radio" aria-checked={on} onClick={() => pickScenario(id)} className={cn('press flex w-full items-start gap-3 rounded-ctl border px-3 py-2.5 text-start', on ? 'border-orange bg-tint-orange' : 'border-line bg-surface active:bg-sunken')}>
                <span className={cn('mt-0.5 grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full border-2', on ? 'border-orange' : 'border-line2')}>{on && <span className="h-2 w-2 rounded-full bg-orange" />}</span>
                <span className="min-w-0">
                  <span className="block text-caption font-bold text-ink">{t(`presentation.scenario.${id}.name`)}</span>
                  <span className="block text-micro text-ink3">{t(`presentation.scenario.${id}.body`)}</span>
                </span>
              </button>
            );
          })}
        </div>
        <Button variant="outline" size="sm" block icon={RotateCcw} onClick={confirm.show}>
          {t('presentation.reset.button')}
        </Button>
      </Group>

      <Group title={t('presentation.states.title')} hint={t('presentation.states.hint')}>
        <div className="grid grid-cols-3 gap-1.5">
          {forcedStates.map((f) => (
            <button key={f} type="button" aria-pressed={demo.forced === f} onClick={() => demo.set({ forced: f })} className={cn('press min-h-[40px] rounded-ctl border px-2 text-caption font-semibold', demo.forced === f ? 'border-navy bg-navy text-white' : 'border-line bg-surface text-ink2')}>
              {t(`presentation.states.${f}`)}
            </button>
          ))}
        </div>
      </Group>

      <Group title={t('presentation.simulate.title')}>
        <div className="space-y-1.5">
          <Action icon={BellRing} label={t('presentation.simulate.push')} onClick={() => send({ type: 'misct:push' })} />
          <Action icon={ClipboardCheck} label={t('presentation.simulate.grade')} onClick={() => send({ type: 'misct:grade' })} />
          <Action icon={CheckCircle2} label={t('presentation.simulate.approve')} onClick={() => send({ type: 'misct:approve' })} />
          <Action icon={Clock} label={t('presentation.simulate.expire')} onClick={() => send({ type: 'misct:expire' })} />
        </div>
      </Group>

      <Group title={t('presentation.deepLink.title')} hint={t('presentation.deepLink.hint')}>
        <div className="flex items-end gap-2">
          <div className="min-w-0 flex-1" dir="ltr">
            <SelectField aria-label={t('presentation.deepLink.title')} value={link} onChange={(e) => setLink(e.target.value)} options={deepLinks.map((p) => ({ value: p, label: p }))} />
          </div>
          <Button variant="secondary" icon={Link2} onClick={() => send({ type: 'misct:navigate', path: link })}>
            {t('common.open')}
          </Button>
        </div>
      </Group>

      <Dialog
        open={confirm.open}
        onClose={confirm.hide}
        icon={ShieldAlert}
        title={t('auth.reset.demoTitle')}
        body={t('auth.reset.demoBody')}
        confirmLabel={t('presentation.reset.button')}
        onConfirm={() => {
          confirm.hide();
          send({ type: 'misct:reset', scenario: demo.scenario });
        }}
      />
    </div>
  );
}
