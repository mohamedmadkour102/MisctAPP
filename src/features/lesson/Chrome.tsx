import { forwardRef, useEffect, useState, type ReactNode } from 'react';
import { ArrowRight, Bookmark, Check, CheckCircle2, ChevronLeft, ClipboardCheck, Download, Ellipsis, Lock, NotebookPen, PlayCircle, RotateCcw, X, Zap, type LucideIcon, type LucideProps } from 'lucide-react';
import { Badge, BottomSheet, Button, Dialog, ListGroup, ListRow, ProgressBar, Segmented, Skeleton, SkeletonList, Switch, cn } from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import { useSettings } from '@/state/settings';
import type { LessonCompletion } from '@/state/actions';
import type { CourseProgress } from '@/data/derive';
import type { Assessment, Chapter, Course, Lang, Lesson } from '@/data/types';
import { sizeLabel, type NextStep } from './logic';

/** Leading "previous" chevron that mirrors in RTL (Button only flips its trailing icon). */
const PrevIcon: LucideIcon = forwardRef<SVGSVGElement, LucideProps>(function PrevIcon({ className, ...rest }, ref) {
  return <ChevronLeft ref={ref} {...rest} className={cn(className, 'rtl:-scale-x-100')} />;
});

/* ───────────── Under the stage: what this lesson is, and what you can do with it ───────────── */

const RING = 2 * Math.PI * 10;

function ActionTile({ icon, label, hint, onClick, pressed }: { icon: ReactNode; label: string; /** Longer description for assistive tech. */ hint?: string; onClick: () => void; pressed?: boolean }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={pressed} aria-label={hint} title={hint} className="press flex min-h-[60px] min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-ctl px-1 py-1.5 text-ink2 active:bg-sunken">
      {icon}
      <span className="max-w-full truncate text-micro font-semibold">{label}</span>
    </button>
  );
}

export interface DownloadState {
  downloaded: boolean;
  progress: number | null;
  start: () => void;
  cancel: () => void;
}

export function LessonHeader({
  lesson,
  course,
  chapter,
  chapterNo,
  position,
  total,
  prev,
  next,
  nextLocked,
  gate,
  onGo,
  onQuiz,
  bookmarked,
  onBookmark,
  download,
  onRemoveDownload,
  onNote,
  onMore,
}: {
  lesson: Lesson;
  course: Course;
  chapter?: Chapter;
  chapterNo: number;
  position: number;
  total: number;
  prev?: Lesson;
  next?: Lesson;
  nextLocked: boolean;
  /** The quiz to take next: it opens the next unit, or closes the course after the last lesson. */
  gate?: Assessment;
  onGo: (lesson: Lesson) => void;
  onQuiz: (assessment: Assessment) => void;
  bookmarked: boolean;
  onBookmark: () => void;
  download: DownloadState;
  onRemoveDownload: () => void;
  onNote: () => void;
  onMore: () => void;
}) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const [confirmRemove, setConfirmRemove] = useState(false);
  const completed = lesson.status === 'completed';
  const size = sizeLabel(t, lesson.downloadSizeMb);

  return (
    <section className="space-y-4 bg-surface px-4 pb-2 pt-4">
      <div>
        <p className="overline auto-dir">{chapter ? t('lesson.header.unit', { n: chapterNo, title: L(chapter.title) }) : L(course.title)}</p>
        <h2 className="auto-dir mt-1 text-title font-bold text-ink">{L(lesson.title)}</h2>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-caption text-ink3">
          <span className="tnum">{t('lesson.player.position', { n: position, total })}</span>
          <span aria-hidden>·</span>
          <span>{t(`common.lessonKind.${lesson.kind}`)}</span>
          <span aria-hidden>·</span>
          <span className="tnum">{fmt.duration(lesson.durationSec)}</span>
          {completed && (
            <Badge tone="success" icon={Check}>
              {t('common.status.lesson.completed')}
            </Badge>
          )}
        </p>
        <p className="auto-dir mt-2 text-body text-ink2">{L(lesson.summary)}</p>
      </div>

      <div className="flex gap-2.5">
        <Button variant="outline" icon={PrevIcon} disabled={!prev} onClick={() => prev && onGo(prev)} className="min-w-0 flex-1">
          {t('lesson.header.previous')}
        </Button>
        {gate && (!next || nextLocked) ? (
          <Button variant="tonal" icon={ClipboardCheck} onClick={() => onQuiz(gate)} className="min-w-0 flex-1">
            {t('lesson.header.unitQuiz')}
          </Button>
        ) : (
          <Button variant="outline" iconEnd={nextLocked ? Lock : ArrowRight} flipIcon={!nextLocked} disabled={!next || nextLocked} onClick={() => next && onGo(next)} className="min-w-0 flex-1">
            {t('lesson.header.next')}
          </Button>
        )}
      </div>
      {next && nextLocked && gate && <p className="auto-dir -mt-1.5 text-caption text-ink3">{t('lesson.header.nextLocked', { quiz: L(gate.title) })}</p>}

      <div className="-mx-1 flex">
        <ActionTile
          icon={<Bookmark size={22} className={bookmarked ? 'text-orange-ink' : undefined} fill={bookmarked ? 'currentColor' : 'none'} aria-hidden />}
          label={t(bookmarked ? 'lesson.actions.bookmarked' : 'lesson.actions.bookmark')}
          pressed={bookmarked}
          onClick={onBookmark}
        />
        {download.progress != null ? (
          <ActionTile
            icon={
              <span className="relative grid h-6 w-6 place-items-center" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(download.progress)} aria-label={t('lesson.download.progress', { n: Math.round(download.progress) })}>
                <svg viewBox="0 0 24 24" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden>
                  <circle cx="12" cy="12" r="10" fill="none" strokeWidth="3" className="stroke-line" />
                  <circle cx="12" cy="12" r="10" fill="none" strokeWidth="3" strokeLinecap="round" className="stroke-cyan" strokeDasharray={RING} strokeDashoffset={RING * (1 - download.progress / 100)} />
                </svg>
                <X size={11} strokeWidth={3} aria-hidden />
              </span>
            }
            label={fmt.pct(download.progress)}
            hint={t('lesson.download.cancel')}
            onClick={download.cancel}
          />
        ) : download.downloaded ? (
          <ActionTile icon={<CheckCircle2 size={22} className="text-success-ink" aria-hidden />} label={t('lesson.download.done')} hint={t('lesson.download.doneHint')} onClick={() => setConfirmRemove(true)} />
        ) : (
          <ActionTile icon={<Download size={22} aria-hidden />} label={t('common.download')} hint={t('lesson.download.action', { size })} onClick={download.start} />
        )}
        <ActionTile icon={<NotebookPen size={22} aria-hidden />} label={t('lesson.actions.note')} onClick={onNote} />
        <ActionTile icon={<Ellipsis size={22} aria-hidden />} label={t('common.more')} onClick={onMore} />
      </div>

      <Dialog
        open={confirmRemove}
        onClose={() => setConfirmRemove(false)}
        title={t('lesson.download.removeTitle')}
        body={t('lesson.download.removeBody', { size })}
        icon={Download}
        tone="danger"
        confirmLabel={t('common.remove')}
        onConfirm={() => {
          setConfirmRemove(false);
          onRemoveDownload();
        }}
      />
    </section>
  );
}

/* ───────────── Narration settings ───────────── */

export function NarrationSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const narrationLang = useSettings((s) => s.narrationLang);
  const narrationVoice = useSettings((s) => s.narrationVoice);
  const captions = useSettings((s) => s.captions);
  const autoplayNext = useSettings((s) => s.autoplayNext);
  const set = useSettings((s) => s.set);
  return (
    <BottomSheet open={open} onClose={onClose} title={t('lesson.narration.title')} subtitle={t('lesson.narration.subtitle')}>
      <div className="space-y-5 pb-2 pt-2">
        <div className="space-y-2">
          <p className="text-caption font-semibold text-ink2">{t('lesson.narration.language')}</p>
          <Segmented<Lang>
            className="w-full"
            value={narrationLang}
            onChange={(v) => set({ narrationLang: v })}
            items={[
              { value: 'ar', label: t('lesson.narration.langAr') },
              { value: 'en', label: t('lesson.narration.langEn') },
            ]}
          />
          <p className="text-caption text-ink3">{t('lesson.narration.languageHint')}</p>
        </div>
        <div className="space-y-2">
          <p className="text-caption font-semibold text-ink2">{t('lesson.narration.voice')}</p>
          <Segmented<'female' | 'male'>
            className="w-full"
            value={narrationVoice}
            onChange={(v) => set({ narrationVoice: v })}
            items={[
              { value: 'female', label: t('lesson.narration.female') },
              { value: 'male', label: t('lesson.narration.male') },
            ]}
          />
        </div>
        <ListGroup>
          <ListRow title={t('lesson.narration.captions')} subtitle={t('lesson.narration.captionsHint')} trailing={<Switch checked={captions} onChange={(v) => set({ captions: v })} label={t('lesson.narration.captions')} />} />
          <ListRow title={t('lesson.narration.autoplay')} subtitle={t('lesson.narration.autoplayHint')} trailing={<Switch checked={autoplayNext} onChange={(v) => set({ autoplayNext: v })} label={t('lesson.narration.autoplay')} />} />
        </ListGroup>
      </div>
    </BottomSheet>
  );
}

/* ───────────── Completion ───────────── */

export interface CompletionData {
  result: LessonCompletion;
  /** 'ended' = played to the end (auto-advance may apply); 'manual' = marked or finished by hand. */
  source: 'ended' | 'manual';
}

const AUTO_ADVANCE_SEC = 5;

export function CompletionSheet({
  data,
  lesson,
  course,
  progress,
  step,
  autoplay,
  onClose,
  onStep,
  onReplay,
  onCourse,
}: {
  data: CompletionData | null;
  lesson: Lesson;
  course: Course;
  progress: CourseProgress;
  step: NextStep;
  autoplay: boolean;
  onClose: () => void;
  /** Go to the next step. `auto` is true when the countdown ran out. */
  onStep: (auto: boolean) => void;
  onReplay?: () => void;
  onCourse: () => void;
}) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const counting = !!data && autoplay && data.source === 'ended' && step.kind === 'lesson';
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    setLeft(counting ? AUTO_ADVANCE_SEC : null);
  }, [counting]);
  useEffect(() => {
    if (left == null) return;
    if (left <= 0) {
      onStep(true);
      return;
    }
    const id = window.setTimeout(() => setLeft((n) => (n == null ? n : n - 1)), 1000);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left]);

  if (!data) return null;
  const again = data.result.alreadyDone;

  const primary =
    step.kind === 'lesson' ? (
      <Button block iconEnd={ArrowRight} flipIcon onClick={() => onStep(false)}>
        {left != null ? t('lesson.complete.nextIn', { n: left }) : t('lesson.complete.next')}
      </Button>
    ) : step.kind === 'quiz' ? (
      <Button block icon={ClipboardCheck} onClick={() => onStep(false)}>
        {t('lesson.complete.quiz')}
      </Button>
    ) : (
      <Button block onClick={() => onStep(false)}>
        {t('lesson.complete.backToCourse')}
      </Button>
    );

  return (
    <BottomSheet
      open
      onClose={onClose}
      title={t(again ? 'lesson.complete.againTitle' : 'lesson.complete.title')}
      footer={
        <div className="space-y-2">
          {primary}
          {left != null ? (
            <Button variant="ghost" block onClick={() => setLeft(null)}>
              {t('lesson.complete.cancelAuto')}
            </Button>
          ) : (
            <div className="flex gap-2">
              {onReplay && (
                <Button variant="ghost" icon={RotateCcw} onClick={onReplay} className="min-w-0 flex-1">
                  {t('lesson.complete.replay')}
                </Button>
              )}
              {step.kind !== 'course' && (
                <Button variant="ghost" onClick={onCourse} className="min-w-0 flex-1">
                  {t('lesson.complete.backToCourse')}
                </Button>
              )}
            </div>
          )}
        </div>
      }
    >
      <div className="flex flex-col items-center pt-1 text-center">
        <span className="grid h-16 w-16 animate-pop-in place-items-center rounded-full bg-tint-green text-success-ink">
          <Check size={34} strokeWidth={2.6} aria-hidden />
        </span>
        <h3 className="auto-dir mt-3 text-title font-bold text-ink">{L(lesson.title)}</h3>
        <p className="mt-1 max-w-[300px] text-caption text-ink3">{t(again ? 'lesson.complete.againBody' : 'lesson.complete.body')}</p>
        {!again && data.result.xp > 0 && (
          <span className="tnum mt-3 inline-flex min-h-[32px] animate-pop-in items-center gap-1.5 rounded-full bg-tint-orange px-3 text-caption font-bold text-orange-ink">
            <Zap size={15} fill="currentColor" aria-hidden />
            {t('common.xpGain', { n: data.result.xp })}
          </span>
        )}
      </div>

      <div className="mt-5 rounded-card border border-line p-3.5">
        <div className="mb-2 flex items-center justify-between gap-3 text-caption">
          <span className="auto-dir min-w-0 truncate font-semibold text-ink">{L(course.title)}</span>
          <span className="tnum shrink-0 font-semibold text-ink2">{fmt.pct(progress.percent)}</span>
        </div>
        <ProgressBar value={progress.percent} thick label={t('lesson.complete.courseProgress')} />
        <p className="tnum mt-2 text-caption text-ink3">{t('common.lessonsProgress', { done: progress.done, total: progress.total })}</p>
      </div>

      <div className="mt-3 flex items-center gap-3 rounded-card bg-sunken p-3.5">
        {step.kind === 'lesson' ? <PlayCircle size={22} className="text-cyan-ink" aria-hidden /> : step.kind === 'quiz' ? <ClipboardCheck size={22} className="text-orange-ink" aria-hidden /> : <CheckCircle2 size={22} className="text-success-ink" aria-hidden />}
        <div className="min-w-0 flex-1">
          <p className="text-micro font-bold text-ink3">{t(step.kind === 'lesson' ? 'lesson.complete.upNext' : step.kind === 'quiz' ? 'lesson.complete.quizNext' : 'lesson.complete.allWatched')}</p>
          <p className="auto-dir truncate text-body font-semibold text-ink">{step.kind === 'lesson' ? L(step.lesson.title) : step.kind === 'quiz' ? L(step.assessment.title) : L(course.title)}</p>
          {step.kind === 'quiz' && <p className="auto-dir mt-0.5 text-caption text-ink3">{t('lesson.complete.quizHint')}</p>}
          {step.kind === 'course' && <p className="mt-0.5 text-caption text-ink3">{t('lesson.complete.courseHint')}</p>}
        </div>
        {step.kind === 'lesson' && <span className="tnum shrink-0 text-caption text-ink3">{fmt.duration(step.lesson.durationSec)}</span>}
      </div>
    </BottomSheet>
  );
}

/* ───────────── Loading placeholder ───────────── */

export function PlayerSkeleton() {
  return (
    <div aria-busy="true">
      <Skeleton className="aspect-video w-full rounded-none" />
      <div className="space-y-4 px-4 pt-4">
        <Skeleton className="h-3 w-1/3" />
        <Skeleton className="h-6 w-4/5" />
        <Skeleton className="h-3.5 w-full" />
        <div className="flex gap-2.5">
          <Skeleton className="h-12 flex-1" />
          <Skeleton className="h-12 flex-1" />
        </div>
        <SkeletonList rows={3} avatar={false} />
      </div>
    </div>
  );
}
