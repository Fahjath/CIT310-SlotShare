# Project context

SlotShare is a synthetic-only academic specialist appointment and cancellation-slot recovery demonstrator, version 0.2.0. See ../../README.md for setup and implementation inventory.

Authority: ../baseline/phase04_handoff.csv defines implementation gates; ../baseline/openapi-v1.1.json defines the target 91 operations; functional_integrated_trace.csv, nonfunctional_integrated_trace.csv and business_rule_trace.csv in ../baseline provide requirements traceability. source_manifest.csv records original approved source hashes. Those original documents are absent and have not been independently hash-validated. Baseline SQL is design input, not executable migrations.

Read AGENTS.md at repository root and all sibling context files before continuing. Current application implements one liveness operation and bilingual shell; identity, booking, recovery, notification execution, simulation execution and dashboards remain upcoming.
