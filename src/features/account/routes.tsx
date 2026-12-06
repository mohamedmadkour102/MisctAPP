import type { RouteObject } from 'react-router-dom';
import { AboutScreen } from './AboutScreen';
import { AccountHome } from './AccountHome';
import { HelpScreen } from './help/HelpScreen';
import { NewTicketScreen } from './help/NewTicketScreen';
import { TicketScreen } from './help/TicketScreen';
import { TicketsScreen } from './help/TicketsScreen';
import { NoteDetailScreen } from './notes/NoteDetailScreen';
import { NotesScreen } from './notes/NotesScreen';
import { EditProfileScreen } from './profile/EditProfileScreen';
import { ProfileScreen } from './profile/ProfileScreen';
import { DevicesScreen } from './security/DevicesScreen';
import { PasswordScreen } from './security/PasswordScreen';
import { SecurityScreen } from './security/SecurityScreen';
import { TwoFactorScreen } from './security/TwoFactorScreen';
import { AppearanceScreen } from './settings/AppearanceScreen';
import { LanguageScreen } from './settings/LanguageScreen';
import { NarrationScreen } from './settings/NarrationScreen';
import { NotificationsScreen } from './settings/NotificationsScreen';
import { RegionScreen } from './settings/RegionScreen';

/** Account tab (blueprint section 4, "M — حسابي"). `/account/downloads` belongs to the lesson module. */
export const accountRoutes: RouteObject[] = [
  { path: '/account', element: <AccountHome /> },

  { path: '/account/profile', element: <ProfileScreen /> },
  { path: '/account/profile/edit', element: <EditProfileScreen /> },

  { path: '/account/notes', element: <NotesScreen /> },
  { path: '/account/notes/:id', element: <NoteDetailScreen /> },

  { path: '/account/settings/language', element: <LanguageScreen /> },
  { path: '/account/settings/appearance', element: <AppearanceScreen /> },
  { path: '/account/settings/region', element: <RegionScreen /> },
  { path: '/account/settings/narration', element: <NarrationScreen /> },
  { path: '/account/settings/notifications', element: <NotificationsScreen /> },

  { path: '/account/security', element: <SecurityScreen /> },
  { path: '/account/security/password', element: <PasswordScreen /> },
  { path: '/account/security/two-factor', element: <TwoFactorScreen /> },
  { path: '/account/security/devices', element: <DevicesScreen /> },

  { path: '/account/help', element: <HelpScreen /> },
  { path: '/account/help/tickets', element: <TicketsScreen /> },
  { path: '/account/help/tickets/new', element: <NewTicketScreen /> },
  { path: '/account/help/tickets/:id', element: <TicketScreen /> },

  { path: '/account/about', element: <AboutScreen /> },
];
