#!/usr/bin/env bash
set -euo pipefail
umask 077
mkdir -p backups
file="backups/lms-$(date -u +%Y%m%dT%H%M%SZ).dump"
tmp=$(mktemp "${file}.XXXXXX")
trap 'rm -f "$tmp"' EXIT
docker compose --env-file .env.production exec -T db pg_dump -U lms_owner -d lms -Fc > "$tmp"
test -s "$tmp"
docker compose --env-file .env.production exec -T db pg_restore --list < "$tmp" >/dev/null
mv "$tmp" "$file"
sha256sum "$file" > "$file.sha256"
printf '%s\n' "$file"
