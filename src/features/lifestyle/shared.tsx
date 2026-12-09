import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Clock, Hourglass, UserRoundCheck, XCircle } from 'lucide-react';
import { Badge, Button, ChevronEnd, Notice, cn } from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import { useDb } from '@/state/db';
import { cancelParentRequest, type ParentRequest, type ParentRequestStatus } from './parent';

/** Who answers for the learner in the parent portal. */
export function useGuardian(): { name: string; relation: string; linked: boolean } {
  const L = useL();
  const guardian = useDb((s) => s.learner.guardian);
  return { name: L(guardian.name), relation: L(guardian.relation), linked: guardian.linked };
}

/**
 * The quiet line every Lifestyle screen ends (or starts) with: this is shared with your parent.
 * `what` says what exactly, in the section's own words ("Your father sees your bus live…").
 */
export function ParentStrip({ what, className }: { what?: string; className?: string }) {
  const t = useT();
  const navigate = useNavigate();
  const guardian = useGuardian();
  return (
    <button type="button" onClick={() => navigate('/lifestyle/parent')} className={cn('press flex min-h-[48px] w-full items-center gap-3 rounded-card bg-tint-slate px-3.5 py-2.5 text-start active:bg-sunken', className)}>
      <UserRoundCheck size={18} className="shrink-0 text-ink2" aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="block text-caption font-semibold text-ink">{guardian.linked ? t('lifestyle.parent.sharedWith', { name: guardian.name }) : t('lifestyle.parent.notLinked')}</span>
        {what && <span className="mt-0.5 block text-micro text-ink3">{what}</span>}
      </span>
      <ChevronEnd size={16} />
    </button>
  );
}

const statusTone: Record<ParentRequestStatus, 'warning' | 'success' | 'danger' | 'neutral'> = { pending: 'warning', approved: 'success', declined: 'danger', cancelled: 'neutral' };
const statusIcon = { pending: Hourglass, approved: CheckCircle2, declined: XCircle, cancelled: XCircle } as const;

export function ParentStatusBadge({ status }: { status: ParentRequestStatus }) {
  const t = useT();
  return (
    <Badge tone={statusTone[status]} icon={statusIcon[status]}>
      {t(`lifestyle.parent.status.${status}`)}
    </Badge>
  );
}

/**
 * Where a request to the parent stands, for the screen that sent it. Renders nothing without a
 * request. While it is waiting the learner can withdraw it.
 */
export function ParentRequestNote({ request, canCancel = true }: { request?: ParentRequest; canCancel?: boolean }) {
  const t = useT();
  const fmt = useFmt();
  const guardian = useGuardian();
  if (!request || request.status === 'cancelled') return null;
  if (request.status === 'pending') {
    return (
      <Notice
        tone="warning"
        icon={Clock}
        title={t('lifestyle.parent.note.pendingTitle', { name: guardian.name })}
        action={
          canCancel ? (
            <Button size="sm" variant="ghost" onClick={() => cancelParentRequest(request.id)}>
              {t('lifestyle.parent.note.withdraw')}
            </Button>
          ) : undefined
        }
      >
        {t('lifestyle.parent.note.pendingBody', { when: fmt.rel(request.createdAt) })}
      </Notice>
    );
  }
  const approved = request.status === 'approved';
  return (
    <Notice tone={approved ? 'success' : 'danger'} icon={approved ? CheckCircle2 : XCircle} title={t(approved ? 'lifestyle.parent.note.approvedTitle' : 'lifestyle.parent.note.declinedTitle', { name: guardian.name })}>
      {request.decidedAt ? fmt.when(request.decidedAt) : null}
    </Notice>
  );
}
