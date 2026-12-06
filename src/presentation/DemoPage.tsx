import { NavBar, Notice, Screen } from '@/components';
import { useCommandRunner } from '@/app/commands';
import { useT } from '@/i18n';
import { useSession } from '@/state/session';
import { ControlPanel } from './ControlPanel';

/** Prototype controls for small screens (no desktop shell). Not linked from the learner navigation. */
export function DemoPage() {
  const t = useT();
  const run = useCommandRunner();
  const signedIn = useSession((s) => s.status === 'signedIn');
  return (
    <Screen padded={false} tone="surface" bar={<NavBar title={t('presentation.title')} fallback={signedIn ? '/account/about' : '/login'} />}>
      <div className="px-5 pt-4">
        <Notice tone="info">{t('presentation.pageNote')}</Notice>
      </div>
      <ControlPanel send={run} />
    </Screen>
  );
}
