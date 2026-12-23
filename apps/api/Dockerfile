FROM ghcr.io/astral-sh/uv:0.13-python3.14-trixie-slim AS packages

WORKDIR /api

ENV PATH="/api/.venv/bin:$PATH" UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy UV_PYTHON_DOWNLOADS=never

COPY pyproject.toml uv.lock ./

RUN uv sync --locked --no-dev


FROM packages AS development

ENV PYTHONDONTWRITEBYTECODE=1

RUN uv sync --locked

COPY . .

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--no-server-header", "--reload"]


FROM python:3.14-slim-trixie AS production

WORKDIR /api

ENV PATH="/api/.venv/bin:$PATH"

COPY --from=packages /api/.venv ./.venv
COPY pyproject.toml ./
COPY migrations ./migrations
COPY app ./app

USER nobody

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--no-server-header"]
