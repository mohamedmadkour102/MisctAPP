import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Armchair, Bus, Check, Clapperboard, Clock, Library, Minus, Plus, Projector, Send, Ticket } from 'lucide-react';
import { BottomSheet, Button, Checkbox, Chip, IconButton, KeyValue, ListGroup, ListRow, Notice, ProgressBar, TextArea, toast, useAction } from '@/components';
import { useFmt, useL, useT } from '@/i18n';
import { useMoney } from '../kit';
import { useParentRequestFor } from '../parent';
import { ParentRequestNote, useGuardian } from '../shared';
import { Cover } from './art';
import { Stars, useLength, useTeacher } from './shared';
import { askEventPermission, attendEvent, eventEnded, isWatch, leaveEvent, logProgress, saveReflection, seatsLeft, setGoal, useCulture } from './store';
import type { CultureEvent, Entry, Recommendation } from './types';

/* ───────────── Log progress ───────────── */

function ProgressBody({ rec, entry, onClose }: { rec: Recommendation; entry?: Entry; onClose: () => void }) {
  const t = useT();
  const L = useL();
  const watch = isWatch(rec);
  const step = watch ? 10 : rec.length <= 40 ? 1 : 10;
  const [value, setValue] = useState(entry?.progress ?? 0);
  const clamp = (n: number) => Math.max(0, Math.min(rec.length, Math.round(n)));
  const save = useAction(
    (to: number) => {
      const finished = logProgress(rec.id, to);
      toast(finished ? t(watch ? 'culture.progress.finishedWatch' : 'culture.progress.finishedRead', { title: L(rec.title) }) : t('culture.progress.saved'), { tone: 'success' });
      onClose();
    },
    { offlineOk: true },
  );
  return (
    <BottomSheet
      open
      onClose={onClose}
      title={t(watch ? 'culture.progress.titleWatch' : 'culture.progress.titleRead')}
      subtitle={L(rec.title)}
      footer={
        <div className="grid grid-cols-2 gap-2.5">
          <Button variant="outline" icon={Check} disabled={save.pending} onClick={() => save.run(rec.length)}>
            {t('culture.progress.finishedIt')}
          </Button>
          <Button loading={save.pending} disabled={value === (entry?.progress ?? 0)} onClick={() => save.run(value)}>
            {t('common.save')}
          </Button>
        </div>
      }
    >
      <div className="space-y-4 pt-2">
        <div className="flex items-center justify-between gap-3">
          <IconButton icon={Minus} label={t('culture.progress.less', { n: step })} onClick={() => setValue((v) => clamp(v - step))} disabled={value <= 0} className="border border-line2" />
          <label className="min-w-0 flex-1 text-center">
            <span className="block text-caption text-ink3">{t(watch ? 'culture.progress.minuteReached' : 'culture.progress.pageReached')}</span>
            <span className="mt-1 flex items-baseline justify-center gap-1.5">
              <input
                type="number"
                inputMode="numeric"
                dir="ltr"
                min={0}
                max={rec.length}
                value={value}
                onChange={(e) => setValue(clamp(Number(e.target.value) || 0))}
                className="tnum w-24 rounded-ctl border border-line2 bg-surface py-1.5 text-center text-display font-bold text-ink focus:border-cyan focus:outline-none focus:ring-2 focus:ring-cyan/25"
              />
              <span className="tnum text-body text-ink3">{t('culture.progress.of', { total: rec.length })}</span>
            </span>
          </label>
          <IconButton icon={Plus} label={t('culture.progress.more', { n: step })} onClick={() => setValue((v) => clamp(v + step))} disabled={value >= rec.length} className="border border-line2" />
        </div>
        <ProgressBar value={(value / rec.length) * 100} thick label={t('culture.progress.label')} />
        <p className="tnum text-center text-caption text-ink3">
          {value >= rec.length
            ? t('culture.progress.atEnd')
            : watch
              ? t('culture.progress.leftWatch', { count: rec.length - value })
              : t('culture.progress.leftRead', { count: rec.length - value })}
        </p>
      </div>
    </BottomSheet>
  );
}

export function ProgressSheet({ open, ...rest }: { open: boolean; rec: Recommendation; entry?: Entry; onClose: () => void }) {
  return open ? <ProgressBody {...rest} /> : null;
}

/* ───────────── Rate and reflect ───────────── */

const REFLECTION_MAX = 400;

function ReflectionBody({ rec, entry, onClose }: { rec: Recommendation; entry?: Entry; onClose: () => void }) {
  const t = useT();
  const L = useL();
  const teacher = useTeacher(rec.teacherId);
  const [rating, setRating] = useState(entry?.rating ?? 0);
  const [text, setText] = useState(entry?.reflection ? L(entry.reflection) : '');
  const [send, setSend] = useState(true);
  const willSend = send && text.trim().length > 0;
  const save = useAction(() => {
    saveReflection(rec.id, rating, text, willSend);
    toast(willSend ? t('culture.reflect.sent', { name: teacher.name }) : t('culture.reflect.saved'), { tone: 'success' });
    onClose();
  });
  return (
    <BottomSheet
      open
      onClose={onClose}
      title={t('culture.reflect.title')}
      subtitle={L(rec.title)}
      footer={
        <Button block icon={willSend ? Send : undefined} loading={save.pending} disabled={rating < 1} onClick={() => save.run()}>
          {willSend ? t('culture.reflect.sendTo', { name: teacher.name }) : t('common.save')}
        </Button>
      }
    >
      <div className="space-y-4 pt-1">
        <div>
          <p className="text-caption font-semibold text-ink2">{t('culture.reflect.rating')}</p>
          <Stars value={rating} onChange={setRating} className="mx-auto mt-1 max-w-[300px]" />
        </div>
        <TextArea
          label={t('culture.reflect.label')}
          optional={t('common.optional')}
          placeholder={t(isWatch(rec) ? 'culture.reflect.placeholderWatch' : 'culture.reflect.placeholderRead')}
          hint={t('culture.reflect.count', { n: text.length, max: REFLECTION_MAX })}
          maxLength={REFLECTION_MAX}
          rows={5}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <Checkbox checked={send} onChange={setSend} disabled={!text.trim()}>
          {t('culture.reflect.sendToggle', { name: teacher.name })}
        </Checkbox>
      </div>
    </BottomSheet>
  );
}

export function ReflectionSheet({ open, ...rest }: { open: boolean; rec: Recommendation; entry?: Entry; onClose: () => void }) {
  return open ? <ReflectionBody {...rest} /> : null;
}

/* ───────────── Reading goal ───────────── */

const GOALS = [6, 12, 18, 24];

function GoalBody({ onClose }: { onClose: () => void }) {
  const t = useT();
  const goal = useCulture((s) => s.goal);
  const [value, setValue] = useState(goal ?? 12);
  const save = useAction(
    (next: number | null) => {
      setGoal(next);
      toast(next == null ? t('culture.goal.removed') : t('culture.goal.saved', { count: next }), { tone: 'success' });
      onClose();
    },
    { offlineOk: true },
  );
  return (
    <BottomSheet
      open
      onClose={onClose}
      title={t('culture.goal.sheetTitle')}
      subtitle={t('culture.goal.sheetSubtitle')}
      footer={
        <div className="space-y-2">
          <Button block loading={save.pending} onClick={() => save.run(value)}>
            {t('culture.goal.set', { count: value })}
          </Button>
          {goal != null && (
            <Button block variant="ghost" disabled={save.pending} onClick={() => save.run(null)}>
              {t('culture.goal.remove')}
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-4 pt-2">
        <div className="flex items-center justify-center gap-4">
          <IconButton icon={Minus} label={t('culture.goal.fewer')} onClick={() => setValue((v) => Math.max(1, v - 1))} disabled={value <= 1} className="border border-line2" />
          <p className="w-24 text-center">
            <span className="tnum block text-hero font-bold text-ink">{value}</span>
            <span className="block text-caption text-ink3">{t('culture.goal.unit', { count: value })}</span>
          </p>
          <IconButton icon={Plus} label={t('culture.goal.more')} onClick={() => setValue((v) => Math.min(60, v + 1))} disabled={value >= 60} className="border border-line2" />
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {GOALS.map((g) => (
            <Chip key={g} selected={value === g} onClick={() => setValue(g)}>
              <span className="tnum">{g}</span>
            </Chip>
          ))}
        </div>
        <p className="tnum text-center text-caption text-ink3">{t('culture.goal.pace', { count: Math.max(1, Math.round(36 / value)) })}</p>
      </div>
    </BottomSheet>
  );
}

export function GoalSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return open ? <GoalBody onClose={onClose} /> : null;
}

/* ───────────── A school event ───────────── */

export function EventSheet({ event, onClose, linkRec = true }: { event?: CultureEvent; onClose: () => void; linkRec?: boolean }) {
  return event ? <EventBody event={event} onClose={onClose} linkRec={linkRec} /> : null;
}

function EventBody({ event, onClose, linkRec }: { event: CultureEvent; onClose: () => void; linkRec: boolean }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const money = useMoney();
  const navigate = useNavigate();
  const guardian = useGuardian();
  const rec = useCulture((s) => (event.recId ? s.recs.find((r) => r.id === event.recId) : undefined));
  const length = useLength();
  const request = useParentRequestFor('culture', event.id, 'eventPermission');
  const ended = eventEnded(event);
  const left = seatsLeft(event);
  const seated = event.seats != null;
  const full = left === 0 && !event.going;
  const asking = request?.status === 'pending';

  const attend = useAction(() => {
    if (attendEvent(event.id)) toast(t(seated ? 'culture.events.booked' : 'culture.events.goingToast', { when: fmt.when(event.at) }), { tone: 'success' });
    else toast(t('culture.events.fullToast'), { tone: 'danger' });
  });
  const ask = useAction(() => askEventPermission(event.id), { success: t('culture.events.asked', { name: guardian.name }) });
  const leave = useAction(() => leaveEvent(event.id), { success: t(seated ? 'culture.events.seatReleased' : 'culture.events.notGoingToast') });

  let footer: ReactNode = null;
  if (!ended) {
    if (event.going) {
      footer = (
        <Button block variant="dangerTonal" loading={leave.pending} onClick={() => leave.run()}>
          {t(seated ? 'culture.events.cancelSeat' : 'culture.events.cancelGoing')}
        </Button>
      );
    } else if (event.needsParent) {
      footer = (
        <Button block icon={Send} loading={ask.pending} disabled={asking || full} onClick={() => ask.run()}>
          {t('culture.events.ask', { name: guardian.name })}
        </Button>
      );
    } else {
      footer = (
        <Button block icon={seated ? Ticket : Check} loading={attend.pending} disabled={full} onClick={() => attend.run()}>
          {t(full ? 'culture.events.full' : seated ? 'culture.events.book' : 'culture.events.going')}
        </Button>
      );
    }
  }

  return (
    <BottomSheet open onClose={onClose} title={L(event.title)} subtitle={t(`culture.events.kind.${event.kind}`)} footer={footer}>
      <div className="space-y-4">
        {ended ? (
          <Notice tone="info" icon={Clock}>
            {t('culture.events.ended')}
          </Notice>
        ) : event.going ? (
          <Notice tone="success" icon={Check} title={t(seated ? 'culture.events.youBooked' : 'culture.events.youGoing')}>
            {t('culture.events.inCalendar')}
          </Notice>
        ) : null}
        {!ended && !event.going && event.needsParent && <ParentRequestNote request={request?.status === 'approved' ? undefined : request} />}
        {!ended && !event.going && event.needsParent && !asking && (
          <Notice tone="warning" icon={Bus}>
            {t('culture.events.needsParent', { name: guardian.name })}
          </Notice>
        )}

        <p className="auto-dir text-body text-ink2">{L(event.about)}</p>

        <ListGroup>
          <KeyValue label={t('culture.events.when')} value={<span className="tnum">{fmt.when(event.at)}</span>} />
          <KeyValue label={t('culture.events.length')} value={<span className="tnum">{fmt.duration(event.minutes * 60)}</span>} />
          <KeyValue label={t('culture.events.where')} value={L(event.venue)} />
          {left != null && <KeyValue label={t('culture.events.seats')} value={<span className="tnum">{t('culture.events.seatsOf', { left, total: event.seats ?? 0 })}</span>} />}
          {event.fee != null && <KeyValue label={t('culture.events.fee')} value={<span className="tnum">{money(event.fee)}</span>} />}
        </ListGroup>

        {rec && linkRec && (
          <ListGroup>
            <ListRow
              leading={<Cover rec={rec} size="sm" />}
              title={L(rec.title)}
              subtitle={`${L(rec.creator)} · ${length(rec)}`}
              chevron
              onClick={() => {
                onClose();
                navigate(`/lifestyle/culture/${rec.id}`);
              }}
            />
          </ListGroup>
        )}
      </div>
    </BottomSheet>
  );
}

/** Small icon set for event rows and screening lines. */
export const EVENT_ICON = { filmClub: Projector, bookFair: Library, theatre: Armchair, festival: Clapperboard } as const;
