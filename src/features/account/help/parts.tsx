import { BookOpen, ClipboardCheck, HelpCircle, UserRound, Video, Wrench, type LucideIcon } from 'lucide-react';
import { Badge, type BadgeTone } from '@/components';
import { useT } from '@/i18n';
import type { Ticket, TicketCategory } from '@/data/types';

export const CATEGORIES: TicketCategory[] = ['account', 'courses', 'live', 'assessments', 'technical', 'other'];

export const categoryIcon: Record<TicketCategory, LucideIcon> = {
  account: UserRound,
  courses: BookOpen,
  live: Video,
  assessments: ClipboardCheck,
  technical: Wrench,
  other: HelpCircle,
};

const statusTone: Record<Ticket['status'], BadgeTone> = { open: 'info', answered: 'brand', closed: 'neutral' };

export function TicketStatusBadge({ status }: { status: Ticket['status'] }) {
  const t = useT();
  return (
    <Badge tone={statusTone[status]} dot={status !== 'closed'}>
      {t(`account.tickets.status.${status}`)}
    </Badge>
  );
}
