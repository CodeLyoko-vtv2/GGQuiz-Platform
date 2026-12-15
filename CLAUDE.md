# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

GGQuiz is a Vietnamese-language learning platform (flashcards, exams, live exams, a library of interactive textbooks on bookshelves, study planner, XP / ranks / GGCoin, and AI companions, "Trợ thủ linh thú" in the UI). Features have themed names in the UI, see "Feature names". UI strings, API error messages and many comments are in Vietnamese; write new user-facing text in Vietnamese (in `ggquiz-web` it must also be translated, see "Interface languages").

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
                            # after pulling a schema change: db push + generate, then restart the backend
node scripts/backfill-usernames.js [--apply]   # once, before db push, on a database without User.username
node scripts/backfill-achievements.js [--apply] # optional, see "Achievements"; --apply grants XP and GGCoin

# web / admin
npm run dev
npm run build               # web also runs `tsc -b` first
npm run lint                # oxlint
npm run i18n:check          # web only: missing / unused / mismatched translations
npm test                    # web and backend: node:test over the pure code in test/
npx oxlint src/path/File.jsx   # single file

# mobile
npm start
npx tsc --noEmit
```

`ggquiz-backend` and `ggquiz-web` have `npm test` (`node:test`, files in `test/`), which covers only pure modules (`domain/`, payment signing). Web tests import files directly in Node, so a tested web module must not import `../i18n` or other extensionless paths (that is why `domain/companionLook.js` and `domain/passwordStrength.js` are separate). Admin and mobile have no tests. Verify UI changes with lint, build and by running the app.

## Configuration

Backend `.env`: `ggquiz-backend/.env.example` is incomplete. The code also reads `GEMINI_API_KEY`, `GEMINI_MODEL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `PEXELS_API_KEY`, `PIXABAY_API_KEY` and `UNSPLASH_ACCESS_KEY`. Mail goes through Gmail (`SMTP_EMAIL` / `SMTP_PASSWORD`) unless `SMTP_HOST` is set; `SHARE_EMAIL_HOURLY_LIMIT` caps share mail per account (empty or 0 = no cap). Top-ups read `PAYMENT_PROVIDER` (`mock|payos|stripe`) and the provider keys listed in `.env.example`; `ACCOUNT_PURGE=off` stops the deletion purge in that process.

Frontend: `VITE_API_URL` (includes the `/api` suffix) and, for web, `VITE_PIXABAY_API_KEY`. In `ggquiz-web`, `VITE_API_URL` only affects `mediaUrl()`; the axios `baseURL` in `src/api/client.js`, the auth URL in `pages/Login.jsx` and `pages/Register.jsx`, and `utils/speech.js` hardcode `http://localhost:5000`.

## Backend

`server.js` mounts one router per domain under `/api/*`, following `routes/xRoutes.js` → `controllers/xController.js`. Textbooks, bookshelves, grading, exam results, live exams, notifications, practice runs, the exam list, folders, study set read / create / update, registration, user profiles, sharing, card image uploads, support (reports and feedback) and the shop / check-in economy go further, `routes` → `controllers` → `services` → Prisma: the controller only handles HTTP, the service holds the rules and throws `HttpError` (`services/httpError.js`), and pure logic with no I/O sits in `domain/`. Write new code that way. The older controllers (admin, auth, exam, quiz result, share, study set, user) still query Prisma directly for the rest. `services/` also holds shared helpers (mail, visibility, Gemini client with `generateJson` (model fallback, time budget, JSON check), document and web page reading, and `translatedPdf.js`, which uses Puppeteer).

- **Auth**: `authMiddleware` (JWT required; sets `req.user.id` from the token's `userId`), `optionalAuthMiddleware` (public routes that personalise when logged in), and `adminMiddleware(roles)`, which re-reads the user from the DB to check role and ban status and sets `req.admin`.
- **Roles**: `STUDENT` (default), `TEACHER`, `ADMIN`. All back-office endpoints live in `routes/adminRoutes.js`, even those implemented in curriculum or economy controllers. `TEACHER` gets most content editing; deletes, users, reports, top-up approvals and gifts are `ADMIN` only.
- **Route order**: static paths (`/me`, `/search`, `/join`) must be declared before `/:id`.
- **Seeding**: there is no seed command. The admin login handler calls `ensureAdminUser` (`services/adminAccount.js`), which creates the first admin from `ADMIN_EMAIL` / `ADMIN_PASSWORD`. Nothing else is seeded; textbooks are entered in the admin app.
- **Schema conventions**: statuses, roles, types and visibility are plain strings, not Prisma enums. Structured payloads (exam options, answers, grading) are `Json` columns. `FolderItem` is polymorphic (`itemType` + `refId`) with no foreign key.
- **No subscription**: there is no Premium plan. Everything paid is bought with GGCoin, see "Shop, check-in and hatching".
- **AI**: Gemini calls try a fallback list of model names (`GEMINI_MODELS` in `services/geminiClient.js`). `POST /api/ai/chat` is the chat. `POST /api/ai/draft` (`contentDraftController.js`) returns either a follow-up question or a study set / exam draft and writes nothing to the database; the web saves an accepted draft through the ordinary `POST /api/studysets` and `/api/exams`.
- **Files**: uploads are written to local `uploads/` and only `/uploads/curriculum` (with range headers exposed for the PDF reader) and `/uploads/cards` (`nosniff`; see "Card pictures") are served statically; the DB stores relative paths. Report and feedback pictures (`uploads/evidence`) are never served statically, see "Help center, reports and feedback". Textbook files go through `POST /api/admin/upload?kind=pdf|cover|audio`, 80 MB at most. `uploads/` is ignored by `ggquiz-backend/.gitignore` (keep that file UTF-8; git cannot read UTF-16), so uploaded files exist only on the machine that received them.

## Time and time zones

The server may run in UTC while users are anywhere, so nothing may depend on the process time zone.

- Instants are stored and sent as ISO-8601 UTC (`toISOString()`). Never send or save a raw `YYYY-MM-DDTHH:mm:ss` without `Z` or an offset. A value from `datetime-local` is wall-clock text: convert it with `fromWall` first.
- A calendar date (`birthday`) is not an instant: validate it with `parseCalendarDate` and keep it as UTC midnight.
- The web and admin axios clients send the viewer's IANA zone as `X-Timezone`; `middleware/timeZoneMiddleware.js` puts it on `req.timeZone` (invalid or missing means `Asia/Ho_Chi_Minh`). TTS and other raw `fetch` calls do not send it.
- Backend day grouping and "today" use `domain/time.js` (`dayKey`, `startOfDay`, `addDays`) with `req.timeZone`; no `setHours(0, 0, 0, 0)` and no slicing of `toISOString()`. `services/attemptStatsService.js` (admin dashboard "Lượt thi") is the example. Text with a date that the server writes itself (notifications) names `DEFAULT_TIME_ZONE`.
- The planner is client-side, so its rules live in web. Every event has `timeZone` (the zone it was created in; older events get the device zone on load). Recurrence repeats on that zone's wall clock (9:00 stays 9:00 across DST), so a viewer elsewhere sees converted times. All-day events are calendar dates of the event's zone.
- A "wall date" is a `Date` whose **UTC** fields hold a wall-clock time. Convert with `utils/zonedTime.js` (`toWall`, `fromWall`); read wall dates with `getUTC*` and format them with `timeZone: "UTC"`. `plannerRecurrence` returns instants; `utils/plannerDisplay.js` turns them into the viewer's wall dates. FullCalendar runs with `timeZone="UTC"` and is fed wall strings. Never add 24h to an instant to mean "next day".
- The viewer's zone comes from `hooks/useTimeZone.js`: the device zone, or the one picked in "Cài đặt lịch" (`localStorage` `gg_time_zone`). The picker is `components/planner/TimeZoneSelect.jsx`: every IANA zone from the browser, searchable by city, country (`data/timeZoneCountries.js`) or GMT code (`utils/timeZoneList.js`), opening down unless the button is near the bottom edge (`utils/dropdownPlacement.js`, shared with `SelectDropdown`). A picked zone affects the planner and `X-Timezone`; other timestamps in the web still follow the device.

## Interface languages (web)

"Ngôn ngữ hệ thống" offers `vi`, `en`, `zh`, `ko`, `ja` (list in `src/i18n/locales.js`; the backend allows the same codes in `SUPPORTED_LANGUAGES`, `domain/userProfile.js`). Admin is Vietnamese only.

- The key is the Vietnamese sentence itself: `t("Đã lưu {noun}", { noun })` from `src/i18n`. Dictionaries `src/i18n/messages/{en,zh,ko,ja}.js` are lazy-loaded; `vi` needs none. A new or changed sentence needs all four entries; run `npm run i18n:check`.
- The "Ngôn ngữ hệ thống" list is built by `listLocales` (`i18n/locales.js`): names come from `Intl.DisplayNames` in the current interface language and are sorted with that language's `localeCompare`. A new language needs no label.
- `##context` after the sentence separates two meanings of the same words (`t("Nghe##skill")`); it is never shown. English plurals are `{ one, other }`, picked by `params.count` or the first numeric parameter. A React element passed as a parameter makes `t` return an array, so keep a sentence with a link or button in one message.
- `t()` must run at render or call time, never at import. In module constants mark the string with `msg()` and translate where used, or use a getter (`get label() { return t("..."); }`). Default parameter values are `t("...")`.
- `t()` strips `##context` only from the Vietnamese key, so a translated value must not contain it.
- Dates and numbers use `intlLocale()`, FullCalendar uses `utils/fullCalendarLocales.js`; do not hardcode `vi-VN`.
- Stored values stay Vietnamese and are translated only for display: grades, subjects, book types, rank and badge names from `userController.js` (`domain/dataLabels.js`), built-in planner calendar names (`calendarName` in `utils/plannerStore.js`).
- Deliberately not translated: backend error messages and notifications, textbook and user content, the Word export, the "XÓA" confirmation word and hidden instructions sent to the AI. The exam parser accepts `Question 1:` and `Hint:` as well as `Câu 1:` and `Gợi ý:`.
- `UserSettingsContext` keeps the choice in `localStorage` (`ggquiz-appearance`) and on the account; a choice the server has not confirmed yet wins over the server value.

## Feature names (web and admin)

The UI uses these names; code, routes, API and database keep the plain ones (`studyset`, `exam`, `folder`, `textbook`).

| In code | UI name | Path |
| --- | --- | --- |
| home | Đại sảnh huyền thoại | `/` |
| flashcards | Thẻ bài ma thuật | `/flashcards` |
| exams (list) | Bí kíp luyện rồng | `/practice-tests` |
| library (bookshelves) | Thư viện Hogwarts | `/curriculum` |
| personal folders | Hành trang thám hiểm | `/inventory` |
| assistant | Trợ thủ linh thú | drawer on the right; floating companion at the bottom right; the sidebar item opens the companion manager |
| dictionary | Bánh mì chuyển ngữ | modal |
| planner | Đồng hồ thời không | `/schedule` |

A single item is a **Bộ thẻ** (study set), **Bí kíp** (exam), **Hành trang** (folder, drawn as a backpack, "balo") or **Sách** (textbook) on a **Kệ sách** (bookshelf). "Trang bị" is only the verb and button for putting material into a backpack; the button that creates one is "Tạo hành trang". Older names ("Ngục cổ ngữ", "Thư viện" on its own, "Sách mềm", "Sách điện tử", "Trợ thủ") must not come back in UI text (nor may "Thần thú hộ mệnh" or "Hắc Bức Vương"; "Thần Thú" in the magic duel game is something else). Companion names ("Huyết Dơi Hầu Cận", "Thánh Giáp Trùng", "Huyết Giáp Thần Thú") are proper names and not translated. Do not write "học phần", "đề thi", "thư mục" or "giáo trình" in new UI text or server messages. "Thi thử", "phòng thi", "đợt thi" and "đề bài" (a question prompt) stay. Page names come from `domain/features.js` (`FEATURES`), the sidebar tree from `components/layout/navigation.js`. `/library` was the folder page and now redirects to `/inventory`; `inventory` is a reserved username. `detectCreateRequest` (`components/ai/aiCreateTools.js`) accepts both the new and the old words.

## Interface styles (web)

Two independent axes, both visual only: names are the same in every style (icons and the logo differ). `ggquiz-admin` has the same two axes, see "Admin".

- **Style** `valorant` (default) | `fantasy`: `<html data-style>`, saved in `localStorage` `ggquiz_ui_style` only (not on the account). `domain/uiStyle.js` holds the registry (`UI_STYLE_REGISTRY`: name, favicon, fonts; to add a style add an entry there, two token blocks in `theme.css`, a logo mark and the name in the `index.html` script), with `utils/uiStylePrefs.js` (read / apply / write / subscribe; apply also swaps the favicon) and `hooks/useUiStyle.js`. `index.html` and `main.tsx` set the attribute before first paint.
- **Theme** light (default) | dark: `<html data-theme>` and the `dark` class, set by `UserSettingsContext` (kept for Tailwind `dark:`), stored in `ggquiz-appearance` and on the account.
- CSS lives in `src/styles/`: `theme.css` (tokens), `components.css` (shared hooks `gg-card`, `gg-btn`, `gg-btn-primary`, `gg-tool`, `gg-hero`, `gg-dialog`, `gg-menu`, `gg-empty`, `gg-topbar`, `gg-nav`, `gg-ai`), `valorant.css`, `fantasy.css`, `bookshelf.css`, `hud.css`, `cardHand.css`, `study.css` (the `/set/:id` page), `auth.css`, `landing.css`; `src/index.css` imports them. Give a new modal `gg-dialog`, a dropdown `gg-menu`, an empty state `gg-empty`, an icon or secondary button `gg-tool` (`aria-pressed` = on).
- `theme.css` holds four token blocks, one per `[data-style][data-theme]` pair (bg, surface, panel, text, muted, border, accent, accent-2, `on-accent`, `accent-text`, `danger-text`, hero colours, fonts, `--gg-radius`, chamfer `--gg-cut`). `@theme inline` maps them to Tailwind `gg-*` colours and remaps `gray` / `slate` 50–600, `purple` / `violet` / `indigo` / `blue` 50–950 and `red` / `rose` 50–200 onto them, so old utility classes follow the style. `inline` matters: it lets any element carrying both attributes re-scope the tokens (the style preview cards in Settings and the always-dark landing page).
- Contrast rules: text on an accent fill uses `--gg-on-accent` (ink on Valorant red, white on Fantasy light); accent-coloured text uses `--gg-accent-text` (darker than the fill on light themes); error text uses `--gg-danger-text`. Use `readableTextOn()` (`utils/readableText.js`) for colours the user picks (planner calendars).
- **Logo**: `components/brand/GGQuizLogo.jsx`, drawn in `logoMarks.jsx`: "GG" made of three separate blades per letter with 45° gaps; Valorant in a two-corner chamfered ink frame with cyan and cream slashes, Fantasy in a gold academy crest. The same paths are copied into `public/favicon.svg`, `public/favicon-fantasy.svg` and `ggquiz-admin` (`components/brand`, `public`); `logo-icon.png` is only the apple touch icon, rendered from `favicon.svg`. Change them together.
- **Icons**: the sidebar, top bar and resource cards import from `components/icons` (or `ValorantIcons.jsx` in `navigation.js`), not from `lucide-react`: each export draws the custom Valorant icon in that style and the lucide, `react-icons/gi` or `FantasyIcons.jsx` one otherwise. Add the Valorant drawing and the export together. Solid (game-icons) fallbacks disappear with `fill="none"`, so pass `fill` to an icon only when it should be filled.
- **HUD details** (`hud.css`): `.gg-agent` + `components/common/CardArt.jsx` is the agent-card header of deck, gear and search cards (Valorant only; the card needs `p-5`, a `⋯` wrapper over it takes `gg-agent-menu`); `.gg-corners` draws L brackets (not together with `.gg-card`, both use `::after`); `HudDivider` is the `◇──◇` line under page titles; sidebar labels take `gg-nav__label` (uppercase, with a diamond on hover / active, cyan for `featured`).
- Account pages (login, register, verify email) sit in `components/auth/AuthShell.jsx`.
- Valorant: Barlow Condensed (headings, `font-display`, uppercase), JetBrains Mono (`font-mono`: room code, countdown), Be Vietnam Pro for content; square corners; chamfers only on `.gg-hero`, `.gg-btn-primary`, `.gg-card--featured` and `.gg-cut*` (a chamfer on an ordinary card clips its popovers, and on an outlined button cuts its border); red sweep on button hover, HUD grid and `+` marks. Fantasy: Philosopher headings, 5px radius, no chamfer, SVG book-frame corners on `.gg-card` and `.gg-ornate` (CSS mask in `index.css`), and `react-icons/gi` icons in the sidebar (`fantasyIcon` in `components/layout/Sidebar.jsx`).
- Hero banners use `.gg-hero` (+ `.gg-ornate`, `.gg-hero__muted`, `.gg-hero__eyebrow`): always a dark panel from the hero tokens.
- Switching: Settings → "Giao diện" (`components/profile/AppearanceSettings.jsx`: style with real previews from `UiStylePicker.jsx`, the sun / moon switch `common/ThemeToggle.jsx`, sound, language) and the top bar's one-tap Valorant ↔ Fantasy button. The avatar menu has no style or theme row.
- **Top bar order** (`layout/Topbar.jsx`): Nạp GGCoin (`rewards/TopUpButton.jsx`), the balance (`CoinChip`, one button opening "Kiếm GGCoin", `CoinGuideModal.jsx`), Cửa hàng, Hướng dẫn, Âm thanh, Sáng / Tối, Phong cách, `layout/NotificationBell.jsx` (rings and plays `notify` when the unread count grows), avatar. On phones guide, sound, theme and style are hidden; hide them with a wrapper, because `.gg-topbtn` and `.gg-daynight` are unlayered and beat `max-sm:hidden`. The avatar menu (`profile/ProfileDropdown.jsx`): rank ("Xếp hạng"), Hồ sơ, Cài đặt, sound on phones, Cửa hàng, Nạp GGCoin, Trung tâm trợ giúp, Đăng xuất. Settings "Bảo mật" (`profile/SecuritySettings.jsx`) has the password change with a strength meter (`domain/passwordStrength.js`) and account deletion.
- The sidebar ends with "Gói VIP" (`VIP_ITEM` in `navigation.js`, `/shop?tab=vip`) under a divider. Sidebar items may carry a `hint` (shown as `title` and in the tour).
- Interface sounds are synthesized with Web Audio per style (`utils/uiSound.js`). `components/common/UiSoundEffects.jsx` plays them for `.gg-btn`, `.gg-btn-primary` and `[data-sfx]` (`data-sfx="hover"` is hover only).
- **Sound settings** (`utils/soundSettings.js`): effects and background music are switched and sized separately (`localStorage` `gg_ui_sound`, `gg_ui_sound_volume`, `gg_bgm`, `gg_bgm_volume`). `components/layout/SoundMenu.jsx` is the top bar menu; the avatar menu holds the same controls on phones. Every Web Audio graph must end at `sfxOutput(ctx)`, never `ctx.destination`, or the volume slider skips it. `sfxOutput` boosts the graph and runs it through a limiter before the slider, so effects at 100% are loud without clipping; the music slider's 100% is only 0.3 of full volume (`MAX_VOLUME` in `bgm.js`) so effects stay audible over it.
- **Background music** (`utils/bgm.js`, `public/audio/gunny-lobby.mp3`) starts after the first click or key press. Games, exams and the microphone pause it (`holdBgm` / `useHoldBgm`), read-aloud lowers it (`duckBgm`), and any `<audio>` / `<video>` playing on the page pauses it. A new screen with its own sound should hold it.
- **Waiting states**: use `components/common/ThematicLoader.jsx` (`size` `page` | `section` | `inline`), never a lucide spinner. Valorant is a HUD (split diamond, scan bar, `LOADING //` line), Fantasy a rune ring with sparks; glyphs are in `LoaderGlyph.jsx`, colours and motion in `styles/loader.css` (also the placeholder on unrendered flip-book pages). Admin has a copy in `components/loader/`, which is also the antd `Spin` indicator (`ThemeRoot.jsx`) and replaces the `LoadingOutlined` icon; change both.
- Fixed palettes on purpose: the game arena and the card art (`components/games`), the PDF reader and `.gg-paper` stay as they are. The game picker cards (`GameCard.jsx`) do follow the style, and so does all of "Chiến Cơ Huyền Thoại" (`components/games/bangbang`) except the battlefield art.
- **Assistant panel** (`components/ai`, see "Companions"): a full-height drawer on the right edge (from `md` up `MainLayout` and `Topbar` make room for `--gg-ai-width` on the right; below that it overlays the page; the sidebar is never covered). It is opened by `AiLauncher.jsx`, the active companion standing on a tome at the bottom right (`.gg-launcher`, `styles/companion.css`, hidden while the drawer is open), or by "Trò chuyện" in the companion manager. Because that button floats over the page: a page whose main action sits at the end of its content takes `gg-launcher-clear` (bottom padding), and on the study page (`.gg-study`) below 1360px the button moves up above the card controls. It is a scroll hung by the active companion (`BatPerch.jsx` + `components/companion/CompanionArt.jsx`; the bat is `BatMascot.jsx`, an original mechanical bat with two wing groups). `useScrollPhase.js` runs closed → flying → unfurling → open → furling → leaving, and its durations must match `styles/assistantScroll.css` (brass scroll in Fantasy, 45° holo sheet in Valorant). Sounds are in `utils/batSound.js` and follow `gg_ui_sound`. Popups inside the sheet must be portalled or fit within it (it is clipped by `clip-path`).
- **Own icons** in `components/brand`: `BatHeadIcon` (assistant; also exported as `Bot` by `components/icons`) and `BanhMiLogo` (dictionary). The bat is the same in both styles. The dictionary is a sliced loaf in both: `BanhMiLogo` in Valorant, `GiSlicedBread` in Fantasy (sidebar: `navigation.js`, modal header: `TranslatorBadge.jsx`).
- **Dictionary text tab**: two bread slices with the swap button as the bridge, stacked below `lg`. `components/translate/BreadSlice.jsx` measures its box and draws the outline from `domain/breadSlice.js` in real pixels (no stretched artwork); colours, crust layers, glow and the Valorant scan beam are in `styles/breadSlice.css`. The image, document and web tabs keep the single language row.
- **Other dictionary tabs** (image, document, web) sit on one large slice: `components/translate/BreadStage.jsx` (dropzone, address form, document card), and the translated picture on a `gg-loaf-tray`; styles at the end of `styles/breadSlice.css`.
- `.gg-seg` (`data-active`, `data-empty`) is the angular chip for the dictionary's language slots and mode tabs. The planner's look (grid, event cards, `.gg-cal-day`, `.gg-cal-check`) is in `styles/planner.css`; an event's calendar colour reaches CSS as `--gg-cal`, set by `PlannerEventCard`. The "+" marks of the Valorant grid assume 50px per hour.
- The only static ad slot is `components/common/AdSpace.jsx`, in the Shop's "Quảng Cáo" tab (hidden for VIP); do not add it elsewhere. The short study ads are described in "Ads".
- Fonts come from Google Fonts in `index.html` (Barlow Condensed, Be Vietnam Pro, JetBrains Mono, Philosopher, all with Vietnamese glyphs).

## Browsing pages: decks, bookcases, dragon scrolls

The three list pages draw each item as a physical object. All three follow the style and theme, play hover sounds through `playHoverSound` (throttled, so sweeping a grid is not a burst) and obey `gg_ui_sound`.

- **Opening**: `hooks/useZoomOpen.js` zooms the clicked item to the middle, then navigates; reduced motion navigates at once. Use its `isPlainClick` (modified clicks keep the normal link) and `zoomProps(opening, id)` on an element with class `gg-zoom` (`styles/components.css`; bookshelves and backpacks animate with framer-motion instead). Pages opened this way get `state.fromZoom` and fade in with `gg-arrive` (deck and exam detail).
- **`/flashcards`**: `components/flashcards/DeckStack.jsx` + `styles/deckStack.css`, a thick deck whose four back cards fan out on hover. Back patterns are painted only while fanned.
- **`/curriculum`**: `components/library/Bookcase.jsx` + `styles/bookshelf.css`, a wooden cabinet (Fantasy) or a holo-rack (Valorant) with 55 drawn spines. The first `min(bookCount, 55)` spines in reading order (`data-real`) tilt 27.5° toward the viewer on hover, one after another; the first two carry their book titles. An empty shelf tilts nothing and makes no sound.
- **`/practice-tests`**: `components/exams/scroll/` + `styles/examScroll.css`. A closed scroll shows the title only; hover or keyboard focus unrolls it over the row below (the grid never reflows, so keep the list's bottom padding). Touch screens show it unrolled. An open `⋯` menu keeps it open (`data-pinned`). Each exam has a guardian dragon chosen by id (`dragons.js`), reusing the "Đấu Trường Bài Ma Thuật" pictures with a soft-edged mask (they have painted backgrounds, not transparency), so a "wing beat" scales the whole picture. It flies in when the item first scrolls into view (`hooks/useInView.js`).
- **Books**: `components/library/Book3D.jsx` + `styles/book3d.css` draw the 3D book (spine, page edges); `BookCatalogCard` uses it with the `⋯` menu. Its classes are `gg-book3d*` and `gg-bookcard*` (`.gg-book` and `.gg-tome` belong to the bookcase and the companion).
- **Counts on cards**: `components/resources/ResourceStats.jsx` shows every popularity metric of a deck, scroll, shelf, book or backpack with a tooltip (`common/HoverTip.jsx`). `utils/resourceStats.js` batches the requests to `GET /api/leaderboard/stats` (`services/resourceStatsService.js`, also used by the popular boards); call `refreshStats` after anything that changes a count.
- **Plain boxes**: `styles/boxes.css` gives a bordered `bg-gg-panel` / `bg-white` box the style's frame (`@layer base`, so utilities still win).
- **Rendering cost** matters here: lists have no paging. A shelf has about 55 spines, so a spine is a solid fill plus one pseudo-element (gradients, two-colour borders, rounding or `clip-path` on them made scrolling stutter), 3D (and the page-edge `::after` of a real book) is switched on only for the hovered cabinet, and off-screen cabinets use `content-visibility`. Do not put `filter` on a bookcase: it flattens the 3D books.
- **Class names**: `.gg-scroll*` belongs to the assistant panel and `.gg-qscroll*` to the exam scrolls, `.gg-chest*` to the roadmap and `.gg-lootchest*` to chest opening; unlayered CSS beats Tailwind utilities, so a shared class or `@keyframes` name silently restyles the other feature.
- **Back button**: page-level "back" controls are `components/common/BackButton.jsx` (arrow + "Quay lại", no box). Result screens and game panels keep their action buttons. `/exams/:id` goes back in history, or to `/practice-tests` when it was opened directly.

## Product tour (web)

Spotlight tours built in `components/tour` (no library): `tours.js` holds the steps (each a function so `t()` runs at render), `tourStore.js` runs one tour at a time and remembers the ones already shown in `localStorage` `gg_tours_seen`, `SpotlightTour.jsx` draws the dimmed page, the highlighted element and the "Bước X / Y" card (`styles/tour.css`).

- The `global` tour opens once for a logged-in user (`TourHost` in `MainLayout`); the compass button in the top bar and the help center replay it. `decks`, `scrolls`, `library` and `inventory` open once on the first visit to their page (`useAutoTour`); the "Hướng dẫn" button (`TourButton`) replays them.
- A step names its target with `data-tour="..."` selectors (an array = first one visible, so an empty list still has a target). `menu: true` opens the mobile drawer. Renaming or removing such an element breaks the step silently.
- The highlighted element gets `data-tour-active`; hover-only effects (deck fan, exam scroll, bookcase tilt) also match it, so they play during their step.

## Help center, reports and feedback

- The avatar menu item "Trung tâm trợ giúp" (`components/profile/HelpModal.jsx`) has three actions: replay the global tour, report a violation, send feedback. There is no FAQ. `components/support/` holds the forms; "Báo cáo người dùng" on someone else’s `/u/:username` opens the report form with the username locked.
- `POST /api/support/reports` and `/feedback` (login, multipart field `images`), `GET /api/support/users?q=` for suggestions. Limits are in `domain/support.js`: 4 pictures of 5 MB, 10 submissions per hour. Reason, category and status codes are repeated in web and admin `domain/support.js`; change all three.
- Evidence pictures go to `uploads/evidence` (checked by file content) and are served only to admins through `GET /api/admin/evidence/:name`.
- Admin `pages/ReportsPage.jsx` has two tabs (reports, feedback) with statuses `pending|resolved|dismissed`; a report also offers hide exam, warn and ban. `ContentReport.reportedUsername` keeps the name as it was when reported.

## Users: display name and @username

- `User.displayName` is free text, may repeat (Vietnamese, spaces, emoji; 2–80 characters). It is `@map("name")`: the database column is still `name`, so raw SQL uses `name`. There is no `user.name` in Prisma or in API responses.
- **Name cooldowns**: `displayName` changes once per 7 days, `username` once per 30 (`displayNameUpdatedAt`, `usernameUpdatedAt`; backend `domain/nameCooldown.js`, 429 with `field` and `availableAt`). Sending the unchanged name is not a change. The profile response carries `displayNameLockedUntil` / `usernameLockedUntil`.
- **Account deletion** (`services/accountDeletionService.js`, `domain/accountDeletion.js`): `DELETE /api/users/me` needs the password and the word "XÓA TÀI KHOẢN" (accents and case ignored). It only sets `deletionRequestedAt`: the account disappears from rankings and profiles at once, logging in within 7 days restores it (the login response says `restored`), and `schedulePurge` deletes it after that.
- **Date of birth** is required at registration and cannot be cleared: `User.dateOfBirth` (column `birthday`, a calendar date) with `isDobPublic` (default false). Others receive it only when public.
- `User.username` is unique and required: lowercase `a-z 0-9 _ .`, 3–30 characters, starting and ending with a letter or digit, no `..`, not a reserved word. The rules live in backend `domain/usernameValidator.js`; web `domain/username.js` repeats the format part (not the reserved list), so change both. A new top-level web route should be added to `RESERVED_USERNAMES`.
- Any code that creates a user must set both. Without a chosen username (first admin, a future social login) use `userService.suggestUsername(name, emailPrefix)`. There is no Google / OAuth login yet.
- `services/userService.js` holds username checks, profile updates and public profiles; `services/authService.js` holds registration. A taken username is a 409 with `field: "username"`.
- Return other people with `IDENTITY_SELECT` (`services/users.js`: `id`, `displayName`, `username`, `selectedAgent`, `rankTier`; no email).
- **There are no uploaded or default avatars** (removed; the `User.avatar` column stays unread). A person's picture is the portrait of their agent inside their rank frame (`components/profile/AvatarMark.jsx`; `UserIdentityBadge` takes `avatar`). Do not add an upload back.
- API: `GET /api/users/check-username` (public), `PATCH /api/users/profile` (`PUT /me` is the same handler), `GET /api/users/u/:username` (profile with study sets and exams; profile pages are always public, visibility is set per study set, exam and folder). The `/:id` routes remain for folders and old links.
- Web: the profile is `/u/:username`; `/user/:id` redirects there. Show identity with `components/profile/UserIdentityBadge.jsx` (two lines) or its `AuthorName` (one linked line). On a clickable card, put an `absolute inset-0` link under the content so the author link is not nested inside it. `hooks/useUsernameAvailability.js` + `components/profile/UsernameField.jsx` do the live check. Next to `@username` on a profile there is only "copy username" (the copy-link icon was removed on purpose; sharing covers it).
- Admin has its own `components/UserIdentityBadge.jsx`; user search matches display name, username and email.

## XP, ranks, GGCoin and agents

- **Rules**: backend `domain/rewards.js` (XP per action, daily caps, save milestones), `domain/ranks.js` (10 tiers from `IRON` 0 XP to `CHALLENGER` 21000, rank-up coin bonus), `domain/agents.js` (which tier unlocks which agent). Web repeats them for display (`domain/{rewards,ranks,agents}.js`); change both.
- **Granting** of XP is only in `services/progressService.js` (check-in, chests, top-ups and gifts add GGCoin without XP, in `economyService.js` / `topUpService.js`). Every grant is an `XpEvent` whose unique keys make it happen once (`refKey`: the object, a content fingerprint or a milestone) and enforce the daily cap (`slot`, Vietnam days, not `X-Timezone`). GGCoin equals XP, plus the bonus on a new tier. A reward must never make the action itself fail (`safely`).
- A response that granted something carries `reward: { xp, coin }` (do not use the key `reward` for anything else); the web axios client turns it into the `ggquiz:reward` event, and `components/rewards/RewardHost.jsx` shows the toast and, when `rankTier` is above `seenRankTier`, the rank-up dialog (not during an exam).
- **Completion**: `POST /api/studysets/:id/complete` (all card ids; the web sends it when a round in either mode ends), `POST /api/curriculum/textbooks/:id/progress` (2 pages per report at most, reports at least 2s apart, books under 8 pages never count; the reader reports after a spread stays open 2.5s), backpack progress, practice and published live results (≥50% right).
- **Saves by others** (verified, active accounts) feed the milestones. Backpacks can be saved (`FolderSave`, `POST /api/folders/:id/save`, `GET /api/folders/saved`; the owner may save their own, which never counts toward milestones). Bookshelves and textbooks can be saved too (`BookshelfSave`, `TextbookSave`, `POST /api/curriculum/{bookshelves,textbooks}/:id/save`, `services/librarySaveService.js`). "Hiển thị: Đã lưu" on `/curriculum` (`components/library/PersonalShelves.jsx`; `GET /api/curriculum/saved`, newest save first, hidden material left out) lists both; the old `/curriculum/saved` link redirects there. An unsaved item leaves that list at once.
- **Profile**: `GET /api/progress/u/:username` (rank and 10 counters are public; the score chart is for the owner). `components/profile/{ProfileHero,AgentStage,ProfileStats,ScoreChart}.jsx`, styles `agents.css` and `profileStage.css`.
- **Art**: `ggquiz-backend/scripts/cut-game-assets.js` cuts `scripts/asset-sources/` into `ggquiz-web/public/{agents,ranks,companions,items}` and `ggquiz-admin/public/agents`; rerun it rather than editing the outputs. It prints the frame ratios copied into web `domain/ranks.js`. The sources are third-party art (fan art of Riot agents, League rank frames, a Kamen Rider prop), not GGQuiz originals.
- Effects sounds are in `utils/fxSounds.js` (Web Audio, silent when the header sound switch is off).

## Achievements

`/u/:username/achievements` (public, login; `/achievements` is your own) has the latest badge, a monthly study calendar, day and week streaks, 10 behaviour badges and 7 milestone ladders. The profile shows a few badges.

- **Rules**: backend `domain/achievements.js` (keys, metric, goal, rarity, XP per rarity, streaks, dawn 05:00–07:00 (the old night-owl badge was replaced)); web `domain/achievements.js` holds names, descriptions and groups. Change both. Badge art is SVG in `components/achievements/AchievementBadge.jsx` (glyphs from game-icons.net, CC BY 3.0); rarity colours are fixed (`styles/achievements.css`).
- **Unlocking is lazy**: `services/achievementService.js` recomputes every metric from stored history in `sync`. It runs from `AchievementHost` (on load and shortly after any successful write) and when someone's page is opened. A user's first sync also rebuilds `StudyActivity` from old records, so history counts without a migration. Unlocks grant XP + GGCoin through `progressService` (`XpEvent` kind `ACHIEVEMENT`), including those from old history; `seenAt` drives the one-time popup.
- **Study log**: `middleware/studyActivityMiddleware.js` (`trackStudy(kind, refIdOf)`) writes `StudyActivity` after a successful practice, live submit, set result / completion, book progress, completed stage or counted voice roleplay (called from its reward service); at most one row per object per hour. `minute` is local to `X-Timezone` at the time of study. A new way of studying needs the middleware.
- **Streaks** come from `CheckIn` days (Vietnam time, same as the planner), not from the study log. Others see the calendar's counts but never the titles of what was studied.
- "Nhà Sưu Tầm Linh Thú" needs 3 companions, counted as distinct species (fused ones included) plus one for owning a fusion, since only two species exist.
- API: `POST /api/achievements/{sync,seen}`, `GET /api/achievements/u/:username` and `/calendar?month=YYYY-MM`.

## Home: leaderboard and popular boards

`/` is `RankingHall`, then the popular boards. From 80rem `VipShowcase` (`variant="tower"`) is a sticky column of about 20% on the right (`.gg-home`, `styles/leaderboard.css`); below that it sits between the two. There is deliberately no "Học tiếp", create button or ad on it.

- **Layout**: the podium, then the list from #4 straight below it. "Mọi thời đại" / "Tuần này" (`common/PeriodTabs.jsx`, remembered as `hall_period`) switch podium, list, search and your own row together. The week is XP earned since Monday 00:00 Vietnam time (`services/weeklyRankService.js`, `domain/leaderboard.js`; built once and cached briefly).
- **Podium** (`components/leaderboard/Podium.jsx`): an always-dark stage with three stepped blocks (#1 centre and highest, then #2, then #3). `--block` of each place must stay taller than its content, or the steps collapse to equal height. `MedalEmblem` replaces the place number. The hall is silent on purpose: no hover sounds.
- **Aura**: `components/common/CharacterPedestalAura.jsx` (`tier` = `gold|silver|bronze|standard`, from `pedestalTier` in `domain/leaderboard.js`) is shared by the podium and the profile stage; the parent sets `--aura-base` / `--aura-rise`. The profile also shows the crown for #1 and "Hạng #N Toàn Server" (`position` of `GET /api/progress/u/:username`, null when the person is not ranked).
- **Order**: `services/playerRankService.js` is the only definition of a position (XP, display name, id; active and verified accounts). The top rows, the window, the search and the profile all use it; keep the index on `User(xp, displayName, id)` in step.
- **From #4**: `VirtualRanking.jsx` renders only the visible rows (`ROW_HEIGHT` 96, matching `--row` in `.gg-ranklist`), loading pages of 50 through `hooks/useRanking.js`, with faded ends. A row (`PlayerRow.jsx`) is one link to `/u/:username` with the person's agent standing on its aura (and equipped pedestal effect) at the right. A search result is scrolled to the middle, or stops at the edge near either end. Browsers cap element height, so a list beyond roughly 200,000 rows would need scaled scrolling.
- **Search** ("Tìm chính xác @username"): exact `username` only, leading `@` and case ignored. A top-3 hit highlights the podium, a later one flies the list, an unknown name shows the inline error under the box.
- **VIP banner**: `components/home/VipShowcase.jsx`; packs and discounts come from `GET /api/economy`, its button opens `/shop?tab=vip`.
- **Popular**: five boards of at most 10, "Bảo điển được săn đón" (decks), "Đấu trường bí kíp sôi động" (scrolls), "Tủ sách trứ danh" (shelves), "Kinh thư được nghiền ngẫm" (books), "Lộ trình chinh phục đỉnh cao" (backpacks), drawn with the list pages' own components (`components/resources/ResourceGrids.jsx`, also used by search). One filter, "Mọi thời đại" / "Thịnh hành 7 ngày", switches all five. A board with nothing public says "Chưa có mục công khai nào để xếp hạng."; backpack cards there have no creator line.
- API: `GET /api/leaderboard/players` (`{players, me, total}`), `/players/window?from=&limit=` (50 at most), `/players/search?username=` (`{found, player, players: the 10 on each side, total}`), all taking `period=week`, and `/resources` (`period=7d` counts only the last 7 days).
- **Top 10 order** (`domain/popularity.js`): compared one metric after another, never a weighted sum; ties by title A→Z. Decks: completions, views, saves, shares. Scrolls: attempts, downloads, views (people, `ExamView`), saves, shares. Shelves: books, views, saves, shares. Books: finished readers, views, saves, shares. Backpacks: completions, views, saves, shares. A completion is one `Completion` / `BookReadProgress` row per person and object.
- `ResourceEvent` records shares (`POST /api/share/track`, sent by the share dialog) and views of textbooks, bookshelves and backpacks (`POST /api/curriculum/textbooks/:id/view`, `/api/curriculum/bookshelves/:id/view`, `/api/folders/:id/view`), once per person, object and day, logged-in users only. A repeated view the same day moves its `createdAt` up (the count does not change), and that orders "Gần đây": `GET /api/curriculum/recent` (shelves and books) and `GET /api/folders/recent` (own and other people's backpacks), shown by `components/library/PersonalShelves.jsx` and `pages/Inventory.jsx`.

## Search

- **Global** (`/search?q=&tab=`, the top bar box): `GET /api/search` returns totals and up to 48 items each of users (name or `@username`), decks, scrolls, shelves, books and backpacks the viewer may open. On phones the box widens over the top bar while focused.
- **On list pages** (flashcards, scrolls, library, backpacks): `components/common/LocalSearch.jsx` (250ms, × clears) filters the loaded list together with the page's filters, ignoring case and accents (`domain/textSearch.js`). Deck terms are not loaded in the list, so `hooks/useTermMatches.js` asks `GET /api/studysets/term-matches`.
- **Toolbar and sorting**: list pages use `common/ListToolbar.jsx`: "Hiển thị" (which items), "Sắp xếp" (`common/SortDropdown.jsx`), then the search box (28rem, so placeholders are not cut off). Options and comparators are in `domain/listSort.js`; sorting happens in the browser because lists are not paged. "Tất cả" defaults to newest; history filters (saved, recent, taken, hosted) keep the server order as their default. "Gần đây" (recently opened) is a "Sắp xếp" option for decks and scrolls (`hooks/useRecentRank.js` orders the shown items by the recent list) and a "Hiển thị" option for shelves and backpacks. Shelves default to newest too, so the admin's shelf order (`Bookshelf.order`) is not shown on this page; "Sách chưa xếp kệ" stays last; inside a shelf, books default to grade order, grade and search live in the URL. The server's popularity order for decks is overridden by the web. Every "Hiển thị" / "Sắp xếp" / "Loại sách" choice is remembered for the tab session (`hooks/useRememberedChoice.js`, `sessionStorage` `gg_list_*`), so it survives the app's own back links; give a new dropdown a key there.

## Companions

- Species: `huyet-doi` (free starter; languages) and `thanh-giap` (950 GGCoin; IT); `fusion` consumes 2–5 companions and keeps all their domains, the highest level and stars and the summed daily limit. Rules and prices: backend `domain/companions.js`; web `domain/companions.js` repeats the display part.
- Level 1–60 deepens the AI system prompt (`personaPrompt`), stars 1–10 raise the limits (daily `20 + 10×(stars−1)`, weekly 5× daily), overcharge (24h / 7 days) gives max level and unlimited questions.
- `middleware/companionQuota.js` reserves one question for `/api/ai/chat` and `/api/ai/draft` and refunds it on failure. Any new AI route needs it, or `reserveQuestion` from `services/companionQuotaService.js` (what the middleware uses; voice roleplay calls it for the companion of the call). Roster rules (starter, active, ownership) are in `services/companionRoster.js`.
- API `/api/companions` (overview, `buy`, `fuse`, `/:id/{activate,level,star,overcharge}`); every write returns the overview. A starter is created at registration, or lazily for older accounts (`ensureCompanions` locks the user row, because the shop and the manager load at the same time).
- Web: `context/CompanionContext.jsx` (inside `MainLayout`), `components/companion/` (manager popup, art, effects) and `styles/companion.css`. Thánh Giáp Trùng is an SVG rig of separate parts (`BeetleRig.jsx`; a mirrored half is an unnamed `<g transform>`, so `transform-box` may only be set on named parts). The look follows `domain/companionLook.js` (pure): size grows with level, the palette changes with stars (`data-tier` base / argent / royal / mythic), and an overcharged companion has an aura. Fusing plays `GattaiShow.jsx` (`GATTAI_MS` 3400, must match the CSS).

## Voice roleplay with a companion ("Luyện hội thoại")

A full-screen two-way spoken conversation with a companion: setup → call → summary. Speech recognition and playback run in the browser; the server only sees text, so it corrects wording, never pronunciation.

- **Entry points** all call `openRoleplay({ companionId?, studySetId? })` (web `components/roleplay/roleplayStore.js`): "Luyện hội thoại" in the companion manager (disabled with a hint for a companion not owned), the phone button of the assistant panel, and "Luyện hội thoại theo bộ thẻ này" on `/set/:id`. `RoleplayHost` (in `MainLayout`) lazy-loads the room and closes it on navigation.
- **Catalog is data**: backend `domain/roleplay/catalog.js` (tracks `language` and `it`, spoken languages, scenarios and their level / star locks, personas; overcharge unlocks all). A companion gets the tracks of its `domainsOf`, so a fused one has both; do not branch on species names. Web `domain/roleplay.js` only names them: add a scenario or language in both.
- **Numbers** are in backend `domain/roleplay/config.js`; `rules.js` (turn count, difficulty `ease` -1..1, summary, cards to save), `prompt.js` and `reply.js` (checks every AI answer field by field) are pure. Learner text and deck terms go into prompts wrapped in `<<< >>>` as data.
- **API** `/api/roleplay` (login): `GET /setup`, `POST /sessions`, `/sessions/:id/{turns,questions,finish,deck}`. Each AI answer costs one question of that companion and is refunded on any failure. Writes are guarded by `RoleplaySession.version`, so of two parallel sends one gets 409. The transcript is stored in `RoleplaySession.turns`.
- **Counting** (anti-farm): a session counts only with 4 different sentences of 2+ words. Only then does it give XP + GGCoin (`REWARDS.ROLEPLAY`, 3 a day), write `StudyActivity` kind `roleplay`, feed the "Buổi luyện hội thoại" ladder and put a flame on that Vietnam day in the planner (`checkIn.flames` of `/api/economy`). A flame is not a check-in and does not feed the streak.
- **Saving cards** makes one private study set per session from the corrected sentences and phrases.
- **Web**: `hooks/useVoiceRoleplay.js` drives the call on top of `useSpeechInput` (recognition; also used by the assistant panel), `useSpeechOutput` (TTS, one voice per language) and `useAudioDucking` (music very low during a call); mic error texts are in `utils/voiceErrors.js`. A blocked, missing or unsupported mic switches to the keyboard with the reason. The translation of a tutor line is hidden until asked, except in the bilingual IT mode. Styles: `styles/roleplay.css`.
- Needs `prisma db push` + `generate` (table `RoleplaySession`).

## Shop, check-in and hatching

- **Rules** are pure: backend `domain/shop.js` (keys, the four locked games, VIP 1–3 and `LEGACY_PACKS`, top-up packs, first top-up ×2), `domain/checkin.js` (streak, chests, drop rates, birthday), `domain/incubation.js` (egg tiers, incubators, care) and `domain/cosmetics.js`. The economy is deliberately tight ("try-hard"): `COIN_PER_XP` 0.4, 15 GGCoin a check-in, `RANK_UP_COIN` 50. The web receives prices from `GET /api/economy`; web `domain/shop.js` holds only names and art.
- **API** `/api/economy` (login): overview, `buy`, `unlock`, `cosmetics/equip`, `check-in`, `chests/:id/open`, `incubations` (start), `incubations/:id/{care,hatch,discard}`, `games/:feature/access`, `top-ups` (old transfers); `GET /ads/decision` takes optional login. Admin: `GET /api/admin/payments`, the old `GET /api/admin/top-ups` + `/:id/approve|reject`, `POST /api/admin/users/:id/gift` (coins, keys, chests). Every write is one conditional statement or a transaction, so a double click never pays or grants twice; keep it that way. Chest and hatch results come back as `loot`.
- **Wallet** on `User`: `ggCoin`, `gameKeys` ("Chìa khóa"), `companionEggs` (common), `rareEggs`, `legendaryEggs`, `cosmetics` / `equippedCosmetics`, `unlockedFeatures` (also holds bought VIP pack ids); incubators are `UserIncubator` rows with `usesLeft`. The old `keyShards` and `incubators` counters are converted once on load (10 shards = 1 key, the rest refunded).
- **Only the four games are locked**: `game_bang_bang`, `game_javalorant`, `game_wind_blade`, `game_magic_duel`, opened with one Chìa khóa (800 GGCoin) or a VIP pack. The server decides: `GameSection` asks `GET /api/economy/games/:feature/access` before opening a game and shows the unlock dialog on 401 / 403. Study features (1:N, live exams, backpack stages) are free: do not lock them again. Web: `useFeatureLock(feature)` / `isFeatureLocked`, `openUnlock` / `openIfLocked` (`components/shop/unlockStore.js`), `FeatureLockOverlay`. Old ids may remain in `User.unlockedFeatures`; companions are still bought with GGCoin.
- Only VIP 1–3 are sold; ids of older packs stay valid (`LEGACY_PACKS`). Every VIP pack is `adFree` (`adFree` on the profile and on `GET /api/economy`) and comes with keys, eggs and incubators; VIP 3 also gives the `frame_vip` frame. A VIP pack can be bought once; features already owned are taken off its price at the same discount rate.
- **Cosmetics** ("Trang trí" tab): rank frames, pedestal effects and companion accessories, one per slot (`frame|pedestal|accessory`), visual only. They are shown by `AvatarMark` (`.gg-cosframe`), `PedestalFx` (podium, ranking rows, profile stage) and `CompanionAccessory`; styles in `styles/cosmetics.css`. `IDENTITY_SELECT` and the profile carry `equippedCosmetics`.
- **Top-up** goes through a payment gateway; never show the owner's bank account or a personal QR again. `services/payments/` holds one adapter per gateway (`mock`, `payos`, `stripe`; `{ id, label, sandbox, configured(), canSimulate(), createCheckout(order), parseWebhook(req) }`), chosen by `PAYMENT_PROVIDER`; without a configured gateway production refuses top-ups. `services/paymentService.js` creates a `PaymentOrder` (expires after 15 minutes), and `POST /api/payments/webhook/:provider` (raw body) checks the signature (`signing.js`, timing-safe), refuses an order made with another gateway or a different amount, records the event id in `PaymentEvent` and credits the order with one conditional update, so a replayed webhook never pays twice. The mock gateway is the GGPay Sandbox page `/checkout/:orderCode`; its "Mô phỏng Webhook thanh toán thành công" button and its webhook work only outside production (or with `PAYMENT_ALLOW_SIMULATE=true`). The return page is `/topup/result?order=`, which polls the order (`hooks/usePaymentOrder.js`). The first top-up gives twice the coins. Old bank transfer requests stay readable in admin ("Chuyển khoản cũ" tab of `TopUpsPage`).
- **Check-in** (`CheckInPanel` on `/schedule`): 15 GGCoin a day (a random multiplier at most), where "a day" is always Vietnam time (not `X-Timezone`, which the client controls). Rare items (keys, rare eggs) drop from chests only by the `DROP_RATES` chances. The streak cycles every 21 days with chests on days 5, 12 and 21; checking in on the birthday adds a birthday chest once a year. Calendar marks come from `domain/dayMarks.js`.
- **Hatching** (`HatchTab` in the companion manager, art in `shop/EggArt.jsx`): eggs are `common|rare|legendary`; putting one in an incubator uses one of its 3 uses. The egg must be cared for once a Vietnam day (GGCoin per care) for 3 / 5 / 7 days, then it hatches; missing two days in a row spoils it (`discard` clears it from the list). A species already owned gets stars, or GGCoin once its stars are full.
- `hooks/useEconomy.js` is the one shared copy of the overview; pass write responses to `apply` so the header balance follows.

## Ads

Short skippable ads in `ggquiz-web/src/ads`, styles `styles/ads.css`. The provider is a mock; a real one (AdSense, IMA) has the same shape `{ id, load(placement), Creative }` and is chosen in `providers/index.js`.

- **Rules**: `adConfig.js` (skip after 5s, at least 90s between two ads, decks under 4 cards get none, the placements) and the pure `adPolicy.js` (VIP sees none; backpack half-way). `adService.requestAd` returns null when no ad may show or the provider fails, and the learner simply carries on.
- **Placements**: half-way through a deck (inside the card area only, `useInlineAd`; the controls stay uncovered but keys and autoplay are off), before "Thi thử", on opening a PDF, and at half of a backpack. There is deliberately no ad before "Tổ chức thi". The overlay ones await `showInterstitial` (`AdHost` is mounted in `App.jsx`).
- **Server decision and consent**: `requestAd` asks `GET /api/economy/ads/decision` (1.5s budget; on failure it falls back to the browser rule), so VIP is checked on the server. `ads/AdConsentBanner.jsx` asks once for cookie consent (`localStorage` `gg_ad_consent` = `all|essential`); the provider gets `personalized` only with `all`.
- A new study screen with an ad adds a placement to `adConfig.js`; do not call the provider directly.

## Sharing

One dialog (`components/share/ShareModal.jsx`) for every shareable thing: `studyset`, `folder`, `exam`, `textbook`, `bookshelf`, `liveexam`, `profile`. Pages without a `⋯` menu use `components/share/ShareButton.jsx`.

- A new type needs an entry in backend `services/shareResources.js` (who may share, visibility, mail text, path) and in web `SHARE_TYPES` (`ShareModal.jsx`).
- Email has no recipient limit. Web `domain/shareRecipients.js` splits pasted text on `,` `;` spaces and new lines, removes duplicates and reports invalid entries; `EmailShareForm.jsx` sends batches of 25 and keeps what failed in the box. The backend (`domain/shareRecipients.js`, `services/shareService.js`) checks again and sends one message per person over a pooled connection. The optional hourly cap is in `domain/hourlyQuota.js`. Gmail has its own daily limit (about 500), and the same account sends verification and password mail.
- Social buttons (`domain/shareTargets.js`): Facebook, Threads and X open their share URL; Zalo, Messenger, Instagram and TikTok have none that works on desktop, so the link and message are copied (`utils/clipboard.js`) and the site opened (`navigator.share` on touch devices).
- A live room is shared as `/join/CODE` (`pages/exams/JoinRoom.jsx`), so `join` is a reserved username. Only the host may share it, and not after it ended.

## Flashcards (one term, 1–4 definitions)

- `StudySet.sourceLanguage` + `targetLanguages` (1–4 codes); `Card.definitions` follows that order and `Card.definition` always equals `definitions[0]`. Older code reads only `definition`, so write both.
- `Card.position` is the author's order (set from the array index on every save); always read cards by `position`, then `id`. Rows saved before the column are all 0.
- Rows saved before this have neither language field. `domain/studySetContent.js` normalizes on the way out (`targetLanguages` is at least `[""]`, `definitions` has one entry per target) and validates on the way in (`readLanguages`, `readCards`); a request that sends no language fields keeps the saved ones. Return study sets through `presentStudySet`.
- **Card pictures**: `Card.termImage` plus `Card.definitionImages` (same order as `definitions`, `""` when empty). `Card.image` always equals `definitionImages[0]`; older rows and clients only know `image`, so write both. A request without `definitionImages` keeps the saved ones.
- A picture is either a data URL / web link (picked in the editor) or a stored file path. Always render it through `mediaUrl()`; read a card's list with `definitionImagesOf`.
- `POST /api/images/cards` (login; field `files`, 20 per request, 50 MB each; PNG / JPG / WEBP / GIF checked by file content) stores files in `uploads/cards` under random names and returns their paths. Multer writes them to `uploads/tmp` first (never served), so large files are not held in memory. The single picture picked in the editor is still a data URL in the database and stays limited to 2 MB. The files exist only on the machine that received them, and anyone with the address can open them.
- Web: pure helpers are in `domain/cardLanguages.js` (`definitionsOf`, `targetLanguagesOf`, `practiceDefinition`). The editor picks languages in `components/studyset/SetLanguageSteps.jsx` + `hooks/useSetLanguages.js`; there is no auto-detect in the create / edit flow. Bulk import is `utils/flashcardImport.js` (one column per target language) and, in `ImportCardsModal.jsx`, many pictures at once (`components/studyset/import/`, `hooks/useImportImages.js`): the pure matching in `domain/importImages.js` places them by natural file-name order or by file name against the term and definitions. By order, one picture goes to each row and fills the chosen target: "Thuật ngữ", "Định nghĩa" (all definition cells) or "Cả hai". So one picture can sit in several cells and is uploaded once. By hand, a picture from the tray (or a single upload) also fills the empty target cells of that row, and moving between cells touches only those two. A cell's arrow button ("Tháo ảnh") only takes the picture off that cell, back to the tray once no cell uses it; "Tháo hết ảnh" does that for every cell. Only the tray's ✕ and "Bỏ hết ảnh" discard pictures. Upload happens only when "Nhập" is pressed, in batches of at most 10 files and 50 MB. With more than one target, the quiz and the games let the learner practise one column or all of them (`ALL_TARGETS`).
- Voices come from `speechLocale` in `data/languages.js`.
- The assistant sends the chosen languages to `/api/ai/draft` as `languages: { source, count, targets }` so every card gets that many definitions.

## Study set page: the card hand (`/set/:id`)

A hand always holds every definition (1:N is free).

`pages/StudySetDetail.jsx` only loads the set and composes: header, `components/studyset/StudyTable.jsx` (everything about studying), the game picker and `TermList.jsx`. Header, stage and controls fit one laptop screen (`.gg-study` in `styles/study.css`), so the stage takes the leftover height and cards shrink to it.

A vocabulary item is a hand of 2–5 cards (term + one per definition), stacked with the edges showing and fanned out on click or Space. It replaced the 3D flip, and the "Hiển thị gợi ý" hint was removed on purpose.

- `domain/cardHand.js` (`handOf`) orders the cards. `number` follows the role (1 = term, 2–5 = definitions) even when the "Lá bài trên cùng" setting puts definitions first. A card with a picture shows it on the top half. When the only picture is the term's or definition 1's it goes on the top card (how old sets look); as soon as definitions 2–4 have one, or both term and definition 1 do, every card keeps its own. There is no part-of-speech field: a leading or trailing tag such as `(n)` is split off for display and speech.
- `domain/cardHandLayout.js` computes pixel positions (5:7 cards) from the stage width **and height**. Fanned cards stay in one row down to 160px each, then wrap to two rows if they fit the height, otherwise swipe sideways.
- `components/studyset/hand/` draws it; `styles/cardHand.css` receives positions as `--x --y --r --z` and holds the per-style look and the colour of each card number. Covered cards are `inert` and show only their frame and spine label. The table is absolutely positioned inside the measured viewport so it can never push the size it was computed from.
- Session state is the pure reducer `domain/studySession.js` (round, statuses, undo, "Đang học" only round) driven by `hooks/useStudySession.js`, which also times the card motion. Its `SLIDE_MS` / `SORT_MS` must match the animations in `study.css`.
- "Chọn cách phân loại" (`StudyModeDialog.jsx`) picks browse or sorting. In sorting, ✓ / ✕, → / ← or dragging the hand (`hooks/useSwipeDecision.js`) stamp it (`sorting/SortStamp.jsx`, different wording per style), fly it out and deal the next one; `SortingProgress.jsx` shows the live counts and `StudySummary.jsx` ends the round. Both dialogs use the `StudyDialog.jsx` shell.
- Keys (in `StudyTable.jsx`): Space fan / fold, arrows previous / next (they sort in "Phân loại"), 1–5 speak that card. They are ignored while a dialog, menu or game is open. Controls that handle Space themselves carry `data-card-control` or `data-zoom-image`.
- A fanned hand is remembered by its hand key, so changing item always returns to the stack. Clicking a stacked hand fans it out and clicking any fanned card folds it again; the speak and zoom buttons stop the event. Apart from a card, only the "Thu bài" button and Space fold it: there is deliberately no click-outside listener. Sounds are `playUiSound("fan" | "fold" | "known" | "learning" | "complete")`, so the top-bar sound switch covers them.

## Game: "Chiến Cơ Huyền Thoại" (speaking, on `/set/:id`)

Locked until bought (`lock` in `gameCatalog.js`), like "Phong Thần Kiếm"; `GameSection` also refuses `?game=` for a locked game.

A tank defence over the deck: saying a card's answer makes the chosen tanks fire at the enemy carrying its prompt. It is the first card of the game carousel (`id: "bang-bang"`). `BangBangGame.jsx` (lazy-loaded) is setup → battle → results. Answers are **spoken only** (typing and multiple choice were removed on purpose): a browser without speech recognition cannot start, and a blocked or broken mic holds the battle with retry / exit.

- Rules are pure and run in Node: `domain/bangbang/` (`config.js` numbers, `engine.js` waves / damage / items / score, `weapons.js`, `ultimates.js`, `vocabulary.js`, `speechMatch.js`; sprite cut-out is the shared `domain/chromaKey.js`). Imports inside this folder carry `.js` so a plain Node script can simulate a match; check balance that way after changing numbers. UI text stays out of it (`bangbang/labels.js`).
- Accuracy at the end is right answers against enemy hits on the wall.
- Damage is counted in steps: one right answer = 1. A boss only takes answer damage (ultimates, crits and splash just push or flash it), so it needs one word per energy core.
- Speak modes: `one` (one chosen field), `any` (any definition other than the prompt), `sequence` (each in turn). The browser recognizes one language at a time, so `any` shows language chips and `sequence` follows the targeted enemy.
- Speech: `useSpeechRecognizer` also reports `segments`; `scanSegment` consumes each segment word by word so one utterance never fires twice and two answers in one breath both fire. The mic is off while a sample is being spoken.
- Canvas: the world is 900 high and 540–2200 wide, following the screen. `renderer.js` reads the `--gg-*` tokens; `useBattle.js` owns the loop and hands React a snapshot only when it changes.
- Art is `public/games/bang-bang/*.png` (web-sized copies). `sprites.js` removes a white background if there is one (flood fill from the corners), drops the corner watermark, trims, and draws a vector stand-in for a missing file.
- Sound goes through `bangbang/battleSound.js`: the shared `gg_ui_sound` switch and the game mute must both be on.
- Keys: 1–4 ultimates, Q W E R items, H hear the sample, ← → change target.

## Game: "Javalorant" (listening, on `/set/:id`)

A first-person shooter for listening: each card is an enemy that reads one field aloud; typing the chosen answer fires. It is the second card of the carousel (`id: "valorant-listen"` in `gameCatalog.js`), with its own full-screen component (`components/games/valorantListen/ValorantListenGame.jsx`, lazy-loaded). Its name and "Chiến tuyến Valorant" are proper names and not translated, nor are the kill-streak banners.

- Rules are pure and run in Node: `domain/valorantListen/` (`config.js` numbers, `engine.js`; imports between these two carry `.js`). `engine.js` gets a `judge(typed, entry)` function, so it never imports the answer matcher. After changing numbers, simulate matches with a plain Node script. `vocabulary.js` builds entries from "nghe gì / gõ gì" (`"any"` = any definition) and `cardText.js` splits part of speech and phonetics out of a field.
- There is no phonetic column: a phonetic is shown only when the card text contains `/…/` (standing alone) or `[…]` with IPA characters. It is left out of speech and typing.
- Each card appears once. An enemy that shoots leaves, its card returns to the end of the queue, and the word goes on the review list. An enemy's timer starts only after its sample has been heard (6s fallback).
- A correct answer fires without Enter, except while another enemy's longer answer starts with the typed text. Enter on a wrong answer is a miss (one round).
- "Múa bài" (`CardShowcase.jsx`) opens at every 1/5 of the cards (`milestonesOf`) and on F2; the battle is frozen meanwhile.
- Voice: `voice.js` queues one sample at a time and pans it by passing `route` to `speakText`. Only the server TTS audio can be panned, not the browser's fallback voice. The voice is not muted by `gg_ui_sound`; effects (`sounds.js`) are. Leaving the game calls `closeAudio()` (`utils/gameAudio.js`).
- Keys (`BattleScreen.jsx`): Tab replay, ↑ ↓ target, F1 F3 F4 F6 or Alt+Q E C X abilities, F2 card show, Ctrl/Alt+R reload, Alt+A/D strafe, Alt+Space jump, right click ADS, Esc pause. Bare ← → and Space move only while the answer box is empty.
- Art is `public/games/valorant-listen/*.png` (`arena-bg`, `rifle-viewmodel`, `enemy-striker`, `enemy-sentinel`, `card-back`, `agent-avatar`, `skill-sonar`); `sprites.js` keys out a white background, trims, and draws a vector stand-in for a missing file. Spawn points in `renderer.js` are fractions of the background picture, so move them if it changes.

## Game: "Phong Thần Kiếm" (writing, on `/set/:id`)

A top-down sword arena for typing: enemies close in from all four edges with a prompt above their head, and typing the chosen answer strikes them while the hero dodges. It is the third card of the carousel (`id: "wind-blade"`, component `components/games/windBlade/WindBladeGame.jsx`). The hero is "Kẻ Bất Dung Thứ" (`hero` sprite) and the two bosses "Kẻ Lưu Đầy" (`blade`) and "Kẻ Về Từ Cõi Chết" (`shade`): proper names in `windBlade/labels.js` (`HERO_NAME`, `BOSS_NAMES`, `ROSTER`), not translated, shown on the setup screen, the HUD and above the bosses.

- Rules are pure and run in Node: `domain/windBlade/` (`config.js` numbers, `engine.js` waves / typing / score, `enemies.js`, `skills.js`, `combat.js`; imports inside this folder carry `.js`). The engine gets a `judge(typed, word)` function (`windBlade/judge.js`: case-sensitive and no-diacritics options). After changing numbers, simulate matches with a plain Node script, standing still and moving, at several typing speeds.
- A match takes at most 40 cards and repeats a small deck up to 12 words. One correct word strips one health layer; a boss needs one word per layer. Enemies killed by a skill or an item give their word back to the queue, so every word still gets typed, and skills never take a boss below its last layer.
- A correct answer fires without Enter, except while another enemy's longer answer starts with the typed text. The review list holds words mistyped (at least 2 characters matched first), hinted, or still on the field at defeat.
- The word to type shows as dots; typed letters and hints are revealed ("Hiện sẵn mặt chữ" shows it all).
- Skills: Q is automatic (every 3rd correct word throws a tornado that knocks enemies airborne), W wind wall blocks projectiles, E dash (refreshed every 2 correct words), R ultimate (full rage or any enemy airborne).
- Keys (`BattleScreen.jsx`): F1 F2 F3 skills W E R, F4 shop (1–3 buy), Tab one-letter hint, arrows move, Esc pause. Right click or tap moves; double right click dashes.
- Art is `public/games/wind-blade/*.png` (`arena-bg`, `hero`, `rival-blade`, `rival-shade`, `ally-colossus`, `grunt-melee`, `grunt-caster`). `sprites.js` cuts out the white background, including large flat white patches enclosed by the figure (`removeEnclosedWhite` in `domain/chromaKey.js`), trims, and draws a vector stand-in for a missing file.
- Answer variants ("a, b", "a/b", brackets) come from `answerVariants` (`domain/answerText.js`), shared with the other typing games.
- Sounds (`sounds.js`) follow `gg_ui_sound` and the game mute. Leaving the game calls `stopSpeaking()` and `closeAudio()`.

## Game: "Đấu Trường Bài Ma Thuật" (reading, on `/set/:id`)

A card-shedding duel: the CPU seats lay down a prompt and the player answers with the matching card from their hand. It is the fourth card of the carousel (`id: "magic-duel"`), in `components/games/magicDuel/`. The monsters, abilities and the seal are GGQuiz originals (`magicDuel/labels.js`); do not rename them after another franchise's cards. The monster pictures are in `public/games/yugioh-tienlen/`.

- Rules are pure and run in Node: `domain/magicDuel/` (`config.js` numbers, `engine.js`, `vocabulary.js`, `keyword.js`; imports between `config.js` and `engine.js` carry `.js`). After changing numbers, simulate matches with a plain Node script across difficulties, deck sizes (4–30) and accuracy levels.
- Seats: the player takes one field (term or definition N) and every other field is a CPU seat, so 2 to 5 seats. The CPU lays all its prompts at once; one card answers them.
- A match takes at most 30 cards, deals 7 and refills from a draw pile. Wrong or too slow: the card comes back, life points drop and one penalty card is added. Win by emptying the hand, or by collecting the 5 seal pieces (one for every 3 right answers in a row; pieces are never lost). Lose at 0 life points.
- Support monsters (at most 3 held) come from streaks, a counter within 2.5s or a spell card. Enemy monsters ("gods" in code) strike after a mistake or on a challenge turn: a counter deadline, 2 chained cards, less reading time, or 3 right answers in a row.
- A card can be played while the CPU is still dealing. Cut-ins (queued in `useDuel.js`) freeze the match and **never close by themselves**: click, tap, Space or Enter (ignored for the first 450 ms).
- Combat notices (chop, counter, support, burn, seal piece, penalty, chained card...) work the same way (`NoticeBoard.jsx`); nothing on a timer may dismiss them. Lines raised in one update share one board, and if that update also opens a cut-in they are printed on the cut-in instead, so one click covers both. After a notice the next turn starts at once; only a revealed answer is still held 2.4s (Space, Enter or a tap skips it).
- The five seal pieces are shown on `SealAltar.jsx` ("Đài Phong Ấn Thần Thú": head, left arm, body, right arm, legs), a side panel that becomes a strip on narrow screens.
- Keys (`DuelScreen.jsx`): 1–9 and 0 play a card, Q W E call a support monster, Z the once-per-match hint, Enter / Space close a cut-in or a notice, or skip a revealed answer, Esc pause or close the zoom dialog.
- Art: `duel-mat.png`, `yugioh-card-back.png` and one 3:4 picture per monster, shown whole inside a card frame (`MonsterCard.jsx`, no background removal) with an SVG emblem if a file is missing. Keep the file names (`monsters.js`).
- The table and summon colours are fixed art; hand, prompts and panels use the `--gg-*` tokens (`magicDuel.css`).
- Sounds (`sounds.js`) follow `gg_ui_sound` and the game mute. `components/games/synth.js` holds the envelope / tone / noise helpers shared with "Phong Thần Kiếm". Leaving the game calls `stopSpeaking()` and `closeAudio()`.
- `GameSection.jsx` maps every game id of `gameCatalog.js` to its full-screen component in `SCREENS`; add another one in both. The picker cards (`GameCard.jsx`, `games.css`) are compact `.gg-hero` banners in one carousel. Their right side is `GameArt.jsx`: a cluster of each game's real art (the four tank sprites for `bang-bang`, otherwise trimmed copies in `public/games/thumbs/*.webp`; redo those when a source picture changes). Setup is kept in `localStorage` (`gg_magic_duel_setup`, `gg_magic_duel_seat_<setId>`).

## Exams: practice and list filters

- "Thi thử" (practice) is graded and returned on the spot; answers are never stored and it creates no live session, participant or grading rows. Only the counter `ExamPracticeStat` (per user and exam), `Exam.attemptCount` and a `PracticeScore` row (score only, for the owner's chart) are written. The exam card shows the viewer's own `myPracticeCount`.
- `GET /api/exams?filter=` takes `all|created|saved|recent|taken|hosted` (`services/examListService.js`). A taken exam the viewer can no longer open (`canView: false`) links to its results page.
- An exam an admin hid (`Exam.hidden`) stays listed only for its owner: public lists use `listableExamWhere` / `isHiddenFrom` (`services/visibility.js`). The "taken" filter keeps it. Opening its content (detail, practice, download) goes through `assertCanOpenExam` (`services/examAccess.js`): only the owner and people who took it for real. Use that helper for any new route that returns questions or answers. A hidden exam also gets no new live room, even from its owner (`createOrReuse` in `services/examSessionService.js`); a room already open before it was hidden is reused and can still be joined by code.
- A saved item only colours and fills its bookmark icon (card stat row and `⋯` menu) with `SAVED_ICON_CLASS` in `components/common/savedStyle.js`; neither has a box or background.

## The "⋯" menu

`components/common/ResourceActionDropdown.jsx` is the one menu for decks, scrolls, backpacks, bookshelves and textbooks, on cards and detail pages alike; these pages have no separate share or save button. Order: Lưu, Chia sẻ, Chỉnh sửa, Thêm vào lịch, Xóa. A new type needs an entry in `api/resourceApi.js` (`RESOURCES`) and, for the calendar, in `CALENDAR_SOURCES` (`pages/StudyPlanner.jsx`). Bookshelves have no owner: `components/library/ShelfActions.jsx` shows "Chỉnh sửa" to `ADMIN` and `TEACHER` (`ShelfEditDialog`) and "Xóa" (`canDelete`) to `ADMIN`.

## Dictionary ("Từ điển")

"Bánh mì chuyển ngữ" in the UI. It is a modal (`components/TranslateModal.jsx`) opened from the sidebar; there is no page of its own. Each side has three quick language slots (`hooks/useDictionarySlots.js`, `components/translate/LanguageSlots.jsx`), kept in `localStorage` under `gg_dictionary_slots`. On a first visit only source slot 1 is filled, with the browser language. Nothing is translated until a target is chosen.

## Library: bookshelves and textbooks

- `Bookshelf` 1–N `Textbook` through the optional `Textbook.bookshelfId` (`onDelete: SetNull`, so deleting a shelf keeps its books). A hidden shelf also hides its books from `/api/curriculum` listings. Published books without a shelf appear on a virtual shelf "Sách chưa xếp kệ" (`domain/bookshelf.js`, id `other`).
- API: `GET /api/curriculum/bookshelves` (published shelves with their books, plus `unshelved`); `/api/admin/bookshelves` (list, create, update, `/:id/move`; delete is `ADMIN` only). Shelves have no picture: the `Bookshelf.thumbnailUrl` column stays in the schema so `db push` keeps old data, but it is neither accepted nor returned.
- Web: `/curriculum` is the shelf grid and `/curriculum/shelves/:shelfId` the inside of a shelf (grade filter and search). `components/library/ShelfGrid.jsx` zooms the chosen shelf for 450 ms before navigating; going back reverses it, and reduced motion skips both. What a shelf looks like is described in "Browsing pages".

A textbook is a PDF with an interactive answer key laid over its table of contents: `Textbook` → `TextbookUnit` (Units and Reviews alike) → `TextbookLesson` → `LessonExercise` (`exerciseType` plus `itemsJson`).

- `services/curriculumService.js` serves both `/api/curriculum` (no login; published books only) and the `/api/admin` textbook routes.
- `domain/lessonExercise.js` defines and validates the item shape of each exercise type. A new field or type also touches admin `domain/textbook.js`, `utils/lessonImport.js` (quick import from text or JSON) and `components/curriculum/ExerciseItemFields.jsx`, and web `components/curriculum/InteractiveSolutionView.jsx` / `QuestionExercise.jsx`.
- `startPage` and `pdfPage` count pages of the PDF file, not the numbers printed in the book. The book type (Sách học sinh / Sách bài tập / Tài liệu) is stored in `subtitle`.
- A lesson covers `pdfPage` to `pdfEndPage` (optional; empty means the single page `pdfPage`). The reader offers "Xem lời giải mục này" only while an open page falls in that range and the lesson has at least one exercise (web `utils/lessonPageMatcher.js`).
- Web: `/curriculum` (library) → `/curriculum/shelves/:shelfId` → `/curriculum/:id` (table of contents) → `/curriculum/:id/read` or `/curriculum/:id/unit/:unitId` (full-screen `BookWorkspace`, PDF or answer key). All need login.
- The reader shows the PDF exactly as it is, first page to last: page 1 is the front cover and the last page the back cover. `Textbook.coverUrl` is only the thumbnail in book lists; never prepend it, append it or lay it over a PDF page. There is no separate back cover field.
- The page box shows every open page ("4 - 5 / 159", the cover "1 / 159"); typing any page number turns to its spread.
- On two facing pages the first and last PDF pages stand alone as closed covers. `page-flip` pairs sheets after the first, so for an odd page count `FlipBook` slips a blank lining sheet in before the last page; the single-page view has none. A sheet index is therefore not a page number: convert with `utils/bookSheets.js`, and keep everything outside the book (URL, page box, contents, lesson ranges) on PDF pages `1..numPages`. `openPages` says which pages are visible. A closed book is centred by CSS from `data-closed` on the host.
- The PDF reader is a page-flip book: `pdfjs-dist` (pinned to an exact version) renders pages to images (`hooks/usePdfDocument.js`, `utils/pdfPageImages.js`) and the `page-flip` library animates them (`utils/bookFlip.js`, `components/curriculum/FlipBook.jsx`, `BookPdfViewer.jsx`). Two facing pages on a wide screen, one on a narrow screen. `BookFlip` overrides library internals so the animation loop stops with the component; check it when upgrading `page-flip`. The turning sound is synthesized with Web Audio (`utils/pageFlipSound.js`).

## Grading and exam results

Both exist only inside one exam; there are deliberately no cross-exam lists.

- API: `/api/exams/:examId/grading/*` for the host and `/api/exams/:examId/results/*` for the candidate's own attempts. The services call `requireSessionOfExam`, so a session of another exam is rejected.
- Web: `/exams/:id/grading/:sessionId?` and `/exams/:id/results/:sessionId?`. Old `/grading/:sessionId` and `/exam-results/:sessionId` links go through `LegacyExamRedirect`.
- A candidate gets back to an ended session through the notification or by entering the room code again.

## Backpacks and the adventure roadmap

A folder is shown as a 2.5D backpack and opened as a map of stages.

- **Data**: `Folder.backpack` is a model key `classic|forest|azure|ember` (empty = picked from the id); each key is one leather model in Fantasy and one tactical model in Valorant. A `FolderItem` is a stage: `itemType` `STUDY_SET|SET_GAME|EXAM|TEXTBOOK`, `refId`, `variant` (game id for `SET_GAME`, `from-to` for a textbook range; part of the unique key, so one deck can be equipped with several games and one book with several ranges), `pageFrom` / `pageTo` (PDF file pages, both null = whole book) and `position`. `FolderItemProgress` is per viewer, so people following a shared backpack each keep their own. Completion is always marked by the learner; games and reading never set it. Rows from before have `variant` "" and `position` 0 and sort by `createdAt`.
- **Backend**: rules in `domain/folderItem.js` and `services/folderService.js`. Routes add `PUT /api/folders/:id/items/order` and `PUT /api/folders/:id/items/:itemId/progress` (any logged-in viewer). Stages whose material the viewer cannot open are left out (`visibleFolderItems`, `services/visibility.js`); reordering leaves hidden stages in their slots.
- **Ids must match across apps**: game ids are in web `components/games/gameCatalog.js` (plus the old `flashcards` stage in `setGames.js`, no longer offered in the equip dialog) and backend `SET_GAMES`; a stage of a removed game is hidden by `visibleFolderItems`, so callers must select `variant`; backpack keys in web `domain/backpack.js` and backend `BACKPACKS`.
- **Backpacks** (`components/backpack/`): SVG with flap and clasp as separate layers (`FantasyPack.jsx`, `TacticalPack.jsx`, `PackLoot.jsx`, motion in `backpack.css`). Hover opens the flap with the `unlock` sound; a click zooms into the backpack (`hooks/useZoomOpen.js`, shared with the bookshelf) and opens `/folder/:id`. Animate only transform and opacity there.
- **Map** (`components/roadmap/`, `pages/FolderDetail.jsx`): pure layout in `domain/roadmap.js` (8 stages per area with a pager, treasure on the last one). Backgrounds are `public/images/roadmap/{fantasy,valorant}-roadmap-bg.png`, with a drawn fallback in `MapArt.jsx`. The route points are fractions of those pictures, so move them if a picture changes.
- **Equip dialog**: `components/equip/`, one tab per material type; changes are saved at once.
- **Opening a stage** adds `?backpack=&stage=` to the target. `components/roadmap/StageBar.jsx` then shows "back to the roadmap" and "mark complete" on the deck page, exam detail and book reader (with the page goal); `useBookReader` keeps those params while pages turn. A `SET_GAME` stage also sends `?game=`, which `GameSection` opens directly (`flashcards` is the card hand, so nothing is opened).
- **Icons**: decks use `Decks` and scrolls `ScrollText` (a western dragon behind the scroll with its neck and tail curving to the front; a cyber dragon around a data slate in Valorant), both from `components/icons`; do not use a layers icon for decks. Create buttons (the "Chế tạo nhanh" items and the page header / empty-state buttons for "Tạo bộ thẻ", "Tạo bí kíp", "Tạo hành trang", and the two "Trang bị" buttons of a backpack page) draw `common/CreateGlyph.jsx`: the type's icon plus a small "+" at the top right that spins on hover, never a leading "+". Icons: `CreateDeck`, `CreateScroll` (scroll and quill / data slate and laser stylus), `Backpack` for "Tạo hành trang"; `BattleGear` (sword, helmet, shield) is only for "Trang bị"; "Tạo thủ công" uses `Quill`, the pen taken out of `CreateScroll`. The Fantasy scroll, quill and dragon are in `components/icons/FantasyIcons.jsx` (scroll and quill cut from `GiScrollQuill`, game-icons.net, CC BY 3.0). Two-colour icons carry `gg-art` and colour parts with `gg-art__hot` / `gg-art__cool` (`styles/components.css`); layers are separated by SVG masks with `useId` ids, and on a primary button the colours collapse to the text colour.

## Removed features

Lesson plans ("Giáo án"), specialized language courses ("Ngoại ngữ chuyên ngành") and the standalone solutions area ("Lời giải") were removed to narrow the project's scope. Do not rebuild them unless asked; answer keys now live inside textbooks. What remains is deliberate:

- The `Specialized*`, `LessonPlan*`, `Curriculum*`, `Solution` and `BookAudioHotspot` models stay in `prisma/schema.prisma`, so `db push` does not drop existing data. No application code reads them.
- Old web links under `/textbooks`, `/explanations` and `/solutions` redirect to `/curriculum`.
- Old rows can still point at these features: `visibleFolderItems` hides folder items of unknown types, and `notificationController.js` filters out notifications linking to `/lesson-plans`.
- Files uploaded for lesson plans may remain on disk under `storage/` and `uploads/`.
- The custom wallpaper (image / YouTube background) is gone too. The `User.background` column stays in the schema and is not read.
- Premium is gone (buttons, badges, `/api/billing`, the admin upgrade page). The `User.plan` / `premiumUntil` columns and the `UpgradeRequest` model stay in the schema and are not read.
- The account-wide privacy dialog (public profile, leaderboard, hide email, friend requests) is gone too. The `User.privacy` column stays in the schema for the same reason and is not read.

## Web (`ggquiz-web`)

- TypeScript is only the entry point (`main.tsx`) and config; application code is `.jsx`, which `tsc` does not type-check.
- `src/App.jsx` holds the whole route table. Pages are `React.lazy` chunks behind `Suspense` with `ThematicLoader` (also around `MainLayout`'s `Outlet`); import a new page the same way. A route's position decides its chrome and access: inside `ProtectedRoute` + `MainLayout` (sidebar and topbar), inside `ProtectedRoute` only (full-screen pages such as exam taking and the textbook reader), or inside `MainLayout` only (publicly shareable pages such as study sets, folders and profiles). `/` renders `Landing` for guests and `Home` for logged-in users, and unknown paths redirect to `/`.
- HTTP goes through `src/api/client.js`: it attaches the token from `localStorage` and redirects to login on 401 only. Pass `skipAuthHandler: true` to suppress that. Wrap server file paths in `mediaUrl()`.
- Email verification returns to the web app with `?auth_token=...`, consumed by `AuthTokenHandler` in `App.jsx`.
- The study planner is stored client-side (`utils/plannerStore.js`), not in the database.
- React Router 7's `BrowserRouter` applies URL changes inside `startTransition`, so an input bound directly to a search param loses characters when typing fast or with a Vietnamese IME. Keep the input's value local (see `pages/curriculum/CurriculumLibrary.jsx`).
- Close popovers and menus on outside click and Escape with `hooks/useClickOutside.js`.
- Theming: see "Interface styles" above. Colours, fonts and corner radius all come from `--gg-*` tokens; do not hard-code hex colours or `dark:bg-[#...]` in components.
- The Vite dev server proxies `/pixabay-api` to Pixabay to avoid CORS.

## Admin (`ggquiz-admin`)

Separate app with its own `api/client.js`, using `admin_token` / `admin_user` in `localStorage` so its session does not collide with the web app. Its theme (default Valorant dark) comes from `theme/palettes.js`, the single source for both the `--gg-*` CSS variables (`theme/prefs.js`, keys `admin_ui_style` / `admin_theme`) and the antd theme (`theme/antdTheme.js`); keep the colours equal to web's `theme.css`. Use `var(--gg-*)` or `useAdminTheme().palette` (charts), never hex colours. `auth/AuthContext.jsx` loads the user from `/api/admin/me`; `adminOnly` routes in `App.jsx` should match the backend's `ADMIN`-only routes.

- "Thư viện Hogwarts & Sách" is `pages/LibraryPage.jsx`: tabs for shelves (`components/curriculum/BookshelvesPanel.jsx`) and books (`pages/TextbooksPage.jsx`). The textbook editor is `pages/TextbookEditorPage.jsx`, with its parts in `components/curriculum/`. These load data with `hooks/useRemote.js` and wrap writes in `utils/runAction.js`, which shows the error toast.
- "Nạp GGCoin" (`pages/TopUpsPage.jsx`) approves or rejects transfer requests; `UsersPage` has "Tặng GGCoin" (`components/GiftModal.jsx`: coins, shards, chests). Both are `ADMIN` only.
- The textbook cover in `TextbookFormModal` also takes a pasted (Ctrl+V anywhere on the dialog) or dropped image.
- antd v5 on React 19: the static `message` and `Modal.confirm` render nothing without the `unstableSetRender` patch in `src/main.jsx`; they get the current theme from `ConfigProvider.config({ holderRender })` in `theme/ThemeRoot.jsx`.
