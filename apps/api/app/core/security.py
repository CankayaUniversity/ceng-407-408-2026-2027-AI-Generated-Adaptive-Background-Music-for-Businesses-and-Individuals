import hashlib

from cryptography.fernet import Fernet, MultiFernet
from pydantic import SecretStr

from app.core.config import read_encryption_keys

VISITOR_HASH_PURPOSE = b"visitor"
VISITOR_HASH_BYTES = 32


class BrokenEncryptionKeysFile(RuntimeError):
    def __init__(self) -> None:
        super().__init__("The secrets file encryption_keys is missing or broken.")


def load_keys() -> tuple[list[str], MultiFernet]:
    try:
        lines = read_encryption_keys()

        return lines, MultiFernet([Fernet(line) for line in lines])
    except (FileNotFoundError, ValueError) as error:
        raise BrokenEncryptionKeysFile from error


keys, cipher = load_keys()


def encrypt(key: SecretStr) -> bytes:
    return cipher.encrypt(key.get_secret_value().encode())


def decrypt(encrypted: bytes) -> SecretStr:
    return SecretStr(cipher.decrypt(encrypted).decode())


def encrypt_again(encrypted: bytes) -> bytes:
    return cipher.rotate(encrypted)


def hash_visitor(name: str) -> bytes:
    return hashlib.blake2b(
        name.encode(),
        key=keys[0].encode(),
        person=VISITOR_HASH_PURPOSE,
        digest_size=VISITOR_HASH_BYTES,
    ).digest()
