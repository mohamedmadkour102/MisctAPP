import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ClipboardCheck, Lock, NotebookPen, Pencil, Play, Plus, Star, Trash2 } from 'lucide-react';
import {
  AssessmentStatusBadge,
  Badge,
  BottomSheet,
  Button,
  Checkbox,
  ChevronEnd,
  Dialog,
  EmptyState,
  IconButton,
  LessonStatusIcon,
  ListGroup,
  Tabs,
  TextArea,
  cn,
  useAction,
  type TabItem,
} from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import { addNote, deleteNote, updateNote } from '@/state/actions';
import { useDb } from '@/state/db';
import { derive } from '@/state/selectors';
import { useSettings } from '@/state/settings';
import type { ID, LText, Note } from '@/data/types';
import { YaraChat } from '@/features/yara/YaraChat';
import type { SlideDeck } from './slides';

/* ───────────── Tabs that stick under the stage ───────────── */

/**
 * Sticky tab bar + panel. The panel of the `fill` tab (the YARA chat) is given the exact height
 * left under the tab bar, and the screen scrolls so the chat composer sits at the bottom.
 */
export function TabHost<T extends string>({
  items,
  value,
  onChange,
  fill,
  children,
}: {
  items: TabItem<T>[];
  value: T;
  onChange: (v: T) => void;
  fill?: T;
  children: (fillHeight: number) => ReactNode;
}) {
  const anchor = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const raf = useRef(0);
  const [height, setHeight] = useState(420);

  useLayoutEffect(() => {
    const main = anchor.current?.closest('main');
    if (!main) return;
    const measure = () => {
      if (main.clientHeight > 0) setHeight(Math.max(320, main.clientHeight - (bar.current?.offsetHeight ?? 48)));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(main);
    return () => ro.disconnect();
  }, []);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const pick = (v: T) => {
    onChange(v);
    if (v !== fill) return;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      const main = anchor.current?.closest('main');
      if (!main || !anchor.current) return;
      const top = main.scrollTop + anchor.current.getBoundingClientRect().top - main.getBoundingClientRect().top;
      main.scrollTo({ top, behavior: useSettings.getState().reduceMotion ? 'auto' : 'smooth' });
    });
  };

  return (
    <>
      <div ref={anchor} />
      <div ref={bar} className="sticky top-0 z-10">
        <Tabs items={items} value={value} onChange={pick} />
      </div>
      <div role="tabpanel" className={value === fill ? undefined : 'px-4 pb-8 pt-4'}>
        {children(height)}
      </div>
    </>
  );
}

/* ───────────── Outline ───────────── */

export const OutlinePanel = memo(function OutlinePanel({ courseId, currentId, onSelect, onQuiz }: { courseId: ID; currentId: ID; onSelect: (lessonId: ID) => void; onQuiz: (assessmentId: ID) => void }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const db = useDb();
  const course = db.courses[courseId];
  if (!course) return null;

  return (
    <div className="space-y-6">
      {course.chapters.map((chapter, i) => {
        const unlocked = derive.chapterUnlocked(db, course, i);
        const lessons = chapter.lessonIds.map((id) => db.lessons[id]).filter(Boolean);
        const done = lessons.filter((l) => l.status === 'completed').length;
        const gateId = unlocked ? undefined : course.chapters.slice(0, i).find((c) => c.assessmentId && !derive.hasPassed(db, c.assessmentId))?.assessmentId;
        const gate = gateId ? db.assessments[gateId] : undefined;
        const quiz = chapter.assessmentId ? db.assessments[chapter.assessmentId] : undefined;
        return (
          <section key={chapter.id} className="space-y-2">
            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="overline">{t('lesson.outline.unit', { n: i + 1 })}</p>
                <h3 className="auto-dir text-body font-semibold text-ink">{L(chapter.title)}</h3>
              </div>
              <span className="tnum shrink-0 pb-0.5 text-caption text-ink3">{t('lesson.outline.done', { done, total: lessons.length })}</span>
            </div>
            {!unlocked && (
              <p className="flex items-start gap-1.5 text-caption font-medium text-warning-ink">
                <Lock size={14} className="mt-0.5" aria-hidden />
                <span className="auto-dir">{gate ? t('lesson.outline.lockedBy', { quiz: L(gate.title) }) : t('lesson.outline.locked')}</span>
              </p>
            )}
            <ListGroup>
              {lessons.map((l) => {
                const current = l.id === currentId;
                const locked = !unlocked;
                return (
                  <button
                    key={l.id}
                    type="button"
                    disabled={locked}
                    aria-current={current ? 'true' : undefined}
                    onClick={() => !current && onSelect(l.id)}
                    className={cn('flex min-h-[56px] w-full items-center gap-3 px-4 py-2.5 text-start', current ? 'bg-tint-blue' : !locked && 'press active:bg-sunken', locked && 'opacity-60')}
                  >
                    <LessonStatusIcon status={l.status} locked={locked} />
                    <span className="min-w-0 flex-1">
                      <span className={cn('auto-dir block truncate text-body text-ink', current ? 'font-semibold' : 'font-medium')}>{L(l.title)}</span>
                      <span className="mt-0.5 flex items-center gap-1.5 text-caption text-ink3">
                        <span>{t(`common.lessonKind.${l.kind}`)}</span>
                        <span aria-hidden>·</span>
                        <span className="tnum">{fmt.duration(l.durationSec)}</span>
                        <span className="sr-only">{t(`common.status.lesson.${locked ? 'locked' : l.status}`)}</span>
                      </span>
                    </span>
                    {current ? <Badge tone="info">{t('lesson.outline.current')}</Badge> : locked ? null : <ChevronEnd />}
                  </button>
                );
              })}
              {quiz && (
                <button type="button" onClick={() => onQuiz(quiz.id)} className="press flex min-h-[56px] w-full items-center gap-3 px-4 py-2.5 text-start active:bg-sunken">
                  <ClipboardCheck size={20} className="text-ink3" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="auto-dir block truncate text-body font-medium text-ink">{L(quiz.title)}</span>
                    <span className="mt-0.5 block text-caption text-ink3">{t('lesson.outline.unitQuiz')}</span>
                  </span>
                  <AssessmentStatusBadge status={derive.assessmentState(db, quiz).status} />
                </button>
              )}
            </ListGroup>
          </section>
        );
      })}
    </div>
  );
});

/* ───────────── Transcript ───────────── */

export const TranscriptPanel = memo(function TranscriptPanel({
  deck,
  activeIndex,
  dir,
  languageName,
  onSeek,
  onSettings,
}: {
  deck: SlideDeck;
  activeIndex: number;
  dir: 'ltr' | 'rtl';
  languageName: string;
  onSeek: (sec: number) => void;
  onSettings: () => void;
}) {
  const t = useT();
  const fmt = useFmt();
  const rows = useRef(new Map<number, HTMLButtonElement>());
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    rows.current.get(activeIndex)?.scrollIntoView({ block: 'nearest', behavior: useSettings.getState().reduceMotion ? 'auto' : 'smooth' });
  }, [activeIndex]);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 text-caption text-ink3">{t('lesson.transcript.language', { lang: languageName })}</p>
        <button type="button" onClick={onSettings} className="press -me-2 min-h-[44px] shrink-0 px-2 text-caption font-semibold text-cyan-ink">
          {t('lesson.transcript.change')}
        </button>
      </div>
      <ol className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
        {deck.slides
          .filter((s) => s.text)
          .map((s) => {
            const active = s.index === activeIndex;
            return (
              <li key={s.index}>
                <button
                  type="button"
                  ref={(el) => {
                    if (el) rows.current.set(s.index, el);
                    else rows.current.delete(s.index);
                  }}
                  aria-current={active ? 'true' : undefined}
                  onClick={() => onSeek(s.start)}
                  className={cn('flex w-full scroll-mb-4 scroll-mt-16 gap-3 border-s-[3px] px-3.5 py-3 text-start', active ? 'border-cyan bg-tint-blue' : 'press border-transparent active:bg-sunken')}
                >
                  <span className={cn('tnum w-10 shrink-0 pt-0.5 text-caption font-semibold', active ? 'text-cyan-ink' : 'text-ink3')}>
                    {fmt.clock(s.start)}
                  </span>
                  <span className="min-w-0 flex-1">
                    {s.kind !== 'point' && <span className="mb-0.5 block text-micro font-bold text-ink3">{t(s.kind === 'intro' ? 'lesson.transcript.intro' : 'lesson.transcript.recap')}</span>}
                    <span dir={dir} className={cn('block text-body', active ? 'font-medium text-ink' : 'text-ink2')}>
                      {s.text}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
      </ol>
      <p className="pt-1 text-caption text-ink3">{t('lesson.transcript.hint')}</p>
    </div>
  );
});

/* ───────────── Key points (interactive lessons) ───────────── */

export const KeyPointsPanel = memo(function KeyPointsPanel({ points, summary }: { points: LText[]; summary: LText }) {
  const L = useL();
  return (
    <div className="space-y-4">
      <p className="auto-dir text-body text-ink2">{L(summary)}</p>
      <ol className="space-y-3">
        {points.map((p, i) => (
          <li key={i} className="flex gap-3">
            <span className="tnum grid h-7 w-7 shrink-0 place-items-center rounded-full bg-tint-cyan text-caption font-bold text-cyan-ink">{i + 1}</span>
            <p className="auto-dir min-w-0 flex-1 text-body text-ink">{L(p)}</p>
          </li>
        ))}
      </ol>
    </div>
  );
});

/* ───────────── Notes ───────────── */

interface Draft {
  id?: ID;
  atSec?: number;
  body: string;
  important: boolean;
}

export const NotesPanel = memo(function NotesPanel({
  lessonId,
  nowSec,
  getTime,
  onSeek,
  onBeforeCompose,
  composeTick,
}: {
  lessonId: ID;
  /** Current second of the lesson, for the "add note at…" label. Omit for lessons without a timeline. */
  nowSec?: number;
  getTime?: () => number;
  onSeek?: (sec: number) => void;
  onBeforeCompose?: () => void;
  /** Bump to open the composer from outside the panel. */
  composeTick: number;
}) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const all = useDb((s) => s.notes);
  const notes = useMemo(
    () => all.filter((n) => n.lessonId === lessonId).sort((a, b) => (a.atSec ?? 1e9) - (b.atSec ?? 1e9) || (a.createdAt < b.createdAt ? 1 : -1)),
    [all, lessonId],
  );
  const [draft, setDraft] = useState<Draft | null>(null);
  const [doomed, setDoomed] = useState<Note | null>(null);

  const compose = () => {
    onBeforeCompose?.();
    setDraft({ atSec: getTime ? Math.floor(getTime()) : undefined, body: '', important: false });
  };
  const seen = useRef(composeTick);
  useEffect(() => {
    if (composeTick === seen.current) return;
    seen.current = composeTick;
    compose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [composeTick]);

  const save = useAction(
    (d: Draft) => {
      if (d.id) updateNote(d.id, { body: d.body, important: d.important });
      else addNote({ body: d.body, lessonId, atSec: d.atSec, important: d.important });
      setDraft(null);
    },
    { success: t('lesson.notes.saved'), offlineOk: true, delay: 320 },
  );
  const remove = useAction(
    (id: ID) => {
      deleteNote(id);
      setDoomed(null);
    },
    { success: t('lesson.notes.deleted'), offlineOk: true, delay: 320 },
  );

  return (
    <div className="space-y-3">
      <Button variant="tonal" block icon={Plus} onClick={compose}>
        {nowSec != null ? t('lesson.notes.addAt', { time: fmt.clock(nowSec) }) : t('lesson.notes.add')}
      </Button>

      {notes.length === 0 ? (
        <EmptyState icon={NotebookPen} title={t('lesson.notes.emptyTitle')} body={t(nowSec != null ? 'lesson.notes.emptyBody' : 'lesson.notes.emptyBodyPlain')} />
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
          {notes.map((n) => (
            <li key={n.id} className="py-1.5 ps-4 pe-1">
              <div className="flex items-center gap-2">
                {n.atSec != null && onSeek ? (
                  <button
                    type="button"
                    dir="ltr"
                    aria-label={t('lesson.notes.jumpTo', { time: fmt.clock(n.atSec) })}
                    onClick={() => onSeek(n.atSec!)}
                    className="press tnum relative inline-flex h-7 shrink-0 items-center gap-1 rounded-full bg-tint-cyan px-2.5 text-caption font-bold text-cyan-ink after:absolute after:-inset-y-2.5 after:inset-x-0"
                  >
                    <Play size={11} fill="currentColor" aria-hidden />
                    {fmt.clock(n.atSec)}
                  </button>
                ) : (
                  <span className="text-caption font-semibold text-ink3">{fmt.day(n.createdAt)}</span>
                )}
                <span className="ms-auto flex shrink-0 items-center">
                  <IconButton icon={Star} size={19} active={n.important} label={t(n.important ? 'lesson.notes.unmarkImportant' : 'lesson.notes.markImportant')} onClick={() => updateNote(n.id, { important: !n.important })} />
                  <IconButton icon={Pencil} size={18} label={t('common.edit')} onClick={() => setDraft({ id: n.id, atSec: n.atSec, body: L(n.body), important: n.important })} />
                  <IconButton icon={Trash2} size={18} tone="danger" label={t('common.delete')} onClick={() => setDoomed(n)} />
                </span>
              </div>
              <p className="auto-dir whitespace-pre-wrap break-words pe-3 text-body text-ink">{L(n.body)}</p>
              <p className="pb-1.5 pt-1 text-micro text-ink3">
                {n.important && <span className="font-semibold text-orange-ink">{t('lesson.notes.importantTag')} · </span>}
                {t('lesson.notes.updated', { when: fmt.rel(n.updatedAt) })}
              </p>
            </li>
          ))}
        </ul>
      )}

      <BottomSheet
        open={!!draft}
        onClose={() => setDraft(null)}
        title={t(draft?.id ? 'lesson.notes.editTitle' : 'lesson.notes.newTitle')}
        subtitle={draft?.atSec != null ? t('lesson.notes.at', { time: fmt.clock(draft.atSec) }) : undefined}
        footer={
          <Button block loading={save.pending} disabled={!draft?.body.trim()} onClick={() => draft && save.run(draft)}>
            {t('lesson.notes.save')}
          </Button>
        }
      >
        {draft && (
          <div className="space-y-1 pt-1">
            <TextArea
              label={t('lesson.notes.field')}
              placeholder={t('lesson.notes.placeholder')}
              value={draft.body}
              maxLength={600}
              rows={5}
              autoFocus
              onChange={(e) => setDraft({ ...draft, body: e.target.value })}
            />
            <Checkbox checked={draft.important} onChange={(v) => setDraft({ ...draft, important: v })}>
              {t('lesson.notes.important')}
            </Checkbox>
          </div>
        )}
      </BottomSheet>

      <Dialog
        open={!!doomed}
        onClose={() => setDoomed(null)}
        title={t('lesson.notes.deleteTitle')}
        body={t('lesson.notes.deleteBody')}
        icon={Trash2}
        tone="danger"
        confirmLabel={t('common.delete')}
        loading={remove.pending}
        onConfirm={() => doomed && remove.run(doomed.id)}
      />
    </div>
  );
});

/* ───────────── YARA ───────────── */

export const YaraPanel = memo(function YaraPanel({ lessonId, height }: { lessonId: ID; height: number }) {
  return (
    <div className="bg-app" style={{ height }}>
      <YaraChat context={`lesson:${lessonId}`} lessonId={lessonId} />
    </div>
  );
});
