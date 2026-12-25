import ast
from pathlib import Path

import pytest

APP_FOLDER = Path(__file__).parents[1] / "app"
APP_FILES = sorted(APP_FOLDER.rglob("*.py"))

PARTS_BELOW = {"clients": {"clients", "core"}, "core": {"core"}}
PRIVATE_FILES = {"router", "tasks"}
START_FILES = {"development.py", "main.py", "worker.py"}


def find_app_imports(code: str) -> set[str]:
    nodes = list(ast.walk(ast.parse(code)))

    modules = {name.name for node in nodes if isinstance(node, ast.Import) for name in node.names}

    members = {
        f"{node.module}.{name.name}"
        for node in nodes
        if isinstance(node, ast.ImportFrom)
        for name in node.names
    }

    return {name for name in modules | members if name.startswith("app.")}


def is_allowed(part: str, imported: str) -> bool:
    _, other_part, *path = imported.split(".")

    if part in START_FILES or part == other_part:
        return True

    if part in PARTS_BELOW:
        return other_part in PARTS_BELOW[part]

    return PRIVATE_FILES.isdisjoint(path[:1])


@pytest.mark.parametrize("file", APP_FILES, ids=lambda file: str(file.relative_to(APP_FOLDER)))
def test_imports_go_one_way(file: Path) -> None:
    part = file.relative_to(APP_FOLDER).parts[0]
    imports = find_app_imports(file.read_text(encoding="utf-8"))

    assert [name for name in sorted(imports) if not is_allowed(part, name)] == []


@pytest.mark.parametrize(
    ("part", "code"),
    [
        ("core", "from app.songs.service import make_song"),
        ("core", "import app.clients.music"),
        ("clients", "from app.songs.models import Song"),
        ("playlists", "from app.songs.router import router"),
        ("playlists", "from app.songs import tasks"),
    ],
)
def test_a_wrong_import_is_found(part: str, code: str) -> None:
    assert [is_allowed(part, name) for name in find_app_imports(code)] == [False]


@pytest.mark.parametrize(
    ("part", "code"),
    [
        ("main.py", "from app.songs.router import router"),
        ("songs", "from app.songs import tasks"),
        ("playlists", "from app.songs.service import find_visible_songs"),
        ("playlists", "from app.clients.language import ask"),
        ("clients", "from app.core.config import read_secret"),
    ],
)
def test_a_correct_import_is_allowed(part: str, code: str) -> None:
    assert [is_allowed(part, name) for name in find_app_imports(code)] == [True]
