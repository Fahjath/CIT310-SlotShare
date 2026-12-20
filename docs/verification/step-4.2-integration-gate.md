# Step 4.2 final integration gate — 2026-12-20

Status: BLOCKED pending independent review, authorized merge and successful CI on the resulting main commit. Step 4.3 is not started.

## Scope and verification

The original approved V21 record and provenance are in docs/baseline/security/. NFR-PRI-006 maps to SC-13. The applicable Step 4.2 database controls are verified; full V21 is PARTIALLY VERIFIED, not complete.

Passed database evidence:
- Separate operational and simulation PostgreSQL 18.7 instances, databases, bridge memberships and retained named volumes.
- Host publication/listeners only 127.0.0.1:55432 and 127.0.0.1:55433; no wildcard binding. No independent LAN-client probe performed.
- Four distinct configured passwords, checked without printing values; runtime identities match their own databases and have no superuser, create-role, create-database or replication capability.
- Live database smoke re-executed successfully, including credential rejection against the other instance in both directions.
- The unchanged integration suite previously passed all 48 checks in fresh disposable clusters, including runtime denial of the other schema, concurrency and physical backup/restore.
- Migrations, synthetic seed and schema/fixture verification passed; migrations and dependency pins unchanged.

Remaining V21 controls: real-input rejection, application-layer prevention of operational writes, suppression of real notifications, and simulation capability enforcement require the relevant future modules. This task does not implement them. Database evidence does not establish full end-to-end simulation security.

## Networking review

The fix uses two standard bridges to restore loopback publication. Standard bridges permit outbound routing. Direct cross-bridge TCP probes succeeded on this Docker Desktop installation; firewall-level isolation is not claimed. Separate memberships, database authentication and scoped grants are distinct controls. See database-networking-decision.md. No explicit outbound-denial requirement was found in supplied references, and the owner clarified V21 does not require TCP denial.

## Code and hygiene review

The functional changes are only bridge configuration and secret-safe smoke diagnostic stages/error codes. Error messages, SQL, URLs, environment values and stacks are not logged. Distinct credentials, role checks and negative authentication probes are retained. No migrations, dependencies or application functionality changed.

Tracked-file inventory contains no populated .env, npm cache, generated dependencies, local database directories or browser output. Blank .env.example is intentional. Limited private-key/AWS/GitHub-token patterns produced no tracked-file matches; this is not an exhaustive historical secret audit. Investigation and decision reports are intentional evidence. Existing untracked integration reports and local .npm-cache were preserved and excluded from commits.

## CI and review gate

For functional fix head 86a1c661b87666607c0b8a0747bd5b9c836d9c0b, GitHub run 50627482244 and its foundation check completed successfully, including database smoke, disposable integration and database verification. Local verify passed 18 unit tests plus lint/typechecks/build/contract/HTTP; browser checks passed 4/4; audit found zero vulnerabilities.

PR #2 was open, non-draft and unmerged; the review API returned an empty submitted-review collection. No independent approval is claimed. Evidence additions change the head, so current-head checks must also pass. Branch-protection visibility is assessed separately from actual CI results; absence of visibility is not permission to bypass checks.

After genuine independent approval and authorized merge, fetch and synchronize local main without rewriting history, then verify successful CI for the new main commit. Neither action has occurred in this review. Final main integration completion is not claimed.
