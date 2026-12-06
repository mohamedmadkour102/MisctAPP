/**
 * Support tickets — the write side of the help centre (blueprint M8: POST /learner/help/tickets).
 * A simulated agent answers a few seconds after the learner writes, so the conversation is alive in a demo.
 */
import { create } from 'zustand';
import { translate } from '@/i18n';
import type { FileRef, ID, LText, TicketCategory } from '@/data/types';
import { uid } from '@/lib/ids';
import { addNotification } from '@/state/actions';
import { getDb, mutate } from '@/state/db';

const REPLY_DELAY = 4200;
const FOLLOW_UPS = 4;

const lt = (key: string, params?: Record<string, string | number>): LText => ({ en: translate('en', key, params), ar: translate('ar', key, params) });
const nowIso = () => new Date().toISOString();

/** Tickets for which the simulated agent is "typing". Not persisted: a reload simply drops the pending reply. */
export const usePendingReplies = create<{ ids: ID[] }>(() => ({ ids: [] }));
const timers = new Map<ID, number>();

const isViewing = (ticketId: ID) => `${window.location.hash}${window.location.pathname}`.includes(`/account/help/tickets/${ticketId}`);

function scheduleReply(ticketId: ID) {
  window.clearTimeout(timers.get(ticketId));
  usePendingReplies.setState((s) => ({ ids: s.ids.includes(ticketId) ? s.ids : [...s.ids, ticketId] }));
  timers.set(
    ticketId,
    window.setTimeout(() => {
      timers.delete(ticketId);
      usePendingReplies.setState((s) => ({ ids: s.ids.filter((x) => x !== ticketId) }));
      mutate(
        (d) => {
          const ticket = d.tickets.find((x) => x.id === ticketId);
          if (!ticket || ticket.status === 'closed') return;
          const answered = ticket.messages.filter((m) => m.from === 'support').length;
          const body = answered === 0 ? lt(`account.support.first.${ticket.category}`, { number: ticket.number }) : lt(`account.support.followUps.${answered % FOLLOW_UPS}`);
          const at = nowIso();
          ticket.messages.push({ id: uid('tm'), from: 'support', body, at });
          ticket.status = 'answered';
          ticket.updatedAt = at;
          if (!isViewing(ticketId)) {
            addNotification(d, { type: 'system', title: lt('account.support.notifTitle', { number: ticket.number }), body, link: `/account/help/tickets/${ticketId}` });
          }
        },
        { sync: false },
      );
    }, REPLY_DELAY),
  );
}

function ticketNumber(): string {
  const taken = new Set(getDb().tickets.map((x) => x.number));
  for (;;) {
    const n = `SUP-${String(10000 + Math.floor(Math.random() * 90000))}`;
    if (!taken.has(n)) return n;
  }
}

export function createTicket(input: { category: TicketCategory; subject: string; body: string; attachments: FileRef[] }): ID {
  const id = uid('tk');
  const at = nowIso();
  const number = ticketNumber();
  mutate(
    (d) => {
      d.tickets.unshift({
        id,
        number,
        subject: input.subject.trim(),
        category: input.category,
        status: 'open',
        createdAt: at,
        updatedAt: at,
        messages: [{ id: uid('tm'), from: 'me', body: input.body.trim(), at, attachments: input.attachments.length ? input.attachments : undefined }],
      });
    },
    { sync: false },
  );
  scheduleReply(id);
  return id;
}

export function sendTicketMessage(ticketId: ID, body: string, attachments: FileRef[] = []) {
  mutate(
    (d) => {
      const ticket = d.tickets.find((x) => x.id === ticketId);
      if (!ticket || ticket.status === 'closed') return;
      const at = nowIso();
      ticket.messages.push({ id: uid('tm'), from: 'me', body: body.trim(), at, attachments: attachments.length ? attachments : undefined });
      ticket.status = 'open';
      ticket.updatedAt = at;
    },
    { sync: false },
  );
  scheduleReply(ticketId);
}

export function closeTicket(ticketId: ID) {
  window.clearTimeout(timers.get(ticketId));
  timers.delete(ticketId);
  usePendingReplies.setState((s) => ({ ids: s.ids.filter((x) => x !== ticketId) }));
  mutate(
    (d) => {
      const ticket = d.tickets.find((x) => x.id === ticketId);
      if (!ticket) return;
      ticket.status = 'closed';
      ticket.updatedAt = nowIso();
    },
    { sync: false },
  );
}

export function reopenTicket(ticketId: ID) {
  mutate(
    (d) => {
      const ticket = d.tickets.find((x) => x.id === ticketId);
      if (!ticket) return;
      const last = ticket.messages[ticket.messages.length - 1];
      ticket.status = last?.from === 'support' ? 'answered' : 'open';
      ticket.updatedAt = nowIso();
    },
    { sync: false },
  );
}
