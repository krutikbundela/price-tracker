# P01-S02-T001 — Role Configuration

Date: 2026-10-08. Owner: Codex. Result: PASS for restricted local foundation profile.

Implemented D29 environment names/roles, strict versioned config, protected role credential files, immutable target declarations, installed release/config-revision matching, bounded resources and public allowlists. All effect/private flags default false and true enablement is rejected in this foundation. No included cryptographic purpose or provider transport exists; unexpected key/provider files are refused rather than read or downgraded. Protected files must be absolute, outside source, non-symlink, bounded and owner/System/Admin-only on Windows (mode0600 on POSIX). No constructor or database access occurs during validation. Local profile permits loopback target only; production target/provider configuration is not established.

Executed server tsc(exit0) and actual configuration Vitest suite(exit0;4 tests), including protected-file positive load, role/release mismatch, malformed duplicate credential input, missing file, strict booleans, ambient NODE_ENV independence, unknown DSN input and public secret refusal. Loader diagnostics remain exactly Invalid foundation configuration and do not echo sentinels. Windows ACL validation uses .NET access-control APIs to avoid inherited PowerShell module-path incompatibility observed and repaired during testing. Test-owned protected files were cleaned.

Actual database identity is verified by the next task before mutations. Reviewed identity b88a1c8 plus config/public build guards/examples/tests diff. Next:S02-T002 real isolated PostgreSQL18.
