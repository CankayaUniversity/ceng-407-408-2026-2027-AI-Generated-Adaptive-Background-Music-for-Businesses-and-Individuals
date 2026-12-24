from pathlib import Path

from pydantic import BaseModel, ConfigDict, Field, SecretStr
from sqlalchemy import URL

SECRETS_FOLDER = Path("/run/secrets")
TIME_ZONE = "Europe/Istanbul"


def read_secret(name: str) -> str:
    return (SECRETS_FOLDER / name).read_text(encoding="utf-8").strip()


def read_encryption_keys() -> list[str]:
    lines = read_secret("encryption_keys").splitlines()

    return [line for line in lines if line.strip()]


class StorageUser(BaseModel):
    access_key: str = Field(alias="accessKey")
    secret_key: SecretStr = Field(alias="secretKey")


class StorageIdentity(BaseModel):
    credentials: tuple[StorageUser]


class StorageUsers(BaseModel):
    model_config = ConfigDict(hide_input_in_errors=True)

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
