# P01-S03-T004 — Synthetic fixtures and seed refusal

Result: PASS, 2026-10-10. Reviewed portable factory, nonsecret manifest, explicit seed dispatcher and unit cases on main baseline b88a1c8c51e4af415bde8646a192ce55b6822074.

`scripts/pnpm.ps1 exec vitest run tests/fixtures-seed.test.ts --config vitest.config.ts` passed two discovered cases. Numeric scalar fixture has deterministic UUID/time/strings, synthetic provenance, independently stated boundary expectations and productionUse false. Each factory call returns independent data. No store observation, user/account, delivered message or production credential is fabricated.

Seed guard rejects production/staging/recovery/test, wrong role, missing identity and malformed/unknown profiles before resource construction. `db:seed:development foundation` returned nonzero with an explicit unavailable/refused diagnostic; no database was touched. There is no implemented feature-owned profile and therefore no accepted development seed target. Positive application seeding remains P03/P04 and later ownership, exactly as the task permits. No empty successful seed is reported.

Portable factory has no Node/server import. Manifest is test data; application packages have no test-support production edge, and production/client graph verification must continue to exclude it. No default account/password, real recipient/chat, enabled integration or fake provider acceptance was added.
