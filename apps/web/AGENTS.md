# Web instructions

Read `/AGENTS.md` first. Next.js changed after your training. Before you write code, search `node_modules/next/dist/docs/llms.txt` in this folder and read the page for your topic. If `node_modules` is missing, run `npm ci`.

## Pages and data

- `(landing)`, `(auth)`, `(main)` and `[door]` each have one layout. `[door]` is the admin area. Each page with the sidebar and the player is in `(main)`, so that the music continues when the page changes.
- Landing, legal, help, song, playlist and profile pages are public. They are Server Components with a title, a description and a share image. Help, song, playlist and profile pages are in `(main)`, because a visitor can play music there.
- Each other page checks the session on the server. A check in the layout is not sufficient, because a layout does not run again when the page changes.
- Signed-in pages load data in the browser with TanStack Query and the typed client in `src/lib/api`. `scripts/create-types.sh` makes the types there from the API. The browser asks for the progress of a song each 2 seconds.
- A signed-in page starts with `await requireMe()` from `src/lib/session/me.ts`. It sends a visitor to the login and a new person to the onboarding. The onboarding page uses `requireAccount()`, and a public page uses `readMe()`.
- `readVisitor()` tells a guest, a blocked person and a signed-in person apart. `readMe()` sends a blocked person to the login, and the login shows the reason.
- `preparePhoto` from `src/lib/prepare-photo.ts` checks and shrinks each photo before it leaves the browser. `sendFile` sends a file as the body of a request.
- An admin page starts with `await requireAdmin(door)`, and the page of the reports with `await requireModerator(door)`. The door is the first part of the address. It is random, and `me.admin_door` tells it only to moderators and admins. Each other address opens the same page as an unknown address. In the browser, `useAdminAddress` writes the links. Its title comes from `createAdminTitle`, which checks the role too, because a title is part of the page source.
- A form for saved settings uses `useDraft` from `src/lib/use-draft.ts`. It keeps the changes until the saved data is new.
- A Server Component reads with `serverApi` and `readData`. `readPageData` reads the main content of a public page: it opens the page for a wrong address, for no access or the login when the API refuses. A Client Component uses `api` from `src/lib/api/browser.ts`. A 401 there opens the login, thus a public page asks `useMe()` first and sends no signed-in request for a visitor.
- Show a failed request with `useProblemText`, `ErrorState` or `showProblem`. Do not write a text for a status code.
- `(main)` and `[door]` use `PageFrame` and `SideMenu` from `src/components` for the menu, the bar of the phone and the content.
- The layouts of `(main)`, `(auth)` and `[door]` put `Providers` from `src/components/providers.tsx` around their pages.
- `src/lib/addresses.ts` writes the addresses of the login, songs, playlists and profiles.
- No page is for search engines until it says so. A public page uses `createPublicPage` from `src/lib/public-page.ts` or `createShareMetadata`. `pagesForSearch` in that file also makes the sitemap. Never name the admin area there or in `robots.ts`.
- `StructuredData` from `src/components/structured-data.tsx` writes facts for search engines. It holds only facts that the page also shows.
- `src/lib/bar-colors.ts` has the colours of the browser bar. A test compares them with the styles.
- `src/lib/api/changes.ts` says which data loads again after each change. The shared client does it after each request, thus a page never does it itself. A new route that changes data needs a line there, and the types ask for it.
- `src/lib/choices.ts` has the lists of genres, venue types, visibilities and reasons of a report. `useMoodWords` gives the words of a mood. Their names are in both text files one time.
- `openWindow` from `src/components/windows/window-store.ts` opens the windows that all pages share: add to a playlist, share, report, rename a song and delete a song. `SongList` has the menu of a song in each row.
- A request that the person did not start uses `backgroundApi`. It never opens the login, so that the music does not stop.
- Add `'use client'` only to the component that needs it.
- A text field can get text before the scripts of the page arrive. `TextField`, `TextArea` and `SearchField` take this text with `useEarlyText`. A new kind of text field uses it too.
- All text is in `src/locales/tr.json` and `src/locales/en.json`. Turkish is the default, and the cookie `language` holds the choice of the user. Names of pages are in `pages`, and texts that two parts use are in `shared`. A test fails when a language has no such text or when a text has two names.
- The source of each page contains all texts of these files. Thus the texts of the admin area go to `src/locales/admin`, and only the admin layout loads them.
- The terms, privacy, cookies, copyright and publisher notices are in `src/locales/legal`. If the app starts to use other personal data, another cookie or another service, change the notice in the same pull request, together with its date.
- `src/proxy.ts` gives each page a strict content policy. A script, a picture or a sound from a new place needs a change there.
- A package that adds a style tag gets the nonce from `useNonce()` in `src/components/nonce.tsx`. Sonner cannot use a nonce, thus the policy permits the hash of its style. A test fails when a new version of Sonner has a different style.
- `generated-files.mjs` names the generated files. Only these files can contain comments, and `tests/unit/comments.test.ts` checks all others.
- There is no design system package. `src/app/globals.css` holds the colours, sizes and motion curves as CSS variables. Each component has one CSS module.
- Share a look with `composes`, for example from `card.module.css` or `field.module.css`. Do not set a property of the shared class again, because the order of the styles can be different in production.
- A class that uses `composes` with a file loses that look when a second class of the same file composes it. Put the second class into its own file, for example `entries.module.css`.
- `src/components/page-frame.module.css` decides which bars and menus a phone shows. A part that is only for phones goes into its `phoneOnly` area. `Menu` is a drawer on a phone and a popup on a wide screen.
- A browser function that can fail has one file that gives each problem a name, for example `src/features/moods/open-camera.ts`. It sends an unknown error to `reportError`, and the user sees a general message.

| Need | Use |
| --- | --- |
| Button, field, slider, choice | Native HTML and the parts in `src/components` |
| Dialog, menu, popover, select, tooltip, drawer | Base UI |
| Icon | Heroicons, outline. The open page in the menu has the solid icon |
| Short message at the edge of the page | Sonner |
| Layout animation, exit animation, gesture | Motion |
| Drag to change the order | dnd kit |
| Long list | Virtuoso |
| Number that changes | NumberFlow |
| Chart in the admin area | Recharts |
| All other things | Native HTML and CSS |

## A new page

1. Add the name to `pages` and the texts under the name of the feature, in both languages.
2. Put the parts in `src/features/<name>`.
3. Make `src/app/(main)/<name>/page.tsx`. It only puts the parts together.
4. Add one line to `src/features/navigation/pages.ts` if the page is in the menu.
5. Add the address to `tests/browser/visitors.ts`. This is the only list of addresses. It groups them by visitor, and `storageState` holds the cookies of that visitor.

## Design

- Use the shared frame, backdrop and page gutters. Align the first cover of each shelf with its title. Keep global search in the top bar and put selection filters inside Explore.
- The look comes from the design of Karya. Use the colours in `src/app/globals.css` and the parts in `src/components`. Write normal CSS in CSS modules.
- A mood bar has a label and one word, for example "Valence" and "Cheerful". The colour of the word goes from red to green. The bar fills from the middle.
- The mood page and the page for new songs show one step at a time in a `StepCard`. A finished step leaves the page, and each step has one blue button. `StepPlace` brings the next step into view and tells a screen reader about it. All other settings are in `OptionsPanel`, which is a drawer on a phone.
- The photo of a room stays visible in the open page until the person plans songs, shows another room or leaves the page. Only the memory of the browser holds it.
- On a phone, bottom tabs replace the menu.
- `components/cover-art` draws each song from its public id, genre and mood. A playlist uses the same covers as its visible tracks. The landing hero uses three wave panels.

## Player

- Zustand holds the state of the player.
- The player loads the next song early.
- Two audio elements and the Web Audio clock make the fade, so that a hidden tab does not break it.
- A part that a person can drag imports from `motion/react-sync`. `motion/react` loads the code of a drag later and loses an early swipe.

## Words on the page

Speak about music, rooms and people. Never speak about the system.

| Do not show | Show |
| --- | --- |
| "Prompt" | "Describe the music" |
| "Valence · 0.68" | "Valence" and "Cheerful" |
| "Your job is queued" | "Your song is next" |
| "Generating audio, step 3 of 8" | "Making your song" and a progress bar |
| "Error 500", "Request timed out" | "Something went wrong. Try again." |
| "Daily generation limit reached" | "You made all your songs for today. New songs tomorrow." |

- Do not use these words outside the admin area: names of models, companies, packages and services; LLM, model, prompt, token, seed, inference, job, worker, server, API, GPU, database, cache, timeout, storage.
- Use no dash and no arrow in a text. Write two sentences.
- A unit test checks the text files for dashes, arrows, decimal numbers and technical words.
- "AI" is permitted. Do not say which AI.
- "Queue" is permitted only for the list of next songs.
- The rule also applies to alt text, page titles, page source, API answers, response headers, download names, console messages and source maps.
- Exception: the privacy page names each company that receives personal data.
- `tests/browser/chromium-leaks.spec.ts` opens all pages outside the admin area, reads their API answers and searches for these words.

## Animation

- The layout of `(main)` moves the parts of a page in one time. `Rows` does it for a list and `QueryContent` fades from the loading shapes to the content. `SoftChange` fades between the named states of one place. Do not add a second entrance.
- First ask if it must move. Name the purpose: feedback, place, state or a smooth change. If there is no purpose, do not animate.
- Keep keyboard focus, playback, seeking and volume immediate. A play symbol may morph to show the new state.
- Prefer `transform` and `opacity`. Limit shape changes to small icons and the theme reveal. Never use `transition: all`.
- Enter and leave with `cubic-bezier(0.23, 1, 0.32, 1)`. Move on the screen with `cubic-bezier(0.77, 0, 0.175, 1)`. Open a drawer with `cubic-bezier(0.32, 0.72, 0, 1)`. Never use `ease-in`.
- Press: 100 to 160 ms. Tooltip: 125 to 200 ms. Menu: 150 to 250 ms. Dialog and drawer: 200 to 500 ms. All other UI: less than 300 ms.
- A menu grows from its button. Start from a scale of 0.95, never from 0.
- The user can stop or reverse each animation at any time. A click never waits for an animation.
- With `prefers-reduced-motion`, keep the fade and remove the movement.
- Put hover effects inside `@media (hover: hover) and (pointer: fine)`.
- Reserve decorative bursts for a deliberate selection or like. Keep them out of the keyboard focus order.

## Responsive layout

- Each page works from 320 to 2560 pixels, in portrait and landscape, with a mouse, a finger and a keyboard.
- No page scrolls to the side. No text or button is cut or covered.
- Below 768 pixels: bottom tabs, mini player, full-screen player, lists in place of tables, drawers in place of menus.
- From 768 pixels: small sidebar. From 1024 pixels: full sidebar. From 1100 pixels: Now Playing panel.
- Use container queries in the main area, because the sidebar and the panel change its width.
- Touch targets are 44 by 44 pixels or larger. Inputs use 16 pixels or more, so that iOS does not zoom.
- Use `dvh` for full height and `env(safe-area-inset-*)` for the edges of the phone.
- Long titles end with an ellipsis. The full title is on the song page.
- Pictures have a fixed ratio, so that the page does not jump.

## Browser tests

Each page is in `tests/browser/visitors.ts`. `layout-pages.spec.ts` tests all of them, and `chromium-leaks.spec.ts` tests the pages outside the admin area.

| Browser | Sizes in `tests/browser/sizes.ts` |
| --- | --- |
| Chromium | 320×568, 375×812, 430×932, 844×390, 768×1024, 1024×768, 1440×900, 1920×1080 |
| Firefox and WebKit | 375×812, 1440×900 |

The name of a test file decides where it runs:

| File | Runs |
| --- | --- |
| `layout-*.spec.ts` | One time in each browser. The test opens the page one time and changes the size itself, with `layoutSizes` |
| `camera*.spec.ts` | One time in Chromium with a false camera |
| `chromium*.spec.ts` | In Chromium at 375×812 and 1440×900 |
| `desktop*.spec.ts` and `chromium-desktop*.spec.ts` | Only at 1440×900 |
| `people.setup.ts` | One time before all others. It signs in the people of `people.ts` |
| All other files | In Chromium at 375×812 and 1440×900, in Firefox at 1440×900 and in WebKit at 375×812 |

- `layout-pages.spec.ts` opens each address one time in each browser. At each size it looks for a scroll to the side. In Chromium it also runs axe at 375×812 and 1440×900, in light and dark. The colours change no size, so do not open a page again for them.
- `scripts/check.sh browser` starts the real API and the real worker with the sample services and the sample data of `apps/api/tests/browser`. A login counts for the limit of 10 in 15 minutes, so take the saved state of a person with `stateOf`.
- Think of the worst case: long Turkish titles, one-letter names and large numbers. The sample data has them.
- Before a check of the colours, wait for the end of the fade with `expectAccessWhenStill` from `tests/browser/access.ts`.
- Run the tests with `scripts/check.sh browser`, so that each computer uses the same browsers.
- Open each new or changed page and look at it. A green test does not show that a page looks good.
- Safari on an iPhone and Chrome on an Android phone need a check by a person. Ask for it. Do not say that you did it.

## Accessibility and speed

- WCAG 2.2 AA: all controls have a name, work with the keyboard and show the focus.
- The landing page has a Lighthouse score of 90 or more on a phone.
- LCP is less than 2.5 seconds, INP is less than 200 ms and CLS is less than 0.1.

## Not built yet

- The player keeps the last 10 songs in memory and repeats them when the connection stops.
- Festive themes: they change only colours, small pictures, the landing page and one playlist. They start and stop by date in Istanbul time.
- Screenshot tests: one picture of each page and each state, with fixed data and a fixed clock.
