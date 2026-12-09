import { useNavigate } from 'react-router-dom';
import { Link2, Link2Off, ShieldCheck } from 'lucide-react';
import { Avatar, Badge, IconTile, ListGroup, ListRow, NavBar, Notice, Screen, SectionHeader, SkeletonList, StateSwitch, useScreenState } from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import { useDb } from '@/state/db';
import { AREA_META, SECTIONS, useMoney } from './kit';
import { useParentLink } from './parent';
import { ParentStatusBadge } from './shared';

/**
 * The learner's side of the parent portal: who is linked, what they are waiting to answer, what they
 * can see and do in each section, and what they did or were told recently.
 */
export function ParentLinkScreen() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const money = useMoney();
  const navigate = useNavigate();
  const screen = useScreenState('life.parent');
  const guardian = useDb((s) => s.learner.guardian);
  const requests = useParentLink((s) => s.requests);
  const events = useParentLink((s) => s.events);

  const name = L(guardian.name);
  const open = requests.filter((r) => r.status === 'pending');
  const answered = requests.filter((r) => r.status === 'approved' || r.status === 'declined').slice(0, 5);

  return (
    <Screen bar={<NavBar title={t('lifestyle.parent.title')} fallback="/lifestyle" />}>
      <StateSwitch {...screen} skeleton={<SkeletonList rows={6} />}>
        <div className="flex items-center gap-3 rounded-card border border-line bg-surface p-4">
          <Avatar name={name} size={52} tone="navy" />
          <div className="min-w-0 flex-1">
            <p className="auto-dir truncate text-heading font-bold text-ink">{name}</p>
            <p className="mt-0.5 truncate text-caption text-ink2">
              {L(guardian.relation)} ·{' '}
              <bdi dir="ltr" className="tnum">
                {guardian.phone}
              </bdi>
            </p>
            <div className="mt-2">
              <Badge tone={guardian.linked ? 'success' : 'neutral'} icon={guardian.linked ? Link2 : Link2Off}>
                {t(guardian.linked ? 'lifestyle.parent.linked' : 'lifestyle.parent.unlinked')}
              </Badge>
            </div>
          </div>
        </div>

        {!guardian.linked && <Notice tone="warning">{t('lifestyle.parent.notLinkedBody')}</Notice>}

        {(open.length > 0 || answered.length > 0) && (
          <section className="space-y-3">
            <SectionHeader title={t('lifestyle.parent.requests')} count={open.length || undefined} />
            <ListGroup>
              {[...open, ...answered].map((r) => (
                <ListRow
                  key={r.id}
                  leading={<IconTile icon={AREA_META[r.area].icon} tone={AREA_META[r.area].tone} size={36} />}
                  title={L(r.title)}
                  titleClassName="whitespace-normal"
                  subtitle={[r.amount ? money(r.amount) : undefined, r.status === 'pending' ? t('lifestyle.parent.sent', { when: fmt.rel(r.createdAt) }) : fmt.rel(r.decidedAt ?? r.createdAt)].filter(Boolean).join(' · ')}
                  trailing={<ParentStatusBadge status={r.status} />}
                  onClick={() => navigate(r.link)}
                />
              ))}
            </ListGroup>
            {open.length > 0 && <p className="text-caption text-ink3">{t('lifestyle.parent.requestsHint', { name })}</p>}
          </section>
        )}

        <section className="space-y-3">
          <SectionHeader title={t('lifestyle.parent.seesTitle', { name })} />
          <ListGroup>
            {SECTIONS.map((id) => (
              <ListRow
                key={id}
                leading={<IconTile icon={AREA_META[id].icon} tone={AREA_META[id].tone} size={36} />}
                title={t(`lifestyle.section.${id}.name`)}
                subtitle={t(`lifestyle.parent.sees.${id}`)}
                chevron
                onClick={() => navigate(AREA_META[id].path)}
              />
            ))}
          </ListGroup>
        </section>

        <section className="space-y-3">
          <SectionHeader title={t('lifestyle.parent.recent')} />
          {events.length ? (
            <ListGroup>
              {events.slice(0, 12).map((e) => (
                <ListRow
                  key={e.id}
                  leading={<IconTile icon={AREA_META[e.area].icon} tone="slate" size={36} />}
                  title={L(e.text)}
                  titleClassName="whitespace-normal"
                  subtitle={fmt.rel(e.at)}
                  onClick={e.link ? () => navigate(e.link as string) : undefined}
                />
              ))}
            </ListGroup>
          ) : (
            <p className="rounded-card border border-dashed border-line2 p-4 text-center text-caption text-ink3">{t('lifestyle.parent.recentEmpty')}</p>
          )}
        </section>

        <Notice tone="info" icon={ShieldCheck}>
          {t('lifestyle.parent.privacy')}
        </Notice>
      </StateSwitch>
    </Screen>
  );
}
