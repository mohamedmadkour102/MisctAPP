# Assumptions and reversible decisions

Decisions taken where the blueprint (section 9, "open decisions") or the brief left a question open.
Each one is isolated so it can be changed without touching the screens.

## Product

| # | Decision | Why | Where to change |
|---|---|---|---|
| 1 | **Brand name "MISCT"** with a neutral original mark. The portal screenshot shows "SOSME"; the project is MISCT. | The blueprint could not settle which name ships. | `Logo` / `LogoMark` in `src/components/layout.tsx`, `common.appName` |
| 2 | **Persona: a secondary-school student** — Ahmed Mansour, Grade 12, Scientific Track, at the fictional "Al Manara International School". | The requirements speak of grades, teachers, homework, guardians and national exams; the portal samples were corporate training. | `src/data/content/` |
| 3 | **Terminology:** course = مادة, chapter/unit = وحدة, grade = علامة, assignment = واجب, quiz = اختبار. | School vocabulary. If the product must also serve corporate training, terms should come from organisation settings. | `src/i18n/locales/*` |
| 4 | **National exams = a generic Arab secondary-school leaving exam**, no real exam board named. | The backend module is exam-board agnostic. | `src/features/national/data/` |
| 5 | **Guardian role is a separate app.** The role chooser shows Guardian and Teacher as "opens in another app". | Blueprint question 7. | `RoleSelect` in `src/features/auth/routes.tsx` |
| 6 | **Live classes open in the meeting tool; the app is a companion** (chat, polls, raise hand, slides, board, attendance). The prototype simulates the join and the room. | Matches the backend (`meetUrl` + `LiveClassroomHub`). Blueprint question 4. | `src/features/live/` |

## Added after the first client review

| # | Decision | Why | Where to change |
|---|---|---|---|
| A1 | **Community is reached from an icon in the app bar** (with an unread badge), plus Home, Account and the assignment screen — not a sixth tab. | The bottom navigation stays at the five destinations of the blueprint. | `BrandBar` in `src/components/layout.tsx` |
| A2 | **Study groups are for planning and discussion; every student still submits their own work.** Stated in the group, the plan and the assignment screen. | Group work must not turn into copied submissions. | `src/features/community/` |
| A3 | **Open spaces are teacher-moderated**, with community guidelines accepted once, and a report action on every message and group. | A school product needs visible safeguarding. | `src/features/community/shared.tsx` |
| A4 | **Course mock exams are assembled from the course's own question bank** (unit quizzes + practice sets), balanced across units, timed, unlimited sittings, and never part of the grade or the gradebook. | "So the student can practise" — practice must be safe to fail. | `buildMockExam` in `src/data/build.ts` |
| A5 | Neither feature exists in the backend today; both are product proposals shown with simulated classmates and data. | — | — |

## Added after the second client review — Lifestyle

The client asked for a new pillar, **Lifestyle**, with six sections (Sports, Health, Culture, Food, Travel,
Transport), "all to be linked with the parent portal", plus the future idea of partner offers for students.

| # | Decision | Why | Where to change |
|---|---|---|---|
| L1 | **Lifestyle is a section on Home (six icons) and a hub at `/lifestyle`**, also listed in Account — not a sixth tab. | Six tabs do not fit a 360px phone with readable labels. If Lifestyle should be a tab, one of the five current ones has to move (Account is already reachable from the avatar in the app bar). | `src/features/home/routes.tsx`, `TabBar` in `src/components/layout.tsx` |
| L2 | **Sport leads the hub** as the one emphasised card. | The client called sport the most prominent side. | `src/features/lifestyle/hub.tsx` |
| L3 | **The parent link is simulated from the learner's side only.** Anything the learner cannot settle alone (a paid programme, a trip consent, a wallet top-up, a record correction, a different drop-off) becomes a request; the "parent" approves about 9 seconds later and a push banner arrives. `/lifestyle/parent` shows who is linked, what they see per section, open requests and recent activity. | The parent portal is a separate product; the learner app only needs to show both ends of the link. Real approval times, declines and payments are not modelled. | `src/features/lifestyle/parent.ts` |
| L4 | **Chats, notes and study groups are stated as not shared with the parent.** | A boundary a teenager will ask about; to be confirmed with the client. | `lifestyle.parent.privacy` |
| L5 | **Money is in Jordanian dinar** and the school week is Sunday–Thursday, like the rest of the demo data. | Consistency with the seeded school. | `formatMoney` in `src/features/lifestyle/kit.ts` |
| L6 | **Health shows a school-level medical record** (allergies, vaccinations, clinic visits, measurements, screenings). The learner cannot edit it: corrections go to the parent. | Medical data belongs to the parent and the school nurse; the app must not become a place where a student rewrites it. Storing such data needs a privacy and consent review before any real build. | `src/features/lifestyle/health/` |
| L7 | **Transport tracking is a drawn route, not a map**, and when no journey is under way it plays the most recent one back, labelled as a replay. | No map provider, GPS feed or bus hardware exists yet; the screen must still work whenever the demo is opened. | `src/features/lifestyle/transport/` |
| L8 | **Student card & partner offers are a labelled pilot** with invented partner names. | The client described it as a future partnership idea, not a signed programme. | `src/features/lifestyle/perks/` |
| L9 | **Dated Lifestyle items of the coming week also appear in the Calendar** under a "Lifestyle" filter. | "The planning must appear in front of the student." | `src/features/calendar/CalendarScreen.tsx` |
| L11 | **Lifestyle state lasts for the day.** Reopened on a later day, each section is seeded again for that day (the rest of the app shifts its dates instead). | Sport, the bus and the canteen follow the school week; shifting dates by whole days would move Thursday's training to a weekend. | `createLifeStore` in `src/features/lifestyle/kit.ts` |
| L10 | None of this exists in the backend today: cafeteria, clinic, transport, library and trip systems would each be an integration. Every screen runs on invented local data. | — | — |

## Features shown that the backend does not serve to learners yet (blueprint gaps)

| Gap | In the prototype |
|---|---|
| G1 refresh token | "Keep me signed in" + a session-expiry flow that returns the learner to where they were |
| G2 gradebook | Unified gradebook, grade per course (60% assessments / 40% assignments, letters A ≥ 90 … F < 60) |
| G3 teacher comments | Teacher feedback list and detail, linked to the graded work |
| G4 assignment submission | Text / file / link submission, history, resubmission, grade and feedback |
| G5 attendance | Attendance recorded on leaving a live session, attendance history |
| G6 past attempts | Result and answer review for any past attempt, attempt history |
| G7 messaging | Conversations with teachers (reply to feedback, new message) |
| G8 YARA | Context-aware simulated assistant (clearly labelled as simulated) |
| G9 full identity | Student ID, grade, section, track, school, guardian in the profile |
| G10 push | Simulated push banners with deep links; notification preferences |

The weighting, letter thresholds, XP values (`src/data/rules.ts`), unlock rule (a unit opens when the previous
unit's quiz is passed) and certificate rules are **product proposals**, not backend facts.

## Design system

| # | Decision | Why |
|---|---|---|
| 7 | **Primary buttons are orange with a deep-navy label**, not white. Cyan fills also carry a navy label. | White on `#FF6A00` is 2.9:1 and on `#20ACE3` 2.6:1 — both fail WCAG AA for button text. Navy on orange is 4.6:1+. The brand colours themselves are unchanged. |
| 8 | **Orange / cyan text uses darker "ink" variants** (`#B44600`, `#096F99`) on light surfaces. | Same reason; the brand hues are kept for fills, progress and marks. |
| 9 | **Muted text is `#64748B`**; the blueprint's `#94A3B8` is kept for placeholders, disabled and decorative icons only. | `#94A3B8` on white is 2.6:1. |
| 10 | **Active tabs are orange everywhere** (the portal mixes cyan and orange). | Blueprint question 6. |
| 11 | **Top-level tabs use the navy app bar; pushed screens use a light bar with a back arrow.** | Keeps the brand frame where the learner orients, and keeps detail screens calm. |
| 12 | **Fonts: Inter + IBM Plex Sans Arabic**, bundled (no external requests). | Blueprint question 5; to confirm against the Figma file. |
| 13 | **Latin digits and the Gregorian calendar in both languages.** | Consistency with the web portal. |
| 14 | **Charts and media timelines are not mirrored in Arabic.** | Common practice for time axes and players. |
| 15 | **Dark theme tokens are proposed** (the portal has no dark design). | `preferences.theme` supports Dark. |
| 16 | **Course artwork and avatars are generated** (inline SVG, initials) instead of photos. | No stock or third-party imagery; consistent in both themes. |
| 17 | **Charts are small hand-built SVG components**, not a charting library. | Full control of tokens, RTL and bundle size for five chart types. |

## Prototype mechanics

| # | Decision |
|---|---|
| 18 | The prototype is a **web app** (React + TypeScript + Vite + Tailwind). The native stack (Flutter vs React Native) remains an open decision for the build phase. |
| 19 | Review mode embeds the app in an **iframe** so the product's own breakpoints apply inside the device frame and review controls stay outside the product. |
| 20 | **Any password, any 6-digit code** is accepted; nothing is validated against a server and nothing leaves the browser. |
| 21 | Uploaded files are **never read or stored** — only their name, size and type. A profile photo is downscaled and kept in `localStorage`. |
| 22 | On desktop "browser" width the app keeps the **same information architecture** in a centred column (max 720px) rather than turning into a web dashboard. |
