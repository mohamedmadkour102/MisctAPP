import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, Info, Trophy } from 'lucide-react';
import { BottomSheet, Button, ChevronEnd, EmptyState, ListGroup, NavBar, Notice, Screen, SectionHeader, Segmented, Skeleton, SkeletonList, StateSwitch, cn, useScreenState } from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import { AnswerMark, CoachLine, SessionSheet } from './shared';
import { MATCH_MINUTES, endOf, fixtureItem, inSquad, seasonNumbers, useSports } from './store';
import type { Fixture } from './types';

type Outcome = 'win' | 'draw' | 'loss';
const outcomeOf = (f: Fixture): Outcome => (!f.result || f.result.us === f.result.them ? 'draw' : f.result.us > f.result.them ? 'win' : 'loss');
const outcomeTone: Record<Outcome, string> = { win: 'bg-tint-green text-success-ink', draw: 'bg-tint-slate text-ink2', loss: 'bg-tint-red text-danger-ink' };

function Stat({ value, label }: { value: number; label: string }) {
  const fmt = useFmt();
  return (
    <div className="min-w-0 px-2 py-3 text-center">
      <p className="tnum text-title font-bold text-ink">{fmt.num(value)}</p>
      <p className="mt-0.5 truncate text-micro font-medium text-ink3">{label}</p>
    </div>
  );
}

function ResultSheet({ fixture, onClose }: { fixture: Fixture | undefined; onClose: () => void }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const team = useSports((s) => s.team);
  const coachId = useSports((s) => s.programs.find((p) => p.id === fixture?.programId)?.coachId);
  if (!fixture || !fixture.result) return null;
  const outcome = outcomeOf(fixture);
  return (
    <BottomSheet open onClose={onClose} title={t('sports.matches.vs', { team: L(fixture.opponent) })} subtitle={L(fixture.competition)}>
      <div className="space-y-4 pb-2">
        <div className="rounded-card bg-sunken p-4 text-center">
          <div className="flex items-center justify-center gap-4">
            <span className="auto-dir min-w-0 flex-1 truncate text-end text-caption font-semibold text-ink2">{L(team.name)}</span>
            <span className="tnum shrink-0 text-display font-bold text-ink">
              {fixture.result.us} – {fixture.result.them}
            </span>
            <span className="auto-dir min-w-0 flex-1 truncate text-start text-caption font-semibold text-ink2">{L(fixture.opponent)}</span>
          </div>
          <span className={cn('mt-2 inline-flex h-6 items-center rounded-full px-2.5 text-micro font-bold', outcomeTone[outcome])}>{t(`sports.matches.outcome.${outcome}`)}</span>
          <p className="tnum mt-2 text-caption text-ink3">
            {fmt.dateLong(fixture.at)} · {t(fixture.home ? 'sports.match.home' : 'sports.match.away')}
          </p>
        </div>

        {fixture.scorers && <p className="auto-dir tnum text-caption text-ink2">{L(fixture.scorers)}</p>}

        {fixture.mine && (
          <div>
            <p className="overline mb-2">{t('sports.matches.myMatch')}</p>
            <div className="grid grid-cols-3 divide-x divide-line overflow-hidden rounded-card border border-line rtl:divide-x-reverse">
              <Stat value={fixture.mine.minutes} label={t('sports.matches.minutes')} />
              <Stat value={fixture.mine.goals} label={t('sports.matches.goals')} />
              <Stat value={fixture.mine.assists} label={t('sports.matches.assists')} />
            </div>
          </div>
        )}

        {fixture.coachComment && (
          <div className="space-y-2.5 rounded-card border border-line p-4">
            {coachId && <CoachLine coachId={coachId} size={32} />}
            <p className="auto-dir text-body text-ink">{L(fixture.coachComment)}</p>
          </div>
        )}
      </div>
    </BottomSheet>
  );
}

function MatchesSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <Skeleton className="h-28 w-full rounded-card" />
      <SkeletonList rows={4} />
    </div>
  );
}

export function MatchesScreen() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const screen = useScreenState('life.sports.matches');
  const state = useSports();
  const [tab, setTab] = useState<'upcoming' | 'results'>('upcoming');
  const [openFixture, setOpenFixture] = useState<string | null>(null);
  const [openResult, setOpenResult] = useState<string | null>(null);

  const squad = inSquad(state);
  const team = state.team;
  const mineFixtures = useMemo(() => state.fixtures.filter((f) => f.programId === team.programId), [state.fixtures, team.programId]);
  const upcoming = mineFixtures.filter((f) => !f.result && endOf(f.at, MATCH_MINUTES) > Date.now()).sort((a, b) => (a.at < b.at ? -1 : 1));
  const results = mineFixtures.filter((f) => f.result).sort((a, b) => (a.at < b.at ? 1 : -1));
  const numbers = seasonNumbers(mineFixtures);
  const opened = state.fixtures.find((f) => f.id === openFixture);

  return (
    <Screen bar={<NavBar title={t('sports.matches.title')} fallback="/lifestyle/sports" />}>
      <StateSwitch {...screen} skeleton={<MatchesSkeleton />}>
        {squad ? (
          <section className="space-y-3">
            <SectionHeader title={t('sports.matches.season')} />
            <div className="overflow-hidden rounded-card border border-line bg-surface">
              <div className="flex items-center gap-3 px-4 py-3">
                <span className="tnum grid h-11 w-11 shrink-0 place-items-center rounded-ctl bg-navy text-heading font-bold text-white">{team.shirt}</span>
                <div className="min-w-0 flex-1">
                  <p className="auto-dir truncate text-body font-semibold text-ink">{L(team.name)}</p>
                  <p className="auto-dir truncate text-caption text-ink3">{L(team.position)}</p>
                </div>
              </div>
              <div className="grid grid-cols-4 divide-x divide-line border-t border-line rtl:divide-x-reverse">
                <Stat value={numbers.appearances} label={t('sports.matches.played')} />
                <Stat value={numbers.goals} label={t('sports.matches.goals')} />
                <Stat value={numbers.assists} label={t('sports.matches.assists')} />
                <Stat value={numbers.minutes} label={t('sports.matches.minutes')} />
              </div>
            </div>
            <p className="tnum text-caption text-ink3">
              {t('sports.matches.teamLine', { rank: team.rank, teams: team.teams, league: L(team.league), won: numbers.won, drawn: numbers.drawn, lost: numbers.lost })}
            </p>
          </section>
        ) : (
          <Notice
            tone="info"
            icon={Info}
            title={t('sports.matches.noTeamTitle')}
            action={
              <Button size="sm" variant="ghost" onClick={() => navigate('/lifestyle/sports/programs')}>
                {t('sports.browse')}
              </Button>
            }
          >
            {t('sports.matches.noTeamBody')}
          </Notice>
        )}

        <section className="space-y-3">
          {!squad && <SectionHeader title={t('sports.matches.schoolFixtures')} />}
          <Segmented
            className="w-full"
            items={[
              { value: 'upcoming', label: t('sports.matches.upcoming') },
              { value: 'results', label: t('sports.matches.results') },
            ]}
            value={tab}
            onChange={setTab}
          />

          {tab === 'upcoming' &&
            (upcoming.length ? (
              <ListGroup>
                {upcoming.map((f) => {
                  const item = fixtureItem(state, f);
                  return (
                    <button key={f.id} type="button" onClick={() => setOpenFixture(f.id)} className="press flex min-h-[64px] w-full items-center gap-3 px-4 py-3 text-start active:bg-sunken">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-ctl bg-tint-amber text-warning-ink">
                        <Trophy size={19} aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="auto-dir block truncate text-body font-semibold text-ink">{t('sports.matches.vs', { team: L(f.opponent) })}</span>
                        <span className="tnum mt-0.5 block truncate text-caption text-ink2">{fmt.when(f.at)}</span>
                        <span className="auto-dir block truncate text-caption text-ink3">
                          {t(f.home ? 'sports.match.home' : 'sports.match.away')} · {L(f.place)}
                        </span>
                      </span>
                      <AnswerMark item={item} />
                      <ChevronEnd />
                    </button>
                  );
                })}
              </ListGroup>
            ) : (
              <EmptyState icon={CalendarDays} title={t('sports.matches.noUpcomingTitle')} body={t('sports.matches.noUpcomingBody')} actionLabel={t('sports.matches.results')} onAction={() => setTab('results')} />
            ))}

          {tab === 'results' &&
            (results.length ? (
              <ListGroup>
                {results.map((f) => {
                  const outcome = outcomeOf(f);
                  return (
                    <button key={f.id} type="button" onClick={() => setOpenResult(f.id)} className="press flex min-h-[64px] w-full items-center gap-3 px-4 py-3 text-start active:bg-sunken">
                      <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-ctl text-body font-bold', outcomeTone[outcome])} aria-label={t(`sports.matches.outcome.${outcome}`)}>
                        {t(`sports.matches.outcomeShort.${outcome}`)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="auto-dir block truncate text-body font-semibold text-ink">{t('sports.matches.vs', { team: L(f.opponent) })}</span>
                        <span className="tnum mt-0.5 block truncate text-caption text-ink3">
                          {fmt.day(f.at)} · {t(f.home ? 'sports.match.home' : 'sports.match.away')}
                        </span>
                        {f.mine && <span className="tnum block truncate text-caption text-ink2">{t('sports.matches.myLine', { min: f.mine.minutes, goals: f.mine.goals, assists: f.mine.assists })}</span>}
                      </span>
                      {f.result && (
                        <span className="tnum shrink-0 text-heading font-bold text-ink">
                          {f.result.us} – {f.result.them}
                        </span>
                      )}
                      <ChevronEnd />
                    </button>
                  );
                })}
              </ListGroup>
            ) : (
              <EmptyState icon={Trophy} title={t('sports.matches.noResultsTitle')} body={t('sports.matches.noResultsBody')} actionLabel={t('sports.matches.upcoming')} onAction={() => setTab('upcoming')} />
            ))}
        </section>
      </StateSwitch>

      <SessionSheet item={opened && !opened.result ? fixtureItem(state, opened) : undefined} onClose={() => setOpenFixture(null)} />
      <ResultSheet fixture={results.find((f) => f.id === openResult)} onClose={() => setOpenResult(null)} />
    </Screen>
  );
}
