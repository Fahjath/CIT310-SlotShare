# Local database networking correction — 2026-12-20

Supersedes the connectivity blocker in database-ci-investigation.md. Step 4.3 remains closed pending successful CI and peer review. Diagnostic commit 6710e86 is preserved.

## Root cause and decision

Docker Engine 29.10.2 accepted host bindings but did not publish them when each healthy PostgreSQL container was attached exclusively to an internal network. Host connections returned ECONNREFUSED. The maintainer explains that publication uses the default-gateway network, which internal-only containers lack: https://github.com/moby/moby/discussions/53256

Use two separate standard bridge networks for local development and disposable CI. Keep operational on 127.0.0.1:55432 and simulation on 127.0.0.1:55433. Instances, networks, named volumes, generated passwords and restricted roles remain distinct. No dependency pins, migrations or application behavior changed.

Reviewed supplied nonfunctional trace (especially NFR-PRI-006), phase handoff, baseline README, source manifest and project README. They require simulation data separation, role enforcement, synthetic data and secret protection. No explicit outbound-denial requirement was found. Original approved documents listed in the manifest are absent; security review must account for this limitation.

Standard bridges permit outbound routing. Loopback publication restricts inbound access; it does not deny outbound traffic. This is a documented local-development trade-off, not a production isolation guarantee. Strict outbound denial would require a different design, such as a dedicated proxy per internal database network with loopback publication on a separate frontend network. No proxy was introduced for the supplied requirements.

References: https://docs.docker.com/compose/how-tos/networking/ and https://docs.docker.com/engine/network/port-publishing/

## Verification

- Recreated only SlotShare containers/networks with `docker compose down` (no volumes flag), then existing `npm run db:up`. Both named development volumes retained.
- Both PostgreSQL 18.7 containers healthy. Inspect shows only 127.0.0.1:55432 and 127.0.0.1:55433 publications. Windows listeners match; no wildcard publication. No remote LAN client probe performed.
- Each bridge contains only its own database. Direct pg_isready probes to the other container IP nevertheless succeeded on this Docker Desktop installation. Separate membership is verified; firewall-level cross-bridge denial is NOT claimed. Authentication/grants remain essential. Host/Docker administrator access is trusted in this development model.
- db:smoke passed: version 180007, restricted runtime identities, wrong-instance credential rejection in both directions.
- db:migrate passed: both scopes applied unchanged 0001_schema.sql and 0002_runtime_grants.sql.
- db:seed passed: synthetic development fixtures created.
- db:verify passed: operational 35 tables/1 view/293 columns/88 indexes; simulation 5 tables/36 columns/6 indexes; fixture integrity verified.
- npm run verify passed: preflight, lint, workspace typechecks, 18 unit tests, all builds, contract inventory and real HTTP checks.
- Chromium retry succeeded; all four browser tests passed. Audit: zero vulnerabilities. git diff --check passed.

Disposable integration and remote CI results are recorded in the final execution report. No destructive integration checks target development volumes.
