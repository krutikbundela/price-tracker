# Account-mail foundation setup

Owned by P03-S01-T007; [evidence](Evidence/P03/P03-S01-T007_Account_Mail_Delivery.md) records acceptance. This guide creates no alternate plan or live-send authorization. Work from the repository root with the pinned toolchain and an independently verified run from the [root setup](../../README.md). Server/domain/SMTP resource facts remain unavailable; Q-002 and actual recipient receipt remain open.

## Explicit database steps

Use the protected role environment/configuration/credential files under D29; never inline a database password or rely on NODE_ENV. Stop only verified owned processes before cleanup. No install/build/start command implicitly migrates, seeds or provisions mail.

1. Select the verified application's application_migrator configuration. Run `./scripts/pnpm.ps1 run db:migrate` to apply the reviewed application history and runtime grants.
2. Select that same run's queue_migrator configuration. Run `./scripts/pnpm.ps1 run db:queue:account-mail` to provision the separate queue schema and only the implemented account_mail queue. `db:queue:migrate` still provisions no domain queues.
3. Select application_migrator again. Run `./scripts/pnpm.ps1 run db:mail:provision <absolute-protected-policy-file>`. The file must be outside Git with protected permissions and exact deployment/revision identity. The command sends no message.

The route policy has exactly schemaVersion1, environment, deploymentId, configRevision, policyVersion, enabled, windowSeconds and limitUnits. Window seconds1–86400 and units1–10000 are parser bounds, not provider entitlements. Obtain actual no-cost limits before choosing values. Current mail supports one explicit rolling quota and two global slots on stable resource_key account-mail.primary. No provider default is supplied. Other quota semantics or multiple simultaneous provider constraints need reviewed implementation before use.

Unchanged provisioning is idempotent and preserves live slots/reservations. Policy/window/limit/enabled/pool changes refuse; do not delete/recreate the guard or reset counters. Later target-specific operational work must drain/cancel incompatible intents and preserve prior reservations/history on that same guard. Runtime can disable a route but cannot enable it, change policy or expand slots.

## Worker composition and protected SMTP settings

The normal worker entry registers keyless bounded maintenance. It erases expired proof/code/PHC and terminal payloads even when SMTP is disabled or keys are unavailable. Readiness remains false until all owning controls exist. It registers no production sender, fake transport or test inbox.

Explicit isolated test/preview composition can use createAccountMailLoop with worker-only account_mail keys, matching policy and an injected transport. Only stable IDs cross the queue. Actual send authorization rechecks current account/challenge/claim, shared quota/slot, start deadline and usable lifetime. Native/web use the same authoritative backend; this is no device check.

SmtpMailTransport.load requires the loaded worker configuration to permit auth mail before reading a credential file. Current ordinary configuration rejects enabled effects, so this path remains closed pending owning qualification. SMTP settings contain exactly schemaVersion1, environment, deploymentId, configRevision, enabled, host, port, tlsMode, sender, username and password. Keep them only in the protected SMTP credential file; no public/client setting or raw environment credential alternative exists.

Supported connection modes are465/implicit TLS or587/required STARTTLS, with certificate/name verification and finite deadlines. There is no plaintext fallback, arbitrary SMTP URL, proxy, attachment, file/template fetch or user-supplied header. Keep sender/endpoint/message identity fixed across an intent's retries. Changing sender/route requires reviewed drain/cancellation; it is no automatic failover. Do not copy the test placeholders into a real credential file.

## Verification and limits

The maintained suites cover protocol guards, marked real PostgreSQL and actual owned worker crash/drain with a synthetic ledger. Run the existing `test:unit`, `test:integration`, `check:static`, `build:web` and `verify:records` interfaces. All test keys/messages stay in generated protected runs; external provider egress is denied. The test child helper is not a user preview CLI or production verification shortcut.

Provider acceptance is not inbox receipt. Signup verification/recovery requires separate application proof journeys and Q-002 evidence from confirmed authorized destinations. Live effects, target capacity, full browser/manual review, native runtime and independent recovery remain open. No production values, signed device build or deployment is supplied here.

## Recovery intent composition — P03-S03-T002

RecoveryService now publishes the same protected account_mail intent/outbox profile for password_recovery, with current account/epoch/credential revisions and an exact ten-minute challenge. It creates no provisional signup verifier and changes no existing credential or session. The worker's existing eligibility check refuses consumed/superseded/expired proof, closed effects or changed credential revision before authorization. Reset cancels pending recovery delivery payloads atomically with password replacement; already authorized external submission retains the existing uncertainty boundary.

The recovery-mail integration suite uses actual registration proof and worker/PG infrastructure with only an injected synthetic transport. Its ledger acceptance is a test observation, not a real mailbox receipt or production SMTP activation. The normal protected SMTP capability remains closed pending the separately confirmed resources and live qualification. See [task evidence](Evidence/P03/P03-S03-T002_Recovery_And_Atomic_Reset.md) for precise checks and limits.
