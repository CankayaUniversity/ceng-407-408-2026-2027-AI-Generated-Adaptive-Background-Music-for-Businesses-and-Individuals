import re
import unicodedata

from app.users.schemas import LONGEST_USERNAME, SHORTEST_USERNAME

WORD_FOR_A_SHORT_NAME = "user"


def write_in_latin_letters(name: str) -> str:
    with_dots = name.replace("\N{LATIN SMALL LETTER DOTLESS I}", "i")
    letters_and_marks = unicodedata.normalize("NFKD", with_dots)

    return letters_and_marks.encode("ascii", "ignore").decode().lower()


def make_username(name: str, number: int) -> str:
    words = re.findall(r"[a-z0-9]+", write_in_latin_letters(name))
    username = "_".join(words)

    if len(username) < SHORTEST_USERNAME:
        username = "_".join([WORD_FOR_A_SHORT_NAME, *words])

    ending = f"_{number}" if number > 1 else ""

    return username[: LONGEST_USERNAME - len(ending)].rstrip("_") + ending
