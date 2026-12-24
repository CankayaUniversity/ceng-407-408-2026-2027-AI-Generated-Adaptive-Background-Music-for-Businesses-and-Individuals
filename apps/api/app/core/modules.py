from importlib import import_module
from pathlib import Path

API_FOLDER = Path(__file__).parents[2]


def import_modules(file_name: str) -> None:
    for file in sorted((API_FOLDER / "app").rglob(file_name)):
        import_module(".".join(file.relative_to(API_FOLDER).with_suffix("").parts))
