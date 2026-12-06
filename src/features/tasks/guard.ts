import { useCallback, useEffect, useRef } from 'react';

/**
 * Back-button guard for the immersive runners.
 *
 * The app uses a plain HashRouter (no data-router blockers), so the runner keeps one extra history
 * entry — a copy of its own — on top of the stack. The system / browser "back" pops that copy
 * (the address does not change, the runner stays mounted) and we ask the learner what to do.
 * Every programmatic exit goes through popGuardThen() so the copy never stays behind.
 */

const FLAG = '__runnerGuard';
let exiting = false;

const onGuard = (): boolean => !!(window.history.state as Record<string, unknown> | null)?.[FLAG];

/** Remove the guard entry (if we are on it) and then run the real navigation. */
export function popGuardThen(then: () => void) {
  if (!onGuard()) {
    then();
    return;
  }
  exiting = true;
  let settled = false;
  const finish = () => {
    if (settled) return;
    settled = true;
    window.removeEventListener('popstate', finish);
    window.clearTimeout(timer);
    exiting = false;
    then();
  };
  const timer = window.setTimeout(finish, 600);
  window.addEventListener('popstate', finish);
  window.history.back();
}

/**
 * Arms the guard while the component is mounted and calls onBack when the learner presses "back".
 * Returns a function that re-arms it (after "Keep going").
 */
export function useBackGuard(onBack: () => void): () => void {
  const cb = useRef(onBack);
  cb.current = onBack;

  const arm = useCallback(() => {
    if (onGuard()) return;
    const state = (window.history.state as Record<string, unknown> | null) ?? {};
    window.history.pushState({ ...state, [FLAG]: true }, '');
  }, []);

  useEffect(() => {
    arm();
    const onPop = () => {
      // our own exit, or the learner moved forward onto the guard again
      if (exiting || onGuard()) return;
      cb.current();
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [arm]);

  return arm;
}
