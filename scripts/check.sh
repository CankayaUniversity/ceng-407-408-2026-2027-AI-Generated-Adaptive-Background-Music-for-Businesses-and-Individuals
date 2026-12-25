#!/usr/bin/env bash

set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

part="${1:-all}"

browser_project=adaptive-music-check-browser

export COMPOSE_PATH_SEPARATOR=,
export COMPOSE_FILE=compose.yaml,compose.override.yaml,compose.check.yaml
export COMPOSE_PROJECT_NAME=adaptive-music-check-code
export WEB_PORT=0

names=()
processes=()

start() {
  names+=("$1")
  shift

  "$@" > "$logs/${#names[@]}" 2>&1 &

  processes+=("$!")
}

wait_for_all() {
  local failed="" index

  for index in "${!names[@]}"; do
    if wait "${processes[index]}"; then
      echo "passed  ${names[index]}"
    else
      echo "FAILED  ${names[index]}"
      cat "$logs/$((index + 1))"
      failed+="  ${names[index]}"$'\n'
    fi
  done

  if [[ -n "$failed" ]]; then
    printf '\nThese checks failed:\n%s' "$failed"
    exit 1
  fi
}

wants() {
  [[ "$part" == all || "$part" == "$1" ]]
}

browser_compose() {
  docker compose --progress quiet --project-name "$browser_project" \
    --file compose.yaml --file compose.check.yaml --profile tests "$@"
}

run_in() {
  local service="$1"
  shift

  docker run --rm --network none "$COMPOSE_PROJECT_NAME-$service" "$@"
}

refuse() {
  local output="$1" pattern="$2" example="$3" status=0
  shift 3

  if ! grep --quiet --extended-regexp -e "$pattern" <<< "$example"; then
    echo "The check does not find a wrong example."
    return 1
  fi

  git grep --untracked -I "$output" --extended-regexp -e "$pattern" -- "$@" || status=$?

  [[ "$status" -eq 1 ]]
}

refuse_comments() {
  refuse --line-number '(^|[[:space:]])#([^!]|![^/]|$)' "$(printf 'port: 3000 %s web' '#')" \
    '*.sh' '*.toml' '*.yaml' '*.yml' '*Dockerfile*' Caddyfile '*ignore' .gitattributes
}

refuse_secrets() {
  local start='(^|[^A-Za-z0-9])'

  refuse --name-only '-----BEGIN ([A-Z]+ )*PRIVATE KEY-----' \
    "$(printf -- '-----BEGIN %s KEY-----' PRIVATE)" .
  refuse --name-only "${start}sk[-_][A-Za-z0-9_-]{20,}" "$(printf 'key=sk-%020d' 0)" .
  refuse --name-only "${start}AIza[A-Za-z0-9_-]{35}" "$(printf 'key=AIza%035d' 0)" .
  refuse --name-only "${start}GOCSPX-[A-Za-z0-9_-]{20,}" "$(printf 'key=GOCSPX-%020d' 0)" .
  refuse --name-only "${start}gh[opsur]_[A-Za-z0-9]{36}" "$(printf 'key=ghp_%036d' 0)" .
  refuse --name-only "${start}github_pat_[A-Za-z0-9_]{40,}" "$(printf 'key=github_pat_%040d' 0)" .
}

start_web_checks() {
  start "web lint" run_in web npm run lint
  start "web types" run_in web npm run types
  start "web unit tests" run_in web npm run test
}

start_api_checks() {
  docker compose --progress quiet create api

  start "api lint" run_in api sh -c 'ruff check --ignore-noqa && ruff format --check'
  start "api types" run_in api mypy
  start "api tests" docker compose --progress quiet run --rm -T api sh -c 'alembic check && pytest'
  start "types of the API in the web app" scripts/create-types.sh check
}

run_browser_tests() {
  if ! browser_compose up --detach --wait caddy worker; then
    browser_compose logs
    return 1
  fi

  browser_compose run --rm browser-tests
}

clean_up() {
  docker compose --progress quiet down --timeout 0 --volumes
  browser_compose down --timeout 0 --volumes

  for project in "$COMPOSE_PROJECT_NAME" "$browser_project"; do
    docker image prune --force --filter "label=com.docker.compose.project=$project" > /dev/null
  done

  rm -rf "$logs"
}

case "$part" in
  all | web | api | browser) ;;
  *)
    echo "Use: scripts/check.sh [web | api | browser]"
    exit 1
    ;;
esac

scripts/create-secrets.sh > /dev/null

logs="$(mktemp -d)"

trap clean_up EXIT

start "no comments in scripts and settings" refuse_comments
start "no secrets in the repository" refuse_secrets

if wants api; then
  docker compose --progress quiet build api migrations web
elif wants web; then
  docker compose --progress quiet build web
fi

if wants web; then
  start_web_checks
fi

if wants api; then
  start_api_checks
fi

if wants browser; then
  start "images for the browser tests" browser_compose build
fi

wait_for_all

if wants browser && ! run_browser_tests; then
  echo "FAILED  browser tests"
  exit 1
fi

echo "All checks passed."
