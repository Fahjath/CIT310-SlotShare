# SlotShare — CIT310

Phase 04, Step 4.2 database implementation, v0.2.0. Synthetic-data-only academic specialist appointment and cancellation-slot recovery demonstrator.

**Scope now:** working React/Vite + NestJS bilingual application shell, public liveness route, migrated PostgreSQL schemas, typed Drizzle mappings, restricted runtime grants, deterministic demo fixtures and real database verification. Business HTTP routes, login, booking services, recovery worker, notification delivery, simulation execution and dashboards are still upcoming. Approved OpenAPI 1.1.0 is the target (1/91 routes implemented).

## Start the team development environment

Install Git, Node.js 24.24.0 (see .nvmrc), npm 11.21.3 and Docker/Compose. Clone the included Git bundle (`git clone SlotShare_Phase04_Database_Implementation_v0.2.0.bundle slotshare`), or open the source directory in the ZIP.

```sh
npm ci
npm run preflight
npm run setup:env
npm run verify
npm run db:up
npm run db:migrate
npm run db:seed
npm run db:verify
npm run db:smoke
npm run dev
```

Open http://127.0.0.1:5173. Vite proxies /api to http://127.0.0.1:3000. GET /api/v1/health/live returns `{"status":"OK"}` (liveness only, not DB readiness). Ctrl+C stops the application. Run `npm run db:down` to stop the databases while preserving volumes. Do not delete volumes containing work. A populated .env is private and ignored; no credentials are distributed.

The database containers use PostgreSQL 18.7 with separate instances, networks, volumes, runtime roles and passwords. Ports 55432/55433 bind to loopback. Admin credentials are used only by migration, seed and administrative verification scripts. Runtime clients receive scoped SELECT/INSERT/UPDATE and narrowly allowed maintenance DELETE privileges. They do not own domain schema or migration metadata. Both admin and runtime endpoints are validated as local PostgreSQL 18 connections. The native SQL migrations are the schema authority; never run the baseline design SQL directly or use Drizzle Kit push.

## Database development

- Migrations: `packages/db/migrations/{operational,simulation}/0001_schema.sql` and `0002_runtime_grants.sql`. SHA-256 journal, one transaction per scope invocation, serialized advisory lock, refuses modified or missing migration history. Future migrations append sequential filenames; do not edit already-applied SQL. Separate databases intentionally do not share a distributed transaction.
- ORM: `packages/db/src/schema/{operational,simulation}.ts`. Typed table/view/column/PK/default/identity mappings generated from PostgreSQL catalogs. Native SQL owns all foreign keys, checks, exclusion constraints, indexes and grants. Regenerate in disposable native clusters using `npm run db:schema:native` and review diffs.
- Fixtures: `scripts/database/seed.mjs` creates one deterministic, fixed-clock fixture version. The seed requires a migrated, empty database; repeats skip the recorded checksum; changed fixture or untracked data refuses. All identifiers/names/addresses are fictional; accounts are inactive with unusable hashes, no sessions or external email delivery. The synthetic fixture clock is 2027-01-11 09:00 Asia/Colombo, not wall clock. Pending FIFO/FAIR paired runs are inputs only. Login test accounts will be set up separately in Step 4.3.
- `npm run db:verify` checks the migrated schema and exact initial fixture scenario (run before domain/user data changes). It is not a general production health check.
- `npm run db:test:disposable` is for **disposable synthetic test databases only**. It intentionally introduces bad migrations, invalid writes and concurrent temporary bookings; never run it against a persistent development or clinical database. In CI, run on fresh disposable Compose volumes.
- Linux/macOS native alternative: set PG_BIN_DIR to a trusted PostgreSQL 18 binary directory (and its library path if needed), as a non-root user. Run `npm run db:test:native`. It creates two throwaway instances on ephemeral loopback ports, performs all tests including cold physical copy/restore to fresh test instance ports, and cleans them up. No native PostgreSQL distribution or data directory is included in the archive. `npm run db:smoke:native` remains the older connection-only probe.
- Backups tested here are clean-shutdown physical copies within compatible PostgreSQL 18.7 test environments. Production point-in-time recovery and offsite retention are outside the current gate.

## Repository structure

| Path | Responsibility |
|---|---|
| apps/web | React/Vite frontend, English/Tamil shell |
| apps/api | NestJS HTTP application, liveness only |
| apps/worker | Independent inactive pg-boss factories; no queue execution |
| packages/contracts | Shared URL, locale, role and liveness types |
| packages/config | Local endpoint validation |
| packages/db | Drizzle typed schema, native migrations, connections |
| packages/i18n | Versioned en/ta translation resources |
| scripts/database | Native migration, fixture, catalog verification and integration test code |
| infra/postgres | Local development role bootstrap |
| docs/baseline | Immutable approved references and trace |
| docs/verification | Step 4.1/4.2 evidence |
| .github/workflows | CI recipe; remote execution not observed here |

## Team working agreement

Main is the local baseline. Use feature branches, pull requests, at least one peer reviewer and green CI once a shared private Git remote is provisioned. Member 1 leads platform/identity/security, Member 2 domain/database/recovery, Member 3 bilingual UI/evaluation/quality. Review cross-boundary changes together. Never commit populated environments, real health records or secrets. No new dependencies were added for Step 4.2. Exact npm lockfile remains the source of reproducible installations.

Before a later deployment, build and review actual API authorization, consent locking/revalidation, release and recovery transactions, expiry/retry, and queue-schema provisioning; current database constraints do not replace these service rules. Evidence is local academic development evidence, not clinical stakeholder approval or production readiness.
