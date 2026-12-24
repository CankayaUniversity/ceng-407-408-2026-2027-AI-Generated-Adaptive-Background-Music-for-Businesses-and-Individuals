# API instructions

Read `/AGENTS.md` first. This folder holds one FastAPI service and its workers. They use Python 3.14.

## Structure

- Each part has one folder in `app/` with `router.py`, `schemas.py`, `models.py`, `service.py` and, if it has background work, `tasks.py`.
- The router checks the access and calls one service function. The service holds the rules. Only `clients/` talks to other systems.
- The `router` and the `tasks` of a part are private. `core` uses only `core`, and `clients` use only `core`. `tests/test_structure.py` checks this.
- A new part is a new folder, one line in `main.py` for its router and a folder in `tests/`. The worker finds each `tasks.py` and Alembic finds each `models.py`.
- The `service.py` and the `tasks.py` of a part need each other. Import the module and not its functions: `from app.songs import tasks` and `from app.songs import service`.
- Each router has its full address, for example `APIRouter(prefix="/api/songs")`. The logs show this address.
- The code is synchronous. Only the photo reader, the layers and answers that the server calls itself and the tasks that use functions of Procrastinate are asynchronous.
- Alembic makes each database change. A migration that is on `main` never changes. This command makes a new file:

```bash
docker compose run --build --rm --user "$(id -u)" --volume ./apps/api/migrations:/api/migrations api alembic revision --autogenerate --head app@head --message "add users"
```

## Routes

- Each route has one access rule: `public`, `signed_in`, `owner`, `moderator` or `admin`. It is the first dependency of the route, for example `Depends(public(LIMIT))`. A test fails when a route has none. A `public` route needs a `Limit`.
- Each query starts from the rows that the user can see. All other ids return 404.
- Use separate answer schemas for users and for admins. A user schema never has a provider, a model, a prompt, a seed, a cost, a storage key or a row number.
- Show only random public ids.
- Schemas reject unknown fields and limit the length of each text.
- Errors have one shape: `{"code": "songs_used_up", "message": "..."}`. The message is ready for the user, in the language of the user. A new error is a subclass of `AppError` with a status, a code and a text in both files of `locales/`.
- A route sends a file only with `send_file`, after its access rule. The browser asks for each use, so a song that becomes private stops at once.
- Lists use a cursor and a maximum of 50 rows.
- The API schema and the documentation pages are off in production.

## Sign-in

- The session cookie is `HttpOnly`, `Secure` and `SameSite=Lax`. It lasts 30 days and renews with use. The database holds only the hash of its value.
- Argon2 makes the password hashes. A password has 10 characters or more and is not in the list of common passwords.
- Google sign-in uses Authlib with state, nonce and PKCE. Connect a Google account to an existing account only when Google says that the email is verified.
- Email links work one time. A verification link lasts 24 hours. A reset link lasts 30 minutes.
- Login, sign-up and reset give the same answer for a known and an unknown email.
- A new password signs out all other devices.
- Ask for the password again before a change of email or password, a data export and the deletion of the account.
- A ban works on the next request.

## Security

- Each request that changes data must come from the origin of the app.
- Limit the attempts by account and by address. Login: 10 in 15 minutes. Sign-up: 5 in 1 hour. Email links: 3 in 1 hour. Photos: 4 in 1 minute. Search: 60 in 1 minute.
- The photo is the raw request body with a maximum of 10 MB. Read it into memory. Do not use a form, because the framework writes form files larger than 1 MB to disk.
- Pillow opens each picture with a limit of 50 million pixels, makes a new file and removes the metadata.
- Text from users, photos and models is data and never an instruction. The language model has no tools. Its answer must fit a schema with length limits. Never show it as HTML.
- Never load an address that a user gives.
- Logs have a request id. They never have passwords, cookies, email addresses, photos, lyrics or keys. A log line is a fixed text, and its values go to `details`. An error shows only its type and its place, because its text can contain data of a user.
- Responses have a content security policy, HSTS, `nosniff`, a referrer policy and camera access only for this site.
- The audit log accepts only new rows. A database trigger stops changes.
- The database and the storage each have a private network. The web app cannot reach them. Only the API and the workers can reach the storage, because it has ports that need no key.
- Without Caddy, the API sees the address of the web app for each visitor. Caddy sends `/api` directly to the API, with the real address. Set `FORWARDED_ALLOW_IPS` only then, because Next.js also passes on a false address from a visitor.
- `scripts/check.sh` must check the packages for known problems and the repository for secrets.

## Secrets

- `scripts/create-secrets.sh` makes three files in `secrets/`: the database password, the storage users and the encryption keys. Docker gives each service only the files that it needs.
- No secret is in Git, an image, a log or an environment variable.
- All other keys and passwords are in the database: music and AI services, mail and Google sign-in. `MultiFernet` encrypts them.
- An admin can write a key but never read it. The page shows the last four characters. The audit log saves who changed it, without the value.
- To change the encryption key, add a new first line to `secrets/encryption_keys`. Run `docker compose --file compose.yaml restart api worker`. The nightly task then encrypts all saved keys again. After that night, an admin removes the old line and runs the command again.
- The database backup never contains the encryption key. Keep a copy of the key in a different place.

## Data

| Table | Main content |
| --- | --- |
| `users` | public id, username, email, password hash, role, label, venue type, language, picture, bio, block reason |
| `google_accounts`, `sessions`, `email_links` | sign-in data. Tokens are saved only as a hash |
| `styles`, `user_styles` | artists and genres with their style words, and the choice of each user |
| `moods` | user, source, summary, tags, activity, valence, texture, energy |
| `songs` | public id, user, mood, title, state, visibility, music service, wishes, lyrics with times, parent song, files, length, loudness, cover |
| `playlists` | public id, user, title, description, visibility, share id, folder, cover, kind, venue type, first playlist |
| `playlist_songs`, `folders` | order of the songs, folders of the user |
| `likes`, `plays`, `follows`, `playlist_follows`, `blocks` | actions of the users |
| `work` | each AI request: kind, provider, model, start, end, cost, result, error |
| `notifications`, `reports` | messages and moderation |
| `providers`, `site_settings`, `announcements`, `featured`, `themes` | choices of the admin |
| `saved_keys` | keys and passwords of other services, encrypted, with the last four characters |
| `attempts` | counters of the limits. The visitor is saved only as a hash |
| `audit_log` | each admin action. New rows only |

- The base class in `core/database.py` names each constraint, keeps the time zone and saves an `Enum` as text. Thus a model needs only `Mapped[datetime]` or `Mapped[State]`.
- One account is one venue.
- `work` feeds the dashboard, the job monitor, the budget and the comparison of local and external AI.
- The database checks that each score is from −1 to 1.
- There is no table and no column for a photo of a room.

## Mood

The language model returns a summary, an activity level (`quiet`, `moderate`, `busy`), tags and three scores. The page shows words, not numbers.

| Score | Valence | Texture | Energy |
| --- | --- | --- | --- |
| −1.0 to −0.6 | Sad | Acoustic | Calm |
| −0.5 to −0.3 | Thoughtful | Mostly acoustic | Relaxed |
| −0.2 to 0.2 | Neutral | Mixed | Balanced |
| 0.3 to 0.5 | Cheerful | Mostly electronic | Lively |
| 0.6 to 1.0 | Joyful | Electronic | Energetic |

- Valence sets the key and the harmony. Energy sets the tempo and the rhythm. Texture sets the instruments.
- The closest songs have the smallest distance between the scores.

Automatic mode. A number with a star (\*) is a start value, and the tests set the final value.

- The first photo sets the activity level. Three\* equal results in sequence that are different confirm a change. A result at the old level starts the count again. A failed analysis does not count.
- After a change, the player selects the closest saved songs for the next places.
- If fewer than 10\* songs are within a distance of 0.5\*, the app also makes one new song.
- A manual choice stops automatic mode until the user starts it again.

## Songs

```text
waiting → working → ready
waiting → canceled
working → canceled, failed, needs review
```

The app has one music interface. `app/clients/music/` has one client for each music service, and the admin selects the service. The demo uses ElevenLabs, so write that client first.

| Action | ElevenLabs (demo) | ACE Music (local) | Google Lyria |
| --- | --- | --- | --- |
| Make a song | `POST /v1/music/detailed` with `store_for_inpainting` | `POST /api/sessions` | `POST /v1beta/interactions` with `background` |
| Progress | State only | `GET /api/sessions/{id}/events?progress=1` | `GET /v1beta/interactions/{id}`, state only |
| Cancel | Drop the result. The song still costs money | `POST /api/sessions/{id}/stop` | `POST /v1beta/interactions/{id}/cancel` |
| Regenerate | Same request | Same request, new seed | Same request. Each result is different |
| Extend | Same path, a plan with the stored song and a new part | `POST /api/sessions/{id}/retake` with the seconds to keep | New request with `previous_interaction_id` |
| Variation | Same path, a plan with `conditioning_ref` to the stored song | `POST /api/sessions/{id}/retake` with `rerender` and a new seed | New request with `previous_interaction_id` |
| Lyric times | `with_timestamps` | Separate the voice, then `POST /api/sessions/{id}/stems/vocals/lyrics` | Send the song to ACE Music with `POST /api/library/upload` |
| Price | $0.15 for each minute | None | $0.10 for each request |

- Each client says which actions it has, its shortest and longest song and its price. The pages show only these actions and never name the service.
- An action on a song goes to the service that made it. Google keeps a song for 55 days. After that, hide Extend and Variation for it.
- A new music service is one new client. The pages do not change.
- The ElevenLabs guide permits Extend and Variation, but its skill says that they are only for enterprise customers. Test both with the real key. If they fail, hide them.
- ElevenLabs makes two songs at the same time on the plans up to Pro. The admin enters this number.
- A lossless WAV needs the ElevenLabs Pro plan or a larger plan. On a smaller plan, offer only the MP3.
- When a service gives no progress, show the usual time of the last songs.
- A test must show that Extend in ACE Music can make a longer song.
- ACE Music gives `/flac` for the master, `/mp3` for the player and `/wav` for the download.
- ACE Music makes covers with `POST /api/sessions/{id}/pictures`, but only in the session of a song. Keep one song there for all other covers.
- A user can have three\* songs in line and make 10\* songs each day.
- Before the work starts, the language model checks the text and the lyrics. A list of artist names is a second check.
- `needs review` means that the result of a paid request is not known. ElevenLabs cannot give a result again. Google can, so save the interaction id immediately.

## Visibility

| Setting | Who can listen |
| --- | --- |
| Private | The owner |
| Unlisted | Each person with the link. It never appears in search, profiles or sitemaps |
| Public | All people. Other users can fork it |

- When a user publishes a playlist, the app asks to publish its private songs too.
- Only the maker of a song can download it.
- A fork is a new playlist with the same songs. It shows the first maker.

## Background work

- A photo gets a direct answer, because it must not be saved. The route stops after 25 seconds, because Next.js stops a request after 30 seconds. All other AI work goes through the queue.
- Procrastinate has four queues: `text`, `music`, `mail` and `care`. One worker does all of them. A local music service needs a second worker for `music`. Each GPU does one task at a time.
- Save the data and add the task in the same transaction, with `add_task`. The tables of the app hold the state. The queue only starts the work. Thus a task gets only ids.
- A task can run two times without harm. It reads the state first. After a crash, the queue starts a lost task again. A task runs three times maximum.
- The browser sends a request id. The same id returns the same song and uses no new song from the limit.
- Try again only when the provider did not start the work. If the result of a paid request is not known, set the state to `needs_review`. A second request can be a second charge.
- Delete files with a task, so that the file and the row go together.
- Workers get 10 minutes to stop.

## Models

| Work | Local | External |
| --- | --- | --- |
| Photo to mood | Qwen4-35B-A3B | OpenAI format |
| Titles, lyrics, style words, playlists, text check | Qwen4-35B-A3B | OpenAI format |
| Music | ACE Music v1 Flash | ElevenLabs for the demo, Google Lyria |
| Covers | FLUX.2 klein 4B | OpenAI image format |
| Lyric times | Qwen3-ASR in ACE Music | ElevenLabs word times |

- Each kind of work has one interface, one client for each service and one sample client. The admin page selects the service.
- The admin enters the address, the key and the model of each external provider. The code has no default for them. ElevenLabs always needs a model, because its own default stops on 31 January 2027.
- Tests use only the sample clients. A test never uses a GPU or a paid provider. Ask the operator before you make a real song, because it costs money.
- The app stops at the monthly budget from the first paid song.
- Qwen4-35B-A3B uses the RTX 2000 Ada (16 GB) and a part of the main memory. ACE Music uses the RTX 4000 Ada (20 GB).
- ACE Music has no login and answers only on its own computer. Its worker shares its network. No other service can reach it. Never publish its port.
- Read the free GPU memory before each task. Other programs use the same cards.
- Read the documentation before you write a client: [ACE Music](https://github.com/ACE-Music/ACE-Music-V1-Flash/blob/main/docs/API.md), [Google Lyria](https://ai.google.dev/gemini-api/docs/music-generation), [ElevenLabs](https://elevenlabs.io/docs/api-reference/music/compose-detailed-stream) and [Qwen](https://huggingface.co/Qwen/Qwen4-35B-A3B).

Language models:

- One client with the `openai` package talks to all language models: the local Qwen in llama.cpp, DeepSeek and each other service in OpenAI format.
- Photos and text can have different models. For example, `deepseek-flash` reads pictures, but `deepseek-v4-pro` does not.
- Turn off the thinking mode for photos. The target is an answer in less than 10 seconds.
- Each service turns off thinking in its own way. Thus the admin can add extra request fields, for example `{"thinking": {"type": "disabled"}}` for DeepSeek.
- Ask for JSON with `json_object` and show an example in the request, because DeepSeek does not accept `json_schema`.
- Check each answer with Pydantic. If it is blank or wrong, ask one more time.
- The test button sends a text and a picture. Permit a model for photos only after it reads the picture correctly.
- DeepSeek describes its format in its [API documentation](https://api-docs.deepseek.com).

Licence rules:

- The demo is closed: only invited people can sign up. Section 4.3 of the [ElevenLabs Music Terms](https://elevenlabs.io/music-terms) forbids an app that gives its music models to other people without a written permission.
- Before the sign-up opens to everyone, select another music service or get that permission. Then replace the ElevenLabs songs in public playlists, because section 4.2 forbids a music library for other people.
- [ElevenLabs](https://elevenlabs.io/use-policy) and [Google](https://ai.google.dev/gemini-api/terms) do not permit an app for users below 18 years. Thus each sign-up asks for the age.
- Each page and each file says that the song is AI-generated. The download of a Lyria song is the original file, because Google asks to keep its origin data.
- The code of ACE Music v1 Flash has an Apache-2.0 licence. The weights have [their own licence](https://huggingface.co/ACE-Music/ACE-Music-V1-Flash/blob/main/LICENSE). Section 4.3(c) permits a free research or demonstration service.
- Thus the app has no payments and no advertisements. The landing page says that it is a free student research project. With ACE Music, the "ACE Music" link, the use policy in the terms and the report button always work.
- If one of these conditions changes, use ACE-Step 1.5 (MIT licence) in the same local service. It has no retake, so Extend and Variation need a new solution there.
- With an external provider for photos, the photo goes to another company. The privacy page names it, and the user agrees first.
- Use a cover model only if its licence is Apache-2.0 or MIT. FLUX.2 klein 9B does not qualify.

## Tests

- For each route: user B cannot read or change the data of user A, and each role can do only its own work.
- For limits: two requests at the same time with one song left make one song.
- For photos: after a success, an error and a stop, there is no copy in files, logs, storage or the database.
- For music services: the same tests run for each client, with saved answers of the service.
- For automatic mode: quiet, quiet, busy, quiet makes no change. Quiet, busy, busy, busy makes one change.
- For workers: a stop in the middle of a task makes no second song and no second charge.
- Use a real PostgreSQL database in tests. Do not replace it with a fake.
- The tests empty the tables. Run them only with `scripts/check.sh api`, because it has its own database.
