# apps/web

The Next.js 16 front end, built with the Astryx design system and the custom **Frost** theme
(Astryx Neutral with a slight blue-grey tint). The commands are in the root
[AGENTS.md](../../AGENTS.md#running-the-web-app), and the Astryx rules are in [AGENTS.md](AGENTS.md).

## Run it with the demo server

On the `design` branch the app talks to `apps/demo` instead of mock services. Start both:

```bash
cd apps/demo && uv run uvicorn demo.main:app --port 8000   # keys come from apps/demo/.env
cd apps/web && npm run dev                                 # http://localhost:3000
```

`next dev` forwards `/api` and `/tracks` to port 8000; set `DEMO_SERVER` to use another address.
`npm run build` writes static pages to `out/`; serve them from the same origin as the API.

| Works with the demo server | Still sample data |
| --- | --- |
| Mood from a photo or snapshot | Mood from a written description (estimated in the browser) |
| Planning five songs, generating them one by one | The sample accounts, their songs (synthesized loops) and playlists |
| Onboarding, Home, Search, Explore, Library, song and playlist pages | Plan & Usage |
| Profiles, follow, block, report, notifications, history, settings, contact | |

Accounts, the library and the social features are stored by the demo server in
`apps/demo/data/social.db`. There are **no passwords**: onboarding creates an account and a browser
cookie remembers it. That is not authentication, so keep the demo on your own machine. Server tests:
`cd apps/demo && uv run python -m unittest discover -s tests`.

## Music player

Queue, shuffle, repeat, crossfade, sleep timer, a side panel, full screen, lock screen controls and
keyboard shortcuts (listed on the Help page). Crossfade, volume, shuffle and repeat are remembered
in the browser; the queue lasts until the page is reloaded.

Lyrics exist only for a few sample songs (`apps/demo/demo/social/lyrics.py`); their audio has no
vocals. Other songs show as instrumental. Not tried on a real phone: lock screen controls, and
crossfade on iOS, which does not let a page set the volume.
