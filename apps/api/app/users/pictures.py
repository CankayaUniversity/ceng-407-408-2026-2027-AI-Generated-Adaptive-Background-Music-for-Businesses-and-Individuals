from datetime import timedelta
from io import BytesIO

from PIL import ImageOps
from sqlalchemy.orm import Session

from app.clients.files import delete_files_later
from app.clients.storage import FileType, create_file_name, save_file
from app.core.errors import NotFound
from app.core.limits import Limit, count_attempt
from app.core.photo import clean_photo
from app.users.models import User
from app.users.people import find_person
from app.users.service import lock_person

PICTURE_SIZE = (512, 512)
PICTURES_OF_AN_ACCOUNT = Limit(name="pictures", attempts=4, period=timedelta(minutes=1))


def make_picture(photo: bytes) -> bytes:
    picture = BytesIO()
    ImageOps.fit(clean_photo(photo), PICTURE_SIZE).save(picture, format="WEBP", quality=85)

    return picture.getvalue()


def replace_picture(session: Session, user_id: int, file_name: str | None) -> None:
    user = lock_person(session, user_id)

    if user.picture_file is not None:
        delete_files_later(session, [user.picture_file])

    user.picture_file = file_name
    session.flush()


def save_picture(session: Session, user: User, photo: bytes) -> None:
    count_attempt(PICTURES_OF_AN_ACCOUNT, str(user.public_id))

    user_id = user.id
    file_name = create_file_name()

    session.commit()

    save_file(file_name, make_picture(photo), FileType.WEBP)

    try:
        replace_picture(session, user_id, file_name)
    except NotFound:
        delete_files_later(session, [file_name])
        session.commit()
        raise

    session.commit()


def delete_picture(session: Session, user: User) -> None:
    replace_picture(session, user.id, None)

    session.commit()


def find_picture_file(session: Session, username: str) -> str:
    person = find_person(session, username)

    if person.picture_file is None:
        raise NotFound

    return person.picture_file
