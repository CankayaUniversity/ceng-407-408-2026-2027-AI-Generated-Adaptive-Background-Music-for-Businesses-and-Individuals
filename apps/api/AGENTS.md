# API instructions

Read `/AGENTS.md` first. This folder holds one FastAPI service and its workers. They use Python 3.14.

## Structure

- Each part has one folder in `app/` with `router.py`, `schemas.py`, `models.py`, `service.py` and, if it has background work, `tasks.py`.
- The router checks the access and calls one service function. The service holds the rules. Only `clients/` talks to other systems.
- The `router` and the `tasks` of a part are private. `core` uses only `core`, and `clients` use only `core`. `tests/test_structure.py` checks this.
- A new part is a new folder, one line in `main.py` for its router and a folder in `tests/`. The worker finds each `tasks.py` and Alembic finds each `models.py`.
- When a file and the `tasks.py` of its part need each other, import the module and not its functions: `from app.auth import tasks` in `mails.py` and `from app.auth import mails` in `tasks.py`. `clients/files.py` does the same.
- Each router has its full address, for example `APIRouter(prefix="/api/songs")`. The logs show this address.
- The code is synchronous. Only the photo reader, the request to a language model, the layers and answers that the server calls itself and the tasks that use functions of Procrastinate are asynchronous.
- Alembic makes each database change. A migration that is on `main` never changes. This command makes a new file:

```bash
docker compose run --build --rm --user "$(id -u)" --volume ./apps/api/migrations:/api/migrations api alembic revision --autogenerate --head app@head --message "add users"
```

## Routes

- Each route has one access rule, and it is the first dependency of the route. A test fails when a route has none.
  - `public(limit)` in `core/access.py`: all people. `visitor(limit)` in `auth/access.py`: a user or nobody.
  - `signed_in`, `moderator` and `admin` in `auth/access.py`. An admin can do all that a moderator can do. The first parameter of the route takes the user, for example `user: SignedIn`.
- There is no rule for the owner of a row. A service starts each query from the rows that the user can see, for example with `select_listed_songs`, `find_visible_song` or `lock_own_song`. All other ids return 404.
- A route takes its connection with `session: DatabaseSession`. It is free again before the answer goes out, so a file that is sent holds no connection. End the transaction also before an upload, so that a slow storage holds no connection and no lock.
- `admin/door.py` tells the address of the admin area only to moderators and admins, and an admin can replace it. The address hides the pages, but it protects nothing. Each route still checks the role.
- Use separate answer schemas for users and for admins. A user schema never has a provider, a model, a prompt, a seed, a cost, a storage key or a row number.
- Show only random public ids.
- Schemas reject unknown fields and limit the length of each text.
- Errors have one shape: `{"code": "songs_used_up", "message": "..."}`. The message is ready for the user, in the language of the user. A new error is a subclass of `AppError` with a status, a code and a text in both files of `locales/`.
- A route sends a file only with `send_file`, after its access rule. The browser asks for each use, so a song that becomes private stops at once. Only the download of a song is different, because it gets a new tag with the title, the maker and the note about AI.
- Lists use a cursor and a maximum of 50 rows. `read_page` in `core/pages.py` makes both. The songs of a playlist come all in one answer, 200 at most, because the player needs all of them. The devices of a person and the open invitations are short lists and come in one answer too.
- `app/development.py` adds the document of the API at `/api/docs`, and only `compose.override.yaml` starts it. The groups, titles, access rules and error codes come from the code, so write none of them by hand. In production the document does not exist.

## Sign-in

- The session cookie is `HttpOnly`, `Secure` and `SameSite=Lax`. It lasts 30 days and renews with use. The database holds only the hash of its value.
- Argon2 makes the password hashes. A password has 10 characters or more and is not in the list of common passwords.
- Everyone signs up with a link from an email, so each account has a verified email. An admin sends an invitation, which can carry a role. When the sign-up is open, a visitor can ask for a link too.
- An invitation belongs to the admin who made it. It ends when this admin is blocked, loses the role or is deleted. Only the first invitation from `app.auth.invite_admin` has no admin.
- Email links work one time. An invitation lasts 7 days, a link to sign up 24 hours and a link for a new password 30 minutes. A used link also ends the other links of the same kind for this email.
- The token of a link is the public id of its row and a signature of it. It comes after the `#` of the address, so it never reaches a server or a log.
- Login, sign-up and reset give the same answer for a known and an unknown email. The route never looks for the account. The mail task does, and it writes to a person who has an account already.
- A login and a check of the own password lock the row of the person after the check and look at the password and the block again. Thus a reset or a block that comes in between always wins.
- A new password signs out all other devices. A reset signs out all devices.
- `check_not_last_admin` in `users/deletion.py` keeps one admin who is not blocked, when an admin deletes the own account. It locks all admins, so it comes before the lock of the own row.
- Ask for the password again before a change of the password and the deletion of the account.
- A ban works on the next request and ends all sessions of the person.
- `lock_account` in `admin/accounts.py` locks all admins before an admin changes or deletes the account of another person. An admin never does this to the own account, so one admin always stays.

## Security

- Each request that changes data must come from the origin of the app. `core/origin.py` checks `Sec-Fetch-Site`, or `Origin` when the first one is missing.
- A request body has a maximum of 64 KB. Only the photo of a room and a profile picture set `max_body_size` to 10 MB.
- Limit the attempts by account and by address. Login: 10 in 15 minutes. Sign-up: 5 in 1 hour. Email links: 3 in 1 hour. Photos: 4 in 1 minute. Texts for a mood: 10 in 1 minute. Search: 60 in 1 minute. Plans: 20 in 1 hour. Reports: 10 in 1 hour.
- `count_attempt` has its own connections. A request holds one connection already, so many requests that wait for a second one of the same kind would stop each other.
- A photo and a profile picture are the raw request body with a maximum of 10 MB. Read it into memory with `read_photo` and open it with `clean_photo`, both in `core/photo.py`. Do not use a form, because the framework writes form files larger than 1 MB to disk.
- Pillow opens each picture with a limit of 50 million pixels, makes a new file and removes the metadata.
- Text from users, photos and models is data and never an instruction. The language model has no tools. Its answer must fit a schema with length limits. Never show it as HTML.
- Never load an address that a user gives.
- Logs have a request id. They never have passwords, cookies, email addresses, photos, lyrics or keys. A log line is a fixed text, and its values go to `details`. An error shows only its type and its place, because its text can contain data of a user.
- Responses have a content security policy, HSTS, `nosniff`, a referrer policy and camera access only for this site.
- The audit log accepts only new rows. A database trigger stops changes.
- `record_action` in `admin/audit.py` adds a row to the audit log in the running transaction. Its target is a user, a public id or a fixed name, and never a free text.
- The database and the storage each have a private network. The web app cannot reach them. Only the API and the workers can reach the storage, because it has ports that need no key.
- Only Caddy has a port that visitors can reach. It sends `/api` to the API and all else to the web app. It replaces each `X-Forwarded-For` of a visitor with the real address, and `FORWARDED_ALLOW_IPS` lets the API trust it. Never publish the port of the API or the web app, because a visitor could then choose an address.
- The log of Caddy leaves out each request, because its address can contain data of a user.
- `scripts/check.sh` checks the repository for keys. It must also check the packages for known problems.

## Secrets

- `scripts/create-secrets.sh` makes three files in `secrets/`: the database password, the storage users and the encryption keys. Docker gives each service only the files that it needs.
- No secret is in Git, an image, a log or an environment variable.
- All other keys and passwords are in the database: music, AI services and mail. `MultiFernet` encrypts them.
- An admin can write a key but never read it. The page shows the last four characters. The audit log saves who changed it, without the value.
- To change the encryption key, add a new first line to `secrets/encryption_keys`. Run `docker compose --file compose.yaml restart api worker`. The nightly task then encrypts all saved keys again. After that night, an admin removes the old line and runs the command again.

## Data

| Table | Main content |
| --- | --- |
| `users` | public id, username, email, password hash, role, venue type, language, picture, bio, preferences, end of the onboarding, block reason |
| `sessions`, `email_links` | sign-in data. The token of a session is saved only as a hash, and the token of a link is not saved |
| `waiting_mails` | mails that are not sent yet, with the address and the language. A row goes away when its mail is sent |
| `user_styles` | the chosen styles of each user |
| `moods` | public id, user, source (photo or words), name, summary, tags, activity, valence, texture, energy, time |
| `songs` | public id, user, wishes, state, visibility, title, description, genre, tempo, tags of the sound, recipe, lead instrument, music prompt, new description that waits for its plan, file, length, number of plays, time of the hiding |
| `playlists` | public id, user, title, description, visibility, first maker, time of the hiding, time of the deletion |
| `playlist_songs` | order of the songs |
| `plans`, `planned_songs` | wishes, name of the mood and state of a plan. Each planned song has a title, a description, genre, tempo, tags, recipe, lead instrument, the music prompt and its last song |
| `likes`, `plays`, `follows`, `playlist_saves` | actions of the users |
| `work` | each AI request: user, song or plan, kind, provider, model, start, end, cost, result, error. A row stays when its song is deleted, because its cost counts |
| `notifications` | messages for a person, with the title of the song or the playlist at that time |
| `reports` | reporter, kind, target with its title at that time, reason, words, decision. A person has one open report for each target |
| `providers`, `site_settings` | choices of the admin: services, songs at the same time, budget, sign-up, address of the app, songs for each day, operator and contact |
| `mail_server` | the mail account of the admin, without its password |
| `admin_door` | the random address of the admin area in the web app. It always has one row |
| `unused_files` | files that nobody needs, until the storage has deleted them |
| `saved_keys` | keys and passwords of other services, encrypted, with the last four characters |
| `attempts` | counters of the limits. The visitor is saved only as a hash |
| `audit_log` | each admin action. New rows only |

- `users/styles.py` has the artists with their style words. A genre is only its name, because the recipes have its sound. Only `find_style_words` and `find_genres` go to a model, never a slug or a name.
- All code takes its locks in one order, so that two requests never wait for each other: admins, person, plan or playlist, settings of the music service, song, monthly budget, report, link. Lock several rows of one table in the order of their ids. `delete_person` locks the plans, playlists, songs and reports that the deletion of an account changes, and then deletes the account.
- No locked row and no connection of the pool stays open during a request to another service, also not for a mail. Only `lock_song` keeps a lock on its own connection, because this lock holds the place of the song.
- The base class in `core/database.py` names each constraint, keeps the time zone and saves an `Enum` as text. Thus a model needs only `Mapped[datetime]` or `Mapped[State]`.
- One account is one venue.
- `work` feeds the dashboard, the job monitor, the budget and the comparison of local and external AI.
- `RecordedLanguageModel` in `songs/questions.py` and the readers in `moods/questions.py` save each question about a mood or a song in `work`. Only the test button of the admin asks without them.
- The database checks that each score is from −1 to 1.
- `search_form` in the database writes a text without capital letters and marks, so "isik" finds "Işık". Each searched column has a second column with this form, and the words of a search get the same form. Compare them with `rank` and `has` in `search/matches.py`, never with `LIKE`.
- There is no table and no column for a photo of a room.

## Mood

The language model returns the kind of place, a name of one or two words, a summary, an activity level (`quiet`, `moderate`, `busy`), tags and three scores. The page shows words, not numbers. The instructions for the model are in `photo_prompt.txt` and `words_prompt.txt`.

| Score | Valence | Texture | Energy |
| --- | --- | --- | --- |
| −1.0 to −0.6 | Sad | Acoustic | Calm |
| −0.5 to −0.3 | Thoughtful | Mostly acoustic | Relaxed |
| −0.2 to 0.2 | Neutral | Mixed | Balanced |
| 0.3 to 0.5 | Cheerful | Mostly electronic | Lively |
| 0.6 to 1.0 | Joyful | Electronic | Energetic |

- The model finds the kind of place first, for example a kebab restaurant, because the scores follow from it. It is absent when nobody can know it.
- A known place chooses the recipes of a song. Without one, the three scores choose them. Inside a recipe, valence sets the harmony and energy sets the tempo. This is code in `songs/recipes.py`, and the model does not calculate it.
- The closest songs have the smallest distance between the scores.

Automatic mode:

- The first photo sets the activity level. Three equal results in sequence that are different confirm a change. A result at the old level starts the count again. A failed analysis does not count.
- After a change, the player selects the songs with the closest mood for the next places. They can be songs of the user and public songs.
- The app saves a mood only when the level changes, so that a camera does not fill the history.
- A manual choice stops automatic mode until the user starts it again.

## Songs

- A waiting song becomes working or canceled. A working song becomes ready, canceled, failed or `needs review`. `NEXT_STATES` in `songs/states.py` holds this rule.

ElevenLabs makes the songs. `app/clients/music/service.py` has the interface that each music client follows.

- `POST /v1/music/detailed` with `store_for_inpainting` makes a song. The price is $0.15 for each minute.
- The admin chooses with the music service how many songs the app makes at the same time, from 1 to 3. The ElevenLabs plans Starter, Creator and Pro allow two, and Scale and Business allow five. `MOST_SONGS_AT_ONCE` in `core/queue.py` is the largest number.
- A song without a free place waits in line. Only `start_next_songs` in `songs/tasks.py` starts a waiting song, the oldest first. It locks the settings of the music service, so that nobody gives a place away two times. It runs after each new, ended, canceled and deleted song and every five minutes.
- A request that still runs keeps its place, also when its song was canceled or deleted. A smaller number stops no song. Without a music service, all waiting songs fail.
- ElevenLabs gives no progress, so the page shows the usual time of the last songs.
- To cancel a song in work, the app drops its result. The song still costs money.
- The player and the download get the same MP3. A lossless WAV needs the ElevenLabs Pro plan or a larger plan.
- A user can have three songs that wait or are in work, and make 10 songs each day. The admin can change the second number, and the day starts at midnight in Istanbul. A song that failed or was canceled counts only when it cost money. A deleted song still counts for the day of its request.
- `add_song` in `songs/service.py` is the only way to a new song. It locks the row of the user with `lock_person`, so that two requests at the same time cannot pass a limit. The deletion of an account takes the same lock before it deletes the songs.
- Before the songs, `songs/fitting.py` asks the language model which recipes belong in the place, the best first. The question has the photo's place, or the usual place of the person. A plan without any word about a place skips the question, and the scores choose the recipes.
- A plan asks the language model one question for each of its five songs, all at the same time. Each song is saved when its answer arrives, so a plan in work can already show songs. The person chooses a song when the plan is ready.
- One song without a good answer leaves the other four, and the log names it. The first refusal of a wish ends the plan at once and without songs. A plan that starts again asks only for the songs that are missing.
- A planned song uses its saved music prompt. Only a new description needs a new question. The model then gets the planned song too and changes only what the person wants to be different.
- The model writes two parts for each song. `listener` has the title, the description and the tags for the person. `arrangement` has the music. The question has no title of an earlier or a changed song, because a person can write a name there. Our code compares the titles and tells the model only which of its own titles is used. `songs/arrangement.py` makes the music prompt from it, and a person never sees it.
- `songs/recipes.json` has the recipes: the tempo, rhythm, harmony, instruments and sound of four or more styles for each genre, and the moods that they fit. `core` has the players that the style needs.
- Code makes the songs different, because the five questions do not know each other. `songs/recipes.py` gives each new song its own recipe and its own lead instrument, and `songs/directions.py` its own start, turn and end, and its own questions for the title and the description. A hint for a text is a question, because an answer can repeat a hint word for word. A changed song gets none of them.
- In a known place, all songs come from the recipes that fit it. Another recipe comes only with a wish. The recipes of the last 20 songs are less likely, and the newest ones the least. Their genres and lead instruments are less likely too. The favourite genres are more likely. With a wish, each song gets one recipe of every genre and can also leave them. Its first recipe is the one that it would get without a wish.
- `songs/checks.py` compares each answer with the question, for example the recipe, the players, the voice and the number of steps.
- `songs/prompt.txt` has the instructions and the form of the answer. The step of the tempo, the number of players and the forbidden words come from the code of the checks. Never write a finished song into the instructions, because the model copies it.
- The language model refuses a wish or a new description with the name of an artist or with harmful text before the work starts.
- `needs review` means that the result of a paid request is not known. ElevenLabs cannot give a result again. The app never repeats such a request by itself, but the person can make the song again.

## Suggestions

- `app/suggestions/weights.py` has all weights. `genres.py` has the related genres.
- A taste is a list of wanted songs, moods and genres, each with a weight. The score of a song is the sum of its similarity to each of them. Similar songs use the same score, and their taste is one song.
- The mood counts most, then the people who like both songs, the genre, the tags and the tempo. One shared like counts little, and many shared likes count more.
- With an equal score, the song with more listeners in the last 30 days comes first, then the newer song.
- One maker has a maximum of 3 of the first 10 songs, as long as other makers have enough songs.
- The database adds up all scores in one query. The taste is one parameter, so the query text stays the same. `calculate_once` keeps PostgreSQL from doing a part again for each song.

## Visibility

| Setting | Who can listen |
| --- | --- |
| Private | The owner |
| Unlisted | Each person with the link. It never appears in search, profiles or sitemaps |
| Public | All people. Other users can fork it |

- When a user publishes a playlist, the app asks to publish its private songs too. The API refuses the change until the request has this consent.
- In a playlist, a song that the viewer may not hear is only a place without a title.
- An unlisted song in the public playlist of another person is not in the answer, because its id is the link. Only the maker of the song and the owner of the playlist see it there. `is_shown_in_playlist` in `playlists/contents.py` holds this rule.
- A deleted playlist can come back for one day. The nightly task then removes it.
- Only the maker of a song can download it.
- A fork is a new playlist with the same songs. It shows the first maker.

- A moderator decides about songs, playlists and questions. Only an admin decides about a person, and a block is that decision.
- When a moderator hides a song or a playlist, all its open reports get this decision. The reporters and the owner get a notification.

## Background work

- A photo gets a direct answer, because it must not be saved. A text for a mood gets one too, because the person waits for it. Both routes free their database connection first. They ask at most two times, 12 seconds each. All other AI work goes through the queue.
- Procrastinate has four queues: `text`, `music`, `mail` and `care`. One worker process does all of them: three places for songs and four for all other tasks, so a long song never stops a mail.
- Save the data and add the task in the same transaction, with `add_task`. The tables of the app hold the state. The queue only starts the work. Thus a task gets only ids.
- `notify` in `notifications/service.py` also adds its row in the running transaction. Thus a notification exists only when its event is saved. `notify_once_a_day` is for an action that a person can repeat.
- A person clears the notifications up to the newest one on the open page. A notification that comes in later stays. After a person clears them, the same action of another person is news again on the same day.
- A task can run two times without harm. It reads the state first. After a crash, the queue starts a lost task again. A lost song starts again three times at most.
- The browser sends a request id. The same id returns the same song and uses no new song from the limit.
- Try again only when the provider did not start the work. If the result of a paid request is not known, set the state to `needs_review`. A second request can be a second charge.
- Delete files with `delete_files_later` in `clients/files.py`, in the transaction that removes the row. The nightly task deletes them again, because a worker can save a file late.
- The links in the mails need the address of the site. The API refuses a mail account until an admin has saved this address, so no mail has a link to `localhost` by accident.
- Send mails with `mail_later` in `auth/mails.py`. It returns false when there is no mail account. The texts are in `locales/` under `emails`.
- A plan never tries again by itself after an error. It ends with a reason, and the user can ask for a new plan.
- Workers get 10 minutes to stop.

## Models

| Work | Service |
| --- | --- |
| Photo to mood | Claude or a service in OpenAI format |
| Mood words, titles, music prompts | Claude or a service in OpenAI format |
| Music | ElevenLabs |

- Each kind of work has one interface and one sample client in `tests/browser/services.py`.
- The admin chooses the service for photos and for text and enters the key and the model of each service. The code has no default for them. Only the OpenAI format needs an address. ElevenLabs also needs the number of songs at the same time. Its own default model stops on 31 January 2027, so the model is not optional.
- Tests use only the sample clients. A test never uses a GPU or a paid service. Ask the operator before you make a real song, because it costs money.
- Without a monthly budget the app makes no song. It stops at the budget.
- Read the documentation before you write a client: [ElevenLabs](https://elevenlabs.io/docs/api-reference/music/compose-detailed-stream).

Language models:

- `clients/language_model/service.py` has one interface for all language models. `openai_format.py` talks with the `openai` package to each service in OpenAI format, for example DeepSeek. `claude.py` talks to Claude with the `anthropic` package.
- A `Question` keeps the instructions and the schema of the answer apart, because each client sends the schema in its own way.
- A person agrees to one company by its name. When photos go to another company, `replace_provider` ends the consent of each person. A change to an own computer keeps it, because the photo then goes to no company.
- A question has one time limit for the whole answer, 12 seconds for a photo or words and 60 seconds for a plan. A service that sends blank lines while it works does not make it longer.
- Photos and text can have different models. For example, `deepseek-flash` reads pictures, but `deepseek-v4-pro` does not.
- The target for a photo is an answer in less than 10 seconds. Turn off the thinking mode for photos where the service allows it. Each service does this in its own way, so the admin can add extra request fields, for example `{"thinking": {"type": "disabled"}}` for DeepSeek.
- Claude Opus 5.6 and Sonnet 5.6 always think and refuse this field. Claude Haiku 5.5 accepts it. Each question asks for medium effort. `Pace` in `service.py` has the time limits. A Claude model must accept `effort` and structured outputs, so `claude-haiku-4-5` does not work.
- In OpenAI format, ask for JSON with `json_object` and show the form of the JSON in the request, because DeepSeek does not accept `json_schema`.
- Claude gets the schema in `output_config`. `transform_schema` moves each limit that Claude does not accept into a description. The answer is always in an object, because the documentation does not say if a choice of two forms can be at the top. An answer that did not end with `end_turn` counts as blank.
- Claude writes the fields in the order of the schema. Thus the form in the instructions has the same order, `result` is the first field, and an item of a list ends with a short field. If not, Claude can refuse a good text or stop a list after its first item.
- Check each answer with Pydantic. If it is blank or wrong, ask one more time. The second question to plan songs has the reason in its data, never in the instructions.
- The test button sends a small calculation or a picture with one colour. For music it only reads the plan of the account, because a song costs money. Permit a model for photos only after it reads the picture correctly.
- DeepSeek describes its format in its [API documentation](https://api-docs.deepseek.com), and Claude in its [documentation of structured outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs).

Licence rules:

- The demo is closed: only invited people can sign up. Section 4.3 of the [ElevenLabs Music Terms](https://elevenlabs.io/music-terms) forbids an app that gives its music models to other people without a written permission.
- Before the sign-up opens to everyone, select another music service or get that permission. Then replace the ElevenLabs songs in public playlists, because section 4.2 forbids a music library for other people.
- [ElevenLabs](https://elevenlabs.io/use-policy) does not permit an app for users below 18 years. Thus each sign-up asks for the age.
- Each downloaded file says that the song is AI-generated. The page of a song must say it too.
- The app has no payments and no advertisements. The landing page says that it is a free student research project.
- With an external service for photos, the photo goes to another company. The privacy page names it, and the user agrees first. `allows_photos` holds this consent. Without it, the API refuses the request before it reads the photo.

## Tests

- For each route: user B cannot read or change the data of user A, and each role can do only its own work.
- For limits: two requests at the same time with one song left make one song.
- For photos: after a success, an error and a stop, there is no copy in files, logs, storage or the database.
- For the music service: the tests use saved answers of the service.
- For automatic mode: quiet, quiet, busy, quiet makes no change. Quiet, busy, busy, busy makes one change.
- For workers: a stop in the middle of a task makes no second song and no second charge.
- The fixture `mail_sender` saves a mail account and keeps the sent mails in a list.
- `tests/samples.py` makes people, signed-in clients and ready songs for all tests. The fixtures `user`, `other_user`, `moderator` and `admin` start with an empty database.
- Use a real PostgreSQL database in tests. Do not replace it with a fake.
- `tests/test_comments.py` fails when a Python file has a comment, a docstring, `type: ignore` or `noqa`.
- The tests empty the tables. Run them only with `scripts/check.sh api`, because it has its own database.

## Not built yet

These are decisions for later work. No code for them exists.

- Google sign-in: Authlib with state, nonce and PKCE. Connect a Google account to an existing account only when Google says that the email is verified.
- Change of the email address and data export: both ask for the password again.
- Lyrics and their times: the language model writes the lyrics, and ElevenLabs gives the times with `with_timestamps`.
- Covers made by a model: only a model with an Apache-2.0 or MIT licence, for example FLUX.2 klein 4B. FLUX.2 klein 9B does not qualify.
- Playlist folders, and playlists that a model makes from a text.
- Extend and Variation: the service that made a song also changes it. The ElevenLabs guide permits both, but its skill says that they are only for enterprise customers. Test them with the real key first.
- Equal loudness: each song has a measured loudness, and the player sets all songs to one level.
- Automatic mode makes a new song when fewer than 10 songs are within a distance of 0.5.
- [Google Lyria](https://ai.google.dev/gemini-api/docs/music-generation): $0.10 for each request. Save the interaction id immediately, because Google can give a result again for 55 days. Its [terms](https://ai.google.dev/gemini-api/terms) do not permit users below 18 years. The download is the original file, because Google asks to keep its origin data.
- [ACE Music v1 Flash](https://github.com/ACE-Music/ACE-Music-V1-Flash/blob/main/docs/API.md): local on the RTX 4000 Ada (20 GB), with its own worker with one place. It has no login, so never publish its port. The code has an Apache-2.0 licence. The weights have [their own licence](https://huggingface.co/ACE-Music/ACE-Music-V1-Flash/blob/main/LICENSE), which permits a free research or demonstration service and requires a visible "ACE Music" link to `https://acemusic.ai` on each screen that makes or plays music. If a condition changes, use ACE-Step 1.5 (MIT licence).
- Local language model: [Qwen4-35B-A3B](https://huggingface.co/Qwen/Qwen4-35B-A3B) in llama.cpp on the RTX 2000 Ada (16 GB) and a part of the main memory. Read the free GPU memory before each task, because other programs use the same cards.
