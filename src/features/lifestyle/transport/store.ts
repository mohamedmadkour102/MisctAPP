import type { Day, ID, LText, Lang } from '@/data/types';
import { makeFmt, pickL, translate } from '@/i18n';
import { parseDay } from '@/lib/time';
import { useSettings } from '@/state/settings';
import { createLifeStore } from '../kit';
import { askParent, onParentDecision, tellParent } from '../parent';
import { journeyId } from './logic';
import { seedTransport } from './seed';
import type { Dir, Override, TransportState } from './types';

/**
 * The learner's school bus: the route and timetable set by the school, the log of his journeys, and
 * the two things he can change himself — not riding one journey, and asking for another drop-off.
 */
const store = createLifeStore<TransportState>('transport', 1, seedTransport);
export const useTransport = store.use;
export const getTransport = store.get;

const ROOT = '/lifestyle/transport';

type Sentence = (lang: Lang, day: (d: Day) => string) => string;
function sayIn(lang: Lang, make: Sentence): string {
  const { timezone, dateFormat, hour12 } = useSettings.getState();
  const fmt = makeFmt(lang, { timezone, dateFormat, hour12 }, (key, params) => translate(lang, key, params));
  return make(lang, (d) => fmt.day(parseDay(d)));
}
/** The same sentence in both languages, for what the parent portal is told. */
const inBoth = (make: Sentence): LText => ({ en: sayIn('en', make), ar: sayIn('ar', make) });
/**
 * A request's title and detail go out as plain text in the learner's current language: the parent
 * link copies a request out of its store when it is answered, and only plain strings survive that.
 */
const inCurrent = (make: Sentence): string => sayIn(useSettings.getState().lang, make);

const runName = (lang: Lang, dir: Dir) => translate(lang, `transport.run.${dir}`);

function touch(d: TransportState, day: Day, dir: Dir): Override {
  let o = d.overrides.find((x) => x.day === day && x.dir === dir);
  if (!o) {
    o = { day, dir };
    d.overrides.push(o);
  }
  return o;
}
/** Overrides that no longer say anything are dropped. */
const prune = (d: TransportState) => {
  d.overrides = d.overrides.filter((o) => o.notRiding || o.dropoff);
};

/** "I won't ride" for one journey, or taking it back. The driver's list and the parent are told. */
export function setNotRiding(day: Day, dir: Dir, value: boolean) {
  store.update((d) => {
    const o = touch(d, day, dir);
    o.notRiding = value || undefined;
    prune(d);
  });
  tellParent(
    'transport',
    inBoth((lang, when) => translate(lang, value ? 'transport.parentEvent.notRiding' : 'transport.parentEvent.ridingAgain', { run: runName(lang, dir), day: when(day) })),
    ROOT,
  );
}

/** Ask the parent to approve another drop-off for one afternoon. */
export function requestDropoff(day: Day, placeId: ID) {
  const st = store.get();
  const place = st.places.find((p) => p.id === placeId);
  if (!place) return;
  const stop = st.stops.find((s) => s.id === place.stopId);
  const request = askParent({
    area: 'transport',
    kind: 'dropoffChange',
    refId: journeyId(day, 'pm'),
    title: inCurrent((lang, when) => translate(lang, 'transport.parentAsk.title', { place: pickL(place.name, lang), day: when(day) })),
    detail: inCurrent((lang) => translate(lang, 'transport.parentAsk.detail', { stop: pickL(stop?.name, lang), address: pickL(place.address, lang) })),
    link: ROOT,
  });
  store.update((d) => {
    touch(d, day, 'pm').dropoff = { placeId, requestId: request.id, approved: false };
  });
}

/** Back to the usual stop (also clears a request the learner withdrew). */
export function clearDropoff(day: Day, tell = true) {
  const had = store.get().overrides.find((o) => o.day === day && o.dir === 'pm')?.dropoff;
  if (!had) return;
  store.update((d) => {
    const o = d.overrides.find((x) => x.day === day && x.dir === 'pm');
    if (o) delete o.dropoff;
    prune(d);
  });
  if (tell && had.approved) tellParent('transport', inBoth((lang, when) => translate(lang, 'transport.parentEvent.usualStop', { day: when(day) })), ROOT);
}

onParentDecision('transport', (request) => {
  if (request.kind !== 'dropoffChange') return;
  store.update((d) => {
    const o = d.overrides.find((x) => x.dropoff?.requestId === request.id);
    if (!o?.dropoff) return;
    if (request.status === 'approved') o.dropoff.approved = true;
    else delete o.dropoff;
    prune(d);
  });
});
