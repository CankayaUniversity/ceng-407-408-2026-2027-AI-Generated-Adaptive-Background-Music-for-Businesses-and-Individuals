#!/usr/bin/env bash

set -euo pipefail

project_folder="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
secrets_folder="$project_folder/secrets"

save_secret() {
  local name="$1"
  local value="$2"
  local file="$secrets_folder/$name"

  if [[ -e "$file" ]]; then
    echo "kept     secrets/$name"
    return
  fi

  printf '%s' "$value" > "$file"
  chmod 644 "$file"

  echo "created  secrets/$name"
}

database_password="$(openssl rand -hex 32)"
encryption_key="$(openssl rand -base64 32 | tr '+/' '-_')"
storage_access_key="$(openssl rand -hex 10)"
storage_secret_key="$(openssl rand -hex 32)"

storage_users="$(
  cat <<JSON
{
  "identities": [
    {
      "name": "app",
      "credentials": [
        { "accessKey": "$storage_access_key", "secretKey": "$storage_secret_key" }
      ],
      "actions": ["Admin", "Read", "List", "Tagging", "Write"]
    }
  ]
}
JSON
)"

mkdir -p "$secrets_folder"
chmod 700 "$secrets_folder"

save_secret database_password "$database_password"
save_secret encryption_keys "$encryption_key"
save_secret storage_users.json "$storage_users"

echo
echo "Keep a copy of secrets/encryption_keys in a different place."
echo "Without this file, nobody can read the saved API keys."
