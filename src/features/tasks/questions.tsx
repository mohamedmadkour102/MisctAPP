import { useMemo, useState } from 'react';
import { Check, ChevronDown, CornerDownRight, X } from 'lucide-react';
import { BottomSheet, Button, QuizOption, TextField, cn, type OptionState } from '@/components';
import { useL, useT } from '@/i18n';
import type { Answer, ID, MatchPair, Question } from '@/data/types';
import { hash, prng } from '@/lib/ids';
import { isAnswered, isCorrect } from '@/lib/scoring';

/* ───────────── Helpers ───────────── */

/** A, B, C… (أ، ب، ج… in Arabic). */
export function useMarkers(): string[] {
  const t = useT();
  return useMemo(() => Array.from(t('tasks.q.markers')), [t]);
}

/** Right-hand items of a matching question, shuffled once per attempt (stable across refreshes). */
export function matchOrder(seed: string, q: Question): MatchPair[] {
  const source = q.pairs ?? [];
  const list = [...source];
  const rnd = prng(hash(`${seed}:${q.id}`));
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  // never show the answer key by accident
  if (list.length > 1 && list.every((p, i) => p.id === source[i].id)) list.push(list.shift()!);
  return list;
}

export const countAnswered = (questions: Question[], answers: Record<ID, Answer>) => questions.reduce((n, q) => n + (isAnswered(q, answers[q.id]) ? 1 : 0), 0);

function optionReviewState(q: Question, answer: Answer | undefined, optionId: ID): OptionState {
  const picked = answer?.optionIds?.includes(optionId) ?? false;
  const right = q.correctOptionIds?.includes(optionId) ?? false;
  if (picked && right) return 'correct';
  if (picked) return 'wrong';
  if (right) return 'missed';
  return 'idle';
}

/** "Multiple choice · 2 points" */
export function QuestionMeta({ question: q, className }: { question: Question; className?: string }) {
  const t = useT();
  return (
    <p className={cn('overline flex flex-wrap items-center gap-x-2', className)}>
      <span>{t(`tasks.q.type.${q.type}`)}</span>
      <span aria-hidden>·</span>
      <span className="tnum">{t('tasks.q.points', { count: q.points })}</span>
    </p>
  );
}

/* ───────────── True / false tile ───────────── */

const tileStyles: Record<OptionState, string> = {
  idle: 'border-line2 bg-surface',
  selected: 'border-cyan bg-tint-cyan',
  correct: 'border-success bg-tint-green',
  wrong: 'border-danger bg-tint-red',
  missed: 'border-success border-dashed bg-surface',
};
const tileIconStyles: Record<OptionState, string> = {
  idle: 'bg-tint-slate text-ink2',
  selected: 'bg-cyan-ink text-surface',
  correct: 'bg-success text-white',
  wrong: 'bg-danger text-white',
  missed: 'bg-tint-green text-success-ink',
};

function TfTile({ value, label, state, tag, onClick, disabled }: { value: 'true' | 'false'; label: string; state: OptionState; tag?: string; onClick?: () => void; disabled?: boolean }) {
  const Icon = value === 'true' ? Check : X;
  return (
    <button
      type="button"
      role="radio"
      aria-checked={state === 'selected' || state === 'correct' || state === 'wrong'}
      disabled={disabled}
      onClick={onClick}
      className={cn('flex min-h-[104px] flex-col items-center justify-center gap-2 rounded-card border px-3 py-4 text-center transition-colors', tileStyles[state], !disabled && 'press')}
    >
      <span className={cn('grid h-10 w-10 place-items-center rounded-full transition-colors', tileIconStyles[state])}>
        <Icon size={20} strokeWidth={2.6} aria-hidden />
      </span>
      <span className="text-heading font-bold text-ink">{label}</span>
      {tag && <span className={cn('text-micro font-semibold', state === 'wrong' ? 'text-danger-ink' : 'text-success-ink')}>{tag}</span>}
    </button>
  );
}

/* ───────────── Answering ───────────── */

interface InputProps {
  question: Question;
  answer?: Answer;
  onChange: (answer: Answer) => void;
  /** Attempt id — seeds the stable shuffle of matching questions. */
  seed: string;
}

export function QuestionInput(props: InputProps) {
  switch (props.question.type) {
    case 'mcq':
      return <ChoiceInput {...props} />;
    case 'tf':
      return <TrueFalseInput {...props} />;
    case 'multi':
      return <MultiInput {...props} />;
    case 'short':
      return <ShortInput key={props.question.id} {...props} />;
    case 'matching':
      return <MatchingInput {...props} />;
  }
}

function Prompt({ children }: { children: string }) {
  return <p className="text-caption font-medium text-ink3">{children}</p>;
}

function ChoiceInput({ question: q, answer, onChange }: InputProps) {
  const t = useT();
  const L = useL();
  const markers = useMarkers();
  const picked = answer?.optionIds?.[0];
  return (
    <div className="space-y-2.5">
      <Prompt>{t('tasks.q.chooseOne')}</Prompt>
      <div role="radiogroup" aria-label={t('tasks.q.chooseOne')} className="space-y-2.5">
        {(q.options ?? []).map((o, i) => (
          <QuizOption key={o.id} marker={markers[i]} label={L(o.text)} state={picked === o.id ? 'selected' : 'idle'} onClick={() => onChange({ optionIds: [o.id] })} />
        ))}
      </div>
    </div>
  );
}

function TrueFalseInput({ question: q, answer, onChange }: InputProps) {
  const t = useT();
  const L = useL();
  const picked = answer?.optionIds?.[0];
  return (
    <div className="space-y-2.5">
      <Prompt>{t('tasks.q.chooseTf')}</Prompt>
      <div role="radiogroup" aria-label={t('tasks.q.chooseTf')} className="grid grid-cols-2 gap-3">
        {(q.options ?? []).map((o) => (
          <TfTile key={o.id} value={o.id === 'true' ? 'true' : 'false'} label={L(o.text)} state={picked === o.id ? 'selected' : 'idle'} onClick={() => onChange({ optionIds: [o.id] })} />
        ))}
      </div>
    </div>
  );
}

function MultiInput({ question: q, answer, onChange }: InputProps) {
  const t = useT();
  const L = useL();
  const markers = useMarkers();
  const picked = answer?.optionIds ?? [];
  const toggle = (id: ID) => onChange({ optionIds: picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id] });
  return (
    <div className="space-y-2.5">
      <Prompt>{t('tasks.q.chooseMany')}</Prompt>
      <div role="group" aria-label={t('tasks.q.chooseMany')} className="space-y-2.5">
        {(q.options ?? []).map((o, i) => (
          <QuizOption key={o.id} multi marker={markers[i]} label={L(o.text)} state={picked.includes(o.id) ? 'selected' : 'idle'} onClick={() => toggle(o.id)} />
        ))}
      </div>
    </div>
  );
}

function ShortInput({ question: q, answer, onChange }: InputProps) {
  const t = useT();
  const [value, setValue] = useState(answer?.text ?? '');
  const accepted = q.acceptedAnswers ?? [];
  const numeric = accepted.some((a) => /^\+?\d+([.,]\d+)?$/.test(a.trim())) && !accepted.some((a) => /^[-−]/.test(a.trim()));
  const saved = value.trim().length > 0;
  return (
    <TextField
      label={t('tasks.q.yourAnswer')}
      value={value}
      onChange={(e) => {
        setValue(e.target.value);
        onChange({ text: e.target.value });
      }}
      placeholder={t('tasks.q.shortPlaceholder')}
      hint={saved ? t('tasks.q.shortSaved') : t('tasks.q.shortHint')}
      inputMode={numeric ? 'decimal' : 'text'}
      enterKeyHint="done"
      autoComplete="off"
      autoCapitalize="off"
      autoCorrect="off"
      spellCheck={false}
      dir="auto"
      maxLength={80}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur();
      }}
      trailing={saved ? <Check size={18} className="text-success-ink" aria-hidden /> : undefined}
    />
  );
}

function MatchingInput({ question: q, answer, onChange, seed }: InputProps) {
  const t = useT();
  const L = useL();
  const markers = useMarkers();
  const pairs = q.pairs ?? [];
  const rights = useMemo(() => matchOrder(seed, q), [seed, q]);
  const chosen = answer?.pairs ?? {};
  const [activeId, setActiveId] = useState<ID | null>(null);
  const active = pairs.find((p) => p.id === activeId);
  const matched = pairs.filter((p) => chosen[p.id]).length;
  const rightOf = (id?: ID) => pairs.find((p) => p.id === id)?.right;
  const ownerOf = (rightId: ID) => pairs.find((p) => chosen[p.id] === rightId);

  const assign = (leftId: ID, rightId: ID) => {
    const next: Record<ID, ID> = {};
    // a right-hand item can only be used once: taking it moves it
    for (const [k, v] of Object.entries(chosen)) if (v !== rightId && k !== leftId) next[k] = v;
    next[leftId] = rightId;
    onChange({ pairs: next });
    setActiveId(null);
  };
  const clear = (leftId: ID) => {
    const next = { ...chosen };
    delete next[leftId];
    onChange({ pairs: next });
    setActiveId(null);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-3">
        <Prompt>{t('tasks.q.matchPrompt')}</Prompt>
        <span className="tnum shrink-0 text-caption font-semibold text-ink2">{t('tasks.q.matchedOf', { n: matched, total: pairs.length })}</span>
      </div>
      <ul className="space-y-2.5">
        {pairs.map((p, i) => {
          const right = rightOf(chosen[p.id]);
          return (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => setActiveId(p.id)}
                aria-haspopup="dialog"
                aria-label={right ? t('tasks.q.matchRowSet', { left: L(p.left), right: L(right) }) : t('tasks.q.matchRowEmpty', { left: L(p.left) })}
                className={cn('press flex min-h-[64px] w-full items-center gap-3 rounded-card border px-3.5 py-3 text-start transition-colors', right ? 'border-cyan bg-tint-cyan' : 'border-line2 bg-surface')}
              >
                <span className={cn('tnum grid h-7 w-7 shrink-0 place-items-center rounded-full border text-caption font-bold', right ? 'border-cyan-ink bg-cyan-ink text-surface' : 'border-line2 text-ink3')}>{i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="auto-dir block text-body font-semibold text-ink">{L(p.left)}</span>
                  <span className={cn('auto-dir mt-0.5 flex items-center gap-1.5 text-caption', right ? 'font-semibold text-cyan-ink' : 'text-ink3')}>
                    <CornerDownRight size={13} aria-hidden className="shrink-0 rtl:-scale-x-100" />
                    <span className="auto-dir min-w-0">{right ? L(right) : t('tasks.q.matchChoose')}</span>
                  </span>
                </span>
                <ChevronDown size={18} className="shrink-0 text-ink3" aria-hidden />
              </button>
            </li>
          );
        })}
      </ul>

      <BottomSheet
        open={!!active}
        onClose={() => setActiveId(null)}
        title={t('tasks.q.matchSheetTitle')}
        subtitle={active ? L(active.left) : undefined}
        footer={
          active && chosen[active.id] ? (
            <Button variant="outline" block onClick={() => clear(active.id)}>
              {t('tasks.q.matchClear')}
            </Button>
          ) : undefined
        }
      >
        {active && (
          <div role="radiogroup" aria-label={t('tasks.q.matchSheetTitle')} className="space-y-2.5">
            {rights.map((r, i) => {
              const owner = ownerOf(r.id);
              const mine = owner?.id === active.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  role="radio"
                  aria-checked={mine}
                  onClick={() => assign(active.id, r.id)}
                  className={cn('press flex min-h-[56px] w-full items-center gap-3 rounded-card border px-3.5 py-3 text-start transition-colors', mine ? 'border-cyan bg-tint-cyan' : 'border-line2 bg-surface')}
                >
                  <span className={cn('grid h-7 w-7 shrink-0 place-items-center rounded-full border text-caption font-bold', mine ? 'border-cyan-ink bg-cyan-ink text-surface' : 'border-line2 text-ink3')}>
                    {mine ? <Check size={15} strokeWidth={3} aria-hidden /> : markers[i]}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="auto-dir block text-body text-ink">{L(r.right)}</span>
                    {owner && !mine && <span className="auto-dir mt-0.5 block text-micro font-medium text-warning-ink">{t('tasks.q.matchUsed', { left: L(owner.left) })}</span>}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </BottomSheet>
    </div>
  );
}

/* ───────────── Reviewing (after submit, or after "Check" in practice mode) ───────────── */

export function QuestionReview({ question: q, answer }: { question: Question; answer?: Answer }) {
  const t = useT();
  const L = useL();
  const markers = useMarkers();
  const answered = isAnswered(q, answer);

  if (q.type === 'short') {
    const ok = isCorrect(q, answer);
    return (
      <div className="space-y-2">
        <div className={cn('flex items-center gap-3 rounded-card border px-3.5 py-3', ok ? 'border-success bg-tint-green' : 'border-danger bg-tint-red')}>
          <span className={cn('grid h-7 w-7 shrink-0 place-items-center rounded-full text-white', ok ? 'bg-success' : 'bg-danger')}>
            {ok ? <Check size={15} strokeWidth={3} aria-hidden /> : <X size={15} strokeWidth={3} aria-hidden />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-micro font-semibold text-ink3">{t('tasks.q.yourAnswer')}</span>
            <span className="auto-dir block break-words text-body font-semibold text-ink">{answered ? answer?.text?.trim() : t('tasks.q.noAnswer')}</span>
          </span>
        </div>
        {!ok && (
          <div className="flex items-center gap-3 rounded-card border border-dashed border-success bg-surface px-3.5 py-3">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-success text-success-ink">
              <Check size={15} strokeWidth={3} aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-micro font-semibold text-ink3">{t('tasks.q.correctAnswer')}</span>
              <span className="auto-dir block break-words text-body font-semibold text-ink">{q.acceptedAnswers?.[0] ?? ''}</span>
            </span>
          </div>
        )}
      </div>
    );
  }

  if (q.type === 'matching') {
    const pairs = q.pairs ?? [];
    return (
      <ul className="space-y-2">
        {pairs.map((p) => {
          const got = pairs.find((x) => x.id === answer?.pairs?.[p.id]);
          const ok = got?.id === p.id;
          return (
            <li key={p.id} className={cn('flex items-start gap-3 rounded-card border px-3.5 py-3', ok ? 'border-success bg-tint-green' : 'border-danger bg-tint-red')}>
              <span className={cn('mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full text-white', ok ? 'bg-success' : 'bg-danger')}>
                {ok ? <Check size={15} strokeWidth={3} aria-hidden /> : <X size={15} strokeWidth={3} aria-hidden />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="auto-dir block text-body font-semibold text-ink">{L(p.left)}</span>
                <span className="mt-0.5 block text-caption text-ink2">
                  {t('tasks.q.yourMatch')} <span className="auto-dir font-semibold text-ink">{got ? L(got.right) : t('tasks.q.noAnswer')}</span>
                </span>
                {!ok && (
                  <span className="mt-0.5 block text-caption text-success-ink">
                    {t('tasks.q.correctMatch')} <span className="auto-dir font-semibold">{L(p.right)}</span>
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    );
  }

  const options = q.options ?? [];
  const letters = (ids: ID[] | undefined) =>
    (ids ?? [])
      .map((id) => options.findIndex((o) => o.id === id))
      .filter((i) => i >= 0)
      .sort((a, b) => a - b);
  const label = (idx: number[]) => idx.map((i) => (q.type === 'tf' ? L(options[i].text) : markers[i])).join(t('tasks.q.listSeparator'));
  const yours = letters(answer?.optionIds);
  const right = letters(q.correctOptionIds);

  return (
    <div className="space-y-2.5">
      {q.type === 'tf' ? (
        <div className="grid grid-cols-2 gap-3">
          {options.map((o) => {
            const state = optionReviewState(q, answer, o.id);
            return (
              <TfTile
                key={o.id}
                disabled
                value={o.id === 'true' ? 'true' : 'false'}
                label={L(o.text)}
                state={state}
                tag={state === 'wrong' ? t('tasks.q.tagYours') : state === 'correct' ? t('tasks.q.tagYoursCorrect') : state === 'missed' ? t('tasks.q.tagCorrect') : undefined}
              />
            );
          })}
        </div>
      ) : (
        <div className="space-y-2.5">
          {options.map((o, i) => (
            <QuizOption key={o.id} disabled multi={q.type === 'multi'} marker={markers[i]} label={L(o.text)} state={optionReviewState(q, answer, o.id)} />
          ))}
        </div>
      )}
      <p className="text-caption text-ink2">
        <span>{t('tasks.q.yourAnswerLabel')} </span>
        <span className="font-semibold text-ink">{yours.length ? label(yours) : t('tasks.q.noAnswer')}</span>
        <span aria-hidden className="mx-1.5 text-ink4">
          ·
        </span>
        <span>{t('tasks.q.correctAnswerLabel')} </span>
        <span className="font-semibold text-success-ink">{label(right)}</span>
      </p>
    </div>
  );
}

/** Explanation shown under a reviewed question. */
export function Explanation({ question: q }: { question: Question }) {
  const t = useT();
  const L = useL();
  return (
    <div className="rounded-card bg-sunken p-3.5">
      <p className="overline">{t('tasks.q.explanation')}</p>
      <p className="auto-dir mt-1 text-body text-ink2">{L(q.explanation)}</p>
    </div>
  );
}
