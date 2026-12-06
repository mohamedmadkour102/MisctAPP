import { useNavigate, useParams } from 'react-router-dom';
import { ArrowUpRight, CheckCircle2, CircleHelp, ClipboardList, Crosshair, GraduationCap, Info, Target, XCircle } from 'lucide-react';
import { Badge, Button, ChevronEnd, EmptyState, IconTile, ListGroup, ListRow, NavBar, Notice, Screen, SectionHeader, SkeletonCards, SkeletonDetail, StatRing, StateSwitch, StickyFooter, useAction, useScreenState } from '@/components';
import { useL, useT, type TFn } from '@/i18n';
import { chapterById, examById, majorById } from '../data';
import { GUIDANCE_MIN_ATTEMPTS, examStatus, examsForTrack, type MajorMatch, type Requirement } from '../logic';
import { updateProfile, useNational } from '../store';
import { MasteryMeter, useInsights } from '../ui';

/** "Raise Chemistry from 52% to 75%" — the one thing that would move the match most. */
function improveText(req: Requirement | undefined, trackOk: boolean, t: TFn): string | undefined {
  if (!trackOk) return t('national.guidance.improve.track');
  if (!req) return undefined;
  if (req.kind === 'subject') {
    const subject = t(`common.subject.${req.subjectId}`);
    return req.current == null ? t('national.guidance.improve.assess', { subject }) : t('national.guidance.improve.subject', { subject, from: req.current, to: req.required ?? 0 });
  }
  return req.current == null ? t('national.guidance.improve.assessOverall') : t('national.guidance.improve.overall', { from: req.current, to: req.required ?? 0 });
}

function reasonsOf(m: MajorMatch, t: TFn): string[] {
  const out = m.strengths.slice(0, 2).map((s) => t('national.guidance.reason.strong', { subject: t(`common.subject.${s.subjectId}`), n: s.mastery }));
  if (m.allMet) out.push(t('national.guidance.reason.allMet'));
  else if (m.requirements.find((r) => r.kind === 'overall')?.met) out.push(t('national.guidance.reason.overall'));
  if (!out.length) {
    const top = [...m.major.keySubjects].sort((a, b) => b.weight - a.weight)[0];
    out.push(t('national.guidance.reason.weight', { subject: t(`common.subject.${top.subjectId}`), n: top.weight }));
  }
  return out.slice(0, 3);
}

const ringTone = (n: number) => (n >= 80 ? 'success' : n >= 60 ? 'cyan' : 'orange') as 'success' | 'cyan' | 'orange';

function MajorCard({ match, eligible, isTarget }: { match: MajorMatch; eligible: boolean; isTarget: boolean }) {
  const t = useT();
  const L = useL();
  const navigate = useNavigate();
  const improve = improveText(match.improve, match.trackOk, t);
  return (
    <button type="button" onClick={() => navigate(`/national/guidance/${match.major.id}`)} className="press block w-full rounded-card border border-line bg-surface p-4 text-start active:bg-sunken">
      <span className="flex items-start gap-3">
        {eligible ? <StatRing value={match.match} size={52} tone={ringTone(match.match)} label={t('national.guidance.matchN', { n: match.match })} /> : <IconTile icon={GraduationCap} tone="slate" size={44} />}
        <span className="min-w-0 flex-1">
          <span className="flex items-start gap-2">
            <span className="auto-dir min-w-0 flex-1 text-body font-semibold text-ink">{L(match.major.title)}</span>
            {isTarget && (
              <Badge tone="brand" icon={Target}>
                {t('national.guidance.target')}
              </Badge>
            )}
          </span>
          <span className="tnum mt-0.5 block truncate text-caption text-ink3">
            {L(match.major.college)} · {t('national.guidance.years', { n: match.major.years })}
          </span>
        </span>
        <ChevronEnd className="mt-1" />
      </span>
      {eligible && (
        <span className="mt-3 block space-y-1.5 border-t border-line pt-3">
          {match.trackOk &&
            reasonsOf(match, t).map((r) => (
              <span key={r} className="flex items-start gap-2 text-caption text-ink2">
                <CheckCircle2 size={14} className="mt-0.5 text-success-ink" aria-hidden />
                <span className="tnum min-w-0 flex-1">{r}</span>
              </span>
            ))}
          {improve && (
            <span className="flex items-start gap-2 text-caption font-medium text-ink">
              <ArrowUpRight size={14} className="mt-0.5 text-orange-ink rtl:-scale-x-100" aria-hidden />
              <span className="tnum min-w-0 flex-1">{improve}</span>
            </span>
          )}
        </span>
      )}
    </button>
  );
}

export function Guidance() {
  const t = useT();
  const L = useL();
  const navigate = useNavigate();
  const screen = useScreenState('national.guidance');
  const profile = useNational((s) => s.profile);
  const ins = useInsights();
  const { eligible, attemptsNeeded, matches } = ins.guidance;
  const target = matches.find((m) => m.major.id === profile.targetMajorId);
  const others = matches.filter((m) => m !== target);
  const targetImprove = target ? improveText(target.improve, target.trackOk, t) : undefined;

  return (
    <Screen bar={<NavBar title={t('national.guidance.title')} fallback="/national" />}>
      <StateSwitch {...screen} skeleton={<SkeletonCards count={4} />}>
        {!eligible && (
          <Notice
            tone="info"
            icon={Info}
            title={t('national.guidance.notEligibleTitle')}
            action={
              <Button size="sm" variant="outline" onClick={() => navigate('/national/exams')}>
                {t('national.guidance.toExams')}
              </Button>
            }
          >
            {t('national.guidance.notEligibleBody', { need: GUIDANCE_MIN_ATTEMPTS, left: attemptsNeeded })}
          </Notice>
        )}

        {/* The learner's own target, pinned with its gap */}
        <section className="space-y-3">
          <SectionHeader title={t('national.guidance.yourTarget')} action={t('national.guidance.change')} onAction={() => navigate('/national/profile')} />
          {target ? (
            <button type="button" onClick={() => navigate(`/national/guidance/${target.major.id}`)} className="press block w-full rounded-card bg-navy p-4 text-start text-white">
              <span className="flex items-center gap-3">
                <span className="min-w-0 flex-1">
                  <span className="auto-dir block text-heading font-bold">{L(target.major.title)}</span>
                  <span className="block truncate text-caption text-white/70">{L(target.major.college)}</span>
                </span>
                {eligible && (
                  <span className="shrink-0 text-end">
                    <span className="tnum block text-display font-bold">{target.match}%</span>
                    <span className="block text-micro text-white/70">{t('national.guidance.match')}</span>
                  </span>
                )}
              </span>
              <span className="tnum mt-3 flex items-start gap-2 border-t border-white/15 pt-3 text-caption text-white/85">
                {eligible ? (
                  target.allMet ? (
                    <>
                      <CheckCircle2 size={15} className="mt-0.5" aria-hidden />
                      <span className="min-w-0 flex-1">{t('national.guidance.reason.allMet')}</span>
                    </>
                  ) : (
                    <>
                      <ArrowUpRight size={15} className="mt-0.5 text-orange rtl:-scale-x-100" aria-hidden />
                      <span className="min-w-0 flex-1">{t('national.guidance.gap', { text: targetImprove ?? '' })}</span>
                    </>
                  )
                ) : (
                  <span className="min-w-0 flex-1">{t('national.guidance.targetPending')}</span>
                )}
              </span>
            </button>
          ) : (
            <div className="flex items-center gap-3 rounded-card border border-dashed border-line2 p-4">
              <IconTile icon={Target} tone="slate" />
              <p className="min-w-0 flex-1 text-caption text-ink2">{t('national.guidance.noTarget')}</p>
            </div>
          )}
        </section>

        <section className="space-y-3">
          <SectionHeader title={eligible ? t('national.guidance.recommended') : t('national.guidance.browse')} count={others.length} />
          {eligible && <p className="text-caption text-ink3">{t('national.guidance.how')}</p>}
          {others.map((m) => (
            <MajorCard key={m.major.id} match={m} eligible={eligible} isTarget={false} />
          ))}
        </section>
      </StateSwitch>
    </Screen>
  );
}

/** /national/guidance/:majorId */
export function MajorDetail() {
  const t = useT();
  const L = useL();
  const navigate = useNavigate();
  const { majorId = '' } = useParams();
  const screen = useScreenState('national.major');
  const profile = useNational((s) => s.profile);
  const attempts = useNational((s) => s.attempts);
  const ins = useInsights();
  const major = majorById[majorId];
  const match = ins.guidance.matches.find((m) => m.major.id === majorId);
  const isTarget = profile.targetMajorId === majorId;
  const setTarget = useAction(() => updateProfile({ targetMajorId: isTarget ? undefined : majorId }), { success: isTarget ? t('national.guidance.targetRemoved') : t('national.guidance.targetSet') });

  if (!major || !match) {
    return (
      <Screen bar={<NavBar title={t('national.guidance.title')} fallback="/national/guidance" />}>
        <EmptyState icon={GraduationCap} title={t('national.guidance.missingTitle')} body={t('national.guidance.missingBody')} actionLabel={t('national.guidance.backToList')} onAction={() => navigate('/national/guidance', { replace: true })} />
      </Screen>
    );
  }

  const { eligible } = ins.guidance;
  const reqTitle = (r: Requirement) =>
    r.kind === 'track'
      ? t('national.guidance.req.track', { tracks: major.tracks.map((x) => t(`national.track.${x}`)).join(t('national.guidance.req.or')) })
      : r.kind === 'overall'
        ? t('national.guidance.req.overall', { n: r.required ?? 0 })
        : t('national.guidance.req.subject', { subject: t(`common.subject.${r.subjectId}`), n: r.required ?? 0 });
  const reqSub = (r: Requirement) => (r.kind === 'track' ? t('national.guidance.req.yourTrack', { track: t(`national.track.${profile.track}`) }) : r.current == null ? t('national.guidance.req.notAssessed') : t('national.guidance.req.you', { n: r.current }));

  // Improvement plan: for every unmet subject requirement, the weakest chapter to practise or an exam to sit.
  const unmetSubjects = match.requirements.filter((r) => r.kind === 'subject' && !r.met).map((r) => r.subjectId!);
  const keySubjectIds = major.keySubjects.map((k) => k.subjectId);
  const planGaps = ins.gaps.filter((g) => (unmetSubjects.length ? unmetSubjects : keySubjectIds).includes(g.subjectId)).slice(0, 3);
  const planExams = examsForTrack(profile.track)
    .filter((e) => e.subjectId && (unmetSubjects.length ? unmetSubjects : keySubjectIds).includes(e.subjectId))
    .map((e) => examStatus(attempts, e))
    .filter((s) => s.attemptsLeft > 0 && !s.submitted.some((a) => a.result!.percent >= 80))
    .slice(0, 2);

  return (
    <Screen
      bar={<NavBar title={t('national.guidance.majorTitle')} fallback="/national/guidance" />}
      footer={
        <StickyFooter>
          <Button block variant={isTarget ? 'outline' : 'primary'} icon={Target} disabled={!match.trackOk && !isTarget} loading={setTarget.pending} onClick={() => setTarget.run()}>
            {isTarget ? t('national.guidance.removeTarget') : t('national.guidance.setTarget')}
          </Button>
        </StickyFooter>
      }
    >
      <StateSwitch {...screen} skeleton={<SkeletonDetail />}>
        <section>
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <h2 className="auto-dir text-title font-bold text-ink">{L(major.title)}</h2>
              <p className="tnum mt-0.5 text-caption text-ink3">
                {L(major.college)} · {t('national.guidance.years', { n: major.years })}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {isTarget && (
                  <Badge tone="brand" icon={Target}>
                    {t('national.guidance.target')}
                  </Badge>
                )}
                {major.tracks.map((x) => (
                  <Badge key={x} tone="neutral">
                    {t(`national.track.${x}`)}
                  </Badge>
                ))}
              </div>
            </div>
            {eligible && (
              <div className="shrink-0 text-center">
                <StatRing value={match.match} size={68} stroke={6} tone={ringTone(match.match)} label={t('national.guidance.matchN', { n: match.match })}>
                  <span className="text-caption">{match.match}%</span>
                </StatRing>
                <p className="mt-1 text-micro font-medium text-ink3">{t('national.guidance.match')}</p>
              </div>
            )}
          </div>
          <p className="auto-dir mt-3 text-body text-ink2">{L(major.description)}</p>
        </section>

        {!eligible && (
          <Notice tone="info" icon={Info} title={t('national.guidance.notEligibleTitle')}>
            {t('national.guidance.notEligibleBody', { need: GUIDANCE_MIN_ATTEMPTS, left: ins.guidance.attemptsNeeded })}
          </Notice>
        )}

        <section className="space-y-3">
          <SectionHeader title={t('national.guidance.requirements')} />
          <ListGroup>
            {match.requirements.map((r, i) => {
              const unknown = r.kind !== 'track' && r.current == null;
              return (
                <ListRow
                  key={i}
                  leading={unknown ? <CircleHelp size={22} className="text-ink4" aria-hidden /> : r.met ? <CheckCircle2 size={22} className="text-success" aria-hidden /> : <XCircle size={22} className="text-danger" aria-hidden />}
                  title={<span className="tnum">{reqTitle(r)}</span>}
                  titleClassName="whitespace-normal"
                  subtitle={<span className="tnum">{reqSub(r)}</span>}
                  trailing={<Badge tone={unknown ? 'neutral' : r.met ? 'success' : 'danger'}>{unknown ? t('national.guidance.req.unknown') : r.met ? t('national.guidance.req.met') : t('national.guidance.req.notMet')}</Badge>}
                />
              );
            })}
          </ListGroup>
          <p className="text-caption text-ink3">{t('national.guidance.reqNote')}</p>
        </section>

        <section>
          <SectionHeader title={t('national.guidance.keySubjects')} />
          <div className="mt-1 divide-y divide-line">
            {match.subjects.map((s) =>
              s.mastery != null ? (
                <MasteryMeter key={s.subjectId} label={t('national.guidance.subjectWeight', { subject: t(`common.subject.${s.subjectId}`), n: s.weight })} percent={s.mastery} extra={t('national.gaps.seen', { n: ins.mastery.subjects[s.subjectId]?.seen ?? 0 })} />
              ) : (
                <div key={s.subjectId} className="flex items-center justify-between gap-3 py-3">
                  <span className="tnum text-caption font-semibold text-ink">{t('national.guidance.subjectWeight', { subject: t(`common.subject.${s.subjectId}`), n: s.weight })}</span>
                  <span className="shrink-0 text-caption text-ink3">{t('national.guidance.req.notAssessed')}</span>
                </div>
              ),
            )}
          </div>
        </section>

        <section className="space-y-3">
          <SectionHeader title={t('national.guidance.planTitle')} />
          {match.allMet && eligible && (
            <Notice tone="success" icon={CheckCircle2} title={t('national.guidance.planMetTitle')}>
              {t('national.guidance.planMetBody')}
            </Notice>
          )}
          <ListGroup>
            {planGaps.map((g) => (
              <ListRow
                key={g.chapterId}
                leading={<IconTile icon={Crosshair} tone="orange" />}
                title={t('national.gaps.plan.practice', { chapter: L(chapterById[g.chapterId].title) })}
                subtitle={<span className="tnum">{t('national.guidance.planGap', { subject: t(`common.subject.${g.subjectId}`), n: g.percent })}</span>}
                chevron
                onClick={() => navigate(`/national/practice/${g.chapterId}`)}
              />
            ))}
            {planExams.map((s) => (
              <ListRow
                key={s.exam.id}
                leading={<IconTile icon={ClipboardList} tone="navy" />}
                title={t(s.submitted.length ? 'national.gaps.plan.retake' : 'national.gaps.plan.take', { exam: L(examById[s.exam.id].title) })}
                subtitle={<span className="tnum">{s.best != null ? t('national.exams.best', { n: s.best }) : t('national.guidance.planExamNew')}</span>}
                chevron
                onClick={() => navigate(`/national/exams/${s.exam.id}`)}
              />
            ))}
            <ListRow leading={<IconTile icon={Target} tone="slate" />} title={t('national.guidance.planAllGaps')} subtitle={t('national.guidance.planAllGapsSub')} chevron onClick={() => navigate('/national/gaps')} />
          </ListGroup>
        </section>
      </StateSwitch>
    </Screen>
  );
}
