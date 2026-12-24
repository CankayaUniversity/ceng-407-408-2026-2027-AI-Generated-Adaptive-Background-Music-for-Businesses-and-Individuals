# Web instructions

Read `/AGENTS.md` first. Next.js changed after your training. Before you write code, search `node_modules/next/dist/docs/llms.txt` in this folder and read the page for your topic. If `node_modules` is missing, run `npm ci`.

## Pages and data

- `(landing)`, `(auth)`, `(main)` and `admin` each have one layout. Each page with the sidebar and the player is in `(main)`, so that the music continues when the page changes.
- Landing, legal, song, playlist and profile pages are public. They are Server Components with a title, a description and a share image. Song, playlist and profile pages are in `(main)`, because a visitor can play music there.
- Each other page checks the session on the server. A check in the layout is not sufficient, because a layout does not run again when the page changes.
- Signed-in pages load data in the browser with TanStack Query and the typed client in `src/lib/api`. `scripts/create-types.sh` makes the types there from the API. The browser asks for the progress of a song each 2 seconds.
- Add `'use client'` only to the component that needs it.
- All text is in `src/locales/tr.json` and `src/locales/en.json`. Turkish is the default, and the cookie `language` holds the choice of the user. Names of pages are in `pages`, and texts that two parts use are in `shared`. A test fails when a language has no such text or when a text has two names.
- The source of each page contains all texts of these files. Thus the texts of the admin area go to `src/locales/admin`, and only the admin layout loads them.
- `src/proxy.ts` gives each page a strict content policy. A script, a picture or a sound from a new place needs a change there.
- Next.js cuts each request body for `/api` at 10 MB and does not tell the user. `experimental.proxyClientMaxBodySize` in `next.config.ts` changes this limit.
- There is no design system package. `src/app/globals.css` holds the colours, sizes and motion curves as CSS variables. Each component has one CSS module.
- Share a look with `composes`, for example from `card.module.css` or `field.module.css`. Do not set a property of the shared class again, because the order of the styles can be different in production.
- Only `src/app/(main)/layout.module.css` decides between phone and wide screen. A part that is only for phones goes into its `phoneOnly` area.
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
5. Add the address to `tests/browser/pages.spec.ts`.

## Design

- The look of the pages on `main` is final. Build new pages with the same parts, spacing, corners, icons and background.
- The look comes from the design of Karya. `docs/design` has a picture of each page: desktop at the left, phone at the right. `dark.webp` has the dark colours.
- Build a page from its picture. Use the colours in `src/app/globals.css` and the parts in `src/components`. Write normal CSS in CSS modules.
- Copy the layout and the behaviour. Do not copy the texts, the numbers, the lines below the labels, the sample names and the page "Plan & Usage".
- The source of the design is in Git, for example `git show e232911:apps/web/src/features/social/ProfileScreen.tsx`. It uses a design system and has comments, so write the code again.
- A mood bar has a label and one word, for example "Valence" and "Happy". The colour of the word goes from red to green. The bar fills from the middle.
- On a phone, bottom tabs replace the menu button of the design.
- A song without a picture shows the wave cover. Its colour comes from the mood.

## Player

- Zustand holds the state of the player.
- A saved song is always loaded as the next song. A new song takes its place when it is ready in time.
- Two audio elements and the Web Audio clock make the fade, so that a hidden tab does not break it.
- The player keeps the last 10 songs in memory and repeats them when the connection stops.
- Each song has a measured loudness. The player sets all songs to the same level.

## Words on the page

Speak about music, rooms and people. Never speak about the system.

| Do not show | Show |
| --- | --- |
| "Prompt" | "Describe the music" |
| "Valence · 0.68" and "Sad → Happy, now slightly happy" | "Valence" and "Happy" |
| "Your job is queued" | "Your song is next" |
| "Generating audio, step 3 of 8" | "Making your song" and a progress bar |
| "Error 500", "Request timed out" | "Something went wrong. Try again." |
| "Daily generation limit reached" | "You made all your songs for today. New songs tomorrow." |

- Do not use these words outside the admin area: names of models, companies, packages and services; LLM, model, prompt, token, seed, inference, job, worker, server, API, GPU, database, cache, timeout, storage.
- Use no dash and no arrow in a text. Write two sentences.
- A unit test checks the text files for dashes, arrows, decimal numbers and technical words.
- "AI" is permitted for a feature, for example "AI lyrics". Do not say which AI.
- "Queue" is permitted only for the list of next songs.
- "Google" is permitted only for the sign-in.
- The rule also applies to alt text, page titles, page source, API answers, response headers, download names, console messages and source maps.
- Exception 1: when ACE Music makes the songs, its licence requires a visible "ACE Music" link to `https://acemusic.ai` on each screen that makes or plays music. Put it in the sidebar, and on the phone in the create page and the full-screen player.
- Exception 2: the privacy page names each company that receives personal data.
- The leak test opens all pages and API answers and searches for these words.

## Animation

The skills in `.claude/skills` have the exact rules and recipes. Use the skill before you write the animation. If a skill cannot start, read its `SKILL.md`.

| Work | Skill |
| --- | --- |
| One new animation | `animate` |
| Several elements that move together, page entrance, view change | `choreograph` |
| Swipe, drag, sheet, change of order | `gestures` |
| Press, hover, focus, popover, small details | `emil-design-eng` |
| Messages with Sonner | `ask-sonner` |
| Phone behaviour | `mobile-native` |
| Lost frames | `animation-performance` |
| Before each pull request with UI | `interrupt-ui`, `fix-layout-shift`, `break-ui`, `review-animations` |
| Landing and public pages | `seo`, `core-web-vitals`, `accessibility` |

- First ask if it must move. Name the purpose: feedback, place, state or a smooth change. If there is no purpose, do not animate.
- No animation for keyboard actions and for actions that a user repeats all day: play, pause, next, seek and volume.
- Animate only `transform` and `opacity`. Never use `transition: all`.
- Enter and leave with `cubic-bezier(0.23, 1, 0.32, 1)`. Move on the screen with `cubic-bezier(0.77, 0, 0.175, 1)`. Open a drawer with `cubic-bezier(0.32, 0.72, 0, 1)`. Never use `ease-in`.
- Press: 100 to 160 ms. Tooltip: 125 to 200 ms. Menu: 150 to 250 ms. Dialog and drawer: 200 to 500 ms. All other UI: less than 300 ms.
- A menu grows from its button. Start from a scale of 0.95, never from 0.
- The user can stop or reverse each animation at any time. A click never waits for an animation.
- With `prefers-reduced-motion`, keep the fade and remove the movement.
- Put hover effects inside `@media (hover: hover) and (pointer: fine)`.
- Use special motion only for rare moments: the first song, the end of onboarding and the festive themes.

## Responsive layout

- Each page works from 320 to 2560 pixels, in portrait and landscape, with a mouse, a finger and a keyboard.
- No page scrolls to the side. No text or button is cut or covered.
- Below 768 pixels: bottom tabs, mini player, full-screen player, lists in place of tables, drawers in place of menus.
- From 768 pixels: small sidebar. From 1024 pixels: full sidebar. From 1280 pixels: Now Playing panel.
- Use container queries in the main area, because the sidebar and the panel change its width.
- Touch targets are 44 by 44 pixels or larger. Inputs use 16 pixels or more, so that iOS does not zoom.
- Use `dvh` for full height and `env(safe-area-inset-*)` for the edges of the phone.
- Long titles end with an ellipsis. The full title is on the song page.
- Pictures have a fixed ratio, so that the page does not jump.

## Visual tests

Each page and each state has a Playwright screenshot test in `tests/browser`. `scripts/check.sh` must fail when a page has none.

| Browser | Sizes |
| --- | --- |
| Chromium | 320×568, 375×812, 430×932, 844×390, 768×1024, 1024×768, 1440×900, 1920×1080 |
| Firefox and WebKit | 375×812, 1440×900 |

- States: full, empty, loading, error and worst case. Worst case means long Turkish titles, one-letter names, missing covers and large numbers.
- Use fixed data, a fixed clock and loaded fonts. Stop the animations. Run the tests in the Playwright container, so that each computer gives the same picture.
- Each test also checks: no scroll to the side, no covered button, no axe error, no technical word.
- Test each festive theme and the reduced motion setting on the main pages.
- Open each new or changed screenshot and look at it. A green test only shows that nothing changed. Write what you saw in the pull request.
- Never update a screenshot to make a test green before you know why it changed.
- Safari on an iPhone and Chrome on an Android phone need a check by a person. Ask for it. Do not say that you did it.

## Accessibility and speed

- WCAG 2.2 AA: all controls have a name, work with the keyboard and show the focus.
- The landing page has a Lighthouse score of 90 or more on a phone.
- LCP is less than 2.5 seconds, INP is less than 200 ms and CLS is less than 0.1.
