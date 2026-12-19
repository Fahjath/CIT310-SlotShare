# Step 4.1 — Development environment and project foundation
19 December 2026. Internal foundation gate G01: locally verified, remote CI and Compose pending.

## Verified
- Node 24.24.0 and npm 11.21.3; seven npm workspaces. Exact direct dependency versions and resolved transitive npm v3 lockfile. Clean npm ci with 293 packages then npm run verify passed.
- ESLint clean; TypeScript typecheck and production build across workspaces completed.
- 18/18 Vitest tests in 5 suites, including role/locale/health shape, config isolation, worker factory and translations. Only foundation coverage.
- Actual NestJS HTTP liveness: 200 exact Health shape, Cache-Control no-store; /me and POST health reject (404), since not implemented. Contract snapshot checked 91 target operations; 1 implemented.
- Four real Playwright/Chromium checks passed: same-origin liveness, English/Tamil preference with reload, offline retry, mobile overflow in both locales. Browser Chromium 158.0.8127.0 from separately retrieved temporary @sparticuz/chromium 158.0.1; not app dependency, not distributed. Installed system chromium wrapper lacked browser executable; the alternate temporary executable successfully ran tests. Visual desktop/mobile inspection complete. Full WCAG and translation review pending.
- Native PostgreSQL 18.7 (from temporary @embedded-postgres/linux-x64 18.7.0-beta.19 distribution; server identified as PG 18.7) launched two separate local clusters. Drizzle query verified database name, role, non-superuser and 180007 version; cross-instance swapped credentials rejected; temp clusters stopped and removed. This tests fresh empty dev DBs; not booking SQL, schema migration, Docker or all privilege sets. Actual Docker command unavailable.
- npm audit after dependency resolution: 0 known findings in report sampled on this date; not a security certification.
- npm run setup:env generated random local passwords, mode 0600, refusing overwrite. Populated .env remains ignored and is excluded from artifacts.
- Local main branch/commit and bundle are in the deliverables. No remote configured and no CI/CD remotely run.

## Implementation decisions
- Used npm workspaces (no extra monorepo orchestrator); Node 24.24.0 and TS 5.9.3 support known legacy decorator tooling; React 19.3.1, Vite 8.4.4, NestJS 11.2.14, PostgreSQL 18.7, Drizzle 0.45.4, pg-boss 12.43.0, i18next 27.2.15. All direct deps exact, see dependency-versions.csv and package-lock.json. Patch/minor changes require compatibility tests.
- Drizzle Kit 0.31.11 originally yielded four moderate transitive development-tool findings including esbuild. Removed unnecessary Kit from 4.1 rather than downgrade to an incompatible old release; Drizzle ORM and pg retained. Re-audit returned zero. Step 4.2 will choose reviewed schema/migration tooling using native SQL and Drizzle; no migrations applied yet.
- One public liveness operation only. Not a functional patient/auth/scheduling service; app does not collect patient information. Guest language preference is separate from eventual authenticated profile.
- Local-first API and frontend bind loopback, separate database endpoints use local-only host guard; no live hospital devices, datasets or real notifications.
- Git identity is a local placeholder "SlotShare Development" / slotshare-dev@example.test; team should set their personal Git identities for future commits. No shared repository or remote assumed.
- Gate conditional: the exact Docker Compose and GitHub Actions workflow have not run because Docker and remote repository are not available. The native PG connection path is verified. Run remote CI before merging shared work. No CD deployment yet.

## Next Step 4.2
Create reviewed versioned Drizzle/native SQL migrations for 35 operational/5 simulation tables; test extension, FK/check/exclusion/unique constraints, grants, rollback/restore and synthetic fixtures in separate empty PG18 instances. No real personal or clinic data. Keep v1.1 integrated SQL as design input, not executable migration.

## References (compatibility and local configuration)
- NestJS v11 first steps: https://docs.nestjs.com/v11/first-steps
- Vite engine and package peers checked against npm registry metadata; Vite documentation: https://vite.dev/guide/
- PostgreSQL 18.7 release: https://www.postgresql.org/about/news/postgresql-187-1712-1616-1520-1425-and-19-rc-2-released-3442/
- PostgreSQL 18 Docker directory layout: https://github.com/docker-library/postgres/blob/master/18/trixie/Dockerfile
- Drizzle connection docs: https://orm.drizzle.team/docs/connect-overview
- pg-boss source: https://github.com/timgit/pg-boss/blob/master/README.md
