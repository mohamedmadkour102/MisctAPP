import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ISO } from '@/data/types';
import { onDemoReset } from '@/state/bridge';

/**
 * Account-local state that has no home in the shared database or settings:
 * the two-factor enrolment (fake secret + backup codes) and the quiet-hours window.
 */
export interface TwoFactorEnrolment {
  secret: string;
  backupCodes: string[];
  enabledAt: ISO;
}

interface AccountStore {
  twoFactor: TwoFactorEnrolment | null;
  quietFrom: string;
  quietTo: string;
  set: (patch: Partial<Pick<AccountStore, 'twoFactor' | 'quietFrom' | 'quietTo'>>) => void;
}

const initial = { twoFactor: null, quietFrom: '22:00', quietTo: '07:00' } as const;

export const useAccountStore = create<AccountStore>()(
  persist(
    (set) => ({
      ...initial,
      set: (patch) => set(patch),
    }),
    { name: 'misct.account', version: 1 },
  ),
);

onDemoReset(() => useAccountStore.setState({ ...initial }));

/* ───────────── Generators for the simulated two-factor enrolment ───────────── */

const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function randomInts(n: number): number[] {
  const out = new Uint32Array(n);
  if (window.crypto?.getRandomValues) window.crypto.getRandomValues(out);
  else for (let i = 0; i < n; i++) out[i] = Math.floor(Math.random() * 0xffffffff);
  return Array.from(out);
}

/** A 16-character base32 string that looks like a TOTP secret. It protects nothing. */
export function makeSecret(): string {
  return randomInts(16)
    .map((x) => BASE32[x % 32])
    .join('');
}

/** Eight one-time backup codes in the form 4821-0937. */
export function makeBackupCodes(): string[] {
  return randomInts(8).map((x) => {
    const s = String(x % 100_000_000).padStart(8, '0');
    return `${s.slice(0, 4)}-${s.slice(4)}`;
  });
}

export const groupSecret = (secret: string) => secret.replace(/(.{4})/g, '$1 ').trim();
