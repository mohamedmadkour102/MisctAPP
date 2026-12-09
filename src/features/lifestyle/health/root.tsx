import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, FolderOpen, HeartPulse, History, Phone, Pill, Ruler, ShieldAlert, Stethoscope, Syringe, UserRound, Wind } from 'lucide-react';
import {
  Badge,
  BottomSheet,
  Button,
  Card,
  ChevronEnd,
  IconTile,
  KeyValue,
  ListGroup,
  ListRow,
  NavBar,
  Notice,
  Screen,
  SectionHeader,
  SelectField,
  Skeleton,
  SkeletonList,
  StatRing,
  StateSwitch,
  TextArea,
  toast,
  useAction,
  useScreenState,
} from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import { dayKey } from '@/lib/time';
import { useParentLink } from '../parent';
import { ParentRequestNote, ParentStatusBadge, ParentStrip, useGuardian } from '../shared';
import { DueCard } from './due';
import { FeelUnwellSheet, PrivacyLine, useContacts } from './shared';
import { bmi, dueItems, goalsMet, habitStreak, requestChange, useHealth } from './store';
import type { RecordField } from './types';

type Detail = 'allergies' | 'conditions' | 'medication' | 'contacts' | 'doctor';
const FIELDS: RecordField[] = ['allergies', 'conditions', 'medication', 'contacts', 'doctor', 'other'];

/* ───────────── Ask to correct something ───────────── */

function ChangeSheet({ open, field, onClose }: { open: boolean; field: RecordField; onClose: () => void }) {
  const t = useT();
  const guardian = useGuardian();
  const [picked, setPicked] = useState<RecordField | null>(null);
  const [text, setText] = useState('');
  const current = picked ?? field;
  const valid = text.trim().length >= 6;
  const send = useAction(() => requestChange(current, text));

  const close = () => {
    setPicked(null);
    setText('');
    onClose();
  };
  const submit = async () => {
    await send.run();
    close();
    toast(t('health.change.sent', { parent: guardian.name }), { tone: 'success' });
  };

  return (
    <BottomSheet
      open={open}
      onClose={close}
      title={t('health.change.title')}
      footer={
        <Button block disabled={!valid} loading={send.pending} onClick={submit}>
          {t('health.change.send', { parent: guardian.name })}
        </Button>
      }
    >
      <div className="space-y-4 pb-2">
        <p className="text-caption text-ink2">{t('health.change.body', { parent: guardian.name })}</p>
        <SelectField label={t('health.change.field')} value={current} onChange={(e) => setPicked(e.target.value as RecordField)} options={FIELDS.map((f) => ({ value: f, label: t(`health.field.${f}`) }))} />
        <TextArea label={t('health.change.what')} rows={3} maxLength={240} value={text} onChange={(e) => setText(e.target.value)} placeholder={t('health.change.placeholder')} hint={t('health.change.hint')} />
      </div>
    </BottomSheet>
  );
}

/* ───────────── Record details ───────────── */

function Block({ label, children }: { label: string; children: string }) {
  return (
    <div>
      <p className="text-micro font-semibold uppercase tracking-wide text-ink3">{label}</p>
      <p className="auto-dir mt-1 text-body text-ink">{children}</p>
    </div>
  );
}

function RecordSheet({ detail, onClose, onCorrect }: { detail: Detail | null; onClose: () => void; onCorrect: (field: RecordField) => void }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const guardian = useGuardian();
  const record = useHealth((s) => s.record);
  const contacts = useContacts();
  if (!detail) return null;

  return (
    <BottomSheet
      open
      onClose={onClose}
      title={t(`health.record.${detail}`)}
      footer={
        <Button variant="ghost" block onClick={() => onCorrect(detail)}>
          {t('health.change.open')}
        </Button>
      }
    >
      <div className="space-y-5 pb-2">
        {detail === 'allergies' &&
          record.allergies.map((a) => (
            <div key={a.id} className="space-y-3.5">
              <div className="flex items-center gap-2">
                <h3 className="auto-dir min-w-0 flex-1 text-title font-bold text-ink">{L(a.name)}</h3>
                <Badge tone="warning">{L(a.severity)}</Badge>
              </div>
              <Block label={t('health.record.reaction')}>{L(a.reaction)}</Block>
              <Block label={t('health.record.schoolPlan')}>{L(a.plan)}</Block>
            </div>
          ))}
        {detail === 'conditions' &&
          record.conditions.map((c) => (
            <div key={c.id} className="space-y-3.5">
              <h3 className="auto-dir text-title font-bold text-ink">{L(c.name)}</h3>
              <Block label={t('health.record.about')}>{L(c.note)}</Block>
              <Block label={t('health.record.ifNeeded')}>{L(c.plan)}</Block>
            </div>
          ))}
        {detail === 'medication' &&
          record.medication.map((m) => (
            <div key={m.id} className="space-y-3.5">
              <h3 className="auto-dir text-title font-bold text-ink">{L(m.name)}</h3>
              <Block label={t('health.record.dose')}>{L(m.dose)}</Block>
              <Block label={t('health.record.when')}>{L(m.when)}</Block>
              <Block label={t('health.record.kept')}>{L(m.kept)}</Block>
            </div>
          ))}
        {detail === 'contacts' && (
          <>
            <ListGroup>
              {contacts.map((c) => (
                <div key={c.id} className="flex items-center gap-3 px-4 py-3">
                  <IconTile icon={Phone} tone={c.primary ? 'green' : 'slate'} />
                  <div className="min-w-0 flex-1">
                    <p className="auto-dir truncate text-body font-semibold text-ink">{c.name}</p>
                    <p className="truncate text-caption text-ink3">{c.relation}</p>
                    <p className="tnum text-caption font-medium text-ink2">
                      <bdi dir="ltr">{c.phone}</bdi>
                    </p>
                  </div>
                  {c.primary && <Badge tone="success">{t('health.record.firstCall')}</Badge>}
                </div>
              ))}
            </ListGroup>
            <p className="text-caption text-ink3">{t('health.record.contactsUpdated', { when: fmt.dateLong(record.contactsUpdatedAt), parent: guardian.name })}</p>
          </>
        )}
        {detail === 'doctor' && (
          <ListGroup>
            <KeyValue label={t('health.record.doctorName')} value={L(record.doctor.name)} />
            <KeyValue label={t('health.record.clinic')} value={L(record.doctor.clinic)} />
            <KeyValue label={t('health.record.phone')} value={<span className="tnum" dir="ltr">{record.doctor.phone}</span>} />
          </ListGroup>
        )}
      </div>
    </BottomSheet>
  );
}

/* ───────────── Changes to the record ───────────── */

function Changes() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const guardian = useGuardian();
  const changes = useHealth((s) => s.changes);
  const history = useHealth((s) => s.record.history);
  const requests = useParentLink((s) => s.requests);
  const school = useHealth((s) => s.nurse.role);

  // a withdrawn request disappears: the learner is back to "not asked"
  const asked = changes
    .map((c) => ({ change: c, request: requests.find((r) => r.area === 'health' && r.kind === 'recordChange' && r.refId === c.id) }))
    .filter((x) => x.request && x.request.status !== 'cancelled');
  const waiting = asked.find((x) => x.request?.status === 'pending');

  return (
    <section className="space-y-3">
      <SectionHeader title={t('health.changes.title')} />
      {waiting && <ParentRequestNote request={waiting.request} />}
      <ListGroup>
        {asked.map(({ change, request }) => (
          <div key={change.id} className="flex items-start gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="text-caption font-semibold text-ink2">{t('health.changes.youAsked', { field: t(`health.field.${change.field}`) })}</p>
              <p className="auto-dir mt-0.5 text-body text-ink">{change.text}</p>
              <p className="tnum mt-0.5 text-caption text-ink3">{change.applied && change.appliedAt ? t('health.changes.appliedOn', { parent: guardian.name, when: fmt.when(change.appliedAt) }) : fmt.rel(change.at)}</p>
            </div>
            {change.applied ? (
              <Badge tone="success" icon={CheckCircle2}>
                {t('health.changes.applied')}
              </Badge>
            ) : (
              request && <ParentStatusBadge status={request.status} />
            )}
          </div>
        ))}
        {history.slice(0, 4).map((h) => (
          <div key={h.id} className="flex items-start gap-3 px-4 py-3">
            <History size={16} className="mt-1 shrink-0 text-ink4" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="auto-dir text-body text-ink">{L(h.text)}</p>
              <p className="tnum mt-0.5 text-caption text-ink3">
                {h.by === 'parent' ? guardian.name : L(school)} · {fmt.dateLong(h.at)}
              </p>
            </div>
          </div>
        ))}
      </ListGroup>
    </section>
  );
}

/* ───────────── Screen ───────────── */

function Vital({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div className="min-w-0 px-4 py-3">
      <p className="truncate text-micro font-semibold uppercase tracking-wide text-ink3">{label}</p>
      <p className="tnum mt-0.5 text-title font-bold text-ink">
        {value}
        {unit && <span className="text-caption font-semibold text-ink3"> {unit}</span>}
      </p>
    </div>
  );
}

function HomeSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <Skeleton className="h-44 w-full rounded-card" />
      <Skeleton className="h-28 w-full rounded-card" />
      <SkeletonList rows={4} />
    </div>
  );
}

export function HealthHome() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const screen = useScreenState('life.health.home');
  const state = useHealth();
  const contacts = useContacts();
  const [unwell, setUnwell] = useState(false);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [change, setChange] = useState<RecordField | null>(null);

  const due = useMemo(() => dueItems(state), [state]);
  const { record, habits } = state;
  const latest = state.measurements[state.measurements.length - 1];
  const todayLog = habits.log.find((l) => l.day === dayKey(new Date()));
  const met = goalsMet(todayLog, habits.targets);
  const streak = habitStreak(habits);
  const done = state.vaccines.filter((v) => v.status === 'done').length;
  const open = state.vaccines.length - done;
  const lastVisit = state.visits[0];
  const one = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

  return (
    <Screen bar={<NavBar title={t('health.title')} fallback="/lifestyle" />}>
      <StateSwitch {...screen} skeleton={<HomeSkeleton />}>
        <section className="space-y-3">
          <SectionHeader title={t('health.home.next')} />
          {due[0] ? (
            <DueCard item={due[0]} />
          ) : (
            <Notice tone="success" icon={CheckCircle2} title={t('health.home.allClearTitle')}>
              {t('health.home.allClearBody')}
            </Notice>
          )}
          {due.slice(1, 3).map((d) => (
            <p key={d.key} className="flex items-center gap-2 text-caption text-ink3">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-line2" aria-hidden />
              <span className="auto-dir tnum min-w-0 flex-1 truncate">
                {t('health.home.then', { what: L(d.title), when: fmt.when(d.at, false) })}
              </span>
            </p>
          ))}
          <Button variant="outline" block icon={Stethoscope} onClick={() => setUnwell(true)}>
            {t('health.unwell.title')}
          </Button>
        </section>

        <section className="space-y-3">
          <SectionHeader title={t('health.record.title')} action={t('health.change.short')} onAction={() => setChange('other')} />
          <div className="overflow-hidden rounded-card border border-line bg-surface">
            <div className="grid grid-cols-2 divide-x divide-line rtl:divide-x-reverse">
              <Vital label={t('health.record.blood')} value={record.bloodType} />
              <Vital label={t('health.record.bmi')} value={latest ? bmi(latest).toFixed(1) : '–'} />
            </div>
            <div className="grid grid-cols-2 divide-x divide-line border-t border-line rtl:divide-x-reverse">
              <Vital label={t('health.record.height')} value={latest ? one(latest.heightCm) : '–'} unit={t('health.unit.cm')} />
              <Vital label={t('health.record.weight')} value={latest ? one(latest.weightKg) : '–'} unit={t('health.unit.kg')} />
            </div>
            {latest && (
              <p className="auto-dir tnum border-t border-line px-4 py-2 text-caption text-ink3">{t('health.record.measured', { when: fmt.dateLong(latest.at), label: L(latest.label) })}</p>
            )}
          </div>
          <ListGroup>
            <ListRow
              leading={<IconTile icon={ShieldAlert} tone="amber" />}
              title={t('health.record.allergies')}
              subtitle={record.allergies.length ? record.allergies.map((a) => L(a.name)).join(t('health.sep')) : t('health.record.none')}
              chevron
              onClick={() => setDetail('allergies')}
            />
            <ListRow
              leading={<IconTile icon={Wind} tone="cyan" />}
              title={t('health.record.conditions')}
              subtitle={record.conditions.length ? record.conditions.map((c) => L(c.name)).join(t('health.sep')) : t('health.record.none')}
              chevron
              onClick={() => setDetail('conditions')}
            />
            <ListRow
              leading={<IconTile icon={Pill} tone="blue" />}
              title={t('health.record.medication')}
              subtitle={record.medication.length ? record.medication.map((m) => `${L(m.name)} · ${L(m.dose)}`).join(t('health.sep')) : t('health.record.none')}
              chevron
              onClick={() => setDetail('medication')}
            />
            <ListRow
              leading={<IconTile icon={Phone} tone="green" />}
              title={t('health.record.contacts')}
              subtitle={
                <>
                  {contacts[0] ? `${contacts[0].name} · ${contacts[0].relation}` : t('health.record.none')}
                  <span className="tnum block">{t('health.record.updated', { when: fmt.day(record.contactsUpdatedAt) })}</span>
                </>
              }
              chevron
              onClick={() => setDetail('contacts')}
            />
            <ListRow leading={<IconTile icon={UserRound} tone="slate" />} title={t('health.record.doctor')} subtitle={`${L(record.doctor.name)} · ${L(record.doctor.clinic)}`} chevron onClick={() => setDetail('doctor')} />
          </ListGroup>
          <PrivacyLine />
        </section>

        <section className="space-y-3">
          <SectionHeader title={t('health.plan.title')} />
          <Card onClick={() => navigate('/lifestyle/health/plan')}>
            <span className="flex items-center gap-3.5">
              <StatRing value={(met / 4) * 100} size={52} stroke={5} tone={met === 4 ? 'success' : 'cyan'} label={t('health.plan.todayMet', { met })}>
                <span className="text-caption font-bold">{met}/4</span>
              </StatRing>
              <span className="min-w-0 flex-1">
                <span className="auto-dir block truncate text-body font-semibold text-ink">{L(habits.title)}</span>
                <span className="tnum mt-0.5 block text-caption text-ink3">{t('health.plan.todayMet', { met })}</span>
                <span className="tnum mt-0.5 block text-caption font-semibold text-ink2">{streak > 0 ? t('health.plan.streak', { count: streak }) : t('health.plan.streakStart')}</span>
              </span>
              <ChevronEnd />
            </span>
          </Card>
        </section>

        <section className="space-y-3">
          <SectionHeader title={t('health.home.more')} />
          <ListGroup>
            <ListRow
              leading={<IconTile icon={Syringe} tone="red" />}
              title={t('health.vaccines.title')}
              subtitle={open > 0 ? t('health.home.vaccinesDue', { done, open }) : t('health.home.vaccinesDone', { done })}
              chevron
              onClick={() => navigate('/lifestyle/health/vaccinations')}
            />
            <ListRow
              leading={<IconTile icon={HeartPulse} tone="cyan" />}
              title={t('health.visits.title')}
              subtitle={lastVisit ? t('health.home.visitsLine', { count: state.visits.length, when: fmt.rel(lastVisit.at) }) : t('health.home.visitsNone')}
              chevron
              onClick={() => navigate('/lifestyle/health/visits')}
            />
            <ListRow leading={<IconTile icon={Ruler} tone="blue" />} title={t('health.measures.title')} subtitle={t('health.home.measuresLine', { count: state.measurements.length })} chevron onClick={() => navigate('/lifestyle/health/measurements')} />
            <ListRow
              leading={<IconTile icon={FolderOpen} tone="slate" />}
              title={t('health.documents.title')}
              subtitle={state.documents.length ? t('health.home.documentsLine', { count: state.documents.length }) : t('health.home.documentsNone')}
              chevron
              onClick={() => navigate('/lifestyle/health/documents')}
            />
          </ListGroup>
        </section>

        <Changes />

        <ParentStrip what={t('health.parentNote')} />
      </StateSwitch>

      <FeelUnwellSheet open={unwell} onClose={() => setUnwell(false)} />
      <RecordSheet
        detail={detail}
        onClose={() => setDetail(null)}
        onCorrect={(field) => {
          setDetail(null);
          setChange(field);
        }}
      />
      <ChangeSheet open={change != null} field={change ?? 'other'} onClose={() => setChange(null)} />
    </Screen>
  );
}
