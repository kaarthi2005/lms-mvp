#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
: "${LMS_TEST_ALLOW_WRITES:?Set to true only for an isolated test deployment}"
[[ "$LMS_TEST_ALLOW_WRITES" == true ]]
[[ -f package-lock.json ]] || { echo 'Generate and review package-lock.json with npm install first'; exit 1; }
npm ci
npx prisma generate
npx prisma validate
npm run typecheck
npm run lint -- --max-warnings=0
npm run test:unit
npm audit
APP_ORIGIN=https://build.invalid npm run build
# The separately running test server must use a disposable seeded database.
npm run test:integration
npm run test:e2e
