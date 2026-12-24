from typing import Any, Protocol

import httpx2
from openai import OpenAI

TIMEOUT_SECONDS = 20


class LanguageModel(Protocol):
    def ask_about_photo(self, instructions: str, photo_url: str) -> str: ...


class OpenAiLanguageModel:
    def __init__(
        self,
        address: str,
        key: str,
        model: str,
        extra_fields: dict[str, Any] | None = None,
        http_client: httpx2.Client | None = None,
    ) -> None:
        self.model = model
        self.extra_fields = extra_fields
        self.client = OpenAI(
            base_url=address,
            api_key=key,
            timeout=TIMEOUT_SECONDS,
            max_retries=0,
            http_client=http_client,
        )

    def ask_about_photo(self, instructions: str, photo_url: str) -> str:
        response = self.client.chat.completions.create(
            model=self.model,
            messages=[
                {"role": "system", "content": instructions},
                {
                    "role": "user",
                    "content": [{"type": "image_url", "image_url": {"url": photo_url}}],
                },
            ],
            response_format={"type": "json_object"},
            extra_body=self.extra_fields,
        )

        return response.choices[0].message.content or ""
