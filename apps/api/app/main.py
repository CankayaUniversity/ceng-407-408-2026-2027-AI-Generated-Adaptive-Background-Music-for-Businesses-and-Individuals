from datetime import timedelta

from fastapi import Depends
from sqlalchemy import text

from app.core.access import public
from app.core.api import Api
from app.core.database import engine
from app.core.limits import Limit
from app.core.logs import set_up_logs

HEALTH_LIMIT = Limit(name="health", attempts=60, period=timedelta(minutes=1))

set_up_logs()

app = Api()


@app.get("/api/health", dependencies=[Depends(public(HEALTH_LIMIT))])
def check_health() -> dict[str, str]:
    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))

    return {"status": "ok"}
