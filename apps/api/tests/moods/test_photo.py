from io import BytesIO

import pytest
from PIL import Image

from app.moods.photo import (
    MAX_PHOTO_BYTES,
    PhotoTooLargeError,
    UnreadablePhotoError,
    clean_photo,
)

ORIENTATION = 0x0112
TURNED_RIGHT = 6


def make_photo(file_format: str, size: tuple[int, int] = (40, 20)) -> bytes:
    exif = Image.Exif()
    exif[ORIENTATION] = TURNED_RIGHT

    photo = BytesIO()
    Image.new("RGB", size).save(photo, format=file_format, exif=exif)

    return photo.getvalue()


@pytest.mark.parametrize("file_format", ["JPEG", "PNG", "WEBP"])
def test_photo_is_turned_upright_and_loses_its_metadata(file_format: str) -> None:
    with Image.open(BytesIO(clean_photo(make_photo(file_format)))) as cleaned:
        assert cleaned.format == "JPEG"
        assert cleaned.size == (20, 40)
        assert not cleaned.getexif()


@pytest.mark.parametrize("photo", [b"", b"not a photo", make_photo("JPEG")[:100]])
def test_broken_photo_is_rejected(photo: bytes) -> None:
    with pytest.raises(UnreadablePhotoError):
        clean_photo(photo)


def test_other_picture_format_is_rejected() -> None:
    picture = BytesIO()
    Image.new("RGB", (4, 4)).save(picture, format="GIF")

    with pytest.raises(UnreadablePhotoError):
        clean_photo(picture.getvalue())


@pytest.mark.parametrize(
    "photo", [bytes(MAX_PHOTO_BYTES + 1), make_photo("PNG", size=(8000, 7000))]
)
def test_too_large_photo_is_rejected(photo: bytes) -> None:
    with pytest.raises(PhotoTooLargeError):
        clean_photo(photo)
