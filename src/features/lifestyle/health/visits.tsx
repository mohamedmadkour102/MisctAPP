import { useMemo, useState } from 'react';
import { BellRing, Clock, HeartPulse, House, MapPin, School, Stethoscope } from 'lucide-react';
import { Avatar, Badge, BottomSheet, Button, ChevronEnd, EmptyState, IconTile, KeyValue, ListGroup, NavBar, Screen, SectionHeader, SkeletonList, StateSwitch, StickyFooter, useScreenState } from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import { useGuardian } from '../shared';
import { DueCard } from './due';
import { FeelUnwellSheet, PrivacyLine } from './shared';
import { dueItems, useHealth } from './store';

/** Today at a clock time (HH:mm), for showing opening hours in the learner's time format. */
function clock(time: string): Date {
  const [h, m] = time.split(':').map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d;
}

export function VisitsScreen() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const guardian = useGuardian();
  const screen = useScreenState('life.health.visits');
  const state = useHealth();
  const [unwell, setUnwell] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  const upcoming = useMemo(() => dueItems(state).filter((d) => d.kind === 'appointment'), [state]);
  const visits = state.visits;
  const opened = visits.find((v) => v.id === openId);
  const nurse = state.nurse;

  return (
    <Screen
      bar={<NavBar title={t('health.visits.title')} fallback="/lifestyle/health" />}
      footer={
        screen.state === 'ready' ? (
          <StickyFooter>
            <Button block icon={Stethoscope} onClick={() => setUnwell(true)}>
              {t('health.unwell.title')}
            </Button>
          </StickyFooter>
        ) : undefined
      }
    >
      <StateSwitch {...screen} skeleton={<SkeletonList rows={4} />}>
        <section className="flex items-center gap-3 rounded-card bg-tint-slate p-3.5">
          <Avatar name={L(nurse.name)} tone="cyan" size={40} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-body font-semibold text-ink">{L(nurse.name)}</p>
            <p className="flex items-start gap-1.5 text-caption text-ink2">
              <MapPin size={13} className="mt-0.5 shrink-0 text-ink3" aria-hidden />
              <span className="min-w-0 flex-1">{L(nurse.room)}</span>
            </p>
            <p className="flex items-start gap-1.5 text-caption text-ink2">
              <Clock size={13} className="mt-0.5 shrink-0 text-ink3" aria-hidden />
              <span className="tnum min-w-0 flex-1">
                {L(nurse.days)} · {fmt.time(clock(nurse.open))} – {fmt.time(clock(nurse.close))}
              </span>
            </p>
          </div>
        </section>

        {upcoming.length > 0 && (
          <section className="space-y-3">
            <SectionHeader title={t('health.visits.upcoming')} count={upcoming.length} />
            {upcoming.map((d) => (
              <DueCard key={d.key} item={d} />
            ))}
          </section>
        )}

        <section className="space-y-3">
          <SectionHeader title={t('health.visits.log')} count={visits.length} />
          {visits.length ? (
            <>
              <ListGroup>
                {visits.map((v) => (
                  <button key={v.id} type="button" onClick={() => setOpenId(v.id)} className="press flex min-h-[64px] w-full items-center gap-3 px-4 py-3 text-start active:bg-sunken">
                    <IconTile icon={HeartPulse} tone={v.outcome === 'home' ? 'amber' : 'cyan'} />
                    <span className="min-w-0 flex-1">
                      <span className="auto-dir block truncate text-body font-medium text-ink">{L(v.reason)}</span>
                      <span className="tnum mt-0.5 block truncate text-caption text-ink3">
                        {fmt.day(v.at)} · {fmt.time(v.at)}
                      </span>
                      <span className="mt-0.5 block truncate text-caption text-ink2">{t(`health.visits.outcome.${v.outcome}`)}</span>
                    </span>
                    <ChevronEnd />
                  </button>
                ))}
              </ListGroup>
              <p className="flex items-start gap-2 text-caption text-ink3">
                <BellRing size={14} className="mt-0.5 shrink-0" aria-hidden />
                <span className="min-w-0 flex-1">{t('health.visits.parentAlways', { parent: guardian.name })}</span>
              </p>
            </>
          ) : (
            <EmptyState icon={HeartPulse} title={t('health.visits.emptyTitle')} body={t('health.visits.emptyBody', { parent: guardian.name })} actionLabel={t('health.visits.emptyAction')} onAction={() => setUnwell(true)} />
          )}
          <PrivacyLine />
        </section>
      </StateSwitch>

      <FeelUnwellSheet open={unwell} onClose={() => setUnwell(false)} />

      {opened && (
        <BottomSheet open onClose={() => setOpenId(null)} title={L(opened.reason)} subtitle={`${fmt.dateLong(opened.at)} · ${fmt.time(opened.at)}`}>
          <div className="space-y-4 pb-2">
            <div className="flex flex-wrap gap-1.5">
              <Badge tone={opened.outcome === 'home' ? 'warning' : 'success'} icon={opened.outcome === 'home' ? House : School}>
                {t(`health.visits.outcome.${opened.outcome}`)}
              </Badge>
              {opened.parentNotified && (
                <Badge tone="info" icon={BellRing}>
                  {t('health.visits.parentTold', { parent: guardian.name })}
                </Badge>
              )}
            </div>
            <div>
              <p className="text-micro font-semibold uppercase tracking-wide text-ink3">{t('health.visits.whatDone')}</p>
              <p className="auto-dir mt-1 text-body text-ink">{L(opened.done)}</p>
            </div>
            <ListGroup>
              <KeyValue label={t('health.visits.seenBy')} value={L(nurse.name)} />
              <KeyValue label={t('health.visits.timeIn')} value={<span className="tnum">{fmt.duration(opened.durationMin * 60)}</span>} />
              {opened.temperature != null && <KeyValue label={t('health.visits.temperature')} value={<span className="tnum">{t('health.visits.celsius', { n: opened.temperature.toFixed(1) })}</span>} />}
              <KeyValue label={t('health.visits.parentHow')} value={t(`health.visits.how.${opened.parentHow}`)} />
            </ListGroup>
          </div>
        </BottomSheet>
      )}
    </Screen>
  );
}
