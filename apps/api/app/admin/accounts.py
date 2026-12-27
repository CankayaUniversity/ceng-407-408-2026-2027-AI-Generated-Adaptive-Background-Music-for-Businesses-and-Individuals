from collections.abc import Sequence
from http import HTTPStatus
from uuid import UUID

import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.admin.audit import record_action
from app.admin.models import AuditAction
from app.admin.schemas import Account
from app.auth.access import NotAllowed
from app.auth.invitations import end_invitations_of_admin
from app.auth.sessions import end_all_sessions
from app.core.errors import AppError, NotFound
from app.core.pages import Page, read_page
from app.playlists.models import Playlist
from app.reports.decisions import close_reports_about_person
from app.search.matches import has, make_search_form
from app.songs.models import Song, SongState
from app.users.deletion import delete_person
from app.users.models import User
from app.users.schemas import Role


class OwnAccount(AppError):
    status = HTTPStatus.CONFLICT
    code = "own_account"


def count_songs(session: Session, users: Sequence[User]) -> dict[int, int]:
    rows = session.execute(
        sa.select(Song.user_id, sa.func.count())
        .where(Song.state == SongState.READY, Song.user_id.in_([user.id for user in users]))
        .group_by(Song.user_id)
    )

    return dict(rows.all())


def count_hidden(session: Session, users: Sequence[User]) -> dict[int, int]:
    user_ids = [user.id for user in users]

    hidden = sa.union_all(
        *(
            sa.select(content.user_id).where(
                content.hidden_at.is_not(None), content.user_id.in_(user_ids)
            )
            for content in (Song, Playlist)
        )
    ).subquery()

    rows = session.execute(sa.select(hidden.c.user_id, sa.func.count()).group_by(hidden.c.user_id))

    return dict(rows.all())


def show_accounts(session: Session, users: Sequence[User]) -> list[Account]:
    song_counts = count_songs(session, users)
    hidden_counts = count_hidden(session, users)

    return [
        Account(
            id=user.public_id,
            email=user.email,
            name=user.name,
            username=user.username,
            role=user.role,
            block_reason=user.block_reason,
            created_at=user.created_at,
            song_count=song_counts.get(user.id, 0),
            hidden_count=hidden_counts.get(user.id, 0),
        )
        for user in users
    ]


def is_found_with(search_form: str) -> sa.ColumnElement[bool]:
    if search_form == "":
        return sa.false()

    return sa.or_(
        has(User.search_name, search_form),
        has(User.username, search_form),
        has(sa.func.search_form(User.email), search_form),
    )


def read_accounts(session: Session, words: str, cursor: str | None) -> Page[Account]:
    accounts = sa.select(User)

    if words:
        accounts = accounts.where(is_found_with(make_search_form(session, words)))

    return read_page(
        session,
        accounts,
        (User.created_at, User.id),
        cursor,
        lambda users: show_accounts(session, users),
    )


def lock_account(session: Session, admin: User, public_id: UUID) -> User:
    if public_id == admin.public_id:
        raise OwnAccount

    admins_and_account = session.scalars(
        sa.select(User)
        .where(sa.or_(User.role == Role.ADMIN, User.public_id == public_id))
        .order_by(User.id)
        .with_for_update(key_share=True)
        .execution_options(populate_existing=True)
    ).all()

    if not any(user.id == admin.id and user.block_reason is None for user in admins_and_account):
        raise NotAllowed

    account = next((user for user in admins_and_account if user.public_id == public_id), None)

    if account is None:
        raise NotFound

    return account


def save_role(session: Session, admin: User, public_id: UUID, role: Role) -> None:
    account = lock_account(session, admin, public_id)
    account.role = role

    if role is not Role.ADMIN:
        end_invitations_of_admin(session, account)

    record_action(session, admin, AuditAction.CHANGE_ROLE, account)

    session.commit()


def block(session: Session, admin: User, public_id: UUID, reason: str) -> None:
    account = lock_account(session, admin, public_id)
    account.block_reason = reason

    end_all_sessions(session, account)
    close_reports_about_person(session, account)
    end_invitations_of_admin(session, account)
    record_action(session, admin, AuditAction.BLOCK_ACCOUNT, account)

    session.commit()


def unblock(session: Session, admin: User, public_id: UUID) -> None:
    account = lock_account(session, admin, public_id)
    account.block_reason = None

    record_action(session, admin, AuditAction.UNBLOCK_ACCOUNT, account)

    session.commit()


def remove_account(session: Session, admin: User, public_id: UUID) -> None:
    account = lock_account(session, admin, public_id)

    record_action(session, admin, AuditAction.DELETE_ACCOUNT, account)
    delete_person(session, account)

    session.commit()
