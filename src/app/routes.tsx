import { Navigate, type RouteObject } from 'react-router-dom';
import { AppFrame, RequireAuth } from './AppShell';
import { authRoutes } from '@/features/auth/routes';
import { homeRoutes } from '@/features/home/routes';
import { notificationRoutes } from '@/features/notifications/routes';
import { yaraRoutes } from '@/features/yara/routes';
import { teacherRoutes } from '@/features/teachers/routes';
import { LearningHub } from '@/features/learning/LearningHub';
import { CoursesTab } from '@/features/learning/CoursesTab';
import { learningRoutes } from '@/features/learning/routes';
import { lessonRoutes } from '@/features/lesson/routes';
import { LiveTab } from '@/features/live/LiveTab';
import { liveRoutes } from '@/features/live/routes';
import { TasksTab } from '@/features/tasks/TasksTab';
import { tasksRoutes } from '@/features/tasks/routes';
import { calendarRoutes } from '@/features/calendar/routes';
import { progressRoutes } from '@/features/progress/routes';
import { accountRoutes } from '@/features/account/routes';
import { nationalRoutes } from '@/features/national/routes';
import { communityRoutes } from '@/features/community/routes';
import { lifestyleRoutes } from '@/features/lifestyle/routes';
import { DemoPage } from '@/presentation/DemoPage';
import { NotFound } from './NotFound';

/**
 * Route map (hash-based so the build runs from any static host).
 * Each feature owns its sub-tree and exports absolute paths from features/<name>/routes.tsx.
 */
export const routes: RouteObject[] = [
  {
    element: <AppFrame />,
    children: [
      { path: '/', element: <Navigate to="/home" replace /> },
      ...authRoutes,
      { path: '/demo', element: <DemoPage /> },
      {
        element: <RequireAuth />,
        children: [
          ...homeRoutes,
          ...notificationRoutes,
          ...yaraRoutes,
          ...teacherRoutes,
          {
            path: '/learning',
            element: <LearningHub />,
            children: [
              { index: true, element: <Navigate to="/learning/courses" replace /> },
              { path: 'courses', element: <CoursesTab /> },
              { path: 'live', element: <LiveTab /> },
              { path: 'tasks', element: <TasksTab /> },
            ],
          },
          ...learningRoutes,
          ...lessonRoutes,
          ...liveRoutes,
          ...tasksRoutes,
          ...calendarRoutes,
          ...progressRoutes,
          ...accountRoutes,
          ...nationalRoutes,
          ...communityRoutes,
          ...lifestyleRoutes,
          { path: '*', element: <NotFound /> },
        ],
      },
    ],
  },
];
