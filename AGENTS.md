# Agent instructions

This app makes and plays music that fits a room. A user takes a photo. The app finds the mood, makes songs for it and plays them in a player with a Spotify layout. The users are venues and homes in Türkiye. It is a free student research project (CENG 407/408, Çankaya University).

Read the file for your part before you work:

| File | Content |
| --- | --- |
| `apps/web/AGENTS.md` | Pages, words, animation, responsive layout, browser tests |
| `apps/api/AGENTS.md` | API, sign-in, security, data, behaviour, background work, models |

## Rules that you never break

1. **Write no comments.** This applies to code, tests, styles, SQL and config. It includes docstrings, TODO notes, section titles, commented-out code and lint suppressions. A comment such as "this is safe" is not proof. If code is not clear, change the names or the structure. If you want to say that code works, write a test. If a decision needs a reason, write it in the pull request. Only generated files can contain comments. The checks refuse all others.
2. **Show no technical details to users.** Outside the admin area, nothing tells how the product works inside. This applies to pages, messages, API answers, headers, file names and page source. `apps/web/AGENTS.md` has the word list and the exception.
3. **Do not write an API from memory.** Read the documentation of the installed version first. Your training data is older than these packages.
4. **Give proof.** Say that something works only after you ran it and saw the result. Put the command and the result in the pull request. Say what you did not test.
5. **Finish the work.** No stubs, no placeholder text, no fake data in product code, no disabled tests, no skipped checks.
6. **Check access on the server for each request.** A hidden button is not protection.
7. **Never save a photo of a room.** It stays in memory and out of files, logs, tests and the database. Keep secrets out of the repository and the logs.
8. **Never send an artist name to a model.** Artist names are only a choice on the onboarding page. The app changes them to style words.
9. **Keep old things out.** Delete code, files, packages and text that have no use. Do not write about removed things.
10. **Do not guess.** If the code and the documentation do not give the answer, ask the operator. Ask before you add a package or a top-level folder.

## One correct way

Many features will build on this code. Write each part so that it can only work correctly.

- **One place.** Write each type, limit, list, text, style and rule one time. All other code reads it. Search before you write. On the second use, move the code to a shared place in the same pull request.
- **Check at the edge.** Data comes in from a request, a file, the browser or another service. Check it there one time and change it to a strict type. The code behind the edge trusts the type.
- **No wrong state.** Use one state with named cases in place of several flags. Let the types and the database refuse what must never exist.
- **Each case by name.** Handle each case of a state. A new case then stops the checks until all places know it.
- **No hidden failure.** Catch only an error that you can name, and tell the user what to do. Report all other errors. A button that does nothing, a false "nothing found" and a default value for data that must exist are hidden failures.
- **Repair the cause.** Change the part that is wrong and all code that uses it. A second check, a delay, a flag or a special case for one caller is a patch.
- **Add a feature as a new folder.** If a feature needs changes in many other parts, repair the structure first, in its own pull request.

## Versions

Use these versions or newer. The lockfiles pin the exact versions.

| Part | Versions |
| --- | --- |
| Web | Node.js 26, Next.js 16.5, React 19.3, TypeScript 5.9, CSS Modules |
| Web packages | Heroicons 2.2, Base UI 1.10, Motion 15, Sonner 2, `@dnd-kit/dom` and `@dnd-kit/react` 0.5, Virtuoso 4.18, Zustand 5.1, TanStack Query 5.108, openapi-fetch 0.17, openapi-react-query 0.5, next-intl 4.17, NumberFlow 0.6, Recharts 3.11, clsx 2.1 |
| Web tools | ESLint 9.39, ESLint Stylistic 6.1, Prettier 3.10, Vitest 5.1, Playwright 1.66, axe 4.14, openapi-typescript 7.13 |
| API | Python 3.14, FastAPI 0.168, Pydantic 2.14, SQLAlchemy 2.1, Alembic 1.20, psycopg 3.3, Procrastinate 3.12, argon2-cffi 25.1, cryptography 51, Pillow 13, httpx2 2.18, openai 3.76, anthropic 2.25, boto3 1.45, Uvicorn 0.58 |
| API tools | uv 0.13, Ruff 0.17, mypy 2.5, pytest 9.2 |
| Data | PostgreSQL 18.7, SeaweedFS 4.59 |
| Operation | Docker Compose, Mailpit 1.35, Caddy 2.11 |

Two tools stay on an older major version. `openapi-typescript` accepts only TypeScript 5. Three plugins of `eslint-config-next` do not accept ESLint 10. Update both when this changes.

## Layout

```text
.
├── apps/
│   ├── api/
│   │   ├── app/
│   │   │   ├── admin/            settings, invitations, accounts, dashboard, audit log
│   │   │   ├── auth/             sign-up, login, devices, email links
│   │   │   ├── clients/          language model, music, mail, storage
│   │   │   ├── core/             access, database, errors, limits, logs, photos, queue, security
│   │   │   ├── document/         document of the API for the team
│   │   │   ├── locales/          tr.json, en.json for errors, emails and names of genres
│   │   │   ├── moods/            photo, words, saved moods, automatic mode
│   │   │   ├── notifications/    messages for a person
│   │   │   ├── plans/            five planned songs for one mood
│   │   │   ├── player/           plays, listening history
│   │   │   ├── playlists/        playlists, their songs, saves, copies
│   │   │   ├── reports/          reports and decisions
│   │   │   ├── search/           search, Explore
│   │   │   ├── songs/            new songs, limits, likes, audio, downloads
│   │   │   ├── suggestions/      similar songs, closest songs, Home
│   │   │   ├── users/            onboarding, styles, profiles, followers, settings
│   │   │   ├── development.py    starts the API with its document
│   │   │   ├── main.py           starts the API
│   │   │   └── worker.py         starts the workers
│   │   ├── migrations/           database changes
│   │   └── tests/                same folders as app/
│   └── web/
│       ├── public/               icons and pictures
│       ├── src/
│       │   ├── app/
│       │   │   ├── (auth)/       login, sign-up, onboarding
│       │   │   ├── (landing)/    landing page, legal pages
│       │   │   ├── (main)/       all pages with the sidebar and the player
│       │   │   └── [door]/       admin panel at a random address
│       │   ├── components/       parts that two or more features use
│       │   ├── features/         one folder for each part of the app
│       │   ├── lib/              API client, generated types, player, formats
│       │   └── locales/          tr.json, en.json, texts of the admin area and the legal pages
│       └── tests/
│           ├── browser/          the app in a real browser
│           └── unit/             single functions and components
├── docs/                         reports of the team
├── scripts/                      secrets, first admin, types, checks
├── AGENTS.md
├── Caddyfile                     the one address of the web app and the API
├── README.md
├── compose.check.yaml            checks: all data in memory
├── compose.domain.yaml           a real domain with HTTPS
├── compose.override.yaml         development: live reload and a local mailbox
└── compose.yaml                  all services, as users get them
```

- Make a folder when it gets its first real file. Never add a blank file, also no `__init__.py`.
- A part that is in the API and in the web app has the same folder name in both.
- Imports go one way, and the checks refuse all others. In the web app, `app` uses `features`, `features` use `components`, and `components` use `lib`. In the API, a part uses `core`, `clients` and other parts, but never the `router` or the `tasks` of another part.
- A web feature never imports another feature. What two features need goes to `components` if the user sees it, and to `lib` if not.
- The web app talks to the API only over HTTP. The TypeScript types come from the API schema. Do not write them by hand.
- There is no `.env` file. `scripts/create-secrets.sh` makes the secrets for the database, the storage and the encryption in `secrets/`, which is not in Git. An admin enters all other settings and keys in the app.
- `docs/` has only the reports of the team. If a report is different from the `AGENTS.md` files, do not follow the report.

## Commands

| Work | Command |
| --- | --- |
| Make the secrets, one time | `scripts/create-secrets.sh` |
| Make a link for the first admin | `scripts/create-admin.sh you@example.com` |
| Start with live reload | `docker compose up --build --watch` |
| Start as users get it | `docker compose --file compose.yaml up --build` |
| Start with a real domain | `DOMAIN=music.example.com docker compose --file compose.yaml --file compose.domain.yaml up --build` |
| Make the TypeScript types after a change of a route | `scripts/create-types.sh` |
| Run all checks | `scripts/check.sh` |
| Run the checks of one part | `scripts/check.sh web`, `scripts/check.sh api` or `scripts/check.sh browser` |
| Repair the format | `npm run format` in `apps/web`, `uv run ruff format` in `apps/api` |

The checks keep their images, so that the next run is fast. They remove their containers and data. Do not run the checks two times at the same moment on one computer, because both runs use the same images.

The app is on `http://localhost:3000` and the mailbox is on `http://localhost:8025`. If port 3000 is in use, put `WEB_PORT=3001` before the command.

## How to do a task

1. Read the code that the task touches.
2. Create a branch from an up-to-date `main`.
3. Write the test first for access, limits, budget and job states.
4. Do the API first. Then run `scripts/create-types.sh` and do the web.
5. Run `scripts/check.sh`. It looks for comments and secrets and runs lint, types, tests, the build and the browser tests. While you work, run only the part that you change.
6. Use the feature in a real browser at 375 and 1440 pixels. Look at each new or changed page.
7. Read your own change one time. Remove comments, technical words, unused code and guesses.
8. Open a pull request.

## Code style

- Put one blank line between the steps of a function, between JSX elements and between groups of fields.
- Use full, common words for folders, files and code. Give each function one task and each file one component.
- Use a maximum of 20 statements in a Python function and 150 lines in a web file.
- Use strict types. Do not use `any` or a cast to hide an error.

```python
def read_words(
    session: Session, user: User, connect: Connect[LanguageModel], words: MoodWords
) -> SavedMood:
    language_model = prepare_reader(session, user, WORDS_OF_A_PERSON, connect)

    mood = find_mood_of_words(RecordedWordsReader(language_model, user), words, user.language)

    return save_mood(session, user, MoodSource.WORDS, mood)
```

```tsx
export function MoodBars({ mood }: { mood: Mood }) {
  return (
    <dl className={styles.bars}>
      {useMoodWords(mood).map(({ axis, level, label, word }) => (
        <div key={axis} className={styles.row}>
          <dt>{label}</dt>

          <dd className={levels[level]}>{word}</dd>

          <span className={styles.track} aria-hidden="true">
            <span style={{ transform: `scaleX(${mood[axis]})` }} />
          </span>
        </div>
      ))}
    </dl>
  )
}
```

## Git

- `main` is always ready to release. Never push to it. Work on short branches: `feat/web-player`, `fix/api-login`, `docs/…`, `chore/…`, `refactor/…`, `test/…`.
- Use Conventional Commits: `feat(api): add password reset`. One commit is one step that passes the tests.
- Open small pull requests against `main`. Each one needs a full pass of `scripts/check.sh` and the approval of a team member. Use squash merge.
- There is no CI on GitHub. Do not add workflows. Put the result of `scripts/check.sh` in the pull request.
- Commit with the identity of the human operator and the trailer `Agent-Role: coder`. Never add an AI name, a `Co-Authored-By` line or a "generated by" line.
- Get approval before you force-push, delete a remote branch or skip a hook.

## Not built yet

- Backup: a daily copy of the database and the storage. It never contains the encryption key, which needs its own copy in a different place.
