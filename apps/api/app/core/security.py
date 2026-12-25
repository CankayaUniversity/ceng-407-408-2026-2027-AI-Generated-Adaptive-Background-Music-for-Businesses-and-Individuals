import hashlib
import hmac

from cryptography.fernet import Fernet, MultiFernet
from pydantic import SecretStr

from app.core.config import read_encryption_keys

VISITOR_PURPOSE = b"visitor"
SIGNATURE_PURPOSE = b"signature"
HASH_BYTES = 32


class BrokenKeysFileError(RuntimeError):
    def __init__(self) -> None:
        super().__init__("The secrets file encryption_keys is missing or broken.")


def load_keys() -> tuple[list[str], MultiFernet]:
    try:
        lines = read_encryption_keys()

        return lines, MultiFernet([Fernet(line) for line in lines])
    except (FileNotFoundError, ValueError) as error:
        raise BrokenKeysFileError from error


keys, cipher = load_keys()


def encrypt(key: SecretStr) -> bytes:
    return cipher.encrypt(key.get_secret_value().encode())


def decrypt(encrypted: bytes) -> SecretStr:
    return SecretStr(cipher.decrypt(encrypted).decode())


def encrypt_again(encrypted: bytes) -> bytes:
    return cipher.rotate(encrypted)


def hash_with_key(key: str, purpose: bytes, value: bytes) -> bytes:
    return hashlib.blake2b(value, key=key.encode(), person=purpose, digest_size=HASH_BYTES).digest()


def hash_visitor(name: str) -> bytes:
    return hash_with_key(keys[0], VISITOR_PURPOSE, name.encode())


def sign(value: bytes) -> bytes:
    return hash_with_key(keys[0], SIGNATURE_PURPOSE, value)


def is_signed(value: bytes, signature: bytes) -> bool:
    return any(
        hmac.compare_digest(hash_with_key(key, SIGNATURE_PURPOSE, value), signature) for key in keys
    )
