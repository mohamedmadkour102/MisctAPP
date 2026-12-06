import { useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, RotateCcw, Ticket as TicketIcon } from 'lucide-react';
import { Button, ChatBubble, ChatComposer, Dialog, EmptyState, NavBar, Screen, SkeletonList, StateSwitch, StickyFooter, toast, useAction, useDisclosure, useScreenState } from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import type { FileRef } from '@/data/types';
import { useDb } from '@/state/db';
import { useDemo } from '@/state/demo';
import { Ltr } from '../shared';
import { TicketStatusBadge } from './parts';
import { closeTicket, reopenTicket, sendTicketMessage, usePendingReplies } from './support';

export function TicketScreen() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const { id = '' } = useParams();
  const screen = useScreenState('account.ticket');
  const ticket = useDb((s) => s.tickets.find((x) => x.id === id));
  const typing = usePendingReplies((s) => s.ids.includes(id));
  const resolve = useDisclosure();
  const end = useRef<HTMLDivElement>(null);

  const count = ticket?.messages.length ?? 0;
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' });
  }, [count, typing, screen.state]);

  const close = useAction(
    () => {
      closeTicket(id);
      resolve.hide();
      return true;
    },
    { success: t('account.ticket.resolvedToast') },
  );
  const reopen = useAction(
    () => {
      reopenTicket(id);
      return true;
    },
    { success: t('account.ticket.reopenedToast') },
  );

  if (!ticket) {
    return (
      <Screen bar={<NavBar title={t('account.ticket.title')} fallback="/account/help/tickets" />}>
        <EmptyState icon={TicketIcon} title={t('account.ticket.missingTitle')} body={t('account.ticket.missingBody')} actionLabel={t('account.ticket.backToTickets')} onAction={() => navigate('/account/help/tickets', { replace: true })} />
      </Screen>
    );
  }

  const closed = ticket.status === 'closed';

  const onSend = (text: string, attachments: FileRef[]) => {
    const forced = useDemo.getState().forced;
    if (forced === 'offline') return toast(t('common.offlineAction'), { tone: 'offline' });
    if (forced === 'error') return toast(t('common.actionFailed'), { tone: 'danger' });
    sendTicketMessage(id, text, attachments);
  };

  return (
    <Screen
      padded={false}
      bar={<NavBar title={L(ticket.subject)} subtitle={`${t(`account.help.categories.${ticket.category}`)} · ${ticket.number}`} fallback="/account/help/tickets" />}
      footer={
        closed ? (
          <StickyFooter>
            <p className="mb-2.5 text-center text-caption text-ink3">{t('account.ticket.closedNote')}</p>
            <Button variant="outline" block icon={RotateCcw} loading={reopen.pending} onClick={() => reopen.run()}>
              {t('account.ticket.reopen')}
            </Button>
          </StickyFooter>
        ) : (
          <ChatComposer allowAttach onSend={onSend} placeholder={t('account.ticket.composer')} />
        )
      }
    >
      <StateSwitch
        {...screen}
        skeleton={
          <div className="p-4">
            <SkeletonList rows={4} avatar={false} />
          </div>
        }
      >
        <div className="border-b border-line bg-surface px-4 py-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <TicketStatusBadge status={ticket.status} />
            <span className="text-caption text-ink3">
              <Ltr>{ticket.number}</Ltr> · {t('account.ticket.opened', { when: fmt.when(ticket.createdAt, false) })}
            </span>
            {!closed && (
              <Button variant="outline" size="sm" icon={CheckCircle2} className="ms-auto" onClick={resolve.show}>
                {t('account.ticket.markResolved')}
              </Button>
            )}
          </div>
          <p className="mt-2 text-caption text-ink2">{t(`account.ticket.statusHint.${ticket.status}`)}</p>
        </div>

        <div className="space-y-3 px-4 py-4">
          {ticket.messages.map((m) => (
            <ChatBubble key={m.id} mine={m.from === 'me'} author={m.from === 'support' ? t('account.ticket.supportTeam') : undefined} time={fmt.when(m.at)} attachments={m.attachments}>
              {L(m.body)}
            </ChatBubble>
          ))}
          {typing && !closed && <ChatBubble typing author={t('account.ticket.supportTeam')} />}
          {closed && (
            <p className="flex items-center justify-center gap-1.5 pt-2 text-caption font-medium text-ink3">
              <CheckCircle2 size={14} aria-hidden />
              {t('account.ticket.closedOn', { when: fmt.when(ticket.updatedAt, false) })}
            </p>
          )}
          <div ref={end} />
        </div>
      </StateSwitch>

      <Dialog
        open={resolve.open}
        onClose={resolve.hide}
        icon={CheckCircle2}
        tone="success"
        title={t('account.ticket.resolveTitle')}
        body={t('account.ticket.resolveBody')}
        confirmLabel={t('account.ticket.resolveConfirm')}
        loading={close.pending}
        onConfirm={() => close.run()}
      />
    </Screen>
  );
}
