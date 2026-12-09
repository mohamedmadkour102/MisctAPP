import { useCallback, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { showPush, toast } from '@/components';
import { translate, pickL } from '@/i18n';
import { approvePendingRequests, simulateIncomingNotification, simulateTeacherGrading } from '@/state/actions';
import { answerPendingParentRequests } from '@/features/lifestyle/parent';
import { resetDemo } from '@/state/db';
import { useDemo } from '@/state/demo';
import { useSession } from '@/state/session';
import { useSettings } from '@/state/settings';
import type { AnyShellCommand } from '@/state/sync';
import type { AppNotification } from '@/data/types';

/**
 * Executes a presentation command inside the learner app. Used both by the embedded app (commands
 * arrive from the shell via postMessage) and by the in-app /demo page (called directly).
 */
export function useCommandRunner() {
  const navigate = useNavigate();
  const location = useLocation();

  return useCallback(
    (cmd: AnyShellCommand) => {
      const lang = useSettings.getState().lang;
      const t = (key: string) => translate(lang, key);
      const signedIn = useSession.getState().status === 'signedIn';
      const push = (n: AppNotification | undefined, fallbackKey: string) => {
        if (!n) return toast(t(fallbackKey));
        showPush({ title: pickL(n.title, lang), body: pickL(n.body, lang), onOpen: () => navigate(n.link) });
      };
      switch (cmd.type) {
        case 'misct:reset':
          useDemo.getState().set({ scenario: cmd.scenario, forced: 'none' });
          resetDemo(cmd.scenario);
          if (signedIn) navigate('/home', { replace: true });
          toast(t('presentation.toast.reset'), { tone: 'success' });
          break;
        case 'misct:navigate':
          if (signedIn) navigate(cmd.path);
          else toast(t('presentation.toast.signInFirst'));
          break;
        case 'misct:push':
          if (!signedIn) return toast(t('presentation.toast.signInFirst'));
          push(simulateIncomingNotification(), 'presentation.toast.nothing');
          break;
        case 'misct:grade':
          if (!signedIn) return toast(t('presentation.toast.signInFirst'));
          push(simulateTeacherGrading(), 'presentation.toast.nothingToGrade');
          break;
        case 'misct:approve':
          if (!signedIn) return toast(t('presentation.toast.signInFirst'));
          {
            // the school approves course access; the parent answers what waits in the parent portal
            const answered = answerPendingParentRequests();
            const note = approvePendingRequests();
            if (note || !answered) push(note, 'presentation.toast.nothingToApprove');
          }
          break;
        case 'misct:expire':
          if (signedIn) useSession.getState().expire(location.pathname);
          break;
        case 'misct:chrome':
          document.documentElement.style.setProperty('--safe-top', `${cmd.top}px`);
          document.documentElement.style.setProperty('--safe-bottom', `${cmd.bottom}px`);
          break;
      }
    },
    [navigate, location.pathname],
  );
}

type Runner = (cmd: AnyShellCommand) => void;
interface BridgeHost {
  __misctRunner?: Runner | null;
  __misctBridge?: (e: MessageEvent) => void;
}

/**
 * Exactly one window listener, whatever the component tree does (remounts, strict mode, hot reload):
 * the listener is kept on the window and always calls the runner of the mounted app frame.
 */
function attachBridge() {
  const host = window as unknown as BridgeHost;
  if (host.__misctBridge) window.removeEventListener('message', host.__misctBridge);
  host.__misctBridge = (e: MessageEvent) => {
    if (e.origin !== window.location.origin) return;
    const data = e.data as AnyShellCommand | undefined;
    if (data && typeof data === 'object' && typeof data.type === 'string' && data.type.startsWith('misct:') && (data.type as string) !== 'misct:ready') host.__misctRunner?.(data);
  };
  window.addEventListener('message', host.__misctBridge);
}

/** Receive commands from the presentation shell (parent window) and announce readiness. */
export function useShellBridge() {
  const run = useCommandRunner();
  useEffect(() => {
    const host = window as unknown as BridgeHost;
    host.__misctRunner = run;
    if (!host.__misctBridge) attachBridge();
    return () => {
      if (host.__misctRunner === run) host.__misctRunner = null;
    };
  }, [run]);

  useEffect(() => {
    if (window.parent !== window) window.parent.postMessage({ type: 'misct:ready' }, window.location.origin);
  }, []);
}
