# Step 4.2 — Database implementation and G02 verification

Version v0.2.0. Approved design baseline: Integrated System Design v1.1, SRS v1.1, phase04_handoff.csv G02. Scope: synthetic-only local proof, not a deployed clinic application.

## Deliverables

- Unmodified reference SQL retained in docs/baseline. Versioned native SQL mirrors reference PostgreSQL domain definitions, then adds a separate runtime privilege migration. Four migration files: two per database. Each instance has two metadata tables in slotshare_meta (migration checksum ledger and seed ledger).
- PostgreSQL 18.7 operational: 35 domain tables, 1 read view, 293 mapped columns including view, 88 indexes; simulation: 5 domain tables, 36 mapped columns, 6 indexes. Counts exclude migration metadata and transport schema. SQL is authoritative for checks, PK/FK, exclusion, index definitions and grants; Drizzle maps columns/defaults/PKs and the read view, not full DDL. Do not run Drizzle push.
- Role boundaries: independent server instances, distinct admin/runtime passwords, runtime no schema ownership or metadata access, narrow mutation grants. Admin can override protection; actor-level permissions and workflow authorization remain mandatory in Step 4.3 onward. Evaluation capability is only seeded by admin; later audited offline role workflow must clear it on role change. pg-boss transport setup is deferred to the recovery implementation (no queue start).
- Deterministic fixture v1: fixed 2027-01-11T03:30:00Z clock, 24 synthetic patients, 6 specialists, 3 clinics, 7 appointments, 17 waitlist entries, 2 offers, 27 reservations, 2 separate pending simulation runs. All fixture accounts inactive, unusable hash, reserved test domains, no real messages. Auth test principals will be created separately. No real clinical data or stakeholder validation.
- Seed runs transactionally, rejects nonempty untracked domain, checks seed hash, and never overwrites records. The empty-only sequence restart makes retries reproducible. Normal sequence allocations are not gapless.
- Existing data is preserved on rerun; migrations/seed per database, not distributed atomic across both. If second database fails, repair and rerun; do not undo the successfully applied first database blindly.

## Verification evidence

Read step-4.2-db-evidence.json for the 48 actual passing checks, catalog counts, per-table fixture counts and SHA-256 aggregate digests. The integration suite creates fresh clusters, migrates concurrently with two admin clients, verifies checksum mismatch refusal, failed migration rollback, failed late seed rollback and nonempty seed refusal, tests native schema checks and runtime grants, tests actual concurrent conflicting bookings and adjacent boundary, and compares restored copy digests. All test writes cleaned up, with native temp clusters removed. A cold file copy of each cleanly stopped native cluster was restored on separate ports; exact domain fixture content, metadata checks and migration/seed no-op verified. No daily-backup scheduler, hosted RPO/RTO test or production DR certification.

| Baseline evidence | Step 4.2 coverage | Remaining |
|---|---|---|
| G02 schema/seeds/grants | Native PostgreSQL, checksum history, catalog comparison, 48 checks | Team reproduce; CI Compose path |
| BR-SCH-005/006; BR-RES-002/008; NFR-INT-001 | Real exclusion conflict doctor/room/patient, two concurrent transactions and half-open boundary | End-to-end resource selection and 50-user testing |
| BR-OFR-002/003/005 | Partial unique active offers, held reservations block booking | Sequential worker and expiry |
| BR-WLT-001; BR-OFR-006 | Consent foreign-key and exact offer/patient binding; consent_order identity, runtime append-only | Latest-consent authorization, lock protocol, session/actor checks |
| NFR-PRI-001 | Inactive synthetic test accounts, no real contacts, separate instances | Retain throughout all phases |
| NFR-REL-003/005/006/007 | Atomic migration/seed, conflicting transaction rollback, clean-shutdown backup restoration | Worker failure, daily scheduled backup, timed hosted RPO/RTO |
| BR-LOC-006 | en/ta fixture notification snapshots; runtime cannot alter body | Notification rendering/locale resolution and delivery tests |
| NFR-SCL-005 | Synthetic fixture factory and isolated pending paired experiments | Larger benchmark generation and performance measurement |

These are database-layer tests and partial requirement evidence. Do not mark broader requirements fully verified until endpoint/service tests and formal validation. The source design trace remains immutable; this document records incremental evidence.

## Next gate

G03 Step 4.3 Identity, catalogue, patient, localization and permissions: implement authentication/password/session lifecycle, controlled role assignment and evaluation entitlement, catalog management, patient onboarding and consent, bilingual account/patient preferences, API contract alignment, negative authorization and session tests. No workflow or ranking service marked complete in 4.2.
