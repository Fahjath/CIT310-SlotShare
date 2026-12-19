# SlotShare — CIT310

Phase 04, Step 4.1 development foundation, v0.1.0. A synthetic-data-only academic specialist appointment and cancellation-slot recovery demonstrator.

**Scope now:** actual React/Vite + NestJS application shell and public liveness route. The UI checks the real API and supports English/Tamil. Login, booking, consent, ranking, recovery, notifications, analytics, database business tables and real queue execution are NOT implemented at this step. The approved OpenAPI 1.1.0 remains the target (1/91 routes implemented).

## Run on a team member's computer

- Install Git, Node.js 24.24.0 (see .nvmrc) and npm 11.21.3; install Docker/Compose only for the database environment. Node/npm are exact pins; check compatibility before upgrading.
- If using the delivered Git bundle, clone it using Git: git clone SlotShare_Phase04_Development_Foundation_v0.1.0.bundle slotshare ; cd slotshare. If using the source directory in the ZIP, open a terminal in slotshare.
- Run the following commands:

    npm ci
    npm run preflight
    npm run setup:env
    npm run verify
    npm run dev

Open http://127.0.0.1:5173 in the browser. The Vite server proxies /api to http://127.0.0.1:3000. The API liveness check is GET http://127.0.0.1:3000/api/v1/health/live and returns only {"status":"OK"}. This status is not database readiness or booking availability. Ctrl+C stops the local dev processes.

The running shell does not require database started yet; the next step will implement database-backed workflows. For the local database environment:

    npm run db:up
    npm run db:smoke
    npm run db:down

The Compose recipe uses PostgreSQL 18.7 with separate instances, runtime users, distinct generated passwords, ports 55432/55433, networks and volumes. PostgreSQL 18 data volumes mount at /var/lib/postgresql. Runtime users are non-superuser CONNECT-only initial roles; table/sequence grants will be added in Step 4.2. No data migrations run automatically. Docker was not available for local Compose execution; actual PostgreSQL 18.7 native instances were used for the same Drizzle connection/credential boundary probes. The CI job will verify the Compose path when run remotely.

For browser verification after npm run build:

    npx playwright install chromium
    npm run test:browser

Linux/native alternative if Docker unavailable: set PG_BIN_DIR to a trusted compatible PostgreSQL 18 binary directory and run npm run db:smoke:native. This creates two temp clusters on ephemeral loopback ports and removes them after success, no app migrations. Only non-root execution is supported.

## Repository structure

| Path | Responsibility |
|---|---|
| apps/web | React/Vite frontend and en/ta shell |
| apps/api | NestJS HTTP application, liveness only |
| apps/worker | Separate inactive pg-boss client factories, no queue starts |
| packages/contracts | Shared URL, locale, role and liveness types |
| packages/config | Validated local environment config, distinct DB connection guard |
| packages/db | Drizzle + node-postgres connection and identity probe |
| packages/i18n | Versioned en/ta translation resources |
| infra/postgres | Local development role bootstrap |
| docs/baseline | Immutable design reference SQL, API contract, trace and change register |
| docs/verification | Step 4.1 test evidence and decisions |
| .github/workflows | CI recipe (not remotely triggered here) |

## Working agreement

Main is the local baseline. Team members use feature branches (feature/Mxx-short-description), pull requests, code review (at least one other member) and green CI before merging when a shared private repository exists. Never publish credentials, health records, logs containing PII, or .env. Generated .env is ignored and mode 0600 in this Linux workspace; example contains blank values. Keep dependency changes exact and commit the npm lockfile. Do not apply reference SQL in docs/baseline as a migration; Step 4.2 translates that baseline to reviewed native SQL migration(s) and applies them to fresh synthetic databases. Member 1 leads platform/identity/security; Member 2 leads domain/DB/workflows; Member 3 leads bilingual UI/evaluation/quality. Review cross-boundary changes together.

The CI workflow checks install, lint, typecheck, unit tests, real HTTP, build, audit, Chromium and Docker-backed database smoke. Publishing, remote branch protections, CD/hosting, all remaining business routes and production security are not part of 4.1. See docs/verification/step-4.1.md.
