import struct
from http import HTTPStatus
from io import BytesIO

from fastapi import Request
from PIL import Image, ImageOps

from app.core.errors import AppError, TooLarge

MAX_PHOTO_BYTES = 10 * 1024 * 1024
MAX_PHOTO_PIXELS = 50_000_000
PHOTO_FORMATS = ("JPEG", "PNG", "WEBP")
PAPER = "white"

ERRORS_OF_A_BROKEN_PHOTO = (
    AttributeError,
    OSError,
    SyntaxError,
    TypeError,
    ValueError,
    struct.error,
)


class UnreadablePhotoError(AppError):
    status = HTTPStatus.UNPROCESSABLE_CONTENT
    code = "unreadable_photo"


async def read_photo(request: Request) -> bytes:
    return await request.body()


def clean_photo(photo: bytes) -> Image.Image:
    try:
        with Image.open(BytesIO(photo), formats=PHOTO_FORMATS) as image:
            return copy_without_metadata(image)
    except Image.DecompressionBombError:
        raise TooLarge from None
    except ERRORS_OF_A_BROKEN_PHOTO:
        raise UnreadablePhotoError from None


def copy_without_metadata(image: Image.Image) -> Image.Image:
    if image.width * image.height > MAX_PHOTO_PIXELS:
        raise TooLarge

    upright = ImageOps.exif_transpose(image)

    if upright.has_transparency_data:
        upright = put_on_paper(upright)

    cleaned = upright.convert("RGB")
    cleaned.info.clear()

    return cleaned


def put_on_paper(image: Image.Image) -> Image.Image:
    layer = image.convert("RGBA")
    paper = Image.new("RGB", image.size, PAPER)
    paper.paste(layer, mask=layer)

    return paper
