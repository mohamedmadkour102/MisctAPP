import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Ticket as TicketIcon } from 'lucide-react';
import { Button, ChevronEnd, Chip, ChipRow, EmptyState, IconTile, ListGroup, NavBar, Screen, SkeletonList, StateSwitch, StickyFooter, useScreenState } from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import type { Ticket } from '@/data/types';
import { useDb } from '@/state/db';
import { Ltr } from '../shared';
import { TicketStatusBadge, categoryIcon } from './parts';

type Filter = 'all' | 'active' | 'closed';
const FILTERS: Filter[] = ['all', 'active', 'closed'];

export function TicketsScreen() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const screen = useScreenState('account.tickets');
  const tickets = useDb((s) => s.tickets);
  const [filter, setFilter] = useState<Filter>('all');

  const sorted = useMemo(() => [...tickets].sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1)), [tickets]);
  const count = (f: Filter) => (f === 'all' ? tickets.length : tickets.filter((x) => (x.status === 'closed') === (f === 'closed')).length);
  const visible = sorted.filter((x) => filter === 'all' || (x.status === 'closed') === (filter === 'closed'));
  const create = () => navigate('/account/help/tickets/new');

  const preview = (ticket: Ticket) => {
    const last = ticket.messages[ticket.messages.length - 1];
    if (!last) return '';
    return `${t(last.from === 'me' ? 'account.tickets.youPrefix' : 'account.tickets.supportPrefix')} ${L(last.body)}`;
  };

  return (
    <Screen
      bar={<NavBar title={t('account.tickets.title')} fallback="/account/help" />}
      footer={
        tickets.length ? (
          <StickyFooter>
            <Button block icon={Plus} onClick={create}>
              {t('account.help.newTicket')}
            </Button>
          </StickyFooter>
        ) : undefined
      }
    >
      <StateSwitch {...screen} skeleton={<SkeletonList rows={4} />}>
        {tickets.length === 0 ? (
          <EmptyState icon={TicketIcon} title={t('account.tickets.emptyTitle')} body={t('account.tickets.emptyBody')} actionLabel={t('account.help.newTicket')} onAction={create} />
        ) : (
          <>
            <ChipRow>
              {FILTERS.map((f) => (
                <Chip key={f} selected={filter === f} onClick={() => setFilter(f)} count={count(f)}>
                  {t(`account.tickets.filters.${f}`)}
                </Chip>
              ))}
            </ChipRow>
            {visible.length ? (
              <ListGroup>
                {visible.map((ticket) => (
                  <button key={ticket.id} type="button" onClick={() => navigate(`/account/help/tickets/${ticket.id}`)} className="press flex w-full items-start gap-3 px-4 py-3 text-start active:bg-sunken">
                    <IconTile icon={categoryIcon[ticket.category]} tone={ticket.status === 'closed' ? 'slate' : 'cyan'} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-start gap-2">
                        <span className="auto-dir line-clamp-2 min-w-0 flex-1 text-body font-semibold text-ink">{L(ticket.subject)}</span>
                        <TicketStatusBadge status={ticket.status} />
                      </span>
                      <span className="auto-dir mt-1 line-clamp-1 text-caption text-ink2">{preview(ticket)}</span>
                      <span className="mt-1 block truncate text-micro text-ink3">
                        <Ltr>{ticket.number}</Ltr> · {t(`account.help.categories.${ticket.category}`)} · {fmt.rel(ticket.updatedAt)}
                      </span>
                    </span>
                    <ChevronEnd className="mt-3" />
                  </button>
                ))}
              </ListGroup>
            ) : (
              <EmptyState icon={TicketIcon} title={t('account.tickets.noneInFilter')} actionLabel={t('account.tickets.showAll')} onAction={() => setFilter('all')} />
            )}
          </>
        )}
      </StateSwitch>
    </Screen>
  );
}
