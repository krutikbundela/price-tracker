# P01-S03-T003 — Executable test interfaces

Result: PASS. Completed 2026-10-10 (Asia/Calcutta) on Windows with the frozen Vitest 5.0.3, Jest 29.7.0/jest-expo 57.0.5, Playwright 1.64.0 and Chromium 156.0.8078.4 (revision 1248). Reviewed runner/configuration, owned-origin server, egress guard and process-test preload at main baseline b88a1c8c51e4af415bde8646a192ce55b6822074.

Actual commands:

- `test:unit`: 6 files / 22 tests passed. Scalar/protocol, transport, protected configuration, API injection and unexpected provider/internal-port egress are meaningful cases.
- `test:integration`: 7 files / 7 composite real cases passed, serially on marked PG18 resources (156.51 seconds). Includes provisioning, migrations, transactions, queues, outbox and separate emitted API/worker processes.
- `test:mobile`: one native render test passed through Jest/Expo/RNTL. Accessible heading, truthful disabled capability text and zero startup fetch calls were checked. Test resides outside router screen directories.
- `test:web-e2e`: one Chromium test passed against built Vite assets on a newly assigned loopback origin. The route guard denies provider/API requests; shell content/main/heading are checked.
- `verify:checks`: four deliberate failures produced nonzero exits containing the explicit failure sentinel. Both server/native projects rejected an injected maintained-source type error even with their vendor declaration exception. Injected source was removed.

Node ordinary tests deny unregistered socket destinations; only the marked PostgreSQL service and explicitly allocated test-origin ports are permitted. Test child processes preload the same guard with scoped ports. Browser routing denies unexpected origins/API calls. Native fetch is a failing test stub. This is test instrumentation, not a production network sandbox. Production/client source and artifacts do not include these controls.

Every runner refuses empty discovery. Integration uses one reused worker with serial, separately provisioned run databases, avoiding repeated fork startup while preserving per-run identity and cleanup. Jest's resolver reads the actual declared emitted ESM package entry for its CJS test transformer; Node/Vite/Metro exports are checked independently. Playwright propagates the assigned parent port into workers and refuses reuse of an existing server.

Failures corrected: initial Jest import-only export resolution; independent Playwright worker port allocation; a too-tight 100 ms connection test and unresolved acquisition promise. The bounded test now awaits acquisition failure and uses one-second query/acquisition limits. Suspension interrupted another suite; the complete seven-case suite was rerun successfully. The single interrupted run's residual database was independently verified and cleaned via db:test:cleanup. No global process termination, provider traffic, device signing or production target was used.

Final fresh-workspace recheck: [S03-T005](P01-S03-T005_Developer_Setup.md) records a nested Windows Jest discovery defect, its test-root/relative-glob correction and actual passing native render plus deliberate-failure rerun. The fresh snapshot also passed all 25 unit and seven real integration cases, Chromium smoke, compiler rejection and aggregate short-circuit. [S03-T006](P01-S03-T006_Foundation_Gate.md) owns the shared integrated proof.
