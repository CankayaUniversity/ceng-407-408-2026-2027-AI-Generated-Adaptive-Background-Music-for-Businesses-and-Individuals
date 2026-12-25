from io import BytesIO

from PIL import Image

from app.moods.photo import write_jpeg


def test_the_photo_of_a_room_becomes_a_jpeg() -> None:
    photo = BytesIO()
    Image.new("RGB", (40, 20)).save(photo, format="PNG")

    with Image.open(BytesIO(write_jpeg(photo.getvalue()))) as cleaned:
        assert (cleaned.format, cleaned.size) == ("JPEG", (40, 20))
        assert not cleaned.getexif()
