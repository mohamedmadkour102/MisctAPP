import { useRef, useState } from 'react';
import { Camera, CircleUserRound, ImageUp, Trash2, TriangleAlert } from 'lucide-react';
import { Avatar, BottomSheet, Button, Dialog, IconTile, ListGroup, ListRow, NavBar, Screen, SectionHeader, Spinner, StickyFooter, TextArea, TextField, cn, toast, useAction, useBack, useDisclosure } from '@/components';
import { useL, useLang, useT } from '@/i18n';
import type { AvatarRef, Tone } from '@/data/types';
import { mutate, useDb } from '@/state/db';
import { LearnerAvatar } from '../shared';
import { fileToAvatarDataUrl } from './photo';

const TONES: Tone[] = ['navy', 'cyan', 'orange', 'slate', 'green'];
const BIO_MAX = 160;
const NAME_MAX = 30;

const sameAvatar = (a: AvatarRef, b: AvatarRef) => {
  if (a.kind === 'preset' && b.kind === 'preset') return a.preset === b.preset;
  if (a.kind === 'upload' && b.kind === 'upload') return a.dataUrl === b.dataUrl;
  return a.kind === b.kind;
};

/** Everything after the first name ("Mansour" in "Ahmed Mansour") — the family name stays as the school registered it. */
function familyPart(full: string, first: string) {
  return full.startsWith(first) ? full.slice(first.length).trim() : full.split(/\s+/).slice(1).join(' ');
}

export function EditProfileScreen() {
  const t = useT();
  const L = useL();
  const lang = useLang();
  const goBack = useBack('/account/profile');
  const learner = useDb((s) => s.learner);

  const [name, setName] = useState(() => learner.firstName[lang]);
  const [phone, setPhone] = useState(learner.phone);
  const [bio, setBio] = useState(learner.bio);
  const [avatar, setAvatar] = useState<AvatarRef>(learner.avatar);
  const [showErrors, setShowErrors] = useState(false);
  const [reading, setReading] = useState(false);
  const photo = useDisclosure();
  const leave = useDisclosure();
  const fileInput = useRef<HTMLInputElement>(null);

  const first = name.trim();
  const family = familyPart(learner.name[lang], learner.firstName[lang]);
  const fullName = family ? `${first || learner.firstName[lang]} ${family}` : first || learner.firstName[lang];

  const digits = phone.replace(/\D/g, '').length;
  const errors = {
    name: first.length < 2 ? t('account.edit.errors.nameShort') : first.length > NAME_MAX ? t('account.edit.errors.nameLong', { max: NAME_MAX }) : undefined,
    phone: !/^\+?[\d\s()-]+$/.test(phone.trim()) || digits < 8 || digits > 15 ? t('account.edit.errors.phone') : undefined,
    bio: bio.length > BIO_MAX ? t('account.edit.errors.bio', { max: BIO_MAX }) : undefined,
  };
  const invalid = !!(errors.name || errors.phone || errors.bio);
  const dirty = first !== learner.firstName[lang] || phone.trim() !== learner.phone || bio.trim() !== learner.bio || !sameAvatar(avatar, learner.avatar);

  const save = useAction(
    () => {
      mutate(
        (d) => {
          const rest = familyPart(d.learner.name[lang], d.learner.firstName[lang]);
          d.learner.firstName[lang] = first;
          d.learner.name[lang] = rest ? `${first} ${rest}` : first;
          d.learner.phone = phone.trim();
          d.learner.bio = bio.trim();
          d.learner.avatar = avatar;
        },
        { sync: false },
      );
      return true;
    },
    { success: t('account.edit.saved') },
  );

  const onSave = async () => {
    setShowErrors(true);
    if (invalid) return;
    if (await save.run()) goBack();
  };

  const onPick = async (file: File | undefined) => {
    if (!file) return;
    setReading(true);
    try {
      const dataUrl = await fileToAvatarDataUrl(file);
      setAvatar({ kind: 'upload', dataUrl });
      photo.hide();
    } catch {
      toast(t('account.edit.photo.error'), { tone: 'danger' });
    } finally {
      setReading(false);
    }
  };

  return (
    <Screen
      bar={<NavBar title={t('account.edit.title')} onBack={() => (dirty ? leave.show() : goBack())} />}
      footer={
        <StickyFooter>
          <Button block disabled={!dirty} loading={save.pending} onClick={onSave}>
            {t('common.saveChanges')}
          </Button>
        </StickyFooter>
      }
    >
      <div className="flex flex-col items-center gap-3 pt-1">
        <button type="button" onClick={photo.show} aria-label={t('account.edit.photo.change')} className="press relative rounded-full">
          <LearnerAvatar size={88} avatar={avatar} name={fullName} />
          <span className="absolute -end-1 bottom-0 grid h-8 w-8 place-items-center rounded-full border-2 border-app bg-navy text-white">
            <Camera size={15} aria-hidden />
          </span>
        </button>
        <Button variant="tonal" size="sm" onClick={photo.show}>
          {t('account.edit.photo.change')}
        </Button>
      </div>

      <section className="space-y-4">
        <SectionHeader title={t('account.edit.yours')} />
        <TextField
          label={t('account.edit.name')}
          hint={t('account.edit.nameHint', { name: fullName })}
          error={showErrors ? errors.name : undefined}
          value={name}
          maxLength={NAME_MAX + 10}
          autoComplete="given-name"
          onChange={(e) => setName(e.target.value)}
          className="auto-dir"
        />
        <TextField
          label={t('account.edit.phone')}
          error={showErrors ? errors.phone : undefined}
          value={phone}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          dir="ltr"
          className="tnum rtl:text-end"
          onChange={(e) => setPhone(e.target.value)}
        />
        <TextArea
          label={t('account.edit.bio')}
          optional={`${bio.length}/${BIO_MAX}`}
          hint={t('account.edit.bioHint')}
          error={errors.bio}
          placeholder={t('account.edit.bioPlaceholder')}
          rows={3}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
        />
      </section>

      <section className="space-y-4">
        <SectionHeader title={t('account.edit.managed')} />
        <TextField label={t('account.profile.email')} value={learner.email} locked readOnly dir="ltr" className="rtl:text-end" />
        <TextField label={t('account.profile.studentId')} value={learner.studentId} locked readOnly dir="ltr" className="tnum rtl:text-end" />
        <TextField label={t('account.profile.schoolName')} value={L(learner.school)} locked readOnly />
        <TextField label={t('account.profile.cohort')} value={L(learner.cohort)} locked readOnly hint={t('account.edit.managedHint')} />
      </section>

      <BottomSheet
        open={photo.open}
        onClose={photo.hide}
        title={t('account.edit.photo.title')}
        footer={
          <Button block variant="secondary" onClick={photo.hide}>
            {t('common.done')}
          </Button>
        }
      >
        <div className="space-y-5">
          <div className="flex justify-center pt-1">
            <LearnerAvatar size={96} avatar={avatar} name={fullName} />
          </div>

          <div className="space-y-2">
            <p className="overline">{t('account.edit.photo.styles')}</p>
            <div className="flex flex-wrap gap-3">
              {TONES.map((tone) => {
                const on = avatar.kind === 'preset' && avatar.preset === tone;
                return (
                  <button
                    key={tone}
                    type="button"
                    aria-pressed={on}
                    aria-label={t(`account.edit.photo.tones.${tone}`)}
                    onClick={() => setAvatar({ kind: 'preset', preset: tone })}
                    className={cn('press grid h-14 w-14 place-items-center rounded-full border-2', on ? 'border-cyan' : 'border-transparent')}
                  >
                    <Avatar name={fullName} tone={tone} size={46} />
                  </button>
                );
              })}
            </div>
          </div>

          <ListGroup>
            <ListRow
              leading={<IconTile icon={CircleUserRound} tone="orange" size={36} />}
              title={t('account.edit.photo.initials')}
              subtitle={t('account.edit.photo.initialsHint')}
              onClick={() => {
                setAvatar({ kind: 'initials' });
                photo.hide();
              }}
            />
            <ListRow
              leading={<IconTile icon={ImageUp} tone="cyan" size={36} />}
              title={t('account.edit.photo.upload')}
              subtitle={t('account.edit.photo.uploadHint')}
              trailing={reading ? <Spinner className="text-ink3" /> : undefined}
              onClick={() => fileInput.current?.click()}
            />
            {avatar.kind === 'upload' && (
              <ListRow
                leading={<IconTile icon={Trash2} tone="red" size={36} />}
                title={t('account.edit.photo.remove')}
                destructive
                onClick={() => {
                  setAvatar({ kind: 'initials' });
                  photo.hide();
                }}
              />
            )}
          </ListGroup>
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(e) => {
              void onPick(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>
      </BottomSheet>

      <Dialog
        open={leave.open}
        onClose={leave.hide}
        tone="danger"
        icon={TriangleAlert}
        title={t('account.unsaved.title')}
        body={t('account.unsaved.body')}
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
