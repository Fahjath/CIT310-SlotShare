# v0.2.0 integration verification — 2026-12-20

Readiness: BLOCKED. Step 4.3 has not started. No architecture, functionality, migrations, dependency pins or Git history changed.

## Repository and baseline

- Feature HEAD: 917f76b; imported ancestors 9dfeede, 3640c0c, 7136b1d are present. `git fsck --full` succeeded; one dangling tree is informational.
- `git fetch origin` succeeded after filesystem approval. Feature and fetched tracking ref have zero commits ahead/behind. Three feature commits are above main.
- Initial working tree was clean. No AGENTS.md was found in the project inventory.
- Reviewed README, workspace scripts, baseline README, source manifest, phase handoff, Compose and CI. Baseline documents are references; native migrations remain authoritative. Original approved document files listed in the manifest are not present, so their hashes cannot be independently validated here.
- No tracked node_modules, dist or populated environment files found. Only blank .env.example is tracked. Common private-key/AWS/GitHub-token patterns produced no matching files. This limited scan is not proof that every historical blob is secret-free.

## Actual execution

| Check | Result | Evidence |
|---|---|---|
| Git object integrity | PASS | git fsck exit 0 |
| Fetched feature synchronization | PASS | ahead/behind 0/0 |
| npm ci | FAIL / environment blocker | EBADENGINE, repeated with writable cache |
| preflight | FAIL / environment blocker | exact runtime mismatch |
| lint | BLOCKED | eslint unavailable after failed install |
| typecheck, unit tests, build | BLOCKED | tsc unavailable; workspace build stops first |
| browser tests | BLOCKED | playwright unavailable |
| contract check | BLOCKED | workspace contracts package unavailable |
| db:verify | BLOCKED | prerequisite package build fails |
| HTTP smoke, migration, seed, DB smoke/integration/schema generation | NOT RUN / BLOCKED | dependencies absent; Docker/Compose absent; psql absent and no trusted native PG_BIN_DIR configured |
| dependency audit | NOT RUN | reproducible dependency installation unavailable |
| GitHub PR/check monitoring | BLOCKED | gh absent; authenticated GitHub connector unavailable |

Required Node: 24.24.0 (engine >=24.24.0 <25); installed 24.21.0. Required npm: 11.21.3 (engine >=11.21.3 <12); installed 11.19.0. Required database image: PostgreSQL 18.7. Lockfile v3 and exact package pins are retained. PowerShell blocks npm.ps1; npm.cmd works without changing execution policy. No engine bypass was used. Prior verification artifacts are historical evidence, not rerun results.

## CI review

Workflow triggers PRs and pushes to main; uses read-only contents permission, Ubuntu, 20-minute timeout, Node from .nvmrc, exact npm, npm ci, verify, high-severity audit, Chromium browser tests, generated local environment and disposable Compose database checks. Cleanup always removes CI database volumes. No persistent local database was modified. Disposable integration invokes migration/seed internally; its ordering should be confirmed by successful remote execution. No workflow change justified by the observed local failures.

## Remaining gate

Provision the exact pinned toolchain and Docker/Compose, rerun npm ci and all CI commands, obtain live CI results and peer review. Preserve synthetic-only data. Do not merge or begin Step 4.3 until required checks and team review succeed.
