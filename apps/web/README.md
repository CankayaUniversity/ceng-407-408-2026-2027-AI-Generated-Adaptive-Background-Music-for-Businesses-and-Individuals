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
| Planning five songs, generating them one by one | Adaptive mode, venue details and mood history on Home |
| The player and the newest five songs | Playlists in Music History, Plan & Usage |
