from typing import Annotated

import pytest
from pydantic import TypeAdapter, ValidationError

from app.core.schemas import text

SHORT_TEXT: TypeAdapter[str] = TypeAdapter(Annotated[str, text(8)])


@pytest.mark.parametrize("value", ["çay\nsu", "\N{HOT BEVERAGE}\t%_\\", "  12345678  "])
def test_a_text_keeps_all_characters_that_the_database_can_save(value: str) -> None:
    assert SHORT_TEXT.validate_python(value) == value.strip()


@pytest.mark.parametrize("value", ["", "   ", "123456789", "\x00", "a\x00b", "a\n\x00"])
def test_a_text_without_content_and_a_text_that_nobody_can_save_are_refused(value: str) -> None:
    with pytest.raises(ValidationError):
        SHORT_TEXT.validate_python(value)
