import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Download as DownloadIcon, HardDrive, Play, Trash2 } from 'lucide-react';
import { Button, CourseCover, Dialog, EmptyState, IconButton, IconTile, NavBar, Screen, SectionHeader, SkeletonList, StateSwitch, useAction, useScreenState } from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import { removeDownload } from '@/state/actions';
import { useDb } from '@/state/db';
import type { Course, Download, Lesson } from '@/data/types';
import { sizeLabel } from './logic';

interface Row {
  download: Download;
  lesson: Lesson;
  course?: Course;
}

export function DownloadsScreen() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const screen = useScreenState('lesson.downloads');
  const downloads = useDb((s) => s.downloads);
  const lessons = useDb((s) => s.lessons);
  const courses = useDb((s) => s.courses);
  const [doomed, setDoomed] = useState<Row | null>(null);
  const [confirmAll, setConfirmAll] = useState(false);

  const rows = useMemo<Row[]>(
    () => downloads.flatMap((d) => (lessons[d.lessonId] ? [{ download: d, lesson: lessons[d.lessonId], course: courses[lessons[d.lessonId].courseId] }] : [])),
    [downloads, lessons, courses],
  );
  const totalMb = rows.reduce((n, r) => n + r.download.sizeMb, 0);

  const removeOne = useAction(
    (row: Row) => {
      removeDownload(row.lesson.id);
      setDoomed(null);
    },
    { success: t('lesson.downloads.removed'), offlineOk: true, delay: 320 },
  );
  const removeAll = useAction(
    () => {
      rows.forEach((r) => removeDownload(r.lesson.id));
      setConfirmAll(false);
    },
    { success: t('lesson.downloads.removedAll'), offlineOk: true, delay: 420 },
  );

  const empty = (
    <EmptyState icon={DownloadIcon} title={t('lesson.downloads.emptyTitle')} body={t('lesson.downloads.emptyBody')} actionLabel={t('lesson.downloads.emptyAction')} onAction={() => navigate('/learning/courses')} />
  );

  return (
    <Screen bar={<NavBar title={t('lesson.downloads.title')} fallback="/account" />}>
      <StateSwitch {...screen} skeleton={<SkeletonList rows={4} />} empty={empty}>
        {rows.length === 0 ? (
          empty
        ) : (
          <>
            <section className="flex items-center gap-3.5">
              <IconTile icon={HardDrive} tone="cyan" size={48} />
              <div className="min-w-0 flex-1">
                <p className="text-caption font-semibold text-ink3">{t('lesson.downloads.storage')}</p>
                <p className="tnum text-display font-bold text-ink">
                  <span dir="ltr">{sizeLabel(t, totalMb)}</span>
                </p>
                <p className="text-caption text-ink3">{t('lesson.downloads.offlineNote', { lessons: t('common.lessonsCount', { count: rows.length }) })}</p>
              </div>
            </section>

            <section className="space-y-3">
              <SectionHeader title={t('lesson.downloads.listTitle')} count={rows.length} />
              <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
                {rows.map((row) => {
                  const { download, lesson, course } = row;
                  const title = L(lesson.title);
                  return (
                    <li key={download.id} className="flex items-center">
                      <button type="button" aria-label={t('lesson.downloads.play', { title })} onClick={() => navigate(`/learning/lesson/${lesson.id}`)} className="press flex min-h-[72px] min-w-0 flex-1 items-center gap-3 py-3 ps-3 text-start active:bg-sunken">
                        <span className="relative block w-[76px] shrink-0">
                          <CourseCover subject={course?.subject ?? 'general'} />
                          <span className="absolute inset-0 grid place-items-center">
                            <span className="grid h-7 w-7 place-items-center rounded-full bg-scrim/70 text-white">
                              <Play size={13} fill="currentColor" aria-hidden />
                            </span>
                          </span>
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="auto-dir block truncate text-body font-semibold text-ink">{title}</span>
                          {course && <span className="auto-dir block truncate text-caption text-ink3">{L(course.title)}</span>}
                          <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-micro font-medium text-ink3">
                            <span className="tnum" dir="ltr">
                              {sizeLabel(t, download.sizeMb)}
                            </span>
                            <span aria-hidden>·</span>
                            <span>{fmt.day(download.at)}</span>
                            {lesson.status === 'completed' && (
                              <span className="inline-flex items-center gap-0.5 text-success-ink">
                                <Check size={12} strokeWidth={3} aria-hidden />
                                {t('common.status.lesson.completed')}
                              </span>
                            )}
                          </span>
                        </span>
                      </button>
                      <IconButton icon={Trash2} size={19} tone="danger" label={t('lesson.downloads.removeOne', { title })} onClick={() => setDoomed(row)} />
                    </li>
                  );
                })}
              </ul>
              <Button variant="dangerTonal" block icon={Trash2} onClick={() => setConfirmAll(true)}>
                {t('lesson.downloads.removeAll')}
              </Button>
            </section>
          </>
        )}
      </StateSwitch>

      <Dialog
        open={!!doomed}
        onClose={() => setDoomed(null)}
        title={t('lesson.downloads.removeTitle')}
        body={doomed ? t('lesson.downloads.removeBody', { title: L(doomed.lesson.title), size: sizeLabel(t, doomed.download.sizeMb) }) : undefined}
        icon={Trash2}
        tone="danger"
        confirmLabel={t('common.remove')}
        loading={removeOne.pending}
        onConfirm={() => doomed && removeOne.run(doomed)}
      />
      <Dialog
        open={confirmAll}
        onClose={() => setConfirmAll(false)}
        title={t('lesson.downloads.removeAllTitle')}
        body={t('lesson.downloads.removeAllBody', { size: sizeLabel(t, totalMb) })}
        icon={Trash2}
        tone="danger"
        confirmLabel={t('lesson.downloads.removeAllConfirm')}
        loading={removeAll.pending}
        onConfirm={() => removeAll.run()}
      />
    </Screen>
  );
}
