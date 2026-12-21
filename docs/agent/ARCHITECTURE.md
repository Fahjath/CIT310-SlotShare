# Architecture

See ../../README.md, ../baseline/openapi-v1.1.json and ../verification/step-4.2.md. Stack authority is package-lock.json plus package.json and .nvmrc at root: Node 24.24.0, npm 11.21.3, TypeScript, React/Vite, NestJS, Drizzle, PostgreSQL 18.7, pg-boss and i18next en/ta.

apps/web contains the bilingual shell; apps/api exposes liveness only; apps/worker contains inactive factories. Shared contracts/config/db/i18n live in packages. Native migrations in packages/db/migrations own constraints and grants; typed mappings are not complete DDL authority.

Operational and simulation databases use distinct instances, credentials, volumes and standard bridge networks with loopback ports 55432/55433. Standard bridges permit outbound routing; cross-bridge TCP probes succeeded. Firewall isolation is not claimed. Authentication and grants remain essential. See ../verification/database-networking-decision.md.
