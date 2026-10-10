# P01-S02-T007 — API construction and probes

Result: PASS, 2026-10-09. Fastify 5.12.5 on emitted ESM Node 24.21.0; real PG18.6 uses the marked test target and API runtime grants. Reviewed uncommitted API builder/entry, readiness module, injection and process tests at main baseline b88a1c8c51e4af415bde8646a192ce55b6822074.

`scripts/pnpm.ps1 exec vitest run tests/api.test.ts --maxWorkers 1`: two discovered cases passed. Exact live/ready bodies and no-store headers, deliberately missing requirements, draining, duplicate JSON/query keys, malformed percent encoding/UTF-8, incompatible Accept, unsupported compression, oversized body and sanitized unexpected errors were exercised. Attacker request IDs are ignored. Strict compilation passed.

`scripts/pnpm.ps1 exec vitest run tests/api.integration.test.ts --maxWorkers 1`: one real process case passed (15.41 seconds). Explicit migration happens in the harness first; compiled API startup only constructs/validates its restricted pool and listens on an assigned loopback ephemeral port. Actual HTTP live is 200 `{status:ok}`, ready is 503 `{status:not_ready}` with no-store. Missing configuration refuses before startup. Tracked stop closes resources and exits zero within the test's seven-second ceiling. Run cleanup verified identity and removed the owned database/roles.

Builder/imports do not listen or start workers. Production composition includes no consumer feature endpoint or auth bypass. Common error handling uses required D26 envelope/nullability and a server-generated UUID. Query parsing never throws outside Fastify's managed error pipeline; request-hook validation rejects malformed queries before handling. Request body is capped at 64 KiB; other encodings are refused before decoding.

Core readiness remains false: account, crypto/control validators and their schemas are future-owned. Merely creating similarly named relations would not make it ready. Local management HTTP is used only for the inert loopback test profile; production TLS, Caddy exposure/firewall, authentication, ownership and consumer routes remain their later gates. No job, migration or provider call occurs from probes.
