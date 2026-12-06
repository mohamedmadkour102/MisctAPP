import { useSettings } from './settings';
import { useDemo } from './demo';
import { useSession } from './session';

/**
 * The presentation shell and the learner app run in two documents (shell + iframe) on one origin.
 * Persisted stores are re-read when the other document writes them, so language, theme and demo
 * controls stay in step in both directions.
 */
export function startStorageSync() {
  window.addEventListener('storage', (e) => {
    if (e.key === 'misct.settings') void useSettings.persist.rehydrate();
    if (e.key === 'misct.demo') void useDemo.persist.rehydrate();
    if (e.key === 'misct.session') void useSession.persist.rehydrate();
  });
}

/** Commands sent from the presentation shell to the embedded app. */
export type ShellCommand =
  | { type: 'misct:reset'; scenario: import('@/data/types').ScenarioId }
  | { type: 'misct:navigate'; path: string }
  | { type: 'misct:push'; notificationId?: string }
  | { type: 'misct:expire' }
  | { type: 'misct:grade' }
  | { type: 'misct:approve' };

export const isEmbedded = () => new URLSearchParams(window.location.search).has('embed');

/** Extra command: the shell tells the framed app how much room the simulated status bar / home indicator need. */
export type ChromeCommand = { type: 'misct:chrome'; top: number; bottom: number };
export type AnyShellCommand = ShellCommand | ChromeCommand;
