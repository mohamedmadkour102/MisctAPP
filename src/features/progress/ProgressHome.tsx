import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, BookOpen, CalendarCheck, ChartColumn, FileDown, GraduationCap, Medal, TrendingDown, TrendingUp, Zap } from 'lucide-react';
import {
  Badge,
  BarChart,
  BrandBar,
  Button,
  ChevronEnd,
  EmptyState,
  IconButton,
  IconTile,
  LineChart,
  ListGroup,
  ListRow,
  MeterRow,
  Screen,
  SectionHeader,
  Segmented,
  Skeleton,
  SkeletonList,
  StateSwitch,
  useDisclosure,
  useScreenState,
  type BarDatum,
} from '@/components';
import { DAY, addDays, dayKey, daysBetween, parseDay } from '@/lib/time';
import { useFmt, useL, useT } from '@/i18n';
import { useDb } from '@/state/db';
import { derive, useAttendanceSummary, useEnrolledCourses, useGradeRows, useLeaderboard, useOverallStats } from '@/state/selectors';
import { ExportSheet, RANGE_DAYS, type ExportResult, type RangeKey } from './ExportSheet';
import { DASH, FigureStrip, InlineEmpty, LetterTile, noonOf, overallAverage, passMarkOf, useDayFmt, useMinutesLabel } from './shared';

/** The range survives drilling into a detail screen and coming back. */
let rememberedRange: RangeKey = '30';

const sum = (xs: { minutes: number }[]) => xs.reduce((n, d) => n + d.minutes, 0);

export function ProgressHome() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const dayFmt = useDayFmt();
  const minutesLabel = useMinutesLabel();
  const navigate = useNavigate();
  const screen = useScreenState('progress.home');
  const db = useDb();
  const stats = useOverallStats();
  const rows = useGradeRows();
  const courses = useEnrolledCourses();
  const attendance = useAttendanceSummary();
  const board = useLeaderboard('all');
  const exportSheet = useDisclosure();
  const [lastExport, setLastExport] = useState<ExportResult | null>(null);
  const [range, setRangeState] = useState<RangeKey>(rememberedRange);
  const setRange = (r: RangeKey) => {
    rememberedRange = r;
    setRangeState(r);
  };
  const days = RANGE_DAYS[range];

  const me = board.find((r) => r.isMe);
  const average = useMemo(() => overallAverage(rows), [rows]);
  const passMark = useMemo(() => passMarkOf(db), [db]);
  const minutes = useMemo(() => derive.learningMinutes(db, days), [db, days]);
  const xpInRange = useMemo(() => derive.xpSince(db, days), [db, days]);
  const certificates = useMemo(() => Object.values(db.certificates), [db.certificates]);
  const certsInProgress = certificates.filter((c) => c.status === 'inProgress').length;

  /* ── Learning activity ── */
  const activity = useMemo(() => {
    const series = derive.learningSeries(db, days);
    let bars: BarDatum[];
    if (days === 90) {
      bars = [];
      for (let end = series.length; end > 0; end -= 7) {
        const week = series.slice(Math.max(0, end - 7), end);
        const total = sum(week);
        bars.unshift({ label: `${dayFmt.dayMonth(noonOf(week[0].date))} – ${dayFmt.dayMonth(noonOf(week[week.length - 1].date))}`, value: total, display: minutesLabel(total) });
      }
    } else {
      bars = series.map((d) => {
        const date = noonOf(d.date);
        return { label: days === 7 ? dayFmt.weekdayLabel(date) : fmt.day(date), value: d.minutes, display: t('common.minutesShort', { n: d.minutes }) };
      });
    }
    const ticks = [series[0], series[Math.floor((series.length - 1) / 2)], series[series.length - 1]].map((d) => dayFmt.dayMonth(noonOf(d.date)));
    return { bars, ticks, total: sum(series), activeDays: series.filter((d) => d.minutes > 0).length };
  }, [db, days, dayFmt, fmt, minutesLabel, t]);

  /** Change against the previous period of the same length; undefined when the log does not reach that far back. */
  const trend = useMemo(() => {
    const earliest = db.learningLog.reduce<string | undefined>((min, d) => (!min || d.date < min ? d.date : min), undefined);
    if (!earliest || earliest > dayKey(addDays(new Date(), -(days * 2 - 1)))) return undefined;
    const both = derive.learningSeries(db, days * 2);
    const previous = sum(both.slice(0, days));
    if (previous <= 0) return undefined;
    return Math.round(((sum(both.slice(days)) - previous) / previous) * 100);
  }, [db, days]);

  /* ── Grade trend ── */
  const grades = useMemo(() => {
    const graded = rows.filter((r) => (r.type === 'assessment' || r.type === 'assignment') && r.percent != null).sort((a, b) => (a.at < b.at ? -1 : 1));
    const since = (n: number) => graded.filter((r) => new Date(r.at).getTime() >= Date.now() - n * DAY);
    const inRange = since(days).slice(-12);
    return {
      all: graded.length,
      in90: since(90).length,
      points: inRange.map((r) => ({ label: `${L(r.title)} · ${fmt.day(r.at)}`, value: r.percent ?? 0 })),
      average: inRange.length ? Math.round(inRange.reduce((n, r) => n + (r.percent ?? 0), 0) / inRange.length) : undefined,
    };
  }, [rows, days, L, fmt]);

  /* ── Standing ── */
  const lastStudyDay = useMemo(() => db.learningLog.reduce<string | undefined>((max, d) => (d.minutes > 0 && (!max || d.date > max) ? d.date : max), undefined), [db.learningLog]);
  const idleDays = lastStudyDay ? daysBetween(parseDay(lastStudyDay), new Date()) : undefined;
  const isNew = stats.lessonsCompleted === 0 && rows.length === 0 && db.learner.xp === 0;
  const standing: 'new' | 'idle' | 'leading' | 'topThree' | 'rank' = isNew ? 'new' : idleDays != null && idleDays >= 3 ? 'idle' : me && me.rank === 1 ? 'leading' : me && me.rank <= 3 ? 'topThree' : 'rank';

  const studyValue = minutes < 60 ? t('common.minutesShort', { n: minutes }) : t('progress.home.hoursValue', { n: (minutes / 60).toFixed(1).replace(/\.0$/, '') });
  const rangeItems: { value: RangeKey; label: string }[] = [
    { value: '7', label: t('progress.range.d7') },
    { value: '30', label: t('progress.range.d30') },
    { value: '90', label: t('progress.range.d90') },
  ];
  const rangeName = t(`progress.range.last${range}`);
  const value = (text: string) => <span className="tnum shrink-0 text-body font-bold text-ink">{text}</span>;

  return (
    <Screen bar={<BrandBar title={t('progress.home.title')} actions={<IconButton icon={FileDown} tone="on" label={t('progress.export.action')} onClick={exportSheet.show} />} />}>
      <StateSwitch
        {...screen}
        skeleton={
          <div className="space-y-6" aria-busy="true">
            <div className="space-y-2">
              <Skeleton className="h-3.5 w-1/3" />
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-3.5 w-1/2" />
            </div>
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-[68px] w-full rounded-card" />
            <Skeleton className="h-56 w-full rounded-card" />
            <SkeletonList rows={3} />
          </div>
        }
        empty={<EmptyState icon={ChartColumn} title={t('progress.home.emptyTitle')} body={t('progress.home.emptyBody')} actionLabel={t('progress.home.startLearning')} onAction={() => navigate('/learning/courses')} />}
      >
        {/* Standing */}
        <section>
          <p className="overline auto-dir">{L(db.learner.cohort)}</p>
          <h2 className="mt-1 text-title font-bold text-ink">
            {standing === 'rank' && me ? t('progress.home.standing.rank', { rank: me.rank, total: board.length }) : t(`progress.home.standing.${standing === 'rank' ? 'steady' : standing}`)}
          </h2>
          <p className="mt-1 text-caption text-ink3">
            {standing === 'new'
              ? t('progress.home.standing.newBody')
              : standing === 'idle' && lastStudyDay
                ? t('progress.home.standing.idleBody', { when: fmt.rel(parseDay(lastStudyDay)) })
                : t('progress.home.standing.summary', { done: stats.lessonsCompleted, total: stats.lessonsTotal, coursesDone: stats.coursesCompleted, courses: stats.coursesTotal })}
          </p>
          {(standing === 'new' || standing === 'idle') && (
            <Button className="mt-4" icon={BookOpen} onClick={() => navigate('/learning/courses')}>
              {t(standing === 'new' ? 'progress.home.startLearning' : 'progress.home.continueLearning')}
            </Button>
          )}
        </section>

        {/* Range + headline figures */}
        <section className="space-y-3">
          <Segmented items={rangeItems} value={range} onChange={setRange} className="w-full" />
          <FigureStrip
            items={[
              { label: t('progress.home.figures.progress'), value: fmt.pct(stats.progressPercent) },
              { label: t('progress.home.figures.time'), value: studyValue },
              { label: t('progress.home.figures.average'), value: stats.averageScore != null ? fmt.pct(stats.averageScore) : DASH },
              { label: t('progress.home.figures.streak'), value: stats.streak },
            ]}
          />
        </section>

        {/* Learning activity */}
        <section className="space-y-3">
          <SectionHeader title={t('progress.home.activity.title')} />
          <div className="rounded-card border border-line bg-surface p-4">
            {activity.total > 0 ? (
              <>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-caption text-ink3">{t(days === 90 ? 'progress.home.activity.perWeek' : 'progress.home.activity.perDay')}</p>
                  {trend != null && (
                    <Badge tone={trend > 0 ? 'success' : trend < 0 ? 'warning' : 'neutral'} icon={trend > 0 ? TrendingUp : trend < 0 ? TrendingDown : undefined}>
                      <span className="tnum">{t(trend > 0 ? 'progress.home.activity.trendUp' : trend < 0 ? 'progress.home.activity.trendDown' : 'progress.home.activity.trendFlat', { n: Math.abs(trend) })}</span>
                    </Badge>
                  )}
                </div>
                <BarChart key={range} data={activity.bars} highlightLast={days === 7} className={days === 7 ? undefined : '[&>div:last-child]:hidden'} />
                {days !== 7 && (
                  <div dir="ltr" className="tnum mt-1.5 flex justify-between text-micro text-ink3" aria-hidden>
                    {activity.ticks.map((tick, i) => (
                      <span key={i}>{tick}</span>
                    ))}
                  </div>
                )}
                <FigureStrip
                  bare
                  className="mt-4 border-t border-line pt-3"
                  items={[
                    { label: t('progress.home.activity.activeDays'), value: t('progress.home.activity.ofDays', { n: activity.activeDays, total: days }) },
                    { label: t('progress.home.activity.dailyAverage'), value: minutesLabel(Math.round(activity.total / days)) },
                    { label: t('progress.home.activity.xpEarned'), value: t('common.xpGain', { n: fmt.num(xpInRange) }) },
                  ]}
                />
              </>
            ) : (
              <InlineEmpty
                icon={ChartColumn}
                title={t('progress.home.activity.emptyTitle', { range: rangeName })}
                body={t('progress.home.activity.emptyBody')}
                action={
                  standing === 'new' || standing === 'idle' ? undefined : (
                    <Button variant="tonal" size="sm" onClick={() => navigate('/learning/courses')}>
                      {t('progress.home.continueLearning')}
                    </Button>
                  )
                }
              />
            )}
          </div>
        </section>

        {/* Grade trend */}
        <section className="space-y-3">
          <SectionHeader title={t('progress.home.trend.title')} action={grades.all > 0 ? t('progress.home.trend.allGrades') : undefined} onAction={() => navigate('/progress/grades')} />
          <div className="rounded-card border border-line bg-surface p-4">
            {grades.points.length >= 2 ? (
              <>
                <LineChart key={range} data={grades.points} threshold={passMark} thresholdLabel={t('progress.home.trend.passMark', { n: passMark })} />
                <p className="tnum mt-3 border-t border-line pt-3 text-center text-caption text-ink3">{t('progress.home.trend.summary', { n: grades.points.length, avg: grades.average ?? 0 })}</p>
              </>
            ) : grades.all < 2 ? (
              <InlineEmpty icon={TrendingUp} title={t('progress.home.trend.emptyTitle')} body={t('progress.home.trend.emptyBody')} />
            ) : (
              <InlineEmpty
                icon={TrendingUp}
                title={t('progress.home.trend.rangeEmptyTitle', { range: rangeName })}
                body={t('progress.home.trend.rangeEmptyBody')}
                action={
                  range !== '90' && grades.in90 >= 2 ? (
                    <Button variant="tonal" size="sm" onClick={() => setRange('90')}>
                      {t('progress.home.trend.widen')}
                    </Button>
                  ) : undefined
                }
              />
            )}
          </div>
        </section>

        {/* By course */}
        <section className="space-y-3">
          <SectionHeader title={t('progress.home.byCourse.title')} count={courses.length || undefined} />
          {courses.length ? (
            <ListGroup>
              {courses.map((c) => {
                const p = derive.courseProgress(db, c.id);
                const g = derive.courseGrade(db, c.id, rows);
                const open = () => navigate(`/progress/grades/course/${c.id}`);
                return (
                  <div key={c.id} className="flex items-center gap-1 ps-4 pe-1">
                    <div className="min-w-0 flex-1">
                      <MeterRow label={L(c.title)} value={p.percent} hint={t('common.lessonsProgress', { done: p.done, total: p.total })} tone={p.status === 'completed' ? 'success' : 'cyan'} onClick={open} />
                    </div>
                    <button
                      type="button"
                      onClick={open}
                      aria-label={g.letter ? t('progress.home.byCourse.gradeLabel', { course: L(c.title), letter: g.letter, n: g.percent ?? 0 }) : t('progress.home.byCourse.noGradeLabel', { course: L(c.title) })}
                      className="press flex min-h-[48px] shrink-0 items-center gap-1 ps-2 pe-1"
                    >
                      <LetterTile letter={g.letter} />
                      <ChevronEnd />
                    </button>
                  </div>
                );
              })}
            </ListGroup>
          ) : (
            <div className="rounded-card border border-line bg-surface">
              <InlineEmpty
                icon={BookOpen}
                title={t('progress.home.byCourse.emptyTitle')}
                body={t('progress.home.byCourse.emptyBody')}
                action={
                  <Button variant="tonal" size="sm" onClick={() => navigate('/learning/courses')}>
                    {t('progress.home.byCourse.browse')}
                  </Button>
                }
              />
            </div>
          )}
        </section>

        {/* Drill-in */}
        <section className="space-y-3">
          <SectionHeader title={t('progress.home.entries.title')} />
          <ListGroup>
            <ListRow
              leading={<IconTile icon={GraduationCap} tone="cyan" />}
              title={t('progress.home.entries.grades')}
              subtitle={t('progress.home.entries.gradesHint', { n: rows.length })}
              trailing={value(average != null ? fmt.pct(average) : DASH)}
              chevron
              onClick={() => navigate('/progress/grades')}
            />
            <ListRow
              leading={<IconTile icon={CalendarCheck} tone="green" />}
              title={t('progress.home.entries.attendance')}
              subtitle={t('progress.home.entries.attendanceHint', { n: attendance.total })}
              trailing={value(attendance.total ? fmt.pct(attendance.rate) : DASH)}
              chevron
              onClick={() => navigate('/progress/attendance')}
            />
            <ListRow
              leading={<IconTile icon={Zap} tone="orange" />}
              title={t('progress.home.entries.xp')}
              subtitle={t('progress.home.entries.xpHint', { n: stats.streak })}
              trailing={value(t('common.xpValue', { n: fmt.num(db.learner.xp) }))}
              chevron
              onClick={() => navigate('/progress/xp')}
            />
            <ListRow
              leading={<IconTile icon={Medal} tone="navy" />}
              title={t('progress.home.entries.leaderboard')}
              subtitle={t('progress.home.entries.leaderboardHint', { n: board.length })}
              trailing={value(me ? t('progress.rank', { n: me.rank }) : DASH)}
              chevron
              onClick={() => navigate('/progress/leaderboard')}
            />
            <ListRow
              leading={<IconTile icon={Award} tone="amber" />}
              title={t('progress.home.entries.certificates')}
              subtitle={t('progress.home.entries.certificatesHint', { n: certsInProgress })}
              trailing={value(String(stats.certificatesEarned))}
              chevron
              onClick={() => navigate('/progress/certificates')}
            />
          </ListGroup>
        </section>
      </StateSwitch>

      <ExportSheet open={exportSheet.open} onClose={exportSheet.hide} defaultRange={range} last={lastExport} onExported={setLastExport} />
    </Screen>
  );
}
