import { useNavigate } from 'react-router-dom';
import { CalendarRange, UserRoundCheck } from 'lucide-react';
import { ChevronEnd, IconTile, ListGroup, ListRow, NavBar, Screen, SectionHeader, Skeleton, SkeletonList, StateSwitch, useScreenState } from '@/components';
import { useFmt, useT } from '@/i18n';
import { AREA_META, SECTIONS, type SectionKey, type SectionSummary } from './kit';
import { useLifestyleOverview } from './overview';
import { usePendingParentCount } from './parent';
import { useSummary as usePerks } from './perks';
import { useGuardian } from './shared';

function CountBadge({ n }: { n?: number }) {
  if (!n) return null;
  return <span className="tnum grid h-6 min-w-[24px] shrink-0 place-items-center rounded-full bg-orange px-1.5 text-micro font-bold text-onaccent">{n}</span>;
}

/** Sport leads the pillar: the one emphasised object of the screen. */
function SportsLead({ summary }: { summary: SectionSummary }) {
  const t = useT();
  const fmt = useFmt();
  const navigate = useNavigate();
  const meta = AREA_META.sports;
  const Icon = meta.icon;
  // the headline already names the next session: the strip below shows what comes after it
  const next = summary.agenda.find((item) => !summary.line.includes(item.title));
  return (
    <button type="button" onClick={() => navigate(meta.path)} className="press w-full rounded-card bg-navy p-4 text-start text-white">
      <span className="flex items-center gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-ctl bg-white/10">
          <Icon size={22} aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="overline !text-white/70">{t('lifestyle.section.sports.name')}</span>
          <span className="mt-0.5 block text-heading font-bold">{summary.line || t('lifestyle.section.sports.blurb')}</span>
        </span>
        <CountBadge n={summary.badge} />
        <ChevronEnd className="text-white/70" />
      </span>
      {next && (
        <span className="mt-3 flex items-center gap-2 border-t border-white/15 pt-3 text-caption text-white/80">
          <CalendarRange size={15} className="shrink-0" aria-hidden />
          <span className="auto-dir min-w-0 flex-1 truncate">{next.title}</span>
          <span className="tnum shrink-0 font-semibold text-white">{fmt.when(next.at)}</span>
        </span>
      )}
    </button>
  );
}

function SectionTile({ id, summary, wide }: { id: SectionKey; summary: SectionSummary; wide?: boolean }) {
  const t = useT();
  const navigate = useNavigate();
  const meta = AREA_META[id];
  const name = <span className="text-body font-bold text-ink">{t(`lifestyle.section.${id}.name`)}</span>;
  const line = <span className="auto-dir mt-0.5 line-clamp-2 text-caption text-ink3">{summary.line || t(`lifestyle.section.${id}.blurb`)}</span>;
  // the odd tile out takes the full row, so the grid never ends on a gap
  if (wide) {
    return (
      <button type="button" onClick={() => navigate(meta.path)} className="press col-span-2 flex min-h-[72px] items-center gap-3 rounded-card border border-line bg-surface p-3.5 text-start active:bg-sunken">
        <IconTile icon={meta.icon} tone={meta.tone} size={40} />
        <span className="flex min-w-0 flex-1 flex-col">
          {name}
          {line}
        </span>
        <CountBadge n={summary.badge} />
        <ChevronEnd />
      </button>
    );
  }
  return (
    <button type="button" onClick={() => navigate(meta.path)} className="press flex min-h-[132px] flex-col rounded-card border border-line bg-surface p-3.5 text-start active:bg-sunken">
      <span className="flex w-full items-start justify-between gap-2">
        <IconTile icon={meta.icon} tone={meta.tone} size={40} />
        <CountBadge n={summary.badge} />
      </span>
      <span className="mt-3 flex flex-col">
        {name}
        {line}
      </span>
    </button>
  );
}

function HubSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <Skeleton className="h-28 w-full rounded-card" />
      <div className="grid grid-cols-2 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-32 rounded-card" />
        ))}
      </div>
      <SkeletonList rows={3} />
    </div>
  );
}

/** Lifestyle — the learner's school life beyond lessons, in six sections. */
export function LifestyleHub() {
  const t = useT();
  const fmt = useFmt();
  const navigate = useNavigate();
  const screen = useScreenState('life.hub');
  const { sections, week } = useLifestyleOverview();
  const perks = usePerks();
  const guardian = useGuardian();
  const pending = usePendingParentCount();
  const rest = SECTIONS.filter((s) => s !== 'sports');

  return (
    <Screen bar={<NavBar title={t('lifestyle.title')} fallback="/home" />}>
      <StateSwitch {...screen} skeleton={<HubSkeleton />}>
        <p className="text-body text-ink2">{t('lifestyle.intro')}</p>

        <section className="space-y-3">
          <SportsLead summary={sections.sports} />
          <div className="grid grid-cols-2 gap-3">
            {rest.map((id, i) => (
              <SectionTile key={id} id={id} summary={sections[id]} wide={rest.length % 2 === 1 && i === rest.length - 1} />
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <SectionHeader title={t('lifestyle.week.title')} count={week.length || undefined} />
          {week.length ? (
            <ListGroup>
              {week.slice(0, 6).map((item) => (
                <ListRow
                  key={`${item.section}-${item.id}`}
                  leading={<IconTile icon={AREA_META[item.section].icon} tone={AREA_META[item.section].tone} size={36} />}
                  title={item.title}
                  subtitle={[fmt.when(item.at), item.detail].filter(Boolean).join(' · ')}
                  chevron
                  onClick={() => navigate(item.link)}
                />
              ))}
            </ListGroup>
          ) : (
            <p className="rounded-card border border-dashed border-line2 p-4 text-center text-caption text-ink3">{t('lifestyle.week.empty')}</p>
          )}
        </section>

        <section className="space-y-3">
          <SectionHeader title={t('lifestyle.more.title')} />
          <ListGroup>
            <ListRow
              leading={<IconTile icon={AREA_META.perks.icon} tone="navy" />}
              title={t('lifestyle.perks.title')}
              subtitle={perks.line || t('lifestyle.perks.blurb')}
              trailing={<CountBadge n={perks.badge} />}
              chevron
              onClick={() => navigate(AREA_META.perks.path)}
            />
            <ListRow
              leading={<IconTile icon={UserRoundCheck} tone="slate" />}
              title={guardian.linked ? t('lifestyle.parent.sharedWith', { name: guardian.name }) : t('lifestyle.parent.title')}
              subtitle={pending ? t('lifestyle.parent.waiting', { count: pending }) : t('lifestyle.parent.blurb')}
              trailing={<CountBadge n={pending} />}
              chevron
              onClick={() => navigate('/lifestyle/parent')}
            />
          </ListGroup>
        </section>

        <p className="pb-2 text-center text-micro text-ink3">{t('lifestyle.journey')}</p>
      </StateSwitch>
    </Screen>
  );
}
