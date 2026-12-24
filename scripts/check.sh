#!/usr/bin/env bash

set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

part="${1:-all}"

export COMPOSE_PROJECT_NAME="adaptive-music-check-$part"
export WEB_PORT=0

check_web() {
  docker compose build --quiet web

  docker compose run --rm --no-deps web npm run check
}

check_api() {
  docker compose build --quiet api migrations

  docker compose run --rm api \
    sh -c 'ruff check --ignore-noqa && ruff format --check && mypy && alembic check && pytest'

  scripts/create-types.sh check
}

check_browser() {
  docker compose --file compose.yaml --profile tests build --quiet

  if ! docker compose --file compose.yaml up --detach --wait; then
    docker compose --file compose.yaml logs
    exit 1
  fi

  docker compose --file compose.yaml run --rm browser-tests
}

remove_containers() {
  docker compose --file compose.yaml --profile tests down --rmi local --volumes
}

scripts/create-secrets.sh

trap remove_containers EXIT

case "$part" in
  all)
    check_web
    check_api
    check_browser
    ;;
  web | api | browser)
    "check_$part"
    ;;
  *)
    echo "Use: scripts/check.sh [web | api | browser]"
    exit 1
    ;;
esac
