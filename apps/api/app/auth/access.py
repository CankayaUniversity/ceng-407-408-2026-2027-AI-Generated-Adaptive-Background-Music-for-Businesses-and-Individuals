from dataclasses import dataclass
from http import HTTPStatus
from typing import Annotated, override

from fastapi import Depends, Request, Response
from sqlalchemy.orm import Session

from app.auth.sessions import find_session, renew_session
from app.core.access import AccessRule, count_visit
from app.core.database import DatabaseSession
from app.core.errors import AppError
from app.core.limits import Limit
from app.users.models import User
from app.users.schemas import Role


class NotSignedIn(AppError):
    status = HTTPStatus.UNAUTHORIZED
    code = "not_signed_in"


class NotAllowed(AppError):
    status = HTTPStatus.FORBIDDEN
    code = "not_allowed"


class Blocked(AppError):
    status = HTTPStatus.FORBIDDEN
    code = "blocked"


def check_not_blocked(user: User) -> None:
    if user.block_reason is not None:
        raise Blocked(values={"reason": user.block_reason})


def find_visitor(session: Session, request: Request, response: Response) -> User | None:
    login = find_session(session, request)

    if login is None:
        return None

    user_id = login.user_id

    renew_session(session, login, request, response)

    user = session.get(User, user_id)

    if user is not None:
        check_not_blocked(user)

    return user


class SignedInAccess(AccessRule):
    def __call__(self, request: Request, response: Response, session: DatabaseSession) -> User:
        user = find_visitor(session, request, response)

        if user is None:
            raise NotSignedIn

        return user

    @override
    def describe(self) -> str:
        return "Signed in"


@dataclass(frozen=True)
class AccessWithRole(SignedInAccess):
    roles: frozenset[Role]

    @override
    def __call__(self, request: Request, response: Response, session: DatabaseSession) -> User:
        user = super().__call__(request, response, session)

        if user.role not in self.roles:
            raise NotAllowed

        return user

    @override
    def describe(self) -> str:
        return f"Only {' or '.join(sorted(self.roles))}"


@dataclass(frozen=True)
class VisitorAccess(AccessRule):
    limit: Limit

    def __call__(
        self, request: Request, response: Response, session: DatabaseSession
    ) -> User | None:
        count_visit(self.limit, request)

        return find_visitor(session, request, response)

    @override
    def describe(self) -> str:
        return f"Everyone, signed in or not, {self.limit.describe()}"


signed_in = SignedInAccess()
moderator = AccessWithRole(frozenset({Role.MODERATOR, Role.ADMIN}))
admin = AccessWithRole(frozenset({Role.ADMIN}))

SignedIn = Annotated[User, Depends(signed_in)]
Moderator = Annotated[User, Depends(moderator)]
Admin = Annotated[User, Depends(admin)]


def visitor(limit: Limit) -> VisitorAccess:
    return VisitorAccess(limit)
