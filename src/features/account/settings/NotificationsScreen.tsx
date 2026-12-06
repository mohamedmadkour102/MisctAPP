import { Award, BellRing, CalendarClock, ClipboardCheck, Inbox, Mail, MessageCircle, MoonStar, Video } from 'lucide-react';
import { Button, Dialog, NavBar, Notice, Screen, TextField, showPush, toast, useDisclosure } from '@/components';
import { useLang, useT } from '@/i18n';
import type { Lang } from '@/data/types';
import { useDb } from '@/state/db';
import { useSettings } from '@/state/settings';
import { Group, Ltr, ToggleRow } from '../shared';
import { useAccountStore } from '../store';

/** "22:00" → "10:00 PM" / "22:00" in the learner's clock format (a wall-clock time, so no time zone applies). */
function formatClock(hhmm: string, lang: Lang, hour12: boolean): string {
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-u-nu-latn' : 'en-GB', { timeZone: 'UTC', hour: 'numeric', minute: '2-digit', hour12 }).format(new Date(Date.UTC(2026, 0, 1, h, m)));
}

export function NotificationsScreen() {
  const t = useT();
  const lang = useLang();
  const hour12 = useSettings((s) => s.hour12);
  const notif = useSettings((s) => s.notif);
  const setNotif = useSettings((s) => s.setNotif);
  const email = useDb((s) => s.learner.email);
  const quietFrom = useAccountStore((s) => s.quietFrom);
  const quietTo = useAccountStore((s) => s.quietTo);
  const setAccount = useAccountStore((s) => s.set);
  const permission = useDisclosure();

  const anyChannel = notif.push || notif.email || notif.inApp;
  const appName = t('common.appName');

  const togglePush = (on: boolean) => {
    if (on) permission.show();
    else setNotif({ push: false });
  };

  const sendTest = () => {
    const title = t('account.notifications.test.title');
    const body = t('account.notifications.test.body');
    if (notif.push) showPush({ title, body });
    else if (notif.inApp) toast(`${title} — ${body}`);
    else if (notif.email) toast(t('account.notifications.test.emailOnly', { email }));
    else toast(t('account.notifications.allOffTitle'));
  };

  return (
    <Screen bar={<NavBar title={t('account.notifications.title')} fallback="/account" />}>
      {!anyChannel && (
        <Notice tone="warning" icon={BellRing} title={t('account.notifications.allOffTitle')}>
          {t('account.notifications.allOffBody')}
        </Notice>
      )}

      <Group title={t('account.notifications.channels')} footnote={t('account.notifications.channelsNote')}>
        <ToggleRow icon={BellRing} tone="orange" title={t('account.notifications.push')} subtitle={t('account.notifications.pushHint')} checked={notif.push} onChange={togglePush} />
        <ToggleRow icon={Mail} tone="cyan" title={t('account.notifications.email')} subtitle={<Ltr className="break-all">{email}</Ltr>} checked={notif.email} onChange={(v) => setNotif({ email: v })} />
        <ToggleRow icon={Inbox} tone="blue" title={t('account.notifications.inApp')} subtitle={t('account.notifications.inAppHint')} checked={notif.inApp} onChange={(v) => setNotif({ inApp: v })} />
      </Group>

      <Group title={t('account.notifications.topics')} footnote={anyChannel ? t('account.notifications.topicsNote') : t('account.notifications.topicsDisabled')}>
        <ToggleRow icon={CalendarClock} title={t('account.notifications.deadlines')} subtitle={t('account.notifications.deadlinesHint')} checked={notif.deadlines} disabled={!anyChannel} onChange={(v) => setNotif({ deadlines: v })} />
        <ToggleRow icon={Video} title={t('account.notifications.liveSessions')} subtitle={t('account.notifications.liveSessionsHint')} checked={notif.liveSessions} disabled={!anyChannel} onChange={(v) => setNotif({ liveSessions: v })} />
        <ToggleRow icon={ClipboardCheck} title={t('account.notifications.grades')} subtitle={t('account.notifications.gradesHint')} checked={notif.grades} disabled={!anyChannel} onChange={(v) => setNotif({ grades: v })} />
        <ToggleRow icon={MessageCircle} title={t('account.notifications.teacherMessages')} subtitle={t('account.notifications.teacherMessagesHint')} checked={notif.teacherMessages} disabled={!anyChannel} onChange={(v) => setNotif({ teacherMessages: v })} />
        <ToggleRow icon={Award} title={t('account.notifications.certificates')} subtitle={t('account.notifications.certificatesHint')} checked={notif.certificates} disabled={!anyChannel} onChange={(v) => setNotif({ certificates: v })} />
      </Group>

      <section className="space-y-3">
        <Group
          title={t('account.notifications.quiet')}
          footnote={
            notif.quietHours ? (
              <>
                {t('account.notifications.quietActive')} <Ltr>{formatClock(quietFrom, lang, hour12)}</Ltr> – <Ltr>{formatClock(quietTo, lang, hour12)}</Ltr>
              </>
            ) : (
              t('account.notifications.quietNote')
            )
          }
        >
          <ToggleRow icon={MoonStar} title={t('account.notifications.quietHours')} subtitle={t('account.notifications.quietHint')} checked={notif.quietHours} onChange={(v) => setNotif({ quietHours: v })} />
        </Group>
        {notif.quietHours && (
          <div className="grid grid-cols-2 gap-3">
            <TextField label={t('account.notifications.quietFrom')} type="time" value={quietFrom} onChange={(e) => e.target.value && setAccount({ quietFrom: e.target.value })} />
            <TextField label={t('account.notifications.quietTo')} type="time" value={quietTo} onChange={(e) => e.target.value && setAccount({ quietTo: e.target.value })} />
          </div>
        )}
      </section>

      <section className="space-y-2">
        <Button variant="outline" block icon={BellRing} onClick={sendTest}>
          {t('account.notifications.test.action')}
        </Button>
        <p className="px-1 text-center text-caption text-ink3">{t('account.notifications.test.note')}</p>
      </section>

      <Dialog
        open={permission.open}
        onClose={() => {
          permission.hide();
          toast(t('account.notifications.permission.denied'));
        }}
        icon={BellRing}
        title={t('account.notifications.permission.title', { app: appName })}
        body={t('account.notifications.permission.body')}
        confirmLabel={t('account.notifications.permission.allow')}
        cancelLabel={t('account.notifications.permission.deny')}
        onConfirm={() => {
          permission.hide();
          setNotif({ push: true });
          toast(t('account.notifications.permission.granted'), { tone: 'success' });
        }}
      >
        <p className="text-caption text-ink3">{t('common.simulated')}</p>
      </Dialog>
    </Screen>
  );
}
