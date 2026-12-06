import { Compass } from 'lucide-react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { BrandBar, IconButton, Tabs } from '@/components';
import { useT } from '@/i18n';
import { useOpenTasks, useSessions } from '@/state/selectors';

type HubTab = 'courses' | 'live' | 'tasks';

/**
 * Learning tab root: one bar, three sections. Each section component renders inside the padded,
 * scrolling area below the tabs — it must not wrap itself in <Screen>.
 */
export function LearningHub() {
  const t = useT();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const value = (pathname.split('/')[2] as HubTab) || 'courses';
  const liveNow = useSessions().filter((s) => s.status === 'live').length;
  const open = useOpenTasks().length;

  return (
    <div className="flex h-full min-h-0 flex-col bg-app">
      <BrandBar title={t('common.tabs.learning')} actions={<IconButton icon={Compass} tone="on" label={t('learning.explore.title')} onClick={() => navigate('/learning/explore')} />} />
      <Tabs<HubTab>
        value={value}
        onChange={(v) => navigate(`/learning/${v}`, { replace: true })}
        items={[
          { value: 'courses', label: t('learning.hub.courses') },
          { value: 'live', label: t('learning.hub.live'), count: liveNow },
          { value: 'tasks', label: t('learning.hub.tasks'), count: open },
        ]}
      />
      <main key={value} className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain">
        <div className="animate-fade-in space-y-6 px-4 pb-8 pt-4">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
