import { useNavigate } from 'react-router-dom';
import { Fingerprint, KeyRound, ShieldAlert, ShieldCheck, Smartphone } from 'lucide-react';
import { Button, Dialog, IconTile, ListRow, NavBar, Notice, Screen, SkeletonList, StateSwitch, toast, useDisclosure, useScreenState } from '@/components';
import { useFmt, useT } from '@/i18n';
import { useDb } from '@/state/db';
import { useSession } from '@/state/session';
import { useSettings } from '@/state/settings';
import { Group, InfoRow, ToggleRow } from '../shared';

export function SecurityScreen() {
  const t = useT();
  const fmt = useFmt();
  const navigate = useNavigate();
  const screen = useScreenState('account.security');
  const biometric = useDisclosure();

  const passwordChangedAt = useDb((s) => s.security.passwordChangedAt);
  const twoFactor = useDb((s) => s.security.twoFactorEnabled);
  const devicesCount = useDb((s) => s.devices.length);
  const learnerEmail = useDb((s) => s.learner.email);
  const sessionEmail = useSession((s) => s.email);
  const biometricLock = useSettings((s) => s.biometricLock);
  const set = useSettings((s) => s.set);

  return (
    <Screen bar={<NavBar title={t('account.security.title')} fallback="/account" />}>
      <StateSwitch {...screen} skeleton={<SkeletonList rows={4} />}>
        {twoFactor ? (
          <Notice tone="success" icon={ShieldCheck} title={t('account.security.protectedTitle')}>
            {t('account.security.protectedBody')}
          </Notice>
        ) : (
          <Notice
            tone="warning"
            icon={ShieldAlert}
            title={t('account.security.recommendTitle')}
            action={
              <Button size="sm" variant="outline" onClick={() => navigate('/account/security/two-factor')}>
                {t('account.security.setUp')}
              </Button>
            }
          >
            {t('account.security.recommendBody')}
          </Notice>
        )}

        <Group title={t('account.security.signIn')}>
          <InfoRow label={t('account.security.signedInAs')} value={sessionEmail || learnerEmail} ltr />
          <ListRow
            leading={<IconTile icon={KeyRound} tone="slate" size={36} />}
            title={t('account.security.password')}
            subtitle={t('account.security.passwordChanged', { when: fmt.dateLong(passwordChangedAt) })}
            chevron
            onClick={() => navigate('/account/security/password')}
          />
          <ListRow
            leading={<IconTile icon={ShieldCheck} tone={twoFactor ? 'green' : 'slate'} size={36} />}
            title={t('account.security.twoFactor')}
            titleClassName="whitespace-normal"
            subtitle={t(twoFactor ? 'account.security.twoFactorOn' : 'account.security.twoFactorOff')}
            chevron
            onClick={() => navigate('/account/security/two-factor')}
          />
          <ListRow
            leading={<IconTile icon={Smartphone} tone="slate" size={36} />}
            title={t('account.security.devices')}
            subtitle={t('account.security.devicesCount', { count: devicesCount })}
            chevron
            onClick={() => navigate('/account/security/devices')}
          />
        </Group>

        <Group title={t('account.security.thisDevice')} footnote={t('account.security.biometricNote')}>
          <ToggleRow
            icon={Fingerprint}
            title={t('account.security.biometric')}
            subtitle={t('account.security.biometricHint')}
            checked={biometricLock}
            onChange={(v) => {
              if (v) biometric.show();
              else {
                set({ biometricLock: false });
                toast(t('account.security.biometricOff'));
              }
            }}
          />
        </Group>
      </StateSwitch>

      <Dialog
        open={biometric.open}
        onClose={biometric.hide}
        icon={Fingerprint}
        title={t('account.security.biometricPromptTitle')}
        body={t('account.security.biometricPromptBody')}
        confirmLabel={t('account.security.biometricConfirm')}
        onConfirm={() => {
          biometric.hide();
          set({ biometricLock: true });
          toast(t('account.security.biometricOn'), { tone: 'success' });
        }}
      >
        <p className="text-caption text-ink3">{t('common.simulated')}</p>
      </Dialog>
    </Screen>
  );
}
