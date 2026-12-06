import { useNavigate } from 'react-router-dom';
import { Copy, Link2, MessageCircle, Unlink } from 'lucide-react';
import { Avatar, Badge, Button, ChevronEnd, IconButton, NavBar, Notice, Screen, Skeleton, SkeletonList, StateSwitch, useScreenState } from '@/components';
import { pickL, translate, useFmt, useL, useT } from '@/i18n';
import type { LText } from '@/data/types';
import { openThread } from '@/state/actions';
import { getDb, useDb } from '@/state/db';
import { useAttendanceSummary, useLeaderboard, useOverallStats } from '@/state/selectors';
import { Group, InfoRow, LearnerAvatar, useCopy } from '../shared';

/** Dates without a time (date of birth) are anchored at noon so no time zone can move them to another day. */
const dayToDate = (day: string) => new Date(`${day}T12:00:00`);

export function ProfileScreen() {
  const t = useT();
  const L = useL();
  const fmt = useFmt();
  const navigate = useNavigate();
  const copy = useCopy();
  const screen = useScreenState('account.profile');

  const learner = useDb((s) => s.learner);
  const teacher = useDb((s) => s.teachers[s.learner.homeroomTeacherId]);
  const stats = useOverallStats();
  const attendance = useAttendanceSummary();
  const board = useLeaderboard('all');
  const me = board.find((r) => r.isMe);
  const dash = t('account.profile.noValue');

  const messageHomeroom = () => {
    if (!teacher) return;
    const subject: LText = { en: translate('en', 'account.profile.homeroomSubject'), ar: translate('ar', 'account.profile.homeroomSubject') };
    const existing = getDb().threads.find((x) => x.teacherId === teacher.id && pickL(x.subject, 'en') === subject.en);
    const id = existing?.id ?? openThread(teacher.id, subject);
    navigate(`/teachers/messages/${id}`);
  };

  return (
    <Screen
      bar={
        <NavBar
          title={t('account.profile.title')}
          fallback="/account"
          actions={
            <Button variant="ghost" size="sm" className="me-1" onClick={() => navigate('/account/profile/edit')}>
              {t('common.edit')}
            </Button>
          }
        />
      }
    >
      <StateSwitch
        {...screen}
        skeleton={
          <div className="space-y-6" aria-busy="true">
            <div className="flex flex-col items-center gap-3 py-2">
              <Skeleton className="h-20 w-20 rounded-full" />
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-3.5 w-52" />
            </div>
            <SkeletonList rows={4} avatar={false} />
          </div>
        }
      >
        <header className="flex flex-col items-center px-2 pt-1 text-center">
          <LearnerAvatar size={80} />
          <h2 className="auto-dir mt-3 text-title font-bold text-ink">{L(learner.name)}</h2>
          <p className="mt-0.5 text-caption text-ink2">{L(learner.cohort)}</p>
          {learner.bio ? <p className="auto-dir mt-3 max-w-[320px] whitespace-pre-wrap break-words text-body text-ink2">{learner.bio}</p> : null}
        </header>

        <Group title={t('account.profile.identity')}>
          <InfoRow label={t('account.profile.fullName')} value={L(learner.name)} />
          <InfoRow
            label={t('account.profile.studentId')}
            value={learner.studentId}
            ltr
            trailing={<IconButton icon={Copy} size={18} label={t('account.profile.copyId')} onClick={() => copy(learner.studentId, t('account.profile.idCopied'))} />}
          />
          <InfoRow label={t('account.profile.dateOfBirth')} value={fmt.dateLong(dayToDate(learner.dateOfBirth))} />
          <InfoRow label={t('account.profile.email')} value={learner.email} ltr />
          <InfoRow label={t('account.profile.phone')} value={learner.phone} ltr />
        </Group>

        <Group title={t('account.profile.school')}>
          <InfoRow label={t('account.profile.schoolName')} value={L(learner.school)} />
          <InfoRow label={t('account.profile.campus')} value={L(learner.campus)} />
          <InfoRow label={t('account.profile.grade')} value={L(learner.grade)} />
          <InfoRow label={t('account.profile.section')} value={L(learner.section)} />
          <InfoRow label={t('account.profile.track')} value={L(learner.track)} />
          <InfoRow label={t('account.profile.cohort')} value={L(learner.cohort)} />
          <InfoRow label={t('account.profile.academicYear')} value={learner.academicYear} ltr />
          {teacher && (
            <button type="button" onClick={messageHomeroom} className="press flex min-h-[64px] w-full items-center gap-3 px-4 py-2.5 text-start active:bg-sunken">
              <Avatar name={L(teacher.name)} tone={teacher.tone} size={40} />
              <span className="min-w-0 flex-1">
                <span className="block text-caption text-ink3">{t('account.profile.homeroom')}</span>
                <span className="auto-dir mt-0.5 block truncate text-body font-medium text-ink">{L(teacher.name)}</span>
                <span className="mt-0.5 flex items-center gap-1 text-caption font-semibold text-cyan-ink">
                  <MessageCircle size={14} aria-hidden />
                  {t('account.profile.messageTeacher')}
                </span>
              </span>
              <ChevronEnd />
            </button>
          )}
        </Group>

        <section className="space-y-2">
          <Group title={t('account.profile.guardian')}>
            <InfoRow
              label={t('account.profile.guardianName')}
              value={L(learner.guardian.name)}
              trailing={
                learner.guardian.linked ? (
                  <Badge tone="success" icon={Link2}>
                    {t('account.profile.linked')}
                  </Badge>
                ) : (
                  <Badge tone="neutral" icon={Unlink}>
                    {t('account.profile.notLinked')}
                  </Badge>
                )
              }
            />
            <InfoRow label={t('account.profile.relation')} value={L(learner.guardian.relation)} />
            <InfoRow label={t('account.profile.phone')} value={learner.guardian.phone} ltr />
            <InfoRow label={t('account.profile.email')} value={learner.guardian.email} ltr />
          </Group>
          <Notice tone="info">{t(learner.guardian.linked ? 'account.profile.guardianNote' : 'account.profile.guardianNoteUnlinked')}</Notice>
        </section>

        <Group title={t('account.profile.statistics')}>
          <InfoRow label={t('account.profile.joined')} value={fmt.dateLong(learner.enrolledAt)} />
          <InfoRow label={t('account.profile.xp')} value={<span className="tnum">{t('common.xpValue', { n: fmt.num(learner.xp) })}</span>} />
          <InfoRow label={t('account.profile.rank')} value={<span className="tnum">{me ? t('account.profile.rankValue', { rank: me.rank, total: board.length }) : dash}</span>} />
          <InfoRow label={t('account.profile.lessonsCompleted')} value={<span className="tnum">{t('account.profile.lessonsValue', { done: stats.lessonsCompleted, total: stats.lessonsTotal })}</span>} />
          <InfoRow label={t('account.profile.averageScore')} value={<span className="tnum">{stats.averageScore != null ? fmt.pct(stats.averageScore) : dash}</span>} />
          <InfoRow label={t('account.profile.attendanceRate')} value={<span className="tnum">{attendance.total ? fmt.pct(attendance.rate) : dash}</span>} />
        </Group>
      </StateSwitch>
    </Screen>
  );
}
