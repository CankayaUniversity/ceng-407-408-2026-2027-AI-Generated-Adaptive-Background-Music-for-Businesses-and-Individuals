import secrets
from hashlib import sha256


def make_token() -> str:
    return secrets.token_urlsafe()


def hash_token(token: str) -> bytes:
    return sha256(token.encode()).digest()
