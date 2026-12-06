import { useMemo, useState } from 'react';
import { LogOut, Monitor, Smartphone, Tablet, type LucideIcon } from 'lucide-react';
import { Badge, Button, Dialog, IconButton, IconTile, ListGroup, NavBar, Notice, Screen, SectionHeader, SkeletonList, StateSwitch, useAction, useScreenState } from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import type { Device } from '@/data/types';
import { mutate, useDb } from '@/state/db';

const platformIcon: Record<Device['platform'], LucideIcon> = { ios: Smartphone, android: Smartphone, tablet: Tablet, web: Monitor };

function DeviceRow({ device, onSignOut }: { device: Device; onSignOut?: () => void }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  return (
    <div className="flex items-center gap-3 py-3 ps-4 pe-1">
      <IconTile icon={platformIcon[device.platform] ?? Monitor} tone={device.current ? 'green' : 'slate'} />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2">
          <span className="auto-dir min-w-0 truncate text-body font-medium text-ink">{device.name}</span>
          {device.current && <Badge tone="success">{t('account.devices.thisDevice')}</Badge>}
        </p>
        <p className="auto-dir mt-0.5 truncate text-caption text-ink3">
          {device.client} · {L(device.location)}
        </p>
        <p className="mt-0.5 text-caption text-ink3">{device.current ? t('account.devices.activeNow') : t('account.devices.lastActive', { when: fmt.rel(device.lastActiveAt) })}</p>
      </div>
      {onSignOut ? <IconButton icon={LogOut} flip tone="danger" size={20} label={t('account.devices.signOutDevice', { name: device.name })} onClick={onSignOut} /> : <span className="w-3" />}
    </div>
  );
}

export function DevicesScreen() {
  const t = useT();
  const screen = useScreenState('account.devices');
  const devices = useDb((s) => s.devices);
  const [target, setTarget] = useState<Device | null>(null);
  const [all, setAll] = useState(false);

  const current = useMemo(() => devices.filter((d) => d.current), [devices]);
  const others = useMemo(() => devices.filter((d) => !d.current).sort((a, b) => (a.lastActiveAt < b.lastActiveAt ? 1 : -1)), [devices]);

  const signOutOne = useAction(
    (id: string) => {
      mutate((d) => void (d.devices = d.devices.filter((x) => x.id !== id || x.current)), { sync: false });
      setTarget(null);
      return true;
    },
    { success: t('account.devices.signedOut') },
  );
  const signOutAll = useAction(
    () => {
      mutate((d) => void (d.devices = d.devices.filter((x) => x.current)), { sync: false });
      setAll(false);
      return true;
    },
    { success: t('account.devices.signedOutAll') },
  );

  return (
    <Screen bar={<NavBar title={t('account.devices.title')} fallback="/account/security" />}>
      <StateSwitch {...screen} skeleton={<SkeletonList rows={3} />}>
        <p className="text-body text-ink2">{t('account.devices.intro')}</p>

        {current.length > 0 && (
          <section className="space-y-2">
            <SectionHeader title={t('account.devices.current')} />
            <ListGroup>
              {current.map((d) => (
                <DeviceRow key={d.id} device={d} />
              ))}
            </ListGroup>
          </section>
        )}

        <section className="space-y-2">
          <SectionHeader title={t('account.devices.others')} count={others.length || undefined} />
          {others.length ? (
            <>
              <ListGroup>
                {others.map((d) => (
                  <DeviceRow key={d.id} device={d} onSignOut={() => setTarget(d)} />
                ))}
              </ListGroup>
              <div className="pt-2">
                <Button variant="dangerTonal" block icon={LogOut} onClick={() => setAll(true)}>
                  {t('account.devices.signOutAll')}
                </Button>
              </div>
            </>
          ) : (
            <Notice tone="success">{t('account.devices.onlyThis')}</Notice>
          )}
        </section>

        <p className="px-1 text-caption text-ink3">{t('account.devices.unknownHint')}</p>
      </StateSwitch>

      <Dialog
        open={!!target}
        onClose={() => setTarget(null)}
        tone="danger"
        icon={LogOut}
        title={t('account.devices.confirmTitle', { name: target?.name ?? '' })}
        body={t('account.devices.confirmBody')}
        confirmLabel={t('account.devices.signOut')}
        loading={signOutOne.pending}
        onConfirm={() => target && signOutOne.run(target.id)}
      />
      <Dialog
        open={all}
        onClose={() => setAll(false)}
        tone="danger"
        icon={LogOut}
        title={t('account.devices.confirmAllTitle')}
        body={t('account.devices.confirmAllBody', { count: others.length })}
        confirmLabel={t('account.devices.signOut')}
        loading={signOutAll.pending}
        onConfirm={() => signOutAll.run()}
      />
    </Screen>
  );
}
