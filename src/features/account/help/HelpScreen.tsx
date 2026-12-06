import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, Clock, Copy, Mail, MessageSquarePlus, Phone, SearchX, Ticket } from 'lucide-react';
import { Badge, Chip, ChipRow, EmptyState, IconTile, ListGroup, ListRow, NavBar, Screen, SearchField, SectionHeader, SkeletonList, StateSwitch, cn, useScreenState } from '@/components';
import { useL, useT } from '@/i18n';
import type { FaqItem, TicketCategory } from '@/data/types';
import { useDb } from '@/state/db';
import { Group, Ltr, useCopy } from '../shared';
import { CATEGORIES, categoryIcon } from './parts';

function FaqRow({ item, open, onToggle }: { item: FaqItem; open: boolean; onToggle: () => void }) {
  const t = useT();
  const L = useL();
  return (
    <div>
      <button type="button" aria-expanded={open} aria-controls={`faq-${item.id}`} onClick={onToggle} className="press flex min-h-[56px] w-full items-center gap-3 px-4 py-3 text-start active:bg-sunken">
        <span className={cn('min-w-0 flex-1 text-body text-ink', open ? 'font-semibold' : 'font-medium')}>{L(item.q)}</span>
        <ChevronDown size={18} className={cn('text-ink3 transition-transform duration-200', open && 'rotate-180')} aria-hidden />
      </button>
      {open && (
        <div id={`faq-${item.id}`} className="animate-fade-in px-4 pb-4">
          <p className="whitespace-pre-line text-body text-ink2">{L(item.a)}</p>
          <p className="mt-2 text-micro font-semibold uppercase tracking-wide text-ink3">{t(`account.help.categories.${item.category}`)}</p>
        </div>
      )}
    </div>
  );
}

export function HelpScreen() {
  const t = useT();
  const L = useL();
  const navigate = useNavigate();
  const copy = useCopy();
  const screen = useScreenState('account.help');

  const faq = useDb((s) => s.faq);
  const openTickets = useDb((s) => s.tickets.reduce((n, x) => n + (x.status === 'closed' ? 0 : 1), 0));
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<TicketCategory | 'all'>('all');
  const [openId, setOpenId] = useState<string | null>(null);

  const counts = useMemo(() => {
    const map = new Map<TicketCategory, number>();
    faq.forEach((f) => map.set(f.category, (map.get(f.category) ?? 0) + 1));
    return map;
  }, [faq]);

  const q = query.trim().toLowerCase();
  const results = faq.filter((f) => (category === 'all' || f.category === category) && (!q || L(f.q).toLowerCase().includes(q) || L(f.a).toLowerCase().includes(q)));
  const newTicket = () => navigate(category === 'all' ? '/account/help/tickets/new' : `/account/help/tickets/new?category=${category}`);

  const phone = t('account.help.helpline.phoneValue');
  const email = t('account.help.helpline.emailValue');

  return (
    <Screen bar={<NavBar title={t('account.help.title')} fallback="/account" />}>
      <StateSwitch {...screen} skeleton={<SkeletonList rows={6} avatar={false} />}>
        <div className="space-y-2">
          <SearchField value={query} onChange={setQuery} placeholder={t('account.help.search')} />
          <ChipRow>
            <Chip selected={category === 'all'} onClick={() => setCategory('all')} count={faq.length}>
              {t('common.all')}
            </Chip>
            {CATEGORIES.filter((c) => counts.has(c)).map((c) => (
              <Chip key={c} icon={categoryIcon[c]} selected={category === c} onClick={() => setCategory(c)} count={counts.get(c)}>
                {t(`account.help.categories.${c}`)}
              </Chip>
            ))}
          </ChipRow>
        </div>

        <section className="space-y-2">
          <SectionHeader title={q ? t('account.help.results') : t('account.help.faq')} count={results.length} />
          {results.length ? (
            <ListGroup>
              {results.map((f) => (
                <FaqRow key={f.id} item={f} open={openId === f.id} onToggle={() => setOpenId((id) => (id === f.id ? null : f.id))} />
              ))}
            </ListGroup>
          ) : (
            <EmptyState
              icon={SearchX}
              title={t(faq.length ? 'account.help.noResults' : 'account.help.noFaq')}
              body={t('account.help.noResultsBody')}
              actionLabel={t('account.help.newTicket')}
              onAction={newTicket}
            />
          )}
        </section>

        <Group title={t('account.help.stillNeedHelp')} footnote={t('account.help.responseTime')}>
          <ListRow leading={<IconTile icon={MessageSquarePlus} tone="orange" size={36} />} title={t('account.help.newTicket')} subtitle={t('account.help.newTicketHint')} chevron onClick={newTicket} />
          <ListRow
            leading={<IconTile icon={Ticket} tone="slate" size={36} />}
            title={t('account.help.myTickets')}
            trailing={openTickets ? <Badge tone="brand">{t('account.home.openCount', { n: openTickets })}</Badge> : undefined}
            chevron
            onClick={() => navigate('/account/help/tickets')}
          />
        </Group>

        <Group title={t('account.help.helpline.title')} footnote={t('account.help.helpline.note')}>
          <ListRow
            leading={<IconTile icon={Phone} tone="green" size={36} />}
            title={<Ltr>{phone}</Ltr>}
            subtitle={t('account.help.helpline.phone')}
            trailing={<Copy size={18} className="text-ink4" aria-hidden />}
            onClick={() => copy(phone, t('account.help.helpline.phoneCopied'))}
          />
          <ListRow
            leading={<IconTile icon={Mail} tone="cyan" size={36} />}
            title={<Ltr>{email}</Ltr>}
            subtitle={t('account.help.helpline.email')}
            trailing={<Copy size={18} className="text-ink4" aria-hidden />}
            onClick={() => copy(email, t('account.help.helpline.emailCopied'))}
          />
          <ListRow leading={<IconTile icon={Clock} tone="slate" size={36} />} title={t('account.help.helpline.hoursValue')} titleClassName="whitespace-normal" subtitle={t('account.help.helpline.hours')} />
        </Group>
      </StateSwitch>
    </Screen>
  );
}
