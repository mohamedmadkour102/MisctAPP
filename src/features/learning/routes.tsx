import type { ComponentType } from 'react';
import { useParams, type RouteObject } from 'react-router-dom';
import { CourseCompleteScreen } from './CourseCompleteScreen';
import { CourseDetailsScreen } from './CourseDetailsScreen';
import { CoursePreviewScreen } from './CoursePreviewScreen';
import { ExploreScreen } from './ExploreScreen';
import { HandsOnScreen } from './HandsOnScreen';

/** Remounts a course screen when the course in the URL changes, so no local state leaks between courses. */
function PerCourse({ screen: Component }: { screen: ComponentType }) {
  const { courseId } = useParams();
  return <Component key={courseId} />;
}

/** Pushed screens of Learning → Courses (the tab itself is mounted by the hub in app/routes.tsx). */
export const learningRoutes: RouteObject[] = [
  { path: '/learning/explore', element: <ExploreScreen /> },
  { path: '/learning/explore/:courseId', element: <PerCourse screen={CoursePreviewScreen} /> },
  { path: '/learning/course/:courseId', element: <PerCourse screen={CourseDetailsScreen} /> },
  { path: '/learning/course/:courseId/hands-on', element: <PerCourse screen={HandsOnScreen} /> },
  { path: '/learning/course/:courseId/complete', element: <PerCourse screen={CourseCompleteScreen} /> },
];
