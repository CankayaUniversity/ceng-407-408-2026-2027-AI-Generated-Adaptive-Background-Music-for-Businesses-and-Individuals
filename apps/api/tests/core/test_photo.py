from io import BytesIO
from zlib import crc32

import pytest
from PIL import Image

from app.core.errors import TooLarge
from app.core.photo import UnreadablePhotoError, clean_photo

ORIENTATION = 0x0112
TURNED_RIGHT = 6
WIDTH = 0x0100
WIDTH_AS_A_NUMBER = b"\x01\x00\x00\x04"
WIDTH_AS_A_TEXT = b"\x01\x00\x00\x02"
CAMERA = 0x010F
CAMERA_AS_A_TEXT = b"\x01\x0f\x00\x02\x00\x00\x00\x07"
CAMERA_AS_A_NUMBER = b"\x01\x0f\x00\x0b\x00\x00\x00\x01"


def make_photo(file_format: str, size: tuple[int, int] = (40, 20)) -> bytes:
    exif = Image.Exif()
    exif[ORIENTATION] = TURNED_RIGHT
    exif[WIDTH] = 40
    exif[CAMERA] = "camera"

    photo = BytesIO()
    Image.new("RGB", size).save(photo, format=file_format, exif=exif)

    return photo.getvalue()


@pytest.mark.parametrize("file_format", ["JPEG", "PNG", "WEBP"])
def test_photo_is_turned_upright_and_loses_its_metadata(file_format: str) -> None:
    cleaned = clean_photo(make_photo(file_format))

    assert (cleaned.mode, cleaned.size) == ("RGB", (20, 40))
    assert not cleaned.getexif()
    assert cleaned.info == {}


def test_a_picture_with_holes_gets_a_white_paper() -> None:
    picture = BytesIO()
    Image.new("RGBA", (4, 4), (0, 0, 0, 0)).save(picture, format="PNG")

    assert clean_photo(picture.getvalue()).getpixel((0, 0)) == (255, 255, 255)


@pytest.mark.parametrize(
    "photo",
    [
        b"",
        b"not a photo",
        make_photo("JPEG")[:100],
        make_photo("WEBP").replace(b"MM\x00*", b"MMo*"),
        make_photo("WEBP").replace(WIDTH_AS_A_NUMBER, WIDTH_AS_A_TEXT),
        make_photo("WEBP").replace(CAMERA_AS_A_TEXT, CAMERA_AS_A_NUMBER),
        make_photo("PNG").replace(b"IDAT", b"ID\x00T"),
        b"\x89PNG\r\n\x1a\n" + bytes(4) + b"IHDR" + crc32(b"IHDR").to_bytes(4),
    ],
    ids=[
        "nothing",
        "no photo",
        "half a photo",
        "no metadata",
        "wrong metadata",
        "number as a name",
        "no part",
        "short part",
    ],
)
def test_broken_photo_is_rejected(photo: bytes) -> None:
    with pytest.raises(UnreadablePhotoError):
        clean_photo(photo)


def test_other_picture_format_is_rejected() -> None:
    picture = BytesIO()
    Image.new("RGB", (4, 4)).save(picture, format="GIF")

    with pytest.raises(UnreadablePhotoError):
        clean_photo(picture.getvalue())


def test_a_photo_with_too_many_pixels_is_rejected() -> None:
    with pytest.raises(TooLarge):
        clean_photo(make_photo("PNG", size=(8000, 7000)))
