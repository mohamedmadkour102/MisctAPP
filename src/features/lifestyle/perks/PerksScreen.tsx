import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bookmark, FlaskConical, GraduationCap, Lightbulb, Ticket, Trash2 } from 'lucide-react';
import {
  Badge,
  BottomSheet,
  Button,
  ChevronEnd,
  Chip,
  ChipRow,
  EmptyState,
  IconButton,
  IconTile,
  ListGroup,
  ListRow,
  NavBar,
  Notice,
  Screen,
  SectionHeader,
  SelectField,
  SkeletonCards,
  StateSwitch,
  TextArea,
  TextField,
  TimerPill,
  useAction,
  useCountdown,
  useDisclosure,
  useScreenState,
} from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import { CATEGORY_META, CardSheet, StudentCard } from './card';
import { isNew, offerPath, removeSuggestion, suggestPartner, usePerks, usesThisMonth } from './store';
import { CATEGORIES, type Offer, type OfferUse, type PerkCategory } from './types';

type Filter = 'all' | 'saved' | PerkCategory;

/* ───────────── A code that is still running ───────────── */

function ActiveCode({ use, offer }: { use: OfferUse; offer: Offer }) {
  const t = useT();
  const L = useL();
  const navigate = useNavigate();
  const left = useCountdown(new Date(use.expiresMs).toISOString());
  if (!left) return null;
  return (
    <button type="button" onClick={() => navigate(offerPath(offer.id), { state: { showCode: true } })} className="press flex min-h-[56px] w-full items-center gap-3 rounded-card bg-tint-orange px-3.5 py-2.5 text-start text-orange-ink">
      <Ticket size={20} className="shrink-0" aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="block text-caption font-bold">{t('perks.code.activeTitle')}</span>
        <span className="auto-dir block truncate text-caption opacity-90">{L(offer.partner)}</span>
      </span>
      <TimerPill seconds={left} />
      <ChevronEnd className="text-orange-ink" />
    </button>
  );
}

/* ───────────── An offer in the list ───────────── */

function OfferRow({ offer, fresh, saved, used }: { offer: Offer; fresh: boolean; saved: boolean; used: number }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const meta = CATEGORY_META[offer.category];
  return (
    <button type="button" onClick={() => navigate(offerPath(offer.id))} className="press flex w-full items-center gap-3 px-4 py-3 text-start active:bg-sunken">
      <span className="self-start">
        <IconTile icon={meta.icon} tone={meta.tone} size={44} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="auto-dir min-w-0 truncate text-caption font-medium text-ink3">{L(offer.partner)}</span>
          {fresh && <Badge tone="brand">{t('perks.new')}</Badge>}
        </span>
        <span className="auto-dir mt-0.5 line-clamp-2 text-body font-semibold text-ink">{L(offer.title)}</span>
        <span className="tnum mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-micro text-ink3">
          <span>{t('perks.until', { date: fmt.day(offer.validUntil) })}</span>
          {used > 0 && <span className="font-semibold text-ink2">· {t('perks.usedOf', { used, limit: offer.monthlyLimit })}</span>}
        </span>
      </span>
      {saved && <Bookmark size={16} className="shrink-0 text-orange" fill="currentColor" aria-label={t('perks.saved')} />}
      <ChevronEnd className="shrink-0" />
    </button>
  );
}

/* ───────────── Suggest a partner ───────────── */

function SuggestSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const [name, setName] = useState('');
  const [category, setCategory] = useState<PerkCategory>('food');
  const [note, setNote] = useState('');
  const [tried, setTried] = useState(false);
  const valid = name.trim().length >= 2;
  const send = useAction(() => suggestPartner({ name, category, note }), { success: t('perks.suggest.sent') });

  const submit = async () => {
    setTried(true);
    if (!valid) return;
    await send.run();
    setName('');
    setNote('');
    setTried(false);
    onClose();
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={t('perks.suggest.title')}
      subtitle={t('perks.suggest.subtitle')}
      footer={
        <Button block loading={send.pending} onClick={submit}>
          {t('perks.suggest.send')}
        </Button>
      }
    >
      <div className="space-y-4 pb-2">
        <TextField label={t('perks.suggest.name')} placeholder={t('perks.suggest.namePlaceholder')} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} error={tried && !valid ? t('perks.suggest.nameError') : undefined} className="auto-dir" />
        <SelectField label={t('perks.suggest.category')} value={category} onChange={(e) => setCategory(e.target.value as PerkCategory)} options={CATEGORIES.map((c) => ({ value: c, label: t(`perks.category.${c}`) }))} />
        <TextArea label={t('perks.suggest.note')} optional={t('common.optional')} placeholder={t('perks.suggest.notePlaceholder')} value={note} maxLength={240} rows={3} onChange={(e) => setNote(e.target.value)} />
      </div>
    </BottomSheet>
  );
}

/* ───────────── Screen ───────────── */

export function PerksScreen() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const perks = usePerks();
  const screen = useScreenState('life.perks.root');
  const card = useDisclosure();
  const suggest = useDisclosure();
  const [filter, setFilter] = useState<Filter>('all');

  const { offers, seen, saved, uses, suggestions } = perks;
  const shown = useMemo(() => offers.filter((o) => (filter === 'all' ? true : filter === 'saved' ? saved.includes(o.id) : o.category === filter)), [offers, saved, filter]);
  const newCount = offers.filter((o) => isNew(seen, o)).length;
  const running = uses.filter((u) => u.expiresMs > Date.now());
  const recent = uses.slice(0, 3);
  const offerOf = (id: string) => offers.find((o) => o.id === id);

  return (
    <Screen bar={<NavBar title={t('perks.title')} fallback="/lifestyle" />}>
      <StateSwitch {...screen} skeleton={<SkeletonCards count={3} />}>
        <section className="space-y-3">
          <StudentCard onOpen={card.show} />
          <p className="flex items-start gap-2 px-1 text-caption text-ink2">
            <GraduationCap size={16} className="mt-0.5 shrink-0 text-ink3" aria-hidden />
            <span>{t('perks.card.staysWithYou')}</span>
          </p>
        </section>

        {running.length > 0 && (
          <section className="space-y-2">
            {running.map((u) => {
              const offer = offerOf(u.offerId);
              return offer ? <ActiveCode key={u.id} use={u} offer={offer} /> : null;
            })}
          </section>
        )}

        <section className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <SectionHeader title={t('perks.offers.title')} count={offers.length} />
            <Badge tone="info" icon={FlaskConical}>
              {t('perks.pilot.badge')}
            </Badge>
          </div>
          <p className="text-caption text-ink3">{newCount > 0 ? t('perks.offers.hintNew', { count: newCount }) : t('perks.offers.hint')}</p>
          <ChipRow>
            <Chip selected={filter === 'all'} onClick={() => setFilter('all')}>
              {t('common.all')}
            </Chip>
            <Chip selected={filter === 'saved'} onClick={() => setFilter('saved')} icon={Bookmark} count={saved.length || undefined}>
              {t('perks.saved')}
            </Chip>
            {CATEGORIES.map((c) => (
              <Chip key={c} selected={filter === c} onClick={() => setFilter(c)} icon={CATEGORY_META[c].icon}>
                {t(`perks.category.${c}`)}
              </Chip>
            ))}
          </ChipRow>
          {shown.length > 0 ? (
            <ListGroup>
              {shown.map((o) => (
                <OfferRow key={o.id} offer={o} fresh={isNew(seen, o)} saved={saved.includes(o.id)} used={usesThisMonth(uses, o.id)} />
              ))}
            </ListGroup>
          ) : (
            <EmptyState
              icon={filter === 'saved' ? Bookmark : Ticket}
              title={t(filter === 'saved' ? 'perks.offers.emptySavedTitle' : 'perks.offers.emptyTitle')}
              body={t(filter === 'saved' ? 'perks.offers.emptySavedBody' : 'perks.offers.emptyBody')}
              actionLabel={t('perks.offers.showAll')}
              onAction={() => setFilter('all')}
            />
          )}
        </section>

        {recent.length > 0 && (
          <section className="space-y-3">
            <SectionHeader title={t('perks.recent.title')} />
            <ListGroup>
              {recent.map((u) => {
                const offer = offerOf(u.offerId);
                if (!offer) return null;
                return (
                  <ListRow
                    key={u.id}
                    leading={<IconTile icon={CATEGORY_META[offer.category].icon} tone="slate" />}
                    title={L(offer.partner)}
                    subtitle={L(offer.title)}
                    meta={fmt.rel(u.at)}
                    onClick={() => navigate(offerPath(offer.id))}
                    chevron
                  />
                );
              })}
            </ListGroup>
          </section>
        )}

        <section className="space-y-3">
          <SectionHeader title={t('perks.suggest.section')} />
          <ListGroup>
            <ListRow leading={<IconTile icon={Lightbulb} tone="amber" />} title={t('perks.suggest.title')} subtitle={t('perks.suggest.rowHint')} chevron onClick={suggest.show} />
            {suggestions.map((s) => (
              <div key={s.id} className="flex min-h-[56px] items-center gap-3 py-1.5 ps-4 pe-1.5">
                <span className="min-w-0 flex-1">
                  <span className="auto-dir block truncate text-body font-medium text-ink">{s.name}</span>
                  <span className="block truncate text-caption text-ink3">
                    {t(`perks.category.${s.category}`)} · {t('perks.suggest.sentWhen', { when: fmt.rel(s.at) })}
                  </span>
                </span>
                <IconButton icon={Trash2} label={t('perks.suggest.remove')} size={18} onClick={() => removeSuggestion(s.id)} />
              </div>
            ))}
          </ListGroup>
        </section>

        <Notice tone="info" icon={FlaskConical} title={t('perks.pilot.title')}>
          {t('perks.pilot.body')}
        </Notice>
      </StateSwitch>

      <CardSheet open={card.open} onClose={card.hide} />
      <SuggestSheet open={suggest.open} onClose={suggest.hide} />
    </Screen>
  );
}
