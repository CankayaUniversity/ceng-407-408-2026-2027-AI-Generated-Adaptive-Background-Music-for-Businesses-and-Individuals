from app.core.access import AccessRule
from app.core.errors import NotFound


class Everyone(AccessRule):
    def __call__(self) -> None:
        pass


class Nobody(AccessRule):
    def __call__(self) -> None:
        raise NotFound
