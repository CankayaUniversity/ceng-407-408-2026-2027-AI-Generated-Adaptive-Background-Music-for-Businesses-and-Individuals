from collections import defaultdict
from pathlib import Path
from string.templatelib import Template
from typing import Any

from app.document.html import show

STYLE = (Path(__file__).parent / "page.css").read_text(encoding="utf-8")

type Fields = dict[str, Any]


def join(parts: list[Template], word: str) -> Template:
    [first, *others] = parts

    return t"{first}{[t' {word} {part}' for part in others]}"


def show_reference(address: str) -> Template:
    name = address.rpartition("/")[2]

    return t'<a href="#{name}">{name}</a>'


def show_type(schema: Fields) -> Template:
    match schema:
        case {"$ref": str(address)}:
            shown = show_reference(address)
        case {"anyOf": list(choices)} | {"oneOf": list(choices)}:
            shown = join([show_type(choice) for choice in choices], "or")
        case {"enum": list(values)}:
            shown = join([t"<code>{value}</code>" for value in values], "or")
        case {"const": value}:
            shown = t"<code>{value}</code>"
        case {"type": "array", "items": items}:
            shown = t"list of {show_type(items)}"
        case {"type": str(kind)}:
            shown = t"{schema.get('format', kind)}"
        case _:
            shown = t"any value"

    return shown


def show_rows(rows: list[tuple[str, Fields, bool]]) -> Template:
    lines = [
        t"<tr><th><code>{name}</code></th><td>{show_type(schema)}</td>"
        t"<td>{'required' if is_required else 'optional'}</td></tr>"
        for name, schema, is_required in rows
    ]

    return t"<table>{lines}</table>"


def show_input(operation: Fields) -> list[Template]:
    parameters = [
        (f"{entry['in']}: {entry['name']}", entry["schema"], entry.get("required", False))
        for entry in operation.get("parameters", [])
    ]

    bodies = [
        ("body", media["schema"], True)
        for media in operation.get("requestBody", {}).get("content", {}).values()
    ]

    rows = parameters + bodies

    return [t"<h4>Input</h4>{show_rows(rows)}"] if rows else []


def show_answer(status: str, answer: Fields) -> Template:
    types = [show_type(media.get("schema", {})) for media in answer.get("content", {}).values()]

    return t"<p><code>{status}</code> {types or 'no content'}</p>"


def show_answers(operation: Fields) -> list[Template]:
    return [
        show_answer(status, answer)
        for status, answer in operation["responses"].items()
        if status.startswith("2")
    ]


def show_route(method: str, path: str, operation: Fields) -> Template:
    errors = [
        t"<li><code>{error['status']}</code> <code>{error['code']}</code></li>"
        for error in operation["x-errors"]
    ]

    return t"""
<details id="{operation["operationId"]}">
<summary><b>{method.upper()}</b> <code>{path}</code> <span>{operation["summary"]}</span>
<small>{operation["x-access"]}</small></summary>
{show_input(operation)}
<h4>Answer</h4>{show_answers(operation)}
<h4>Errors</h4><ul>{errors}</ul>
</details>"""


def show_shape(name: str, schema: Fields) -> Template:
    required = schema.get("required", [])

    fields = [
        (field, content, field in required)
        for field, content in schema.get("properties", {}).items()
    ]

    content = show_rows(fields) if fields else show_type(schema)

    return t'<section id="{name}"><h3>{name}</h3>{content}</section>'


def group_routes(schema: Fields) -> dict[str, list[Template]]:
    groups = defaultdict[str, list[Template]](list)

    for path, operations in schema["paths"].items():
        for method, operation in operations.items():
            groups[operation["tags"][0]].append(show_route(method, path, operation))

    return dict(sorted(groups.items()))


def make_page(schema: Fields) -> str:
    groups = group_routes(schema)
    shapes = schema.get("components", {}).get("schemas", {})
    links = [t'<a href="#group-{name}">{name}</a> ' for name in groups]
    sections = [
        t'<section id="group-{name}"><h2>{name}</h2>{routes}</section>'
        for name, routes in groups.items()
    ]

    page = t"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>API</title>
<style>{Template(STYLE)}</style>
</head>
<body>
<h1>API</h1>
<p>This page comes from the code. <a href="/api/docs/schema.json">Schema</a></p>
<nav>{links}<a href="#shapes">shapes</a></nav>
{sections}
<section id="shapes"><h2>shapes</h2>{[show_shape(*shape) for shape in shapes.items()]}</section>
</body>
</html>"""

    return show(page)
