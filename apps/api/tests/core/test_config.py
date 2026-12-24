import json
from pathlib import Path

import pytest
from pydantic import ValidationError

from app.core import config


def test_a_broken_storage_file_does_not_show_the_key(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    broken_user = {"accesKey": "example-user", "secretKey": "example-key"}
    users = {"identities": [{"credentials": [broken_user]}]}

    (tmp_path / "storage_users").write_text(json.dumps(users), encoding="utf-8")
    monkeypatch.setattr(config, "SECRETS_FOLDER", tmp_path)

    with pytest.raises(ValidationError) as failure:
        config.read_storage_user()

    assert "example-key" not in str(failure.value)
