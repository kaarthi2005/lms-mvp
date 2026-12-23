# LMS MVP — consolidated final source package

Release candidate v0.6.0. Next.js App Router, strict TypeScript, PostgreSQL, Prisma and revocable opaque database sessions. **Not approved for production.** This package consolidates Phase 6; it does not imply closure of remaining functional or runtime verification gaps.

## Quick start (Node.js 22, PostgreSQL 16, Bash)

Create an empty disposable development database, then:

```sh
npm install
cp .env.example .env
```

Edit `.env`: set `DATABASE_URL` to your PostgreSQL connection URL, `APP_ORIGIN=http://localhost:3000`, independent `RATE_LIMIT_SECRET` and `CSRF_SECRET` (generate each with `openssl rand -hex 32`), `SEED_DEMO_ACCOUNTS=true`, and a unique `DEMO_PASSWORD` of 12–72 UTF-8 bytes. Keep `TRUST_PROXY_IP=false` locally.

```sh
npx prisma generate
npx prisma validate
npx prisma migrate deploy
NODE_ENV=development npm run db:seed
npm run test:unit
npm run typecheck
npm run lint -- --max-warnings=0
npm audit
npm run dev
```

Open http://localhost:3000. Demo users are admin, instructor, evaluator, learner1 and learner2 at demo.invalid; use the configured demo password. Review and commit the generated lockfile before using `npm ci` or Docker/CI.

In a second terminal, using only a disposable seeded database:

```sh
export LMS_TEST_ALLOW_WRITES=true LMS_TEST_ORIGIN=http://localhost:3000
read -rs -p 'Demo password: ' DEMO_PASSWORD; echo; export DEMO_PASSWORD
npm run test:integration
npx playwright install chromium
npm run test:e2e
```

The integration suite includes security assertions (`npm run test:security` runs the same suite). Stop the development server before building. The production environment requires an HTTPS APP_ORIGIN; for a build-only check use `APP_ORIGIN=https://build.invalid npm run build`. For actual production startup configure the real HTTPS origin and follow [deployment instructions](docs/DEPLOYMENT.md).

## Verification and remaining gaps

See [final verification log](docs/FINAL-verification.txt). Offline tests passed 10/10 and 107 TypeScript files parsed without syntax errors. Full `tsc --noEmit` failed with missing dependencies; build and full unit test commands failed because Next.js and tsx are not installed. npm registry DNS failed. No lockfile, runtime migration, integration/browser verification, dependency audit or deployment approval is available. Do not treat syntax checks as semantic compilation. Evaluator review notes, advanced reporting filters, dedicated repositories, concurrency testing, CSP/RSC verification and operational security checks remain outstanding. Historical phase notes below are retained for context; this section supersedes their setup and verification status.

---

# LMS Phase 2 foundation
Source-only delivery; no dependency installation, migration, build, lint or runtime test has been performed. Next.js App Router, PostgreSQL, Prisma, strict TypeScript, opaque revocable sessions. No JWT.

## Local setup
Use Node 22 and PostgreSQL 16+ with a dedicated development database. Copy `.env.example` to `.env`; set DATABASE_URL, APP_ORIGIN and a random RATE_LIMIT_SECRET (`openssl rand -hex 32`). Set SEED_DEMO_ACCOUNTS=true and a unique dev-only DEMO_PASSWORD (12–72 UTF-8 bytes). Never use this database or password in production.

```sh
npm install
npx prisma generate
npx prisma validate
npx prisma migrate deploy
NODE_ENV=development npm run db:seed
npm run typecheck
npm run lint -- --max-warnings=0
npm run build
npm audit
npm run dev
```
Commit the generated lockfile after reviewing dependency versions and audit. Use npm ci subsequently. Demo emails: admin, instructor, evaluator, learner1, learner2 at demo.invalid; all use your local DEMO_PASSWORD. Seed is insert-only for existing demo records; changing the password variable does not reset existing passwords.

## Smoke checks
```sh
curl -i http://localhost:3000/api/auth/me
curl -i -c cookies.txt -H 'Origin: http://localhost:3000' -H 'Content-Type: application/json' -d '{"email":"learner1@demo.invalid","password":"YOUR_DEV_PASSWORD"}' http://localhost:3000/api/auth/login
curl -i -b cookies.txt http://localhost:3000/api/auth/me
CSRF=$(curl -fsS -b cookies.txt http://localhost:3000/api/auth/csrf | node -pe 'JSON.parse(require("fs").readFileSync(0,"utf8")).data')
curl -i -b cookies.txt -H 'Origin: http://localhost:3000' -H "x-csrf-token: $CSRF" -X POST http://localhost:3000/api/auth/logout
curl -i -b cookies.txt http://localhost:3000/api/auth/me
```
Expected statuses: 401, 200, 200, 200, 401. Test registration with an extra role field (422), missing Origin (403), invalid credentials (401). Do not commit cookie jars. These are proposed checks, not executed tests.

## Boundaries and outstanding verification
- API handlers use shared validation/security helpers and Prisma directly in this foundation; extract services/repositories as later business modules grow.
- Strict origin checking is the CSRF control for mutations; no cross-origin credentialed CORS is enabled. Verify browser and proxy behavior. No separate CSRF token is implemented in this phase.
- Rate limits use account and global fixed windows; trusted-proxy IP throttling and expired-row cleanup remain deployment work. Global caps can cause denial of service; tune before release.
- CSP is restrictive and may block Next.js hydration; nonce-based CSP integration and browser verification are required before interactive UI deployment.
- Published quiz triggers and restrictive foreign keys are custom SQL; preserve them in future migrations. Verify concurrent publication/edit behavior and schema drift on real PostgreSQL. Future scoring must enforce attempt/enrollment/course/question consistency and immutable submitted answers.
- Guards are not standalone authorization for future writes: combine quiz edit guard with course ownership, and recheck authorization/state within transactions. Archived course read access does not grant mutation rights. Admin restore, evaluator notes, course/enrollment/progress/quiz routes, and role-change session revocation integration are deferred.
- Use a restricted runtime DB account separate from migration owner; append-only audit privileges, log retention, session cleanup and production monitoring remain deployment tasks.
- No production readiness or zero compiler/linter errors claimed. Automated tests and dependency audit are pending. No lockfile yet.

## Phase 3 — business APIs
All paths are under `/api` (not `/api/v1`). Mutations require the configured Origin and JSON bodies (use `{}` for action POSTs). DELETE has no body. List endpoints use `page` and `limit`. Course catalog is public; course details require authentication. Curriculum structure is draft-only; published quiz versions are immutable. Archived courses are readable by authorized staff and enrolled learners but cannot receive progress changes or new attempts. Admin restore returns a course to PUBLISHED. Lesson content is returned as plain text; never inject it as HTML. Rich Markdown rendering/sanitization is deferred to frontend phase. Quiz GET deliberately excludes answer flags for all roles; authoring responses can contain flags. New versions clone questions and options, and a published successor blocks new attempts on its predecessor. Existing attempts may finish while the course remains published. Reports are paginated, but advanced filters and dashboards are deferred. Services use serializable Prisma transactions; retry HTTP 409 RETRY_TRANSACTION when safe. The foundation's session/origin security remains in place; concurrent session revocation, proxy rate limits and CSP still require hardening and verification. No repository extraction or automated test suite yet.

### Phase 3 verification
Run `npm install`, `npx prisma generate`, `npx prisma validate`, `npx prisma migrate deploy`, `npm run db:seed` (dev only), `npm run typecheck`, `npm run lint -- --max-warnings=0`, `npm run build`, `npm audit`. npm registry DNS failed in the authoring environment; PostgreSQL executable was absent. TypeScript parser-only syntax checks are not semantic typechecking. No runtime verification was performed.

### Business endpoint inventory

| Method | Path |
|---|---|
| GET | `/api/attempts/[attemptId]` |
| POST | `/api/attempts/[attemptId]/submit` |
| GET | `/api/attempts/me` |
| POST | `/api/courses/[courseId]/archive` |
| POST | `/api/courses/[courseId]/enroll` |
| GET | `/api/courses/[courseId]/enrollments` |
| GET | `/api/courses/[courseId]/modules` |
| POST | `/api/courses/[courseId]/modules` |
| GET | `/api/courses/[courseId]/progress/me` |
| GET | `/api/courses/[courseId]/progress` |
| POST | `/api/courses/[courseId]/publish` |
| POST | `/api/courses/[courseId]/quizzes` |
| POST | `/api/courses/[courseId]/restore` |
| GET | `/api/courses/[courseId]/results` |
| GET | `/api/courses/[courseId]` |
| PATCH | `/api/courses/[courseId]` |
| GET | `/api/courses` |
| POST | `/api/courses` |
| GET | `/api/enrollments/me` |
| PUT | `/api/lessons/[lessonId]/progress` |
| GET | `/api/lessons/[lessonId]` |
| PATCH | `/api/lessons/[lessonId]` |
| DELETE | `/api/lessons/[lessonId]` |
| POST | `/api/modules/[moduleId]/lessons` |
| PATCH | `/api/modules/[moduleId]` |
| DELETE | `/api/modules/[moduleId]` |
| PATCH | `/api/questions/[questionId]` |
| DELETE | `/api/questions/[questionId]` |
| POST | `/api/quizzes/[quizId]/attempts` |
| POST | `/api/quizzes/[quizId]/publish` |
| POST | `/api/quizzes/[quizId]/questions` |
| GET | `/api/quizzes/[quizId]` |
| PATCH | `/api/quizzes/[quizId]` |
| POST | `/api/quizzes/[quizId]/versions` |

## Phase 4 — administration and browser UI

Cumulative source package. Run `npm install`, `npx prisma generate`, `npx prisma validate`, `npx prisma migrate deploy`, `npm run db:seed` (development only), then `npm run dev`. Existing schema is unchanged. Configure `.env` as above. Browse `/`, `/login`, `/register`, `/catalog`, `/dashboard`, `/admin`, `/courses/<uuid>`, `/quizzes/<uuid>`, `/history`.

New API: GET/POST `/api/admin/users`, PATCH `/api/admin/users/<uuid>`, GET `/api/admin/audit-logs`, GET/POST `/api/admin/assignments`, DELETE `/api/admin/assignments/<uuid>`, GET `/api/dashboard`, GET `/api/courses/<uuid>/quizzes`. Admin access changes revoke target sessions in the same transaction. Self changes and role changes for accounts with existing course/enrollment/assignment relationships are blocked. Admin assignments use UUIDs. Four role-specific views share `/dashboard` and scoped course pages. Lesson content is rendered as escaped plain text; rich Markdown is deferred. Quiz builder uses explicit options and correct-answer selection; learner player only receives safe question projections. Reports are paginated, but advanced filtering, attempt detail UI and evaluator notes remain pending. No new database migration.

Nonce CSP middleware is a proposed control requiring browser verification. Page reads use server-side session and scope checks, but multi-query page read races with concurrent permission revocation remain to be tested/hardened. Same-origin mutation protection is retained; session-bound CSRF tokens, trusted-proxy throttling, repository extraction and automated tests remain outstanding. No production readiness claim.

Verification: TypeScript parser only; npm registry DNS failed (EAI_AGAIN), PostgreSQL executable unavailable. No install, semantic typecheck, lint, build, browser test, migration or audit was executed. Run `npm run typecheck`, `npm run lint -- --max-warnings=0`, `npm run build`, `npm audit` locally. Test each demo role, cross-owner access, quiz answer confidentiality (including RSC payload), archive policy, session revocation, and CSP hydration before deployment.

## Phase 5
See [Phase 5 verification and release blockers](docs/PHASE5.md). New required environment variable: CSRF_SECRET (independent random secret, at least 32 characters). Authenticated API mutations now require an x-csrf-token header from GET /api/auth/csrf, in addition to Origin. Login and signup retain strict origin checks. The frontend request helper handles this automatically. Earlier curl examples must be updated accordingly. Run `npm run db:cleanup` periodically from a trusted scheduled job. Tests require an isolated seeded database.

## Phase 6 release candidate
See [deployment runbook](docs/DEPLOYMENT.md) and [verification report](docs/PHASE6-verification.txt). Docker/Compose, Caddy, GitHub Actions verification, least-privilege SQL, health endpoints, admin bootstrap and backup/restore scripts are included. A reviewed npm lockfile is required before Docker/CI; none could be generated offline. Deployment is not verified or approved.

## Release remediation update

Evaluator review notes now have a dedicated migration (`0002_evaluator_reviews`), scoped GET/PUT API and attempt detail page. Notes are staff-only, plain text, one per evaluator per submitted attempt. Apply migrations and reapply production grants before using the feature. This source change is not database-tested. `scripts/verify-release.sh` is a fail-fast verification helper for an isolated, already running and seeded test deployment; install Playwright Chromium first. Advanced reporting and repository extraction remain open.
