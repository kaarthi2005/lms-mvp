#!/usr/bin/env bash
set -euo pipefail
file=${1:?Usage: restore-drill.sh backups/file.dump}
sha256sum -c "$file.sha256"
compose=(docker compose --env-file .env.production)
name="lms_restore_$(date +%s)_$$"
"${compose[@]}" exec -T db createdb -U lms_owner "$name"
trap '"${compose[@]}" exec -T db dropdb -U lms_owner "$name"' EXIT
"${compose[@]}" exec -T db pg_restore -U lms_owner --exit-on-error --single-transaction --no-owner --no-acl -d "$name" < "$file"
"${compose[@]}" exec -T db psql -U lms_owner -d "$name" -v ON_ERROR_STOP=1 -c 'SELECT count(*) FROM "Role";' -c 'SELECT count(*) FROM "Course";'
