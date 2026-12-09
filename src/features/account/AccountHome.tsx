import { useNavigate } from 'react-router-dom';
import {
  AudioLines,
  Award,
  Bell,
  Download,
  Globe,
  GraduationCap,
  Info,
  KeyRound,
  Languages,
  HeartHandshake,
  LifeBuoy,
  LogOut,
  MessageSquareText,
  MessagesSquare,
  NotebookPen,
  Palette,
  ShieldCheck,
  Smartphone,
  Ticket,
  type LucideIcon,
  UsersRound,
} from 'lucide-react';
import { Badge, BrandBar, ChevronEnd, Dialog, IconTile, ListGroup, ListRow, Screen, SectionHeader, Skeleton, SkeletonList, StateSwitch, useDisclosure, useScreenState } from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import { bridge } from '@/state/bridge';
import { useDb } from '@/state/db';
import { useCommunityUnread } from '@/features/community/store';
import { useLifestyleOverview } from '@/features/lifestyle/overview';
import { useOverallStats } from '@/state/selectors';
import { useSession } from '@/state/session';
import { useSettings } from '@/state/settings';
import { APP_VERSION } from './AboutScreen';
import { zoneLabelKey } from './settings/RegionScreen';
import { LearnerAvatar, Ltr, type TileTone } from './shared';

function MenuRow({ icon, tone, title, value, badge, onClick }: { icon: LucideIcon; tone: TileTone; title: string; value?: string; badge?: string; onClick: () => void }) {
  return (
    <ListRow
      leading={<IconTile icon={icon} tone={tone} size={36} />}
      title={title}
      titleClassName="whitespace-normal"
      meta={value}
      trailing={badge ? <Badge tone="brand">{badge}</Badge> : undefined}
      chevron
      onClick={onClick}
    />
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="min-w-0 flex-1 border-s border-line px-1 py-3 text-center first:border-s-0">
      <p className="tnum text-heading font-bold text-ink">{value}</p>
      <p className="mt-0.5 text-micro font-medium text-ink3">{label}</p>
    </div>
  );
}

export function AccountHome() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const screen = useScreenState('account.home');
  const signOut = useDisclosure();

  const learner = useDb((s) => s.learner);
  const stats = useOverallStats();
  const notesCount = useDb((s) => s.notes.length + s.bookmarks.length);
  const downloadsCount = useDb((s) => s.downloads.length);
  const downloadsMb = useDb((s) => s.downloads.reduce((n, x) => n + x.sizeMb, 0));
  const unreadFeedback = useDb((s) => s.feedback.reduce((n, x) => n + (x.read ? 0 : 1), 0));
  const unreadMessages = useDb((s) => s.threads.reduce((n, x) => n + x.unread, 0));
  const communityUnread = useCommunityUnread();
  const lifeWaiting = useLifestyleOverview().waiting;
  const twoFactor = useDb((s) => s.security.twoFactorEnabled);
  const devicesCount = useDb((s) => s.devices.length);
  const openTickets = useDb((s) => s.tickets.reduce((n, x) => n + (x.status === 'closed' ? 0 : 1), 0));

  const lang = useSettings((s) => s.lang);
  const theme = useSettings((s) => s.theme);
  const timezone = useSettings((s) => s.timezone);
  const narrationLang = useSettings((s) => s.narrationLang);
  const notifOn = useSettings((s) => s.notif.push || s.notif.email || s.notif.inApp);

  const national = bridge.nationalSummary?.();
  const showNational = national?.available !== false;

  return (
    <Screen bar={<BrandBar title={t('account.title')} />}>
      <StateSwitch
        {...screen}
        skeleton={
          <div className="space-y-6" aria-busy="true">
            <Skeleton className="h-36 w-full rounded-card" />
            <SkeletonList rows={5} />
          </div>
        }
      >
        <div className="overflow-hidden rounded-card border border-line bg-surface">
          <button type="button" onClick={() => navigate('/account/profile')} className="press flex w-full items-center gap-3 p-4 text-start active:bg-sunken">
            <LearnerAvatar size={56} />
            <span className="min-w-0 flex-1">
              <span className="auto-dir block truncate text-heading font-bold text-ink">{L(learner.name)}</span>
              <span className="mt-0.5 block truncate text-caption text-ink2">
                {L(learner.grade)} · {L(learner.section)}
              </span>
              <span className="mt-0.5 block truncate text-caption text-ink3">
                {t('account.home.studentId')} <Ltr>{learner.studentId}</Ltr>
              </span>
            </span>
            <ChevronEnd />
          </button>
          <div className="flex border-t border-line">
            <Stat value={fmt.num(learner.xp)} label={t('account.home.stats.xp')} />
            <Stat value={fmt.num(stats.streak)} label={t('account.home.stats.streak')} />
            <Stat value={fmt.num(stats.coursesCompleted)} label={t('account.home.stats.courses')} />
            <Stat value={fmt.num(stats.certificatesEarned)} label={t('account.home.stats.certificates')} />
          </div>
        </div>

        <section className="space-y-2">
          <SectionHeader title={t('account.home.groups.learning')} />
          <ListGroup>
            <MenuRow icon={NotebookPen} tone="orange" title={t('account.home.notes')} value={notesCount ? fmt.num(notesCount) : undefined} onClick={() => navigate('/account/notes')} />
            <MenuRow
              icon={Download}
              tone="cyan"
              title={t('account.home.downloads')}
              value={downloadsCount ? t('account.home.downloadsValue', { n: downloadsCount, size: fmt.fileSize(downloadsMb * 1024) }) : undefined}
              onClick={() => navigate('/account/downloads')}
            />
            <MenuRow
              icon={MessageSquareText}
              tone="green"
              title={t('account.home.feedback')}
              badge={unreadFeedback ? t('account.home.newCount', { n: unreadFeedback }) : undefined}
              onClick={() => navigate('/teachers/feedback')}
            />
            <MenuRow
              icon={MessagesSquare}
              tone="blue"
              title={t('account.home.messages')}
              badge={unreadMessages ? t('account.home.newCount', { n: unreadMessages }) : undefined}
              onClick={() => navigate('/teachers/messages')}
            />
            <MenuRow icon={UsersRound} tone="cyan" title={t('common.community')} badge={communityUnread ? t('account.home.newCount', { n: communityUnread }) : undefined} onClick={() => navigate('/community')} />
            <MenuRow icon={HeartHandshake} tone="orange" title={t('lifestyle.title')} badge={lifeWaiting ? t('account.home.newCount', { n: lifeWaiting }) : undefined} onClick={() => navigate('/lifestyle')} />
            {showNational && <MenuRow icon={GraduationCap} tone="navy" title={t('account.home.national')} onClick={() => navigate('/national')} />}
            <MenuRow
              icon={Award}
              tone="amber"
              title={t('account.home.certificates')}
              value={stats.certificatesEarned ? fmt.num(stats.certificatesEarned) : undefined}
              onClick={() => navigate('/progress/certificates')}
            />
          </ListGroup>
        </section>

        <section className="space-y-2">
          <SectionHeader title={t('account.home.groups.preferences')} />
          <ListGroup>
            <MenuRow icon={Languages} tone="slate" title={t('account.home.language')} value={t(`account.lang.${lang}`)} onClick={() => navigate('/account/settings/language')} />
            <MenuRow icon={Palette} tone="slate" title={t('account.home.appearance')} value={t(`account.appearance.theme.${theme}`)} onClick={() => navigate('/account/settings/appearance')} />
            <MenuRow icon={Globe} tone="slate" title={t('account.home.region')} value={t(zoneLabelKey(timezone))} onClick={() => navigate('/account/settings/region')} />
            <MenuRow icon={AudioLines} tone="slate" title={t('account.home.narration')} value={t(`account.lang.${narrationLang}`)} onClick={() => navigate('/account/settings/narration')} />
            <MenuRow icon={Bell} tone="slate" title={t('account.home.notifications')} value={t(notifOn ? 'account.on' : 'account.off')} onClick={() => navigate('/account/settings/notifications')} />
          </ListGroup>
        </section>

        <section className="space-y-2">
          <SectionHeader title={t('account.home.groups.security')} />
          <ListGroup>
            <MenuRow icon={KeyRound} tone="slate" title={t('account.home.password')} onClick={() => navigate('/account/security')} />
            <MenuRow
              icon={ShieldCheck}
              tone={twoFactor ? 'green' : 'slate'}
              title={t('account.home.twoFactor')}
              value={t(twoFactor ? 'account.on' : 'account.off')}
              onClick={() => navigate('/account/security/two-factor')}
            />
            <MenuRow icon={Smartphone} tone="slate" title={t('account.home.devices')} value={fmt.num(devicesCount)} onClick={() => navigate('/account/security/devices')} />
          </ListGroup>
        </section>

        <section className="space-y-2">
          <SectionHeader title={t('account.home.groups.support')} />
          <ListGroup>
            <MenuRow icon={LifeBuoy} tone="slate" title={t('account.home.help')} onClick={() => navigate('/account/help')} />
            <MenuRow
              icon={Ticket}
              tone="slate"
              title={t('account.home.tickets')}
              badge={openTickets ? t('account.home.openCount', { n: openTickets }) : undefined}
              onClick={() => navigate('/account/help/tickets')}
            />
            <MenuRow icon={Info} tone="slate" title={t('account.home.about')} onClick={() => navigate('/account/about')} />
          </ListGroup>
        </section>

        <div className="space-y-3">
          <ListGroup>
            <ListRow leading={<IconTile icon={LogOut} tone="red" size={36} />} title={t('account.home.signOut')} destructive onClick={signOut.show} />
          </ListGroup>
          <p className="text-center text-micro text-ink3">
            {t('common.appName')} · {t('account.about.versionValue', { v: APP_VERSION })}
          </p>
        </div>
      </StateSwitch>

      <Dialog
        open={signOut.open}
        onClose={signOut.hide}
        tone="danger"
        icon={LogOut}
        title={t('account.home.signOutTitle')}
        body={t('account.home.signOutBody')}
        confirmLabel={t('account.home.signOut')}
        onConfirm={() => {
          signOut.hide();
          useSession.getState().signOut();
          navigate('/login', { replace: true });
        }}
      />
    </Screen>
  );
}
