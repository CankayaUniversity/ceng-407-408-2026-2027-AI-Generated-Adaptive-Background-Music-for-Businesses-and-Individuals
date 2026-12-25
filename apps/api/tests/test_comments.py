import ast
import tokenize
from io import StringIO
from pathlib import Path

import pytest

API_FOLDER = Path(__file__).parents[1]
FOLDERS = ("app", "migrations", "tests")
FILES = sorted(file for folder in FOLDERS for file in (API_FOLDER / folder).rglob("*.py"))


def find_comments(code: str) -> list[int]:
    tokens = tokenize.generate_tokens(StringIO(code).readline)

    return [token.start[0] for token in tokens if token.type == tokenize.COMMENT]


def find_loose_texts(code: str) -> list[int]:
    return [
        node.lineno
        for node in ast.walk(ast.parse(code))
        if isinstance(node, ast.Expr)
        and isinstance(node.value, ast.Constant)
        and isinstance(node.value.value, str)
    ]


def find_remarks(code: str) -> list[int]:
    return sorted(find_comments(code) + find_loose_texts(code))


def test_no_file_has_a_comment_or_a_docstring() -> None:
    remarks = [
        f"{file.relative_to(API_FOLDER)}:{line}"
        for file in FILES
        for line in find_remarks(file.read_text(encoding="utf-8"))
    ]

    assert remarks == []


@pytest.mark.parametrize(
    "code",
    [
        "size = 1  # small",
        "size: int = None  # type: ignore[assignment]",
        "import os  # noqa: F401",
        '"""Counts songs."""',
        'def count() -> int:\n    """Count songs."""\n    return 1',
        'class Song:\n    """A song."""',
        'class Song:\n    size = 1\n    """The size."""',
    ],
)
def test_a_wrong_example_is_found(code: str) -> None:
    assert len(find_remarks(code)) == 1


@pytest.mark.parametrize("code", ['color = "#fff  # white"', 'text = """# title"""'])
def test_text_with_a_number_sign_is_allowed(code: str) -> None:
    assert find_remarks(code) == []
