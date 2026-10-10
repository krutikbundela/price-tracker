# P01-S02-T002 — Isolated PostgreSQL

Date: 2026-10-09 (Asia/Calcutta). Owner: Codex. Result: PASS (actual local PG18).

Official EDB Windows18.6 archive retrieved through the PostgreSQL-linked binary route; final HTTPS URL postgresql-18.6-5-windows-x64-binaries.zip,384620317 bytes,attributable SHA256 e2246ba91d22345bc3d017586c09ede52d9df180b1eeb480f050445f1cad84e2 (local identity, not a claim of a separately published vendor checksum). Actual postgres --version reports18.6.

Dedicated protected cluster outside source,127.0.0.1:55432,SCRAM,32 connection cap,64MB shared buffers; no Windows service or existing install modified. Bootstrap/provisioner and per-run application migrator/queue migrator/API/worker roles are separate. Run-owned databases revoke public connection/create rights. Each connect/cleanup validates immutable cluster identity, actual PG18, actual user/database and independent protected run record/database comment. Secrets/config/release files remain outside tracked source with reviewed Windows ACLs. Import is inert.

Executed real provision/connect/cleanup suite exit0 (one integrated case,54.60s), creating two isolated runs. Assertions reject production environment,wrong role,unknown run,wrong cluster,wrong marker,cross-run cleanup and another run's credentials; runtime public DDL is denied. Both run databases/roles cleaned through verified ownership. First test invocation exposed a test-only SHOW alias mistake; corrected SELECT alias then all assertions passed. Cleanup also ran after that failed assertion. Existing stopped owned cluster can restart only after on-disk cluster identity and free port verification; no fallback to another server.

Optional Compose recipe is authored but NOT RUN; it is not this acceptance evidence. No source/provider/device/production/recovery claim. Reviewed identity b88a1c8 plus guarded helper/ACL/SQL/test diff. Next:S02-T003 application migration ownership.
