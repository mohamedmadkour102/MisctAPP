import { current } from 'immer';
import { showPush } from '@/components';
import type { ID, ISO, LText, ScenarioId, Txt } from '@/data/types';
import { pickL } from '@/i18n';
import { uid } from '@/lib/ids';
import { relIso } from '@/lib/time';
import { addNotification } from '@/state/actions';
import { getDb, mutate } from '@/state/db';
import { useSettings } from '@/state/settings';
import { createLifeStore, type LifeArea } from './kit';

/**
 * The link with the parent portal, as the learner experiences it.
 *
 * Two things travel over it:
 *  - requests the learner cannot settle alone (a paid programme, a trip consent, a wallet top-up):
 *    the parent answers them in the parent portal; here the answer is simulated a few seconds later;
 *  - things the parent is simply told or does (boarding alerts, an absence report, a top-up).
 *
 * Sections never touch the store directly: they call askParent / tellParent and react to the answer
 * through onParentDecision.
 */

export type ParentRequestStatus = 'pending' | 'approved' | 'declined' | 'cancelled';

export interface ParentRequest {
  id: ID;
  area: LifeArea;
  /** Section-defined kind, e.g. 'tripConsent', 'walletTopUp', 'programEnrol'. */
  kind: string;
  /** Id of the thing inside the section this request is about (trip id, programme id…). */
  refId?: ID;
  /** What is being asked, as the parent reads it ("Consent for the Petra trip"). */
  title: Txt;
  detail?: Txt;
  /** Money the parent would pay or release, in JD. */
  amount?: number;
  status: ParentRequestStatus;
  createdAt: ISO;
  decidedAt?: ISO;
  /** Screen that shows the result. */
  link: string;
}

/** Something the parent did, or was told automatically. */
export interface ParentEvent {
  id: ID;
  area: LifeArea;
  text: Txt;
  at: ISO;
  link?: string;
}

interface ParentState {
  requests: ParentRequest[];
  events: ParentEvent[];
}

const L = (en: string, ar: string): LText => ({ en, ar });

function seedParent(scenario: ScenarioId, now: Date): ParentState {
  if (scenario === 'new') return { requests: [], events: [] };
  const at = (d: number, t: string) => relIso({ d, t }, now);
  return {
    requests: [],
    // Each line mirrors a fact seeded inside the section it belongs to.
    events: [
      { id: 'pe-1', area: 'transport', text: L('Was notified when you boarded the morning bus', 'وصله إشعار بصعودك حافلة الصباح'), at: at(-1, '06:52'), link: '/lifestyle/transport' },
      { id: 'pe-2', area: 'food', text: L('Topped up your canteen wallet · JD 10.00', 'شحن محفظة المقصف · 10.00 د.أ'), at: at(-3, '18:20'), link: '/lifestyle/food/wallet' },
      { id: 'pe-3', area: 'travel', text: L('Signed the consent form for the Jordan Museum visit', 'وقّع نموذج الموافقة على زيارة متحف الأردن'), at: at(-24, '20:05'), link: '/lifestyle/travel' },
      { id: 'pe-4', area: 'health', text: L('Updated your emergency contact', 'حدّث جهة الاتصال في حالات الطوارئ'), at: at(-40, '19:30'), link: '/lifestyle/health' },
      { id: 'pe-5', area: 'sports', text: L('Approved your place in the Football Academy', 'وافق على تسجيلك في أكاديمية كرة القدم'), at: at(-60, '17:45'), link: '/lifestyle/sports' },
    ],
  };
}

const store = createLifeStore<ParentState>('parent', 1, seedParent);
export const useParentLink = store.use;

const nowIso = () => new Date().toISOString();
const asL = (text: Txt): LText => (typeof text === 'string' ? { en: text, ar: text } : text);

/* ───────────── Answers ───────────── */

type DecisionHandler = (request: ParentRequest) => void;
const handlers: Partial<Record<LifeArea, DecisionHandler[]>> = {};

/** A section registers once, at module load, to apply the parent's answer to its own state. */
export function onParentDecision(area: LifeArea, handler: DecisionHandler) {
  (handlers[area] ??= []).push(handler);
}

/** How long the simulated parent takes to answer while the app is open. */
const ANSWER_MS = 9000;
const timers = new Map<ID, number>();

function schedule(id: ID, delay = ANSWER_MS) {
  if (timers.has(id)) return;
  timers.set(
    id,
    window.setTimeout(() => {
      timers.delete(id);
      decide(id, 'approved');
    }, delay),
  );
}

function decide(id: ID, status: 'approved' | 'declined', quiet = false): ParentRequest | undefined {
  let decided: ParentRequest | undefined;
  store.update((d) => {
    const r = d.requests.find((x) => x.id === id);
    if (!r || r.status !== 'pending') return;
    r.status = status;
    r.decidedAt = nowIso();
    // a plain copy: the draft (and its nested title/detail) is revoked once the update ends
    decided = current(r);
  });
  const request = decided;
  if (!request) return undefined;
  const pending = timers.get(id);
  if (pending != null) {
    window.clearTimeout(pending);
    timers.delete(id);
  }
  (handlers[request.area] ?? []).forEach((fn) => fn(request));

  const guardian = getDb().learner.guardian.name;
  const title = status === 'approved' ? L(`${guardian.en} approved your request`, `وافق ${guardian.ar} على طلبك`) : L(`${guardian.en} declined your request`, `لم يوافق ${guardian.ar} على طلبك`);
  const body = asL(request.title);
  mutate((d) => void addNotification(d, { type: 'system', title, body, link: request.link }), { sync: false });
  if (!quiet) {
    const lang = useSettings.getState().lang;
    showPush({
      title: pickL(title, lang),
      body: pickL(body, lang),
      onOpen: () => {
        window.location.hash = `#${request.link}`;
      },
    });
  }
  return request;
}

/**
 * Called once when the app starts (after every section has registered its handler): requests that
 * were still waiting when the app was closed are answered now, the rest get their timer back.
 */
export function startParentLink() {
  const now = Date.now();
  for (const r of store.get().requests) {
    if (r.status !== 'pending') continue;
    const waited = now - new Date(r.createdAt).getTime();
    if (waited >= ANSWER_MS) decide(r.id, 'approved', true);
    else schedule(r.id, Math.max(3000, ANSWER_MS - waited));
  }
}

/** Presentation control: the parent answers everything that is waiting, now. */
export function answerPendingParentRequests(): number {
  const waiting = store.get().requests.filter((r) => r.status === 'pending');
  waiting.forEach((r, i) => decide(r.id, 'approved', i > 0));
  return waiting.length;
}

/* ───────────── What sections call ───────────── */

export interface AskParentInput {
  area: LifeArea;
  kind: string;
  refId?: ID;
  title: Txt;
  detail?: Txt;
  amount?: number;
  link: string;
}

/** Send a request to the parent portal. The answer arrives through onParentDecision. */
export function askParent(input: AskParentInput): ParentRequest {
  const request: ParentRequest = { ...input, id: uid('pr'), status: 'pending', createdAt: nowIso() };
  store.update((d) => {
    d.requests.unshift(request);
  });
  schedule(request.id);
  return request;
}

/** The learner withdraws a request that has not been answered yet. */
export function cancelParentRequest(id: ID) {
  const timer = timers.get(id);
  if (timer != null) {
    window.clearTimeout(timer);
    timers.delete(id);
  }
  store.update((d) => {
    const r = d.requests.find((x) => x.id === id);
    if (r && r.status === 'pending') {
      r.status = 'cancelled';
      r.decidedAt = nowIso();
    }
  });
}

/** Record something the parent is told automatically (an absence report, a meal order, a boarding). */
export function tellParent(area: LifeArea, text: Txt, link?: string) {
  store.update((d) => {
    d.events.unshift({ id: uid('pe'), area, text, at: nowIso(), link });
    if (d.events.length > 40) d.events.length = 40;
  });
}

/* ───────────── Reading ───────────── */

/** The latest request about one thing (a trip, a programme), whatever its state. */
export function useParentRequestFor(area: LifeArea, refId: ID | undefined, kind?: string): ParentRequest | undefined {
  return useParentLink((s) => (refId ? s.requests.find((r) => r.area === area && r.refId === refId && (!kind || r.kind === kind)) : undefined));
}

export function usePendingParentCount(area?: LifeArea): number {
  return useParentLink((s) => s.requests.reduce((n, r) => n + (r.status === 'pending' && (!area || r.area === area) ? 1 : 0), 0));
}
