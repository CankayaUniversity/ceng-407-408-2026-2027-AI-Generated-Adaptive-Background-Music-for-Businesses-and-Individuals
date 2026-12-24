from http import HTTPStatus
from io import BytesIO

from PIL import Image, ImageOps

from app.core.errors import AppError

MAX_PHOTO_BYTES = 10 * 1024 * 1024
MAX_PHOTO_PIXELS = 50_000_000
PHOTO_FORMATS = ("JPEG", "PNG", "WEBP")


class PhotoTooLargeError(AppError):
    status = HTTPStatus.CONTENT_TOO_LARGE
    code = "photo_too_large"


class UnreadablePhotoError(AppError):
    status = HTTPStatus.UNPROCESSABLE_CONTENT
    code = "unreadable_photo"


def clean_photo(photo: bytes) -> bytes:
    if len(photo) > MAX_PHOTO_BYTES:
        raise PhotoTooLargeError

    try:
        with Image.open(BytesIO(photo), formats=PHOTO_FORMATS) as image:
            return save_without_metadata(image)
    except Image.DecompressionBombError:
        raise PhotoTooLargeError from None
    except OSError:
        raise UnreadablePhotoError from None


def save_without_metadata(image: Image.Image) -> bytes:
    if image.width * image.height > MAX_PHOTO_PIXELS:
        raise PhotoTooLargeError

    upright = ImageOps.exif_transpose(image).convert("RGB")
    upright.info.clear()

    cleaned = BytesIO()
    upright.save(cleaned, format="JPEG", quality=85)

    return cleaned.getvalue()
