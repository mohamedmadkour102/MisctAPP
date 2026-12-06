import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BadgeCheck, BookOpenText, CheckCircle2, Clock, Crosshair } from 'lucide-react';
import { Badge, Button, ChevronEnd, Chip, ChipRow, EmptyState, NavBar, ProgressBar, Screen, SectionHeader, SkeletonList, StateSwitch, StickyFooter, useAction, useScreenState } from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import { chapterById, referenceById, references, type NReference, type NSubjectId, type RefProgress } from '../data';
import { markReferenceRead, recordReferenceView, useNational } from '../store';
import { SubjectTile, useInsights } from '../ui';

function RefRow({ reference, state, recommended }: { reference: NReference; state?: RefProgress; recommended?: boolean }) {
  const t = useT();
  const L = useL();
  const navigate = useNavigate();
  const inProgress = !state?.read && (state?.progress ?? 0) > 0.05;
  return (
    <button type="button" onClick={() => navigate(`/national/references/${reference.id}`)} className="press flex w-full items-start gap-3 px-4 py-3.5 text-start active:bg-sunken">
      <SubjectTile subject={reference.subjectId} />
      <span className="min-w-0 flex-1">
        <span className={`auto-dir block text-body text-ink ${state?.read ? 'font-medium' : 'font-semibold'}`}>{L(reference.title)}</span>
        <span className="auto-dir mt-0.5 block truncate text-caption text-ink3">
          {t(`common.subject.${reference.subjectId}`)} · {L(chapterById[reference.chapterId].title)}
        </span>
        <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-caption">
          <span className="tnum inline-flex items-center gap-1 text-ink2">
            <Clock size={13} className="text-ink3" aria-hidden />
            {t('national.refs.minutes', { n: reference.minutes })}
          </span>
          {state?.read ? (
            <span className="inline-flex items-center gap-1 font-semibold text-success-ink">
              <CheckCircle2 size={13} aria-hidden />
              {t('national.refs.read')}
            </span>
          ) : inProgress ? (
            <span className="tnum font-semibold text-cyan-ink">{t('national.refs.inProgress', { n: Math.round((state?.progress ?? 0) * 100) })}</span>
          ) : (
            <span className="text-ink3">{t('national.refs.unread')}</span>
          )}
          {recommended ? (
            <Badge tone="brand">{t('national.refs.weakChapter')}</Badge>
          ) : reference.teacherPick ? (
            <Badge tone="info" icon={BadgeCheck}>
              {t('national.refs.teacherPick')}
            </Badge>
          ) : null}
        </span>
        {inProgress && <ProgressBar className="mt-2" value={(state?.progress ?? 0) * 100} label={t('national.refs.progress')} />}
      </span>
      <ChevronEnd className="mt-1" />
    </button>
  );
}

export function References() {
  const t = useT();
  const L = useL();
  const screen = useScreenState('national.references');
  const refs = useNational((s) => s.refs);
  const ins = useInsights();
  const [subject, setSubject] = useState<'all' | NSubjectId>('all');
  const [chapter, setChapter] = useState<'all' | string>('all');

  const subjectsWithRefs = useMemo(() => [...new Set(references.map((r) => r.subjectId))], []);
  const chapterOptions = subject === 'all' ? [] : references.filter((r) => r.subjectId === subject).map((r) => r.chapterId);
  const weak = new Set(ins.gaps.map((g) => g.chapterId));
  const filtered = references.filter((r) => (subject === 'all' || r.subjectId === subject) && (chapter === 'all' || r.chapterId === chapter));
  const recommended = filtered.filter((r) => weak.has(r.chapterId) && !refs[r.id]?.read);
  const rest = filtered.filter((r) => !recommended.includes(r));
  const readCount = references.filter((r) => refs[r.id]?.read).length;

  return (
    <Screen bar={<NavBar title={t('national.refs.title')} fallback="/national" />}>
      <StateSwitch {...screen} skeleton={<SkeletonList rows={5} />} empty={<EmptyState icon={BookOpenText} title={t('national.refs.emptyTitle')} body={t('national.refs.emptyBody')} />}>
        <section>
          <div className="flex items-center justify-between gap-3 text-caption">
            <span className="text-ink3">{t('national.refs.intro')}</span>
            <span className="tnum shrink-0 font-semibold text-ink2">{t('national.refs.readOf', { n: readCount, total: references.length })}</span>
          </div>
          <ChipRow className="mt-2">
            <Chip
              selected={subject === 'all'}
              onClick={() => {
                setSubject('all');
                setChapter('all');
              }}
            >
              {t('common.all')}
            </Chip>
            {subjectsWithRefs.map((id) => (
              <Chip
                key={id}
                selected={subject === id}
                onClick={() => {
                  setSubject(id);
                  setChapter('all');
                }}
              >
                {t(`common.subject.${id}`)}
              </Chip>
            ))}
          </ChipRow>
          {chapterOptions.length > 1 && (
            <ChipRow>
              <Chip selected={chapter === 'all'} onClick={() => setChapter('all')}>
                {t('national.refs.allChapters')}
              </Chip>
              {chapterOptions.map((id) => (
                <Chip key={id} selected={chapter === id} onClick={() => setChapter(id)}>
                  {L(chapterById[id].title)}
                </Chip>
              ))}
            </ChipRow>
          )}
        </section>

        {recommended.length > 0 && (
          <section className="space-y-3">
            <SectionHeader title={t('national.refs.recommended')} count={recommended.length} />
            <p className="text-caption text-ink3">{t('national.refs.recommendedHint')}</p>
            <div className="divide-y divide-line overflow-hidden rounded-card border border-orange/40 bg-surface">
              {recommended.map((r) => (
                <RefRow key={r.id} reference={r} state={refs[r.id]} recommended />
              ))}
            </div>
          </section>
        )}

        {rest.length > 0 && (
          <section className="space-y-3">
            <SectionHeader title={recommended.length ? t('national.refs.others') : t('national.refs.all')} count={rest.length} />
            <div className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
              {rest.map((r) => (
                <RefRow key={r.id} reference={r} state={refs[r.id]} />
              ))}
            </div>
          </section>
        )}
      </StateSwitch>
    </Screen>
  );
}

/** /national/references/:id — the reading screen. Scroll drives the progress bar; time on screen is recorded. */
export function ReferenceDetail() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const { id = '' } = useParams();
  const reference = referenceById[id];
  const state = useNational((s) => s.refs[id]);
  const screen = useScreenState('national.reference');
  const body = useRef<HTMLElement>(null);
  const saved = useRef(0);
  const [position, setPosition] = useState(0);
  const markRead = useAction(() => markReferenceRead(id), { success: t('national.refs.markedRead'), offlineOk: true });

  // One view per visit, then the time spent while the screen is open and visible (flushed every ten seconds).
  useEffect(() => {
    if (!reference) return;
    recordReferenceView(id, { opened: true });
    let last = Date.now();
    const flush = () => {
      const now = Date.now();
      const seconds = Math.round((now - last) / 1000);
      if (document.visibilityState === 'visible' && seconds > 0) recordReferenceView(id, { seconds });
      last = now;
    };
    const timer = window.setInterval(flush, 10_000);
    return () => {
      window.clearInterval(timer);
      flush();
    };
  }, [id, reference]);

  const measure = () => {
    const el = body.current;
    if (!el) return;
    const ratio = el.scrollHeight <= el.clientHeight + 4 ? 1 : Math.min(1, (el.scrollTop + el.clientHeight) / el.scrollHeight);
    const shown = el.scrollHeight <= el.clientHeight + 4 ? 1 : Math.min(1, el.scrollTop / (el.scrollHeight - el.clientHeight));
    setPosition(shown);
    // The furthest point reached is stored in steps, not on every scroll event.
    if (ratio - saved.current >= 0.08 || (ratio >= 0.98 && saved.current < 0.98)) {
      saved.current = ratio;
      recordReferenceView(id, { progress: ratio });
    }
  };
  useEffect(() => {
    saved.current = 0;
    body.current?.scrollTo({ top: 0 });
    const frame = window.requestAnimationFrame(measure);
    return () => window.cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, screen.state]);

  if (!reference) {
    return (
      <Screen bar={<NavBar title={t('national.refs.title')} fallback="/national/references" />}>
        <EmptyState icon={BookOpenText} title={t('national.refs.missingTitle')} body={t('national.refs.missingBody')} actionLabel={t('national.refs.backToList')} onAction={() => navigate('/national/references', { replace: true })} />
      </Screen>
    );
  }

  const chapter = chapterById[reference.chapterId];
  const order = references.findIndex((r) => r.id === id);
  const prev = references[order - 1];
  const next = references[order + 1];

  return (
    <div className="flex h-full min-h-0 flex-col bg-surface animate-page-in">
      <NavBar title={t(`common.subject.${reference.subjectId}`)} subtitle={L(chapter.title)} fallback="/national/references" border={false} />
      <div className="h-1 shrink-0 bg-line" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(position * 100)} aria-label={t('national.refs.progress')}>
        <div className="h-full bg-cyan transition-[width] duration-150" style={{ width: `${position * 100}%` }} />
      </div>

      <main ref={body} onScroll={measure} className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain">
        <StateSwitch {...screen} skeleton={<div className="p-4"><SkeletonList rows={4} avatar={false} /></div>}>
          <article className="px-5 pb-10 pt-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="tnum inline-flex items-center gap-1 text-caption font-medium text-ink3">
                <Clock size={13} aria-hidden />
                {t('national.refs.minutes', { n: reference.minutes })}
              </span>
              {reference.teacherPick && (
                <Badge tone="info" icon={BadgeCheck}>
                  {t('national.refs.teacherPick')}
                </Badge>
              )}
              {state?.read && (
                <Badge tone="success" icon={CheckCircle2}>
                  {t('national.refs.read')}
                </Badge>
              )}
            </div>
            <h1 className="auto-dir mt-3 text-display font-bold text-ink">{L(reference.title)}</h1>
            <p className="auto-dir mt-2 text-body text-ink2">{L(reference.summary)}</p>

            {reference.sections.map((section, i) => (
              <section key={i} className="mt-8">
                <h2 className="auto-dir text-heading font-bold text-ink">{L(section.heading)}</h2>
                {section.bullets && (
                  <ul className="mt-3 space-y-2.5">
                    {section.bullets.map((b, j) => (
                      <li key={j} className="flex items-start gap-3">
                        <span className="mt-[0.7em] h-1.5 w-1.5 shrink-0 rounded-full bg-cyan" aria-hidden />
                        <span className="auto-dir min-w-0 flex-1 text-body leading-[1.8] text-ink">{L(b)}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {section.body?.map((p, j) => (
                  <p key={j} className="auto-dir mt-3 text-body leading-[1.8] text-ink">
                    {L(p)}
                  </p>
                ))}
              </section>
            ))}

            <div className="mt-10 rounded-card bg-sunken p-4">
              <p className="text-body font-semibold text-ink">{t('national.refs.afterTitle')}</p>
              <p className="mt-1 text-caption text-ink3">{t('national.refs.afterBody', { chapter: L(chapter.title) })}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" variant={state?.read ? 'outline' : 'tonal'} icon={Crosshair} onClick={() => navigate(`/national/practice/${reference.chapterId}`)}>
                  {t('national.refs.practise')}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => navigate(`/national/threads?compose=1&subject=${reference.subjectId}&chapter=${reference.chapterId}`)}>
                  {t('national.refs.ask')}
                </Button>
              </div>
            </div>

            <nav className="mt-6 grid grid-cols-2 gap-2.5" aria-label={t('national.refs.more')}>
              {prev ? (
                <button type="button" onClick={() => navigate(`/national/references/${prev.id}`, { replace: true })} className="press min-h-[64px] rounded-card border border-line p-3 text-start active:bg-sunken">
                  <span className="flex items-center gap-1 text-micro font-semibold text-ink3">
                    <ArrowLeft size={12} className="rtl:-scale-x-100" aria-hidden />
                    {t('common.previous')}
                  </span>
                  <span className="auto-dir mt-1 line-clamp-2 text-caption font-semibold text-ink">{L(prev.title)}</span>
                </button>
              ) : (
                <span />
              )}
              {next && (
                <button type="button" onClick={() => navigate(`/national/references/${next.id}`, { replace: true })} className="press min-h-[64px] rounded-card border border-line p-3 text-end active:bg-sunken">
                  <span className="flex items-center justify-end gap-1 text-micro font-semibold text-ink3">
                    {t('common.next')}
                    <ArrowRight size={12} className="rtl:-scale-x-100" aria-hidden />
                  </span>
                  <span className="auto-dir mt-1 line-clamp-2 text-caption font-semibold text-ink">{L(next.title)}</span>
                </button>
              )}
            </nav>
          </article>
        </StateSwitch>
      </main>

      <StickyFooter>
        <div className="flex items-center gap-3">
          <p className="tnum min-w-0 flex-1 text-caption text-ink3">{state?.seconds ? t('national.refs.timeSpent', { time: fmt.duration(state.seconds) }) : t('national.refs.timeStart')}</p>
          {state?.read ? (
            <Button icon={Crosshair} onClick={() => navigate(`/national/practice/${reference.chapterId}`)}>
              {t('national.refs.practise')}
            </Button>
          ) : (
            <Button icon={CheckCircle2} loading={markRead.pending} onClick={() => markRead.run()}>
              {t('national.refs.markRead')}
            </Button>
          )}
        </div>
      </StickyFooter>
    </div>
  );
}
