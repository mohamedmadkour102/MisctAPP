import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, Lock } from 'lucide-react';
import { Button, Card, CertificateArt, ChevronEnd, EmptyState, ListGroup, NavBar, ProgressBar, Screen, SectionHeader, Skeleton, SkeletonList, StateSwitch, useScreenState } from '@/components';
import type { Certificate, CertificateStatus } from '@/data/types';
import { useFmt, useL, useT } from '@/i18n';
import { useDb } from '@/state/db';

/** The name printed on the certificate: the course for course certificates, otherwise the award itself. */
export function useCertificateSubject() {
  const L = useL();
  const courses = useDb((s) => s.courses);
  return (cert: Certificate) => (cert.courseId && courses[cert.courseId] ? L(courses[cert.courseId].title) : L(cert.title));
}

function CertificateRow({ cert, onClick }: { cert: Certificate; onClick: () => void }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const subject = useCertificateSubject();
  const learnerName = useDb((s) => s.learner.name);
  const firstOpen = cert.requirements.find((r) => !r.done);
  return (
    <button type="button" onClick={onClick} className="press flex w-full items-center gap-3 p-3 text-start active:bg-sunken">
      <div className="w-[104px] shrink-0">
        <CertificateArt certificate={cert} learnerName={L(learnerName)} courseTitle={subject(cert)} issuedLabel={cert.issuedAt ? fmt.dateLong(cert.issuedAt) : undefined} />
      </div>
      <span className="min-w-0 flex-1">
        <span className="auto-dir line-clamp-2 text-body font-semibold text-ink">{L(cert.title)}</span>
        {cert.status === 'earned' && cert.issuedAt && <span className="mt-1 block text-caption text-ink3">{t('certificates.list.issuedOn', { date: fmt.dateLong(cert.issuedAt) })}</span>}
        {cert.status === 'inProgress' && (
          <span className="mt-2 block">
            <span className="mb-1 flex items-center justify-between text-micro font-semibold text-ink3">
              <span>{t('common.status.certificate.inProgress')}</span>
              <span className="tnum text-ink2">{fmt.pct(cert.progressPercent)}</span>
            </span>
            <ProgressBar value={cert.progressPercent} label={L(cert.title)} />
          </span>
        )}
        {cert.status === 'locked' && (
          <span className="mt-1 flex items-start gap-1.5 text-caption text-ink3">
            <Lock size={13} className="mt-0.5" aria-hidden />
            <span className="auto-dir line-clamp-2">{firstOpen ? L(firstOpen.label) : t('common.status.certificate.locked')}</span>
          </span>
        )}
      </span>
      <ChevronEnd />
    </button>
  );
}

const order: CertificateStatus[] = ['earned', 'inProgress', 'locked'];

export function CertificatesScreen() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const screen = useScreenState('certificates.list');
  const certificates = useDb((s) => s.certificates);
  const courseOrder = useDb((s) => s.courseOrder);

  const sections = useMemo(() => {
    const all = Object.values(certificates);
    const rank = (c: Certificate) => (c.courseId ? courseOrder.indexOf(c.courseId) : courseOrder.length);
    return {
      total: all.length,
      earned: all.filter((c) => c.status === 'earned').sort((a, b) => ((a.issuedAt ?? '') < (b.issuedAt ?? '') ? 1 : -1)),
      inProgress: all.filter((c) => c.status === 'inProgress').sort((a, b) => b.progressPercent - a.progressPercent),
      locked: all.filter((c) => c.status === 'locked').sort((a, b) => rank(a) - rank(b)),
    };
  }, [certificates, courseOrder]);

  // With nothing earned yet, point at the certificate that is nearest to completion.
  const closest = sections.earned.length === 0 ? sections.inProgress[0] ?? sections.locked[0] : undefined;
  const open = (id: string) => navigate(`/progress/certificates/${id}`);
  const empty = <EmptyState icon={Award} title={t('certificates.list.emptyTitle')} body={t('certificates.list.emptyBody')} actionLabel={t('certificates.list.emptyAction')} onAction={() => navigate('/learning/courses')} />;

  return (
    <Screen bar={<NavBar title={t('certificates.list.title')} fallback="/progress" />}>
      <StateSwitch
        {...screen}
        skeleton={
          <div className="space-y-6" aria-busy="true">
            <Skeleton className="h-4 w-1/3" />
            <SkeletonList rows={5} />
          </div>
        }
        empty={empty}
      >
        {sections.total === 0 ? (
          empty
        ) : (
          <>
            {closest ? (
              <Card as="section">
                <p className="overline">{t('certificates.list.nextUp')}</p>
                <h2 className="mt-1 text-heading font-bold text-ink">{t(closest.progressPercent > 0 ? 'certificates.list.closestTitle' : 'certificates.list.firstTitle')}</h2>
                <p className="auto-dir mt-1 text-caption text-ink2">{t(closest.progressPercent > 0 ? 'certificates.list.closestBody' : 'certificates.list.firstBody', { title: L(closest.title), n: closest.progressPercent })}</p>
                <div className="mt-3 flex items-center gap-3">
                  <ProgressBar value={closest.progressPercent} thick label={L(closest.title)} />
                  <span className="tnum shrink-0 text-caption font-bold text-ink">{fmt.pct(closest.progressPercent)}</span>
                </div>
                <Button className="mt-4" block onClick={() => open(closest.id)}>
                  {t('certificates.list.seeRequirements')}
                </Button>
              </Card>
            ) : (
              <section className="flex items-center gap-3">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-tint-amber text-warning-ink">
                  <Award size={24} aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="tnum text-title font-bold text-ink">{t('certificates.list.earnedOf', { n: sections.earned.length, total: sections.total })}</p>
                  <p className="text-caption text-ink3">{t('certificates.list.earnedHint')}</p>
                </div>
              </section>
            )}

            {order.map((status) =>
              sections[status].length ? (
                <section key={status} className="space-y-3">
                  <SectionHeader title={t(`certificates.list.section.${status}`)} count={sections[status].length} />
                  <ListGroup>
                    {sections[status].map((c) => (
                      <CertificateRow key={c.id} cert={c} onClick={() => open(c.id)} />
                    ))}
                  </ListGroup>
                </section>
              ) : null,
            )}
          </>
        )}
      </StateSwitch>
    </Screen>
  );
}
