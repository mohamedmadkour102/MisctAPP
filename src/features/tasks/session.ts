import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useBack } from '@/components';
import type { Attempt, ID } from '@/data/types';
import { discardAttempt, startAttempt, submitAttempt, type AttemptOutcome } from '@/state/actions';
import { getDb, useDb } from '@/state/db';
import { popGuardThen } from './guard';

export interface AttemptSession {
  /** The attempt being worked on; undefined while starting or once it has been submitted / discarded. */
  attempt?: Attempt;
  /** Scores the attempt in the store and replaces the runner with the result screen. */
  submit: (auto?: boolean) => AttemptOutcome | undefined;
  /** Leaves the runner; with discard = true the attempt is deleted and does not count. */
  leave: (discard: boolean) => void;
}

/**
 * Lifecycle shared by the quiz runner and the practice runner: start or resume the attempt on mount,
 * and make sure every way out (submit, time up, leave, discard, an outside reset) lands on the right
 * screen without leaving the runner behind in history.
 */
export function useAttemptSession(kind: 'assessment' | 'exercise', refId: ID, introPath: string, timed = false): AttemptSession {
  const navigate = useNavigate();
  const goBack = useBack(introPath);
  const [attemptId, setAttemptId] = useState<ID | null>(null);
  const attempt = useDb((s) => (attemptId ? s.attempts[attemptId] : undefined));
  const leaving = useRef(false);

  useEffect(() => {
    const db = getDb();
    const exists = kind === 'assessment' ? !!db.assessments[refId] : !!db.exercises[refId];
    const started = exists ? startAttempt(kind, refId, { timed }) : undefined;
    if (started) setAttemptId(started);
    else navigate(introPath, { replace: true });
    // the attempt is started once per visit; `timed` only matters for a brand-new exercise attempt
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, refId]);

  // The attempt changed underneath us (demo reset, submitted from another screen): move on.
  useEffect(() => {
    if (!attemptId || leaving.current) return;
    if (!attempt) {
      leaving.current = true;
      popGuardThen(() => navigate(introPath, { replace: true }));
    } else if (attempt.status === 'submitted') {
      leaving.current = true;
      popGuardThen(() => navigate(`/learning/attempt/${attempt.id}`, { replace: true }));
    }
  }, [attempt, attemptId, introPath, navigate]);

  const submit = useCallback(
    (auto = false) => {
      if (!attemptId) return undefined;
      leaving.current = true;
      const outcome = submitAttempt(attemptId, { auto });
      if (!outcome) {
        leaving.current = false;
        return undefined;
      }
      popGuardThen(() => navigate(`/learning/attempt/${attemptId}`, { replace: true, state: { fresh: true } }));
      return outcome;
    },
    [attemptId, navigate],
  );

  const leave = useCallback(
    (discard: boolean) => {
      leaving.current = true;
      if (discard && attemptId) discardAttempt(attemptId);
      popGuardThen(goBack);
    },
    [attemptId, goBack],
  );

  return { attempt: attempt?.status === 'inProgress' ? attempt : undefined, submit, leave };
}
