# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

GGQuiz is a Vietnamese-language learning platform (flashcards, exams, live exams, interactive textbooks, study planner, and an assistant called "Trợ thủ" in the UI). UI strings, API error messages and many comments are in Vietnamese; write new user-facing text in Vietnamese.

Four independent npm projects with no root `package.json` or workspace tooling. Run commands from inside each folder.

| Folder | Stack | Dev URL |
| --- | --- | --- |
| `ggquiz-backend` | Express 5 (CommonJS), Prisma 6, PostgreSQL | `:5000` |
| `ggquiz-web` | React 19, Vite, Tailwind 4, React Router 7 | `:5173` |
| `ggquiz-admin` | React 19, Vite, Ant Design 5 | `:5174` (strict) |
| `ggquiz-mobile` | Expo / React Native | Expo dev server |

`ggquiz-mobile` is still the blank Expo template. Before working on it, read `ggquiz-mobile/AGENTS.md`, which requires checking the versioned Expo docs.

## Commands

```bash
# backend
npm run dev                 # plain `node server.js`; restart manually after edits
npx prisma generate
npx prisma db push          # the repo has no migrations folder
node scripts/backfill-usernames.js [--apply]   # once, before db push, on a database without User.username

# web / admin
npm run dev
npm run build               # web also runs `tsc -b` first
npm run lint                # oxlint
npx oxlint src/path/File.jsx   # single file

# mobile
npm start
npx tsc --noEmit
```

There is no test framework or test script in any project. Verify changes with lint, build and by running the app.

## Configuration

Backend `.env`: `ggquiz-backend/.env.example` is incomplete. The code also reads `GEMINI_API_KEY`, `GEMINI_MODEL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `PEXELS_API_KEY`, `PIXABAY_API_KEY` and `UNSPLASH_ACCESS_KEY`.

Frontend: `VITE_API_URL` (includes the `/api` suffix) and, for web, `VITE_PIXABAY_API_KEY`. In `ggquiz-web`, `VITE_API_URL` only affects `mediaUrl()`; the axios `baseURL` in `src/api/client.js`, the auth URL in `pages/Login.jsx` and `pages/Register.jsx`, and `utils/speech.js` hardcode `http://localhost:5000`.

## Backend

`server.js` mounts one router per domain under `/api/*`, following `routes/xRoutes.js` → `controllers/xController.js`. Textbooks, grading, exam results, live exams, notifications, practice runs, the exam list, study set read / create / update, registration and user profiles go further, `routes` → `controllers` → `services` → Prisma: the controller only handles HTTP, the service holds the rules and throws `HttpError` (`services/httpError.js`), and pure logic with no I/O sits in `domain/`. Write new code that way. The older controllers (admin, auth, billing, exam, folder, quiz result, share, study set, user) still query Prisma directly for the rest. `services/` also holds shared helpers (mail, visibility, Gemini client, document and web page reading, and `translatedPdf.js`, which uses Puppeteer).

- **Auth**: `authMiddleware` (JWT required; sets `req.user.id` from the token's `userId`), `optionalAuthMiddleware` (public routes that personalise when logged in), and `adminMiddleware(roles)`, which re-reads the user from the DB to check role and ban status and sets `req.admin`.
- **Roles**: `STUDENT` (default), `TEACHER`, `ADMIN`. All back-office endpoints live in `routes/adminRoutes.js`, even those implemented in curriculum or billing controllers. `TEACHER` gets most content editing; deletes, users, reports and upgrade approvals are `ADMIN` only.
- **Route order**: static paths (`/me`, `/search`, `/join`) must be declared before `/:id`.
- **Seeding**: there is no seed command. The admin login handler calls `ensureAdminUser` (`services/adminAccount.js`), which creates the first admin from `ADMIN_EMAIL` / `ADMIN_PASSWORD`. Nothing else is seeded; textbooks are entered in the admin app.
- **Schema conventions**: statuses, roles, types and visibility are plain strings, not Prisma enums. Structured payloads (exam options, answers, grading) are `Json` columns. `FolderItem` is polymorphic (`itemType` + `refId`) with no foreign key.
- **Premium**: manual bank transfer. The user creates an `UpgradeRequest`, an admin approves it, and `plan`/`premiumUntil` are set. The "is premium" check lives in `billingController.js`.
- **AI**: Gemini calls try a fallback list of model names (`GEMINI_MODELS` in `services/geminiClient.js`). `POST /api/ai/chat` is the chat. `POST /api/ai/draft` (`contentDraftController.js`) returns either a follow-up question or a study set / exam draft and writes nothing to the database; the web saves an accepted draft through the ordinary `POST /api/studysets` and `/api/exams`.
- **Files**: uploads are written to local `uploads/` and only `/uploads/curriculum` is served statically (with range headers exposed for the PDF reader); the DB stores relative paths. Textbook files go through `POST /api/admin/upload?kind=pdf|cover|audio`, 80 MB at most. `uploads/` is ignored by `ggquiz-backend/.gitignore` (keep that file UTF-8; git cannot read UTF-16), so uploaded files exist only on the machine that received them.

## Time and time zones

The server may run in UTC while users are anywhere, so nothing may depend on the process time zone.

- Instants are stored and sent as ISO-8601 UTC (`toISOString()`). Never send or save a raw `YYYY-MM-DDTHH:mm:ss` without `Z` or an offset. A value from `datetime-local` is wall-clock text: convert it with `fromWall` first.
- A calendar date (`birthday`) is not an instant: validate it with `parseCalendarDate` and keep it as UTC midnight.
- The web and admin axios clients send the viewer's IANA zone as `X-Timezone`; `middleware/timeZoneMiddleware.js` puts it on `req.timeZone` (invalid or missing means `Asia/Ho_Chi_Minh`). TTS and other raw `fetch` calls do not send it.
- Backend day grouping and "today" use `domain/time.js` (`dayKey`, `startOfDay`, `addDays`) with `req.timeZone`; no `setHours(0, 0, 0, 0)` and no slicing of `toISOString()`. `services/attemptStatsService.js` (admin dashboard "Lượt thi") is the example. Text with a date that the server writes itself (notifications) names `DEFAULT_TIME_ZONE`.
- The planner is client-side, so its rules live in web. Every event has `timeZone` (the zone it was created in; older events get the device zone on load). Recurrence repeats on that zone's wall clock (9:00 stays 9:00 across DST), so a viewer elsewhere sees converted times. All-day events are calendar dates of the event's zone.
- A "wall date" is a `Date` whose **UTC** fields hold a wall-clock time. Convert with `utils/zonedTime.js` (`toWall`, `fromWall`); read wall dates with `getUTC*` and format them with `timeZone: "UTC"`. `plannerRecurrence` returns instants; `utils/plannerDisplay.js` turns them into the viewer's wall dates. FullCalendar runs with `timeZone="UTC"` and is fed wall strings. Never add 24h to an instant to mean "next day".
- The viewer's zone comes from `hooks/useTimeZone.js`: the device zone, or the one picked in "Cài đặt lịch" (`localStorage` `gg_time_zone`). A picked zone affects the planner and `X-Timezone`; other timestamps in the web still follow the device.

## Users: display name and @username

- `User.displayName` is free text, may repeat (Vietnamese, spaces, emoji; 2–80 characters). It is `@map("name")`: the database column is still `name`, so raw SQL uses `name`. There is no `user.name` in Prisma or in API responses.
- `User.username` is unique and required: lowercase `a-z 0-9 _ .`, 3–30 characters, starting and ending with a letter or digit, no `..`, not a reserved word. The rules live in backend `domain/usernameValidator.js`; web `domain/username.js` repeats the format part (not the reserved list), so change both. A new top-level web route should be added to `RESERVED_USERNAMES`.
- Any code that creates a user must set both. Without a chosen username (first admin, a future social login) use `userService.suggestUsername(name, emailPrefix)`. There is no Google / OAuth login yet.
- `services/userService.js` holds username checks, profile updates and public profiles; `services/authService.js` holds registration. A taken username is a 409 with `field: "username"`.
- Return other people with `IDENTITY_SELECT` (`services/users.js`: `id`, `displayName`, `username`; no email), adding `avatar` only on detail pages because avatars can be large data URLs.
- API: `GET /api/users/check-username` (public), `PATCH /api/users/profile` (`PUT /me` is the same handler), `GET /api/users/u/:username` (profile with study sets and exams; profile pages are always public, visibility is set per study set, exam and folder). The `/:id` routes remain for folders and old links.
- Web: the profile is `/u/:username`; `/user/:id` redirects there. Show identity with `components/profile/UserIdentityBadge.jsx` (two lines) or its `AuthorName` (one linked line). On a clickable card, put an `absolute inset-0` link under the content so the author link is not nested inside it. `hooks/useUsernameAvailability.js` + `components/profile/UsernameField.jsx` do the live check.
- Admin has its own `components/UserIdentityBadge.jsx`; user search matches display name, username and email.

## Flashcards (one term, 1–4 definitions)

- `StudySet.sourceLanguage` + `targetLanguages` (1–4 codes); `Card.definitions` follows that order and `Card.definition` always equals `definitions[0]`. Older code reads only `definition`, so write both.
- `Card.position` is the author's order (set from the array index on every save); always read cards by `position`, then `id`. Rows saved before the column are all 0.
- Rows saved before this have neither language field. `domain/studySetContent.js` normalizes on the way out (`targetLanguages` is at least `[""]`, `definitions` has one entry per target) and validates on the way in (`readLanguages`, `readCards`); a request that sends no language fields keeps the saved ones. Return study sets through `presentStudySet`.
- Web: pure helpers are in `domain/cardLanguages.js` (`definitionsOf`, `targetLanguagesOf`, `practiceDefinition`). The editor picks languages in `components/studyset/SetLanguageSteps.jsx` + `hooks/useSetLanguages.js`; there is no auto-detect in the create / edit flow. Bulk import is `utils/flashcardImport.js` (one column per target language). With more than one target, the quiz and the games let the learner practise one column or all of them (`ALL_TARGETS`).
- Voices come from `speechLocale` in `data/languages.js`.
- The assistant sends the chosen languages to `/api/ai/draft` as `languages: { source, count, targets }` so every card gets that many definitions.

## Exams: practice and list filters

- "Thi thử" (practice) is graded and returned on the spot; answers are never stored and it creates no live session, participant or grading rows. Only the counter `ExamPracticeStat` (per user and exam) and `Exam.attemptCount` go up. The exam card shows the viewer's own `myPracticeCount`.
- `GET /api/exams?filter=` takes `all|created|saved|recent|taken|hosted` (`services/examListService.js`). A taken exam the viewer can no longer open (`canView: false`) links to its results page.
- An exam an admin hid (`Exam.hidden`) stays listed only for its owner: public lists use `listableExamWhere` / `isHiddenFrom` (`services/visibility.js`). The "taken" filter keeps it. Opening its content (detail, practice, download) goes through `assertCanOpenExam` (`services/examAccess.js`): only the owner and people who took it for real. Use that helper for any new route that returns questions or answers. A hidden exam also gets no new live room, even from its owner (`createOrReuse` in `services/examSessionService.js`); a room already open before it was hidden is reused and can still be joined by code.
- A saved item only colours and fills its bookmark icon (card stat row and `⋯` menu) with `SAVED_ICON_CLASS` in `components/common/savedStyle.js`; neither has a box or background.

## Dictionary ("Từ điển")

It is a modal (`components/TranslateModal.jsx`) opened from the sidebar; there is no page of its own. Each side has three quick language slots (`hooks/useDictionarySlots.js`, `components/translate/LanguageSlots.jsx`), kept in `localStorage` under `gg_dictionary_slots`. On a first visit only source slot 1 is filled, with the browser language. Nothing is translated until a target is chosen.

## Textbooks ("Giáo trình")

A textbook is a PDF with an interactive answer key laid over its table of contents: `Textbook` → `TextbookUnit` (Units and Reviews alike) → `TextbookLesson` → `LessonExercise` (`exerciseType` plus `itemsJson`).

- `services/curriculumService.js` serves both `/api/curriculum` (no login; published books only) and the `/api/admin` textbook routes.
- `domain/lessonExercise.js` defines and validates the item shape of each exercise type. A new field or type also touches admin `domain/textbook.js`, `utils/lessonImport.js` (quick import from text or JSON) and `components/curriculum/ExerciseItemFields.jsx`, and web `components/curriculum/InteractiveSolutionView.jsx` / `QuestionExercise.jsx`.
- `startPage` and `pdfPage` count pages of the PDF file, not the numbers printed in the book. The book type (Sách học sinh / Sách bài tập / Tài liệu) is stored in `subtitle`.
- A lesson covers `pdfPage` to `pdfEndPage` (optional; empty means the single page `pdfPage`). The reader offers "Xem lời giải mục này" only while an open page falls in that range and the lesson has at least one exercise (web `utils/lessonPageMatcher.js`).
- Web: `/curriculum` (library) → `/curriculum/:id` (table of contents) → `/curriculum/:id/read` or `/curriculum/:id/unit/:unitId` (full-screen `BookWorkspace`, PDF or answer key). All need login.
- The reader shows the PDF exactly as it is, first page to last: page 1 is the front cover and the last page the back cover. `Textbook.coverUrl` is only the thumbnail in book lists; never prepend it, append it or lay it over a PDF page. There is no separate back cover field. With an odd page count `page-flip` shows the last page beside the one before it, not as a closed back cover.
- The PDF reader is a page-flip book: `pdfjs-dist` (pinned to an exact version) renders pages to images (`hooks/usePdfDocument.js`, `utils/pdfPageImages.js`) and the `page-flip` library animates them (`utils/bookFlip.js`, `components/curriculum/FlipBook.jsx`, `BookPdfViewer.jsx`). Two facing pages on a wide screen, one on a narrow screen. `BookFlip` overrides library internals so the animation loop stops with the component; check it when upgrading `page-flip`. The turning sound is synthesized with Web Audio (`utils/pageFlipSound.js`).

## Grading and exam results

Both exist only inside one exam; there are deliberately no cross-exam lists.

- API: `/api/exams/:examId/grading/*` for the host and `/api/exams/:examId/results/*` for the candidate's own attempts. The services call `requireSessionOfExam`, so a session of another exam is rejected.
- Web: `/exams/:id/grading/:sessionId?` and `/exams/:id/results/:sessionId?`. Old `/grading/:sessionId` and `/exam-results/:sessionId` links go through `LegacyExamRedirect`.
- A candidate gets back to an ended session through the notification or by entering the room code again.

## Removed features

Lesson plans ("Giáo án"), specialized language courses ("Ngoại ngữ chuyên ngành") and the standalone solutions area ("Lời giải") were removed to narrow the project's scope. Do not rebuild them unless asked; answer keys now live inside textbooks. What remains is deliberate:

- The `Specialized*`, `LessonPlan*`, `Curriculum*`, `Solution` and `BookAudioHotspot` models stay in `prisma/schema.prisma`, so `db push` does not drop existing data. No application code reads them.
- Old web links under `/textbooks`, `/explanations` and `/solutions` redirect to `/curriculum`.
- Old rows can still point at these features: `folderController.js` hides folder items of unknown types, and `notificationController.js` filters out notifications linking to `/lesson-plans`.
- Files uploaded for lesson plans may remain on disk under `storage/` and `uploads/`.
- The account-wide privacy dialog (public profile, leaderboard, hide email, friend requests) is gone too. The `User.privacy` column stays in the schema for the same reason and is not read.

## Web (`ggquiz-web`)

- TypeScript is only the entry point (`main.tsx`) and config; application code is `.jsx`, which `tsc` does not type-check.
- `src/App.jsx` holds the whole route table. A route's position decides its chrome and access: inside `ProtectedRoute` + `MainLayout` (sidebar and topbar), inside `ProtectedRoute` only (full-screen pages such as exam taking and the textbook reader), or inside `MainLayout` only (publicly shareable pages such as study sets, folders and profiles). `/` renders `Landing` for guests and `Home` for logged-in users, and unknown paths redirect to `/`.
- HTTP goes through `src/api/client.js`: it attaches the token from `localStorage` and redirects to login on 401 only. Pass `skipAuthHandler: true` to suppress that. Wrap server file paths in `mediaUrl()`.
- Email verification returns to the web app with `?auth_token=...`, consumed by `AuthTokenHandler` in `App.jsx`.
- The study planner is stored client-side (`utils/plannerStore.js`), not in the database.
- React Router 7's `BrowserRouter` applies URL changes inside `startTransition`, so an input bound directly to a search param loses characters when typing fast or with a Vietnamese IME. Keep the input's value local (see `pages/curriculum/CurriculumLibrary.jsx`).
- Close popovers and menus on outside click and Escape with `hooks/useClickOutside.js`.
- Theming: `src/index.css` defines `--gg-*` variables for light and `html.dark`, exposed as Tailwind `gg-*` colors. It also remaps the `purple`, `violet` and `indigo` 400–600 shades to the single accent color and forces every `rounded-*` radius to 2px.
- The Vite dev server proxies `/pixabay-api` to Pixabay to avoid CORS.

## Admin (`ggquiz-admin`)

Separate app with its own `api/client.js`, using `admin_token` / `admin_user` in `localStorage` so its session does not collide with the web app. `auth/AuthContext.jsx` loads the user from `/api/admin/me`; `adminOnly` routes in `App.jsx` should match the backend's `ADMIN`-only routes.

- The textbook editor is `pages/TextbooksPage.jsx` → `pages/TextbookEditorPage.jsx`, with its parts in `components/curriculum/`. These load data with `hooks/useRemote.js` and wrap writes in `utils/runAction.js`, which shows the error toast.
- antd v5 on React 19: the static `message` and `Modal.confirm` render nothing without the `unstableSetRender` patch in `src/main.jsx`; they get the dark theme from `ConfigProvider.config({ holderRender })` there.
