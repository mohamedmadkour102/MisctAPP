import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { Award, BadgeCheck, Check, CheckCircle2, Circle, Copy, Download, Lock, LockKeyhole, Mail, MessageCircle, Share2, ShieldCheck, UserRound, type LucideIcon } from 'lucide-react';
import {
  Badge,
  BottomSheet,
  Button,
  CertificateArt,
  EmptyState,
  FileChip,
  IconTile,
  KeyValue,
  ListGroup,
  ListRow,
  NavBar,
  Notice,
  ProgressBar,
  Screen,
  SectionHeader,
  SkeletonDetail,
  Spinner,
  StateSwitch,
  StickyFooter,
  toast,
  useAction,
  useDisclosure,
  useScreenState,
  type ScreenState,
} from '@/components';
import type { Certificate, FileRef } from '@/data/types';
import { useFmt, useL, useT } from '@/i18n';
import { bridge } from '@/state/bridge';
import { useDb } from '@/state/db';
import { useCertificateSubject } from './CertificatesScreen';
import { copyText, useSimulatedProgress } from './shared';
import { useProgressLocal } from './store';

type ScreenProps = { state: ScreenState; retry: () => void };

const VERIFY_HOST = 'verify.misct.example';

export function CertificateDetailScreen() {
  const t = useT();
  const navigate = useNavigate();
  const { id = '' } = useParams();
  const screen = useScreenState('certificates.detail');
  const cert = useDb((s) => s.certificates[id]);

  if (!cert) {
    return (
      <Screen bar={<NavBar title={t('certificates.detail.title')} fallback="/progress/certificates" />}>
        <EmptyState icon={Award} title={t('certificates.detail.notFoundTitle')} body={t('certificates.detail.notFoundBody')} actionLabel={t('certificates.detail.allCertificates')} onAction={() => navigate('/progress/certificates', { replace: true })} />
      </Screen>
    );
  }
  return cert.status === 'earned' ? <EarnedCertificate cert={cert} screen={screen} /> : <PendingCertificate cert={cert} screen={screen} />;
}

/* ───────────── Earned ───────────── */

function EarnedCertificate({ cert, screen }: { cert: Certificate; screen: ScreenProps }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const learner = useDb((s) => s.learner);
  const course = useDb((s) => (cert.courseId ? s.courses[cert.courseId] : undefined));
  const subject = useCertificateSubject();
  const savedAt = useProgressLocal((s) => s.downloads[cert.id]);
  const markDownloaded = useProgressLocal((s) => s.markDownloaded);
  const download = useSimulatedProgress(1700);
  const share = useDisclosure();
  const verify = useDisclosure();
  const [copied, setCopied] = useState<'code' | 'link' | null>(null);
  const [verdict, setVerdict] = useState<'checking' | 'valid' | 'failed'>('checking');
  const linkInput = useRef<HTMLInputElement>(null);
  const copyTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  const code = cert.verifyCode ?? '';
  const verifyUrl = `https://${VERIFY_HOST}/c/${code}`;
  const issued = cert.issuedAt ? fmt.dateLong(cert.issuedAt) : '';
  const file: FileRef = { name: `Certificate_${cert.number ?? cert.id}.pdf`, sizeKb: 284 + subject(cert).length * 3, kind: 'pdf' };

  const startDownload = () =>
    download.start(() => {
      markDownloaded(cert.id);
      toast(t('certificates.detail.downloadedToast', { name: file.name }), { tone: 'success' });
    });

  const copy = async (what: 'code' | 'link') => {
    const ok = await copyText(what === 'code' ? code : verifyUrl);
    if (!ok) {
      // No clipboard access: leave the link selected so it can be copied by hand.
      linkInput.current?.focus();
      linkInput.current?.select();
      toast(t('certificates.share.copyFailed'));
      return;
    }
    setCopied(what);
    window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(null), 2600);
  };

  const send = useAction((label: string) => label, { delay: 420 });
  const sendTo = async (message: string) => {
    const done = await send.run(message);
    if (!done) return;
    share.hide();
    toast(done, { tone: 'success' });
  };

  const check = useAction(() => true, { delay: 760 });
  const runCheck = async () => {
    setVerdict('checking');
    setVerdict((await check.run()) ? 'valid' : 'failed');
  };
  const openVerify = () => {
    verify.show();
    void runCheck();
  };

  const targets: { key: string; icon: LucideIcon; title: string; subtitle: string; message: string }[] = [
    ...(learner.guardian.linked
      ? [{ key: 'guardian', icon: UserRound, title: t('certificates.share.guardian'), subtitle: `${L(learner.guardian.name)} · ${L(learner.guardian.relation)}`, message: t('certificates.share.sentTo', { name: L(learner.guardian.name) }) }]
      : []),
    { key: 'email', icon: Mail, title: t('certificates.share.email'), subtitle: t('certificates.share.emailHint'), message: t('certificates.share.sentVia', { target: t('certificates.share.email') }) },
    { key: 'messages', icon: MessageCircle, title: t('certificates.share.messages'), subtitle: t('certificates.share.messagesHint'), message: t('certificates.share.sentVia', { target: t('certificates.share.messages') }) },
  ];

  return (
    <Screen
      bar={<NavBar title={t('certificates.detail.title')} fallback="/progress/certificates" />}
      footer={
        screen.state === 'ready' ? (
          <StickyFooter>
            {download.running && (
              <div className="mb-3" role="status" aria-live="polite">
                <div className="mb-1.5 flex items-baseline justify-between gap-3 text-caption">
                  <span className="font-semibold text-ink">{t('certificates.detail.preparing')}</span>
                  <span className="tnum font-bold text-ink">{fmt.pct(download.percent)}</span>
                </div>
                <ProgressBar value={download.percent} thick label={t('certificates.detail.preparing')} />
              </div>
            )}
            <div className="flex gap-2.5">
              <Button variant="outline" icon={Share2} onClick={share.show}>
                {t('common.share')}
              </Button>
              <Button className="min-w-0 flex-1" variant={savedAt && !download.running ? 'tonal' : 'primary'} icon={savedAt ? Check : Download} loading={download.running} onClick={startDownload}>
                {download.running ? t('certificates.detail.downloading') : savedAt ? t('certificates.detail.downloaded') : t('certificates.detail.downloadPdf')}
              </Button>
            </div>
          </StickyFooter>
        ) : undefined
      }
    >
      <StateSwitch {...screen} skeleton={<SkeletonDetail />}>
        <section className="space-y-4">
          <CertificateArt certificate={cert} learnerName={L(learner.name)} courseTitle={subject(cert)} issuedLabel={issued} className="border border-line" />
          <div>
            <div className="flex items-start justify-between gap-3">
              <h2 className="auto-dir min-w-0 text-title font-bold text-ink">{L(cert.title)}</h2>
              <Badge tone="success" icon={BadgeCheck} className="mt-1">
                {t('common.status.certificate.earned')}
              </Badge>
            </div>
            <p className="auto-dir mt-1 text-caption text-ink2">{L(cert.description)}</p>
          </div>
          {savedAt && (
            <div className="space-y-1.5">
              <FileChip file={file} />
              <p className="text-micro text-ink3">{t('certificates.detail.savedNote', { when: fmt.rel(savedAt) })}</p>
            </div>
          )}
        </section>

        <section className="space-y-3">
          <SectionHeader title={t('certificates.detail.detailsTitle')} />
          <ListGroup>
            <KeyValue label={t('certificates.detail.awardedTo')} value={L(learner.name)} />
            {course && <KeyValue label={t('common.course')} value={L(course.title)} />}
            <KeyValue label={t('certificates.detail.issuedOn')} value={issued} />
            <KeyValue label={t('certificates.detail.number')} value={<bdi dir="ltr" className="tnum">{cert.number}</bdi>} />
            <KeyValue label={t('certificates.detail.issuer')} value={L(learner.school)} />
          </ListGroup>
        </section>

        <section className="space-y-3">
          <SectionHeader title={t('certificates.detail.verification')} />
          <ListGroup>
            <div className="flex items-center gap-4 p-4">
              <div className="shrink-0 rounded-ctl border border-line bg-white p-2.5">
                <QRCodeSVG value={verifyUrl} size={104} level="M" title={t('certificates.detail.qrLabel')} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-caption text-ink3">{t('certificates.detail.verifyCode')}</p>
                <p className="text-heading font-bold text-ink">
                  <bdi dir="ltr" className="tnum">
                    {code}
                  </bdi>
                </p>
                <Button variant="tonal" size="sm" className="mt-2" icon={copied === 'code' ? Check : Copy} onClick={() => void copy('code')}>
                  {copied === 'code' ? t('common.copied') : t('certificates.detail.copyCode')}
                </Button>
              </div>
            </div>
            <ListRow leading={<IconTile icon={ShieldCheck} tone="green" />} title={t('certificates.detail.verifyRow')} subtitle={t('certificates.detail.verifyRowHint')} chevron onClick={openVerify} />
          </ListGroup>
          <p className="text-micro text-ink3">{t('certificates.detail.qrHint')}</p>
        </section>
      </StateSwitch>

      {/* Share */}
      <BottomSheet open={share.open} onClose={share.hide} title={t('certificates.share.title')} subtitle={L(cert.title)}>
        <div className="space-y-5">
          <div>
            <p className="mb-2 text-caption font-semibold text-ink2">{t('certificates.share.linkLabel')}</p>
            <div className="flex items-center gap-2">
              <input
                ref={linkInput}
                readOnly
                dir="ltr"
                value={verifyUrl}
                aria-label={t('certificates.share.linkLabel')}
                onFocus={(e) => e.currentTarget.select()}
                className="h-12 min-w-0 flex-1 rounded-ctl border border-line2 bg-sunken px-3 text-caption text-ink2 focus:border-cyan focus:outline-none"
              />
              <Button variant={copied === 'link' ? 'tonal' : 'secondary'} icon={copied === 'link' ? Check : Copy} onClick={() => void copy('link')}>
                {copied === 'link' ? t('common.copied') : t('common.copy')}
              </Button>
            </div>
            <p className="mt-1.5 text-micro text-ink3" aria-live="polite">
              {t(copied === 'link' ? 'certificates.share.copiedHint' : 'certificates.share.linkHint')}
            </p>
          </div>
          <div>
            <p className="mb-2 text-caption font-semibold text-ink2">{t('certificates.share.sendTo')}</p>
            <ListGroup>
              {targets.map((target) => (
                <ListRow key={target.key} leading={<IconTile icon={target.icon} tone="cyan" />} title={target.title} subtitle={target.subtitle} chevron onClick={send.pending ? undefined : () => void sendTo(target.message)} />
              ))}
            </ListGroup>
            <p className="mt-2 text-micro text-ink3">{t('certificates.share.simulatedNote')}</p>
          </div>
        </div>
      </BottomSheet>

      {/* Public verification result */}
      <BottomSheet open={verify.open} onClose={verify.hide} title={t('certificates.verify.title')} subtitle={t('certificates.verify.subtitle')}>
        <div className="overflow-hidden rounded-card border border-line">
          <div dir="ltr" className="flex items-center gap-2 bg-sunken px-3 py-2 text-micro text-ink3">
            <LockKeyhole size={12} aria-hidden />
            <span className="truncate">{`${VERIFY_HOST}/c/${code}`}</span>
          </div>
          {verdict === 'checking' && (
            <div className="flex items-center gap-3 p-4 text-caption text-ink2" role="status">
              <Spinner className="text-cyan-ink" />
              {t('certificates.verify.checking')}
            </div>
          )}
          {verdict === 'failed' && (
            <div className="space-y-3 p-4">
              <Notice tone="danger">{t('certificates.verify.failed')}</Notice>
              <Button variant="outline" size="sm" onClick={() => void runCheck()}>
                {t('common.retry')}
              </Button>
            </div>
          )}
          {verdict === 'valid' && (
            <div className="animate-fade-in">
              <div className="flex items-center gap-3 p-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-tint-green text-success-ink">
                  <ShieldCheck size={22} aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="text-heading font-bold text-ink">{t('certificates.verify.valid')}</p>
                  <p className="text-caption text-ink3">{t('certificates.verify.validBody', { school: L(learner.school) })}</p>
                </div>
              </div>
              <div className="divide-y divide-line border-t border-line">
                <KeyValue label={t('certificates.verify.learner')} value={L(learner.name)} />
                <KeyValue label={t('certificates.verify.award')} value={L(cert.title)} />
                {course && <KeyValue label={t('common.course')} value={L(course.title)} />}
                <KeyValue label={t('certificates.detail.issuedOn')} value={issued} />
                <KeyValue label={t('certificates.detail.number')} value={<bdi dir="ltr" className="tnum">{cert.number}</bdi>} />
                <KeyValue label={t('certificates.detail.verifyCode')} value={<bdi dir="ltr" className="tnum">{code}</bdi>} />
              </div>
            </div>
          )}
        </div>
        <p className="mt-3 text-micro text-ink3">{t('certificates.verify.note')}</p>
      </BottomSheet>
    </Screen>
  );
}

/* ───────────── In progress / locked ───────────── */

function PendingCertificate({ cert, screen }: { cert: Certificate; screen: ScreenProps }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const learnerName = useDb((s) => s.learner.name);
  const course = useDb((s) => (cert.courseId ? s.courses[cert.courseId] : undefined));
  const subject = useCertificateSubject();

  const locked = cert.status === 'locked';
  const done = cert.requirements.filter((r) => r.done).length;
  const enrolled = course?.enrollment === 'enrolled';
  const national = cert.id === 'cert-national' ? bridge.nationalSummary?.() : undefined;
  const nationalClosed = cert.id === 'cert-national' && (!national || !national.available);

  let cta: { label: string; to: string } | undefined;
  if (course) cta = enrolled ? { label: t(cert.progressPercent > 0 ? 'certificates.detail.continueCourse' : 'certificates.detail.startCourse'), to: `/learning/course/${course.id}` } : { label: t('certificates.detail.viewCourse'), to: `/learning/explore/${course.id}` };
  else if (cert.id === 'cert-national') cta = nationalClosed ? undefined : { label: t('certificates.detail.openNational'), to: '/national' };
  else if (cert.id === 'cert-honor') cta = { label: t('certificates.detail.openGrades'), to: '/progress/grades' };
  else cta = { label: t('certificates.detail.openProgress'), to: '/progress' };

  return (
    <Screen
      bar={<NavBar title={t('certificates.detail.title')} fallback="/progress/certificates" />}
      footer={
        cta && screen.state === 'ready' ? (
          <StickyFooter>
            <Button block onClick={() => cta && navigate(cta.to)}>
              {cta.label}
            </Button>
          </StickyFooter>
        ) : undefined
      }
    >
      <StateSwitch {...screen} skeleton={<SkeletonDetail />}>
        <section className="space-y-4">
          <CertificateArt certificate={cert} learnerName={L(learnerName)} courseTitle={subject(cert)} className="border border-line" />
          <div>
            <div className="flex items-start justify-between gap-3">
              <h2 className="auto-dir min-w-0 text-title font-bold text-ink">{L(cert.title)}</h2>
              <Badge tone={locked ? 'neutral' : 'info'} icon={locked ? Lock : undefined} className="mt-1">
                {t(`common.status.certificate.${cert.status}`)}
              </Badge>
            </div>
            <p className="auto-dir mt-1 text-caption text-ink2">{L(cert.description)}</p>
          </div>
        </section>

        <section className="space-y-2">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-caption font-semibold text-ink">{t('certificates.detail.progress')}</p>
            <p className="tnum text-heading font-bold text-ink">{fmt.pct(cert.progressPercent)}</p>
          </div>
          <ProgressBar value={cert.progressPercent} thick label={t('certificates.detail.progress')} />
          <p className="tnum text-caption text-ink3">{t('certificates.detail.requirementsMet', { done, total: cert.requirements.length })}</p>
        </section>

        <section className="space-y-3">
          <SectionHeader title={t('certificates.detail.requirements')} />
          {cert.requirements.length ? (
            <ListGroup>
              {cert.requirements.map((r) => (
                <div key={r.id} className="flex min-h-[56px] items-start gap-3 px-4 py-3.5">
                  {r.done ? <CheckCircle2 size={20} className="mt-0.5 text-success" aria-hidden /> : <Circle size={20} className="mt-0.5 text-ink4" aria-hidden />}
                  <span className="min-w-0 flex-1">
                    <span className={`auto-dir block text-body ${r.done ? 'font-medium text-ink' : 'text-ink2'}`}>{L(r.label)}</span>
                    <span className={`mt-0.5 block text-micro font-semibold ${r.done ? 'text-success-ink' : 'text-ink3'}`}>{t(r.done ? 'certificates.detail.reqDone' : 'certificates.detail.reqOpen')}</span>
                  </span>
                </div>
              ))}
            </ListGroup>
          ) : (
            <p className="text-caption text-ink3">{t('certificates.detail.noRequirements')}</p>
          )}
          {course && !enrolled && <Notice tone="info">{t('certificates.detail.notEnrolled')}</Notice>}
          {nationalClosed && (
            <Notice tone="warning" icon={Lock}>
              {t('certificates.detail.nationalClosed')}
            </Notice>
          )}
          <p className="text-micro text-ink3">{t('certificates.detail.autoIssue')}</p>
        </section>
      </StateSwitch>
    </Screen>
  );
}
