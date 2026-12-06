/**
 * Mock service layer.
 *
 * Every function here stands in for one learner endpoint of the real backend (see the blueprint,
 * section 4). Screens call these through useAction() so they get latency, pending state and the
 * offline / error behaviour for free. Swapping the prototype onto the real API means replacing the
 * bodies in this folder — the screens stay as they are.
 */
import * as a from '@/state/actions';

export const services = {
  lessons: {
    /** PUT /learner/scenes/{id}/progress */
    saveProgress: a.setLessonPosition,
    complete: a.completeLesson,
    toggleBookmark: a.toggleBookmark,
    download: a.addDownload,
    removeDownload: a.removeDownload,
  },
  catalog: {
    /** POST /learner/catalog/courses/{id}/enroll */
    enroll: a.enrollCourse,
    /** POST /learner/catalog/courses/{id}/access-requests */
    requestAccess: a.requestCourseAccess,
  },
  notes: { create: a.addNote, update: a.updateNote, remove: a.deleteNote, share: a.shareNote },
  notifications: { markRead: a.markNotificationRead, markAllRead: a.markAllNotificationsRead },
  teachers: { markFeedbackRead: a.markFeedbackRead, openThread: a.openThread, send: a.sendThreadMessage, markThreadRead: a.markThreadRead },
  assignments: { submit: a.submitAssignment },
  attempts: { start: a.startAttempt, saveAnswer: a.saveAnswer, submit: a.submitAttempt, discard: a.discardAttempt },
  live: { join: a.joinSession, leave: a.leaveSession },
};
