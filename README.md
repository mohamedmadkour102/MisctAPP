# MISCT Learner — interactive prototype

A high-fidelity, fully interactive prototype of the MISCT learner mobile app. It runs in the browser, is
mobile-first, bilingual (English / Arabic with full RTL), has Light and Dark themes, and simulates the whole
product locally — there is no backend, no real authentication and no network calls.

It implements the full product vision of the learner app blueprint, including the learner-facing features
that the backend does not serve yet (listed in [`ASSUMPTIONS.md`](./ASSUMPTIONS.md)).

## What is in it

Sign-in · Home · notifications · YARA assistant · teacher feedback and messages · courses and catalogue ·
lesson player (with an interactive lesson) · live classes and the classroom companion · assignments ·
quizzes · practice exercises · **mock exams** (a full timed practice paper per course, built from its
question bank, never counted in grades, with a result per unit) · calendar · progress, grades, attendance,
XP, leaderboard · certificates · account, settings, security, support · national exams · **community**
(study groups created with classmates around an assignment — chat, shared plan, shared files — and open,
teacher-moderated spaces where all students chat) · **lifestyle** (Sports, Health, Culture,
Food, Travel, Transport, a student card with partner offers, and the link with the parent portal).

## Run it

```bash
npm install
npm run dev        # http://localhost:5183
npm run build      # type-checks, then writes a static site to dist/
npm run preview    # serves dist/ on http://localhost:5184
node scripts/check.mjs   # translation parity, missing keys, RTL-unsafe classes, off-token colours
```

`dist/` is a plain static site (relative asset paths, hash routing). Copy it to any static host and share the URL.

## How to demo it

- **On a laptop (≥ 900px wide)** the app opens in *review mode*: a device frame with the learner app inside
  and a control panel beside it. The panel is not part of the product. It switches device size
  (360 / 390 / 430 / tablet / browser), language, theme, text size, **demo scenario**, forced screen state
  (loading / empty / error / offline / no access), fires simulated events (push notification, teacher grades
  the latest submission, school approves an access request, session expiry) and opens deep links.
- **On a phone or tablet** the learner app is the whole page. The same controls live on the unlinked page
  `#/demo` (also reachable from the sign-in screen and from Account → About).
- **Sign in** with one tap on "Continue as Ahmed Mansour". Any email + any password also works.
- State is saved in the browser (`localStorage`), so a refresh keeps the demo progress. **Reset demo data**
  (control panel, sign-in screen, Account → About) restores the selected scenario.
- Dates are relative to "now": whenever the demo is opened there is a class that is live, work due soon and
  work already graded.

### Demo scenarios

| Scenario | What it shows |
|---|---|
| Active learner | Mid-term, mixed progress, a quiz to take, one overdue task, unread teacher feedback |
| New learner | Just enrolled: zero progress — every empty state and onboarding path |
| High performer | Top of the class, long streak, strong grades, more certificates |
| Overdue assignments | Several late tasks, missed sessions, teachers following up |
| Taking an exam | A timed quiz and a national exam in progress (resume banners, running timers) |
| Course just completed | A course finished minutes ago and its certificate issued |

Each scenario is a complete dataset built by the same code path (`src/data/build.ts`): scores, XP, activity,
certificates and analytics are computed from the records, never typed in.

## Project layout

```
src/
  app/            entry shell: routing, auth guard, app frame, presentation commands
  components/     the design system: ui, overlays, layout, domain cards, charts
  design/         tokens.css (semantic colour tokens, light + dark) and base styles
  data/
    types.ts      domain model (mirrors the backend learner DTOs, extended for gaps G1–G10)
    content/      static bilingual mock content (courses, lessons, questions, feedback…)
    build.ts      scenario builder — turns content + a progress plan into the database
    derive.ts     pure derivations (progress, grades, calendar, leaderboard, certificates…)
  state/          persisted stores: db (mock backend), settings, session, demo; actions = the write API
  services/       mock service layer — one function per learner endpoint
  features/       one folder per module (auth, home, notifications, yara, teachers, learning, lesson,
                  live, calendar, tasks, progress, account, national, community, lifestyle)
  i18n/           translate / format helpers and en + ar dictionaries (one file per module)
  presentation/   review mode: device frame, control panel, /demo page
docs/UI_GUIDE.md  the rules every screen follows
```

### Replacing the mock with the real API

Screens never touch storage directly. They read through selectors (`src/state/selectors.ts`) and write through
`src/state/actions.ts`, each action annotated with the endpoint it stands for (`PUT /learner/scenes/{id}/progress`,
`POST /learner/assessments/attempts/{id}/submit`, …). `src/services/index.ts` groups them by endpoint.
Moving to the real backend means re-implementing those functions against HTTP; the screens stay as they are.

## Notes

- The lesson "video" is an original simulated player (animated, narrated slides built from the lesson content)
  — no third-party media is bundled.
- YARA replies are generated from the learner's own data, not by a model, and are labelled as such in the UI.
- No real personal data is used. All people and the school are fictional.
- See [`ASSUMPTIONS.md`](./ASSUMPTIONS.md) for the design decisions taken where the blueprint left a question open.

## Verification status (2026-12-04)

Checked:

- `npx tsc --noEmit` clean, `npm run build` succeeds, `node scripts/check.mjs` passes (translation parity for
  every key, no missing keys, no RTL-unsafe or off-token classes).
- An automated sweep of 71 routes at 360px found no crash, no leaked translation key and no element outside
  the viewport, in: English/light (active), Arabic/dark/130% text (new learner), English/light (overdue),
  Arabic/light (high performer), English/light (exam), Arabic/dark (course completed, 15 key routes).
- Walked by hand at 390px: sign-in, Home, lesson player to completion, quiz with all five question types
  through to the result, assignment submission and simulated grading, live class join → poll → end →
  attendance, national exam start → submit → result, course enrolment, review mode (device, language,
  scenario switching).

Not yet exercised by hand (the screens render and passed the sweep, the interactions inside them were not
clicked through): certificate download / share / verify, note editing and sharing, two-factor set-up,
support tickets, calendar event sheet, gap practice, challenges, guidance details, reference reading,
whiteboard drawing, session expiry. Not tested: real phones, Safari/Firefox, a screen reader pass.

### Added 2026-12-06 (client feedback)

Community and course mock exams. Checked: type-check, audit script and build pass; the new routes were swept
at 360px in Arabic/dark/130% (new learner) and English/light (overdue); walked by hand — creating a study
group from an assignment (classmates join and reply, the assignment screen then shows the group), the group
plan, an open space, the mock exam list, intro and a past result with its per-unit breakdown. Not clicked
through: sitting a mock exam to the end (it uses the quiz runner that was tested), group info actions
(add members, rename, leave, report), liking / replying / reporting in a space, accepting an invitation.

### Added 2026-12-09 (second client review) — Lifestyle

A new pillar at `/lifestyle`, reached from the six icons on Home, from Account and from the Calendar:

- **Sports** — next session with "I'll be there / I can't make it", the week, the coach's training plan to
  tick through, school and extracurricular programmes (paid ones go to the parent), matches, fitness record.
- **Health** — the school medical record, vaccinations, clinic visits and "I don't feel well" booking,
  measurements and screenings, documents, a daily habits programme.
- **Culture** — teachers' recommendations (books, stories, films, screenings), my list and reading goal,
  library reservations, film-club seats, school events.
- **Food** — cafeteria menu with allergens, pre-order with a pick-up code, canteen wallet with the parent's
  daily limit and top-up requests, food habits computed from what was ordered.
- **Travel** — school trips, registration through the parent's consent, packing list and documents.
- **Transport** — today's journeys, a drawn live route with a replay when no bus is on the road, "I won't
  ride", a different drop-off for a day, history.
- **Student card & offers** — digital ID with QR and pilot partner offers with one-time codes.
- **Parent link** (`/lifestyle/parent`) — what the parent sees and does per section, requests and recent
  activity. The parent's answer is simulated about 9 seconds after a request (see ASSUMPTIONS L3).

Checked: type-check, audit script and build pass; 35 routes swept at 360px in English/light (active) and
Arabic/dark/130% (new learner) with no crash, leaked key or overflow. Walked by hand at 390px: wallet
top-up request → approval → balance; paid programme request → approval → enrolled; trip request →
confirmed; "I won't ride"; ticking the training plan; booking a clinic visit; using an offer (code + QR);
Lifestyle items in the Calendar; the presenter's "approve" command. Not clicked through: meal pre-order to
the pick-up code, library reservation and film-club booking, reading progress and reflection, packing
list and passport upload, drop-off change, vaccination consent, record correction, document upload, the
habits programme, try-out booking, the route replay controls, and all of it on a real phone.

## Known limitations

- One JavaScript bundle of about 2.3 MB (660 KB gzipped); no code splitting.
- "Remind me" on a live session stores the choice but nothing fires later (there is no scheduler).
- A simulated support reply that is still pending is lost if the page is reloaded.
- After discarding a quiz attempt, the browser's Forward button starts a fresh attempt.
- Live and "later today" sessions are pinned to the current time, so opening the demo late at night shows
  a class at an unusual hour.
- The narration settings screen offers a voice sample through the browser's speech engine; where no
  matching voice exists it stays silent. The lesson player itself has no audio.
