import { useMemo } from 'react';
import { useDb } from './db';
import * as d from '@/data/derive';
import type { Db, ID } from '@/data/types';

/**
 * Hooks over the pure derivations in data/derive.ts.
 * The whole database object changes identity on every mutation, so each hook recomputes then — cheap
 * for a dataset of this size and it keeps every screen consistent without manual invalidation.
 */
function useDerived<T>(fn: (db: Db) => T, deps: unknown[] = []): T {
  const db = useDb();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => fn(db), [db, ...deps]);
}

export const useEnrolledCourses = () => useDerived(d.enrolledCourses);
export const useCatalogCourses = () => useDerived(d.catalogCourses);
export const useCourseProgress = (courseId: ID) => useDerived((db) => d.courseProgress(db, courseId), [courseId]);
export const useCourseLessons = (courseId: ID) => useDerived((db) => d.lessonsOf(db, courseId), [courseId]);
export const useContinueLearning = () => useDerived(d.continueLearning);
export const useOpenTasks = () => useDerived((db) => d.openTasks(db));
export const useCalendarItems = () => useDerived((db) => d.calendarItems(db));
export const useSessions = () => useDerived(d.sessionsSorted);
export const useAttendanceSummary = () => useDerived(d.attendanceSummary);
export const useGradeRows = () => useDerived(d.gradeRows);
export const useCourseGrade = (courseId: ID) => useDerived((db) => d.courseGrade(db, courseId), [courseId]);
export const useLeaderboard = (period: 'week' | 'month' | 'all' = 'all') => useDerived((db) => d.leaderboard(db, period), [period]);
export const useOverallStats = () => useDerived(d.overallStats);
export const useUnreadNotifications = () => useDb((s) => s.notifications.reduce((n, x) => n + (x.read ? 0 : 1), 0));
export const useAssessmentState = (assessmentId: ID) => useDerived((db) => (db.assessments[assessmentId] ? d.assessmentState(db, db.assessments[assessmentId]) : undefined), [assessmentId]);
export const useLearningSeries = (days: number) => useDerived((db) => d.learningSeries(db, days), [days]);

export { d as derive };
