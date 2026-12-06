# UI guide — how every screen in this prototype is built

Read this once, then read the source of the kit (`src/components/*.tsx`) — it is short and is the real reference.

## 0. Ground rules

- **Stay in your lane.** Edit only your feature folder(s) and your i18n namespace files (`src/i18n/locales/en/<ns>.ts` and `ar/<ns>.ts`). Never edit `src/components`, `src/state`, `src/data`, `src/app`, `src/i18n/index.ts`, config files or another feature. If the kit lacks something, build it inside your feature folder.
- **No new dependencies.** Available: react 18, react-router-dom 6, zustand 5, immer, lucide-react, qrcode.react, clsx.
- **Do not start a dev server or use browser tools.** Verify with `npx tsc --noEmit 2>&1 | grep "src/features/<your-folder>\|locales/../<your-ns>"` from the project root. Other folders are being written in parallel; ignore their errors.
- TypeScript strict. No `any`. `import type` for types. Path alias `@/` → `src/`.

## 1. What "good" means here

This is a client-facing, high-fidelity prototype of a **native mobile app**. It must not look like a web dashboard or an AI-generated template.

- One screen = one job. Lead with what the learner needs to do; put secondary detail below.
- **Do not put everything in a card.** Use plain sections on the app background with `SectionHeader`, `ListGroup` for rows, and reserve `Card` for a single emphasised object. Never nest cards.
- One primary (orange) button per screen. Secondary actions are `outline`, `tonal` or `ghost`.
- No gradients, no glassmorphism, no decorative blobs/emoji, no drop shadows (only `shadow-float` on floating elements, already used by the kit).
- No lorem ipsum, no placeholder images. Artwork comes from `CourseCover`, `Avatar`, `IconTile`, `CertificateArt` or your own inline SVG using token colours.
- Dense but calm: 16px screen gutters, 12px between cards, 24px between sections, 4px spacing grid.
- Every button does something real (changes state, navigates, opens a sheet). No dead ends, no fake success toasts.

## 2. Tokens (Tailwind classes) — the only colours that exist

| Purpose | Classes |
|---|---|
| Backgrounds | `bg-app` (screen), `bg-surface` (cards, sheets), `bg-sunken` (inset rows, pressed), `bg-bar` (navy app bar), `bg-navy` (structural fills, selected chips) |
| Text | `text-ink` (primary), `text-ink2` (secondary), `text-ink3` (muted, still accessible), `text-ink4` (placeholders/disabled/decorative icons only), `text-white` on navy/danger |
| Borders | `border-line` (default), `border-line2` (controls, stronger) |
| Brand fills | `bg-orange` + `text-onaccent` (primary action), `bg-cyan` (progress, info marks) + `text-onaccent` |
| Brand text on light | `text-orange-ink`, `text-cyan-ink` (never `text-orange` / `text-cyan` for text — contrast) |
| States | `text-success-ink` / `bg-success`, `text-warning-ink` / `bg-warning`, `text-danger-ink` / `bg-danger` |
| Tints (badge/alert backgrounds) | `bg-tint-orange`, `bg-tint-cyan`, `bg-tint-blue`, `bg-tint-green`, `bg-tint-amber`, `bg-tint-red`, `bg-tint-slate` — pair with the matching `*-ink` text |

All of them switch automatically in dark mode. Never write a hex value, `rgb()`, `bg-[#…]`, `text-gray-…` etc. In inline SVG use `rgb(var(--c-navy))`, `--c-cyan`, `--c-orange`, `--c-ink`, `--c-line`, `--c-surface`…

**Type scale:** `text-display` (24, screen hero numbers), `text-title` (20, screen titles), `text-heading` (16 bold, card titles), `text-body` (15), `text-caption` (13), `text-micro` (11), `overline` (section labels, a utility class). `text-hero` (34) only for a single result number. Weights: `font-medium`, `font-semibold`, `font-bold`. Add `tnum` to every number that changes or sits in a column (scores, timers, ranks, counts).

**Radius:** `rounded-ctl` (8: buttons, inputs), `rounded-card` (12), `rounded-sheet` (20), `rounded-full`.

**Touch targets:** every tappable thing is at least 48px tall/wide (the kit handles this; for your own controls use `min-h-[48px]`).

## 3. RTL — the app is fully bilingual

- Logical utilities only: `ps- pe- ms- me- start- end- text-start text-end rounded-s- rounded-e- border-s border-e`. **Never** `pl pr ml mr left right text-left text-right`.
- Directional icons (arrows, chevrons, "next", send, progress arrows) get `className="rtl:-scale-x-100"`; `ChevronEnd` and `IconButton flip` do it for you. Play, clock, check icons do not flip.
- Mixed-language text (an English course title in the Arabic UI): add the `auto-dir` class so the text aligns by its own direction.
- Charts and media timelines stay left-to-right (`dir="ltr"`), like the kit charts.
- Use Latin digits everywhere.

## 4. Strings, content, dates

```tsx
const t = useT();      // UI strings:  t('tasks.submit')  t('tasks.left', { n: 3 })  plural: t('common.lessonsCount', { count })
const L = useL();      // seeded bilingual content:  L(course.title)   (also accepts plain strings)
const fmt = useFmt();  // fmt.when(iso) "Today · 4:00 PM" · fmt.day · fmt.dateLong · fmt.dateNum · fmt.time · fmt.rel · fmt.clock(sec) · fmt.duration(sec) · fmt.num · fmt.pct · fmt.fileSize(kb)
```

- **No hard-coded visible string, ever** — including aria-labels, placeholders, toasts.
- Your namespace file exports one nested object: `export default { screenA: { title: '…' } }`. Keys are `'<ns>.screenA.title'`. English and Arabic files must have identical keys. Plurals: `key_one`, `key_other` in English; `key_one`, `key_two`, `key_few`, `key_many`, `key_other` in Arabic.
- `common.*` already has generic words (save, cancel, statuses, levels, subjects…) — read `src/i18n/locales/en/common.ts` and reuse.
- Arabic is written natively (Modern Standard Arabic, school vocabulary: مادة، درس، وحدة، واجب، اختبار، تمرين، حصة مباشرة، علامة، ملاحظات المعلّم), not translated word by word. Keep it concise — Arabic labels must fit the same buttons.

## 5. Screen anatomy

```tsx
import { useNavigate, useParams } from 'react-router-dom';
import { Screen, NavBar, StickyFooter, StateSwitch, useScreenState, useAction, Button, SectionHeader, ListGroup, ListRow, EmptyState, SkeletonList } from '@/components';
import { useDb } from '@/state/db';
import { useT, useL, useFmt } from '@/i18n';

export function ExampleScreen() {
  const t = useT(); const L = useL();
  const { id = '' } = useParams();
  const item = useDb((s) => s.assignments[id]);
  const screen = useScreenState('tasks.assignment');            // simulated first load + presentation overrides
  const submit = useAction(() => submitAssignment(id, draft), { success: t('tasks.assignment.submitted') });

  if (!item) return <Screen bar={<NavBar title={t('tasks.assignment.title')} fallback="/learning/tasks" />}><EmptyState title={t('common.emptyTitle')} /></Screen>;

  return (
    <Screen
      bar={<NavBar title={L(item.title)} fallback="/learning/tasks" actions={/* IconButtons */ null} />}
      footer={<StickyFooter><Button block loading={submit.pending} onClick={() => submit.run()}>{t('common.submit')}</Button></StickyFooter>}
    >
      <StateSwitch {...screen} skeleton={<SkeletonList rows={4} />}>
        <section className="space-y-3">
          <SectionHeader title={t('tasks.assignment.instructions')} />
          …
        </section>
      </StateSwitch>
    </Screen>
  );
}
```

- `Screen` gives the 16px gutters and `space-y-6` between direct children; pass `padded={false}` for full-bleed layouts (players, chat) and manage padding yourself. Edge-to-edge carousel inside a padded screen: `-mx-4 px-4 flex gap-3 overflow-x-auto no-scrollbar`.
- **Tab roots** (Calendar, Progress, Account) use `<BrandBar title={…} />`; pushed screens use `<NavBar title fallback="/parent" />`. `fallback` is where Back goes when the screen was opened directly. Immersive flows (exam runner, live room) may use `<NavBar tone="navy" close={X} onBack={…} />`.
- The bottom tab bar is rendered by the app shell on tab roots only — do not render it.
- Every list/detail screen calls `useScreenState('<unique.key>')` and wraps its content in `StateSwitch` with a fitting skeleton. Also handle **real** emptiness (a scenario with no data) with `EmptyState` that says what to do next and offers the action.
- Mutations go through `useAction(fn, { success })`: it adds latency, a `pending` flag for `Button loading`, and fails correctly when the presenter forces offline/error. Pass `offlineOk: true` for things that would queue locally (notes, bookmarks, lesson progress).
- Overlays: `BottomSheet` (pickers, forms, details), `Dialog` (confirm destructive / irreversible actions: submit, delete, leave), `toast(message, { tone })`.

## 6. Data

- Types: `src/data/types.ts`. Read the whole file.
- Read: `useDb((s) => s.courses[id])` or the hooks in `src/state/selectors.ts` (`useEnrolledCourses`, `useCourseProgress`, `useOpenTasks`, `useCalendarItems`, `useGradeRows`, `useLeaderboard`, `useOverallStats`, …). Pure helpers live in `src/data/derive.ts` (`assessmentState`, `assignmentStatus`, `isLessonLocked`, `chapterUnlocked`, `courseGrade`, `learningSeries`, `attendanceSummary`, …) — call them with `useDb()` state inside `useMemo`, or via `derive.*` re-exported from selectors.
- Write: functions in `src/state/actions.ts` (read it — it lists every cross-cutting action and what each one updates). For changes local to your module use `mutate((d) => { … })` from `@/state/db` (immer draft; derived fields are re-synced).
- Award XP / log activity / notify from your own mutations with the helpers `addXp`, `addActivity`, `addNotification`, `addStudyMinutes` (they take the draft).
- Feature-local state that must survive refresh: a small zustand `persist` store inside your folder (key `misct.<feature>`), and register `onDemoReset(() => …)` from `@/state/bridge` so "Reset demo" clears it.
- Never hard-code counts or statuses in the UI. Everything shown must come from the store so that the six demo scenarios (active, new learner, high performer, overdue, taking an exam, course completed) all render coherently — including the **new learner** scenario where most lists are empty.

## 7. Routing

- Your `features/<name>/routes.tsx` exports a `RouteObject[]` with **absolute** paths; it is already spread into the authenticated route tree in `src/app/routes.tsx`.
- Navigate with `useNavigate()`. Notification/feedback links in the data use the route map in the brief you were given — implement exactly those paths.
- A screen must be reachable from the UI and must have a way back.

## 8. Accessibility & motion

- Icon-only buttons need `label` (IconButton) or `aria-label`. Form controls need labels (`TextField label`).
- Do not remove focus outlines. Status is never colour-only: pair colour with an icon or text.
- Motion: only the kit animations (`animate-fade-in`, `animate-pop-in`, `animate-page-in`) and CSS transitions on width/opacity/transform ≤ 300ms. One celebratory moment per achievement at most, and it must respect reduced motion (the global CSS already neutralises animations).
- Layouts must hold at 360px width and with text scaled to 130% (text sizes scale via `--ts`; avoid fixed heights around text, use `min-h`).
