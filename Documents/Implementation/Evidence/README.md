# Implementation Evidence

> Project: Personal Price Tracker — working title  
> Document version: 1.0.0  
> Date: 2026-10-07 (Asia/Calcutta)  
> Intended location: `Documents/Implementation/Evidence/README.md`  
> Status: evidence naming, content, handling and applicability policy  
> Implementation/release verification: NOT RUN; this README records no completed task or executed acceptance

## 1. Purpose and authority

Keep enough attributable, safe evidence to explain what was tested, which result it established and what remains unverified. This directory holds phase/task verification records and permitted supporting artifacts. A file’s existence, a passing command or a screenshot alone does not prove every task assertion or a full release gate.

| Authority | Responsibility |
|---|---|
| [AGENTS.md](../../../AGENTS.md) | Project guardrails, completion and authorization |
| [AGENT_PROTOCOL.md](../AGENT_PROTOCOL.md) §§5/9/10/13/15 | Execution workflow, required evidence, completion, interruption and closeout |
| [D28 — Testing Strategy](../../28_Testing_Strategy_and_Test_Data.md) §§5/17–19 | Safe targets, test procedures, distinct live/device gates and result meanings |
| [D29 — Deployment Standards](../../29_Deployment_and_Environment_Standards.md) | Immutable target identity, role/effect isolation and deployment acceptance |
| [D30 — Operations and Recovery](../../30_Monitoring_Backup_and_Recovery.md) §§8/13–15/18 | Retention precedence, diagnostic limits, usable restore and cleanup |
| [D31 — MVP Scope](../../31_MVP_Scope_and_Future_Roadmap.md), [D32 — Traceability](../../32_Requirements_Traceability_Matrix.md) | Included obligations, AS/G31 gates and actual task/check/evidence bindings |
| Owning phase and domain/D25/D26 contracts | Task acceptance and exact expected behavior |
| This README | Record names, organization, minimum content and safe handling; no competing runtime contracts |

References Dxx identify numbered files in the [documentation index](../../README.md). Task IDs must exist in their owning phase. Requirements, journeys, scenarios and gates keep their existing identifiers. The attached Saar material supplies neither accepted work nor safe artifacts for this project.

## 2. Directory and naming rules

Use phase folders `P00` through `P13` for the current plans. Create a task record only during authorized execution or when recording an actual unrun/failed acceptance and its known dependency. No phase folder or sample task record is created by authoring this README.

| Item | Name/path rule |
|---|---|
| Primary task/subject record | `Evidence/Pnn/Pnn-Sss-Tttt_Subject.md` |
| Run history in the primary record | Separate dated run sections, with actual UTC times and immutable previous outcomes |
| Separate rerun record when needed | `Evidence/Pnn/Pnn-Sss-Tttt_Subject__YYYYMMDDTHHMMSSZ_RunNN.md` |
| Permitted supporting artifacts | `Evidence/Pnn/Pnn-Sss-Tttt_Subject_artifacts/<run-id>/<safe-name>.<extension>` |
| Shared integration evidence | Store once under its actual responsible task; list all supported task/assertion IDs and link to it from other records |

Here `nn`, `ss` and `ttt` are the actual zero-padded phase, sprint and task numbers; `Subject` is a short stable ASCII name describing the verified boundary. Use letters, digits and underscores; avoid spaces and private identities in filenames. Run IDs and timestamps describe actual execution, not planned dates. Do not put email addresses, chat IDs, product-search text, private URLs, host addresses or secrets in names.

Preserve primary evidence paths already specified in phase plans. For example, `Evidence/P00/P00-S01-T001_Execution_Baseline.md` is the existing planned P00 output. It is an illustration here, not an authored evidence record. Do not rename it merely to append a run timestamp. Multiple subjects for one task are permitted when their assertion/evidence boundaries are explicit; do not duplicate the same acceptance result to inflate coverage.

A supporting file must be redacted, rights-permitted, bounded and relevant. Link only to artifacts that actually exist. If sensitive proof must remain in an existing restricted operational custody location, the repository record keeps only a safe logical reference, access/retention responsibility and permitted conclusion; never copy the private proof into this directory.

## 3. Results, scope and applicability

Check results use **PASS**, **FAIL** or **NOT RUN** under D28/D30. Task state is separate: NOT STARTED, IN PROGRESS, BLOCKED or DONE. A prevented check is NOT RUN with its named dependency; the affected task may be BLOCKED. Do not invent an exit code or treat an absent runner, missing device or planned procedure as a successful command.

| Result | Meaning |
|---|---|
| PASS | The stated assertion was actually exercised and met, with applicable evidence |
| FAIL | Actual execution contradicted the assertion or failed; record the failure and scope |
| NOT RUN | No applicable execution result exists; state why and the prerequisite/next action |

For a record covering several required checks, retain individual results. Overall PASS requires all its required assertions to pass; any required failure makes the record FAIL, and a record without failure but with required unexecuted assertions remains NOT RUN/incomplete. Never hide partial PASS or FAIL behind a build summary. Nonapplicable behavior is explained in the scope boundary rather than marked as a passed required check.

These descriptive evidence classes distinguish what was exercised; they are not new API/model enums:

| Scope | What it can establish | What it cannot substitute for |
|---|---|---|
| Deterministic fixtures/unit/domain | Contract arithmetic, matching, state transitions and controlled boundaries with independent expected values | Live rights, provider receipt, real durable database behavior or physical-device acceptance |
| Real database/queue/integration | Actual PostgreSQL/pg-boss transactions, constraints, locking, sharing, fences, races and restart behavior | Store permissions/throughput or notification receipt |
| Built web/browser | The identified built artifact’s actual journeys, states and recorded browser/accessibility/performance checks | Missing actual browser/device/assistive rows or native parity |
| Native component/automation | Identified native logic/components and declared emulator/automation coverage | Signed physical install/update/distribution acceptance |
| Physical device | Actual signed artifact on the recorded physical device/OS, lifecycle, supported journeys and update results | Untested devices/platforms or provider/live capability |
| LIVE | Current permitted source/provider/variant/context, actual observation and authorized receipt where required | Another source/date/profile, forecast, exactly-once delivery or human read |
| OPS | Actual target/role/guarded rollout, independent backup/reconciled isolated restore and measured limits | A planned manifest, same-disk copy, dump exit code or unconditional disaster-recovery guarantee |

Record the actual environment class separately: development, automated test, staging/rehearsal, production or recovery. Automation versus manual/visual versus physical observation is also explicit. A broad suite name does not erase these distinctions.

## 4. Required contents of every record

| Field | Required evidence |
|---|---|
| Identity and purpose | Actual phase/task/subject, responsible agent/operator and concrete behavior being verified |
| Acceptance mapping | Applicable FR/NFR/BR/UJ/T28/AS/G31 IDs and individual task assertions; exact owning sections/versions |
| Revision and change boundary | Actual code commit or meaningful reviewed diff identifier, worktree and changed modules; identify uncommitted state honestly |
| Artifact/configuration identity | Relevant build/hash, migration/schema/queue versions, policy/profile/rights revision and role configuration identity; no secret contents |
| Environment and guards | Actual target class/logical ID, isolation/egress/effect settings, owner scope, prerequisites and known limitations |
| Tools and clients | Actual relevant runtime/package/database/browser/assistive/device/OS versions and release signing/install identity where applicable |
| Dataset and timing | Synthetic seed/manifest, logical run/owner/target IDs, UTC start/end, clock/fault conditions and acquisition/checkpoint times as relevant |
| Procedure | Actual inspected command or bounded manual procedure, exercised steps and safe prerequisites; distinguish planned steps from executed ones |
| Independent expected assertions | Expected outcomes derived independently from the code under test, including relevant negative/race/failure cases |
| Actual observation | Result per assertion, exit outcome if applicable, counts, measured values/units and safe durable-state/output excerpts |
| Support and privacy | Existing redacted artifact links, approved rights/retention scope and cleanup/custody outcome |
| Limits and next work | Untested scope, failed/unrun checks, named dependency/defect, affected gates and precise next verification |
| Applicability review | Why reused evidence still covers current revision/config/rights/device scope, or what must be revalidated |

If no Git repository exists, state that fact and use an attributable changed-file/diff identity suitable for the task; do not fabricate a branch or commit. A hash identifies bytes, not acceptance. Checksums are appropriate for nonsecret approved code/release artifacts; secret-derived fingerprints/digests and private-content hashes remain sensitive metadata under D30 and are not automatically safe to publish.

Record commands accurately but redact credential-bearing arguments, URLs and paths before retention. Note that redaction occurred and how credentials/targets were supplied through protected mechanisms. Do not embed runnable secrets or print environment files. If an invocation cannot safely be reproduced verbatim, preserve the nonsecret procedure/tool interface and guarded resource role with explicit redacted fields. No command is prescribed here as already installed or executed.

## 5. Copyable task evidence record

The following is an unexecuted skeleton. Replace placeholders with actual observations; leave unrun results explicit. Copy it only to the actual task’s approved evidence path. Do not use template IDs or make a sample record PASS by default.

````markdown
# <Actual task ID> — <Evidence subject>

| Field | Actual record |
|---|---|
| Responsible owner / date | <Owner; actual UTC record/execution dates> |
| Task / requirements / assertions | <Existing IDs and owning sections/versions> |
| Evidence scope / method | <Deterministic, real DB/queue, built web, physical, LIVE or OPS; automated/manual/visual> |
| Environment / safe target | <Actual class/logical target and verified guards; no credentials> |
| Revision / worktree / diff | <Actual identity and relevant uncommitted boundary, or truthful no-Git record> |
| Build / schema / config / rights | <Nonsecret relevant identities and versions> |
| Tools / browser / device | <Actual versions and signed artifact/device identity where relevant> |
| Overall result | NOT RUN |
| Remaining dependency | <Named actual reason, affected acceptance and next safe action> |

## 1. Scope and prerequisites

<Concrete acceptance covered; explicit untested boundaries. Actual reviewed resources, isolation, source rights and action scope. No implied grant from this evidence file.>

## 2. Dataset, clock and expected outcomes

<Safe synthetic manifest/seed or permitted live/OPS scope, logical run IDs, fixed clock/fault conditions where relevant. Derive expected assertions independently.>

## 3. Execution runs

### <Actual UTC run ID/time; do not fabricate a run for planned work>

**Start/end:** <Actual UTC instants or not executed>.  
**Procedure:** <Executed nonsecret command/steps, or clearly planned procedure>.  
**Guards:** <Actually verified target/effect/egress/isolation boundaries>.  
**Exit outcome:** <Actual exit code/outcome or not executed>.  
**Change from previous run:** <Actual implementation/config difference or none>.

| Assertion / check ID | Independent expected observation | Actual observation / units | Result | Safe existing artifact or limitation |
|---|---|---|---|---|
| <Actual check> | <Expected value/boundary> | <Observation or not exercised> | NOT RUN | <Existing reference or named prerequisite> |

<Preserve partial results, relevant failures/races/attempt counts and bounded redacted observations. Do not replace prior FAIL with a later green line without its change/retest trail.>

## 4. Applicability, limits and remaining work

<Current revision/config/rights/device scope; prior evidence reuse review; failed/unrun assertions, exact blockers/defects and affected dependent gates. State the next required check.>

## 5. Privacy, retention and cleanup

<Redaction/rights review, custody of restricted proof, permitted attachment expiry, temporary trace/target cleanup outcome. Record incomplete cleanup as an actual limitation/incident.>

## 6. Record synchronization

<Actual phase/D32/PROGRESS/HANDOFF and relevant blocker/DEC/spec changes; pending synchronization stays explicit. No task DONE until all applicable acceptance and records agree.>
````

Keep the record proportionate to the task. A document-consistency task may need only precise file/identifier/link review and scope; a race, live loop or restore needs its detailed conditions and independently observed outcomes. Do not run unrelated suites merely to fill fields or publish huge logs to make the record look substantial.

## 6. Additional evidence for gated work

### 6.1 Source rights and live price observations

Identify each independently reviewed source/method/profile/context and current permission/limits/retention/derivation/notification evidence with check date and safe policy references. Attribute exact material variant/purchase unit, seller/context where applicable, observed currency/basis/components/stock/quality and original acquisition time. Unknown fees/eligibility and failed-refresh age remain explicit. Capture only source-permitted minimized facts, not default raw retailer dumps.

A live two-store comparison needs current independent permitted routes and actual equivalent-variant/context observations across both; two unrelated products or two URLs from one source are insufficient. One source/date/profile cannot approve another. Keep synthetic historical observations isolated; never manufacture elapsed live history to reach readiness. Cold/insufficient history can be valid honest UI behavior but cannot establish a ready below-usual baseline.

### 6.2 Authentication mail and Telegram

Use intended controlled accounts/chats within the already authorized scope. Record actual challenge/recovery behavior and receipt confirmation through safe logical test references; fake SMTP/provider acceptance does not prove inbox receipt. Do not retain codes, email addresses, link proofs or message bodies in repository evidence.

For Telegram distinguish ownership proof/confirmation, deliberate connection test, qualifying rule/event/episode, provider outcome and actual qualifying product-alert receipt. Record the current routing/revision/expiry/cancellation/uncertainty assertions without retaining chat identifiers or bot tokens. AS-014 needs the actual permitted two-source shopping loop and qualifying receipt; a test message or synthetic price history does not satisfy it. Provider acceptance or receipt does not establish human read or exactly-once delivery. Uncertain sends require persisted outcome reconciliation before retry, not a blind duplicate test.

### 6.3 Browser and physical Android

Record actual artifact, browser/device/OS and assistive technology rows; state automation, manual/visual and physical coverage. Include the task’s required loading/empty/error/stale/conflict/unavailable states, accessibility and measured performance, plus web/native shared-state assertions where applicable.

Signed Android acceptance identifies the actually installed release, permitted signing/distribution custody reference, physical install/update path and lifecycle/parity results. Do not retain signing keys. Debug execution/emulator/component tests do not close the physical row. An untested platform remains untested; conditional iOS is not implied by React Native code.

### 6.4 Capacity, deployment and recovery

Identify actual target/role/artifact/configuration/schema, measured workload/admission/pool/headroom envelope, timing/units and compatible migration/rollback assertions. Do not infer installed capacity from D28 fixture size. Record actual HTTPS/probe/grant/egress/effect controls without credential-bearing configuration.

AS-015/OPS evidence identifies the usable independently stored authenticated encrypted bundle and required keys/resources through safe custody references; records snapshot/checkpoint/reconciliation coverage, fresh sensitive isolated target and actually disabled effects; verifies privacy/deletion/auth/source-rights/crypto/uncertain historical-effect reconciliation; and measures data-loss boundary and complete private-ready restore time. Include the applicable corrupt/key/target/schema/tail/disk/rights fault rejection results and sensitive-target/plaintext cleanup.

RPO uses original snapshot age; RTO includes required reconciliation rather than only import time. D30’s ordinary-data RPO ≤24h/core RTO ≤4h remain conditional supported objectives. Same-disk copies, checksums, archive listings, pg_dump success and nominal journal intervals cannot close usable independent restore. Unknown deletion/revocation/rights/attempt tails retain quarantine. No unconditional host-loss, PITR, HA or zero-downtime claim follows.

## 7. Privacy, permitted content and retention

Redact before retaining or committing an artifact, not just before displaying it. Default to synthetic owners/targets and bounded allowlisted excerpts. A log, screenshot, network trace or recording may contain credentials/private content even if its filename is harmless. Never retain passwords, OTPs, access/renewal/link/receipt secrets, cookies/auth headers, DSNs, bot/mail credentials, private destinations/searches/messages, keyrings/signing keys or raw production dumps here.

Keep operational backup/security/reconciliation state in its actual protected custody; an evidence summary is not a backup or recovery journal. Restricted temporary capture needs the owning rights/privacy policy, safe custody and enforced deletion; do not route it into ordinary repository history. If prohibited material is captured accidentally, stop distribution, remove it through the applicable incident process, assess exposed credentials and retain only a minimized safe incident record. A later redaction does not erase already distributed history or copies.

D30 §8 governs all deadlines and byte bounds. Source/privacy restrictions, deletion and secret-validity rules take precedence; the shortest applicable deadline wins. Copying, reading, reviewing or rerunning does not restart the original retention clock.

| Artifact category | Applicable initial D30 limit |
|---|---|
| Temporary test/recovery traces and plaintext work | Delete at run end or within 24h; stricter secret deadlines apply; no unredacted committed traces |
| Redacted runtime/access logs | At most seven days and 50 MiB per enabled role, whichever bound is reached first |
| Restricted host/database incident diagnostics | At most seven days; bounded approved content, no ordinary raw production dumps |
| Redacted incident timeline/verification summary | 30 days after incident closure; identifying content removed sooner where required |
| Raw acquired retailer HTML/JSON/browser dumps | No persistent production retention by default; explicitly reviewed diagnostic capture expires within 24h or sooner |
| Fully nonsecret/nonidentifying approved project summaries | May be tracked as project records under D30; no blanket permanent retention of private/source attachments |

The table is a relevant subset, not an override of D30’s other live-data, metrics, backup, key or release-asset policies. Record each attachment’s allowed purpose, custody and expiry; preserve only permitted minimized conclusions when private/source content expires. Do not delete required operational journals to make an evidence folder look clean or extend journal/backup rights to preserve a screenshot. Missing cleanup enforcement remains an actual acceptance limitation.

Byte/time retention must be enforced by the selected mechanism. A promised cleanup, Docker size rotation or encryption alone does not prove deadline erasure. Record actual cleanup verification and any unreachable-copy/retention incident. Reuse safe existing artifacts where justified instead of accumulating unnecessary copies.

## 8. Publishing records, reuse and completion

Before referencing a record, review actual IDs, scope, assertions/results, revision/config/rights/device applicability, redaction and permitted retention. D32 points to real defined tasks, actual check/procedure identities and existing evidence paths. Planned commands/filenames remain planned and NOT RUN. One record can support multiple obligations only when each assertion and evidence class is mapped explicitly; do not count files or test totals as requirement completion.

After applicable checks pass, follow protocol §5.4: record dated actual evidence; synchronize material owning-contract/decision changes; bind D32; mark the task DONE/check its checkbox only when every acceptance and required record agrees; recalculate PROGRESS; update blockers and HANDOFF; create commits only within authorization. An interrupted synchronization leaves the task open or an explicit mismatch to reconcile. Do not fabricate a commit or automatically push/merge/deploy to satisfy a field.

Reuse evidence only after reviewing affected revision/diff, contracts, source rights/profile/context, configuration/keys, tools/artifacts/target and client/device rows. Record that review and limitations. Revalidate changed or failed assertions; do not repeat unrelated expensive checks without a reason. Preserve dated failed and prior passing runs, link defects/fixes and reopen substantive acceptance gaps. Expired/prohibited proof cannot remain a valid current gate solely because it once existed.

Sprint/phase closeout reviews all required task and exit evidence. A narrowly scoped fixture task can be DONE while its separate live gate stays open; a task/phase with mandatory live/device/OPS acceptance cannot close from its local subset. Full release requires all included AS/G31 outcomes with current applicable evidence, not an optimistic aggregate percentage.

This policy creates no new authorization for stores, real messages, device publication, production changes, destructive test setup or delegation. Existing covered task scope governs actions; proceed with routine authorized work and prepare a concrete result before resolving a genuinely missing consequential action boundary.

## 9. Initial directory state and next use

This README is the only file created under Evidence by this request. No task record, attachment, run output or phase acceptance is generated. The project’s 423 defined implementation tasks remain unaccepted; application/live/device/load/deployment/restore checks remain NOT RUN.

HANDOFF and this evidence policy now supply the two originally absent documents named by BLK-001. Their availability is no longer the same as the earlier snapshot. Formal startup review and synchronization of the blocker/PROGRESS/HANDOFF availability notes remain for the next authorized execution session; this one-file request does not edit them or mark BLK-001, P00-S01-T001 or G31-09 accepted.

At assigned execution, read current controls, verify actual scope/workspace/predecessors and guards, then create the appropriate real task record. P00-S01-T001’s planned execution-baseline record remains uncreated here. Keep missing resource/live/device/OPS prerequisites visible and continue only independent authorized work with complete acceptance boundaries.
