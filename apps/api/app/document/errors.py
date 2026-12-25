import dis
import inspect
from collections.abc import Iterable, Iterator
from types import CodeType, FunctionType, ModuleType

from app.core.errors import AppError

OWN_CODE = "app."


def list_code(code: CodeType) -> Iterator[CodeType]:
    yield code

    for constant in code.co_consts:
        if isinstance(constant, CodeType):
            yield from list_code(constant)


def list_used_objects(function: FunctionType) -> Iterator[object]:
    for code in list_code(function.__code__):
        last: object = None

        for step in dis.get_instructions(code):
            match step.opname:
                case "LOAD_GLOBAL":
                    last = function.__globals__.get(step.argval)
                case "LOAD_ATTR" if isinstance(last, ModuleType):
                    last = getattr(last, step.argval)
                case _:
                    last = None

            yield last


def list_methods(kind: type) -> Iterator[object]:
    for parent in kind.__mro__:
        if parent.__module__.startswith(OWN_CODE):
            yield from vars(parent).values()


def list_next_objects(found: object) -> Iterator[object]:
    match found:
        case FunctionType():
            yield from list_used_objects(found)
        case type():
            yield from list_methods(found)
        case property():
            yield found.fget
        case classmethod() | staticmethod():
            yield found.__func__
        case _:
            pass


def is_own_code(found: object) -> bool:
    if isinstance(found, property | classmethod | staticmethod):
        return True

    return isinstance(found, FunctionType | type) and found.__module__.startswith(OWN_CODE)


def find_errors(start: Iterable[object]) -> set[type[AppError]]:
    errors = set[type[AppError]]()
    seen = set[int]()
    waiting = list(start)

    while waiting:
        found = waiting.pop()

        if isinstance(found, FunctionType):
            found = inspect.unwrap(found)

        if id(found) in seen or not is_own_code(found):
            continue

        seen.add(id(found))

        if isinstance(found, type) and issubclass(found, AppError):
            errors.add(found)
        else:
            waiting.extend(list_next_objects(found))

    return errors
