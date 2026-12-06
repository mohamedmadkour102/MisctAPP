import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  BellOff,
  CheckCircle2,
  Circle,
  Download,
  FileArchive,
  FileImage,
  FileSpreadsheet,
  FileText,
  Flag,
  FolderOpen,
  Info,
  ListChecks,
  LogOut,
  Paperclip,
  Pencil,
  Plus,
  Presentation,
  Trash2,
  Upload,
  UserPlus,
  UsersRound,
  type LucideIcon,
} from 'lucide-react';
import {
  AssignmentStatusBadge,
  Badge,
  BottomSheet,
  Button,
  ChatComposer,
  ChevronEnd,
  Dialog,
  EmptyState,
  FileUpload,
  IconButton,
  IconTile,
  ListGroup,
  ListRow,
  NavBar,
  Notice,
  ProgressBar,
  Screen,
  SectionHeader,
  StickyFooter,
  Switch,
  Tabs,
  TextField,
  cn,
  toast,
  useAction,
  useBack,
} from '@/components';
import type { FileKind, FileRef, ID } from '@/data/types';
import { useFmt, useL, useT } from '@/i18n';
import { DAY } from '@/lib/time';
import { useDb } from '@/state/db';
import { planGroupReplies } from './script';
import { ChatLog, ChoiceRow, ClassmatePicker, DueLabel, GroupMark, GuidelinesGate, PersonAvatar, ReportSheet, useAssignmentInfo, usePeople, useScriptTimers, type AssignmentInfo } from './shared';
import {
  addMembers,
  addStep,
  assignStep,
  completeStepAsMate,
  deliverToGroup,
  leaveGroup,
  markGroupRead,
  removeStep,
  renameGroup,
  reportGroup,
  restoreStep,
  sendGroupMessage,
  setGroupMuted,
  setViewing,
  toggleStep,
  useCommunity,
  useGroup,
} from './store';
import { ME, type Group, type PlanStep } from './types';

type GroupTab = 'chat' | 'plan' | 'files';
type Sheet = 'info' | 'add' | 'report' | 'share' | null;

/* ───────────── Linked assignment (pinned under the header) ───────────── */

function AssignmentStrip({ info }: { info: AssignmentInfo }) {
  const t = useT();
  const L = useL();
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => navigate(`/learning/assignment/${info.assignment.id}`)} className="press flex w-full shrink-0 items-center gap-3 border-b border-line bg-surface px-4 py-2.5 text-start active:bg-sunken">
      <IconTile icon={FileText} tone={info.status === 'overdue' ? 'red' : 'orange'} size={36} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="auto-dir min-w-0 flex-1 truncate text-caption font-semibold text-ink">{L(info.assignment.title)}</span>
          <span className="inline-flex shrink-0 items-center text-caption font-semibold text-cyan-ink">
            {t('community.group.openAssignment')}
            <ChevronEnd size={16} className="text-cyan-ink" />
          </span>
        </span>
        <span className="mt-1 flex min-w-0 items-center gap-2 text-micro">
          <AssignmentStatusBadge status={info.status} />
          {info.open && <DueLabel info={info} />}
        </span>
      </span>
    </button>
  );
}

/* ───────────── Plan ───────────── */

function PlanTab({ group, info }: { group: Group; info?: AssignmentInfo }) {
  const t = useT();
  const L = useL();
  const navigate = useNavigate();
  const people = usePeople();
  const [draft, setDraft] = useState('');
  const [editing, setEditing] = useState<ID | null>(null);
  const total = group.plan.length;
  const done = group.plan.filter((s) => s.done).length;
  const edited = group.plan.find((s) => s.id === editing);

  const add = () => {
    if (!draft.trim()) return;
    addStep(group.id, draft);
    setDraft('');
  };
  const remove = (step: PlanStep) => {
    const removed = removeStep(group.id, step.id);
    setEditing(null);
    if (removed) toast(t('community.plan.removed'), { actionLabel: t('community.undo'), onAction: () => restoreStep(group.id, removed.step, removed.index) });
  };
  const assign = (step: PlanStep, assignee: ID | undefined) => {
    assignStep(group.id, step.id, assignee);
    setEditing(null);
  };

  const note = (step: PlanStep) => {
    if (step.done && step.doneBy) {
      const by = people(step.doneBy);
      return step.doneBy === ME ? t('community.plan.doneByYou') : t(by.feminine ? 'community.plan.doneByF' : 'community.plan.doneBy', { name: by.first });
    }
    if (!step.assignee) return t('community.plan.unassigned');
    return step.assignee === ME ? t('community.plan.assignedToYou') : t('community.plan.assignedTo', { name: people(step.assignee).first });
  };

  return (
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
      <div className="space-y-4 px-4 pb-8 pt-4">
        <Notice tone="info" icon={Info} title={t('community.plan.noteTitle')}>
          {t('community.plan.noteBody')}
        </Notice>

        {total > 0 && (
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-3 text-caption">
              <span className="tnum font-semibold text-ink2">{t('community.plan.progress', { done, total })}</span>
              <span className="tnum text-ink3">{Math.round((done / total) * 100)}%</span>
            </div>
            <ProgressBar value={(done / total) * 100} tone={done === total ? 'success' : 'cyan'} label={t('community.plan.progress', { done, total })} />
          </div>
        )}

        {total > 0 && done === total && (
          <Notice tone="success" icon={CheckCircle2} title={t('community.plan.allDoneTitle')}>
            <p>{t(info && !info.open ? 'community.plan.allDoneSubmitted' : 'community.plan.allDoneBody')}</p>
            {info?.open && (
              <Button size="sm" variant="outline" className="mt-2.5" onClick={() => navigate(`/learning/assignment/${info.assignment.id}`)}>
                {t('community.group.openAssignment')}
              </Button>
            )}
          </Notice>
        )}

        {total > 0 ? (
          <ListGroup>
            {group.plan.map((step) => {
              const text = L(step.text);
              const owner = step.assignee ? people(step.assignee) : undefined;
              return (
                <div key={step.id} className="flex items-center gap-1 px-1">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={step.done}
                    aria-label={t(step.done ? 'community.plan.markUndone' : 'community.plan.markDone', { step: text })}
                    onClick={() => toggleStep(group.id, step.id)}
                    className="press grid h-12 w-12 shrink-0 place-items-center rounded-full"
                  >
                    {step.done ? <CheckCircle2 size={24} className="text-success" aria-hidden /> : <Circle size={24} className="text-line2" aria-hidden />}
                  </button>
                  <div className="min-w-0 flex-1 py-3">
                    <p className={cn('auto-dir text-body', step.done ? 'text-ink3 line-through' : 'font-medium text-ink')}>{text}</p>
                    <p className="mt-0.5 truncate text-caption text-ink3">{note(step)}</p>
                  </div>
                  <button type="button" aria-label={t('community.plan.options', { step: text })} onClick={() => setEditing(step.id)} className="press grid h-12 w-12 shrink-0 place-items-center rounded-full active:bg-sunken">
                    {owner ? (
                      <PersonAvatar person={owner} size={28} />
                    ) : (
                      <span className="grid h-7 w-7 place-items-center rounded-full border border-dashed border-line2 text-ink3">
                        <UserPlus size={14} aria-hidden />
                      </span>
                    )}
                  </button>
                </div>
              );
            })}
          </ListGroup>
        ) : (
          <EmptyState icon={ListChecks} title={t('community.plan.emptyTitle')} body={t('community.plan.emptyBody')} />
        )}

        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            add();
          }}
        >
          <div className="min-w-0 flex-1">
            <TextField value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={t('community.plan.addPlaceholder')} aria-label={t('community.plan.addPlaceholder')} maxLength={80} enterKeyHint="done" className="auto-dir" />
          </div>
          <button type="submit" disabled={!draft.trim()} aria-label={t('community.plan.add')} className={cn('press grid h-12 w-12 shrink-0 place-items-center rounded-ctl', draft.trim() ? 'bg-tint-cyan text-cyan-ink' : 'bg-line text-ink4')}>
            <Plus size={20} aria-hidden />
          </button>
        </form>
      </div>

      <BottomSheet open={!!edited} onClose={() => setEditing(null)} title={t('community.plan.assignTitle')} subtitle={edited ? L(edited.text) : undefined}>
        {edited && (
          <>
            <div role="radiogroup" aria-label={t('community.plan.assignTitle')} className="space-y-2">
              <ChoiceRow selected={!edited.assignee} onClick={() => assign(edited, undefined)} leading={<IconTile icon={UsersRound} tone="slate" size={36} />} title={t('community.plan.anyone')} subtitle={<span className="truncate">{t('community.plan.anyoneBody')}</span>} />
              {group.members.map((id) => {
                const person = people(id);
                return <ChoiceRow key={id} selected={edited.assignee === id} onClick={() => assign(edited, id)} leading={<PersonAvatar person={person} size={36} />} title={id === ME ? `${person.name} ${t('common.you')}` : person.name} />;
              })}
            </div>
            <Button variant="dangerTonal" block icon={Trash2} className="mt-4" onClick={() => remove(edited)}>
              {t('community.plan.remove')}
            </Button>
          </>
        )}
      </BottomSheet>
    </div>
  );
}

/* ───────────── Files ───────────── */

const fileIcons: Record<FileKind, LucideIcon> = { pdf: FileText, doc: FileText, image: FileImage, sheet: FileSpreadsheet, slides: Presentation, zip: FileArchive, other: Paperclip };

function FilesTab({ group, onShare }: { group: Group; onShare: () => void }) {
  const t = useT();
  const fmt = useFmt();
  const people = usePeople();
  const files = useMemo(() => group.messages.flatMap((m) => (m.attachments ?? []).map((file, i) => ({ key: `${m.id}-${i}`, file, from: m.from, at: m.at }))).reverse(), [group.messages]);
  const download = useAction(async (file: FileRef) => file, { delay: 900 });

  const open = async (file: FileRef) => {
    toast(t('community.files.downloading', { name: file.name }));
    const saved = await download.run(file);
    if (saved) toast(t('community.files.downloaded', { name: saved.name }), { tone: 'success' });
  };

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-8 pt-4">
        {files.length > 0 ? (
          <ListGroup>
            {files.map(({ key, file, from, at }) => (
              <ListRow
                key={key}
                leading={<IconTile icon={fileIcons[file.kind] ?? Paperclip} tone="cyan" />}
                title={<span dir="ltr">{file.name}</span>}
                subtitle={t('community.files.by', { name: people(from).name, when: fmt.when(at) })}
                meta={fmt.fileSize(file.sizeKb)}
                trailing={<Download size={18} className="shrink-0 text-ink3" aria-hidden />}
                onClick={() => open(file)}
              />
            ))}
          </ListGroup>
        ) : (
          <EmptyState icon={FolderOpen} title={t('community.files.emptyTitle')} body={t('community.files.emptyBody')} />
        )}
      </div>
      <StickyFooter>
        <Button block icon={Upload} onClick={onShare}>
          {t('community.files.share')}
        </Button>
      </StickyFooter>
    </>
  );
}

function ShareSheet({ open, onClose, onShare }: { open: boolean; onClose: () => void; onShare: (files: FileRef[]) => void }) {
  const t = useT();
  const [files, setFiles] = useState<FileRef[]>([]);
  const share = useAction(
    () => {
      onShare(files);
      return true;
    },
    { success: t('community.files.shared') },
  );
  useEffect(() => {
    if (open) setFiles([]);
  }, [open]);
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={t('community.files.share')}
      subtitle={t('community.files.shareHint')}
      footer={
        <Button
          block
          disabled={!files.length}
          loading={share.pending}
          onClick={async () => {
            if (await share.run()) onClose();
          }}
        >
          {t('community.files.shareSubmit')}
        </Button>
      }
    >
      <FileUpload files={files} onChange={setFiles} sampleName={t('community.files.sampleName')} />
    </BottomSheet>
  );
}

/* ───────────── Group info ───────────── */

function InfoSheet({ group, info, open, onClose, onAdd, onReport, onLeave }: { group: Group; info?: AssignmentInfo; open: boolean; onClose: () => void; onAdd: () => void; onReport: () => void; onLeave: () => void }) {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const people = usePeople();
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState('');
  const [leaving, setLeaving] = useState(false);
  const creator = people(group.createdBy);
  const mine = group.createdBy === ME;
  const members = [...group.members].sort((a, b) => Number(b === ME) - Number(a === ME));
  const created = fmt.day(group.createdAt);

  const rename = useAction(() => renameGroup(group.id, name), { success: t('community.info.renamed') });
  const leave = useAction(() => {
    onLeave();
    toast(t('community.info.left', { group: L(group.name) }));
  });

  return (
    <>
      <BottomSheet open={open && !renaming && !leaving} onClose={onClose} title={t('community.group.info')} tall>
        <div className="space-y-5">
          <header className="flex items-center gap-3">
            <GroupMark ids={[...group.members, ...group.joining]} />
            <div className="min-w-0 flex-1">
              <p className="auto-dir truncate text-heading font-bold text-ink">{L(group.name)}</p>
              <p className="truncate text-caption text-ink3">{mine ? t('community.info.createdByYou', { when: created }) : t(creator.feminine ? 'community.info.createdByF' : 'community.info.createdBy', { name: creator.name, when: created })}</p>
            </div>
          </header>

          <ListGroup>
            {info && (
              <ListRow
                leading={<IconTile icon={FileText} tone="orange" />}
                title={L(info.assignment.title)}
                subtitle={t('community.info.linked')}
                chevron
                onClick={() => {
                  onClose();
                  navigate(`/learning/assignment/${info.assignment.id}`);
                }}
              />
            )}
            <ListRow leading={<IconTile icon={BellOff} tone="slate" />} title={t('community.info.mute')} subtitle={t('community.info.muteBody')} trailing={<Switch checked={group.muted} onChange={(v) => setGroupMuted(group.id, v)} label={t('community.info.mute')} />} />
            {mine && (
              <ListRow
                leading={<IconTile icon={Pencil} tone="slate" />}
                title={t('community.info.rename')}
                chevron
                onClick={() => {
                  setName(L(group.name));
                  setRenaming(true);
                }}
              />
            )}
          </ListGroup>

          <section className="space-y-3">
            <SectionHeader title={t('community.info.members')} count={group.members.length} action={t('community.info.addMembers')} onAction={onAdd} />
            <ListGroup>
              {members.map((id) => {
                const person = people(id);
                return (
                  <div key={id} className="flex min-h-[56px] items-center gap-3 px-4 py-2.5">
                    <PersonAvatar person={person} size={36} />
                    <p className="min-w-0 flex-1 truncate text-body font-medium text-ink">
                      {person.name}
                      {id === ME && <span className="ms-1.5 text-caption font-semibold text-cyan-ink">{t('common.you')}</span>}
                    </p>
                    {id === group.createdBy && <Badge tone="navy">{t('community.info.creator')}</Badge>}
                  </div>
                );
              })}
              {group.joining.map((id) => {
                const person = people(id);
                return (
                  <div key={id} className="flex min-h-[56px] items-center gap-3 px-4 py-2.5">
                    <PersonAvatar person={person} size={36} className="opacity-60" />
                    <p className="min-w-0 flex-1 truncate text-body font-medium text-ink3">{person.name}</p>
                    <Badge tone="neutral" dot pulse>
                      {t('community.info.joining')}
                    </Badge>
                  </div>
                );
              })}
            </ListGroup>
          </section>

          <ListGroup>
            {group.reported ? (
              <ListRow leading={<IconTile icon={Flag} tone="amber" />} title={t('community.info.reported')} titleClassName="text-ink2" />
            ) : (
              <ListRow leading={<IconTile icon={Flag} tone="slate" />} title={t('community.info.report')} chevron onClick={onReport} />
            )}
            <ListRow leading={<IconTile icon={LogOut} tone="red" />} title={t('community.info.leave')} destructive onClick={() => setLeaving(true)} />
          </ListGroup>
        </div>
      </BottomSheet>

      <Dialog
        open={renaming}
        onClose={() => setRenaming(false)}
        title={t('community.info.rename')}
        icon={Pencil}
        confirmLabel={t('common.save')}
        loading={rename.pending}
        onConfirm={async () => {
          if (name.trim().length < 3) return;
          if (name.trim() !== L(group.name)) await rename.run();
          setRenaming(false);
        }}
      >
        <TextField label={t('community.create.nameLabel')} value={name} onChange={(e) => setName(e.target.value)} maxLength={48} error={name.trim().length < 3 ? t('community.create.nameError') : undefined} className="auto-dir" />
      </Dialog>

      <Dialog
        open={leaving}
        onClose={() => setLeaving(false)}
        title={t('community.info.leaveTitle', { group: L(group.name) })}
        body={t('community.info.leaveBody')}
        icon={LogOut}
        tone="danger"
        confirmLabel={t('community.info.leaveConfirm')}
        loading={leave.pending}
        onConfirm={() => leave.run()}
      />
    </>
  );
}

function AddMembersSheet({ group, open, onClose }: { group: Group; open: boolean; onClose: () => void }) {
  const t = useT();
  const classmates = useDb((s) => s.classmates);
  const [selected, setSelected] = useState<ID[]>([]);
  const candidates = useMemo(() => classmates.map((c) => c.id).filter((id) => !group.members.includes(id) && !group.joining.includes(id)), [classmates, group.members, group.joining]);
  const add = useAction(
    () => {
      addMembers(group.id, selected);
      return true;
    },
    { success: t('community.info.added') },
  );
  useEffect(() => {
    if (open) setSelected([]);
  }, [open]);
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={t('community.info.addTitle')}
      tall
      footer={
        <Button
          block
          disabled={!selected.length}
          loading={add.pending}
          onClick={async () => {
            if (await add.run()) onClose();
          }}
        >
          {t('community.info.addSubmit')}
        </Button>
      }
    >
      {candidates.length > 0 ? (
        <ClassmatePicker candidates={candidates} selected={selected} onToggle={(id) => setSelected((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]))} />
      ) : (
        <p className="py-8 text-center text-caption text-ink3">{t('community.info.everyoneIn')}</p>
      )}
    </BottomSheet>
  );
}

/* ───────────── Workspace ───────────── */

function GroupWorkspace({ group }: { group: Group }) {
  const t = useT();
  const L = useL();
  const info = useAssignmentInfo(group.assignmentId);
  const me = useDb((s) => s.learner.firstName);
  const [tab, setTab] = useState<GroupTab>('chat');
  const [sheet, setSheet] = useState<Sheet>(null);
  const [typing, setTyping] = useState<ID | null>(null);
  const timers = useScriptTimers();
  const alive = useRef(true);
  const leaving = useRef(false);
  const mateTicks = useRef(0);
  const goBack = useBack('/community');
  const groupId = group.id;

  // the learner is "in" the group while this screen is mounted; lines already on their way land on leaving
  useEffect(() => {
    alive.current = true;
    setViewing({ kind: 'group', id: groupId });
    return () => {
      alive.current = false;
      setViewing(null);
      // leaving the group for good: it goes the moment this screen does, so no "not available" flash
      if (leaving.current) leaveGroup(groupId);
      timers.stop();
    };
  }, [groupId, timers]);

  // opening the group — and whatever arrives while it is open — counts as read
  useEffect(() => {
    markGroupRead(groupId);
  }, [groupId, group.unread]);

  // a classmate finishes the next step when it is theirs (at most twice per visit)
  const next = group.plan.find((s) => !s.done);
  const mateStep = next?.assignee && next.assignee !== ME && group.members.includes(next.assignee) ? next.id : undefined;
  useEffect(() => {
    if (!mateStep || mateTicks.current >= 2) return;
    const id = window.setTimeout(() => {
      mateTicks.current += 1;
      completeStepAsMate(groupId, mateStep);
    }, 11_000 + Math.random() * 6000);
    return () => window.clearTimeout(id);
  }, [groupId, mateStep]);

  const send = (text: string, files: FileRef[]) => {
    const current = useCommunity.getState().groups.find((g) => g.id === groupId);
    if (!current) return;
    const replies = planGroupReplies(current, text, files.length > 0, {
      me,
      assignment: info && { title: info.assignment.title, open: info.open, overdue: info.status === 'overdue', dueSoon: new Date(info.assignment.dueAt).getTime() - Date.now() < 3 * DAY },
    });
    sendGroupMessage(groupId, text, files);
    for (const reply of replies) {
      timers.after(Math.max(500, reply.delay - 1500), () => {
        if (alive.current) setTyping(reply.from);
      });
      timers.after(
        reply.delay,
        () => {
          if (alive.current) setTyping((cur) => (cur === reply.from ? null : cur));
          deliverToGroup(groupId, { from: reply.from, body: reply.body }, { notify: true });
        },
        true,
      );
    }
  };

  const fileCount = group.messages.reduce((n, m) => n + (m.attachments?.length ?? 0), 0);
  const stepsLeft = group.plan.filter((s) => !s.done).length;
  const tabs: { value: GroupTab; label: string; count?: number }[] = [
    { value: 'chat', label: t('community.group.tabs.chat') },
    { value: 'plan', label: t('community.group.tabs.plan'), count: stepsLeft },
    { value: 'files', label: t('community.group.tabs.files'), count: fileCount },
  ];
  const topic = info ? L(info.assignment.title) : t('community.generalStudy');

  return (
    <div className="flex h-full min-h-0 flex-col bg-app animate-page-in">
      <NavBar
        title={L(group.name)}
        subtitle={`${t('community.members', { count: group.members.length })} · ${topic}`}
        fallback="/community"
        actions={<IconButton icon={Info} label={t('community.group.info')} onClick={() => setSheet('info')} />}
      />
      {info && <AssignmentStrip info={info} />}
      <Tabs items={tabs} value={tab} onChange={setTab} className="shrink-0" />

      {tab === 'chat' && (
        <>
          <ChatLog messages={group.messages} typing={typing} label={t('community.group.tabs.chat')} />
          <ChatComposer allowAttach placeholder={t('community.group.placeholder')} onSend={send} />
        </>
      )}
      {tab === 'plan' && <PlanTab group={group} info={info} />}
      {tab === 'files' && <FilesTab group={group} onShare={() => setSheet('share')} />}

      <InfoSheet group={group} info={info} open={sheet === 'info'} onClose={() => setSheet(null)} onAdd={() => setSheet('add')}
        onReport={() => setSheet('report')}
        onLeave={() => {
          leaving.current = true;
          goBack();
        }}
      />
      <AddMembersSheet group={group} open={sheet === 'add'} onClose={() => setSheet(null)} />
      <ReportSheet open={sheet === 'report'} onClose={() => setSheet(null)} title={t('community.report.titleGroup')} onSubmit={(reason) => reportGroup(groupId, reason)} />
      <ShareSheet open={sheet === 'share'} onClose={() => setSheet(null)} onShare={(files) => send('', files)} />
      <GuidelinesGate fallback="/community" />
    </div>
  );
}

export function GroupScreen() {
  const t = useT();
  const navigate = useNavigate();
  const { id = '' } = useParams();
  const group = useGroup(id);
  if (!group)
    return (
      <Screen bar={<NavBar title={t('community.title')} fallback="/community" />}>
        <EmptyState icon={UsersRound} title={t('community.group.missingTitle')} body={t('community.group.missingBody')} actionLabel={t('community.backToCommunity')} onAction={() => navigate('/community', { replace: true })} />
      </Screen>
    );
  return <GroupWorkspace key={group.id} group={group} />;
}
