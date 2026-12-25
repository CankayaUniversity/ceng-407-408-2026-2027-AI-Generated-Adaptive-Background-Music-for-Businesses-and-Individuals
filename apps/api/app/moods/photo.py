from io import BytesIO

from app.core.photo import clean_photo


def write_jpeg(photo: bytes) -> bytes:
    cleaned = BytesIO()
    clean_photo(photo).save(cleaned, format="JPEG", quality=85)

    return cleaned.getvalue()
