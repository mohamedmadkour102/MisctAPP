import { useState } from 'react';
import { CheckCircle2, FileClock, FileText, FolderOpen, Send, Trash2, Upload } from 'lucide-react';
import {
  Badge,
  BottomSheet,
  Button,
  ChevronEnd,
  Dialog,
  EmptyState,
  FileChip,
  FileUpload,
  IconTile,
  KeyValue,
  ListGroup,
  NavBar,
  Screen,
  SectionHeader,
  SelectField,
  SkeletonList,
  StateSwitch,
  StickyFooter,
  TextArea,
  toast,
  useAction,
  useScreenState,
} from '@/components';
import type { FileRef } from '@/data/types';
import { useFmt, useL, useT } from '@/i18n';
import { useDb } from '@/state/db';
import { useGuardian } from '../shared';
import { PrivacyLine } from './shared';
import { DOCUMENT_KIND, removeDocument, uploadDocument, useHealth } from './store';
import type { DocumentKind, MedicalDocument } from './types';

const UPLOAD_KINDS: DocumentKind[] = ['doctorNote', 'sickLeave', 'prescription', 'report'];

function StatusBadge({ document }: { document: MedicalDocument }) {
  const t = useT();
  return document.status === 'sent' ? (
    <Badge tone="info" icon={FileClock}>
      {t('health.documents.status.sent')}
    </Badge>
  ) : (
    <Badge tone="success" icon={CheckCircle2}>
      {t('health.documents.status.reviewed')}
    </Badge>
  );
}

function UploadSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const L = useL();
  const guardian = useGuardian();
  const firstName = useDb((s) => s.learner.firstName.en);
  const nurse = useHealth((s) => s.nurse.name);
  const [kind, setKind] = useState<DocumentKind>('doctorNote');
  const [files, setFiles] = useState<FileRef[]>([]);
  const [note, setNote] = useState('');
  const send = useAction(() => {
    if (files[0]) uploadDocument(kind, files[0], note);
  });

  const close = () => {
    setFiles([]);
    setNote('');
    setKind('doctorNote');
    onClose();
  };
  const submit = async () => {
    await send.run();
    close();
    toast(t('health.documents.sentToast', { parent: guardian.name }), { tone: 'success' });
  };

  return (
    <BottomSheet
      open={open}
      onClose={close}
      title={t('health.documents.uploadTitle')}
      subtitle={t('health.documents.uploadSubtitle', { nurse: L(nurse) })}
      footer={
        <Button block iconEnd={Send} flipIcon disabled={!files.length} loading={send.pending} onClick={submit}>
          {t('health.documents.send')}
        </Button>
      }
    >
      <div className="space-y-4 pb-2">
        <SelectField label={t('health.documents.kindLabel')} value={kind} onChange={(e) => setKind(e.target.value as DocumentKind)} options={UPLOAD_KINDS.map((k) => ({ value: k, label: L(DOCUMENT_KIND[k]) }))} />
        <FileUpload files={files} onChange={setFiles} max={1} sampleName={`Doctor_note_${firstName}.pdf`} />
        <TextArea label={t('health.documents.noteLabel')} optional={t('common.optional')} rows={2} maxLength={160} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('health.documents.notePlaceholder')} />
        <p className="text-caption text-ink3">{t('health.documents.uploadHint')}</p>
      </div>
    </BottomSheet>
  );
}

export function DocumentsScreen() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const guardian = useGuardian();
  const screen = useScreenState('life.health.documents');
  const documents = useHealth((s) => s.documents);
  const nurse = useHealth((s) => s.nurse.name);
  const [upload, setUpload] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const opened = documents.find((d) => d.id === openId);
  const remove = useAction(() => {
    if (openId) removeDocument(openId);
  }, { success: t('health.documents.removed') });

  const fromLabel = (d: MedicalDocument) => (d.from === 'parent' ? guardian.name : t(`health.documents.from.${d.from}`));

  return (
    <Screen
      bar={<NavBar title={t('health.documents.title')} fallback="/lifestyle/health" />}
      footer={
        screen.state === 'ready' ? (
          <StickyFooter>
            <Button block icon={Upload} onClick={() => setUpload(true)}>
              {t('health.documents.upload')}
            </Button>
          </StickyFooter>
        ) : undefined
      }
    >
      <StateSwitch {...screen} skeleton={<SkeletonList rows={4} />}>
        {documents.length ? (
          <section className="space-y-3">
            <SectionHeader title={t('health.documents.onFile')} count={documents.length} />
            <ListGroup>
              {documents.map((d) => (
                <button key={d.id} type="button" onClick={() => setOpenId(d.id)} className="press flex min-h-[64px] w-full items-center gap-3 px-4 py-3 text-start active:bg-sunken">
                  <IconTile icon={FileText} tone={d.status === 'sent' ? 'cyan' : 'slate'} />
                  <span className="min-w-0 flex-1">
                    <span className="auto-dir block truncate text-body font-medium text-ink">{L(d.title)}</span>
                    <span className="tnum mt-0.5 block truncate text-caption text-ink3">
                      {fromLabel(d)} · {fmt.dateLong(d.at)}
                    </span>
                    <span className="mt-1.5 flex">
                      <StatusBadge document={d} />
                    </span>
                  </span>
                  <ChevronEnd />
                </button>
              ))}
            </ListGroup>
            <PrivacyLine />
          </section>
        ) : (
          <EmptyState icon={FolderOpen} title={t('health.documents.emptyTitle')} body={t('health.documents.emptyBody', { nurse: L(nurse) })} actionLabel={t('health.documents.upload')} onAction={() => setUpload(true)} />
        )}
      </StateSwitch>

      <UploadSheet open={upload} onClose={() => setUpload(false)} />

      {opened && (
        <BottomSheet open onClose={() => setOpenId(null)} title={L(opened.title)} subtitle={L(DOCUMENT_KIND[opened.kind])}>
          <div className="space-y-4 pb-2">
            <FileChip file={opened.file} onOpen={() => toast(t('common.simulated'))} />
            <ListGroup>
              <KeyValue label={t('health.documents.statusLabel')} value={<StatusBadge document={opened} />} />
              <KeyValue label={t('health.documents.fromLabel')} value={fromLabel(opened)} />
              <KeyValue label={t('health.documents.added')} value={<span className="tnum">{fmt.dateLong(opened.at)}</span>} />
            </ListGroup>
            {opened.note && <p className="auto-dir rounded-card bg-tint-slate p-3.5 text-caption text-ink2">{L(opened.note)}</p>}
            {opened.status === 'sent' && <p className="text-caption text-ink3">{t('health.documents.sentHint', { nurse: L(nurse) })}</p>}
            {opened.from === 'me' && opened.status === 'sent' && (
              <Button variant="dangerTonal" block icon={Trash2} onClick={() => setConfirm(true)}>
                {t('health.documents.remove')}
              </Button>
            )}
          </div>
        </BottomSheet>
      )}

      <Dialog
        open={confirm}
        onClose={() => setConfirm(false)}
        tone="danger"
        icon={Trash2}
        title={t('health.documents.removeTitle')}
        body={t('health.documents.removeBody', { nurse: L(nurse) })}
        confirmLabel={t('health.documents.removeConfirm')}
        loading={remove.pending}
        onConfirm={async () => {
          await remove.run();
          setConfirm(false);
          setOpenId(null);
        }}
      />
    </Screen>
  );
}
