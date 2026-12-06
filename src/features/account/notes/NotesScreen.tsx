import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Bookmark, BookmarkX, BookOpen, NotebookPen, PlayCircle, Plus, SearchX, Share2, Star, Users } from 'lucide-react';
import {
  Avatar,
  Badge,
  BottomSheet,
  Button,
  Checkbox,
  ChevronEnd,
  Chip,
  ChipRow,
  EmptyState,
  IconButton,
  IconTile,
  ListGroup,
  NavBar,
  Screen,
  SearchField,
  SelectField,
  SkeletonList,
  StateSwitch,
  Tabs,
  TextArea,
  toast,
  useAction,
  useDisclosure,
  useScreenState,
} from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import type { ID, SharedNote } from '@/data/types';
import { addNote, toggleBookmark } from '@/state/actions';
import { getDb, useDb } from '@/state/db';
import { useEnrolledCourses } from '@/state/selectors';
import { useSettings } from '@/state/settings';
import { ChoiceRow } from '../shared';

type Tab = 'notes' | 'bookmarks' | 'shared';
const TABS: Tab[] = ['notes', 'bookmarks', 'shared'];
export const NOTE_MAX = 1000;

export function NotesScreen() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const screen = useScreenState('account.notes');
  const [params, setParams] = useSearchParams();
  const tab: Tab = TABS.find((x) => x === params.get('tab')) ?? 'notes';

  const notes = useDb((s) => s.notes);
  const bookmarks = useDb((s) => s.bookmarks);
  const shared = useDb((s) => s.sharedNotes);
  const courses = useDb((s) => s.courses);
  const courseOrder = useDb((s) => s.courseOrder);
  const lessons = useDb((s) => s.lessons);
  const enrolled = useEnrolledCourses();
  const largeText = useSettings((s) => s.textScale > 1);

  const [query, setQuery] = useState('');
  const [courseId, setCourseId] = useState<ID>('');
  const [importantOnly, setImportantOnly] = useState(false);
  const [reading, setReading] = useState<SharedNote | null>(null);
  const filter = useDisclosure();
  const composer = useDisclosure();

  const [draft, setDraft] = useState('');
  const [draftCourse, setDraftCourse] = useState<ID>('');
  const [draftImportant, setDraftImportant] = useState(false);

  const q = query.trim().toLowerCase();
  const matches = (...parts: (string | undefined)[]) => !q || parts.some((p) => p?.toLowerCase().includes(q));
  const lessonTitle = (id?: ID) => (id && lessons[id] ? L(lessons[id].title) : undefined);
  const courseTitle = (id?: ID) => (id && courses[id] ? L(courses[id].title) : undefined);

  /** Courses that actually have something in this section, in the learner's course order. */
  const filterCourses = useMemo(() => {
    const used = new Set<ID>();
    notes.forEach((n) => n.courseId && used.add(n.courseId));
    bookmarks.forEach((b) => used.add(b.courseId));
    shared.forEach((n) => n.courseId && used.add(n.courseId));
    return courseOrder.filter((id) => used.has(id) && courses[id]);
  }, [notes, bookmarks, shared, courseOrder, courses]);

  const visibleNotes = notes
    .filter((n) => (!courseId || n.courseId === courseId) && (!importantOnly || n.important) && matches(L(n.body), lessonTitle(n.lessonId), courseTitle(n.courseId)))
    .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
  const visibleBookmarks = bookmarks
    .filter((b) => lessons[b.lessonId] && (!courseId || b.courseId === courseId) && matches(lessonTitle(b.lessonId), courseTitle(b.courseId)))
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  const visibleShared = shared
    .filter((n) => (!courseId || n.courseId === courseId) && matches(L(n.body), L(n.from.name), lessonTitle(n.lessonId), courseTitle(n.courseId)))
    .sort((a, b) => (a.at < b.at ? 1 : -1));

  const filtered = !!q || !!courseId || (tab === 'notes' && importantOnly);
  const clearFilters = () => {
    setQuery('');
    setCourseId('');
    setImportantOnly(false);
  };

  const create = useAction(() => addNote({ body: draft, courseId: draftCourse || undefined, important: draftImportant }), { success: t('account.notes.created'), offlineOk: true });
  const onCreate = async () => {
    const note = await create.run();
    if (!note) return;
    composer.hide();
    setDraft('');
    setDraftCourse('');
    setDraftImportant(false);
    if (tab !== 'notes') setParams({}, { replace: true });
  };

  const removeBookmark = (lessonId: ID) => {
    toggleBookmark(lessonId);
    toast(t('account.notes.bookmarkRemoved'), {
      actionLabel: t('account.notes.undo'),
      onAction: () => {
        if (!getDb().bookmarks.some((b) => b.lessonId === lessonId)) toggleBookmark(lessonId);
      },
    });
  };

  const saveCopy = (n: SharedNote) => {
    addNote({ body: L(n.body), lessonId: n.lessonId, courseId: n.courseId });
    setReading(null);
    toast(t('account.notes.copySaved'), { tone: 'success' });
  };

  const noResults = <EmptyState icon={SearchX} title={t('account.notes.noResults')} body={t('account.notes.noResultsBody')} actionLabel={t('account.notes.clearFilters')} onAction={clearFilters} />;

  return (
    <Screen
      bar={
        <>
          <NavBar title={t('account.notes.title')} fallback="/account" border={false} actions={<IconButton icon={Plus} tone="accent" label={t('account.notes.new')} onClick={composer.show} />} />
          <Tabs
            scroll={largeText}
            value={tab}
            onChange={(v) => setParams(v === 'notes' ? {} : { tab: v }, { replace: true })}
            items={[
              { value: 'notes', label: t('account.notes.tabs.notes'), count: notes.length },
              { value: 'bookmarks', label: t('account.notes.tabs.bookmarks'), count: bookmarks.length },
              { value: 'shared', label: t('account.notes.tabs.shared') },
            ]}
          />
        </>
      }
    >
      <StateSwitch {...screen} skeleton={<SkeletonList rows={5} avatar={false} />}>
        <div className="space-y-2">
          <SearchField value={query} onChange={setQuery} placeholder={t(`account.notes.search.${tab}`)} />
          <ChipRow>
            <Chip icon={BookOpen} selected={!!courseId} onClick={filter.show}>
              <span className="auto-dir max-w-[180px] truncate">{courseTitle(courseId) ?? t('account.notes.allCourses')}</span>
            </Chip>
            {tab === 'notes' && (
              <Chip icon={Star} selected={importantOnly} onClick={() => setImportantOnly((v) => !v)}>
                {t('account.notes.importantOnly')}
              </Chip>
            )}
          </ChipRow>
        </div>

        {tab === 'notes' &&
          (visibleNotes.length ? (
            <ListGroup>
              {visibleNotes.map((n) => (
                <button key={n.id} type="button" onClick={() => navigate(`/account/notes/${n.id}`)} className="press flex w-full items-start gap-3 px-4 py-3 text-start active:bg-sunken">
                  <span className="min-w-0 flex-1">
                    <span className="auto-dir line-clamp-2 whitespace-pre-line text-body text-ink">{L(n.body)}</span>
                    <span className="auto-dir mt-1 block truncate text-caption text-ink3">
                      {[lessonTitle(n.lessonId), courseTitle(n.courseId)].filter(Boolean).join(' · ') || t('account.notes.general')}
                    </span>
                    <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-micro text-ink3">
                      <span className="tnum">{fmt.rel(n.updatedAt)}</span>
                      {n.important && (
                        <span className="inline-flex items-center gap-1 font-semibold text-orange-ink">
                          <Star size={12} fill="currentColor" aria-hidden />
                          {t('account.notes.important')}
                        </span>
                      )}
                      {n.sharedWith.length > 0 && (
                        <span className="inline-flex items-center gap-1 font-semibold text-cyan-ink">
                          <Users size={12} aria-hidden />
                          {t('account.notes.sharedCount', { count: n.sharedWith.length })}
                        </span>
                      )}
                    </span>
                  </span>
                  <ChevronEnd className="mt-0.5" />
                </button>
              ))}
            </ListGroup>
          ) : filtered ? (
            noResults
          ) : (
            <EmptyState icon={NotebookPen} title={t('account.notes.empty.notesTitle')} body={t('account.notes.empty.notesBody')} actionLabel={t('account.notes.new')} onAction={composer.show} />
          ))}

        {tab === 'bookmarks' &&
          (visibleBookmarks.length ? (
            <ListGroup>
              {visibleBookmarks.map((b) => (
                <div key={b.id} className="flex items-center">
                  <button type="button" onClick={() => navigate(`/learning/lesson/${b.lessonId}`)} className="press flex min-h-[64px] min-w-0 flex-1 items-center gap-3 py-3 ps-4 text-start active:bg-sunken">
                    <IconTile icon={Bookmark} tone="orange" />
                    <span className="min-w-0 flex-1">
                      <span className="auto-dir block truncate text-body font-medium text-ink">{lessonTitle(b.lessonId)}</span>
                      <span className="auto-dir mt-0.5 block truncate text-caption text-ink3">{courseTitle(b.courseId)}</span>
                      <span className="tnum mt-0.5 block text-micro text-ink3">{t('account.notes.savedOn', { when: fmt.day(b.createdAt) })}</span>
                    </span>
                  </button>
                  <IconButton icon={BookmarkX} size={20} label={t('account.notes.removeBookmark')} onClick={() => removeBookmark(b.lessonId)} />
                </div>
              ))}
            </ListGroup>
          ) : filtered ? (
            noResults
          ) : (
            <EmptyState
              icon={Bookmark}
              title={t('account.notes.empty.bookmarksTitle')}
              body={t('account.notes.empty.bookmarksBody')}
              actionLabel={t('account.notes.empty.bookmarksAction')}
              onAction={() => navigate('/learning/courses')}
            />
          ))}

        {tab === 'shared' &&
          (visibleShared.length ? (
            <ListGroup>
              {visibleShared.map((n) => (
                <button key={n.id} type="button" onClick={() => setReading(n)} className="press flex w-full items-start gap-3 px-4 py-3 text-start active:bg-sunken">
                  <Avatar name={L(n.from.name)} size={36} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="auto-dir min-w-0 truncate text-caption font-semibold text-ink">{L(n.from.name)}</span>
                      <Badge tone={n.from.role === 'teacher' ? 'info' : 'neutral'}>{t(`account.notes.role.${n.from.role}`)}</Badge>
                    </span>
                    <span className="auto-dir mt-1 line-clamp-3 whitespace-pre-line text-body text-ink">{L(n.body)}</span>
                    <span className="auto-dir mt-1 block truncate text-caption text-ink3">
                      {[lessonTitle(n.lessonId), courseTitle(n.courseId), fmt.rel(n.at)].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                </button>
              ))}
            </ListGroup>
          ) : filtered ? (
            noResults
          ) : (
            <EmptyState icon={Share2} title={t('account.notes.empty.sharedTitle')} body={t('account.notes.empty.sharedBody')} />
          ))}
      </StateSwitch>

      {/* Course filter */}
      <BottomSheet open={filter.open} onClose={filter.hide} title={t('account.notes.filterTitle')}>
        <div role="radiogroup" aria-label={t('account.notes.filterTitle')}>
          <ListGroup>
            <ChoiceRow
              title={t('account.notes.allCourses')}
              selected={!courseId}
              onSelect={() => {
                setCourseId('');
                filter.hide();
              }}
            />
            {filterCourses.map((id) => (
              <ChoiceRow
                key={id}
                title={<span className="auto-dir block">{L(courses[id].title)}</span>}
                subtitle={t(`common.subject.${courses[id].subject}`)}
                selected={courseId === id}
                onSelect={() => {
                  setCourseId(id);
                  filter.hide();
                }}
              />
            ))}
          </ListGroup>
        </div>
        {filterCourses.length === 0 && <p className="mt-3 px-1 text-caption text-ink3">{t('account.notes.filterEmpty')}</p>}
      </BottomSheet>

      {/* New note */}
      <BottomSheet
        open={composer.open}
        onClose={composer.hide}
        title={t('account.notes.new')}
        footer={
          <Button block disabled={!draft.trim()} loading={create.pending} onClick={onCreate}>
            {t('account.notes.saveNote')}
          </Button>
        }
      >
        <div className="space-y-4">
          <TextArea
            label={t('account.notes.bodyLabel')}
            optional={`${draft.length}/${NOTE_MAX}`}
            placeholder={t('account.notes.bodyPlaceholder')}
            rows={5}
            maxLength={NOTE_MAX}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <SelectField
            label={t('account.notes.linkCourse')}
            value={draftCourse}
            onChange={(e) => setDraftCourse(e.target.value)}
            options={[{ value: '', label: t('account.notes.noCourse') }, ...enrolled.map((c) => ({ value: c.id, label: L(c.title) }))]}
          />
          <Checkbox checked={draftImportant} onChange={setDraftImportant}>
            {t('account.notes.markImportant')}
          </Checkbox>
        </div>
      </BottomSheet>

      {/* A note someone shared with the learner */}
      <BottomSheet
        open={!!reading}
        onClose={() => setReading(null)}
        title={reading ? L(reading.from.name) : undefined}
        subtitle={reading ? `${t(`account.notes.role.${reading.from.role}`)} · ${fmt.when(reading.at)}` : undefined}
        footer={
          reading ? (
            <div className="flex gap-2.5">
              <Button variant="outline" block icon={NotebookPen} onClick={() => saveCopy(reading)}>
                {t('account.notes.saveCopy')}
              </Button>
              {reading.lessonId && lessons[reading.lessonId] && (
                <Button variant="secondary" block icon={PlayCircle} onClick={() => navigate(`/learning/lesson/${reading.lessonId}`)}>
                  {t('account.notes.openLesson')}
                </Button>
              )}
            </div>
          ) : undefined
        }
      >
        {reading && (
          <div className="space-y-3">
            <p className="auto-dir whitespace-pre-wrap break-words text-body text-ink">{L(reading.body)}</p>
            {(lessonTitle(reading.lessonId) || courseTitle(reading.courseId)) && (
              <p className="auto-dir text-caption text-ink3">{[lessonTitle(reading.lessonId), courseTitle(reading.courseId)].filter(Boolean).join(' · ')}</p>
            )}
          </div>
        )}
      </BottomSheet>
    </Screen>
  );
}
