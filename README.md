# AI-Generated Adaptive Background Music for Businesses and Individuals

CENG 407/408 (2026-2027) student research project at Çankaya University.

The app is called Moodtrack. A user takes a photo of a room. The app finds the mood of the room, makes songs for it and plays them.

| Part | Path | Technology |
| --- | --- | --- |
| Web app | `apps/web` | Next.js, React, TypeScript |
| API and workers | `apps/api` | Python 3.14, FastAPI, PostgreSQL |
| Tasks | `TASKS.md` | Open work in build order |
| Reports | `docs` | Vision, architecture and literature review |
| Rules | `AGENTS.md` | Rules for people and agents |

## Start

1. Install Docker.
2. Run `scripts/create-secrets.sh` one time.
3. Run `docker compose up --build --watch`.
4. Open <http://localhost:3000>.

## Music

The demo makes its music with ElevenLabs. Another service or a local model can replace it.
