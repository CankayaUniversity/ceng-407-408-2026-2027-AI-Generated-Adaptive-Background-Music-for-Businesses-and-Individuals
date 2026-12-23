from pathlib import Path

from sqlalchemy import URL

SECRETS_FOLDER = Path("/run/secrets")


def read_secret(name: str) -> str:
    return (SECRETS_FOLDER / name).read_text(encoding="utf-8").strip()


def make_database_address() -> URL:
    return URL.create(
        drivername="postgresql+psycopg",
        username="music",
        password=read_secret("database_password"),
        host="database",
        database="music",
    )
