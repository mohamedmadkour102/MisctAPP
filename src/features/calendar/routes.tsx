import type { RouteObject } from 'react-router-dom';
import { CalendarScreen } from './CalendarScreen';

export const calendarRoutes: RouteObject[] = [{ path: '/calendar', element: <CalendarScreen /> }];
