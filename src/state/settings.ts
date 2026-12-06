import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Lang } from '@/data/types';

export type ThemePref = 'light' | 'dark' | 'system';
export type DateFormat = 'dmy' | 'mdy' | 'ymd';

export interface NotificationPrefs {
  push: boolean;
  email: boolean;
  inApp: boolean;
  deadlines: boolean;
  liveSessions: boolean;
  grades: boolean;
  teacherMessages: boolean;
  certificates: boolean;
  quietHours: boolean;
}

export interface Settings {
  lang: Lang;
  theme: ThemePref;
  textScale: 1 | 1.15 | 1.3;
  /** 'auto' follows the device; otherwise an IANA zone. */
  timezone: string;
  dateFormat: DateFormat;
  hour12: boolean;
  weekStartsOn: 0 | 1 | 6;
  narrationLang: Lang;
  narrationVoice: 'female' | 'male';
  captions: boolean;
  playbackRate: number;
  autoplayNext: boolean;
  reduceMotion: boolean;
  biometricLock: boolean;
  notif: NotificationPrefs;
}

export const defaultSettings: Settings = {
  lang: 'en',
  theme: 'light',
  textScale: 1,
  timezone: 'auto',
  dateFormat: 'dmy',
  hour12: true,
  weekStartsOn: 0,
  narrationLang: 'en',
  narrationVoice: 'female',
  captions: true,
  playbackRate: 1,
  autoplayNext: true,
  reduceMotion: false,
  biometricLock: false,
  notif: {
    push: true,
    email: true,
    inApp: true,
    deadlines: true,
    liveSessions: true,
    grades: true,
    teacherMessages: true,
    certificates: true,
    quietHours: false,
  },
};

interface SettingsStore extends Settings {
  set: (patch: Partial<Settings>) => void;
  setNotif: (patch: Partial<NotificationPrefs>) => void;
  reset: () => void;
}

export const useSettings = create<SettingsStore>()(
  persist(
    (set) => ({
      ...defaultSettings,
      // Narration follows the interface language until the learner picks a different one on purpose.
      set: (patch) => set((s) => (patch.lang && patch.narrationLang === undefined && s.narrationLang === s.lang ? { ...patch, narrationLang: patch.lang } : patch)),
      setNotif: (patch) => set((s) => ({ notif: { ...s.notif, ...patch } })),
      reset: () => set({ ...defaultSettings }),
    }),
    { name: 'misct.settings', version: 1 },
  ),
);

export const resolveTheme = (pref: ThemePref): 'light' | 'dark' =>
  pref === 'system' ? (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : pref;
