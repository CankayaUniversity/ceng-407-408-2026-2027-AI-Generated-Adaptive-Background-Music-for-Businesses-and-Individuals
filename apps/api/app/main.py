from datetime import timedelta

import sqlalchemy as sa
from fastapi import Depends

from app.admin.router import router as admin_router
from app.auth.router import router as auth_router
from app.auth.router import site_router
from app.core.access import public
from app.core.api import Api
from app.core.database import engine
from app.core.limits import Limit
from app.core.logs import set_up_logs
from app.moods.router import router as moods_router
from app.notifications.router import router as notifications_router
from app.plans.router import router as plans_router
from app.player.router import router as player_router
from app.playlists.router import people_router as playlists_of_people_router
from app.playlists.router import router as playlists_router
from app.reports.router import router as reports_router
from app.search.router import router as search_router
from app.songs.router import router as songs_router
from app.suggestions.router import router as suggestions_router
from app.users.router import router as users_router
from app.users.router import style_router

HEALTH_LIMIT = Limit(name="health", attempts=60, period=timedelta(minutes=1))

set_up_logs()

app = Api()

app.include_router(admin_router)
app.include_router(auth_router)
app.include_router(site_router)
app.include_router(moods_router)
app.include_router(notifications_router)
app.include_router(plans_router)
app.include_router(player_router)
app.include_router(playlists_router)
app.include_router(playlists_of_people_router)
app.include_router(reports_router)
app.include_router(search_router)
app.include_router(suggestions_router)
app.include_router(songs_router)
app.include_router(users_router)
app.include_router(style_router)


@app.get("/api/health", dependencies=[Depends(public(HEALTH_LIMIT))])
def check_health() -> dict[str, str]:
    with engine.connect() as connection:
        connection.execute(sa.text("SELECT 1"))

    return {"status": "ok"}
