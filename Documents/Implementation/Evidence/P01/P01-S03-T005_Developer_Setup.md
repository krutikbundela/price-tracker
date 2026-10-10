# P01-S03-T005 — Reproducible developer setup

Result: PASS, 2026-10-10 (Asia/Calcutta). Owner Codex. Windows local automated foundation scope. Main at baseline b88a1c8c51e4af415bde8646a192ce55b6822074; existing uncommitted P00 work preserved. No commit or remote action.

The root README documents scoped portable tools, exact frozen installation, separate browser setup, build/export before graph checks, every static/test interface, protected role configuration, explicit application/queue migration, seed refusal, owned cleanup and readiness limits. No hosted CI is required or configured. Installation/build/static checks do not mutate a database, install/sign a device artifact, collect a retailer or send a notification.

## Fresh workspace procedure and results

Created a local Git clone with no hardlinks under ignored `.local/fresh-2ef49b33-0acc-4043-8858-4b3ca6ac4765`, then overlaid only Git-enumerated tracked/nonignored source files. No node_modules, build outputs, private credentials or cluster data were copied. This tests the actual uncommitted implementation rather than pretending HEAD includes it. The source snapshot began with 227 files. Final independently compared foundation inputs (114 files: application/package/test/database/foundation source and root configurations/lockfile/wrapper) are byte-identical to the main workspace: SHA256 `167d79716cad845564009c507b4e8ecf0a2040c2ed43a063e45c2f09ef70a8a3`, hashing sorted path, NUL, bytes, NUL. Later documentation/audit edits are reviewed separately by the final records audit.

All commands below used `scripts/pnpm.ps1` and the pinned portable Node 24.21.0/pnpm 12.10.1. Successful commands exited zero.

| Fresh snapshot command | Actual result |
|---|---|
| `install --frozen-lockfile --offline` | PASS; ten workspace projects, 955 packages from the content-addressed cache, zero downloads; strict peers retained and only approved build scripts executed |
| `run build` | PASS; emitted shared ESM/declarations, separate API/worker roots, Vite 8.3.4 production shell; 117 transformed modules |
| `run verify:mobile` | PASS; Expo exact dependency check and actual Android Metro JavaScript/source-map export, 1338 bundled modules |
| `run check:static` | PASS; nonmutating Prettier/ESLint/strict source compilation and actual artifact boundaries; 116 web graph entries/1345 Metro source entries |
| `run test:unit` | PASS; eight files, 25 tests |
| `run test:mobile` | PASS; one native suite, one render/accessibility/inert-startup test |
| `run test:web-e2e` | PASS; one built-shell test on a newly assigned loopback origin, Chromium 156.0.8078.4 revision 1248; unexpected origin/API traffic denied |
| `run test:integration` | PASS; seven files/seven real PG18 composite cases, serial, 180.80 seconds; run-owned resources cleaned |
| `run verify:checks` | PASS; all four test interfaces returned nonzero with the deliberate assertion sentinel; actual server/mobile source compilers rejected temporary type errors and removed them |

The original absolute Jest testMatch failed to discover the native test in this nested Windows path. Changed to a test-directory root plus a relative glob; the actual test then passed and the deliberate-failure check proved discovery. No passWithNoTests fallback was enabled. Final formatting/lint checks passed after that configuration change; application TypeScript and build inputs were unchanged.

The explicit Chromium setup was performed under S03-T003 and reused from its installed engine cache; ordinary tests do not download it. `expo-doctor apps/mobile --verbose` passed 21/21 checks with the pinned doctor 1.20.4. This does not establish native signing/toolchain/device acceptance.

## Explicit CLI checks and resource handling

Exercised the README database commands on main using independently provisioned run `f8583382-b9ab-42ed-8cc3-370f27af5b88`, the dedicated PostgreSQL 18.6/SCRAM cluster at loopback 55432 and protected role files outside the checkout:

- `verify:environment` without configuration refused with exit 2 and no resource construction; protected application_migrator configuration passed with exit 0.
- `db:test:provision` succeeded; `db:migrate` applied two reviewed migrations, repeat applied zero; `db:queue:migrate` provisioned reviewed queue schema without registering domain queues.
- `db:seed:development foundation` refused with exit 2 and no seed, as no feature-owned profile exists.
- `db:test:cleanup <run UUID>` passed target/marker checks and removed only that database/roles. All UUID test-run directories had cleanup receipts after the fresh integration suite.

Configuration now rejects UNC/device-network credential paths and bounds application pools to two. Pool/queue/migration constructors reject wrong local namespace, assigned port, database/run or role before connection. Unit negatives and the rerun real integration suites passed. D29 records the conservative 13-slot local allocation within 29 ordinary available slots; this is not a production estimate.

Aggregate commands use required scripts and failure propagation, without --if-present, implicit migration/seed or empty success. The static aggregate actually stopped on a lint failure during development; corrected maintained source passes. Individual positive stages and deliberate failures establish the documented foundation aggregate composition; expensive valid suites are reused in S03-T006 as allowed by the phase.

Additional fresh aggregate check: with the explicit deliberate-failure control, `verify:foundation` passed static checks, returned exit 1 at the unit assertion sentinel, and did not invoke downstream integration commands. This verifies the aggregate short-circuit rather than merely inspecting its script text.

Protected tools/cluster/credentials/metadata remain outside source. The owned cluster and ignored verification snapshot are retained for reuse; test databases/roles are cleaned. No provider/live/device/production action occurred. Physical signed Android/iOS builds, account/catalog behavior, feature seeds and all P00 positive checks remain outside this acceptance.

After acceptance, `stopCluster()` independently verified the owned PostgreSQL identity and stopped only that cluster through pg_ctl. Its protected data/tools remain reusable; explicit provisioning restarts it after checking identity and port ownership. No application/test child remains running.
