from fastapi import FastAPI
from sqlalchemy import text

from app.core.database import engine

app = FastAPI(openapi_url=None)


@app.get("/api/health")
def check_health() -> dict[str, str]:
    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))

    return {"status": "ok"}
