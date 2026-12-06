import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/** Simulated authentication. No credentials leave the browser and none are validated against a server. */
export type SessionStatus = 'signedOut' | 'signedIn' | 'expired';

interface SessionStore {
  status: SessionStatus;
  remember: boolean;
  email: string;
  /** Where to return after re-authenticating an expired session. */
  returnTo: string | null;
  signIn: (email: string, remember: boolean) => void;
  signOut: () => void;
  expire: (returnTo?: string) => void;
}

export const DEMO_EMAIL = 'ahmed.mansour@almanara.example';

export const useSession = create<SessionStore>()(
  persist(
    (set) => ({
      status: 'signedOut',
      remember: true,
      email: DEMO_EMAIL,
      returnTo: null,
      signIn: (email, remember) => set({ status: 'signedIn', email, remember, returnTo: null }),
      signOut: () => set({ status: 'signedOut', returnTo: null }),
      expire: (returnTo) => set({ status: 'expired', returnTo: returnTo ?? null }),
    }),
    { name: 'misct.session', version: 1 },
  ),
);
