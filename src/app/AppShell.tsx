import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { OfflineBanner, PushHost, TabBar, ToastHost } from '@/components';
import { useT } from '@/i18n';
import { sweepExpiredAttempts } from '@/state/actions';
import { useDemo } from '@/state/demo';
import { useSession } from '@/state/session';
import { useShellBridge } from './commands';

/** The five tab roots keep the bottom navigation; pushed screens take the whole height. */
const TAB_ROOTS = /^\/(home|calendar|progress|account|learning\/(courses|live|tasks))\/?$/;

/** Frame shared by every route: width cap, offline banner, global overlays, shell commands. */
export function AppFrame() {
  const t = useT();
  const { pathname } = useLocation();
  const offline = useDemo((s) => s.forced === 'offline');
  const signedIn = useSession((s) => s.status === 'signedIn');
  const showTabs = signedIn && TAB_ROOTS.test(pathname);
  useShellBridge();

  return (
    <div className="mx-auto flex h-full w-full max-w-app flex-col overflow-hidden bg-app md:border-x md:border-line">
      {offline && signedIn && <OfflineBanner />}
      <div className="min-h-0 flex-1">
        <Outlet />
      </div>
      {showTabs && <TabBar />}
      <ToastHost bottomOffset={showTabs ? 76 : 16} />
      <PushHost appName={t('common.appName')} />
    </div>
  );
}

/** Everything behind sign-in. An expired session keeps the address so the learner returns to it. */
export function RequireAuth() {
  const status = useSession((s) => s.status);
  const location = useLocation();
  useEffect(() => {
    if (status === 'signedIn') sweepExpiredAttempts();
  }, [status]);
  if (status === 'expired') return <Navigate to="/session-expired" replace />;
  if (status !== 'signedIn') return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}
