# Decisions

- Retain immutable approved references and exact dependency pins; see ../baseline/README.md and ../../package-lock.json.
- Native SQL migrations own schema; Drizzle provides typed mappings. Applied SQL must remain unchanged. See ../verification/step-4.2.md.
- Separate standard bridges restore Docker host publication; outbound denial and firewall cross-bridge denial are not guarantees. See ../verification/database-networking-decision.md.
- Preserve original V21 PLANNED_NOT_EXECUTED source status separately from incremental runtime evidence. See ../baseline/security/README.md.
- Accept G02 completion within database scope based on supplied prior report and local ancestry; live GitHub revalidation remains unavailable in this session. Do not infer full V21 completion.
- Preserve earlier untracked integration reports as dated historical evidence, superseded for gate status by step-4.2-completion.md.
