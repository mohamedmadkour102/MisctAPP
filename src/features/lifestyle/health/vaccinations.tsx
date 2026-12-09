import { useState } from 'react';
import { CheckCircle2, Clock, MapPin, Syringe } from 'lucide-react';
import { Badge, BottomSheet, Card, ChevronEnd, IconTile, KeyValue, ListGroup, NavBar, Notice, ProgressBar, Screen, SectionHeader, Skeleton, SkeletonList, StateSwitch, useScreenState } from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import { useGuardian } from '../shared';
import { VaccineConsent } from './due';
import { PrivacyLine } from './shared';
import { useHealth } from './store';
import type { Vaccine } from './types';

function DueVaccine({ vaccine }: { vaccine: Vaccine }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const guardian = useGuardian();
  const booked = vaccine.status === 'booked';
  return (
    <Card className="space-y-3.5">
      <div className="flex items-start gap-3">
        <IconTile icon={Syringe} tone="red" size={44} />
        <div className="min-w-0 flex-1">
          <h3 className="auto-dir text-heading font-bold text-ink">{L(vaccine.name)}</h3>
          <p className="auto-dir mt-0.5 text-caption text-ink3">{L(vaccine.dose)}</p>
        </div>
        <Badge tone={booked ? 'success' : 'warning'}>{t(booked ? 'health.due.booked' : 'health.due.vaccineDue')}</Badge>
      </div>
      <div className="space-y-1.5 text-caption text-ink2">
        {vaccine.dueAt && (
          <p className="flex items-center gap-2.5">
            <Clock size={16} className="shrink-0 text-ink3" aria-hidden />
            <span className="tnum font-semibold text-ink">{booked ? fmt.when(vaccine.dueAt) : fmt.when(vaccine.dueAt, false)}</span>
          </p>
        )}
        <p className="flex items-center gap-2.5">
          <MapPin size={16} className="shrink-0 text-ink3" aria-hidden />
          <span className="min-w-0 flex-1">{L(vaccine.place)}</span>
        </p>
      </div>
      <p className="text-caption text-ink3">{t(booked ? 'health.due.vaccineBookedBody' : 'health.due.vaccineBody', { parent: guardian.name })}</p>
      <VaccineConsent vaccine={vaccine} />
    </Card>
  );
}

function VaccinesSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-44 w-full rounded-card" />
      <SkeletonList rows={5} avatar={false} />
    </div>
  );
}

export function VaccinationsScreen() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const screen = useScreenState('life.health.vaccinations');
  const vaccines = useHealth((s) => s.vaccines);
  const nurse = useHealth((s) => s.nurse);
  const [openId, setOpenId] = useState<string | null>(null);

  const due = vaccines.filter((v) => v.status !== 'done');
  const done = vaccines.filter((v) => v.status === 'done').sort((a, b) => ((a.doneAt ?? '') < (b.doneAt ?? '') ? 1 : -1));
  const opened = done.find((v) => v.id === openId);

  return (
    <Screen bar={<NavBar title={t('health.vaccines.title')} fallback="/lifestyle/health" />}>
      <StateSwitch {...screen} skeleton={<VaccinesSkeleton />}>
        <section>
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <p className="tnum text-body font-semibold text-ink">{t('health.vaccines.progress', { done: done.length, total: vaccines.length })}</p>
            {due.length === 0 && (
              <Badge tone="success" icon={CheckCircle2}>
                {t('health.vaccines.upToDate')}
              </Badge>
            )}
          </div>
          <ProgressBar value={(done.length / Math.max(1, vaccines.length)) * 100} tone="success" thick label={t('health.vaccines.title')} />
        </section>

        <section className="space-y-3">
          <SectionHeader title={t('health.vaccines.due')} count={due.length} />
          {due.length ? (
            due.map((v) => <DueVaccine key={v.id} vaccine={v} />)
          ) : (
            <Notice tone="success" icon={CheckCircle2} title={t('health.vaccines.noneDueTitle')}>
              {t('health.vaccines.noneDueBody')}
            </Notice>
          )}
        </section>

        <section className="space-y-3">
          <SectionHeader title={t('health.vaccines.onRecord')} count={done.length} />
          <ListGroup>
            {done.map((v) => (
              <button key={v.id} type="button" onClick={() => setOpenId(v.id)} className="press flex min-h-[60px] w-full items-center gap-3 px-4 py-3 text-start active:bg-sunken">
                <CheckCircle2 size={20} className="shrink-0 text-success" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="auto-dir block truncate text-body font-medium text-ink">{L(v.name)}</span>
                  <span className="auto-dir tnum mt-0.5 block truncate text-caption text-ink3">
                    {L(v.dose)}
                    {v.doneAt ? ` · ${fmt.dateLong(v.doneAt)}` : ''}
                  </span>
                </span>
                <ChevronEnd />
              </button>
            ))}
          </ListGroup>
          <PrivacyLine />
        </section>
      </StateSwitch>

      {opened && (
        <BottomSheet open onClose={() => setOpenId(null)} title={L(opened.name)} subtitle={t('health.vaccines.onRecord')}>
          <ListGroup className="mb-2">
            <KeyValue label={t('health.vaccines.protects')} value={L(opened.protects)} />
            <KeyValue label={t('health.vaccines.dose')} value={L(opened.dose)} />
            {opened.doneAt && <KeyValue label={t('health.vaccines.givenOn')} value={<span className="tnum">{fmt.dateLong(opened.doneAt)}</span>} />}
            <KeyValue label={t('health.vaccines.givenAt')} value={L(opened.place)} />
            <KeyValue label={t('health.vaccines.recordedBy')} value={L(nurse.name)} />
          </ListGroup>
        </BottomSheet>
      )}
    </Screen>
  );
}
