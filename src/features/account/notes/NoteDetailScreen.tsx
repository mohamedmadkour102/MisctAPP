import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { BookOpen, Check, FileDown, FileText, FileType2, NotebookPen, PlayCircle, Share2, Star, Trash2, TriangleAlert, UserMinus } from 'lucide-react';
import {
  Avatar,
  BottomSheet,
  Button,
  Dialog,
  EmptyState,
  IconButton,
  IconTile,
  ListGroup,
  ListRow,
  NavBar,
  ProgressBar,
  Screen,
  SectionHeader,
  SkeletonDetail,
  StateSwitch,
  StickyFooter,
  TextArea,
  cn,
  toast,
  useAction,
  useBack,
  useDisclosure,
  useScreenState,
} from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import type { ShareTarget, Tone } from '@/data/types';
import { deleteNote, shareNote, updateNote } from '@/state/actions';
import { mutate, useDb } from '@/state/db';
import { useDemo } from '@/state/demo';
import { dayKey } from '@/lib/time';
import { Group, ToggleRow } from '../shared';
import { NOTE_MAX } from './NotesScreen';

type ExportFormat = 'pdf' | 'docx';

function TargetRow({ name, subtitle, tone, checked, locked, lockedLabel, onToggle }: { name: string; subtitle: string; tone?: Tone; checked: boolean; locked: boolean; lockedLabel: string; onToggle: () => void }) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} disabled={locked} onClick={onToggle} className={cn('flex min-h-[56px] w-full items-center gap-3 px-4 py-2.5 text-start', !locked && 'press active:bg-sunken')}>
      <Avatar name={name} tone={tone} size={36} />
      <span className="min-w-0 flex-1">
        <span className="auto-dir block truncate text-body font-medium text-ink">{name}</span>
        <span className="block truncate text-caption text-ink3">{locked ? lockedLabel : subtitle}</span>
      </span>
      <span className={cn('grid h-5 w-5 shrink-0 place-items-center rounded-[5px] border', checked ? (locked ? 'border-line2 bg-line2 text-surface' : 'border-navy bg-navy text-white') : 'border-line2 bg-surface')}>
        {checked && <Check size={14} strokeWidth={3} aria-hidden />}
      </span>
    </button>
  );
}

export function NoteDetailScreen() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const goBack = useBack('/account/notes');
  const { id = '' } = useParams();
  const screen = useScreenState('account.note');

  const note = useDb((s) => s.notes.find((n) => n.id === id));
  const lesson = useDb((s) => (note?.lessonId ? s.lessons[note.lessonId] : undefined));
  const course = useDb((s) => (note?.courseId ? s.courses[note.courseId] : undefined));
  const teachers = useDb((s) => s.teachers);
  const classmates = useDb((s) => s.classmates);

  const saved = note ? L(note.body) : '';
  const [body, setBody] = useState(saved);
  const [picked, setPicked] = useState<ShareTarget[]>([]);
  const [format, setFormat] = useState<ExportFormat>('pdf');
  const [progress, setProgress] = useState<number | null>(null);
  const [gone, setGone] = useState(false);
  const share = useDisclosure();
  const exporter = useDisclosure();
  const remove = useDisclosure();
  const leave = useDisclosure();
  const timer = useRef<number>();
  useEffect(
    () => () => {
      window.clearInterval(timer.current);
      window.clearTimeout(timer.current);
    },
    [],
  );

  const dirty = body.trim() !== saved.trim();
  const sharedIds = useMemo(() => new Set(note?.sharedWith.map((s) => s.id) ?? []), [note?.sharedWith]);
  const tones = useMemo(() => {
    const map = new Map<string, Tone>();
    Object.values(teachers).forEach((x) => map.set(x.id, x.tone));
    classmates.forEach((x) => map.set(x.id, x.tone));
    return map;
  }, [teachers, classmates]);

  const save = useAction(
    () => {
      updateNote(id, { body });
      return true;
    },
    { success: t('account.note.saved'), offlineOk: true },
  );
  const doShare = useAction(
    () => {
      shareNote(id, picked);
      return picked.length;
    },
    { offlineOk: true },
  );
  const doDelete = useAction(
    () => {
      setGone(true);
      deleteNote(id);
      goBack();
      return true;
    },
    { success: t('account.note.deleted'), offlineOk: true },
  );

  if (!note) {
    // Just deleted: stay blank for the moment it takes to leave the screen.
    if (gone) return <Screen bar={<NavBar title={t('account.note.title')} fallback="/account/notes" />}>{null}</Screen>;
    return (
      <Screen bar={<NavBar title={t('account.note.title')} fallback="/account/notes" />}>
        <EmptyState icon={NotebookPen} title={t('account.note.missingTitle')} body={t('account.note.missingBody')} actionLabel={t('account.note.backToNotes')} onAction={() => navigate('/account/notes', { replace: true })} />
      </Screen>
    );
  }

  const toggleTarget = (target: ShareTarget) => setPicked((list) => (list.some((x) => x.id === target.id) ? list.filter((x) => x.id !== target.id) : [...list, target]));
  const isPicked = (targetId: string) => sharedIds.has(targetId) || picked.some((x) => x.id === targetId);

  const onShare = async () => {
    const n = await doShare.run();
    if (!n) return;
    share.hide();
    setPicked([]);
    toast(t('account.note.share.done', { count: n }), { tone: 'success' });
  };

  const unshare = (target: ShareTarget) => {
    mutate(
      (d) => {
        const n = d.notes.find((x) => x.id === id);
        if (n) n.sharedWith = n.sharedWith.filter((s) => s.id !== target.id);
      },
      { sync: false },
    );
    toast(t('account.note.share.stopped', { name: L(target.name) }));
  };

  const fileName = `Note_${course?.code ?? 'General'}_${dayKey(new Date())}.${format}`;
  const startExport = () => {
    if (useDemo.getState().forced === 'offline') {
      toast(t('common.offlineAction'), { tone: 'offline' });
      return;
    }
    let value = 0;
    setProgress(0);
    timer.current = window.setInterval(() => {
      value = Math.min(100, value + 9);
      setProgress(value);
      if (value < 100) return;
      window.clearInterval(timer.current);
      timer.current = window.setTimeout(() => {
        setProgress(null);
        exporter.hide();
        toast(t('account.note.export.done', { file: fileName }), { tone: 'success' });
      }, 260);
    }, 130);
  };
  const closeExport = () => {
    window.clearInterval(timer.current);
    window.clearTimeout(timer.current);
    setProgress(null);
    exporter.hide();
  };

  const openLesson = () => {
    if (!lesson) return;
    const at = note.atSec;
    navigate(`/learning/lesson/${lesson.id}${at != null ? `?t=${at}` : ''}`, { state: at != null ? { atSec: at } : undefined });
  };

  return (
    <Screen
      bar={
        <NavBar
          title={t('account.note.title')}
          subtitle={t('account.note.edited', { when: fmt.when(note.updatedAt) })}
          onBack={() => (dirty ? leave.show() : goBack())}
          actions={<IconButton icon={Share2} label={t('account.note.share.action')} onClick={share.show} />}
        />
      }
      footer={
        <StickyFooter>
          <Button block disabled={!dirty || !body.trim()} loading={save.pending} onClick={() => save.run()}>
            {t('common.save')}
          </Button>
        </StickyFooter>
      }
    >
      <StateSwitch {...screen} skeleton={<SkeletonDetail />}>
        <TextArea
          label={t('account.notes.bodyLabel')}
          optional={`${body.length}/${NOTE_MAX}`}
          error={!body.trim() ? t('account.note.emptyError') : undefined}
          rows={8}
          maxLength={NOTE_MAX}
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />

        <Group>
          <ToggleRow
            icon={Star}
            tone={note.important ? 'orange' : 'slate'}
            title={t('account.note.important')}
            subtitle={t('account.note.importantHint')}
            checked={note.important}
            onChange={(v) => updateNote(id, { important: v })}
          />
        </Group>

        <Group title={t('account.note.linked')} footnote={!lesson && !course ? t('account.note.generalHint') : undefined}>
          {lesson ? (
            <ListRow
              leading={<IconTile icon={PlayCircle} tone="cyan" />}
              title={L(lesson.title)}
              subtitle={[course && L(course.title), note.atSec != null ? t('account.note.atTime', { time: fmt.clock(note.atSec) }) : undefined].filter(Boolean).join(' · ')}
              chevron
              onClick={openLesson}
            />
          ) : course ? (
            <ListRow leading={<IconTile icon={BookOpen} tone="cyan" />} title={L(course.title)} subtitle={t('account.note.courseOnly')} chevron onClick={() => navigate(`/learning/course/${course.id}`)} />
          ) : (
            <ListRow leading={<IconTile icon={NotebookPen} tone="slate" />} title={t('account.notes.general')} />
          )}
        </Group>

        <section className="space-y-2">
          <SectionHeader title={t('account.note.sharedWith')} count={note.sharedWith.length || undefined} action={t('account.note.share.action')} onAction={share.show} />
          {note.sharedWith.length ? (
            <ListGroup>
              {note.sharedWith.map((s) => (
                <div key={s.id} className="flex min-h-[56px] items-center gap-3 py-1 ps-4 pe-1">
                  <Avatar name={L(s.name)} tone={tones.get(s.id)} size={36} />
                  <span className="min-w-0 flex-1">
                    <span className="auto-dir block truncate text-body font-medium text-ink">{L(s.name)}</span>
                    <span className="block text-caption text-ink3">{t(`account.notes.role.${s.role}`)}</span>
                  </span>
                  <IconButton icon={UserMinus} size={18} label={t('account.note.share.stop', { name: L(s.name) })} onClick={() => unshare(s)} />
                </div>
              ))}
            </ListGroup>
          ) : (
            <p className="px-1 text-caption text-ink3">{t('account.note.private')}</p>
          )}
        </section>

        <Group>
          <ListRow leading={<IconTile icon={FileDown} tone="slate" size={36} />} title={t('account.note.export.action')} subtitle={t('account.note.export.hint')} chevron onClick={exporter.show} />
          <ListRow leading={<IconTile icon={Trash2} tone="red" size={36} />} title={t('account.note.delete')} destructive onClick={remove.show} />
        </Group>

        <p className="text-center text-micro text-ink3">{t('account.note.created', { when: fmt.dateLong(note.createdAt) })}</p>
      </StateSwitch>

      {/* Share */}
      <BottomSheet
        open={share.open}
        onClose={() => {
          share.hide();
          setPicked([]);
        }}
        title={t('account.note.share.title')}
        subtitle={t('account.note.share.subtitle')}
        footer={
          <Button block disabled={!picked.length} loading={doShare.pending} onClick={onShare}>
            {picked.length ? t('account.note.share.confirm', { count: picked.length }) : t('account.note.share.pick')}
          </Button>
        }
      >
        <div className="space-y-5">
          <section className="space-y-2">
            <SectionHeader title={t('account.note.share.teachers')} />
            <ListGroup>
              {Object.values(teachers).map((x) => (
                <TargetRow
                  key={x.id}
                  name={L(x.name)}
                  subtitle={L(x.title)}
                  tone={x.tone}
                  checked={isPicked(x.id)}
                  locked={sharedIds.has(x.id)}
                  lockedLabel={t('account.note.share.already')}
                  onToggle={() => toggleTarget({ id: x.id, name: x.name, role: 'teacher' })}
                />
              ))}
            </ListGroup>
          </section>
          {classmates.length > 0 && (
            <section className="space-y-2">
              <SectionHeader title={t('account.note.share.classmates')} />
              <ListGroup>
                {classmates.map((x) => (
                  <TargetRow
                    key={x.id}
                    name={L(x.name)}
                    subtitle={t('account.notes.role.classmate')}
                    tone={x.tone}
                    checked={isPicked(x.id)}
                    locked={sharedIds.has(x.id)}
                    lockedLabel={t('account.note.share.already')}
                    onToggle={() => toggleTarget({ id: x.id, name: x.name, role: 'classmate' })}
                  />
                ))}
              </ListGroup>
            </section>
          )}
        </div>
      </BottomSheet>

      {/* Export */}
      <BottomSheet
        open={exporter.open}
        onClose={closeExport}
        title={t('account.note.export.title')}
        footer={
          <Button block variant="secondary" icon={FileDown} disabled={progress != null} onClick={startExport}>
            {t('account.note.export.start')}
          </Button>
        }
      >
        <div className="space-y-4">
          <div role="radiogroup" aria-label={t('account.note.export.title')} className="grid grid-cols-2 gap-3">
            {(['pdf', 'docx'] as const).map((f) => {
              const on = format === f;
              return (
                <button
                  key={f}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  disabled={progress != null}
                  onClick={() => setFormat(f)}
                  className={cn('press flex min-h-[96px] flex-col items-start gap-2 rounded-card border p-3 text-start', on ? 'border-cyan bg-tint-cyan' : 'border-line2 bg-surface')}
                >
                  <span className="flex w-full items-center justify-between">
                    <IconTile icon={f === 'pdf' ? FileText : FileType2} tone={f === 'pdf' ? 'red' : 'blue'} size={36} />
                    {on && (
                      <span className="grid h-5 w-5 place-items-center rounded-full bg-cyan text-onaccent">
                        <Check size={12} strokeWidth={3} aria-hidden />
                      </span>
                    )}
                  </span>
                  <span className="text-body font-semibold text-ink">{t(`account.note.export.${f}`)}</span>
                </button>
              );
            })}
          </div>
          {progress != null ? (
            <div className="space-y-1.5" aria-live="polite">
              <div className="flex items-center justify-between text-caption text-ink2">
                <span>{t('account.note.export.preparing')}</span>
                <span className="tnum font-semibold">{fmt.pct(progress)}</span>
              </div>
              <ProgressBar value={progress} thick label={t('account.note.export.preparing')} />
            </div>
          ) : (
            <p className="text-caption text-ink3">
              <span dir="ltr" className="font-medium text-ink2">
                {fileName}
              </span>
              <span className="mt-1 block">{t('account.note.export.simulated')}</span>
            </p>
          )}
        </div>
      </BottomSheet>

      <Dialog
        open={remove.open}
        onClose={remove.hide}
        tone="danger"
        icon={Trash2}
        title={t('account.note.deleteTitle')}
        body={t('account.note.deleteBody')}
        confirmLabel={t('common.delete')}
        loading={doDelete.pending}
        onConfirm={() => doDelete.run()}
      />

      <Dialog
        open={leave.open}
        onClose={leave.hide}
        tone="danger"
        icon={TriangleAlert}
        title={t('account.unsaved.title')}
        body={t('account.unsaved.body')}
        confirmLabel={t('account.unsaved.discard')}
        cancelLabel={t('account.unsaved.keep')}
        onConfirm={() => {
          leave.hide();
          goBack();
        }}
      />
    </Screen>
  );
}
