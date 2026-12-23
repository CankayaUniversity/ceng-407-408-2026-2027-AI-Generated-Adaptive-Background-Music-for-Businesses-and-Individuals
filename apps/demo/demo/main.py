"""One-page demo of the pipeline: snapshot -> mood -> prompts -> track -> player.

Step 1 serves the page and receives the captured webcam frame, step 2 turns it into a mood,
step 3 plans five song prompts for that mood and step 4 generates one of them in the background
and keeps the newest 5 tracks.
"""

import asyncio
import logging
import uuid
from collections import OrderedDict
from pathlib import Path
from typing import Literal

from fastapi import BackgroundTasks, FastAPI, HTTPException, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

from demo import elevenlabs, store
from demo.config import require
from demo.images import read_image
from demo.llm import ask_json
from demo.mood import analyze_mood
from demo.planning import Mood, PromptPlan, SongPrompt, plan_prompts
from demo.social.api import router as social_router

logger = logging.getLogger(__name__)

STATIC_DIR = Path(__file__).parent / "static"

app = FastAPI(title="Adaptive music demo")
app.include_router(social_router)


class SnapshotInfo(BaseModel):
    size_bytes: int
    media_type: str


@app.get("/", include_in_schema=False)
async def index() -> FileResponse:
    return FileResponse(STATIC_DIR / "index.html")


@app.post("/api/snapshot")
async def snapshot(image: UploadFile) -> SnapshotInfo:
    """Step 1: check the captured frame arrived intact. The page now posts to /api/mood instead."""
    data, media_type = await read_image(image)
    return SnapshotInfo(size_bytes=len(data), media_type=media_type)


@app.post("/api/mood")
async def mood(image: UploadFile) -> Mood:
    """Step 2: the mood of the photographed place, as three axes, a summary and tags."""
    data, media_type = await read_image(image)
    return await analyze_mood(data, media_type, ask_json)


@app.post("/api/plan")
async def plan(mood: Mood) -> PromptPlan:
    """Step 3: five different song prompts that fit the mood from step 2."""
    return await plan_prompts(mood, ask_json)


class GenerateRequest(SongPrompt):
    """Step 4 input: one planned song (the page sends the plan's first one) and the mood summary."""

    summary: str = Field(default="", max_length=1000, description="Mood summary from step 2")


class Track(BaseModel):
    id: str
    title: str
    prompt: str
    summary: str
    length_ms: int
    instrumental: bool
    created_at: str
    filename: str


class GenerationJob(BaseModel):
    job_id: str
    status: Literal["generating", "ready", "failed"]
    title: str
    length_ms: int
    track: Track | None = None
    error: str | None = None


# Generation jobs live in memory only: a restart forgets them, the stored tracks stay. The demo
# runs one worker, so one dict is enough; only the newest few jobs are kept.
_jobs: OrderedDict[str, GenerationJob] = OrderedDict()
_MAX_JOBS = 20


async def _run_generation(job: GenerationJob, song: GenerateRequest) -> None:
    """Generate and store one track, then mark the job ready or failed. Never raises."""
    try:
        mp3 = await elevenlabs.compose(song.prompt, song.length_ms, instrumental=song.instrumental)
        entry = await asyncio.to_thread(
            store.save_track,
            mp3,
            prompt=song.prompt,
            length_ms=song.length_ms,
            instrumental=song.instrumental,
            title=song.title,
            summary=song.summary,
        )
    except elevenlabs.MusicGenerationError as exc:
        job.status, job.error = "failed", str(exc)
    except HTTPException as exc:  # config.require(): a setting disappeared meanwhile
        job.status, job.error = "failed", str(exc.detail)
    except Exception:
        logger.exception("Generating '%s' failed", song.title)
        job.status, job.error = "failed", "Generating the track failed; see the server log"
    else:
        job.status, job.track = "ready", Track(**entry)


@app.post("/api/generate", status_code=202)
async def generate(song: GenerateRequest, background: BackgroundTasks) -> GenerationJob:
    """Step 4: start generating one track and answer at once; poll GET /api/generate/{job_id}.

    Only one track is generated at a time (ElevenLabs credits): while one is running, another
    request gets HTTP 409.
    """
    # Fail fast with the 503 naming the missing setting, before anything starts.
    require("ELEVENLABS_API_KEY")
    require("ELEVENLABS_MODEL_ID")
    running = next((job for job in _jobs.values() if job.status == "generating"), None)
    if running is not None:
        raise HTTPException(
            status_code=409, detail=f"'{running.title}' is still generating; wait for it to finish"
        )

    job = GenerationJob(
        job_id=uuid.uuid4().hex, status="generating", title=song.title, length_ms=song.length_ms
    )
    _jobs[job.job_id] = job
    while len(_jobs) > _MAX_JOBS:
        _jobs.popitem(last=False)
    background.add_task(_run_generation, job, song)
    return job


@app.get("/api/generate/{job_id}")
async def generation_status(job_id: str) -> GenerationJob:
    """The state of a generation started by POST /api/generate."""
    job = _jobs.get(job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Unknown generation job")
    return job


@app.get("/api/tracks")
async def tracks() -> list[Track]:
    """The newest 5 stored tracks, newest first."""
    return [Track(**entry) for entry in store.list_tracks()]


@app.get("/tracks/{track_id}.mp3", include_in_schema=False)
async def track_file(track_id: str) -> FileResponse:
    """A stored track's MP3. FileResponse answers Range requests, so the player can seek."""
    path = store.track_path(track_id)
    if path is None:
        raise HTTPException(status_code=404, detail="Track not found")
    return FileResponse(path, media_type="audio/mpeg")
