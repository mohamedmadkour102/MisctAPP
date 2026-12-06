import { Trash2 } from 'lucide-react';
import type { RouteObject } from 'react-router-dom';
import { Dialog, IconButton, NavBar, useDisclosure } from '@/components';
import { useT } from '@/i18n';
import { clearYara } from '@/state/actions';
import { YaraChat } from './YaraChat';

function YaraScreen() {
  const t = useT();
  const confirm = useDisclosure();
  return (
    <div className="flex h-full min-h-0 flex-col bg-app animate-page-in">
      <NavBar title={t('yara.title')} subtitle={t('yara.subtitle')} actions={<IconButton icon={Trash2} label={t('yara.clear')} onClick={confirm.show} />} />
      <div className="min-h-0 flex-1">
        <YaraChat context="global" />
      </div>
      <Dialog
        open={confirm.open}
        onClose={confirm.hide}
        tone="danger"
        icon={Trash2}
        title={t('yara.clearTitle')}
        body={t('yara.clearBody')}
        confirmLabel={t('yara.clear')}
        onConfirm={() => {
          clearYara('global');
          confirm.hide();
        }}
      />
    </div>
  );
}

export const yaraRoutes: RouteObject[] = [{ path: '/yara', element: <YaraScreen /> }];
