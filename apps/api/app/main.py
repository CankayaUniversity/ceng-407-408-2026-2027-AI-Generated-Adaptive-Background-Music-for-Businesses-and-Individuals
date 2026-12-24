from sqlalchemy import text

from app.core.api import Api
from app.core.database import engine
from app.core.logs import set_up_logs

set_up_logs()

app = Api()


@app.get("/api/health")
def check_health() -> dict[str, str]:
    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))

    return {"status": "ok"}
