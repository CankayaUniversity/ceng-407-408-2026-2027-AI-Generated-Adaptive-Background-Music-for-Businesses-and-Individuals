from datetime import timedelta
from http import HTTPStatus
from typing import Annotated

from fastapi import APIRouter, Depends, Request, Response

from app.auth.access import SignedIn, visitor
from app.auth.schemas import PasswordCheck
from app.auth.sessions import delete_cookie
from app.clients.storage import send_file
from app.core.database import DatabaseSession
from app.core.limits import Limit
from app.core.pages import Cursor, Page
from app.core.photo import MAX_PHOTO_BYTES, read_photo
from app.songs.cards import SongCard
from app.users.changes import change_account, is_username_free
from app.users.deletion import delete_own_account
from app.users.follows import follow, read_followed_people, read_followers, unfollow
from app.users.models import User
from app.users.pictures import delete_picture, find_picture_file, save_picture
from app.users.profiles import read_profile_of, read_songs_of_person
from app.users.schemas import (
    ChangedMe,
    Me,
    PersonCard,
    Profile,
    Style,
    Username,
    UsernameAnswer,
)
from app.users.service import make_me, make_styles

SEEN_PICTURES = Limit(name="pictures_of_people", attempts=600, period=timedelta(minutes=1))

PROFILE_VISITS = Limit(name="profiles", attempts=300, period=timedelta(minutes=1))

type ProfileVisitor = Annotated[User | None, Depends(visitor(PROFILE_VISITS))]

router = APIRouter(prefix="/api/users")
style_router = APIRouter(prefix="/api/styles")


@style_router.get("")
def list_styles(user: SignedIn) -> list[Style]:
    return make_styles(user.language)


@router.get("/me")
def read_me(user: SignedIn, session: DatabaseSession) -> Me:
    return make_me(session, user)


@router.patch("/me")
def change_me(user: SignedIn, changes: ChangedMe, session: DatabaseSession) -> Me:
    change_account(session, user, changes)

    return make_me(session, user)


@router.post("/me/deletion", status_code=HTTPStatus.NO_CONTENT)
def delete_me(
    user: SignedIn, check: PasswordCheck, session: DatabaseSession, response: Response
) -> None:
    delete_own_account(session, user, check.password)

    delete_cookie(response)


@router.put("/me/picture", max_body_size=MAX_PHOTO_BYTES)
def save_my_picture(
    user: SignedIn, photo: Annotated[bytes, Depends(read_photo)], session: DatabaseSession
) -> Me:
    save_picture(session, user, photo)

    return make_me(session, user)


@router.delete("/me/picture")
def delete_my_picture(user: SignedIn, session: DatabaseSession) -> Me:
    delete_picture(session, user)

    return make_me(session, user)


@router.get("/me/username")
def check_username(user: SignedIn, username: Username, session: DatabaseSession) -> UsernameAnswer:
    return UsernameAnswer(is_free=is_username_free(session, user, username))


@router.get("/{username}/picture", dependencies=[Depends(visitor(SEEN_PICTURES))])
def read_picture(username: str, session: DatabaseSession, request: Request) -> Response:
    return send_file(find_picture_file(session, username), request)


@router.get("/{username}")
def read_profile(viewer: ProfileVisitor, username: str, session: DatabaseSession) -> Profile:
    return read_profile_of(session, viewer, username)


@router.get("/{username}/songs")
def list_songs_of_person(
    viewer: ProfileVisitor, username: str, session: DatabaseSession, cursor: Cursor = None
) -> Page[SongCard]:
    return read_songs_of_person(session, viewer, username, cursor)


@router.get("/{username}/followers")
def list_followers(
    user: SignedIn, username: str, session: DatabaseSession, cursor: Cursor = None
) -> Page[PersonCard]:
    return read_followers(session, user, username, cursor)


@router.get("/{username}/following")
def list_following(
    user: SignedIn, username: str, session: DatabaseSession, cursor: Cursor = None
) -> Page[PersonCard]:
    return read_followed_people(session, user, username, cursor)


@router.put("/{username}/follow", status_code=HTTPStatus.NO_CONTENT)
def follow_person(user: SignedIn, username: str, session: DatabaseSession) -> None:
    follow(session, user, username)


@router.delete("/{username}/follow", status_code=HTTPStatus.NO_CONTENT)
def unfollow_person(user: SignedIn, username: str, session: DatabaseSession) -> None:
    unfollow(session, user, username)
