from http import HTTPStatus

import sqlalchemy as sa
from pydantic import SecretStr
from sqlalchemy.orm import Session

from app.auth.mails import mail_later
from app.auth.models import EmailLink, MailKind
from app.auth.service import check_own_password
from app.clients.files import delete_files_later
from app.core.errors import AppError
from app.plans.models import SavedPlan
from app.playlists.models import Playlist
from app.reports.models import Report
from app.songs.models import Song
from app.songs.removal import delete_songs_of_person
from app.users.models import User
from app.users.schemas import Role
from app.users.service import lock_person


class LastAdmin(AppError):
    status = HTTPStatus.CONFLICT
    code = "last_admin"


def check_not_last_admin(session: Session, user: User) -> None:
    if user.role is not Role.ADMIN:
        return

    active_admins = session.scalars(
        sa.select(User.id)
        .where(User.role == Role.ADMIN, User.block_reason.is_(None))
        .order_by(User.id)
        .with_for_update(key_share=True)
    )

    if set(active_admins) <= {user.id}:
        raise LastAdmin


def lock_rows(
    session: Session,
    row: type[SavedPlan | Playlist | Song | Report],
    *conditions: sa.ColumnElement[bool],
) -> None:
    session.scalars(
        sa.select(row.id).where(sa.or_(*conditions)).order_by(row.id).with_for_update()
    ).all()


def delete_person(session: Session, user: User) -> None:
    reported_songs = sa.select(Report.song_id).where(Report.reporter_id == user.id)

    lock_person(session, user.id)
    lock_rows(session, SavedPlan, SavedPlan.user_id == user.id)
    lock_rows(session, Playlist, Playlist.user_id == user.id, Playlist.first_maker_id == user.id)
    lock_rows(session, Song, Song.user_id == user.id, Song.id.in_(reported_songs))

    file_names = delete_songs_of_person(session, user)

    session.execute(sa.delete(SavedPlan).where(SavedPlan.user_id == user.id))

    lock_rows(session, Report, Report.reporter_id == user.id, Report.person_id == user.id)

    if user.picture_file is not None:
        file_names.append(user.picture_file)

    delete_files_later(session, file_names)

    session.execute(sa.delete(EmailLink).where(EmailLink.email == user.email))
    mail_later(session, MailKind.ACCOUNT_DELETED, user.email, user.language)

    session.execute(sa.delete(User).where(User.id == user.id))


def delete_own_account(session: Session, user: User, password: SecretStr) -> None:
    check_not_last_admin(session, user)
    check_own_password(session, user, password)

    delete_person(session, user)

    session.commit()
