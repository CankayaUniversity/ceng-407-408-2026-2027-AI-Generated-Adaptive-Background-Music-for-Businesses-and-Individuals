from collections.abc import Callable

import pytest
from cryptography.fernet import Fernet, InvalidToken
from pydantic import SecretStr

from app.core import security

OLD_KEY = Fernet.generate_key().decode()
NEW_KEY = Fernet.generate_key().decode()
SECRET = SecretStr("example-secret-value")


def test_an_encrypted_value_does_not_show_the_key_and_gives_it_back() -> None:
    encrypted = security.encrypt(SECRET)

    assert SECRET.get_secret_value().encode() not in encrypted
    assert security.decrypt(encrypted) == SECRET


def test_the_first_line_of_the_file_is_the_newest_key(
    start_with_keys: Callable[..., None],
) -> None:
    start_with_keys(OLD_KEY)
    old = security.encrypt(SECRET)

    start_with_keys(NEW_KEY, OLD_KEY)
    encrypted_again = security.encrypt_again(old)

    start_with_keys(NEW_KEY)
    assert security.decrypt(encrypted_again) == SECRET

    with pytest.raises(InvalidToken):
        security.decrypt(old)


def test_a_visitor_has_one_hash_that_needs_the_key(
    start_with_keys: Callable[..., None],
) -> None:
    start_with_keys(OLD_KEY)
    first = security.hash_visitor("someone@example.com")

    assert security.hash_visitor("someone@example.com") == first
    assert security.hash_visitor("other@example.com") != first
    assert len(first) == 32

    start_with_keys(NEW_KEY)
    assert security.hash_visitor("someone@example.com") != first


def test_a_signature_is_accepted_until_its_key_leaves_the_file(
    start_with_keys: Callable[..., None],
) -> None:
    start_with_keys(OLD_KEY)
    signature = security.sign(b"value")

    start_with_keys(NEW_KEY, OLD_KEY)
    assert security.is_signed(b"value", signature)
    assert not security.is_signed(b"other", signature)
    assert not security.is_signed(b"value", b"")
    assert security.sign(b"value") != signature

    start_with_keys(NEW_KEY)
    assert not security.is_signed(b"value", signature)


def test_blank_lines_in_the_keys_file_are_no_keys(
    start_with_keys: Callable[..., None],
) -> None:
    start_with_keys("", OLD_KEY, "  ", NEW_KEY, "")

    assert security.keys == [OLD_KEY, NEW_KEY]


@pytest.mark.parametrize(
    "lines",
    [[], ["not-a-key"], [OLD_KEY, "not-a-key"], [f"{NEW_KEY} {OLD_KEY}"]],
    ids=["empty", "broken", "broken old line", "two keys on one line"],
)
def test_the_app_does_not_start_with_a_wrong_keys_file(
    lines: list[str],
    start_with_keys: Callable[..., None],
) -> None:
    with pytest.raises(RuntimeError, match="encryption_keys is missing or broken"):
        start_with_keys(*lines)


def test_the_app_does_not_start_without_the_keys_file(
    start_with_keys: Callable[..., None],
) -> None:
    with pytest.raises(RuntimeError, match="encryption_keys is missing or broken"):
        start_with_keys(None)
