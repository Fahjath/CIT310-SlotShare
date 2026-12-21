# Next task

Step 4.3 — Identity, Catalog, Patient, Localization and Permissions is the next development step, pending separate implementation authorization. Do not implement it from this handoff alone.

Once authorized, inspect G03 in ../baseline/phase04_handoff.csv, applicable trace IDs, target API operations and security requirements before designing changes. Scope includes password/session lifecycle, controlled role and evaluation capability assignment, catalog, patient onboarding/consent and en/ta preferences. Plan actual negative session, role/organization scope, consent and evaluation-entitlement tests. Carry deferred V21 controls forward to their owning modules; do not mark them complete prematurely.

This documentation PR must receive independent review and successful current-head CI before an authorized merge.
