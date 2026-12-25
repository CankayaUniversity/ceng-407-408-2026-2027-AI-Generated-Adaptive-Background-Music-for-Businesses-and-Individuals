#!/usr/bin/env bash

set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

if [[ $# -lt 1 || $# -gt 2 ]]; then
  echo "Use: scripts/create-admin.sh <email> [web address]"
  exit 1
fi

docker compose exec api python -m app.auth.invite_admin "$@"
