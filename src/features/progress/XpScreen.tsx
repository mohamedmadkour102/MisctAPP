import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, BookOpen, ClipboardCheck, Dumbbell, FileText, Flame, GraduationCap, Info, Landmark, Medal, PlayCircle, Video, Zap, type LucideIcon } from 'lucide-react';
import { BottomSheet, Button, ChevronEnd, IconButton, IconTile, ListGroup, ListRow, NavBar, Screen, SectionHeader, Skeleton, SkeletonList, StateSwitch, StreakDots, useDisclosure, useScreenState } from '@/components';
import { XP } from '@/data/rules';
import type { XpEvent, XpReason } from '@/data/types';
import { dayKey } from '@/lib/time';
import { useFmt, useL, useT } from '@/i18n';
import { useDb } from '@/state/db';
import { derive, useLeaderboard } from '@/state/selectors';
import { DASH, FigureStrip, InlineEmpty, STREAK_MILESTONES, noonOf, useDayFmt } from './shared';

type TileTone = NonNullable<Parameters<typeof IconTile>[0]['tone']>;
const reasonIcon: Record<XpReason, LucideIcon> = { lesson: PlayCircle, assessment: ClipboardCheck, exercise: Dumbbell, assignment: FileText, attendance: Video, certificate: Award, course: GraduationCap, national: Landmark, streak: Flame };
const reasonTone: Record<XpReason, TileTone> = { lesson: 'cyan', assessment: 'blue', exercise: 'slate', assignment: 'orange', attendance: 'green', certificate: 'amber', course: 'navy', national: 'navy', streak: 'orange' };

const PAGE = 20;

/** "+40" or "+60–100" for the values found in the learner's own records. */
function span(values: number[]): string | undefined {
  if (!values.length) return undefined;
  const min = Math.min(...values);
  const max = Math.max(...values);
  return min === max ? `${min}` : `${min}–${max}`;
}

export function XpScreen() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const dayFmt = useDayFmt();
  const navigate = useNavigate();
  const screen = useScreenState('progress.xp');
  const db = useDb();
  const board = useLeaderboard('all');
  const rules = useDisclosure();
  const [shown, setShown] = useState(PAGE);

  const me = board.find((r) => r.isMe);
  const week = useMemo(() => derive.xpSince(db, 7), [db]);
  const month = useMemo(() => derive.xpSince(db, 30), [db]);
  const last7 = useMemo(() => derive.learningSeries(db, 7), [db]);
  const streak = db.learner.streakDays;
  const studiedToday = (last7[last7.length - 1]?.minutes ?? 0) > 0;
  const nextMilestone = STREAK_MILESTONES.find((m) => m > streak);

  const days = useMemo(() => {
    const out: { key: string; at: string; total: number; events: XpEvent[] }[] = [];
    for (const e of db.xpEvents.slice(0, shown)) {
      const key = dayKey(e.at);
      const last = out[out.length - 1];
      if (last && last.key === key) {
        last.events.push(e);
        last.total += e.amount;
      } else out.push({ key, at: e.at, total: e.amount, events: [e] });
    }
    return out;
  }, [db.xpEvents, shown]);

  const earnRows = useMemo(() => {
    const list: { key: string; icon: LucideIcon; tone: TileTone; amount: string | undefined }[] = [
      { key: 'lesson', icon: reasonIcon.lesson, tone: reasonTone.lesson, amount: `${XP.lesson}` },
      { key: 'assessment', icon: reasonIcon.assessment, tone: reasonTone.assessment, amount: span(Object.values(db.assessments).map((a) => a.xp)) },
      { key: 'assignment', icon: reasonIcon.assignment, tone: reasonTone.assignment, amount: span(Object.values(db.assignments).map((a) => a.xp)) },
      { key: 'exercise', icon: reasonIcon.exercise, tone: reasonTone.exercise, amount: span(Object.values(db.exercises).map((e) => e.xp)) },
      { key: 'attendance', icon: reasonIcon.attendance, tone: reasonTone.attendance, amount: `${XP.session}` },
      { key: 'course', icon: reasonIcon.course, tone: reasonTone.course, amount: `${XP.courseComplete}` },
      { key: 'certificate', icon: reasonIcon.certificate, tone: reasonTone.certificate, amount: `${XP.certificate}` },
      { key: 'streak', icon: reasonIcon.streak, tone: reasonTone.streak, amount: `${XP.streak}` },
    ];
    return list.filter((r) => r.amount != null);
  }, [db.assessments, db.assignments, db.exercises]);

  return (
    <Screen bar={<NavBar title={t('progress.xp.title')} fallback="/progress" actions={<IconButton icon={Info} label={t('progress.xp.howTitle')} onClick={rules.show} />} />}>
      <StateSwitch
        {...screen}
        skeleton={
          <div className="space-y-6" aria-busy="true">
            <Skeleton className="h-16 w-1/2" />
            <Skeleton className="h-[68px] w-full rounded-card" />
            <Skeleton className="h-32 w-full rounded-card" />
            <SkeletonList rows={4} />
          </div>
        }
      >
        {/* Total */}
        <section className="space-y-3">
          <div>
            <p className="overline">{t('progress.xp.total')}</p>
            <p className="mt-0.5 flex items-baseline gap-2">
              <span className="tnum text-hero font-bold text-ink">{fmt.num(db.learner.xp)}</span>
              <span className="text-heading font-bold text-orange-ink">{t('common.xp')}</span>
            </p>
          </div>
          <FigureStrip
            items={[
              { label: t('progress.xp.thisWeek'), value: t('common.xpGain', { n: fmt.num(week) }) },
              { label: t('progress.xp.thisMonth'), value: t('common.xpGain', { n: fmt.num(month) }) },
              { label: t('progress.xp.classRank'), value: me ? t('progress.rank', { n: me.rank }) : DASH },
            ]}
          />
          <ListGroup>
            <ListRow leading={<IconTile icon={Medal} tone="navy" />} title={t('progress.xp.seeLeaderboard')} subtitle={L(db.learner.cohort)} chevron onClick={() => navigate('/progress/leaderboard')} />
            <ListRow leading={<IconTile icon={Info} tone="slate" />} title={t('progress.xp.howTitle')} subtitle={t('progress.xp.howSubtitle')} chevron onClick={rules.show} />
          </ListGroup>
        </section>

        {/* Streak */}
        <section className="space-y-3">
          <SectionHeader title={t('progress.xp.streakTitle')} />
          <div className="rounded-card border border-line bg-surface p-4">
            <div className="mb-4 flex items-center gap-3">
              <IconTile icon={Flame} tone={streak > 0 ? 'orange' : 'slate'} size={44} />
              <div className="min-w-0 flex-1">
                <p className="tnum text-heading font-bold text-ink">{streak > 0 ? t('progress.xp.streakDays', { count: streak }) : t('progress.xp.streakNone')}</p>
                <p className="text-caption text-ink3">{t(streak === 0 ? 'progress.xp.streakStart' : studiedToday ? 'progress.xp.streakSafe' : 'progress.xp.streakKeep')}</p>
              </div>
            </div>
            <StreakDots days={last7} labels={last7.map((d) => dayFmt.weekdayInitial(noonOf(d.date)))} />
            {nextMilestone != null && (
              <p className="tnum mt-4 border-t border-line pt-3 text-caption text-ink2">{t('progress.xp.nextBonus', { days: nextMilestone, left: nextMilestone - streak, xp: XP.streak })}</p>
            )}
          </div>
        </section>

        {/* History */}
        <section className="space-y-3">
          <SectionHeader title={t('progress.xp.historyTitle')} count={db.xpEvents.length || undefined} />
          {db.xpEvents.length === 0 ? (
            <div className="rounded-card border border-line bg-surface">
              <InlineEmpty
                icon={Zap}
                title={t('progress.xp.emptyTitle')}
                body={t('progress.xp.emptyBody', { n: XP.lesson })}
                action={
                  <Button size="sm" icon={BookOpen} onClick={() => navigate('/learning/courses')}>
                    {t('progress.xp.emptyAction')}
                  </Button>
                }
              />
            </div>
          ) : (
            <>
              {days.map((day) => (
                <div key={day.key} className="space-y-2">
                  <div className="flex items-baseline justify-between gap-3 px-1">
                    <h3 className="text-caption font-semibold text-ink2">{fmt.when(day.at, false)}</h3>
                    <span className="tnum text-caption font-bold text-orange-ink">{t('common.xpGain', { n: fmt.num(day.total) })}</span>
                  </div>
                  <ListGroup>
                    {day.events.map((e) => {
                      const body = (
                        <>
                          <IconTile icon={reasonIcon[e.reason]} tone={reasonTone[e.reason]} />
                          <span className="min-w-0 flex-1">
                            <span className="auto-dir block truncate text-body font-medium text-ink">{L(e.label)}</span>
                            <span className="mt-0.5 block truncate text-caption text-ink3">
                              {t(`progress.xp.reason.${e.reason}`)} · {fmt.time(e.at)}
                            </span>
                          </span>
                          <span className="tnum shrink-0 text-caption font-bold text-orange-ink">{t('common.xpGain', { n: fmt.num(e.amount) })}</span>
                          {e.link && <ChevronEnd />}
                        </>
                      );
                      const cls = 'flex min-h-[56px] w-full items-center gap-3 px-4 py-2.5 text-start';
                      return e.link ? (
                        <button key={e.id} type="button" onClick={() => navigate(e.link ?? '/progress')} className={`${cls} press active:bg-sunken`}>
                          {body}
                        </button>
                      ) : (
                        <div key={e.id} className={cls}>
                          {body}
                        </div>
                      );
                    })}
                  </ListGroup>
                </div>
              ))}
              {db.xpEvents.length > shown && (
                <Button variant="outline" block onClick={() => setShown((n) => n + PAGE)}>
                  {t('progress.xp.showEarlier')}
                </Button>
              )}
            </>
          )}
        </section>
      </StateSwitch>

      <BottomSheet open={rules.open} onClose={rules.hide} title={t('progress.xp.howTitle')}>
        <ListGroup>
          {earnRows.map((r) => (
            <div key={r.key} className="flex min-h-[56px] items-center gap-3 px-4 py-2.5">
              <IconTile icon={r.icon} tone={r.tone} size={36} />
              <span className="min-w-0 flex-1">
                <span className="block text-body font-medium text-ink">{t(`progress.xp.earn.${r.key}.title`)}</span>
                <span className="block text-caption text-ink3">{t(`progress.xp.earn.${r.key}.hint`, { a: STREAK_MILESTONES[0], b: STREAK_MILESTONES[1] })}</span>
              </span>
              <span className="tnum shrink-0 text-caption font-bold text-orange-ink">{t('common.xpGain', { n: r.amount ?? '' })}</span>
            </div>
          ))}
        </ListGroup>
        <p className="mt-3 text-micro text-ink3">{t('progress.xp.howNote')}</p>
      </BottomSheet>
    </Screen>
  );
}
