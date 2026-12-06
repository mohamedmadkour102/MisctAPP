import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, type RouteObject } from 'react-router-dom';
import { ClipboardCheck, FileText, GraduationCap, MessageSquarePlus, MessageSquareReply, MessagesSquare, PlayCircle, Video, type LucideIcon } from 'lucide-react';
import {
  Avatar,
  Badge,
  BottomSheet,
  Button,
  ChatBubble,
  ChatComposer,
  Chip,
  ChipRow,
  EmptyState,
  FeedbackCard,
  IconButton,
  IconTile,
  ListGroup,
  ListRow,
  NavBar,
  Screen,
  SectionHeader,
  SkeletonCards,
  SkeletonList,
  StateSwitch,
  StickyFooter,
  TextField,
  cn,
  useDisclosure,
  useScreenState,
} from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import type { EntityRef, Feedback, ID } from '@/data/types';
import { markFeedbackRead, markThreadRead, openThread, sendThreadMessage } from '@/state/actions';
import { useDb } from '@/state/db';
import { useEnrolledCourses } from '@/state/selectors';

/* ───────────── Feedback list ───────────── */

type FeedbackFilter = 'all' | 'unread' | 'grades' | 'notes';

function FeedbackList() {
  const t = useT();
  const navigate = useNavigate();
  const screen = useScreenState('teachers.feedback');
  const feedback = useDb((s) => s.feedback);
  const teachers = useDb((s) => s.teachers);
  const courses = useDb((s) => s.courses);
  const [filter, setFilter] = useState<FeedbackFilter>('all');

  const counts = { all: feedback.length, unread: feedback.filter((f) => !f.read).length, grades: feedback.filter((f) => f.kind === 'grade').length, notes: feedback.filter((f) => f.kind !== 'grade').length };
  const shown = feedback.filter((f) => (filter === 'unread' ? !f.read : filter === 'grades' ? f.kind === 'grade' : filter === 'notes' ? f.kind !== 'grade' : true));

  return (
    <Screen bar={<NavBar title={t('teachers.feedback.title')} fallback="/home" actions={<IconButton icon={MessagesSquare} label={t('teachers.messages.title')} onClick={() => navigate('/teachers/messages')} />} />}>
      <StateSwitch {...screen} skeleton={<SkeletonCards count={4} />} empty={<EmptyState icon={GraduationCap} title={t('teachers.feedback.emptyTitle')} body={t('teachers.feedback.emptyBody')} />}>
        {feedback.length === 0 ? (
          <EmptyState icon={GraduationCap} title={t('teachers.feedback.emptyTitle')} body={t('teachers.feedback.emptyBody')} />
        ) : (
          <>
            <ChipRow className="!py-0">
              {(['all', 'unread', 'grades', 'notes'] as const).map((f) => (
                <Chip key={f} selected={filter === f} count={counts[f]} onClick={() => setFilter(f)}>
                  {t(`teachers.feedback.filters.${f}`)}
                </Chip>
              ))}
            </ChipRow>
            {shown.length ? (
              <div className="space-y-3">
                {shown.map((f) => (
                  <FeedbackCard key={f.id} feedback={f} teacher={teachers[f.teacherId]} course={f.courseId ? courses[f.courseId] : undefined} onClick={() => navigate(`/teachers/feedback/${f.id}`)} />
                ))}
              </div>
            ) : (
              <EmptyState icon={GraduationCap} title={t('teachers.feedback.noneInFilter')} actionLabel={t('teachers.feedback.showAll')} onAction={() => setFilter('all')} />
            )}
          </>
        )}
      </StateSwitch>
    </Screen>
  );
}

/* ───────────── Feedback detail ───────────── */

/** The academic activity a piece of feedback is about — the bridge from "what the teacher said" to "the work". */
function useRelated(ref?: EntityRef): { icon: LucideIcon; label: string; title: string; link: string } | undefined {
  const t = useT();
  const L = useL();
  const db = useDb();
  if (!ref) return undefined;
  switch (ref.type) {
    case 'assignment': {
      const a = db.assignments[ref.id];
      return a && { icon: FileText, label: t('common.taskType.assignment'), title: L(a.title), link: `/learning/assignment/${a.id}` };
    }
    case 'assessment': {
      const a = db.assessments[ref.id];
      return a && { icon: ClipboardCheck, label: t('common.taskType.assessment'), title: L(a.title), link: `/learning/assessment/${a.id}` };
    }
    case 'attempt': {
      const a = db.attempts[ref.id];
      const parent = a && (db.assessments[a.refId] ?? db.exercises[a.refId]);
      return parent && { icon: ClipboardCheck, label: t('common.taskType.assessment'), title: L(parent.title), link: `/learning/attempt/${a.id}` };
    }
    case 'session': {
      const s = db.sessions[ref.id];
      return s && { icon: Video, label: t('teachers.related.session'), title: L(s.title), link: `/learning/live/${s.id}` };
    }
    case 'lesson': {
      const l = db.lessons[ref.id];
      return l && { icon: PlayCircle, label: t('common.lesson'), title: L(l.title), link: `/learning/lesson/${l.id}` };
    }
    case 'course': {
      const c = db.courses[ref.id];
      return c && { icon: GraduationCap, label: t('common.course'), title: L(c.title), link: `/learning/course/${c.id}` };
    }
  }
}

const kindTone: Record<Feedback['kind'], 'info' | 'success' | 'warning' | 'neutral' | 'danger'> = { grade: 'info', praise: 'success', improve: 'warning', note: 'neutral', attendance: 'danger' };

function FeedbackDetail() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const { id = '' } = useParams();
  const screen = useScreenState('teachers.feedbackDetail');
  const feedback = useDb((s) => s.feedback.find((f) => f.id === id));
  const teacher = useDb((s) => (feedback ? s.teachers[feedback.teacherId] : undefined));
  const course = useDb((s) => (feedback?.courseId ? s.courses[feedback.courseId] : undefined));
  const thread = useDb((s) => (feedback?.threadId ? s.threads.find((x) => x.id === feedback.threadId) : undefined));
  const related = useRelated(feedback?.ref);

  useEffect(() => {
    if (feedback && !feedback.read) markFeedbackRead(feedback.id);
  }, [feedback]);

  if (!feedback || !teacher)
    return (
      <Screen bar={<NavBar title={t('teachers.feedback.title')} fallback="/teachers/feedback" />}>
        <EmptyState title={t('teachers.feedback.missingTitle')} actionLabel={t('teachers.feedback.title')} onAction={() => navigate('/teachers/feedback', { replace: true })} />
      </Screen>
    );

  const reply = () => {
    const threadId = openThread(teacher.id, feedback.title, { courseId: feedback.courseId, feedbackId: feedback.id });
    navigate(`/teachers/messages/${threadId}`);
  };

  return (
    <Screen
      tone="surface"
      bar={<NavBar title={t('teachers.feedback.detailTitle')} fallback="/teachers/feedback" />}
      footer={
        <StickyFooter>
          <Button block icon={MessageSquareReply} onClick={reply}>
            {t(thread?.messages.length ? 'teachers.feedback.openConversation' : 'teachers.feedback.reply')}
          </Button>
        </StickyFooter>
      }
    >
      <StateSwitch {...screen} skeleton={<SkeletonCards count={2} />}>
        <header className="flex items-center gap-3">
          <Avatar name={L(teacher.name)} tone={teacher.tone} size={48} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-heading font-bold text-ink">{L(teacher.name)}</p>
            <p className="truncate text-caption text-ink3">{[L(teacher.title), course && L(course.title)].filter(Boolean).join(' · ')}</p>
          </div>
        </header>

        <article>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={kindTone[feedback.kind]}>{t(`common.feedbackKind.${feedback.kind}`)}</Badge>
            <span className="text-caption text-ink3">{fmt.when(feedback.at)}</span>
          </div>
          <h1 className="auto-dir mt-3 text-title font-bold text-ink">{L(feedback.title)}</h1>
          {feedback.score && (
            <div className="mt-4 flex items-center gap-4 rounded-card bg-tint-cyan p-4">
              <p className="tnum text-display font-bold text-cyan-ink" dir="ltr">
                {feedback.score.value}
                <span className="text-heading font-semibold"> / {feedback.score.max}</span>
              </p>
              <div className="min-w-0 flex-1">
                <p className="text-caption font-semibold text-cyan-ink">{t('teachers.feedback.scoreLabel')}</p>
                <p className="tnum text-caption text-cyan-ink">{fmt.pct((feedback.score.value / feedback.score.max) * 100)}</p>
              </div>
            </div>
          )}
          <p className="auto-dir mt-4 whitespace-pre-line text-body leading-relaxed text-ink">{L(feedback.body)}</p>
        </article>

        {related && (
          <section className="space-y-3">
            <SectionHeader title={t('teachers.related.title')} />
            <ListGroup>
              <ListRow leading={<IconTile icon={related.icon} tone="cyan" />} title={related.title} subtitle={related.label} chevron onClick={() => navigate(related.link)} />
            </ListGroup>
          </section>
        )}
      </StateSwitch>
    </Screen>
  );
}

/* ───────────── Conversations ───────────── */

function Threads() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const screen = useScreenState('teachers.threads');
  const threads = useDb((s) => s.threads);
  const teachers = useDb((s) => s.teachers);
  const courses = useEnrolledCourses();
  const composer = useDisclosure();
  const [teacherId, setTeacherId] = useState<ID>();
  const [subject, setSubject] = useState('');

  const sorted = useMemo(() => [...threads].sort((a, b) => ((a.messages[a.messages.length - 1]?.at ?? '') < (b.messages[b.messages.length - 1]?.at ?? '') ? 1 : -1)), [threads]);
  const myTeachers = useMemo(() => [...new Set(courses.map((c) => c.teacherId))].map((id) => teachers[id]).filter(Boolean), [courses, teachers]);

  const start = () => {
    if (!teacherId || !subject.trim()) return;
    const id = openThread(teacherId, subject.trim());
    composer.hide();
    setSubject('');
    navigate(`/teachers/messages/${id}`);
  };

  const newButton = <IconButton icon={MessageSquarePlus} label={t('teachers.messages.new')} onClick={composer.show} />;

  return (
    <Screen padded={false} bar={<NavBar title={t('teachers.messages.title')} fallback="/account" actions={newButton} />}>
      <StateSwitch
        {...screen}
        skeleton={
          <div className="p-4">
            <SkeletonList rows={4} />
          </div>
        }
      >
        {sorted.length ? (
          <div className="divide-y divide-line border-b border-line bg-surface">
            {sorted.map((th) => {
              const teacher = teachers[th.teacherId];
              const last = th.messages[th.messages.length - 1];
              return (
                <ListRow
                  key={th.id}
                  leading={<Avatar name={L(teacher?.name)} tone={teacher?.tone} size={44} />}
                  title={L(teacher?.name)}
                  meta={last ? fmt.rel(last.at) : undefined}
                  subtitle={
                    <>
                      <span className="block truncate font-medium text-ink2">{L(th.subject)}</span>
                      <span className="block truncate">{last ? `${last.from === 'me' ? `${t('teachers.messages.youPrefix')} ` : ''}${L(last.body)}` : t('teachers.messages.noMessages')}</span>
                    </>
                  }
                  unread={th.unread > 0}
                  onClick={() => navigate(`/teachers/messages/${th.id}`)}
                />
              );
            })}
          </div>
        ) : (
          <EmptyState icon={MessagesSquare} title={t('teachers.messages.emptyTitle')} body={t('teachers.messages.emptyBody')} actionLabel={t('teachers.messages.new')} onAction={composer.show} />
        )}
      </StateSwitch>

      <BottomSheet
        open={composer.open}
        onClose={composer.hide}
        title={t('teachers.messages.new')}
        footer={
          <Button block disabled={!teacherId || !subject.trim()} onClick={start}>
            {t('teachers.messages.startConversation')}
          </Button>
        }
      >
        <div className="space-y-4">
          <div>
            <p className="mb-2 text-caption font-semibold text-ink2">{t('teachers.messages.chooseTeacher')}</p>
            <div className="space-y-2">
              {myTeachers.map((tc) => (
                <button
                  key={tc.id}
                  type="button"
                  role="radio"
                  aria-checked={teacherId === tc.id}
                  onClick={() => setTeacherId(tc.id)}
                  className={cn('press flex w-full items-center gap-3 rounded-card border p-3 text-start', teacherId === tc.id ? 'border-cyan bg-tint-cyan' : 'border-line bg-surface')}
                >
                  <Avatar name={L(tc.name)} tone={tc.tone} size={40} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-body font-semibold text-ink">{L(tc.name)}</span>
                    <span className="block truncate text-caption text-ink3">{L(tc.title)}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
          <TextField label={t('teachers.messages.subject')} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder={t('teachers.messages.subjectPlaceholder')} maxLength={80} />
        </div>
      </BottomSheet>
    </Screen>
  );
}

function Thread() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const { threadId = '' } = useParams();
  const thread = useDb((s) => s.threads.find((x) => x.id === threadId));
  const teacher = useDb((s) => (thread ? s.teachers[thread.teacherId] : undefined));
  const list = useRef<HTMLDivElement>(null);
  const mounted = useRef(true);
  const [awaiting, setAwaiting] = useState(false);
  const count = thread?.messages.length ?? 0;
  const lastFrom = thread?.messages[count - 1]?.from;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    if (thread?.unread) markThreadRead(thread.id);
  }, [thread?.unread, thread?.id]);
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
    if (lastFrom === 'teacher') setAwaiting(false);
  }, [count, lastFrom]);

  if (!thread || !teacher)
    return (
      <Screen bar={<NavBar title={t('teachers.messages.title')} fallback="/teachers/messages" />}>
        <EmptyState icon={MessagesSquare} title={t('teachers.messages.missingTitle')} actionLabel={t('teachers.messages.title')} onAction={() => navigate('/teachers/messages', { replace: true })} />
      </Screen>
    );

  return (
    <div className="flex h-full min-h-0 flex-col bg-app animate-page-in">
      <NavBar title={L(teacher.name)} subtitle={L(thread.subject)} fallback="/teachers/messages" />
      <div ref={list} className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4">
        {thread.messages.length === 0 && (
          <div className="mx-auto max-w-[300px] py-8 text-center">
            <Avatar name={L(teacher.name)} tone={teacher.tone} size={56} className="mx-auto" />
            <p className="mt-3 text-body font-semibold text-ink">{t('teachers.messages.startTitle', { name: L(teacher.name) })}</p>
            <p className="mt-1 text-caption text-ink3">{t('teachers.messages.startBody')}</p>
          </div>
        )}
        {thread.messages.map((m) => (
          <ChatBubble key={m.id} mine={m.from === 'me'} time={fmt.when(m.at)} attachments={m.attachments}>
            {L(m.body)}
          </ChatBubble>
        ))}
        {awaiting && <ChatBubble typing />}
      </div>
      <ChatComposer
        allowAttach
        placeholder={t('teachers.messages.placeholder')}
        onSend={(text, files) => {
          sendThreadMessage(thread.id, text || t('teachers.messages.attachmentOnly'), files, { viewing: () => mounted.current });
          setAwaiting(true);
        }}
      />
    </div>
  );
}

export const teacherRoutes: RouteObject[] = [
  { path: '/teachers/feedback', element: <FeedbackList /> },
  { path: '/teachers/feedback/:id', element: <FeedbackDetail /> },
  { path: '/teachers/messages', element: <Threads /> },
  { path: '/teachers/messages/:threadId', element: <Thread /> },
];
