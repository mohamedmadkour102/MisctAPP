import type { RouteObject } from 'react-router-dom';
import { CreateGroup } from './create';
import { GroupScreen } from './group';
import { CommunityHub } from './hub';
import { SpaceScreen } from './space';

export const communityRoutes: RouteObject[] = [
  { path: '/community', element: <CommunityHub /> },
  { path: '/community/groups/new', element: <CreateGroup /> },
  { path: '/community/groups/:id', element: <GroupScreen /> },
  { path: '/community/spaces/:id', element: <SpaceScreen /> },
];
