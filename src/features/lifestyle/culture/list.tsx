import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookCheck, BookOpen, Bookmark, Library, Target } from 'lucide-react';
import { Button, Card, EmptyState, IconTile, ListGroup, NavBar, Screen, Segmented, SkeletonList, StatRing, StateSwitch, useDisclosure, useScreenState } from '@/components';
import { useFmt, useT } from '@/i18n';
import { GoalSheet } from './sheets';
import { RecRow } from './shared';
import { booksFinished, useCulture } from './store';
import type { ListStatus } from './types';

/** The yearly reading goal: a ring the learner sets and every finished book fills. */
function GoalCard({ onEdit }: { onEdit: () => void }) {
  const t = useT();
  const fmt = useFmt();
  const goal = useCulture((s) => s.goal);
  const done = useCulture(booksFinished);

  if (goal == null) {
    return (
      <Card className="flex items-center gap-3.5">
        <IconTile icon={Target} tone="orange" size={48} />
        <div className="min-w-0 flex-1">
          <p className="text-body font-semibold text-ink">{t('culture.goal.none')}</p>
          <p className="mt-0.5 text-caption text-ink3">{done ? t('culture.goal.noneDone', { count: done }) : t('culture.goal.noneHint')}</p>
        </div>
        <Button size="sm" onClick={onEdit}>
          {t('culture.goal.setShort')}
        </Button>
      </Card>
    );
  }

  const left = Math.max(0, goal - done);
  return (
    <Card className="flex items-center gap-4">
      <StatRing value={(done / goal) * 100} size={76} stroke={7} tone="orange" label={t('culture.goal.progress', { done, goal })}>
        <span className="text-heading font-bold" dir="ltr">
          {done}
          <span className="text-caption font-semibold text-ink3">/{goal}</span>
        </span>
      </StatRing>
      <div className="min-w-0 flex-1">
        <p className="tnum text-body font-semibold text-ink">{t('culture.goal.progress', { done, goal })}</p>
        <p className="tnum mt-0.5 text-caption text-ink3">{left ? t('culture.goal.left', { count: left, pct: fmt.pct((done / goal) * 100) }) : t('culture.goal.reached')}</p>
        <Button size="sm" variant="ghost" className="-ms-3.5 mt-1" onClick={onEdit}>
          {t('culture.goal.change')}
        </Button>
      </div>
    </Card>
  );
}

const EMPTY_ICON = { now: BookOpen, want: Bookmark, done: BookCheck } as const;

export function MyListScreen() {
  const t = useT();
  const navigate = useNavigate();
  const screen = useScreenState('life.culture.list');
  const recs = useCulture((s) => s.recs);
  const entries = useCulture((s) => s.entries);
  const reservations = useCulture((s) => s.reservations);
  const goalSheet = useDisclosure();

  const by = (status: ListStatus) =>
    recs
      .filter((r) => entries[r.id]?.status === status)
      .sort((a, b) => {
        const x = entries[a.id];
        const y = entries[b.id];
        return (x.finishedAt ?? x.addedAt) < (y.finishedAt ?? y.addedAt) ? 1 : -1;
      });
  const lists: Record<ListStatus, typeof recs> = { now: by('now'), want: by('want'), done: by('done') };
  const [tab, setTab] = useState<ListStatus>(lists.now.length ? 'now' : lists.want.length ? 'want' : lists.done.length ? 'done' : 'want');
  const shown = lists[tab];
  const held = Object.keys(reservations).length;
  const toPicks = () => navigate('/lifestyle/culture');

  const label = (status: ListStatus, key: string) => (lists[status].length ? `${t(key)} · ${lists[status].length}` : t(key));

  return (
    <Screen bar={<NavBar title={t('culture.list.title')} fallback="/lifestyle/culture" />}>
      <StateSwitch {...screen} skeleton={<SkeletonList rows={4} />}>
        <GoalCard onEdit={goalSheet.show} />

        <section className="space-y-3">
          <Segmented
            className="w-full"
            items={[
              { value: 'now', label: label('now', 'culture.list.now') },
              { value: 'want', label: label('want', 'culture.list.want') },
              { value: 'done', label: label('done', 'culture.list.done') },
            ]}
            value={tab}
            onChange={setTab}
          />
          {shown.length ? (
            <ListGroup>
              {shown.map((rec) => (
                <RecRow key={rec.id} rec={rec} entry={entries[rec.id]} showStatus={false} />
              ))}
            </ListGroup>
          ) : (
            <EmptyState icon={EMPTY_ICON[tab]} title={t(`culture.list.empty.${tab}.title`)} body={t(`culture.list.empty.${tab}.body`)} actionLabel={t('culture.list.browse')} onAction={toPicks} />
          )}
        </section>

        {held > 0 && (
          <p className="tnum flex items-center gap-2 rounded-card bg-tint-slate p-3.5 text-caption text-ink2">
            <Library size={16} className="shrink-0" aria-hidden />
            {t('culture.list.held', { count: held })}
          </p>
        )}
      </StateSwitch>
      <GoalSheet open={goalSheet.open} onClose={goalSheet.hide} />
    </Screen>
  );
}
