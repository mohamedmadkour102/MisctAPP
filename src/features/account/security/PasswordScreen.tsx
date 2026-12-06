import { useState } from 'react';
import { Check, Circle, Eye, EyeOff, Info } from 'lucide-react';
import { Button, Checkbox, NavBar, Notice, Screen, StickyFooter, TextField, cn, useAction, useBack } from '@/components';
import { translate, useT } from '@/i18n';
import { addNotification } from '@/state/actions';
import { mutate, useDb } from '@/state/db';

type Level = 0 | 1 | 2 | 3 | 4;

/** 0 = empty … 4 = strong. Deliberately simple: length, variety, extra length. */
function strengthOf(pw: string): Level {
  if (!pw) return 0;
  let score = 1;
  if (pw.length >= 8 && /\p{L}/u.test(pw) && /\d/.test(pw)) score = 2;
  if (score === 2 && (/[^\p{L}\d]/u.test(pw) || (/\p{Ll}/u.test(pw) && /\p{Lu}/u.test(pw)))) score = 3;
  if (score === 3 && pw.length >= 12) score = 4;
  return score as Level;
}
const levelBar: Record<Level, string> = { 0: 'bg-line', 1: 'bg-danger', 2: 'bg-warning', 3: 'bg-cyan', 4: 'bg-success' };
const levelText: Record<Level, string> = { 0: 'text-ink3', 1: 'text-danger-ink', 2: 'text-warning-ink', 3: 'text-cyan-ink', 4: 'text-success-ink' };

function Reveal({ shown, onToggle }: { shown: boolean; onToggle: () => void }) {
  const t = useT();
  const Icon = shown ? EyeOff : Eye;
  return (
    <button type="button" onClick={onToggle} aria-label={t(shown ? 'account.password.hide' : 'account.password.show')} aria-pressed={shown} className="grid h-12 w-12 place-items-center text-ink3">
      <Icon size={18} aria-hidden />
    </button>
  );
}

export function PasswordScreen() {
  const t = useT();
  const goBack = useBack('/account/security');
  const otherDevices = useDb((s) => s.devices.reduce((n, d) => n + (d.current ? 0 : 1), 0));

  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState({ current: false, next: false, confirm: false });
  const [signOutOthers, setSignOutOthers] = useState(true);
  const [submitted, setSubmitted] = useState(false);

  const rules = [
    { key: 'length', ok: next.length >= 8 },
    { key: 'letter', ok: /\p{L}/u.test(next) },
    { key: 'number', ok: /\d/.test(next) },
    { key: 'different', ok: next.length > 0 && next !== current },
  ];
  const level = strengthOf(next);
  const rulesOk = rules.every((r) => r.ok);
  const matches = confirm === next;
  const valid = current.length > 0 && rulesOk && confirm.length > 0 && matches;

  const change = useAction(
    () => {
      mutate(
        (d) => {
          d.security.passwordChangedAt = new Date().toISOString();
          if (signOutOthers) d.devices = d.devices.filter((x) => x.current);
          addNotification(d, {
            type: 'system',
            title: { en: translate('en', 'account.password.notifTitle'), ar: translate('ar', 'account.password.notifTitle') },
            body: { en: translate('en', 'account.password.notifBody'), ar: translate('ar', 'account.password.notifBody') },
            link: '/account/security',
          });
        },
        { sync: false },
      );
      return true;
    },
    { success: t('account.password.changed') },
  );

  const onSubmit = async () => {
    setSubmitted(true);
    if (!valid) return;
    if (await change.run()) goBack();
  };

  return (
    <Screen
      bar={<NavBar title={t('account.password.title')} fallback="/account/security" />}
      footer={
        <StickyFooter>
          <Button block loading={change.pending} onClick={onSubmit}>
            {t('account.password.submit')}
          </Button>
        </StickyFooter>
      }
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          void onSubmit();
        }}
      >
        <TextField
          label={t('account.password.current')}
          type={show.current ? 'text' : 'password'}
          autoComplete="current-password"
          dir="ltr"
          className="rtl:text-end"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
          error={submitted && !current ? t('account.password.errors.current') : undefined}
          hint={t('account.password.currentHint')}
          trailing={<Reveal shown={show.current} onToggle={() => setShow((s) => ({ ...s, current: !s.current }))} />}
        />

        <div className="space-y-2.5">
          <TextField
            label={t('account.password.new')}
            type={show.next ? 'text' : 'password'}
            autoComplete="new-password"
            dir="ltr"
            className="rtl:text-end"
            value={next}
            onChange={(e) => setNext(e.target.value)}
            error={submitted && !rulesOk ? t('account.password.errors.rules') : undefined}
            trailing={<Reveal shown={show.next} onToggle={() => setShow((s) => ({ ...s, next: !s.next }))} />}
          />
          <div aria-live="polite">
            <div className="flex gap-1.5" dir="ltr" aria-hidden>
              {[1, 2, 3, 4].map((i) => (
                <span key={i} className={cn('h-1.5 flex-1 rounded-full transition-colors', i <= level ? levelBar[level] : 'bg-line')} />
              ))}
            </div>
            <p className="mt-1.5 text-caption text-ink3">
              {t('account.password.strength')} <span className={cn('font-semibold', levelText[level])}>{t(`account.password.levels.${level}`)}</span>
            </p>
          </div>
          <ul className="space-y-1.5">
            {rules.map((r) => (
              <li key={r.key} className={cn('flex items-center gap-2 text-caption', r.ok ? 'font-medium text-success-ink' : 'text-ink3')}>
                {r.ok ? <Check size={15} strokeWidth={3} aria-hidden /> : <Circle size={15} aria-hidden />}
                <span>{t(`account.password.rules.${r.key}`)}</span>
                <span className="sr-only">{t(r.ok ? 'account.password.ruleMet' : 'account.password.ruleUnmet')}</span>
              </li>
            ))}
          </ul>
        </div>

        <TextField
          label={t('account.password.confirm')}
          type={show.confirm ? 'text' : 'password'}
          autoComplete="new-password"
          dir="ltr"
          className="rtl:text-end"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={(confirm.length > 0 || submitted) && !matches ? t('account.password.errors.mismatch') : submitted && !confirm ? t('account.password.errors.confirm') : undefined}
          trailing={<Reveal shown={show.confirm} onToggle={() => setShow((s) => ({ ...s, confirm: !s.confirm }))} />}
        />

        {otherDevices > 0 && (
          <Checkbox checked={signOutOthers} onChange={setSignOutOthers}>
            {t('account.password.signOutOthers', { count: otherDevices })}
          </Checkbox>
        )}

        {/* Lets the keyboard's "Go" key submit the form. */}
        <button type="submit" className="sr-only" tabIndex={-1} aria-hidden>
          {t('account.password.submit')}
        </button>
      </form>

      <Notice tone="info" icon={Info} title={t('common.simulated')}>
        {t('account.password.prototypeNote')}
      </Notice>
    </Screen>
  );
}
