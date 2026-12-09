import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Bookmark, Check, Clock, MapPin, Ticket } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Badge,
  BottomSheet,
  Button,
  Dialog,
  EmptyState,
  IconButton,
  IconTile,
  ListGroup,
  ListRow,
  NavBar,
  Notice,
  Screen,
  SectionHeader,
  SkeletonDetail,
  StateSwitch,
  StickyFooter,
  TimerPill,
  toast,
  useAction,
  useCountdown,
  useDisclosure,
  useScreenState,
} from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import { CATEGORY_META, useCardIdentity } from './card';
import { CODE_MINUTES, activeUse, isNew, markSeen, redeemOffer, toggleSaved, usePerks, usesThisMonth } from './store';
import type { OfferUse } from './types';

/** The one-time code, as shown to the cashier. */
function CodePanel({ use, left }: { use: OfferUse; left: number }) {
  const t = useT();
  const id = useCardIdentity();
  const expired = left <= 0;
  return (
    <div className="flex flex-col items-center gap-4 pb-4 pt-2 text-center">
      <span className={expired ? 'rounded-card bg-white p-4 opacity-25' : 'rounded-card bg-white p-4'}>
        <QRCodeSVG value={`misct:perk:${use.code}:${id.studentId}`} size={176} level="M" title={t('perks.code.qrLabel')} />
      </span>
      <div>
        <p className="text-display font-bold tracking-[0.08em] text-ink">
          <bdi dir="ltr" className="tnum">
            {use.code}
          </bdi>
        </p>
        <div className="mt-2 flex justify-center">{expired ? <Badge tone="danger">{t('perks.code.expired')}</Badge> : <TimerPill seconds={left} />}</div>
      </div>
      <p className="max-w-[300px] text-caption text-ink3">{expired ? t('perks.code.expiredHint') : t('perks.code.hint', { n: CODE_MINUTES })}</p>
      <p className="auto-dir text-caption font-medium text-ink2">
        {id.name} ·{' '}
        <bdi dir="ltr" className="tnum">
          {id.studentId}
        </bdi>
      </p>
    </div>
  );
}

export function OfferScreen() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const location = useLocation();
  const { id = '' } = useParams();
  const offer = usePerks((s) => s.offers.find((o) => o.id === id));
  const uses = usePerks((s) => s.uses);
  const saved = usePerks((s) => s.saved.includes(id));
  const fresh = usePerks((s) => (offer ? isNew(s.seen, offer) : false));
  const screen = useScreenState('life.perks.offer');
  const confirm = useDisclosure();
  const codeSheet = useDisclosure((location.state as { showCode?: boolean } | null)?.showCode === true);

  // Keep the "new" mark for this visit, then count the offer as seen.
  const [wasNew] = useState(fresh);
  useEffect(() => {
    if (offer) markSeen(offer.id);
  }, [offer]);

  // The code the sheet shows: the running one, or the one that just ran out while it was open.
  const [shownUse, setShownUse] = useState<OfferUse | undefined>(() => activeUse(uses, id));
  const left = useCountdown(shownUse ? new Date(shownUse.expiresMs).toISOString() : undefined) ?? 0;
  const running = shownUse && left > 0 ? shownUse : undefined;

  const redeem = useAction(() => redeemOffer(id));
  const save = useAction(() => toggleSaved(id), { delay: 150, offlineOk: true });

  if (!offer) {
    return (
      <Screen bar={<NavBar title={t('perks.title')} fallback="/lifestyle/perks" />}>
        <EmptyState icon={Ticket} title={t('perks.offer.missingTitle')} body={t('perks.offer.missingBody')} actionLabel={t('perks.offer.backToOffers')} onAction={() => navigate('/lifestyle/perks', { replace: true })} />
      </Screen>
    );
  }

  const meta = CATEGORY_META[offer.category];
  const used = usesThisMonth(uses, offer.id);
  const remaining = Math.max(0, offer.monthlyLimit - used);
  const nextMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1);

  const onSave = async () => {
    const nowSaved = await save.run();
    if (nowSaved !== undefined) toast(t(nowSaved ? 'perks.offer.savedToast' : 'perks.offer.unsavedToast'));
  };
  const onRedeem = async () => {
    const use = await redeem.run();
    confirm.hide();
    if (use) {
      setShownUse(use);
      codeSheet.show();
    }
  };

  return (
    <Screen
      bar={<NavBar title={L(offer.partner)} fallback="/lifestyle/perks" actions={<IconButton icon={Bookmark} active={saved} label={t(saved ? 'perks.offer.unsave' : 'perks.offer.save')} onClick={onSave} />} />}
      footer={
        <StickyFooter>
          {running ? (
            <Button block icon={Ticket} onClick={codeSheet.show}>
              {t('perks.offer.showCode')}
            </Button>
          ) : (
            <Button block icon={remaining > 0 ? Ticket : undefined} disabled={remaining === 0} onClick={confirm.show}>
              {t(remaining > 0 ? 'perks.offer.use' : 'perks.offer.limitReached')}
            </Button>
          )}
        </StickyFooter>
      }
    >
      <StateSwitch {...screen} skeleton={<SkeletonDetail />}>
        <section className="space-y-3">
          <div className="flex items-center gap-3">
            <IconTile icon={meta.icon} tone={meta.tone} size={52} />
            <div className="min-w-0 flex-1">
              <p className="auto-dir truncate text-body font-semibold text-ink">{L(offer.partner)}</p>
              <p className="text-caption text-ink3">{t(`perks.category.${offer.category}`)}</p>
            </div>
            {wasNew && <Badge tone="brand">{t('perks.new')}</Badge>}
          </div>
          <h2 className="auto-dir text-title font-bold text-ink">{L(offer.title)}</h2>
          <p className="auto-dir text-body text-ink2">{L(offer.get)}</p>
        </section>

        {running && (
          <Notice
            tone="brand"
            icon={Ticket}
            title={t('perks.code.activeTitle')}
            action={
              <Button size="sm" variant="ghost" onClick={codeSheet.show}>
                {t('common.open')}
              </Button>
            }
          >
            <span className="tnum">{t('perks.code.activeBody', { time: fmt.clock(left) })}</span>
          </Notice>
        )}

        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line bg-line">
          <div className="min-w-0 bg-surface px-3.5 py-3">
            <dt className="text-micro font-medium text-ink3">{t('perks.offer.validUntil')}</dt>
            <dd className="tnum mt-0.5 text-body font-semibold text-ink">{fmt.day(offer.validUntil)}</dd>
          </div>
          <div className="min-w-0 bg-surface px-3.5 py-3">
            <dt className="text-micro font-medium text-ink3">{t('perks.offer.thisMonth')}</dt>
            <dd className={remaining === 0 ? 'tnum mt-0.5 text-body font-semibold text-warning-ink' : 'tnum mt-0.5 text-body font-semibold text-ink'}>{t('perks.usedOf', { used, limit: offer.monthlyLimit })}</dd>
          </div>
        </dl>
        {remaining === 0 && !running && (
          <Notice tone="warning" icon={Clock} title={t('perks.offer.limitReached')}>
            {t('perks.offer.limitBody', { date: fmt.day(nextMonth) })}
          </Notice>
        )}

        <section className="space-y-3">
          <SectionHeader title={t('perks.offer.terms')} />
          <ul className="space-y-2 rounded-card border border-line bg-surface p-4">
            {offer.terms.map((term, i) => (
              <li key={i} className="flex items-start gap-2.5 text-caption text-ink2">
                <Check size={14} className="mt-0.5 shrink-0 text-ink3" aria-hidden />
                <span className="auto-dir min-w-0 flex-1">{L(term)}</span>
              </li>
            ))}
            <li className="flex items-start gap-2.5 text-caption text-ink2">
              <Check size={14} className="mt-0.5 shrink-0 text-ink3" aria-hidden />
              <span className="tnum min-w-0 flex-1">{t('perks.offer.limitTerm', { count: offer.monthlyLimit })}</span>
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <SectionHeader title={t('perks.offer.branches')} count={offer.branches.length} />
          <ListGroup>
            {offer.branches.map((b, i) => (
              <ListRow key={i} leading={<MapPin size={18} className="shrink-0 text-ink3" aria-hidden />} title={L(b)} />
            ))}
          </ListGroup>
        </section>

        <p className="px-1 text-caption text-ink3">{t('perks.pilot.offerNote')}</p>
      </StateSwitch>

      <Dialog
        open={confirm.open}
        onClose={confirm.hide}
        icon={Ticket}
        title={t('perks.use.title')}
        body={t('perks.use.body', { n: CODE_MINUTES, left: remaining, limit: offer.monthlyLimit })}
        confirmLabel={t('perks.use.confirm')}
        cancelLabel={t('perks.use.later')}
        loading={redeem.pending}
        onConfirm={onRedeem}
      />

      <BottomSheet open={codeSheet.open && !!shownUse} onClose={codeSheet.hide} title={t('perks.code.title')} subtitle={`${L(offer.partner)} · ${L(offer.title)}`}>
        {shownUse && <CodePanel use={shownUse} left={left} />}
      </BottomSheet>
    </Screen>
  );
}
