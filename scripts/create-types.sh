#!/usr/bin/env bash

set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

if [[ -z "${COMPOSE_PROJECT_NAME:-}" ]]; then
  export COMPOSE_PROJECT_NAME=adaptive-music-types

  trap 'docker compose --progress quiet down --rmi local --volumes' EXIT
fi

action="${1:-}"
types_file=apps/web/src/lib/api/schema.ts

run_in() {
  docker compose --progress quiet run --rm --no-deps -T "$@"
}

read_schema() {
  run_in api python -c '
import contextlib
import json
import sys

with contextlib.redirect_stdout(sys.stderr):
    from app.main import app

    schema = app.openapi()

print(json.dumps(schema))
'
}

make_types() {
  run_in web sh -c "set -o pipefail
    node_modules/.bin/openapi-typescript --alphabetize --default-non-nullable=false |
      node_modules/.bin/prettier --stdin-filepath ${types_file#apps/web/}"
}

case "$action" in
  "" | check) ;;
  *)
    echo "Use: scripts/create-types.sh [check]"
    exit 1
    ;;
esac

docker compose --progress quiet build api web

schema="$(read_schema)"
types="$(make_types <<< "$schema")"

if [[ -z "$action" ]]; then
  mkdir -p "$(dirname "$types_file")"
  printf '%s\n' "$types" > "$types_file"
elif ! diff --unified "$types_file" - <<< "$types"; then
  echo "$types_file is old. Run scripts/create-types.sh and commit the file."
  exit 1
fi
