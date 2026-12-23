# Phase 5 verification and release blockers

Source changes: scoring/progress extraction, session-bound HMAC CSRF token, transactional session recheck, restricted Markdown renderer, opt-in trusted ingress IP throttling, cleanup command, Node test suites and Playwright dashboard tests.

## Run on an isolated development database
Set DATABASE_URL to a disposable PostgreSQL database; never use production. Set APP_ORIGIN=http://localhost:3000, CSRF_SECRET and RATE_LIMIT_SECRET to independent random secrets (32+ characters), SEED_DEMO_ACCOUNTS=true, DEMO_PASSWORD to a dev-only password, NODE_ENV=development. Install dependencies and commit the generated lockfile after review.

```
npm install
npx prisma generate
npx prisma validate
npx prisma migrate deploy
npm run db:seed
npm run test:unit
npm run typecheck
npm run lint -- --max-warnings=0
npm run build
npm audit
npx playwright install chromium
npm run dev
```
In another terminal export DEMO_PASSWORD and LMS_TEST_ALLOW_WRITES=true (and LMS_TEST_ORIGIN if needed). Run `npm run test:integration` and `npm run test:e2e`. Integration tests write persistent fixtures and share the seed accounts; reset the disposable DB between runs, especially if throttling triggers. `test:security` aliases integration, not a separate suite. The offline test uses the installed TypeScript compiler or TYPESCRIPT_PATH pointing to a global TypeScript module.

## Remaining blockers
- npm registry DNS failure; no dependency install, lockfile, semantic typecheck, lint, build, audit, PostgreSQL migration or browser execution verified.
- Session rechecks reduce but do not eliminate concurrent revocation/authorization races, especially multi-query server pages. Need concurrent integration tests and explicit transaction/locking policy.
- Markdown renderer intentionally disallows links/images/raw HTML; verify malicious payloads and RSC answer confidentiality in browser. CSP hydration remains unverified.
- IP rate limits require trusted ingress to overwrite x-lms-client-ip and block direct access; disabled by default. Schedule cleanup externally; do not assume automatic cleanup.
- Dedicated repositories, evaluator notes, advanced reporting filters, audit DB grants, full browser workflow and accessibility coverage remain open. No production readiness claim.
