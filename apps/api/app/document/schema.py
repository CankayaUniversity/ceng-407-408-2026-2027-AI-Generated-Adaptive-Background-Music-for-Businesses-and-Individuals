from collections.abc import Iterator
from copy import deepcopy
from typing import Any

from fastapi import FastAPI
from fastapi.dependencies.models import Dependant
from fastapi.routing import APIRoute, RouteContext, iter_route_contexts

from app.core.access import AccessRule
from app.core.errors import AppError, TooLarge, Unexpected, WrongInput
from app.core.origin import METHODS_THAT_ONLY_READ, OtherOrigin
from app.document.errors import find_errors


class MissingAccessRuleError(RuntimeError):
    pass


def list_dependants(dependant: Dependant) -> Iterator[Dependant]:
    yield dependant

    for child in dependant.dependencies:
        yield from list_dependants(child)


def list_calls(dependant: Dependant) -> list[object]:
    return [child.call for child in list_dependants(dependant)]


def find_access_rule(dependant: Dependant) -> AccessRule:
    for call in list_calls(dependant):
        if isinstance(call, AccessRule):
            return call

    raise MissingAccessRuleError


def has_input(dependant: Dependant) -> bool:
    return any(
        child.path_params or child.query_params or child.body_params
        for child in list_dependants(dependant)
    )


def list_errors_of_a_request(context: RouteContext, method: str) -> Iterator[type[AppError]]:
    yield Unexpected

    if has_input(context.dependant):
        yield WrongInput

    if method not in METHODS_THAT_ONLY_READ:
        yield OtherOrigin
        yield TooLarge


def list_errors_of_the_code(dependant: Dependant) -> set[type[AppError]]:
    return find_errors(
        type(call) if isinstance(call, AccessRule) else call for call in list_calls(dependant)
    )


def describe_errors(context: RouteContext, method: str) -> list[dict[str, Any]]:
    errors = {
        *list_errors_of_a_request(context, method),
        *list_errors_of_the_code(context.dependant),
    }

    rows = sorted((error.status.value, error.code) for error in errors)

    return [{"status": status, "code": code} for status, code in rows]


def describe_route(context: RouteContext, method: str) -> dict[str, Any]:
    name = str(context.name)

    return {
        "tags": [context.dependant.call.__module__.split(".")[1]],
        "summary": name.replace("_", " ").capitalize(),
        "x-access": find_access_rule(context.dependant).describe(),
        "x-errors": describe_errors(context, method),
    }


def make_schema(api: FastAPI) -> dict[str, Any]:
    schema = deepcopy(api.openapi())

    for context in iter_route_contexts(api.routes):
        if isinstance(context.original_route, APIRoute) and context.include_in_schema:
            for method in context.methods or ():
                operation = schema["paths"][context.path_format][method.lower()]
                operation.update(describe_route(context, method))

    return schema
