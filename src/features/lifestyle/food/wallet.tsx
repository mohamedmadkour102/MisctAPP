import { ArrowDownLeft, Ban, HandCoins, Lock, RotateCcw, ShieldAlert, Utensils, Wallet, type LucideIcon } from 'lucide-react';
import { Button, Card, EmptyState, IconTile, ListGroup, ListRow, NavBar, ProgressBar, Screen, SectionHeader, SkeletonList, StateSwitch, StickyFooter, cn, useDisclosure, useScreenState } from '@/components';
import { useFmt, useT } from '@/i18n';
import { dayKey, parseDay } from '@/lib/time';
import { useMoney } from '../kit';
import { ParentStrip, useGuardian } from '../shared';
import { TopUpNote, TopUpSheet, useOrderLine, useTopUpRequest } from './shared';
import { spentOn, useFood } from './store';
import type { Tx } from './types';

const TX_ICON: Record<Tx['kind'], LucideIcon> = { purchase: Utensils, topup: ArrowDownLeft, refund: RotateCcw };
const TX_TONE = { purchase: 'slate', topup: 'green', refund: 'cyan' } as const;

function TxRow({ tx }: { tx: Tx }) {
  const t = useT();
  const fmt = useFmt();
  const money = useMoney();
  const guardian = useGuardian();
  const line = useOrderLine();
  const order = useFood((s) => (tx.orderId ? s.orders.find((o) => o.id === tx.orderId) : undefined));
  const incoming = tx.kind !== 'purchase';
  const title = tx.kind === 'topup' ? t('food.wallet.tx.topup') : order ? line(order) : t(`food.wallet.tx.${tx.kind}`);
  const detail =
    tx.kind === 'topup'
      ? t('food.wallet.tx.from', { name: guardian.name })
      : tx.kind === 'refund'
        ? t('food.wallet.tx.refundOf', { day: order ? fmt.when(parseDay(order.day), false) : '' })
        : order?.source === 'counter'
          ? t('food.wallet.tx.counter')
          : t('food.wallet.tx.preorder', { day: order ? fmt.when(parseDay(order.day), false) : '' });
  return (
    <ListRow
      leading={<IconTile icon={TX_ICON[tx.kind]} tone={TX_TONE[tx.kind]} />}
      title={title}
      subtitle={
        <span className="tnum">
          {fmt.when(tx.at)} · {detail}
        </span>
      }
      trailing={
        <bdi className={cn('tnum shrink-0 text-body font-semibold', incoming ? 'text-success-ink' : 'text-ink')} aria-label={t(incoming ? 'food.wallet.tx.in' : 'food.wallet.tx.out', { amount: money(tx.amount) })}>
          {incoming ? '+' : '−'}
          {money(tx.amount)}
        </bdi>
      }
    />
  );
}

export function WalletScreen() {
  const t = useT();
  const money = useMoney();
  const guardian = useGuardian();
  const screen = useScreenState('life.food.wallet');
  const wallet = useFood((s) => s.wallet);
  const transactions = useFood((s) => s.transactions);
  const blocked = useFood((s) => s.blocked);
  const allergies = useFood((s) => s.allergies);
  const spent = useFood((s) => spentOn(s, dayKey(new Date())));
  const request = useTopUpRequest();
  const topUp = useDisclosure();
  const pending = request?.status === 'pending';
  const left = Math.max(0, wallet.dailyLimit - spent);

  return (
    <Screen
      bar={<NavBar title={t('food.wallet.title')} fallback="/lifestyle/food" />}
      footer={
        screen.state === 'ready' ? (
          <StickyFooter>
            <Button block icon={HandCoins} disabled={pending} onClick={topUp.show}>
              {pending ? t('food.topUp.waiting', { name: guardian.name }) : t('food.topUp.ask', { name: guardian.name })}
            </Button>
          </StickyFooter>
        ) : undefined
      }
    >
      <StateSwitch {...screen} skeleton={<SkeletonList rows={5} />}>
        <Card>
          <p className="text-caption text-ink3">{t('food.wallet.balance')}</p>
          <p className="tnum mt-0.5 text-hero font-bold text-ink">{money(wallet.balance)}</p>
          <div className="mt-4 border-t border-line pt-3.5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-caption font-semibold text-ink">{t('food.wallet.today')}</span>
              <span className="tnum text-caption text-ink2">{t('food.wallet.spentOf', { spent: money(spent), limit: money(wallet.dailyLimit) })}</span>
            </div>
            <ProgressBar value={(spent / wallet.dailyLimit) * 100} tone={left <= 0 ? 'orange' : 'cyan'} thick className="mt-2" label={t('food.wallet.today')} />
            <p className="tnum mt-2 text-micro text-ink3">{left > 0 ? t('food.wallet.leftLine', { left: money(left) }) : t('food.wallet.limitReached')}</p>
          </div>
        </Card>

        <TopUpNote />

        <section className="space-y-3">
          <SectionHeader title={t('food.wallet.transactions')} count={transactions.length || undefined} />
          {transactions.length ? (
            <ListGroup>
              {transactions.map((tx) => (
                <TxRow key={tx.id} tx={tx} />
              ))}
            </ListGroup>
          ) : (
            <EmptyState icon={Wallet} title={t('food.wallet.noneTitle')} body={t('food.wallet.noneBody', { name: guardian.name })} actionLabel={pending ? undefined : t('food.topUp.short')} onAction={topUp.show} />
          )}
        </section>

        <section className="space-y-3">
          <SectionHeader title={t('food.rules.title')} />
          <ListGroup>
            <ListRow leading={<IconTile icon={Lock} tone="slate" />} title={t('food.rules.limit')} subtitle={t('food.rules.limitHint', { name: guardian.name })} meta={money(wallet.dailyLimit)} />
            {blocked.map((category) => (
              <ListRow key={category} leading={<IconTile icon={Ban} tone="amber" />} title={t(`food.rules.blocked.${category}`)} subtitle={t('food.rules.blockedHint', { name: guardian.name })} />
            ))}
            {allergies.map((allergen) => (
              <ListRow key={allergen} leading={<IconTile icon={ShieldAlert} tone="red" />} title={t('food.rules.allergy', { what: t(`food.allergen.${allergen}`) })} subtitle={t('food.rules.allergyHint')} />
            ))}
          </ListGroup>
        </section>

        <ParentStrip what={t('food.parentNote')} />
      </StateSwitch>
      <TopUpSheet open={topUp.open} onClose={topUp.hide} />
    </Screen>
  );
}
