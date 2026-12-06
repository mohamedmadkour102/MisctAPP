import { useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, Check, Clock, FileText, Hourglass, Link2, MessageSquare, RotateCcw, Send, UsersRound } from 'lucide-react';
import {
  AssignmentStatusBadge,
  Avatar,
  Badge,
  BottomSheet,
  Button,
  Card,
  ChevronEnd,
  Dialog,
  EmptyState,
  FeedbackCard,
  FileChip,
  FileUpload,
  ListGroup,
  ListRow,
  NavBar,
  Notice,
  Screen,
  SectionHeader,
  SkeletonDetail,
  StatRing,
  StateSwitch,
  StickyFooter,
  TextArea,
  TextField,
  cn,
  toast,
  useAction,
  useScreenState,
} from '@/components';
import { assignmentStatus, letterGrade } from '@/data/derive';
import type { FileRef, Submission, SubmissionType } from '@/data/types';
import { useFmt, useL, useT } from '@/i18n';
import { DAY } from '@/lib/time';
import { openThread, submitAssignment } from '@/state/actions';
import { useDb } from '@/state/db';
import { useGroupForAssignment } from '@/features/community/store';
import { emptyDraft, useDrafts } from './drafts';
import { isHttpUrl, normalizeUrl } from './logic';
import { FactGrid, NumberedList, joinDot } from './shared';

const TEXT_MAX = 2000;

interface Receipt {
  first: boolean;
  late: boolean;
  xp: number;
}

export function AssignmentScreen() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const { id = '' } = useParams();
  const assignment = useDb((s) => s.assignments[id]);
  const course = useDb((s) => (assignment ? s.courses[assignment.courseId] : undefined));
  const teacher = useDb((s) => (course ? s.teachers[course.teacherId] : undefined));
  const feedbackId = assignment?.grade?.feedbackId;
  const feedback = useDb((s) => (feedbackId ? s.feedback.find((f) => f.id === feedbackId) : undefined));
  const screen = useScreenState('tasks.assignment');
  const group = useGroupForAssignment(id);

  const draft = useDrafts((s) => s.drafts[id]) ?? emptyDraft;
  const patchDraft = useDrafts((s) => s.patch);
  const clearDraft = useDrafts((s) => s.clear);

  const [resubmitting, setResubmitting] = useState(false);
  const [tried, setTried] = useState(false);
  const [linkTouched, setLinkTouched] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [historyItem, setHistoryItem] = useState<{ sub: Submission; n: number } | null>(null);
  const top = useRef<HTMLElement>(null);
  const composer = useRef<HTMLElement>(null);

  const types: SubmissionType[] = assignment?.submissionTypes ?? [];
  const text = types.includes('text') ? draft.text.trim() : '';
  const files = types.includes('file') ? draft.files : [];
  const link = types.includes('link') ? draft.link.trim() : '';
  const empty = !text && !files.length && !link;
  const linkBad = !!link && !isHttpUrl(link);

  const submit = useAction(() => {
    const first = assignment.submissions.length === 0;
    const late = Date.now() > new Date(assignment.dueAt).getTime();
    submitAssignment(id, { text: text || undefined, files, link: link ? normalizeUrl(link) : undefined });
    return { first, late };
  });
  const download = useAction((file: FileRef) => file, { delay: 800 });

  if (!assignment) {
    return (
      <Screen bar={<NavBar title={t('tasks.assignment.title')} fallback="/learning/tasks" />}>
        <EmptyState icon={FileText} title={t('tasks.assignment.notFoundTitle')} body={t('tasks.assignment.notFoundBody')} actionLabel={t('tasks.backToTasks')} onAction={() => navigate('/learning/tasks', { replace: true })} />
      </Screen>
    );
  }

  const now = Date.now();
  const status = assignmentStatus(assignment, now);
  const dueMs = new Date(assignment.dueAt).getTime();
  const pastDue = now > dueMs;
  const subs = assignment.submissions;
  const last: Submission | undefined = subs[subs.length - 1];
  const composing = status === 'pending' || status === 'overdue' || resubmitting;
  const canResubmit = status === 'submitted' && assignment.allowResubmit && !resubmitting;
  const teacherName = teacher ? L(teacher.name) : t('common.teacher');
  const percent = assignment.grade ? Math.round((assignment.grade.score / assignment.maxScore) * 100) : 0;

  const openFile = async (file: FileRef) => {
    toast(t('tasks.assignment.downloading', { name: file.name }));
    const done = await download.run(file);
    if (done) toast(t('tasks.assignment.downloaded', { name: done.name }), { tone: 'success' });
  };

  const startResubmit = () => {
    if (last) patchDraft(id, { text: last.text ?? '', files: last.files, link: last.link ?? '' });
    setReceipt(null);
    setTried(false);
    setLinkTouched(false);
    setResubmitting(true);
    window.setTimeout(() => composer.current?.scrollIntoView({ block: 'start' }), 60);
  };
  const cancelResubmit = () => {
    clearDraft(id);
    setResubmitting(false);
    setTried(false);
  };

  const onSubmitPress = () => {
    setTried(true);
    setLinkTouched(true);
    if (empty || linkBad) {
      composer.current?.scrollIntoView({ block: 'start' });
      return;
    }
    setConfirmOpen(true);
  };
  const onConfirm = async () => {
    const out = await submit.run();
    if (!out) return;
    setConfirmOpen(false);
    clearDraft(id);
    setResubmitting(false);
    setTried(false);
    setLinkTouched(false);
    setReceipt({ first: out.first, late: out.late, xp: out.first ? assignment.xp : 0 });
    top.current?.closest('main')?.scrollTo({ top: 0 });
  };

  const replyToTeacher = () => {
    if (!course) return;
    const threadId = openThread(course.teacherId, assignment.title, { courseId: course.id, feedbackId });
    navigate(`/teachers/messages/${threadId}`);
  };

  const emptyError = types.length === 1 ? t(`tasks.assignment.emptyError.${types[0]}`) : t('tasks.assignment.emptyError.any');
  const dueTone = status === 'overdue' ? 'text-danger-ink' : status === 'pending' && dueMs - now < 2 * DAY ? 'text-warning-ink' : 'text-ink2';

  const summary = (s: { text?: string; files: FileRef[]; link?: string }) =>
    joinDot([s.files.length ? t('tasks.assignment.filesCount', { count: s.files.length }) : null, s.text ? t('tasks.assignment.textAnswer') : null, s.link ? t('tasks.assignment.linkAnswer') : null]);

  return (
    <Screen
      bar={<NavBar title={t('tasks.assignment.title')} subtitle={course ? L(course.title) : undefined} fallback="/learning/tasks" />}
      footer={
        screen.state === 'ready' && composing ? (
          <StickyFooter>
            {resubmitting ? (
              <div className="flex gap-2.5">
                <Button variant="outline" onClick={cancelResubmit}>
                  {t('common.cancel')}
                </Button>
                <Button block icon={Send} onClick={onSubmitPress} className="min-w-0 flex-1">
                  {t('tasks.assignment.resubmit')}
                </Button>
              </div>
            ) : (
              <Button block icon={Send} onClick={onSubmitPress}>
                {t('tasks.assignment.submit')}
              </Button>
            )}
          </StickyFooter>
        ) : undefined
      }
    >
      <StateSwitch {...screen} skeleton={<SkeletonDetail />}>
        {/* Header */}
        <section className="space-y-3" ref={top}>
          <div className="flex flex-wrap items-center gap-2">
            <AssignmentStatusBadge status={status} />
            {last?.late && <Badge tone="warning">{t('tasks.assignment.late')}</Badge>}
          </div>
          <h2 className="auto-dir text-title font-bold text-ink">{L(assignment.title)}</h2>
          <p className={cn('tnum flex items-start gap-1.5 text-caption font-semibold', dueTone)}>
            <Clock size={14} aria-hidden className="mt-0.5" />
            <span>
              {status === 'overdue'
                ? t('tasks.assignment.wasDueLine', { when: fmt.when(assignment.dueAt), rel: fmt.rel(assignment.dueAt) })
                : status === 'pending'
                  ? t('tasks.assignment.dueLineRel', { when: fmt.when(assignment.dueAt), rel: fmt.rel(assignment.dueAt) })
                  : t('common.dueOn', { when: fmt.when(assignment.dueAt) })}
            </span>
          </p>
          {course && (
            <button type="button" onClick={() => navigate(`/learning/course/${course.id}`)} className="press flex w-full items-center gap-3 rounded-card border border-line bg-surface px-3.5 py-3 text-start active:bg-sunken">
              {teacher && <Avatar name={L(teacher.name)} tone={teacher.tone} size={40} />}
              <span className="min-w-0 flex-1">
                <span className="auto-dir block truncate text-body font-semibold text-ink">{L(course.title)}</span>
                {teacher && <span className="block truncate text-caption text-ink3">{L(teacher.name)}</span>}
              </span>
              <ChevronEnd />
            </button>
          )}
        </section>

        {/* State notices */}
        {status === 'overdue' && (
          <Notice tone="danger" icon={AlertTriangle} title={t('tasks.assignment.overdueTitle')}>
            {t('tasks.assignment.overdueBody', { rel: fmt.rel(assignment.dueAt) })}
          </Notice>
        )}

        {receipt && last && (
          <div role="status" className="animate-pop-in rounded-card border border-success/40 bg-tint-green p-4">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-success text-white">
                <Check size={22} strokeWidth={2.6} aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-heading font-bold text-ink">{t(receipt.first ? 'tasks.assignment.receiptTitle' : 'tasks.assignment.receiptTitleAgain')}</p>
                <p className="mt-0.5 text-caption text-ink2">{t('tasks.assignment.receiptBody', { when: fmt.when(last.at), teacher: teacherName })}</p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  <Badge tone="neutral">{summary(last)}</Badge>
                  {receipt.xp > 0 && <Badge tone="brand">{t('common.xpGain', { n: receipt.xp })}</Badge>}
                  {receipt.late && <Badge tone="warning">{t('tasks.assignment.late')}</Badge>}
                </div>
              </div>
            </div>
          </div>
        )}

        {status === 'submitted' && !receipt && !resubmitting && (
          <Notice tone={last?.late ? 'warning' : 'info'} icon={Hourglass} title={t(last?.late ? 'tasks.assignment.awaitingLateTitle' : 'tasks.assignment.awaitingTitle')}>
            {t(last?.late ? 'tasks.assignment.awaitingLateBody' : 'tasks.assignment.awaitingBody', { teacher: teacherName })}
          </Notice>
        )}

        {/* Grade and feedback */}
        {status === 'graded' && assignment.grade && (
          <section className="space-y-3">
            <SectionHeader title={t('tasks.assignment.gradeTitle')} />
            <Card className="flex items-center gap-4">
              <StatRing value={percent} size={68} stroke={6} tone={percent >= 60 ? 'success' : 'orange'} label={t('tasks.assignment.percentLabel', { percent: fmt.pct(percent) })}>
                <span className="text-caption font-bold">{fmt.pct(percent)}</span>
              </StatRing>
              <div className="min-w-0 flex-1">
                <p className="tnum text-display font-bold text-ink" dir="ltr">
                  <span>{assignment.grade.score}</span>
                  <span className="text-heading font-semibold text-ink3"> / {assignment.maxScore}</span>
                </p>
                <p className="text-caption text-ink3">{t('tasks.assignment.gradedWhen', { when: fmt.rel(assignment.grade.gradedAt) })}</p>
              </div>
              <div className="shrink-0 text-center">
                <span className="grid h-12 w-12 place-items-center rounded-ctl bg-tint-cyan text-title font-bold text-cyan-ink">{letterGrade(percent)}</span>
                <span className="mt-1 block text-micro font-medium text-ink3">{t('common.grade')}</span>
              </div>
            </Card>
            {last?.late && <p className="text-caption text-ink3">{t('tasks.assignment.gradedLateNote')}</p>}
            {feedback && <FeedbackCard feedback={feedback} teacher={teacher} course={course} clamp={false} onClick={() => navigate(`/teachers/feedback/${feedback.id}`)} />}
            {course && (
              <Button variant="outline" block icon={MessageSquare} onClick={replyToTeacher}>
                {t('tasks.assignment.replyTeacher')}
              </Button>
            )}
          </section>
        )}

        {/* Current submission */}
        {last && (
          <section className="space-y-3">
            <SectionHeader title={t('tasks.assignment.yourSubmission')} />
            <SubmissionView sub={last} onOpenFile={openFile} />
            {canResubmit && (
              <div className="space-y-2">
                <Button variant="outline" block icon={RotateCcw} onClick={startResubmit}>
                  {t('tasks.assignment.resubmit')}
                </Button>
                <p className="text-center text-caption text-ink3">{t('tasks.assignment.resubmitHint')}</p>
              </div>
            )}
            {status === 'submitted' && !assignment.allowResubmit && <p className="text-caption text-ink3">{t('tasks.assignment.noResubmitHint')}</p>}
          </section>
        )}

        {subs.length > 1 && (
          <section className="space-y-3">
            <SectionHeader title={t('tasks.assignment.history')} count={subs.length} />
            <ListGroup>
              {[...subs].reverse().map((s, i) => {
                const n = subs.length - i;
                return (
                  <ListRow
                    key={s.id}
                    title={i === 0 ? t('tasks.assignment.submissionCurrent', { n }) : t('tasks.assignment.submissionN', { n })}
                    subtitle={joinDot([fmt.when(s.at), summary(s)])}
                    trailing={s.late ? <Badge tone="warning">{t('tasks.assignment.late')}</Badge> : undefined}
                    chevron
                    onClick={() => setHistoryItem({ sub: s, n })}
                  />
                );
              })}
            </ListGroup>
          </section>
        )}

        {/* Brief */}
        <section className="space-y-3">
          <SectionHeader title={t('tasks.assignment.about')} />
          <p className="auto-dir text-body text-ink2">{L(assignment.description)}</p>
          <FactGrid
            facts={[
              { label: t('tasks.assignment.maxScore'), value: t('tasks.q.points', { count: assignment.maxScore }) },
              { label: t('tasks.assignment.reward'), value: t('common.xpGain', { n: assignment.xp }) },
              { label: t('tasks.assignment.resubmission'), value: t(assignment.allowResubmit ? 'tasks.assignment.allowed' : 'tasks.assignment.notAllowed') },
            ]}
          />
        </section>

        {assignment.instructions.length > 0 && (
          <section className="space-y-3">
            <SectionHeader title={t('tasks.instructions')} />
            <NumberedList items={assignment.instructions.map((x) => L(x))} />
          </section>
        )}

        {assignment.resources.length > 0 && (
          <section className="space-y-3">
            <SectionHeader title={t('tasks.assignment.resources')} count={assignment.resources.length} />
            <div className="space-y-2">
              {assignment.resources.map((f) => (
                <FileChip key={f.name} file={f} onOpen={() => openFile(f)} />
              ))}
            </div>
            <p className="text-caption text-ink3">{t('tasks.assignment.resourcesHint')}</p>
          </section>
        )}

        {/* Work on it with classmates */}
        {status !== 'graded' && (
          <section className="space-y-3">
            <SectionHeader title={t('tasks.assignment.groupTitle')} />
            <ListGroup>
              <ListRow
                leading={
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-ctl bg-tint-cyan text-cyan-ink">
                    <UsersRound size={20} aria-hidden />
                  </span>
                }
                title={group ? group.name : t('tasks.assignment.groupCreate')}
                subtitle={group ? t('tasks.assignment.groupMembers', { count: group.memberCount }) : t('tasks.assignment.groupCreateBody')}
                unread={!!group?.unread}
                chevron
                onClick={() => navigate(group ? `/community/groups/${group.id}` : `/community/groups/new?assignment=${assignment.id}`)}
              />
            </ListGroup>
            <p className="text-caption text-ink3">{t('tasks.assignment.groupNote')}</p>
          </section>
        )}

        {/* Composer */}
        {composing && (
          <section ref={composer} className="scroll-mt-4 space-y-4">
            <SectionHeader title={t(resubmitting ? 'tasks.assignment.newSubmission' : 'tasks.assignment.yourWork')} />
            {types.length > 1 && <p className="text-caption text-ink3">{t('tasks.assignment.composeHint')}</p>}
            {pastDue && resubmitting && (
              <Notice tone="warning" icon={Clock}>
                {t('tasks.assignment.lateWarning')}
              </Notice>
            )}
            {tried && empty && (
              <p role="alert" className="flex items-center gap-1.5 text-caption font-semibold text-danger-ink">
                <AlertTriangle size={14} aria-hidden />
                {emptyError}
              </p>
            )}
            {types.map((type) => {
              if (type === 'file') {
                return (
                  <div key={type} className="space-y-1.5">
                    <p className="text-caption font-semibold text-ink2">{t('tasks.assignment.filesLabel')}</p>
                    <FileUpload files={draft.files} onChange={(next) => patchDraft(id, { files: next })} max={3} />
                  </div>
                );
              }
              if (type === 'text') {
                return (
                  <TextArea
                    key={type}
                    label={t('tasks.assignment.textLabel')}
                    optional={types.length > 1 ? t('common.optional') : undefined}
                    rows={7}
                    maxLength={TEXT_MAX}
                    value={draft.text}
                    placeholder={t('tasks.assignment.textPlaceholder')}
                    onChange={(e) => patchDraft(id, { text: e.target.value })}
                    hint={t('tasks.assignment.charCount', { n: fmt.num(draft.text.length), max: fmt.num(TEXT_MAX) })}
                  />
                );
              }
              return (
                <TextField
                  key={type}
                  label={t('tasks.assignment.linkLabel')}
                  optional={types.length > 1 ? t('common.optional') : undefined}
                  icon={Link2}
                  type="url"
                  inputMode="url"
                  dir="ltr"
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                  value={draft.link}
                  placeholder={t('tasks.assignment.linkPlaceholder')}
                  onChange={(e) => patchDraft(id, { link: e.target.value })}
                  onBlur={() => setLinkTouched(true)}
                  error={linkBad && linkTouched ? t('tasks.assignment.linkInvalid') : undefined}
                  hint={t('tasks.assignment.linkHint')}
                />
              );
            })}
            {!empty && <p className="text-caption text-ink3">{t('tasks.assignment.draftSaved')}</p>}
          </section>
        )}
      </StateSwitch>

      <Dialog
        open={confirmOpen}
        onClose={() => !submit.pending && setConfirmOpen(false)}
        icon={Send}
        title={t(resubmitting ? 'tasks.assignment.confirmResubmitTitle' : 'tasks.assignment.confirmTitle')}
        body={t('tasks.assignment.confirmBody', { teacher: teacherName })}
        confirmLabel={t('common.submit')}
        onConfirm={onConfirm}
        loading={submit.pending}
      >
        <div className="space-y-2.5">
          <ul className="space-y-1.5 rounded-card bg-sunken p-3 text-caption text-ink2">
            {files.map((f) => (
              <li key={f.name} className="flex items-center gap-2">
                <FileText size={14} aria-hidden className="text-ink3" />
                <span className="min-w-0 flex-1 truncate" dir="ltr">
                  {f.name}
                </span>
              </li>
            ))}
            {text && (
              <li className="flex items-center gap-2">
                <FileText size={14} aria-hidden className="text-ink3" />
                <span>{t('tasks.assignment.textSummary', { n: fmt.num(text.length) })}</span>
              </li>
            )}
            {link && (
              <li className="flex items-center gap-2">
                <Link2 size={14} aria-hidden className="text-ink3" />
                <span className="min-w-0 flex-1 truncate" dir="ltr">
                  {normalizeUrl(link)}
                </span>
              </li>
            )}
          </ul>
          {pastDue && (
            <p className="flex items-start gap-1.5 text-caption font-semibold text-danger-ink">
              <AlertTriangle size={14} aria-hidden className="mt-0.5" />
              {t('tasks.assignment.confirmLate')}
            </p>
          )}
          <p className="text-caption text-ink3">{t(assignment.allowResubmit ? 'tasks.assignment.confirmCanResubmit' : 'tasks.assignment.confirmFinal')}</p>
        </div>
      </Dialog>

      <BottomSheet open={!!historyItem} onClose={() => setHistoryItem(null)} title={historyItem ? t('tasks.assignment.submissionN', { n: historyItem.n }) : undefined} subtitle={historyItem ? fmt.when(historyItem.sub.at) : undefined}>
        {historyItem && <SubmissionView sub={historyItem.sub} onOpenFile={openFile} expanded />}
      </BottomSheet>
    </Screen>
  );
}

/* ───────────── One submission: text, files, link ───────────── */

function SubmissionView({ sub, onOpenFile, expanded: initiallyExpanded }: { sub: Submission; onOpenFile: (f: FileRef) => void; expanded?: boolean }) {
  const t = useT();
  const fmt = useFmt();
  const [expanded, setExpanded] = useState(!!initiallyExpanded);
  const long = !!sub.text && (sub.text.length > 320 || sub.text.split('\n').length > 6);
  return (
    <div className="space-y-2.5">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-caption text-ink3">
        <span className="tnum">{t('tasks.assignment.submittedWhen', { when: fmt.when(sub.at) })}</span>
        {sub.late && <Badge tone="warning">{t('tasks.assignment.late')}</Badge>}
      </p>
      {sub.text && (
        <div className="rounded-card border border-line bg-surface p-4">
          <p className={cn('auto-dir whitespace-pre-wrap break-words text-body text-ink2', long && !expanded && 'line-clamp-6')}>{sub.text}</p>
          {long && !initiallyExpanded && (
            <button type="button" onClick={() => setExpanded((v) => !v)} aria-expanded={expanded} className="press -mb-2 mt-1 inline-flex min-h-[44px] items-center text-caption font-semibold text-cyan-ink">
              {t(expanded ? 'common.showLess' : 'common.showMore')}
            </button>
          )}
        </div>
      )}
      {sub.files.map((f, i) => (
        <FileChip key={`${f.name}-${i}`} file={f} onOpen={() => onOpenFile(f)} />
      ))}
      {sub.link && (
        <a href={sub.link} target="_blank" rel="noopener noreferrer" className="press flex min-h-[52px] items-center gap-3 rounded-ctl border border-line bg-surface px-3 py-2 active:bg-sunken">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-ctl bg-tint-cyan text-cyan-ink">
            <Link2 size={18} aria-hidden />
          </span>
          <span className="min-w-0 flex-1 truncate text-caption font-semibold text-cyan-ink" dir="ltr">
            {sub.link}
          </span>
        </a>
      )}
    </div>
  );
}
