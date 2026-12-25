from html import escape
from string.templatelib import Template


def show(value: object) -> str:
    match value:
        case Template():
            return "".join(part if isinstance(part, str) else show(part.value) for part in value)
        case list():
            return "".join(show(item) for item in value)
        case _:
            return escape(str(value))
