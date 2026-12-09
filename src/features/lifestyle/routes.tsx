import type { RouteObject } from 'react-router-dom';
import { LifestyleHub } from './hub';
import { ParentLinkScreen } from './parentScreen';
import { startParentLink } from './parent';
import { routes as sportsRoutes } from './sports';
import { routes as healthRoutes } from './health';
import { routes as cultureRoutes } from './culture';
import { routes as foodRoutes } from './food';
import { routes as travelRoutes } from './travel';
import { routes as transportRoutes } from './transport';
import { routes as perksRoutes } from './perks';

export const lifestyleRoutes: RouteObject[] = [
  { path: '/lifestyle', element: <LifestyleHub /> },
  { path: '/lifestyle/parent', element: <ParentLinkScreen /> },
  ...sportsRoutes,
  ...healthRoutes,
  ...cultureRoutes,
  ...foodRoutes,
  ...travelRoutes,
  ...transportRoutes,
  ...perksRoutes,
];

// Every section above has registered its handler by now: settle what the parent was asked earlier.
startParentLink();
