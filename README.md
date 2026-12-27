# Zonedio

Zonedio makes background music that fits a room. A person takes a photo of the room or describes it in words. The app finds the mood, plans songs for it, makes them and plays them. It is for venues such as cafés, shops and hotels, and for homes.

This is the student research project "AI-Generated Adaptive Background Music for Businesses and Individuals" (CENG 407/408, 2026-2027, Çankaya University).

## What works

- Read the mood from a photo or from words. The app never saves the photo.
- Plan five songs for a mood and make them, with or without a voice.
- Automatic mode: the camera looks at the room again and again, and the music follows the mood.
- A player with a queue, a fade between songs, a sleep timer and keyboard control.
- Playlists, likes, search, public profiles, followers, a listening history and notifications.
- Private, unlisted and public songs and playlists, and reports of bad content.
- An admin area for people, invitations, services, budget, reports, costs and a log of all actions.
- All pages in Turkish and English, for phones and computers, in light and dark.

The last part of each `AGENTS.md` file says what is not built yet.

## Start

You need Docker with Docker Compose. On Windows, run the commands in Git Bash.

1. Run `scripts/create-secrets.sh` one time. It makes the passwords and keys of your installation in the folder `secrets`. Keep a copy of `secrets/encryption_keys` in a different place.
2. Run `docker compose up --build --watch`. The first start takes some minutes.
3. Open <http://localhost:3000>.
4. Run `scripts/create-admin.sh you@example.com` in a second terminal. It prints a link. Open it to create the account of the first admin. The link works one time and ends after 7 days.

If port 3000 is in use, start with `WEB_PORT=3001 docker compose up --build --watch`. Then write the address after the email, so that the link is right: `scripts/create-admin.sh you@example.com http://localhost:3001`.

This start is for development. The app loads your changes by itself. To start it as users get it, run `docker compose --file compose.yaml up --build`.

## Set up the app

The first admin enters all settings in the admin area. It has a random address. The link to it is in the menu of the account, and only admins and moderators see it. Nothing goes into a file. The overview there shows which steps are missing.

1. **Site settings, site:** the web address, who runs the site and the contact address. The links in the emails use the web address, and the privacy page shows the other two.
2. **Site settings, mail:** the mail account that sends the invitations. The app accepts it only after you saved the web address. Send a test mail. In development, use the server `mail`, the port `1025` and no encryption. All emails then arrive in the mailbox on <http://localhost:8025>.
3. **Services, photo and text:** choose Claude or a service in OpenAI format. Claude needs a key and the name of a model, for example `claude-opus-5-6`. A service in OpenAI format also needs its address, for example `https://api.openai.com/v1`. The model for photos must read pictures. Both can be the same model, but each has its own key field.
4. **Services, music:** the key of ElevenLabs, the name of its music model and how many songs the app makes at the same time. The ElevenLabs plans Starter, Creator and Pro allow two.
5. **Budget:** the most money for one month in dollars. Without a budget, the app makes no songs.

Save each service and then test it. The test of a language model asks one small question. The test of the music service only reads the subscription, so it makes no song.

Then invite people on the page of the users. Each invitation is a link in an email.

## A real domain

Point the domain to the server, open the ports 80 and 443 and run this command with your domain:

```bash
DOMAIN=music.example.com docker compose --file compose.yaml --file compose.domain.yaml up --build --detach
```

Caddy gets the HTTPS certificate and renews it. Make the link of the first admin with your address: `scripts/create-admin.sh you@example.com https://music.example.com`. Then enter the same address in the site settings.

## Work on the code

| Path | Content |
| --- | --- |
| `apps/web` | The web app: Next.js, React, TypeScript |
| `apps/api` | The API and the worker that makes the songs: Python, FastAPI, PostgreSQL |
| `scripts` | Secrets, first admin, types and checks |
| `docs` | The reports of the team |
| `AGENTS.md` | The rules for people and agents. `apps/web` and `apps/api` have their own |

In development, <http://localhost:3000/api/docs> shows all routes of the API. The page comes from the code.

`scripts/check.sh` runs all checks and tests, also in real browsers. `scripts/check.sh web`, `scripts/check.sh api` and `scripts/check.sh browser` run one part. The tests use sample services, so they cost nothing.

## Limits

An admin changes these limits in the admin area:

| Limit | Page | Range | At the start |
| --- | --- | --- | --- |
| Songs that the app makes at the same time | Services | 1 to 3 | The admin chooses it |
| Songs for each person and day | Site settings | 0 to 100 | 10 |
| Money for one month | Budget | An amount in dollars | None |

A smaller number of songs at the same time stops no song. With a larger number, waiting songs start when the next song ends, at the latest after five minutes.

A day starts at midnight in Istanbul. A person can have three songs that wait or are in work. This number and all other limits are in the code.

## Before the app opens

- Only invited people can sign up. The terms of ElevenLabs forbid an open app without a written permission, so keep the sign-up closed.
- Each song costs money, about $0.15 for each minute. The questions to the language models can cost money too.
- A photo goes to the company of the photo model. The app asks each person for permission first.
- A person with legal knowledge must read the terms and the privacy page before the app opens.
- There is no automatic backup yet.
