import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Copy, KeyRound, RefreshCw, ScanLine, ShieldCheck, ShieldOff, Smartphone, TriangleAlert } from 'lucide-react';
import { BottomSheet, Button, Dialog, IconTile, ListRow, NavBar, Notice, Screen, SkeletonDetail, StateSwitch, StickyFooter, TextField, cn, toast, useAction, useBack, useDisclosure, useScreenState } from '@/components';
import { translate, useFmt, useT } from '@/i18n';
import { addNotification } from '@/state/actions';
import { mutate, useDb } from '@/state/db';
import { Group, Ltr, useCopy } from '../shared';
import { groupSecret, makeBackupCodes, makeSecret, useAccountStore } from '../store';

type Step = 'intro' | 'scan' | 'verify' | 'codes';
const ORDER: Step[] = ['intro', 'scan', 'verify', 'codes'];

const onlyDigits = (v: string) => v.replace(/\D/g, '').slice(0, 6);

function CodeGrid({ codes }: { codes: string[] }) {
  return (
    <ul dir="ltr" className="grid grid-cols-2 gap-2">
      {codes.map((c) => (
        <li key={c} className="tnum rounded-ctl border border-line bg-sunken px-3 py-2.5 text-center text-body font-semibold tracking-wider text-ink">
          {c}
        </li>
      ))}
    </ul>
  );
}

function StepHeader({ n, title, body }: { n: number; title: string; body: string }) {
  const t = useT();
  return (
    <header className="space-y-3">
      <div className="flex items-center gap-3">
        <div className="flex flex-1 gap-1.5" aria-hidden>
          {[1, 2, 3].map((i) => (
            <span key={i} className={cn('h-1 flex-1 rounded-full', i <= n ? 'bg-cyan' : 'bg-line')} />
          ))}
        </div>
        <span className="tnum shrink-0 text-caption font-semibold text-ink3">{t('account.twoFactor.stepOf', { n, total: 3 })}</span>
      </div>
      <div>
        <h2 className="text-title font-bold text-ink">{title}</h2>
        <p className="mt-1 text-body text-ink2">{body}</p>
      </div>
    </header>
  );
}

export function TwoFactorScreen() {
  const t = useT();
  const fmt = useFmt();
  const copy = useCopy();
  const goBack = useBack('/account/security');
  const screen = useScreenState('account.twoFactor');

  const enabled = useDb((s) => s.security.twoFactorEnabled);
  const email = useDb((s) => s.learner.email);
  const enrolment = useAccountStore((s) => s.twoFactor);
  const setAccount = useAccountStore((s) => s.set);

  const [step, setStep] = useState<Step>('intro');
  const [secret, setSecret] = useState(makeSecret);
  const [codes, setCodes] = useState<string[]>([]);
  const [code, setCode] = useState('');
  const [offCode, setOffCode] = useState('');
  const backup = useDisclosure();
  const regenerate = useDisclosure();
  const turnOff = useDisclosure();

  const otpauth = `otpauth://totp/MISCT:${email}?secret=${secret}&issuer=MISCT`;
  const lt = (key: string) => ({ en: translate('en', key), ar: translate('ar', key) });

  const verify = useAction(() => {
    setCodes(makeBackupCodes());
    setStep('codes');
    return true;
  });

  const enable = useAction(
    () => {
      setAccount({ twoFactor: { secret, backupCodes: codes, enabledAt: new Date().toISOString() } });
      mutate(
        (d) => {
          d.security.twoFactorEnabled = true;
          addNotification(d, { type: 'system', title: lt('account.twoFactor.notifOnTitle'), body: lt('account.twoFactor.notifOnBody'), link: '/account/security/two-factor' });
        },
        { sync: false },
      );
      setStep('intro');
      setCode('');
      return true;
    },
    { success: t('account.twoFactor.enabledToast') },
  );

  const disable = useAction(
    () => {
      mutate(
        (d) => {
          d.security.twoFactorEnabled = false;
          addNotification(d, { type: 'system', title: lt('account.twoFactor.notifOffTitle'), body: lt('account.twoFactor.notifOffBody'), link: '/account/security/two-factor' });
        },
        { sync: false },
      );
      setAccount({ twoFactor: null });
      setSecret(makeSecret());
      setOffCode('');
      turnOff.hide();
      return true;
    },
    { success: t('account.twoFactor.disabledToast') },
  );

  const renew = useAction(
    () => {
      setAccount({ twoFactor: { secret: enrolment?.secret ?? secret, enabledAt: enrolment?.enabledAt ?? new Date().toISOString(), backupCodes: makeBackupCodes() } });
      regenerate.hide();
      return true;
    },
    { success: t('account.twoFactor.regenerated') },
  );

  /** Two-factor may have been switched on outside this screen (demo data): issue codes the first time they are needed. */
  const openBackup = () => {
    if (!enrolment) setAccount({ twoFactor: { secret, backupCodes: makeBackupCodes(), enabledAt: new Date().toISOString() } });
    backup.show();
  };

  const back = () => {
    const i = ORDER.indexOf(step);
    if (enabled || i <= 0) goBack();
    else setStep(ORDER[i - 1]);
  };

  const footer = enabled ? undefined : step === 'intro' ? (
    <Button block onClick={() => setStep('scan')}>
      {t('account.twoFactor.setUp')}
    </Button>
  ) : step === 'scan' ? (
    <Button block onClick={() => setStep('verify')}>
      {t('common.next')}
    </Button>
  ) : step === 'verify' ? (
    <Button block disabled={code.length !== 6} loading={verify.pending} onClick={() => verify.run()}>
      {t('account.twoFactor.verify')}
    </Button>
  ) : (
    <Button block loading={enable.pending} onClick={() => enable.run()}>
      {t('account.twoFactor.savedCodes')}
    </Button>
  );

  return (
    <Screen bar={<NavBar title={t('account.twoFactor.title')} onBack={back} />} footer={footer ? <StickyFooter>{footer}</StickyFooter> : undefined}>
      <StateSwitch {...screen} skeleton={<SkeletonDetail />}>
        {enabled ? (
          <>
            <div className="flex flex-col items-center px-2 pt-2 text-center">
              <span className="grid h-16 w-16 place-items-center rounded-full bg-tint-green text-success-ink">
                <ShieldCheck size={30} aria-hidden />
              </span>
              <h2 className="mt-3 text-title font-bold text-ink">{t('account.twoFactor.onTitle')}</h2>
              <p className="mt-1 max-w-[320px] text-body text-ink2">{t('account.twoFactor.onBody')}</p>
              {enrolment && <p className="mt-2 text-caption text-ink3">{t('account.twoFactor.since', { when: fmt.dateLong(enrolment.enabledAt) })}</p>}
            </div>

            <Group title={t('account.twoFactor.methods')}>
              <ListRow leading={<IconTile icon={Smartphone} tone="green" size={36} />} title={t('account.twoFactor.app')} subtitle={<Ltr className="break-all">{`MISCT · ${email}`}</Ltr>} />
              <ListRow
                leading={<IconTile icon={KeyRound} tone="slate" size={36} />}
                title={t('account.twoFactor.backupCodes')}
                subtitle={t('account.twoFactor.backupHint')}
                chevron
                onClick={openBackup}
              />
            </Group>

            <Group footnote={t('account.twoFactor.turnOffNote')}>
              <ListRow leading={<IconTile icon={ShieldOff} tone="red" size={36} />} title={t('account.twoFactor.turnOff')} destructive onClick={turnOff.show} />
            </Group>
          </>
        ) : step === 'intro' ? (
          <>
            <div className="flex flex-col items-center px-2 pt-2 text-center">
              <span className="grid h-16 w-16 place-items-center rounded-full bg-tint-cyan text-cyan-ink">
                <ShieldCheck size={30} aria-hidden />
              </span>
              <h2 className="mt-3 text-title font-bold text-ink">{t('account.twoFactor.introTitle')}</h2>
              <p className="mt-1 max-w-[320px] text-body text-ink2">{t('account.twoFactor.introBody')}</p>
            </div>
            <Group title={t('account.twoFactor.howTitle')} footnote={t('account.twoFactor.introNote')}>
              <ListRow leading={<IconTile icon={ScanLine} tone="cyan" size={36} />} title={t('account.twoFactor.how1Title')} subtitle={t('account.twoFactor.how1Body')} />
              <ListRow leading={<IconTile icon={Smartphone} tone="cyan" size={36} />} title={t('account.twoFactor.how2Title')} subtitle={t('account.twoFactor.how2Body')} />
              <ListRow leading={<IconTile icon={KeyRound} tone="cyan" size={36} />} title={t('account.twoFactor.how3Title')} subtitle={t('account.twoFactor.how3Body')} />
            </Group>
          </>
        ) : step === 'scan' ? (
          <>
            <StepHeader n={1} title={t('account.twoFactor.scanTitle')} body={t('account.twoFactor.scanBody')} />
            <div className="flex justify-center">
              <div className="rounded-card border border-line bg-white p-4">
                <QRCodeSVG value={otpauth} size={184} level="M" title={t('account.twoFactor.qrLabel')} />
              </div>
            </div>
            <section className="space-y-2">
              <p className="text-caption font-semibold text-ink2">{t('account.twoFactor.manualTitle')}</p>
              <div className="flex items-center gap-2 rounded-card border border-line bg-surface py-1 ps-4 pe-1">
                <span dir="ltr" className="tnum min-w-0 flex-1 break-all text-body font-semibold tracking-wider text-ink">
                  {groupSecret(secret)}
                </span>
                <Button variant="ghost" size="sm" icon={Copy} onClick={() => copy(secret, t('account.twoFactor.keyCopied'))}>
                  {t('common.copy')}
                </Button>
              </div>
              <p className="text-caption text-ink3">{t('account.twoFactor.manualHint')}</p>
            </section>
          </>
        ) : step === 'verify' ? (
          <>
            <StepHeader n={2} title={t('account.twoFactor.verifyTitle')} body={t('account.twoFactor.verifyBody')} />
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (code.length === 6) void verify.run();
              }}
            >
              <TextField
                label={t('account.twoFactor.codeLabel')}
                hint={t('account.twoFactor.codeHint')}
                value={code}
                onChange={(e) => setCode(onlyDigits(e.target.value))}
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus
                dir="ltr"
                placeholder="000000"
                maxLength={6}
                className="tnum text-center text-title font-bold tracking-[0.4em]"
              />
            </form>
          </>
        ) : (
          <>
            <StepHeader n={3} title={t('account.twoFactor.codesTitle')} body={t('account.twoFactor.codesBody')} />
            <CodeGrid codes={codes} />
            <Button variant="outline" block icon={Copy} onClick={() => copy(codes.join('\n'), t('account.twoFactor.codesCopied'))}>
              {t('account.twoFactor.copyCodes')}
            </Button>
            <Notice tone="warning" icon={TriangleAlert}>
              {t('account.twoFactor.codesWarning')}
            </Notice>
          </>
        )}
      </StateSwitch>

      {/* Backup codes of an active enrolment */}
      <BottomSheet
        open={backup.open}
        onClose={backup.hide}
        title={t('account.twoFactor.backupCodes')}
        subtitle={t('account.twoFactor.backupSheetHint')}
        footer={
          <div className="flex gap-2.5">
            <Button variant="outline" block icon={RefreshCw} onClick={regenerate.show}>
              {t('account.twoFactor.regenerate')}
            </Button>
            <Button variant="secondary" block icon={Copy} onClick={() => copy((enrolment?.backupCodes ?? []).join('\n'), t('account.twoFactor.codesCopied'))}>
              {t('common.copy')}
            </Button>
          </div>
        }
      >
        <CodeGrid codes={enrolment?.backupCodes ?? []} />
      </BottomSheet>

      <Dialog
        open={regenerate.open}
        onClose={regenerate.hide}
        icon={RefreshCw}
        title={t('account.twoFactor.regenerateTitle')}
        body={t('account.twoFactor.regenerateBody')}
        confirmLabel={t('account.twoFactor.regenerate')}
        loading={renew.pending}
        onConfirm={() => renew.run()}
      />

      <Dialog
        open={turnOff.open}
        onClose={() => {
          turnOff.hide();
          setOffCode('');
        }}
        tone="danger"
        icon={ShieldOff}
        title={t('account.twoFactor.turnOffTitle')}
        body={t('account.twoFactor.turnOffBody')}
        confirmLabel={t('account.twoFactor.turnOffConfirm')}
        loading={disable.pending}
        onConfirm={() => {
          if (offCode.length === 6) void disable.run();
          else toast(t('account.twoFactor.codeRequired'), { tone: 'danger' });
        }}
      >
        <TextField
          label={t('account.twoFactor.codeLabel')}
          hint={t('account.twoFactor.codeHint')}
          value={offCode}
          onChange={(e) => setOffCode(onlyDigits(e.target.value))}
          inputMode="numeric"
          autoComplete="one-time-code"
          dir="ltr"
          placeholder="000000"
          maxLength={6}
          className="tnum text-center text-heading font-bold tracking-[0.3em]"
        />
      </Dialog>
    </Screen>
  );
}
