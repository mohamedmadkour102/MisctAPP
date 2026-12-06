import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Send, TriangleAlert } from 'lucide-react';
import { Button, Chip, Dialog, Field, FileUpload, NavBar, Screen, StickyFooter, TextArea, TextField, useAction, useBack, useDisclosure } from '@/components';
import { useT } from '@/i18n';
import type { FileRef, TicketCategory } from '@/data/types';
import { CATEGORIES, categoryIcon } from './parts';
import { createTicket } from './support';

const SUBJECT_MIN = 5;
const SUBJECT_MAX = 80;
const BODY_MIN = 20;
const BODY_MAX = 1000;

export function NewTicketScreen() {
  const t = useT();
  const navigate = useNavigate();
  const goBack = useBack('/account/help/tickets');
  const [params] = useSearchParams();
  const preset = CATEGORIES.find((c) => c === params.get('category'));

  const [category, setCategory] = useState<TicketCategory | null>(preset ?? null);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [files, setFiles] = useState<FileRef[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const leave = useDisclosure();

  const errors = {
    category: !category ? t('account.newTicket.errors.category') : undefined,
    subject: subject.trim().length < SUBJECT_MIN ? t('account.newTicket.errors.subject', { min: SUBJECT_MIN }) : undefined,
    body: body.trim().length < BODY_MIN ? t('account.newTicket.errors.body', { min: BODY_MIN }) : undefined,
  };
  const invalid = !!(errors.category || errors.subject || errors.body);
  const dirty = !!subject.trim() || !!body.trim() || files.length > 0;

  const send = useAction(() => (category ? createTicket({ category, subject, body, attachments: files }) : undefined), { success: t('account.newTicket.sent') });

  const onSubmit = async () => {
    setSubmitted(true);
    if (invalid) return;
    const id = await send.run();
    if (id) navigate(`/account/help/tickets/${id}`, { replace: true });
  };

  return (
    <Screen
      bar={<NavBar title={t('account.newTicket.title')} onBack={() => (dirty ? leave.show() : goBack())} />}
      footer={
        <StickyFooter>
          <Button block iconEnd={Send} flipIcon loading={send.pending} onClick={onSubmit}>
            {t('account.newTicket.submit')}
          </Button>
        </StickyFooter>
      }
    >
      <p className="text-body text-ink2">{t('account.newTicket.intro')}</p>

      <div className="space-y-4">
        <Field label={t('account.newTicket.category')} error={submitted ? errors.category : undefined}>
          <div role="radiogroup" aria-label={t('account.newTicket.category')} className="flex flex-wrap gap-2 py-1">
            {CATEGORIES.map((c) => (
              <Chip key={c} icon={categoryIcon[c]} selected={category === c} onClick={() => setCategory(c)}>
                {t(`account.help.categories.${c}`)}
              </Chip>
            ))}
          </div>
        </Field>

        <TextField
          label={t('account.newTicket.subject')}
          placeholder={t('account.newTicket.subjectPlaceholder')}
          value={subject}
          maxLength={SUBJECT_MAX}
          onChange={(e) => setSubject(e.target.value)}
          error={submitted ? errors.subject : undefined}
          className="auto-dir"
        />

        <TextArea
          label={t('account.newTicket.description')}
          optional={`${body.length}/${BODY_MAX}`}
          placeholder={t('account.newTicket.descriptionPlaceholder')}
          hint={t('account.newTicket.descriptionHint')}
          rows={6}
          maxLength={BODY_MAX}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          error={submitted ? errors.body : undefined}
        />

        <Field label={t('account.newTicket.attachments')} optional={t('common.optional')} hint={t('account.newTicket.attachmentsHint')}>
          <FileUpload files={files} onChange={setFiles} max={2} sampleName={t('account.newTicket.sampleFile')} />
        </Field>
      </div>

      <Dialog
        open={leave.open}
        onClose={leave.hide}
        tone="danger"
        icon={TriangleAlert}
        title={t('account.unsaved.title')}
        body={t('account.newTicket.leaveBody')}
        confirmLabel={t('account.unsaved.discard')}
        cancelLabel={t('account.unsaved.keep')}
        onConfirm={() => {
          leave.hide();
          goBack();
        }}
      />
    </Screen>
  );
}
