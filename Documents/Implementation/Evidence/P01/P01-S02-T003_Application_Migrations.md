# P01-S02-T003 — Reviewed application migrations

Result: PASS. Verified 2026-10-09 on Windows, Node 24.21.0, Drizzle ORM 0.45.4 and actual PostgreSQL 18.6. Uncommitted working tree on main, baseline b88a1c8c51e4af415bde8646a192ce55b6822074; reviewed target guard, runner, initial SQL, journal and integration test.

Procedure: `scripts/pnpm.ps1 exec vitest run packages/server/tests/migrations.integration.test.ts --maxWorkers 1`. One discovered real integration case passed (7.27 seconds), including simultaneous fresh runs returning one applied migration and one repeat, repeat returning zero, modified applied SQL refusal, production/wrong-role refusal and API-role schema/table DDL denial. Test-created database and roles were removed through independently marked run cleanup.

One Drizzle-compatible history lives in app.__drizzle_migrations. Reviewed infrastructure SQL creates no feature table. A session advisory lock serializes migrations; SHA-256 artifact hashes and ordered journal timestamps must match the complete applied prefix. Each new migration uses a transaction. Runtime imports never call this explicit runner. The queue owner has a separate storage lifecycle. Target checks validate actual PG18 cluster, database comment, expected role and privileges before DDL.

Recovery: stop writers and review code/schema compatibility before rollback. Do not edit applied SQL or assume arbitrary future migrations reverse safely. Repair forward under a new reviewed migration, or use an independently rehearsed recovery procedure. This test proves local infrastructure only; it does not rehearse production restore or later feature migrations.
