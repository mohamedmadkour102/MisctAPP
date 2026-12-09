import { useState } from 'react';
import { CalendarCheck, CheckCircle2, Clock, Eye, MapPin, Stethoscope, Syringe, type LucideIcon } from 'lucide-react';
import { Badge, Button, Card, Dialog, IconTile, toast, useAction } from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import { useParentRequestFor } from '../parent';
import { ParentRequestNote, useGuardian } from '../shared';
import { cancelAppointment, requestVaccineConsent, useHealth, type DueItem } from './store';
import type { Vaccine } from './types';

/**
 * Consent for a vaccine given at school: asked from the parent, shown while it waits, and settled
 * when the parent answers. Withdrawing the request brings the button back.
 */
export function VaccineConsent({ vaccine }: { vaccine: Vaccine }) {
  const t = useT();
  const guardian = useGuardian();
  const request = useParentRequestFor('health', vaccine.id, 'vaccineConsent');
  const ask = useAction(() => requestVaccineConsent(vaccine.id));

  if (vaccine.status === 'booked') {
    return (
      <p className="flex items-center gap-2 text-caption font-semibold text-success-ink">
        <CheckCircle2 size={16} className="shrink-0" aria-hidden />
        {t('health.vaccines.consentGiven', { parent: guardian.name })}
      </p>
    );
  }
  if (vaccine.status !== 'due') return null;
  if (request && (request.status === 'pending' || request.status === 'declined')) {
    return (
      <div className="space-y-3">
        <ParentRequestNote request={request} />
        {request.status === 'declined' && (
          <Button variant="outline" block loading={ask.pending} onClick={() => ask.run()}>
            {t('health.vaccines.askAgain')}
          </Button>
        )}
      </div>
    );
  }
  return (
    <Button
      block
      loading={ask.pending}
      onClick={async () => {
        await ask.run();
        toast(t('health.vaccines.asked', { parent: guardian.name }), { tone: 'success' });
      }}
    >
      {t('health.vaccines.askConsent', { parent: guardian.name })}
    </Button>
  );
}

const dueIcon: Record<DueItem['kind'], LucideIcon> = { appointment: Stethoscope, vaccine: Syringe, screening: Eye };
const dueTone = { appointment: 'cyan', vaccine: 'red', screening: 'blue' } as const;

/** The next thing due in the record, with the one action it needs. */
export function DueCard({ item }: { item: DueItem }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const guardian = useGuardian();
  const vaccine = useHealth((s) => (item.kind === 'vaccine' ? s.vaccines.find((v) => v.id === item.id) : undefined));
  const appointment = useHealth((s) => (item.kind === 'appointment' ? s.appointments.find((a) => a.id === item.id) : undefined));
  const [confirm, setConfirm] = useState(false);
  const cancel = useAction(() => cancelAppointment(item.id), { success: t('health.visits.cancelled', { parent: guardian.name }) });
  const exact = item.kind === 'appointment' || vaccine?.status === 'booked';

  return (
    <Card as="section" className="space-y-3.5">
      <div className="flex items-start gap-3">
        <IconTile icon={dueIcon[item.kind]} tone={dueTone[item.kind]} size={44} />
        <div className="min-w-0 flex-1">
          <h2 className="auto-dir text-heading font-bold text-ink">{L(item.title)}</h2>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            {item.kind === 'vaccine' && <Badge tone={item.needsConsent ? 'warning' : 'success'} icon={item.needsConsent ? Clock : CalendarCheck}>{t(item.needsConsent ? 'health.due.vaccineDue' : 'health.due.booked')}</Badge>}
            {item.kind === 'appointment' && <Badge tone="info" icon={CalendarCheck}>{t(item.mine ? 'health.due.bookedByYou' : 'health.due.bySchool')}</Badge>}
            {item.kind === 'screening' && <Badge tone="neutral">{t('health.due.screening')}</Badge>}
          </div>
        </div>
      </div>

      <div className="space-y-1.5 text-caption text-ink2">
        <p className="flex items-center gap-2.5">
          <Clock size={16} className="shrink-0 text-ink3" aria-hidden />
          <span className="tnum font-semibold text-ink">{exact ? fmt.when(item.at) : fmt.when(item.at, false)}</span>
        </p>
        <p className="flex items-center gap-2.5">
          <MapPin size={16} className="shrink-0 text-ink3" aria-hidden />
          <span className="min-w-0 flex-1">{L(item.place)}</span>
        </p>
      </div>

      {item.kind === 'vaccine' && vaccine && (
        <>
          <p className="text-caption text-ink3">{t(vaccine.status === 'booked' ? 'health.due.vaccineBookedBody' : 'health.due.vaccineBody', { parent: guardian.name })}</p>
          <VaccineConsent vaccine={vaccine} />
        </>
      )}
      {item.kind === 'screening' && <p className="text-caption text-ink3">{t('health.due.screeningBody')}</p>}
      {item.kind === 'appointment' && appointment && (
        <>
          <p className="text-caption text-ink3">
            {appointment.symptom ? `${t(`health.symptom.${appointment.symptom}`)} · ` : ''}
            {t(item.mine ? 'health.due.appointmentBody' : 'health.due.schoolBody', { parent: guardian.name })}
          </p>
          {appointment.note && <p className="auto-dir rounded-ctl bg-sunken px-3 py-2 text-caption text-ink2">{appointment.note}</p>}
          {item.mine && (
            <Button variant="outline" size="sm" onClick={() => setConfirm(true)}>
              {t('health.visits.cancel')}
            </Button>
          )}
        </>
      )}

      <Dialog
        open={confirm}
        onClose={() => setConfirm(false)}
        tone="danger"
        icon={Stethoscope}
        title={t('health.visits.cancelTitle')}
        body={t('health.visits.cancelBody', { parent: guardian.name })}
        confirmLabel={t('health.visits.cancelConfirm')}
        cancelLabel={t('health.visits.keep')}
        loading={cancel.pending}
        onConfirm={async () => {
          await cancel.run();
          setConfirm(false);
        }}
      />
    </Card>
  );
}
