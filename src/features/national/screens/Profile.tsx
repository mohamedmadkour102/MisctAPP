import { useMemo, useState } from 'react';
import { Lock } from 'lucide-react';
import { Button, KeyValue, ListGroup, NavBar, Notice, Screen, SectionHeader, SkeletonList, StateSwitch, StickyFooter, useAction, useScreenState } from '@/components';
import { useL, useT } from '@/i18n';
import { useDb } from '@/state/db';
import { majors, type Track } from '../data';
import { computeGuidance } from '../logic';
import { updateProfile, useNational } from '../store';
import { RadioRow, useInsights } from '../ui';

const tracks: Track[] = ['scientific', 'literary'];

export function NationalProfile() {
  const t = useT();
  const L = useL();
  const screen = useScreenState('national.profile');
  const learner = useDb((s) => s.learner);
  const profile = useNational((s) => s.profile);
  const attempts = useNational((s) => s.attempts);
  const ins = useInsights();
  const locked = Object.values(attempts).some((a) => a.mode === 'exam');

  const [track, setTrack] = useState(profile.track);
  const [target, setTarget] = useState(profile.targetMajorId);
  const dirty = track !== profile.track || target !== profile.targetMajorId;
  const guidance = useMemo(() => computeGuidance(ins.examWork.length, ins.mastery, track), [ins.examWork.length, ins.mastery, track]);
  const save = useAction(() => updateProfile({ track, targetMajorId: target }), { success: t('national.profile.saved') });

  return (
    <Screen
      bar={<NavBar title={t('national.profile.title')} fallback="/national" />}
      footer={
        <StickyFooter>
          <Button block disabled={!dirty} loading={save.pending} onClick={() => save.run()}>
            {t('common.saveChanges')}
          </Button>
        </StickyFooter>
      }
    >
      <StateSwitch {...screen} skeleton={<SkeletonList rows={5} avatar={false} />}>
        <section className="space-y-3">
          <SectionHeader title={t('national.profile.school')} />
          <ListGroup>
            <KeyValue label={t('national.profile.grade')} value={t('national.gradeN', { n: profile.grade })} />
            <KeyValue label={t('national.profile.schoolName')} value={L(learner.school)} />
            <KeyValue label={t('national.profile.year')} value={<span className="tnum">{learner.academicYear}</span>} />
          </ListGroup>
          <p className="flex items-center gap-1.5 text-caption text-ink3">
            <Lock size={13} aria-hidden />
            {t('national.profile.gradeNote')}
          </p>
        </section>

        <section className="space-y-3">
          <SectionHeader title={t('national.profile.track')} />
          <ListGroup>
            <div role="radiogroup" aria-label={t('national.profile.track')} className="divide-y divide-line">
              {tracks.map((x) => (
                <RadioRow
                  key={x}
                  selected={track === x}
                  disabled={locked && track !== x}
                  onSelect={() => {
                    if (locked || track === x) return;
                    setTrack(x);
                    // A target that is not offered for the new track cannot stay selected.
                    if (target && !majors.find((mj) => mj.id === target)?.tracks.includes(x)) setTarget(undefined);
                  }}
                  title={t(`national.track.${x}`)}
                  subtitle={t(`national.profile.trackNote.${x}`)}
                />
              ))}
            </div>
          </ListGroup>
          {locked ? (
            <Notice tone="warning" icon={Lock} title={t('national.profile.lockedTitle')}>
              {t('national.profile.lockedBody')}
            </Notice>
          ) : (
            <p className="text-caption text-ink3">{t('national.profile.trackHint')}</p>
          )}
        </section>

        <section className="space-y-3">
          <SectionHeader title={t('national.profile.target')} />
          <p className="text-caption text-ink3">{t('national.profile.targetHint')}</p>
          <ListGroup>
            <div role="radiogroup" aria-label={t('national.profile.target')} className="divide-y divide-line">
              <RadioRow selected={!target} onSelect={() => setTarget(undefined)} title={t('national.profile.noTarget')} />
              {guidance.matches.map((x) => (
                <RadioRow
                  key={x.major.id}
                  selected={target === x.major.id}
                  disabled={!x.trackOk}
                  onSelect={() => setTarget(x.major.id)}
                  title={L(x.major.title)}
                  subtitle={x.trackOk ? L(x.major.college) : t('national.profile.notForTrack')}
                  meta={guidance.eligible && x.trackOk ? <span className="tnum shrink-0 text-caption font-bold text-ink2">{t('national.guidance.matchN', { n: x.match })}</span> : undefined}
                />
              ))}
            </div>
          </ListGroup>
        </section>
      </StateSwitch>
    </Screen>
  );
}
