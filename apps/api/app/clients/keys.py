import re

KEY_PATTERN = re.compile(r"[!-~]+")


def is_usable_key(key: str) -> bool:
    return KEY_PATTERN.fullmatch(key) is not None
