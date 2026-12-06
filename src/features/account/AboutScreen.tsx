import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Lock, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { BottomSheet, Button, Dialog, IconTile, ListRow, LogoMark, NavBar, Notice, Screen, useAction, useDisclosure } from '@/components';
import { useL, useT } from '@/i18n';
import { resetDemo, useDb } from '@/state/db';
import { Group, InfoRow } from './shared';

export const APP_VERSION = '1.0.0';

type Doc = 'terms' | 'privacy';
const SECTIONS = [0, 1, 2, 3];

export function AboutScreen() {
  const t = useT();
  const L = useL();
  const navigate = useNavigate();
  const school = useDb((s) => s.learner.school);
  const [doc, setDoc] = useState<Doc | null>(null);
  const reset = useDisclosure();

  const doReset = useAction(
    () => {
      resetDemo();
      reset.hide();
      navigate('/home', { replace: true });
      return true;
    },
    { success: t('account.about.resetDone') },
  );

  return (
    <Screen bar={<NavBar title={t('account.about.title')} fallback="/account" />}>
      <header className="flex flex-col items-center px-2 pt-2 text-center">
        <span className="grid h-16 w-16 place-items-center rounded-card bg-bar">
          <LogoMark size={40} />
        </span>
        <h2 className="mt-3 text-title font-bold text-ink">{t('common.appName')}</h2>
        <p className="mt-0.5 text-caption text-ink3">{t('account.about.tagline')}</p>
      </header>

      <Group>
        <InfoRow label={t('account.about.version')} value={<span className="tnum">{t('account.about.versionValue', { v: APP_VERSION })}</span>} />
        <InfoRow label={t('account.about.madeFor')} value={L(school)} />
      </Group>

      <Notice tone="info" title={t('account.about.prototypeTitle')}>
        {t('account.about.prototypeBody')}
      </Notice>

      <Group title={t('account.about.legal')}>
        <ListRow leading={<IconTile icon={FileText} tone="slate" size={36} />} title={t('account.about.terms.title')} chevron onClick={() => setDoc('terms')} />
        <ListRow leading={<IconTile icon={Lock} tone="slate" size={36} />} title={t('account.about.privacy.title')} chevron onClick={() => setDoc('privacy')} />
      </Group>

      <Group title={t('account.about.prototype')} footnote={t('account.about.resetNote')}>
        <ListRow leading={<IconTile icon={SlidersHorizontal} tone="cyan" size={36} />} title={t('account.about.controls')} subtitle={t('account.about.controlsHint')} chevron onClick={() => navigate('/demo')} />
        <ListRow leading={<IconTile icon={RotateCcw} tone="red" size={36} />} title={t('account.about.reset')} destructive onClick={reset.show} />
      </Group>

      <p className="text-center text-micro text-ink3">{t('account.about.footer')}</p>

      <BottomSheet
        open={!!doc}
        onClose={() => setDoc(null)}
        title={doc ? t(`account.about.${doc}.title`) : undefined}
        subtitle={doc ? t(`account.about.${doc}.updated`) : undefined}
        footer={
          <Button block variant="secondary" onClick={() => setDoc(null)}>
            {t('common.gotIt')}
          </Button>
        }
      >
        {doc && (
          <div className="space-y-4">
            <p className="text-body text-ink2">{t(`account.about.${doc}.intro`)}</p>
            {SECTIONS.map((i) => (
              <section key={i}>
                <h3 className="text-body font-bold text-ink">{t(`account.about.${doc}.sections.${i}.title`)}</h3>
                <p className="mt-1 text-body text-ink2">{t(`account.about.${doc}.sections.${i}.body`)}</p>
              </section>
            ))}
            <p className="text-caption text-ink3">{t('account.about.summaryNote')}</p>
          </div>
        )}
      </BottomSheet>

      <Dialog
        open={reset.open}
        onClose={reset.hide}
        tone="danger"
        icon={RotateCcw}
        title={t('account.about.resetTitle')}
        body={t('account.about.resetBody')}
        confirmLabel={t('common.reset')}
        loading={doReset.pending}
        onConfirm={() => doReset.run()}
      />
    </Screen>
  );
}
