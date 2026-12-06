import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { BookOpen, FileText, Info } from 'lucide-react';
import { Badge, Button, IconTile, NavBar, Notice, Screen, SectionHeader, SkeletonList, StateSwitch, StickyFooter, TextField, cn, useAction, useScreenState } from '@/components';
import { assignmentStatus } from '@/data/derive';
import type { Assignment, ID } from '@/data/types';
import { useFmt, useL, useT } from '@/i18n';
import { useDb } from '@/state/db';
import { courseMates } from './script';
import { ChoiceRow, ClassmatePicker, GuidelinesGate } from './shared';
import { createGroup, useCommunity } from './store';

const GENERAL = 'general';

/** Create a study group: name it, say what it is for, choose who is in it. */
export function CreateGroup() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const screen = useScreenState('community.create');
  const [params] = useSearchParams();
  const preset = params.get('assignment') ?? '';
  const assignments = useDb((s) => s.assignments);
  const courses = useDb((s) => s.courses);
  const classmates = useDb((s) => s.classmates);
  const groups = useCommunity((s) => s.groups);

  // the learner's open assignments, soonest first (plus the one the screen was opened for)
  const options = useMemo(() => {
    const now = Date.now();
    const open = (a: Assignment) => {
      const status = assignmentStatus(a, now);
      return courses[a.courseId]?.enrollment === 'enrolled' && (status === 'pending' || status === 'overdue');
    };
    return Object.values(assignments)
      .filter((a) => a.id === preset || open(a))
      .sort((x, y) => (x.dueAt < y.dueAt ? -1 : 1));
  }, [assignments, courses, preset]);
  const existing = useMemo(() => new Map(groups.flatMap((g) => (g.assignmentId ? [[g.assignmentId, g.id] as const] : []))), [groups]);

  const [work, setWork] = useState<ID>(() => options.find((a) => a.id === preset)?.id ?? options.find((a) => !existing.has(a.id))?.id ?? GENERAL);
  const [typed, setTyped] = useState<string | null>(null);
  const [selected, setSelected] = useState<ID[]>([]);
  const [tried, setTried] = useState(false);

  const assignment = work === GENERAL ? undefined : assignments[work];
  // until the learner types a name it follows the chosen assignment (and the UI language)
  const name = typed ?? (assignment ? t('community.create.defaultName', { title: L(assignment.title) }) : '');
  const nameOk = name.trim().length >= 3;
  const membersOk = selected.length > 0;
  const classmateIds = useMemo(() => classmates.map((c) => c.id), [classmates]);
  const suggested = useMemo(() => (assignment ? courseMates(assignment.courseId, classmateIds) : undefined), [assignment, classmateIds]);
  const existingId = assignment ? existing.get(assignment.id) : undefined;

  const create = useAction(() => createGroup({ name, assignmentId: assignment?.id, memberIds: selected }), { success: t('community.create.created') });
  const submit = async () => {
    setTried(true);
    if (!nameOk || !membersOk) return;
    const id = await create.run();
    if (id) navigate(`/community/groups/${id}`, { replace: true });
  };

  const dueLine = (a: Assignment) => {
    const status = assignmentStatus(a);
    const label = status === 'overdue' ? t('common.overdueSince', { when: fmt.rel(a.dueAt) }) : status === 'pending' ? t('common.dueOn', { when: fmt.when(a.dueAt, false) }) : t(`common.status.assignment.${status}`);
    return (
      <>
        <span className="auto-dir min-w-0 truncate">{L(courses[a.courseId]?.title)}</span>
        <span aria-hidden>·</span>
        <span className={cn('shrink-0 font-semibold', status === 'overdue' ? 'text-danger-ink' : 'text-ink2')}>{label}</span>
      </>
    );
  };

  return (
    <Screen
      bar={<NavBar title={t('community.create.title')} fallback="/community" />}
      footer={
        screen.state === 'ready' ? (
          <StickyFooter>
            <Button block loading={create.pending} onClick={submit}>
              {t('community.create.submit')}
            </Button>
          </StickyFooter>
        ) : undefined
      }
    >
      <StateSwitch {...screen} skeleton={<SkeletonList rows={5} />}>
        <TextField
          label={t('community.create.nameLabel')}
          value={name}
          onChange={(e) => setTyped(e.target.value)}
          placeholder={t('community.create.namePlaceholder')}
          hint={t('community.create.nameHint')}
          error={tried && !nameOk ? t('community.create.nameError') : undefined}
          maxLength={48}
          className="auto-dir"
        />

        <section className="space-y-3">
          <SectionHeader title={t('community.create.workLabel')} />
          <div role="radiogroup" aria-label={t('community.create.workLabel')} className="space-y-2">
            {options.map((a) => (
              <ChoiceRow
                key={a.id}
                selected={work === a.id}
                onClick={() => setWork(a.id)}
                leading={<IconTile icon={FileText} tone={assignmentStatus(a) === 'overdue' ? 'red' : 'orange'} size={36} />}
                title={L(a.title)}
                subtitle={dueLine(a)}
                trailing={existing.has(a.id) ? <Badge tone="info">{t('community.create.hasGroup')}</Badge> : undefined}
              />
            ))}
            <ChoiceRow selected={work === GENERAL} onClick={() => setWork(GENERAL)} leading={<IconTile icon={BookOpen} tone="slate" size={36} />} title={t('community.generalStudy')} subtitle={<span className="truncate">{t('community.create.generalBody')}</span>} />
          </div>
          {existingId ? (
            <Notice
              tone="warning"
              icon={Info}
              action={
                <Button size="sm" variant="outline" onClick={() => navigate(`/community/groups/${existingId}`)}>
                  {t('community.create.openExisting')}
                </Button>
              }
            >
              {t('community.create.existing')}
            </Notice>
          ) : (
            assignment && (
              <Notice tone="info" icon={Info}>
                {t('community.create.ownWork')}
              </Notice>
            )
          )}
        </section>

        <section className="space-y-3">
          <SectionHeader title={t('community.create.membersLabel')} count={selected.length} />
          {tried && !membersOk && (
            <p role="alert" className="text-caption font-medium text-danger-ink">
              {t('community.create.pickOne')}
            </p>
          )}
          <ClassmatePicker
            candidates={classmateIds}
            suggested={suggested}
            suggestedLabel={t('community.create.inCourse')}
            selected={selected}
            onToggle={(id) => setSelected((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]))}
          />
        </section>
      </StateSwitch>
      <GuidelinesGate fallback="/community" />
    </Screen>
  );
}
