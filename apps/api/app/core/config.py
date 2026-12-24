from pathlib import Path

from pydantic import BaseModel, Field, SecretStr
from sqlalchemy import URL

SECRETS_FOLDER = Path("/run/secrets")


def read_secret(name: str) -> str:
    return (SECRETS_FOLDER / name).read_text(encoding="utf-8").strip()


class StorageUser(BaseModel):
    access_key: str = Field(alias="accessKey")
    secret_key: SecretStr = Field(alias="secretKey")


class StorageIdentity(BaseModel):
    credentials: tuple[StorageUser]


class StorageUsers(BaseModel):
    identities: tuple[StorageIdentity]


def read_storage_user() -> StorageUser:
    users = StorageUsers.model_validate_json(read_secret("storage_users"))

    return users.identities[0].credentials[0]


def make_database_address() -> URL:
    return URL.create(
        drivername="postgresql+psycopg",
        username="music",
        password=read_secret("database_password"),
        host="database",
        database="music",
    )
