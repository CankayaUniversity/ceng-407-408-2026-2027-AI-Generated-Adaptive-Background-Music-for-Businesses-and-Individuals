from http import HTTPStatus
from pathlib import Path

from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from pydantic import SecretStr

from app.auth.tokens import make_token
from app.core.errors import AppError

COMMON_PASSWORDS = frozenset(
    (Path(__file__).parent / "common_passwords.txt").read_text(encoding="utf-8").split()
)

hasher = PasswordHasher()


class CommonPassword(AppError):
    status = HTTPStatus.UNPROCESSABLE_CONTENT
    code = "common_password"


def check_not_common(password: SecretStr) -> None:
    if password.get_secret_value().strip().lower() in COMMON_PASSWORDS:
        raise CommonPassword


def hash_password(password: SecretStr) -> str:
    return hasher.hash(password.get_secret_value())


HASH_OF_NOBODY = hash_password(SecretStr(make_token()))


def is_correct_password(password_hash: str | None, password: SecretStr) -> bool:
    try:
        return hasher.verify(password_hash or HASH_OF_NOBODY, password.get_secret_value())
    except VerifyMismatchError:
        return False
