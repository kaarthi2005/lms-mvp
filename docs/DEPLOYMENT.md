# Phase 6 deployment runbook (release candidate)

## Prerequisites and release gates
Linux host with Docker Engine and Compose v2, DNS pointing to host, inbound TCP 80/443, encrypted storage and offsite backup destination. Generate and review package-lock.json with `npm install` on a trusted workstation; commit it. Docker and CI intentionally fail closed without it. Pin reviewed container digests and GitHub action commit SHAs before production. CI is verification only; deployment is manual, not automatic. Enable branch protection requiring the verify job. No production secrets belong in GitHub workflow or image layers.

## First installation
Copy deploy/production.env.example to .env.production (chmod 600). Set LMS_DOMAIN to your hostname and APP_ORIGIN to its exact HTTPS origin. Generate independent 32-byte hex secrets with `openssl rand -hex 32`. Use strong distinct database passwords; URL-encode passwords in URLs. OWNER_DATABASE_URL uses lms_owner@db:5432/lms; APP_DATABASE_URL uses lms_runtime@db:5432/lms. The initial Postgres container owner is a superuser; only operations staff may access it. For managed production use a separate non-superuser migration owner after provisioning extensions. Docker administrators are trusted. Never expose DB or app ports directly.

Run from project root:

```sh
docker compose --env-file .env.production config --quiet
docker compose --env-file .env.production up -d db
docker compose --env-file .env.production run --rm migrate
docker compose --env-file .env.production exec db psql -U lms_owner -d lms
```
In interactive psql create runtime role with `CREATE ROLE lms_runtime LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;` then `\password lms_runtime` and `\q`. Use the password from APP_DATABASE_URL. Do not repeat role creation on upgrades.

```sh
docker compose --env-file .env.production exec -T db psql -U lms_owner -d lms < deploy/permissions.sql
docker compose --env-file .env.production run --rm -e BOOTSTRAP_ADMIN_EMAIL -e BOOTSTRAP_ADMIN_PASSWORD migrate npm run db:bootstrap-admin
```
Export bootstrap email and password securely in the invoking shell first (use `read -rs BOOTSTRAP_ADMIN_PASSWORD; export BOOTSTRAP_ADMIN_PASSWORD`); unset both immediately afterwards. The bootstrap refuses to create a second admin. Do not seed demo data. Then:

```sh
docker compose --env-file .env.production up -d --build app proxy
docker compose --env-file .env.production ps
curl -fsS https://YOUR_DOMAIN/api/health/live
curl -fsS https://YOUR_DOMAIN/api/health/ready
```
Readiness checks role-table access and initialization, not all tables or permissions. Check real login, protected pages, HTTPS cookies, CSP, CSRF and all role workflows before traffic. Runtime is non-root, read-only except tmpfs, with no Linux capabilities. Caddy terminates TLS. IP throttling remains disabled until a trusted ingress design is tested; account/global limits remain. Set external uptime alerts and resource limits appropriate to load. No automatic restart on unhealthy status alone.

## Permissions and audit
Runtime has explicit table grants, no DDL, no migration-table access, no audit UPDATE/DELETE/TRUNCATE, no role-table writes. Owner/superuser can still alter audit data; export logs to protected external storage for stronger tamper evidence. Reapply grants after migrations and test actual runtime permissions. This is not row-level security; app authorization remains mandatory. Test runtime denial of `UPDATE "AuditLog" SET event=event`, `DELETE FROM "AuditLog"`, and `CREATE TABLE forbidden(id int)` on a disposable database. Verify normal app operations under runtime credentials.

## Backup and recovery
Run `scripts/backup.sh` daily via a restricted scheduler; copy dump and checksum to encrypted offsite storage, restrict access and set retention with policy approval. Dumps contain sensitive user data and hashes. SHA256 detects accidental corruption, not malicious replacement. Run `scripts/restore-drill.sh backups/FILE.dump` periodically on an isolated staging deployment, never on a capacity-constrained production host. It restores into a temporary database, checks counts and drops it. For real recovery stop app/proxy, provision a new database/host, verify checksum, restore with `pg_restore --exit-on-error --single-transaction --no-owner --no-acl`, recreate roles and reapply permissions (adjust database name in SQL), revoke all restored sessions as owner, rotate secrets, validate data and smoke tests, then switch traffic. Never overwrite the only good copy. Proposed RPO 24h/RTO 4h, not demonstrated; measure drills. Daily dumps do not provide PITR; configure WAL archiving if needed.

## Maintenance and rollback
Schedule `docker compose --env-file .env.production run --rm migrate npm run db:cleanup` using runtime DATABASE_URL override, not owner, e.g. export DATABASE_URL from secure runtime configuration and pass `-e DATABASE_URL`. Monitor backup failures, disk, latency, 5xx, certificate renewal and audit events. Before upgrades take backup, test migration in staging, stop writes if needed, apply migration, reapply permissions, deploy reviewed image. Roll back application only if schema compatible; otherwise restore into a separate database and account for lost writes. Keep previous image digest and migration manifest. No automatic destructive rollback.

## Remaining gates
Production HTTPS browser tests, least-privilege integration tests, concurrent authorization and quiz trigger tests, malicious Markdown/RSC confidentiality, accessibility, load, dependency audit, backup restore and actual CI execution remain unverified. Evaluator notes, advanced report filters and repository extraction remain incomplete from prior phases. No production approval until resolved.
