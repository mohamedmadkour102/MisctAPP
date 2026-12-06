import { useMemo, useState } from 'react';
import { useNavigate, type RouteObject } from 'react-router-dom';
import { Award, BellOff, BookOpen, CalendarClock, CheckCheck, GraduationCap, Info, MessageSquareText, Trophy, Video, type LucideIcon } from 'lucide-react';
import { Avatar, EmptyState, IconButton, IconTile, NavBar, Screen, SkeletonList, StateSwitch, Tabs, cn, useAction, useScreenState } from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import { isSameDay } from '@/lib/time';
import type { AppNotification, NotificationType } from '@/data/types';
import { markAllNotificationsRead, markNotificationRead } from '@/state/actions';
import { useDb } from '@/state/db';

type Filter = 'all' | 'unread' | 'teachers';

const typeIcon: Record<NotificationType, { icon: LucideIcon; tone: 'cyan' | 'orange' | 'green' | 'slate' | 'amber' | 'red' | 'blue' }> = {
  teacher: { icon: MessageSquareText, tone: 'blue' },
  live: { icon: Video, tone: 'cyan' },
  deadline: { icon: CalendarClock, tone: 'orange' },
  grade: { icon: GraduationCap, tone: 'green' },
  certificate: { icon: Award, tone: 'amber' },
  achievement: { icon: Trophy, tone: 'orange' },
  course: { icon: BookOpen, tone: 'slate' },
  system: { icon: Info, tone: 'slate' },
};

function Row({ n, onOpen }: { n: AppNotification; onOpen: () => void }) {
  const L = useL();
  const fmt = useFmt();
  const t = useT();
  const teacher = useDb((s) => (n.teacherId ? s.teachers[n.teacherId] : undefined));
  const meta = typeIcon[n.type];
  return (
    <button type="button" onClick={onOpen} className={cn('press flex w-full items-start gap-3 px-4 py-3.5 text-start active:bg-sunken', !n.read && 'bg-tint-blue/60')}>
      {teacher ? <Avatar name={L(teacher.name)} tone={teacher.tone} size={40} /> : <IconTile icon={meta.icon} tone={meta.tone} />}
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <span className={cn('auto-dir min-w-0 flex-1 text-body text-ink', n.read ? 'font-medium' : 'font-semibold')}>{L(n.title)}</span>
          <span className="tnum shrink-0 text-micro text-ink3">{fmt.rel(n.at)}</span>
        </span>
        <span className="auto-dir mt-0.5 line-clamp-2 text-caption text-ink2">{L(n.body)}</span>
      </span>
      {!n.read && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-orange" aria-label={t('common.unread')} />}
    </button>
  );
}

/** H2 — notification centre. Opening an item marks it read and deep-links to the related screen. */
function Notifications() {
  const t = useT();
  const navigate = useNavigate();
  const screen = useScreenState('notifications');
  const items = useDb((s) => s.notifications);
  const [filter, setFilter] = useState<Filter>('all');

  const unread = items.filter((n) => !n.read).length;
  const fromTeachers = items.filter((n) => n.type === 'teacher');
  const shown = useMemo(() => (filter === 'unread' ? items.filter((n) => !n.read) : filter === 'teachers' ? fromTeachers : items), [filter, items, fromTeachers]);
  const today = shown.filter((n) => isSameDay(n.at, new Date()));
  const earlier = shown.filter((n) => !isSameDay(n.at, new Date()));

  const markAll = useAction(() => markAllNotificationsRead(filter === 'teachers' ? (n) => n.type === 'teacher' : undefined), { success: t('notifications.allRead'), delay: 300, offlineOk: true });

  const open = (n: AppNotification) => {
    markNotificationRead(n.id);
    navigate(n.link);
  };

  const group = (title: string, list: AppNotification[]) =>
    list.length ? (
      <section>
        <h2 className="overline px-4 pb-2 pt-4">{title}</h2>
        <div className="divide-y divide-line border-y border-line bg-surface">
          {list.map((n) => (
            <Row key={n.id} n={n} onOpen={() => open(n)} />
          ))}
        </div>
      </section>
    ) : null;

  return (
    <Screen
      padded={false}
      bar={
        <>
          <NavBar
            title={t('common.notifications')}
            border={false}
            actions={<IconButton icon={CheckCheck} label={t('notifications.markAll')} disabled={!shown.some((n) => !n.read) || markAll.pending} onClick={() => void markAll.run()} />}
          />
          <Tabs<Filter>
            value={filter}
            onChange={setFilter}
            items={[
              { value: 'all', label: t('notifications.tabs.all') },
              { value: 'unread', label: t('notifications.tabs.unread'), count: unread },
              { value: 'teachers', label: t('notifications.tabs.teachers'), count: fromTeachers.filter((n) => !n.read).length },
            ]}
          />
        </>
      }
    >
      <StateSwitch
        {...screen}
        skeleton={
          <div className="p-4">
            <SkeletonList rows={6} />
          </div>
        }
      >
        {shown.length ? (
          <div className="pb-8">
            {group(t('common.today'), today)}
            {group(t('notifications.earlier'), earlier)}
          </div>
        ) : (
          <EmptyState
            icon={BellOff}
            title={t(filter === 'unread' ? 'notifications.empty.unreadTitle' : filter === 'teachers' ? 'notifications.empty.teachersTitle' : 'notifications.empty.allTitle')}
            body={t(filter === 'unread' ? 'notifications.empty.unreadBody' : 'notifications.empty.allBody')}
            actionLabel={filter !== 'all' ? t('notifications.showAll') : undefined}
            onAction={() => setFilter('all')}
          />
        )}
      </StateSwitch>
    </Screen>
  );
}

export const notificationRoutes: RouteObject[] = [{ path: '/notifications', element: <Notifications /> }];
