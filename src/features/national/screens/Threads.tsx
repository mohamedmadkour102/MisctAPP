import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ClipboardList, Link2, MessagesSquare, Plus } from 'lucide-react';
import { Avatar, Badge, BottomSheet, Button, ChatBubble, ChatComposer, ChevronEnd, EmptyState, NavBar, Screen, SelectField, SkeletonList, StateSwitch, StickyFooter, cn, useScreenState } from '@/components';
import type { FileRef } from '@/data/types';
import { useFmt, useL, useT } from '@/i18n';
import { isSameDay } from '@/lib/time';
import { useDb } from '@/state/db';
import { chapterById, questionById, subjectById, subjectIds, type NSubjectId, type NThread } from '../data';
import { attemptTitle } from '../logic';
import { createThread, markThreadRead, sendThreadMessage, setViewingThread, useNational } from '../store';
import { SubjectTile, useInsights } from '../ui';

const isSubject = (x: string | null): x is NSubjectId => !!x && (subjectIds as string[]).includes(x);

function ThreadRow({ thread }: { thread: NThread }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const teacher = useDb((s) => s.teachers[thread.teacherId]);
  const last = thread.messages[thread.messages.length - 1];
  const awaiting = last?.from === 'me';
  return (
    <button type="button" onClick={() => navigate(`/national/threads/${thread.id}`)} className="press flex w-full items-start gap-3 px-4 py-3.5 text-start active:bg-sunken">
      {teacher && <Avatar name={L(teacher.name)} tone={teacher.tone} size={40} />}
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <span className={cn('min-w-0 flex-1 truncate text-caption text-ink2', thread.unread > 0 && 'font-semibold')}>{teacher ? L(teacher.name) : ''}</span>
          {last && <span className="tnum shrink-0 text-micro text-ink3">{fmt.rel(last.at)}</span>}
        </span>
        <span className={cn('auto-dir mt-0.5 block truncate text-body text-ink', thread.unread > 0 ? 'font-semibold' : 'font-medium')}>{L(thread.title)}</span>
        {last && (
          <span className="auto-dir mt-0.5 block truncate text-caption text-ink3">
            {last.from === 'me' ? `${t('national.threads.you')} ` : ''}
            {L(last.body) || t('national.threads.attachmentOnly')}
          </span>
        )}
        <span className="mt-2 flex flex-wrap items-center gap-1.5">
          <Badge tone="neutral">{t(`common.subject.${thread.subjectId}`)}</Badge>
          <Badge tone={awaiting ? 'warning' : 'success'}>{awaiting ? t('national.threads.awaiting') : t('national.threads.answered')}</Badge>
          {thread.link && (
            <Badge tone="info" icon={Link2}>
              {t('national.threads.linked')}
            </Badge>
          )}
        </span>
      </span>
      {thread.unread > 0 ? <span className="tnum mt-1 grid h-5 min-w-[20px] shrink-0 place-items-center rounded-full bg-orange px-1.5 text-micro font-bold text-onaccent">{thread.unread}</span> : <ChevronEnd className="mt-1" />}
    </button>
  );
}

/** "New question": subject, optional chapter, optional link to a question from a past attempt, message and attachments. */
function Compose({ open, onClose, preset }: { open: boolean; onClose: () => void; preset: { subject?: NSubjectId; chapter?: string; attempt?: string; question?: string } }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const ins = useInsights();
  const linkedQuestion = preset.question ? questionById[preset.question] : undefined;
  const [subject, setSubject] = useState<NSubjectId>(linkedQuestion?.subjectId ?? preset.subject ?? 'math');
  const [chapter, setChapter] = useState(linkedQuestion?.chapterId ?? preset.chapter ?? '');
  const [attemptId, setAttemptId] = useState(preset.attempt && preset.question ? preset.attempt : '');
  const [questionId, setQuestionId] = useState(preset.attempt && preset.question ? preset.question : '');
  const teacher = useDb((s) => s.teachers[subjectById[subject].teacherId]);

  // Past work that contains questions of the chosen subject, newest first.
  const attemptOptions = useMemo(() => [...ins.submitted].reverse().filter((a) => a.questionIds.some((id) => questionById[id].subjectId === subject)), [ins.submitted, subject]);
  const attempt = attemptOptions.find((a) => a.id === attemptId);
  const questionOptions = attempt ? attempt.questionIds.map((id, i) => ({ id, n: i + 1 })).filter((x) => questionById[x.id].subjectId === subject) : [];
  const linked = attempt && questionId && attempt.questionIds.includes(questionId) ? { attemptId: attempt.id, questionId } : undefined;

  const send = (text: string, files: FileRef[]) => {
    const id = createThread({ subjectId: subject, chapterId: chapter || undefined, link: linked, body: text, attachments: files });
    onClose();
    navigate(`/national/threads/${id}`);
  };

  return (
    <BottomSheet open={open} onClose={onClose} title={t('national.threads.new')} subtitle={teacher ? t('national.threads.to', { teacher: L(teacher.name) }) : undefined} tall padded={false}>
      <div className="flex min-h-full flex-col">
        <div className="flex-1 space-y-4 px-4 pb-4 pt-1">
          <SelectField
            label={t('national.threads.subject')}
            value={subject}
            onChange={(e) => {
              setSubject(e.target.value as NSubjectId);
              setChapter('');
              setAttemptId('');
              setQuestionId('');
            }}
            options={subjectIds.map((id) => ({ value: id, label: t(`common.subject.${id}`) }))}
          />
          <SelectField
            label={t('national.threads.chapter')}
            value={chapter}
            onChange={(e) => setChapter(e.target.value)}
            options={[{ value: '', label: t('national.threads.anyChapter') }, ...subjectById[subject].chapters.map((c) => ({ value: c.id, label: L(c.title) }))]}
          />

          {attemptOptions.length > 0 ? (
            <>
              <SelectField
                label={t('national.threads.linkAttempt')}
                value={attemptId}
                onChange={(e) => {
                  setAttemptId(e.target.value);
                  setQuestionId('');
                }}
                options={[{ value: '', label: t('national.threads.noLink') }, ...attemptOptions.map((a) => ({ value: a.id, label: `${L(attemptTitle(a))} · ${fmt.day(a.submittedAt!)}` }))]}
              />
              {attempt && (
                <SelectField
                  label={t('national.threads.linkQuestion')}
                  value={questionId}
                  onChange={(e) => setQuestionId(e.target.value)}
                  options={[
                    { value: '', label: t('national.threads.pickQuestion') },
                    ...questionOptions.map((x) => ({ value: x.id, label: `${t('national.runner.questionN', { n: x.n })} · ${t(attempt.result!.results[x.id] ? 'national.review.correct' : 'national.review.incorrect')}` })),
                  ]}
                />
              )}
            </>
          ) : (
            <p className="text-caption text-ink3">{t('national.threads.noAttemptsToLink')}</p>
          )}

          {linked && (
            <div className="rounded-card bg-sunken p-3.5">
              <p className="flex items-center gap-1.5 text-micro font-bold uppercase tracking-wide text-ink3 rtl:tracking-normal">
                <Link2 size={12} aria-hidden />
                {t('national.threads.linkedPreview')}
              </p>
              <p className="auto-dir mt-1.5 line-clamp-3 text-caption text-ink">{L(questionById[linked.questionId].stem)}</p>
            </div>
          )}
          <p className="text-caption text-ink3">{t('national.threads.composeHint')}</p>
        </div>
        <div className="sticky bottom-0">
          <ChatComposer onSend={send} allowAttach placeholder={t('national.threads.placeholder')} />
        </div>
      </div>
    </BottomSheet>
  );
}

export function Threads() {
  const t = useT();
  const screen = useScreenState('national.threads');
  const threads = useNational((s) => s.threads);
  const [params, setParams] = useSearchParams();
  const composing = params.get('compose') === '1';
  const subjectParam = params.get('subject');
  const preset = { subject: isSubject(subjectParam) ? subjectParam : undefined, chapter: params.get('chapter') ?? undefined, attempt: params.get('attempt') ?? undefined, question: params.get('question') ?? undefined };
  const sorted = useMemo(() => [...threads].sort((a, b) => ((a.messages[a.messages.length - 1]?.at ?? a.createdAt) < (b.messages[b.messages.length - 1]?.at ?? b.createdAt) ? 1 : -1)), [threads]);
  const openCompose = () => setParams({ compose: '1' }, { replace: true });
  const closeCompose = () => setParams({}, { replace: true });

  return (
    <Screen
      bar={<NavBar title={t('national.threads.title')} fallback="/national" />}
      footer={
        <StickyFooter>
          <Button block icon={Plus} onClick={openCompose}>
            {t('national.threads.new')}
          </Button>
        </StickyFooter>
      }
    >
      <StateSwitch {...screen} skeleton={<SkeletonList rows={4} />}>
        {sorted.length === 0 ? (
          <EmptyState icon={MessagesSquare} title={t('national.threads.emptyTitle')} body={t('national.threads.emptyBody')} />
        ) : (
          <section className="space-y-3">
            <p className="text-caption text-ink3">{t('national.threads.intro')}</p>
            <div className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
              {sorted.map((th) => (
                <ThreadRow key={th.id} thread={th} />
              ))}
            </div>
          </section>
        )}
      </StateSwitch>
      {composing && <Compose open onClose={closeCompose} preset={preset} />}
    </Screen>
  );
}

/** /national/threads/:threadId */
export function ThreadScreen() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const { threadId = '' } = useParams();
  const screen = useScreenState('national.thread');
  const thread = useNational((s) => s.threads.find((x) => x.id === threadId));
  const linkedAttempt = useNational((s) => (thread?.link ? s.attempts[thread.link.attemptId] : undefined));
  const teacher = useDb((s) => (thread ? s.teachers[thread.teacherId] : undefined));
  const end = useRef<HTMLDivElement>(null);
  const count = thread?.messages.length ?? 0;

  useEffect(() => {
    setViewingThread(threadId);
    return () => setViewingThread(null);
  }, [threadId]);

  // Opening the conversation — or a reply arriving while it is open — marks it read.
  useEffect(() => {
    if (thread && thread.unread > 0) markThreadRead(thread.id);
  }, [thread]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' });
  }, [count, thread?.awaitingReply, screen.state]);

  if (!thread) {
    return (
      <Screen bar={<NavBar title={t('national.threads.title')} fallback="/national/threads" />}>
        <EmptyState icon={MessagesSquare} title={t('national.threads.missingTitle')} body={t('national.threads.missingBody')} actionLabel={t('national.threads.backToList')} onAction={() => navigate('/national/threads', { replace: true })} />
      </Screen>
    );
  }

  const chapter = thread.chapterId ? chapterById[thread.chapterId] : undefined;
  const linkedQuestion = thread.link ? questionById[thread.link.questionId] : undefined;
  const linkedNumber = thread.link && linkedAttempt ? linkedAttempt.questionIds.indexOf(thread.link.questionId) + 1 : 0;
  const awaiting = thread.messages[thread.messages.length - 1]?.from === 'me';

  return (
    <Screen
      padded={false}
      bar={
        <NavBar
          title={teacher ? L(teacher.name) : t('national.threads.title')}
          subtitle={[t(`common.subject.${thread.subjectId}`), awaiting ? t('national.threads.awaiting') : t('national.threads.answered')].join(' · ')}
          fallback="/national/threads"
          actions={teacher ? <span className="pe-3"><Avatar name={L(teacher.name)} tone={teacher.tone} size={32} /></span> : undefined}
        />
      }
      footer={<ChatComposer onSend={(text, files) => sendThreadMessage(thread.id, text, files)} allowAttach placeholder={t('national.threads.placeholder')} />}
    >
      <div className="space-y-3 px-4 py-4">
        <StateSwitch {...screen} skeleton={<SkeletonList rows={3} />}>
        {/* What the conversation is about */}
        <div className="rounded-card border border-line bg-surface p-3.5">
          <div className="flex items-center gap-2.5">
            <SubjectTile subject={thread.subjectId} size={32} />
            <div className="min-w-0 flex-1">
              <p className="auto-dir truncate text-caption font-semibold text-ink">{L(thread.title)}</p>
              <p className="auto-dir truncate text-micro text-ink3">{[t(`common.subject.${thread.subjectId}`), chapter && L(chapter.title)].filter(Boolean).join(' · ')}</p>
            </div>
          </div>
          {linkedQuestion && linkedAttempt && (
            <button type="button" onClick={() => navigate(`/national/attempt/${linkedAttempt.id}/review`)} className="press mt-3 flex w-full items-start gap-2.5 rounded-ctl bg-sunken p-3 text-start">
              <ClipboardList size={16} className="mt-0.5 text-ink3" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="tnum block text-micro font-semibold text-ink3">{t('national.threads.linkedTo', { exam: L(attemptTitle(linkedAttempt)), n: linkedNumber })}</span>
                <span className="auto-dir mt-0.5 line-clamp-2 text-caption text-ink">{L(linkedQuestion.stem)}</span>
              </span>
              <ChevronEnd size={16} className="mt-0.5" />
            </button>
          )}
        </div>

        {thread.messages.map((msg, i) => {
          const newDay = i === 0 || !isSameDay(thread.messages[i - 1].at, msg.at);
          return (
            <div key={msg.id} className="space-y-3">
              {newDay && <p className="text-center text-micro font-semibold text-ink3">{fmt.when(msg.at, false)}</p>}
              <ChatBubble mine={msg.from === 'me'} time={fmt.time(msg.at)} attachments={msg.attachments}>
                {L(msg.body)}
              </ChatBubble>
            </div>
          );
        })}
        {thread.awaitingReply && <ChatBubble typing author={teacher ? t('national.threads.typing', { teacher: L(teacher.name) }) : undefined} />}
        </StateSwitch>
        <div ref={end} />
      </div>
    </Screen>
  );
}
