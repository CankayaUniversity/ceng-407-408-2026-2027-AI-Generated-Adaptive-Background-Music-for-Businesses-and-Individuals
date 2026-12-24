from io import BytesIO

from PIL import Image, ImageOps

MAX_PHOTO_BYTES = 10 * 1024 * 1024
MAX_PHOTO_PIXELS = 50_000_000
PHOTO_FORMATS = ("JPEG", "PNG", "WEBP")


class PhotoTooLargeError(Exception):
    pass


class UnreadablePhotoError(Exception):
    pass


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
