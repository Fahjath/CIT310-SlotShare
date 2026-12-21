# Persistent agent instructions

Read docs/agent/PROJECT_CONTEXT.md, SDLC_PROGRESS.md, ARCHITECTURE.md, DECISIONS.md, VERIFICATION.md, HANDOFF.md and NEXT_TASK.md before work. Resolve conflicting historical gate snapshots using dated completion evidence; never silently upgrade an unverified claim.

- Follow docs/baseline/phase04_handoff.csv strictly: G01 through G07 in order. Step 4.3 requires separate implementation authorization. This documentation task grants none.
- Preserve approved baseline references, API contract and technology pins. Native versioned SQL is schema authority; append migrations, never edit applied migrations or use schema push. Review architecture changes explicitly.
- Use synthetic data only. Never ingest real patient/clinic data, send real notifications, expose credentials or commit populated environments. Enforce least privilege, consent, actor/organization scope and operational/simulation separation as modules are built. Database evidence alone does not complete V21.
- Start with git status and branch/history inspection. Preserve all pre-existing uncommitted/untracked files. Never reset, clean, overwrite environments or delete persistent database volumes to recover a session. Inspect divergence before changing branches; stop on unexplained conflicts.
- Use dedicated branches and pull requests; no direct main push, force push or automatic merge. Require independent peer approval of the actual head and green required CI. After authorized merge verify resulting main CI and synchronize by fast-forward only.
- Trace changes to approved requirement/business-rule IDs and API operations. Record actual commands, dates, outcomes and limitations; distinguish historical evidence, current execution and unexecuted plans. Never claim tests passed from reading test code.
- Use the pinned toolchain and existing CI workflow. Destructive database integration runs only on fresh disposable synthetic databases, never persistent development volumes. Do not weaken checks to obtain green status.
- After meaningful work update docs/agent/HANDOFF.md, NEXT_TASK.md, SDLC_PROGRESS.md and VERIFICATION.md as applicable with branch/head, scope, evidence, blockers and deferred controls. Keep decisions and architecture current. Never store secrets in handoffs.
