from app.document.html import show


def test_a_value_is_text_and_never_part_of_the_page() -> None:
    name = '<script>"&'

    assert show(t"<p>{name}</p>") == "<p>&lt;script&gt;&quot;&amp;</p>"
    assert show(t"<ul>{[t'<li>{word}</li>' for word in ('a', '<b>')]}</ul>") == (
        "<ul><li>a</li><li>&lt;b&gt;</li></ul>"
    )
