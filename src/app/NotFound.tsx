import { Compass } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { EmptyState, NavBar, Screen } from '@/components';
import { useT } from '@/i18n';

export function NotFound() {
  const t = useT();
  const navigate = useNavigate();
  return (
    <Screen bar={<NavBar title={t('home.notFound.title')} />}>
      <EmptyState icon={Compass} title={t('home.notFound.title')} body={t('home.notFound.body')} actionLabel={t('home.notFound.action')} onAction={() => navigate('/home', { replace: true })} />
    </Screen>
  );
}
