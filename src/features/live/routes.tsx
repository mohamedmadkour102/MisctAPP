import type { RouteObject } from 'react-router-dom';
import { SessionDetails } from './SessionDetails';
import { RoomRoute } from './room/Room';

export const liveRoutes: RouteObject[] = [
  { path: '/learning/live/:sessionId', element: <SessionDetails /> },
  { path: '/learning/live/:sessionId/room', element: <RoomRoute /> },
];
