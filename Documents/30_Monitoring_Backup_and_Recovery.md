# 30 — Monitoring, Backup and Recovery

> Project: Personal Price Tracker — working title  
> Version: 1.0.0  
> Date: 2026-10-02  
> Status: authoritative operational policy; monitoring, backups, purge, restoration and recovery acceptance NOT RUN by this document  
> Placement: `Documents/30_Monitoring_Backup_and_Recovery.md`  
> Applies to: production operations, controlled rehearsals, retention, incidents and recovery

## 1. Purpose and authority

Keep the application observable, its private data bounded, and its recovery behavior safe. Operators must know whether collection, evaluation, delivery, authentication, cleanup and backups are functioning separately. A green process probe does not establish a fresh product price, an email receipt, a Telegram receipt or a recoverable database.

Recovering a price tracker means restoring authorized private catalogs and truthful observations without reviving deleted accounts, expired credentials, unsupported store access or old notifications. Ordinary data loss, security-state loss and external effects have different recovery boundaries. The policy must state those boundaries before claiming production readiness.

| Authority | Responsibility |
|---|---|
| [AGENTS.md](../AGENTS.md), [27_Development_and_Agent_Coding_Standards.md](27_Development_and_Agent_Coding_Standards.md) | Workflow, authorization, agent scope and evidence |
| [03_Tech_Stack.md](03_Tech_Stack.md), [09_System_Architecture_and_Data_Flow.md](09_System_Architecture_and_Data_Flow.md) | Existing-resource stack and durable process/domain boundaries |
| Documents 12–18 | Source rights, observation meaning, schedules, signals, episodes and provider outcomes |
| Documents 19/20 | Auth, privacy, key separation, revocation, deletion and fail-closed recovery |
| [25_Data_Model_Spec.md](25_Data_Model_Spec.md), [26_API_Contract_Spec.md](26_API_Contract_Spec.md) | Exact rows, constraints, enums, receipt windows and consumer contracts |
| [28_Testing_Strategy_and_Test_Data.md](28_Testing_Strategy_and_Test_Data.md) | Deterministic/live/operational tests and evidence |
| [29_Deployment_and_Environment_Standards.md](29_Deployment_and_Environment_Standards.md) | Target identity, configuration, roles, probes, release/migration and rollback |
| This document | Monitoring, operational thresholds, retention, backups, reconciliation and incident procedures |
| Planned documents 31/32 and `Implementation/` files | Release scope, task/test mapping, progress and decisions |

The uploaded Saar references do not supply production credentials, a backup location, completed tasks or this project's operational architecture. This document creates no scripts, monitors, backups or server configuration. Changes required by an implementation task must be synchronized with the owning model/contracts; do not add hidden tables, operator endpoints or arbitrary JSON fields.

## 2. Existing resources and explicit limits

Use the user's existing server/domain and suitable existing independent storage/build resources. No mandatory paid monitoring, managed backup, cloud storage, SMS, WhatsApp, proxy, database or hosted incident system is introduced. A free tool is not evidence of free usable storage, a reachable mail route or a second machine.

The initial deployment has one host and one database failure domain. Local monitoring cannot report a completely dead host through that host. A backup on its disk can help recover from a mistaken change, but cannot protect against losing the entire machine/disk.

Record before operational acceptance:

- Deployment/role identities, administrator and existing shared host workloads.
- Actual server/storage/network resources and measured application/backup headroom.
- Available independent backup destination, capacity, custodian, encryption and access path.
- Independently recoverable key material, artifacts/configuration and security reconciliation records.
- Available external observation/notification route, if any, using existing resources.
- Supported failure classes and evidence that the stated objectives are achievable.

If independent storage, recovery keys or reconciliation evidence is unavailable, leave the affected recovery gate BLOCKED. Continue independent implementation, but do not claim host-loss protection or automatically buy a service. Document 31 must explicitly state any release limitation.

## 3. Recovery objectives and readiness meaning

These are initial project targets to verify, not measured achievements or guarantees. A failed rehearsal requires a recorded scope/resource decision, not a silently relaxed target.

| Property | Initial target and boundary |
|---|---|
| Ordinary catalog/history RPO | At most 24 hours of committed ordinary data lost, measured from the selected successfully verified independent backup's database snapshot time |
| Core recovery RTO | At most four hours from authorized recovery start to verified core private service, when existing host/replacement resources, valid backup/keys and complete reconciliation evidence are available |
| Detection | Local critical conditions detected within five minutes while host/monitor are functioning; independent total-host detection only if an existing external observer is configured and tested |
| Routine backup cadence | Start every 12 hours, initial UTC slots 02:00 and 14:00; complete transfer and structural verification within two hours of snapshot start |
| Privacy/security state | No known deletion, revocation or source prohibition may be lost through recovery; unknown reconciliation coverage keeps affected private access/effects closed |
| External delivery | No exactly-once/read guarantee; accepted/uncertain attempts are not blindly resent |
| Native distribution | Separate platform/build/update gates; backend recovery does not reinstall or erase devices |

RPO uses snapshot time, not upload completion or a scheduled job's last start. Twelve-hour starts plus a two-hour completion budget provide headroom; a missed job still requires measuring the age of the last usable backup. A checksum-only artifact is not a usable backup if required keys/rights/reconciliation are missing.

RTO includes target provisioning, decryption/restoration, compatibility, deletion/revocation reconciliation, auth invalidation, resource/security checks and controlled activation. Record detection-to-response and incident-to-recovery elapsed times separately. An unavailable administrator, replacement host or unresolved security gap may prevent the four-hour target; report the actual blocked time instead of excluding it from the incident account.

There is no point-in-time recovery guarantee in the initial logical-backup design. WAL archiving/physical backups require separately specified storage, privacy, reconciliation and restore evidence before adoption. Application rollback and data restoration remain distinct under document 29.

## 4. Operational ownership and schedules

One attributable deployment operator owns release, backup, cleanup, alerts and incident handoff initially. The project owner can be that operator; do not assume a staffed 24-hour response team. Agents operate only under their assigned authorized scope and cannot send messages or administer production merely because a runbook exists.

Use one reviewed host timer/scheduler owner for operational jobs, such as existing systemd timers on the supported host. Do not duplicate the same backup/cleanup schedule in cron, Compose, pg-boss and a client. Application cadence remains document 15's database-backed algorithm.

| Activity | Initial schedule/policy |
|---|---|
| Private process/resource sample | Every 60 seconds, bounded work and no provider contact |
| Operational aggregate | Five-minute windows, no per-owner/product/chat labels |
| Sensitive transient cleanup | Every minute; meet the five-minute live payload removal ceilings |
| Other expired/live-data cleanup | Hourly bounded passes; stricter source deadlines preempt the general schedule |
| Backup | 02:00/14:00 UTC with one target-scoped active run |
| Backup expiry/destination inventory | Hourly; enforced backup hard-expiry is not extended by failure |
| Restore rehearsal | Before first production acceptance, every 30 days, and after relevant schema/queue/crypto/recovery changes |
| Rights/capacity/retention review | Before enabling affected capabilities and after relevant changes; monthly operational review |

No operational loop overlaps itself. A stuck run gets a finite deadline and safe lock/claim recovery; it does not spawn another dump or purge indefinitely. Job state and safe result evidence distinguish start, snapshot, transfer, verification, failure and cleanup.

If resources cannot support the stated cadence, record the affected target/gate. Do not lower collection freshness, delete active subscriptions or skip restore rehearsals silently.

## 5. Monitoring signals and definitions

Use Pino structured logs, restricted document 29 probes, PostgreSQL/application facts and host measurements. No mandatory Prometheus/Grafana/hosted APM stack is selected. A reviewed optional local viewer may be added only if actual resources justify it.

Expose no public operator dashboard, queue console, metrics endpoint, user impersonation or unrestricted SQL tool. Operational summaries are a restricted operator responsibility outside document 26's consumer API. If a future interface persists metrics or adds a route, specify its access/schema in the owning implementation contracts first.

| Signal | Definition and useful denominator |
|---|---|
| Process live/ready | Current role/instance can execute the local probe vs safely admit configured core work |
| API failures | Unexpected 5xx / completed API responses per window; record timeout/no-response failures separately |
| API duration | Ordinary bounded route classes, p50/p95/sample count; renewal/retries and expected rejection classes separate |
| Collection overdue | Eligible target's current next-due time vs database now; exclude explicit pause/unsupported/rights-disabled targets |
| Collection quality | Logical attempts/successes/blocked/extraction failures/held observations by approved store/profile; no product/customer labels |
| Observation freshness | Eligible active targets with fresh accepted facts / eligible active targets; unknown age and held barriers separate |
| Queue/outbox lag | Age of oldest currently eligible due work; quiet/not-before/expired work is not ordinary ready backlog |
| Claims/retries | Active/expired leases, stale generation rejections, recoveries and exhausted retries, without payload dumps |
| Notification outcomes | Logical events, authorized attempts, provider accepted, known rejected, uncertain, suppressed/expired; never labeled recipient reads |
| Telegram receiver | Lease holder/standby state, durable inbox/offset progress, duplicate/rejected update counts; no raw chat text/IDs |
| Auth mail | Pending age vs challenge deadline, accepted/failed/uncertain; actual recipient receipt is a separate live gate |
| Auth/abuse | Aggregated invalid/rate-limited/unavailable counts; do not export emails, IPs, token digests or account fingerprint labels |
| Cleanup | Oldest overdue payload/receipt/private deletion/source erasure, blocked FK stage, rows scanned/purged and current deadline |
| Backup/recovery | Last independently verified snapshot age, destination reachability, archive expiry, last full rehearsal and required recovery inputs |
| Host/database | Available memory, effective service budgets, disk/inodes, WAL/volume growth, pools, lock waits, errors and backup space |

PostgreSQL statistics are useful for database activity, locks and resource diagnosis. Interpret actual selected-version statistics and reset points; they are not a private product-analytics feed. Restrict inspection privileges and avoid publishing query text/parameters that may contain user data. [S04]

Keep metric labels low-cardinality: deployment/role, bounded route class, store/profile, outcome and policy version where necessary. No labels for owner/item/URL/destination/session/request ID. Safe correlation IDs belong in restricted diagnostics, not infinite metrics series.

Monitoring reads are bounded and lower priority than owner/security work. Use indexed queries, scan/time limits and a restricted read role. A monitoring failure must not disable domain authorization or cause an unrestricted query fallback.

## 6. Initial thresholds and response

Thresholds below are operational decisions. Validate them against measured resources; changing them requires an evidence-backed decision, not a retry workaround. API/domain limits in documents 15–20/25/26 remain authoritative.

| Condition | Warning | Critical / action |
|---|---|---|
| Core readiness | One failed one-minute sample | Three consecutive failures; inspect dependency/configuration, stop unsafe admission |
| Unexpected API 5xx | At least 5% in five minutes with at least 20 completed requests | At least 10% on same denominator, or ten unexpected 5xx in five minutes; preserve low-traffic raw counts |
| Ordinary API duration | p95 exceeds document 23's two-second round-trip target for three measured windows on the stated workload | Deadline exhaustion/capacity failures or sustained degradation; do not conflate server-only and client round-trip measurements |
| Eligible collection lateness | More than one effective interval overdue | More than two effective intervals overdue, or oldest eligible work exceeds its own deadline |
| Eligible outbox/wake-up lag | Oldest actionable item more than two minutes overdue | More than five minutes overdue or work expiry reached; investigate, no blind redrive |
| Sensitive payload purge | Any payload overdue by more than one minute | Five-minute live erasure ceiling breached; block affected new secret-bearing capability and fix cleanup |
| Account/source erasure | Approaching its deadline with a blocked cleanup stage | Deadline breached; close affected visibility/effects, preserve minimized evidence and reconcile |
| Independent backup age | More than 14 hours from last usable snapshot | At least 24 hours or no usable backup; recovery objective not satisfied |
| Backup run | No successful verified completion within two hours | RPO deadline threatened/reached, missing keys or unsafe target; stop hazardous steps and report recovery gap |
| Restore evidence age | More than 25 days | More than 30 days or failed relevant-change rehearsal; recovery acceptance open |
| Filesystem bytes/inodes | At least 80% used | At least 90% used, or insufficient measured next backup/WAL/migration reserve; safe backpressure, no arbitrary data deletion |
| Effective service memory | At least 80% of measured budget for five minutes | At least 90% for five minutes or any OOM/restart loop; preserve effects/outcomes and reduce admission safely |
| Pool utilization | At least 80% of approved connection budget for five minutes | At least 90%, acquisition failures or exhausted administrative reserve |
| Provider uncertainty | Any new uncertain attempt | Persistent/high rate relative to authorized attempts; suppress automatic resend and investigate the route |
| Explicit source denial/unsafe connection | Immediate capability incident | Suspend the relevant scope immediately; never wait for an aggregate threshold |
| Reconciliation/crypto/ownership failure | Immediate security incident | Close affected private/effect gates; no permissive fallback |

Percentage thresholds do not hide low-volume failures. Record numerator, denominator and no-sample state; zero requests is not evidence of healthy price collection. A fresh process with no active demand need not produce a price observation.

Intentional pause/quiet hours/source suspension/provider not-before is distinguished from malfunction. Do not undo these controls to clear an alert. The source breaker in document 15 remains three qualifying transient failures and a 15-minute scoped cooldown; monitoring does not create a separate conflicting retry policy.

## 7. Operator alert routing and incidents

Operational alerts are separate from users' product alerts. They contain safe deployment/role/condition/severity/time and an operator evidence reference, never owner catalogs, raw destinations, passwords, OTPs or provider credentials.

Default ordinary testing captures alerts locally. Real operator Telegram/email requires an explicitly configured and authorized destination using a validated existing route; no SMS/WhatsApp/paid fallback is assumed. Do not route incidents to every user or reuse a product rule/destination without purpose authorization.

Initial alert behavior: one open incident per deployment/condition/scope, immediate critical notification if its route is permitted, warning after the defined persistence, one reminder at most every 60 minutes, and a recovery notice after three consecutive healthy one-minute samples. Provider failures use their own bounded operational transport policy and remain visible locally; they cannot recurse into unlimited “alert send failed” messages.

If Telegram is the failing service, a Telegram-only incident route cannot prove notification reachability. Use another existing authorized route or independent local/external observer when available. Record the limitation. A same-host monitor cannot prove total-host availability; periodic manual checks are not described as automated five-minute detection.

For each incident:

1. Identify the affected deployment/capability and actual severity; preserve redacted evidence.
2. Stop unsafe new work using document 29's actual process/configuration fences and current domain controls.
3. Determine durable state: committed facts, leased work, authorized/in-flight calls, accepted/uncertain effects and lost responses.
4. Diagnose the smallest affected boundary; preserve unrelated users/stores/workloads.
5. Apply the authorized compatible repair or isolated recovery; verify its acceptance conditions.
6. Record timeline, actual data loss/delivery uncertainty, remaining blockers and prevention work.

Already transmitted effects are not undone by pausing a worker. Do not erase an uncertain attempt, label a failure as success, replay all backlog, or widen permissions to resolve an incident.

## 8. Retention policy and precedence

Retention is an upper bound, not permission to keep prohibited content. Apply, in order: current source/legal/privacy restrictions; account/resource deletion; existing secret/proof/retry validity windows; this operational policy. The shortest applicable deadline wins. Required minimal references remain only for a specified permitted purpose, never as a reason to retain original private/source content indefinitely.

This document approves document 26's 24-hour ordinary/sensitive safe-outcome windows, original-challenge proof receipts, and the minimized 24-hour deletion receipt exception. It does not extend proof validity or grant access through a retained tombstone.

### 8.1 Live data bounds

| Data group | Initial live retention / purge policy |
|---|---|
| Active catalog/categories/subscriptions/settings | While the owner keeps the account/resource; no silent age-based deletion of active subscriptions |
| Archived items | Remain owner-visible until explicit delete/account deletion; no automatic removal merely because archived |
| Explicitly deleted private item/rule | Visibility/effects fenced at commit; private cleanup within 24 hours, with only documented minimal referenced lifecycle markers retained |
| Price observations/interpretations | Up to 366 days from original acquisition, only within per-source approved history/backup rights; no extension from review or refetch |
| Boundary carry | Retain only permitted attributable minimal facts; never extend a source hard expiry to fabricate a full chart window |
| Raw acquired source HTML/JSON/browser dumps | No persistent production retention by default; bounded acquisition memory only; any diagnostic capture requires an explicit reviewed source/privacy policy and expires within 24 hours or sooner |
| Rejected/held candidate content | At most seven days from acquisition for authorized review, or shorter source limit; thereafter erase content and retain only permitted minimal disposition/provenance needed by referenced facts |
| Resolution/match/source metadata | Only while required by active permitted bindings/evidence; obsolete private content removed within 24 hours after reference release or sooner source restriction |
| Unreferenced terminal runs/attempts | Minimal safe diagnostics at most 30 days after terminal time; referenced minimal provenance follows permitted retained observation/evidence, without raw source payload |
| Owner alert event/activity summary | At most 90 days from event creation; content rights/account deletion may force earlier summary-only/unavailable projection or purge |
| Alert dispatch/test attempts | Minimal permitted safe outcomes at most 30 days after terminal time; accepted/uncertain markers retained through their admitted replay horizon, never retaining forbidden address/content |
| Superseded/disconnected destination address/proof | Fence old work/ownership first; erase obsolete encrypted address/proof within 24 hours of safe release, sooner on account deletion/source requirement |
| Telegram inbox | Existing 24-hour nonterminal/terminal proof ceiling; minimal dedup through at most 30 days, with raw proof/address erased under document 25 |
| Renewal replay ciphertext | Existing 60-second use; physical live removal within five minutes after expiry |
| Email proof/message payload and provisional hash | Existing challenge/terminal rules; terminal/expired encrypted payload removed within five minutes; no retention for diagnostics |
| Pending unverified account | Existing original 48-hour lifetime; expire/revoke material and complete cleanup within 24 hours afterward without extending the original challenge |
| Safe R/S operation outcomes | 24 hours from admission except original-challenge proof receipts; physical expiry cleanup within one hour, no replay after expiry |
| Narrow deletion receipt | 24 hours from deletion admission; only minimized digest/request/root/status references, removed within one hour after expiry unless a separate minimized tombstone purpose still applies |
| Expired action/link/preauth proof material | Ineligible at original expiry; erase sensitive material within five minutes where present; minimal nonsecret result marker at most 24 hours if required |
| Browser coordination context | Ineligible at original30-day expiry; erase digest/key/current binding within five minutes. Retain only D25§6.4's explicit erased-context referential tombstone while required session FKs remain; erase it within five minutes of physical reference release. Isolated restore quarantine erases proof immediately even before original expiry. This exception preserves no credential, account binding or result capability and does not shorten/reset family reuse-evidence retention (DEC-049) |
| Session/family/token digests | Preserve meaningful access/renewal/reuse enforcement until the family's original absolute deadline; purge within 24 hours after that deadline, sooner for allowed secret ciphertext erasure |
| Abuse buckets/admissions/aliases | Preserve the live rolling/blocked windows and original600-second flow-to-admission references across key versions; preserve/move recent expired spacing facts while the flow can resend; purge unneeded identifying hashes within24 hours after the latest applicable enforcement/reference expiry |
| General safe audit events | At most 30 days from creation via explicit `retain_until`; account erasure removes identifying links unless a documented minimal reconciliation purpose applies |
| Account deletion minimized root/request | Until the later of deletion-admission+24 hours and completion+30 days; no email/display/private catalog/credentials; remove within 24 hours after that tombstone deadline once references are safely cleared |
| Independent security/reconciliation entries | At most 30 days from action, and never less than needed to fence every still-restorable older backup; if that conflicts, expire the backup sooner rather than keep the journal indefinitely |
| Crypto key metadata/nonce reservations | Purpose/key-scoped lifetime until no possible authorized live/backup ciphertext or writer depends on the namespace; never age-prune a still-usable writer's reservation |

Expired ciphertext and private values must actually be removed, not just hidden from DTOs. Referential markers do not retain raw keys, codes, addresses, source pages or arbitrary exceptions. Timestamp-based retention uses original acquisition/admission/creation/terminal time as named above; cleanup/read/review does not restart the clock.

Secret-like digests/fingerprints remain sensitive metadata. A token tombstone's retained digest is not a reusable credential. Revoked families remain revoked while their original secrets could otherwise matter. Retention does not reset rate windows or permit an old idempotency key to become a guaranteed new intent.

### 8.2 Logs, metrics, evidence and artifacts

| Artifact | Initial bound |
|---|---|
| Redacted runtime/access logs | At most seven days and 50 MiB per enabled role, whichever limit is reached first |
| Host/database restricted incident diagnostics | At most seven days; only bounded approved content, never ordinary raw production dumps |
| One-minute low-cardinality operational samples | Seven days |
| Five-minute low-cardinality aggregates | 30 days; total operational metrics files/storage capped at 100 MiB per deployment |
| Redacted incident timeline/verification summary | 30 days after incident closure; identifying evidence removed sooner where required |
| Temporary test/recovery traces and plaintext work files | Delete at end of run or within 24 hours, subject to stricter secret deadlines; no unredacted committed traces |
| Application release artifacts | Current release plus identified rollback-compatible predecessor; retain superseded rollback assets for seven days unless the supported open-client window requires a reviewed compatible alternative |
| Public immutable chunk assets | At least the approved seven-day open-client window for compatible current/predecessor releases; never silently serve changed bytes under an old hash |

Enforce byte and time retention using the selected actual logging/storage mechanism. Docker size rotation alone does not prove seven-day erasure. Do not delete daemon-owned active log files blindly; choose and test a supported rotation/retention mechanism during deployment. If time-based retention cannot be enforced, its acceptance gate remains open.

Versioned source/test/specification files are normal repository artifacts, not a reason to commit production operational data. Release/evidence summaries can be permanently tracked only if fully nonsecret/nonidentifying and approved as project records; private incident attachments follow the limits above.

### 8.3 Backups and retention exceptions

Encrypted backup bundles expire no later than seven days from snapshot time, or a stricter source/privacy deadline. No weekly/monthly/yearly archives are selected. Keep at most 16 valid bundles per deployment, including pre-change snapshots; remove the oldest eligible bundle to satisfy count/space without extending any hard expiry. If this would violate the required recovery floor, record capacity failure instead of buying storage or retaining expired files.

Live deletion and transient-payload deadlines apply to live storage. This document approves a bounded encrypted-backup exception of at most seven days for otherwise permitted database snapshots, including historical deleted state and expired encrypted transient rows captured while valid. Such snapshots are inaccessible to ordinary users, never used to validate old proofs, and always undergo invalidation/erasure before restored private access. Password hashes/private catalogs remain protected backup data, not anonymous content.

Source rights may forbid this backup exception or require earlier erasure. Validate backup permission separately, calculate the bundle's earlier hard expiry where required, or use an independently verified omission/sanitized export design before enabling the affected persistent capability. Do not assume encryption permits otherwise prohibited storage. If omission would break restore integrity, keep that capability/recovery claim blocked rather than silently exclude essential data.

The deletion UI/privacy notice must state immediate access/effect closure, live purge within the policy, minimal receipt/tombstone retention and potential protected-backup remnants for at most seven days. Do not promise instant removal from every archive or physical forensic erasure from disk/SSD internals.

## 9. Cleanup, deletion and storage pressure

Cleanup uses bounded indexed batches with current revision/rights checks, finite transaction deadlines, one recoverable claimant and recorded safe stage results. Each task changes only the applicable target; no unbounded scan or global delete because a volume is nearly full.

Order dependent evidence/reference removal under document 25's RESTRICT/composite-FK contracts. Downgrade permitted evidence to `summary_only`/`unavailable`, clear obsolete pointers/scopes, remove private dependents explicitly, and then purge the referenced content. Never disable foreign keys, falsify provenance or substitute zero/null into a retained required field merely to pass cleanup.

Account deletion closes ordinary access/effects and revokes sessions/proofs/intents at the existing atomic boundary. Target live private purge within 24 hours of admission. Remove credentials, private catalog/categories/rules/scopes/events/destination payloads and transient material in bounded idempotent stages. Release canonical email and destination ownership only after actual stage checks/fences. Shared permitted observations may remain for another active owner without deleted-owner linkage.

The 24-hour narrow receipt can remain after private purge, through its original expiry, using the minimized existing structures. The completed tombstone may remain for its 30-day operational purpose with email/display already null. A queue completion is not proof of purge; `completed` requires the model's explicit verification timestamps/stages. A blocked cleanup keeps a truthful state and incident; it cannot release identity early.

Source permission loss immediately closes prohibited reads/derivation/sending. Physical erasure meets the source's specified deadline; hourly generic cleanup is insufficient for an immediate/shorter erasure requirement. If the integration cannot satisfy those deadlines or backup constraints, it is not an approved persistent source.

Disk pressure response prioritizes admission/backpressure, safe expired-log/artifact cleanup and measured storage diagnosis. Do not delete active user catalogs, valid history needed by the stated signal, nonce reservations, reconciliation records or backup/key dependencies arbitrarily. If constraints cannot be satisfied, pause the affected capability and disclose the limitation.

## 10. Backup contents and exclusions

| Included recovery input | Required treatment |
|---|---|
| Application database snapshot | Exact permitted schema/data, migration metadata, private catalog and attributable history; encrypted and integrity checked |
| Compatible queue state | Pinned pg-boss schema/data and application outbox/work facts; never treated as authority to resend after restore |
| Release/configuration manifest | Nonsecret versions, artifacts, target/schema/queue compatibility, resource settings and checksum references |
| Protected key recovery material | Separate custody/recipient encryption; version/purpose/environment IDs and required decrypt-only keys, never public release content |
| Independent reconciliation journal/checkpoints | Deletion/revocation/source prohibition/destination/effect suppression coverage newer than the restored snapshot |
| Required role/grant configuration | Reviewed reproducible definitions; fresh runtime database passwords after recovery rather than publishing cluster credentials |
| Caddy/domain setup | Protected necessary state or a tested authorized reprovision route; preserve actual deployment origin |
| Native signing recovery, where included | Separate document 24 custody; not placed in web/API artifacts or an unrestricted database bundle |

Exclude runtime caches, development fixtures/seeds, node_modules/build caches, raw source-response archives, browser profiles/retailer sessions, debug dumps and secret-bearing logs. Do not mirror entire home/repository trees indiscriminately.

PostgreSQL logical dumps are consistent database snapshots, and a single-database dump does not include cluster-wide roles/tablespaces. Use the matching PostgreSQL 18 toolchain, custom-format archive and explicit reviewed role/grant reconstruction. Dump/restore mechanics do not back up deployment keys or independent reconciliation records. [S01]

Do not copy a running PostgreSQL data directory with a generic file sync and call it a consistent backup. Physical/WAL backup is a separately specified alternative. Custom-format compression is not encryption.

Choose a reviewed local recipient-encryption tool, initially `age`, pinned and license/security reviewed in the operations task. Its maintainer documents file encryption and explicit recipient/identity handling. The backup producer needs recipient public keys; private decryption identity is held separately by the authorized recovery custodian. No paid key service is required. [S05]

Key bundles and reconciliation journal authentication/encryption keys have separate custody from database service credentials. Record safe key IDs/fingerprints and access procedures, never private material in the manifest. Losing the decryption identity may make a bundle unrecoverable; putting its plaintext private key beside the public backup defeats the intended custody boundary.

## 11. Backup procedure and usable-backup criteria

1. Acquire the target-scoped backup lock; validate deployment, database/cluster, permitted bundle rights, destination and available staging/transfer space.
2. Verify pinned tool/release/schema versions, backup role grants, key recipients and current independent reconciliation checkpoint.
3. Establish the database snapshot and record its actual UTC time/identity. Serialize against relevant schema changes; do not infer consistency across independently dumped components.
4. Produce the reviewed PostgreSQL custom archive and protected ancillary inputs. Prefer streaming encryption; if plaintext temporary storage is unavoidable, use restricted run-owned encrypted storage and remove promptly.
5. Verify every process exit; compression/encryption success cannot hide a failed dump. Enforce finite run/transfer deadlines and refuse overlapping jobs.
6. Transfer to the verified existing independent destination into an incomplete run-owned name. Validate received byte count/checksum and recipient/archive metadata before atomic completion.
7. Record the bundle's snapshot time, versions, hashes, permitted hard expiry, recovery-key references, journal checkpoint, destination acknowledgment and verification level.
8. Verify decryption/archive structure on the authorized verifier route and complete the appropriate isolated restore rehearsal. Mark structural and full-restore results separately.
9. Remove plaintext/failed partials under retention, expire old bundles on every destination, and update the safe last-usable-snapshot state only after required verification.

A manifest includes backup ID, deployment ID, original snapshot time, completion time, tool/database/application/queue versions, files/checksums, explicit data omissions if any, rights-policy version, hard expiry, recipient/key IDs, independent journal checkpoint reference and verification results. It contains no raw DSN, password, private key, email, chat ID or catalog URL.

Authenticate the manifest/checkpoint through a reviewed established signature or authenticated independent destination record with a separately protected trust anchor. A checksum stored beside a replaceable archive only detects accidental mismatch; recipient encryption alone does not prove which producer created it. The operations task freezes the compatible existing signing/authentication mechanism and custody before accepting backups. Do not implement home-grown file encryption/signatures or use the application's provider token as the signing key.

An encrypted incomplete upload is not usable. A bundle lacking required decrypt keys or reconciliation coverage is not usable. A readable archive with broken owner/foreign-key relations is not usable. Distinguish `produced`, `independently_stored`, `structurally_verified`, `restore_verified` and `expired` in operator evidence; these are operational result labels, not invented consumer states.

At least one currently valid independently stored structurally verified snapshot must be within the RPO target, with a successful full restore under the same compatible artifact/schema/crypto policy within 30 days and after relevant changes. This reusable rehearsal evidence does not guarantee every future archive; detect per-bundle corruption and rehearse regularly.

The backup destination is checked by actual inventory/readback, not a mounted path string alone. A disconnected disk cannot meet a 12-hour independent-copy schedule until it is reachable and tested. Transfer failure never deletes the last valid backup, resets its snapshot age, disables encryption or extends hard expiry.

## 12. Independent reconciliation source

### 12.1 Required purpose and minimal content

An older database contains older authorization truth. Its own deletion/outbox/audit tables cannot establish that no deletion/revocation happened afterward. Maintain a separately protected, independently recoverable reconciliation source using existing resources.

The recovery record covers at least account deletion/suspension and credential/security changes, destination release/replacement, source-right revocation, known terminal/uncertain external attempts, and cryptographic writer/namespace retirement. Use opaque internal IDs, action kind, effective time, relevant revision/epoch/version, operation reference and safe outcome. No email/chat address, password/code, full catalog, raw provider message or price payload is required.

Entries have environment identity, monotonic sequence, action reference, version, UTC time, previous-entry/checkpoint integrity and authenticated manifest/checkpoint coverage. Store encrypted/authenticated records on the independent destination. Missing ranges, wrong identity, broken integrity, older-than-backup checkpoints or an unproven tail are recovery blockers.

This is a restricted recovery artifact, not a consumer endpoint, public event stream, new authentication token or undisclosed application schema. Implementation must specify its export/admission atomicity and map it to existing durable domain facts/outbox, synchronizing documents 25/26 where new persistence is actually required. Never make an external storage call while holding a long application SQL transaction.

### 12.2 Coverage and honest failure limits

Initial asynchronous export/checkpoint cadence is at most 60 seconds while resources are healthy, with alerting on any unacknowledged gap. That cadence does **not** prove zero loss of the final minute on total host failure. Ordinary catalog RPO does not permit losing a security deletion or forgetting an authorized provider call.

For a planned restore while the authoritative primary survives, fence admissions/effects, finish/reconcile in-flight operations, export the final durable security/effect state, verify the independent checkpoint and record the closed coverage interval before restoring. This can establish the required tail coverage.

For an unplanned total loss, require evidence that the independent journal covers the relevant lost interval. If that evidence is absent, keep restored private access/effects closed; do not silently regard the last received checkpoint as the failure-time truth. A provider may have accepted a call whose result was never committed; the corresponding uncertainty must be preserved or conservatively suppressed.

A stronger total-host-loss service may require independently durable admission/security intent before acknowledging the affected action, or another proven complete independent recovery mechanism. That mechanism is a separate architecture/atomicity feasibility gate, to be specified and tested in documents 25/26/29 before dependent release claims. No second service/storage resource is presumed available, and this document does not secretly change the current deletion API's commit contract.

If journal completeness cannot be established, affected accounts/destinations/sources remain quarantined; unrelated public shell/health can recover without private exposure. Fresh login with a password from the old backup is not proof that the account was not later deleted or its password changed. A normal proof or operator guess cannot erase this gap. Document the actual recovery limitation and approved scope; never claim the four-hour private RTO or zero-security-state-loss gate passed under it.

Journal retention is at most 30 days. It must cover all still-restorable older bundles and their admitted effect/security horizons. Expire unsafe/older backups if keeping required coverage would violate retention. An old manually retained archive outside inventory is not an authorized restore candidate.

## 13. Restore procedure

### 13.1 Isolated setup

Restore only under the authorized target-specific recovery plan. It identifies incident/failure class, backup/key/checkpoint references, expected ordinary data loss, affected accounts/capabilities, current trusted release and intended new target. Never restore over a live production database as an exploratory check.

Provision a fresh run-owned recovery database/volume and restricted network under document 29. Keep `PT_PRIVATE_ACCESS_ENABLED`, collection, auth mail, Telegram receive/send and rendering disabled. No production provider token/route is mounted in the restore verifier. Test target/cluster identity before any create/drop/import.

Verify archive integrity, hard expiry, source restrictions, decryption authorization, compatible PostgreSQL/app/queue versions, required keys and current independent reconciliation coverage. Reject expired, wrong-environment, tampered or incomplete bundles. Decryption identity remains in the authorized verifier boundary.

### 13.2 Import and reconcile

| Step | Required outcome |
|---|---|
| Decrypt/import | Protected bounded temporary files/stream; exit on restore errors; no partial-success claim |
| Recreate roles/grants | Reviewed owner/runtime mapping and fresh credentials; no blanket superuser runtime |
| Check persistence | Migration checksums, queue compatibility, FK/check/unique integrity, attributable values and original timestamps |
| Reconcile privacy/security | Apply complete independent deletion/suspension/revocation/rights/destination instructions; erase prohibited/private dependents before visibility |
| Invalidate old auth | Revoke restored families/tokens, preauth/browser coordination, challenges/grants/link proofs and replay payloads; require fresh sign-in/codes |
| Prepare crypto | Retain only authorized decrypt/verify keys; install fresh independently generated write keys/nonce namespaces; no restored old writer reuse |
| Reconcile effects | Preserve accepted/uncertain/expired terminal truth; suppress unauthorized and pre-recovery delivery backlog; remove obsolete claims/intents safely |
| Rebuild current projections | Recompute only from permitted compatible attributable observations; stale/unknown/held data stays ineligible |
| Analyze/verify | Statistics and bounded query plans, role readiness, counts/relations, owner isolation, clocks and resource checks |
| Restricted smoke | Controlled accounts/read paths behind maintenance after private gate prerequisites; no real message/retailer fetch |
| Activate | Authorized document 29 selection; open private access only after reconciliation passes; enable individually approved effects separately |

Use `pg_restore` with the reviewed archive/ownership selections and error-stopping behavior. PostgreSQL warns that restore content can execute database code; use trusted verified project artifacts and an isolated restricted target rather than treat an arbitrary uploaded dump as harmless data. Exact transaction/parallel options depend on the measured schema/queue operations. [S03]

Do not edit applied migration metadata to make an incompatible restore appear current. Run only the tested migration path under serialized operational ownership. Database statistics are refreshed after import as appropriate; that cannot change observation acquisition times. [S01]

Restored pg-boss storage is transport state, not permission to execute its historical backlog. Fence/clear incompatible wake envelopes only through the reviewed pinned queue procedure, then reconstruct bounded eligible work from current application facts. Do not call a broad destructive queue purge without inspecting ownership and the recovery plan.

### 13.3 Recovery admission boundary

Preserve historical events/outcomes for permitted replay but suppress price-delivery attempts whose events/intents predate the recovery activation cutoff. Accepted and uncertain attempts remain terminal; expired events never revive. After activation, newly acquired eligible prices can create new episodes under current rule/cooldown/resume policy. Missed collection slots coalesce without synthetic backdating.

Auth mail from the old snapshot is never sent; require fresh deliberate flows. Restored destinations require current independent ownership/routing evidence and existing account effects consent. If the journal cannot establish that a destination was not released/replaced, keep it blocked; ask for a new authorized link through the normal flow only after the account itself is safe.

Returning to the same immutable production environment for an authorized recovery is distinct from using a recovery/test identity. Encrypted associated-data checks must continue to match original permitted envelopes. An isolated verifier receives only scoped authorized decryption context; do not rewrite ciphertext environment/owner fields or import production keys into ordinary tests to bypass binding. Fresh writes use the new production write namespace after activation.

## 14. Restore verification and rehearsal

Rehearsal uses synthetic datasets for routine automated checks. If an assigned approved procedure requires a real protected backup, use a sensitive isolated environment, restricted custody and no external effects. Neither a pg_dump exit code nor archive listing proves restoration.

Required assertions include:

- Two-owner catalog isolation, exact association/rule/destination relationships and correct shared-source preservation.
- Exact minor-unit amounts, original timestamps, gap/variant/quality/rights segments and honest insufficient history.
- Deleted/suspended accounts and released destinations do not regain access or routing.
- Old access/renewal/OTP/action/link/receipt material cannot authorize new private/effect operations.
- Fresh write-key/nonce state works; wrong owner/environment/key/tag remains rejected.
- Accepted/uncertain/expired deliveries are not sent again; pre-recovery backlog is suppressed.
- Current source permission is enforced before private price replay and newly admitted collection.
- Schema/queue/grants/pools/private probes, backup manifest and artifact compatibility pass.
- Measured data loss uses snapshot age, and complete private-ready elapsed time satisfies the applicable RTO target.

Fault cases cover corrupted/truncated archive, missing decryption key, wrong target, unsupported queue schema, interrupted import, missing journal sequence/tail, expired backup/source rights, absent independent destination and full disk. Each fails safely with the right gate remaining closed.

Record the actual tool/artifact/config versions, workload, original snapshot and journal checkpoints, commands/procedures, checks/counts, stage durations, data-loss boundary and remaining limitations under implementation evidence. Clean up the isolated sensitive target and plaintext files afterward; keep only redacted results.

## 15. Key, namespace and backup expiry lifecycle

Recovery custody includes database archive recipients and application encryption purposes separately. Provider keys can be freshly reprovisioned only through their authorized provider/account mechanisms; do not assume they can be reconstructed from a dump. Caddy/native signing credentials have their own protected recovery paths.

Old application encryption keys may remain decrypt-only while permitted live envelopes or valid backup dependencies require them. Key IDs identify exact material; do not try every key until something decrypts. HMAC verification remains within the bounded active set/expiry rules from documents 20/25.

Nonce reservation rows remain while the corresponding key is capable of writing or any allowed retained ciphertext/restore namespace depends on them. A crash-reserved unused nonce is not reclaimed automatically. After restore, select genuinely new key material and namespace; changing a label on old material is not rotation. Disable restored writers before any encryption.

Retiring a key requires: no live write authority, authorized live re-encryption/revocation completed, no valid backup requiring that key unless an explicitly protected decrypt-only copy remains, and registry/ledger/custody inventories synchronized. Never delete the last decryption identity because a seven-day log cleanup script matched its filename.

Expire encrypted bundles on all inventoried destinations by their manifest deadline. Encryption-key disposal alone is not claimed as forensic erasure; remove the stored files/replicas and record actual reachability/cleanup. Offline/unreachable copies create an explicit erasure/retention incident and do not extend the policy silently.

## 16. Common incident runbooks

| Incident | Immediate action | Required recovery evidence |
|---|---|---|
| Worker crash/backlog | Check current database/claim generations, stop duplicate intake, restart only the scoped compatible worker | Lease recovery, bounded attempts, no duplicate accepted observation/event/send |
| Database outage | Fail closed for auth/quotas/writes/effect authorization; preserve already-authorized call uncertainty | Actual persistence/compatibility before admission, no unlimited fallback |
| Retailer block/parser drift | Suspend affected route/profile; retain honest attempt/old freshness status | New permitted access/parser evidence; no CAPTCHA/proxy evasion |
| Telegram/mail outage | Pause/degrade affected transport, inspect actual authorized/uncertain states | Bounded existing retry policy and current destination/challenge validity, no new-secret transport retry |
| Backup failure | Preserve valid older bundle, check target/key/destination/space and snapshot age | Independent valid copy within RPO and structurally/full-restore verified criteria |
| Disk/connection/memory pressure | Apply safe admission/backpressure; inspect growth and approved expired artifacts | Measured headroom/budgets and unchanged active subscriptions/security references |
| Cleanup overdue | Close prohibited visibility/effects, inspect exact FK/deadline stage and retry bounded cleanup | Actual live purge/release, backup/journal implications and truthful deletion state |
| Ownership/secret compromise | Close affected access/effects, revoke/rotate under current contracts and preserve minimized evidence | Corrected isolation/key state, attributable scope and permitted incident record |
| Failed release | Document 29 compatible rollback or bounded forward repair | Exact installed artifact/schema/key state and required smoke checks |
| Corruption/host loss | Isolate candidate recovery, inspect backup/keys/independent journal coverage | Full restore/reconciliation; unresolved tail keeps private/effect gates closed |

No runbook authorizes user impersonation, bulk messaging, production data reset or public incident disclosure. If communications are assigned explicitly, use verified recipients and the approved scope; otherwise prepare a reviewable message without sending. Preserve uncertainty in owner-facing status and incident results.

## 17. Planned operations interfaces

Follow document 04's planned `scripts/operations/backup.sh` and `restore.sh`, using reviewed Node/config/service helpers where appropriate. They are guarded operator entry points, not independent domain implementations. Implement them only in assigned tasks; this document does not create executable commands or credentials.

| Interface | Initial argument contract |
|---|---|
| Backup | `--target <deployment-id> --config <absolute-path> --destination <allowlisted-destination-id> --mode <verify\|create>` |
| Restore | `--target <recovery-deployment-id> --config <absolute-path> --backup <backup-id> --journal <checkpoint-id> --mode <verify\|restore-isolated>` |
| Planned cleanup operator | Explicit target/config and allowlisted cleanup scope; supports nonmutating inspect before an authorized bounded pass |
| Planned monitor operator | Explicit target/config and bounded one-shot/managed sampling mode; no consumer API or provider sends by default |

All selectors/modes are required. Backup verify inspects target/config/destination and existing manifest readiness without creating a dump/send. Restore verify inspects artifact/target/keys/checkpoint; restore-isolated rejects live production identity/volume and never activates private/outbound effects. Production activation is document 29's separately scoped release operation.

Reject unknown/duplicate arguments, target/config mismatches, raw URLs or arbitrary SQL/path traversal. Backup IDs resolve only through the verified inventory; destination IDs resolve only through provisioned existing destinations. Exit 0 means the selected operation really passed, 2 invalid input/target configuration, and 1 execution/precondition failure. Missing tooling is NOT RUN/BLOCKED, not a successful placeholder.

Never pass DSNs/passwords/decryption identities as command-line values, print full environment, interpolate credentials into shell text or allow partial pipeline success to mask errors. Use protected files/standard input and checked child processes. Scope locks/temporary files/cleanup to the verified run; no broad delete/prune or chained stop/reset/seed/restart sequence.

Production backup/restore/purge/sending operations require their session/task authorization. Finish the concrete isolated artifacts/tests/plan first when a final external/destructive action still needs approval. Do not request permission again for ordinary authorized inspection or reversible work.

## 18. Acceptance, evidence and remaining gates

All checks begin NOT RUN. Implementation progress belongs in the assigned phase/control files, not checked boxes in this specification.

| ID | Required result |
|---|---|
| OPS-01 | Resource/operator/destination/key inventory exists within the no-additional-spending boundary |
| OPS-02 | Restricted probes/samples distinguish live, ready, capabilities and real provider/receipt limitations |
| OPS-03 | Metric denominators, bounded queries/labels, thresholds and critical incident dedup/recovery work |
| OPS-04 | Actual log/sample/artifact byte and time retention is enforced without deleting unrelated/required data |
| OPS-05 | Sensitive payload/proof/receipt cleanup meets expiry and physical-purge bounds |
| OPS-06 | Account/item/source deletion, minimized receipt/root exception, FK-safe purge and shared history preservation pass |
| OPS-07 | Source backup permissions and bundle expiry are enforced; prohibited content is not retained by encryption alone |
| OPS-08 | Consistent encrypted backup independently stored/verified with actual snapshot time, safe manifest and required keys |
| OPS-09 | Corrupt/missing/expired backup and wrong target/key cases fail safely |
| OPS-10 | Complete independent reconciliation intervals verified; missing tail blocks private/effect recovery |
| OPS-11 | Isolated restoration preserves exact prices/provenance/ownership and compatible app/queue/grants |
| OPS-12 | Restored auth/proofs invalidated; deletion/rights/destination revocations cannot be resurrected |
| OPS-13 | Fresh write-key/nonce namespace and decrypt-only key dependencies are verified |
| OPS-14 | Accepted/uncertain/expired/pre-recovery deliveries suppressed; new authorized work resumes without historical catch-up |
| OPS-15 | Actual ordinary RPO/private RTO meets the stated supported-failure targets with honest blocked time and loss reporting |
| OPS-16 | Pre-release/30-day/relevant-change restore rehearsal has recorded evidence and sensitive-target cleanup |
| OPS-17 | Incident runbooks preserve state/uncertainty and do not introduce unauthorized sending/destructive operations |
| OPS-18 | Missing independent observer/storage/security-tail resources remain explicit scope/readiness blockers |

Evidence identifies task/requirement/acceptance IDs, deployment/release/config, backup/checkpoint/version/key references, exact procedures, actual UTC timing/results, safe diagnostics and limitations. Use PASS/FAIL/NOT RUN for checks and separate BLOCKED task state. Do not mark AS-015 or DEP-18 complete from a document, sample manifest, local-only dump or untested restoration.

This policy freezes initial retention/cadence/threshold/RPO/RTO decisions while leaving actual machine budgets, independent resource availability and security-tail atomicity dependent on measured feasibility. Document 31 must approve the supported release scope; document 32 must map these gates to tasks/tests. None of the monitoring, deletion, backup or recovery behavior is implemented or verified by this authoring task.

## 19. Official references

Checked 2026-10-02; use the selected compatible installed versions during execution. Most numeric policies above are project decisions, not PostgreSQL/provider defaults.

| ID | Official source | Use |
|---|---|---|
| S01 | [PostgreSQL 18 — SQL dump backup](https://www.postgresql.org/docs/18/backup-dump.html) | Consistent logical snapshots, role/global boundaries and restore analysis |
| S02 | [PostgreSQL 18 — pg_dump](https://www.postgresql.org/docs/18/app-pgdump.html) | Reviewed archive creation/options and compatibility |
| S03 | [PostgreSQL 18 — pg_restore](https://www.postgresql.org/docs/18/app-pgrestore.html) | Controlled restoration, errors and trusted-content boundary |
| S04 | [PostgreSQL 18 — Cumulative statistics](https://www.postgresql.org/docs/18/monitoring-stats.html) | Restricted activity/resource diagnosis |
| S05 | [age maintainer repository/documentation](https://github.com/FiloSottile/age) | Local recipient-based backup encryption and identity custody |

These sources do not prove a backup destination exists, this application's data can be restored, security-tail coverage is complete, or a retailer allows archived content. All operational verification remains NOT RUN.

## P03-S03-T006 partial auth maintenance — 2026-11-01

The implemented auth-only worker loop uses durable deletion stages/claims plus validated broker wakes, bounded expiry and actual private-row verification before canonical release. Explicit queue-migrator provisioning (`db:queue:auth-cleanup`) precedes worker startup. Startup installs nothing. Saved authorized/uncertain mail work delays private deletion until its original permit/deadline reconciliation; minimized actual outcomes survive in audit. Original48-hour pending expiry, original absolute family/token retention,600-second admission references and completed-root/receipt retention are exercised on disposable PostgreSQL runs with synthetic clock controls. They establish local correctness, not target-host capacity or physical-removal deadlines under load.

The user resolved Q-008 with explicit erased-context tombstones (DEC-049); prompt proof erasure preserves only the required nonsecret context reference until original family evidence can be removed. The isolated restore guard requires an exact marked local run and stopped client connections, durably blocks old crypto selections before invalidating restored authority, and remains quarantined on repeat/interruption. It cannot authorize reopening, independent journal reconciliation, fresh keys/namespaces or target-specific recovery. Those remain separately required. No independent backup round trip, production operation or live provider effect was performed. [Evidence](Implementation/Evidence/P03/P03-S03-T006_Resumable_Auth_Cleanup.md) owns actual outcomes and remaining acceptance.

## P03-S01-T007 local mail-maintenance implementation — 2026-10-25

The worker now provides keyless bounded priority maintenance for expired proofs, terminal ciphertext and expired SMTP permits/claims. Expiry cleanup does not require an enabled SMTP route or usable decryption key. Process up to20 candidates serially per ordinary two-second worker tick; each candidate reacquires account/challenge/delivery authority. Expiry/erasure takes priority over pending sends, and every candidate source is bounded. Record unconfirmed started attempts as uncertain before releasing their expired permit, after saved deadline+five seconds and lease expiry; unstarted recovered attempts are definite nonsubmission. Stored retry backoff remains separate. A generation check prevents a stale result from freeing replacement work.

P03-S02-T004 (2026-10-27) separately adds keyless renewal-replay erasure through forward0007. The hardened worker-only function clears all six envelope fields in1–20-row expiry-index batches with SKIP LOCKED; no token/operation tombstone is removed and no ciphertext is returned. The worker performs at most five batches per existing2s cycle without replay keys or provider capability. Lookup refuses expired replay immediately; revocation erases retained replay data atomically. The five-minute live-removal ceiling remains mandatory, with the existing overdue-purge alerts and admission closure on breach. Actual local worker restart/cleanup coverage and workload limits belong to [primary evidence](Implementation/Evidence/P03/P03-S02-T004_Atomic_Rotation_And_Replay.md); existing-host capacity, monitoring and independent recovery are not established by local synthetic samples. Apply the explicit reviewed migration before the worker release; never perform startup migration or erase nonce/reuse evidence to clear a backlog.

Terminal transitions erase mail payload immediately; expiry helper erases code/PHC and invalidates pending proof reservations/receipts. Broker wake reconciliation is bounded and waits30 seconds before replacing a lost/completed wake; it does not create a new challenge or send authority. [Local evidence](Implementation/Evidence/P03/P03-S01-T007_Account_Mail_Delivery.md) includes synthetic real-PG/process checks, not production capacity or the five-minute target-host SLA. Generic quota/admission/audit/receipt physical retention, actual operational cadence under load, independent recovery and live delivery remain with their owning tasks and qualification gates.

P03-S03-T005 operational boundary (2026-11-01): local admission now closes current account access/effects and atomically records deletion request, original24-hour narrow receipt, safe bounded audit and cleanup outbox. This is authoritative primary-database state only. It is not evidence of physical erasure, independent reconciliation export/tail coverage, backup erasure or recovery qualification. Actual cleanup must enforce existing24-hour live purge,24-hour receipt and minimized completed-root policy in bounded verified stages; missing future-module/independent recovery resources remain explicit gates. Previously authorized fake test-mail outcomes remain separately recorded after cancellation; no external recall is inferred. [Primary evidence](Implementation/Evidence/P03/P03-S03-T005_Deletion_Admission_And_Receipt.md).
