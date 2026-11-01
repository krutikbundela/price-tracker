# Decisions Log

> Project: Personal Price Tracker — working title  
> Document version: 1.0.0  
> Recorded date: 2026-10-06 (Asia/Calcutta)  
> Intended location: `Documents/Implementation/DECISIONS_LOG.md`  
> Status: accepted baseline and scoped execution decisions; pending live qualifications
> Execution snapshot (2026-10-10): 36/423 accepted; P01 DONE; P00 BLOCKED; live/device/deployment/recovery qualification NOT RUN

## 1. Purpose and authority

Preserve what has been decided, why it matters, which specifications own it and what evidence remains necessary. This initial edition records the existing Personal Price Tracker baseline; it does not introduce new product scope, select a live store, install a dependency, approve an external action or establish completed implementation.

Follow [AGENTS.md](../../AGENTS.md), [AGENT_PROTOCOL.md](AGENT_PROTOCOL.md) §11.2 and the [master plan](00_Master_Implementation_Plan.md). [D31](../31_MVP_Scope_and_Future_Roadmap.md) owns release inclusion, [D25](../25_Data_Model_Spec.md) owns exact persistence and [D26](../26_API_Contract_Spec.md) owns exact API contracts. The owning specification governs each decision’s detailed behavior. A log entry must not silently override incompatible contracts.

References D01–D32 identify numbered documents in the [documentation index](../README.md). Pxx identifiers refer to the phase plans listed in [PROGRESS](PROGRESS.md). Q, FR, NFR, BR, OPT, AS and G31 retain their existing meanings in [D32](../32_Requirements_Traceability_Matrix.md); DEC identifiers below identify decision records only. They are not runtime enums or new requirements.

The attached Saar files are structural examples from another project. Their technology, accounts, credentials, phase completion and release history do not apply here. Only this project’s authored specifications and attributable execution evidence establish its choices and results.

## 2. Record semantics and initial provenance

| Decision state | Meaning |
|---|---|
| ACCEPTED BASELINE | An existing documented choice governing planning; implementation and qualification are separate |
| PROPOSED | A concrete change or selection recorded for resolution; does not authorize dependent use |
| SUPERSEDED | A former choice replaced by a linked accepted decision; retain the original record |
| REJECTED | A reviewed proposal not selected; preserve rationale and any affected scope |

These are decision-record states, separate from task states and verification outcomes. ACCEPTED BASELINE does not mean the user newly approved every technical detail, a package combination works, or a live release gate passed. Initial policy records below all have:

- **Recorded:** 2026-10-06; this is the log date, not an invented historical approval date.
- **Origin:** the cited existing project specifications; confirmed user constraints are identified where applicable.
- **Execution owner:** unassigned; the future assigned implementer/operator owns qualification, and material product/budget changes require the appropriate existing user authority.
- **Supersedes:** none recorded; no prior decision record is inferred from older examples.
- **Implementation/verification:** NOT STARTED / NOT RUN. The entry’s verification impact states what future acceptance must establish.

Rationale and consequences summarize the documented baseline. They do not claim that alternatives were benchmarked or rejected in a meeting. Earlier overview open items settled by later owning specifications are resolved as planning choices only; mail/source/device/resource qualification remains open.

## 3. Accepted baseline register

| ID | Decision | State |
|---|---|---|
| [DEC-001](#dec-001) | Budget and existing resources | ACCEPTED BASELINE |
| [DEC-002](#dec-002) | One backend for web and native | ACCEPTED BASELINE |
| [DEC-003](#dec-003) | Selected technology families | ACCEPTED BASELINE |
| [DEC-004](#dec-004) | Client state and synchronization | ACCEPTED BASELINE |
| [DEC-005](#dec-005) | Full v1.0 scope and native order | ACCEPTED BASELINE |
| [DEC-006](#dec-006) | Restricted registration and real account proof | ACCEPTED BASELINE |
| [DEC-007](#dec-007) | Transport-specific secure sessions | ACCEPTED BASELINE |
| [DEC-008](#dec-008) | Private resources and shared public facts | ACCEPTED BASELINE |
| [DEC-009](#dec-009) | Manual link intake and independently qualified sources | ACCEPTED BASELINE |
| [DEC-010](#dec-010) | Exact intended product and variant eligibility | ACCEPTED BASELINE |
| [DEC-011](#dec-011) | Exact money and honest price basis | ACCEPTED BASELINE |
| [DEC-012](#dec-012) | Durable backend scheduling and bounded retries | ACCEPTED BASELINE |
| [DEC-013](#dec-013) | Observed history and explainable buying signals | ACCEPTED BASELINE |
| [DEC-014](#dec-014) | Personal rules, Telegram ownership and delivery uncertainty | ACCEPTED BASELINE |
| [DEC-015](#dec-015) | Canonical model/API contracts and shared packages | ACCEPTED BASELINE |
| [DEC-016](#dec-016) | Shared visual tokens and platform-specific components | ACCEPTED BASELINE |
| [DEC-017](#dec-017) | Environment isolation and safe effect boundaries | ACCEPTED BASELINE |
| [DEC-018](#dec-018) | Single-host deployment and explicit rollback compatibility | ACCEPTED BASELINE |
| [DEC-019](#dec-019) | Independent usable backup and bounded safe recovery | ACCEPTED BASELINE |
| [DEC-020](#dec-020) | Evidence-based completion and honest release labels | ACCEPTED BASELINE |
| [DEC-021](#dec-021) | Directory setup and isolated P00 bootstrap boundary | ACCEPTED EXECUTION SCOPE |

## 4. Decision records

All entries use the provenance, owner, supersession and initial execution state in §2. Specifications cited here already contain the baseline; no new material contract change is introduced by logging it.

<a id="dec-001"></a>

### DEC-001 — Budget and existing resources

**State:** ACCEPTED BASELINE.  
**Decision:** Use the existing server/domain and evidenced existing build, mail and independent storage resources. Required additional spending is zero; no paid subscription, proxy, scraper, hosted builder or trial-dependent fallback becomes a core dependency.

**Rationale and consequences:** This is a confirmed user constraint. Free software alone does not prove usable free resources. Missing resources can leave dependent gates open and require an honest limited outcome.

**Owning sources:** AGENTS.md; D01, D11, D29–D31.  
**Affected coverage:** NFR-001/008/010; Q-005/009/010; P00, P12, P13; G31-07/08/09.  
**Verification impact:** Verify actual resources, ownership, limits and no-additional-cost routes before dependent actions. No provider entitlement or production access is approved here.


<a id="dec-002"></a>

### DEC-002 — One backend for web and native

**State:** ACCEPTED BASELINE.  
**Decision:** Use React web and React Native clients with one shared Node.js API and backend workers. The backend owns collection, durable facts, comparison, history/signals, rules and delivery; clients present and mutate authorized state through the shared contracts.

**Rationale and consequences:** The same account and shopping state must work across both clients, and scheduled collection must continue when clients are closed. This adds backend responsibilities but avoids conflicting client business calculations.

**Owning sources:** D01, D03, D04, D07, D09, D23–D26.  
**Affected coverage:** FR-CLIENT; FR-COLLECT; P01–P13; AS-011/012.  
**Verification impact:** Validate shared API/package boundaries, closed-client behavior and real cross-client readback/conflicts. Neither a website-only implementation nor a native polling loop satisfies this baseline.


<a id="dec-003"></a>

### DEC-003 — Selected technology families

**State:** ACCEPTED BASELINE.  
**Decision:** Use strict TypeScript and pnpm workspaces; Node 24; Fastify 5, Zod 4 and OpenAPI 3.1.1; self-hosted PostgreSQL 18 with Drizzle/node-postgres and pg-boss; React 19.2/Vite for web; D03-selected Expo 57-compatible React Native/React for mobile.

**Rationale and consequences:** These are selected planning families from D03 and P01, not installed or newly researched compatibility claims. SQL-backed jobs fit the existing-host design; Redis, a Python backend or the Saar MERN stack is not introduced.

**Owning sources:** D03, D04; Phase 01 §§2–3.  
**Affected coverage:** P01-S01-T002; Q-004/005/009; G31-06/07.  
**Verification impact:** Resolve exact stable patches against current official compatibility guidance during P01, pin the runtime/lockfile/images and verify Node/web/native consumers. An incompatible family requires a recorded conflict and synchronized specifications before substitution.


<a id="dec-004"></a>

### DEC-004 — Client state and synchronization

**State:** ACCEPTED BASELINE.  
**Decision:** Use TanStack Query 5 for server reads, caching, mutations and invalidation; React state/reducers and narrow context for temporary UI; React Hook Form/Zod for forms. Do not mirror authoritative entities in a second global store. Offline mutations remain deferred.

**Rationale and consequences:** One server authority prevents divergent catalogs and business facts. Clients must handle dirty forms, revision conflicts, unknown writes, account switching and late responses explicitly instead of pretending every network attempt committed.

**Owning sources:** D07, D23, D24, D26, D31.  
**Affected coverage:** FR-CLIENT-003/004; OPT-010; P03, P04, P10, P11, P12; AS-012.  
**Verification impact:** Verify cache/owner teardown, stale-response fences, conflict/readback behavior and safe bootstrap. Persist credentials only through the owning auth/native contracts; secret-bearing forms are never draft persistence.


<a id="dec-005"></a>

### DEC-005 — Full v1.0 scope and native order

**State:** ACCEPTED BASELINE.  
**Decision:** The MVP is private responsive web plus an installable signed Android app, at least two independently permitted live stores, exact-variant comparison, history, personal rules, in-app activity and qualifying Telegram delivery. Initial validated coverage is the packaged supplement/consumable profile in public INR context.

**Rationale and consequences:** This turns the product goal into a measurable minimum. Supporting every candidate retailer is not mandatory; two equivalent products from one retailer do not satisfy two-store coverage. Android 12+ is the initial target floor, pending actual owner-device validation. Durable iOS release remains conditional subsequent work.

**Owning sources:** D13, D24, D31, D32.  
**Affected coverage:** FR-CLIENT; Q-001/004/010; P00, P07, P09, P11–P13; G31-01/05/06/09.  
**Verification impact:** Freeze supported source/profile/browser/device rows from real evidence. A changed support floor or included release scope requires a synchronized decision; a web pilot is not full MVP.


<a id="dec-006"></a>

### DEC-006 — Restricted registration and real account proof

**State:** ACCEPTED BASELINE.  
**Decision:** Use operator-allowlisted canonical email registration, normal email proof and password authentication, and the specified recovery/password-change/session/deletion lifecycle. Authentication mail is required; email price alerts are deferred. No shared default account or verification bypass is introduced.

**Rationale and consequences:** Private admission bounds initial demand while retaining real ownership and mailbox verification. An allowlist is admission policy, not proof of mailbox control. An unavailable mail route cannot be replaced by an operator flipping a user to verified.

**Owning sources:** D19, D20, D25, D26, D31.  
**Affected coverage:** FR-AUTH; Q-002/008; OPT-002/003/004; P00, P03, P11–P13; G31-02.  
**Verification impact:** Verify actual challenge/recovery receipt, abuse admission, single-use proof, restricted enrollment, revocation and deletion. Exact numeric defaults and lifecycle schemas remain in D19/D25/D26.


<a id="dec-007"></a>

### DEC-007 — Transport-specific secure sessions

**State:** ACCEPTED BASELINE.  
**Decision:** Use server-authoritative opaque session credentials. Web uses same-origin protected HttpOnly cookies and the specified CSRF controls; native uses the D19/D24/D26 credential transport and secure storage lifecycle. Renewal, replay recovery, sensitive-action grants and logout follow the owning contracts.

**Rationale and consequences:** The two platforms have different transport/storage boundaries. A client-side logged-in flag is not authorization, and deleting local storage does not prove remote revocation. Do not substitute browser localStorage credentials or invent another session scheme.

**Owning sources:** D19, D20, D24–D26.  
**Affected coverage:** FR-AUTH-003–006; NFR-002/004; P03, P11, P12; G31-02/06.  
**Verification impact:** Verify expiry/revocation, renewal replay/crash races, owner changes and late-response/storage fencing on each platform. Concrete credential headers/cookies, lifetimes and errors are not duplicated in this log.


<a id="dec-008"></a>

### DEC-008 — Private resources and shared public facts

**State:** ACCEPTED BASELINE.  
**Decision:** Authorize every private resource, nested identifier and background effect for its current owner. Categories, catalogs, links, settings, rules and destinations remain private. Approved public observations may be shared internally only for the same listing/context without exposing private demand.

**Rationale and consequences:** A personal deployment still needs multi-account isolation. Reusing permitted public facts reduces collection work; it does not create a public catalog or reveal who follows a product or their target price.

**Owning sources:** D13–D15, D20, D25, D26.  
**Affected coverage:** FR-AUTH-006; FR-COLLECT-004; NFR-002; BR-006; P03–P12; AS-001/009.  
**Verification impact:** Verify two-owner negative reads/writes, nested identifiers, caches and effect authorization. One owner pausing must not stop another eligible owner’s demand.


<a id="dec-009"></a>

### DEC-009 — Manual link intake and independently qualified sources

**State:** ACCEPTED BASELINE.  
**Decision:** Begin with user-entered products and store URLs. Amazon India, Flipkart, Myntra India and Nutrabay are candidates; first and second sources remain unselected. Permit collection only through each source’s current reviewed method/profile/context/rights and bounded safe transport.

**Rationale and consequences:** Source popularity and public page visibility do not establish collection, history, derivation or notification rights. Unsafe URLs are rejected; safely retained unsupported bookmarks do not trigger fetches. No access-control bypass, retail-account session capture or paid proxy fallback is included.

**Owning sources:** D11–D14, D20, D25, D26, D31.  
**Affected coverage:** FR-LINK; FR-COLLECT-001/002; BR-010/011; Q-001; OPT-001; P00, P04, P05, P07, P13; G31-01; AS-010/013/014.  
**Verification impact:** Record independent current rights, limits and exact-variant live evidence for each selected source. HTTP/HTML extraction is bounded; browser rendering is conditional on justified permission and enforceable safety.


<a id="dec-010"></a>

### DEC-010 — Exact intended product and variant eligibility

**State:** ACCEPTED BASELINE.  
**Decision:** Keep private flat categories and structured purchase intent. Compare only listings with established material identity and equivalent purchase unit/context under D13. Unknowns and contradictions remain visible exclusions; user review cannot override a material contradiction.

**Rationale and consequences:** A cheaper different flavor, quantity, package structure or other material variant does not answer the user’s question. Saving or editing a link is not source approval or a confirmed comparable match. Identity/binding changes must fence stale evidence.

**Owning sources:** D13, D14, D16, D25, D26, D31.  
**Affected coverage:** FR-CAT; FR-LINK-004; BR-001; Q-006; P04, P05, P07, P12; G31-03; AS-002.  
**Verification impact:** Verify exact profile fields, edits/revisions, category and binding lifecycle, contradictions, unknowns and same-unit two-source evidence. Do not create a title-only matching fallback.


<a id="dec-011"></a>

### DEC-011 — Exact money and honest price basis

**State:** ACCEPTED BASELINE.  
**Decision:** Store canonical currency amounts as integer minor units with exact server arithmetic and decimal integer strings in JSON. Rank only eligible observations on a common stated basis/context. Preserve unknown shipping/fees/eligibility, stock, freshness, attributable timestamps and extraction/anomaly states.

**Rationale and consequences:** A listed price is not an unconditional checkout total. Null or failed extraction cannot become zero; conditional offers cannot masquerade as ordinary payable amounts. A failed refresh cannot make the previous observation fresh.

**Owning sources:** D06, D16, D25, D26.  
**Affected coverage:** FR-PRICE; NFR-006; Q-006; P05, P07, P08, P12; G31-03; AS-003/006.  
**Verification impact:** Independently verify parsing, rounding, normalization, totals/ties, exclusions and failure-age behavior. Detailed ranges, hold rules and basis enums remain in the owning contracts.


<a id="dec-012"></a>

### DEC-012 — Durable backend scheduling and bounded retries

**State:** ACCEPTED BASELINE.  
**Decision:** Use PostgreSQL-backed schedules/work, pg-boss and transactional outbox coordination. Deduplicate eligible shared targets; enforce generation/claim fences, durable retry delays, separate attempt budgets, quotas, expiry/cancellation and restart reconciliation.

**Rationale and consequences:** Browsers/phones must not be required to stay open. Requested 30-minute/hourly options are exposed only where permitted cadence and measured capacity allow; effective collection time is not an exact-clock guarantee. Logical work must not multiply outbound attempts.

**Owning sources:** D14, D15, D25, D30.  
**Affected coverage:** FR-COLLECT; Q-003/005/009; P06, P12, P13; G31-04; AS-005/009/011.  
**Verification impact:** Verify real PostgreSQL/queue concurrency, stale-worker rejection, crash/restart recovery, shared demand and measured backlog/cadence with clients closed. Code or an in-memory queue demonstration is insufficient.


<a id="dec-013"></a>

### DEC-013 — Observed history and explainable buying signals

**State:** ACCEPTED BASELINE.  
**Decision:** Retain attributable permitted observations and calculate scoped history/summaries and below-usual signals using D17’s supported-time weighted historical median/readiness policy. Preserve gaps, cold/insufficient states, correction knowledge and reproducible decision evidence.

**Rationale and consequences:** A sample-count average would let frequent polling bias the usual price. Advertised MRP, invented earlier observations and manufactured elapsed history are not substitutes. The signal explains recorded evidence; it does not predict or guarantee the best future purchase date.

**Owning sources:** D16, D17, D25, D26, D31.  
**Affected coverage:** FR-HIST; FR-ALERT-001–003; Q-006; OPT-007/010; P08, P11, P12; G31-03; AS-008.  
**Verification impact:** Independently check arithmetic/window boundaries, time weighting/readiness, duplicate polling and gaps, plus accessible chart alternatives. Formula versions and numeric readiness thresholds remain authoritative in D17 and contracts.


<a id="dec-014"></a>

### DEC-014 — Personal rules, Telegram ownership and delivery uncertainty

**State:** ACCEPTED BASELINE.  
**Decision:** Use per-product target/below-usual rules with durable episodes/activity, quiet hours, expiry/cooldowns and current dispatch authorization. Prioritize Telegram through proved account-owned private-chat linkage and deliberate user connection/test actions.

**Rationale and consequences:** Episode identity and current revision/destination fences limit obsolete or duplicate sends. Provider acceptance is not receipt/read confirmation; an uncertain send cannot be blindly retried. Missing destination or quiet hours does not erase the episode already consumed under D18.

**Owning sources:** D18–D20, D25, D26, D31.  
**Affected coverage:** FR-ALERT/NOTIFY; Q-007; P09, P11–P13; G31-05; AS-004/005/007/014.  
**Verification impact:** Verify durable state/races/cancellation and an actual qualifying live price-alert receipt. A connection test, fake transport or accepted API response does not close AS-014. No unrelated recipient messaging is authorized by this entry.


<a id="dec-015"></a>

### DEC-015 — Canonical model/API contracts and shared packages

**State:** ACCEPTED BASELINE.  
**Decision:** D25 owns exact persisted types, constraints, transactions and indexes; D26 owns exact wire schemas, errors, authorization and replay/revision behavior. Share only client-safe schemas/types/utilities across API/web/native boundaries.

**Rationale and consequences:** Domain specs explain meaning; executable contracts make it consistent. Independent copies of enums, formulas or endpoint schemas create drift. Saving a link, admission, acquisition, qualification and delivery are distinct outcomes, with no optimistic claim that an attempted effect completed.

**Owning sources:** D04–D07, D25, D26, D27.  
**Affected coverage:** All included FR/NFR/BR; P01–P13; G31-09.  
**Verification impact:** Verify package import boundaries, SQL/API schemas, exact scalar serialization, transaction/revision rules and conformance. Material changes synchronize owning contracts, consumers, tests, D32 and affected phases.


<a id="dec-016"></a>

### DEC-016 — Shared visual tokens and platform-specific components

**State:** ACCEPTED BASELINE.  
**Decision:** Use canonical shared semantic tokens, light/dark themes and truthful domain status presentation. Web follows Tailwind/Radix; native follows React Native primitives/StyleSheet and shared values. Provide accessible controls, readable caveats and chart/data alternatives.

**Rationale and consequences:** Shared visual values support consistency without importing browser-only components into native. Color cannot compute eligibility or carry meaning alone. Loading, empty, error, conflict, stale, unavailable and insufficient states need explicit behavior.

**Owning sources:** D08, D21–D24, D28.  
**Affected coverage:** FR-CLIENT; NFR-009; P02, P08, P10–P12; G31-06.  
**Verification impact:** Verify actual browser/assistive and physical-device focus, labeling, text scaling, contrast and interaction behavior. Authored tokens and a screenshot do not establish accessibility acceptance.


<a id="dec-017"></a>

### DEC-017 — Environment isolation and safe effect boundaries

**State:** ACCEPTED BASELINE.  
**Decision:** Separate development, disposable automated tests, staging/rehearsal, production and sensitive recovery targets, with immutable environment identity, validated role configuration and distinct secrets. Tests use synthetic owners and fake external transports with real provider egress denied; recovery begins private with all effects disabled.

**Rationale and consequences:** The same application code must not accidentally target production data or send real messages from ordinary tests. Production enablement additionally needs current domain/source/provider authorization, not merely a configuration flag. Secret-bearing records must be protected and diagnostics bounded/redacted.

**Owning sources:** D20, D27–D30.  
**Affected coverage:** NFR-002/004/012; Q-008; P01, P03, P05, P09, P12, P13; G31-07/08.  
**Verification impact:** Verify actual target guards, grants, origin/egress boundaries, secret handling and restore quarantine. No runtime flags, installed credentials or externally enabled routes are asserted by this planning record.


<a id="dec-018"></a>

### DEC-018 — Single-host deployment and explicit rollback compatibility

**State:** ACCEPTED BASELINE.  
**Decision:** The selected initial deployment is existing supported Linux resources using Docker Engine/Compose, Caddy 2, separate Node API/worker roles and PostgreSQL. Preserve unrelated host workloads and persistent identities; use guarded migrations, private management/database access and canonical HTTPS.

**Rationale and consequences:** This is a bounded single failure domain, with no high-availability or zero-downtime promise. A documented equivalent systemd variant may be assessed if needed, through synchronized architecture change; mixing process owners or buying capacity is not an automatic fallback.

**Owning sources:** D03, D09, D29, D30.  
**Affected coverage:** FR-OPS; Q-005/009; P00, P12, P13; G31-07.  
**Verification impact:** Measure actual host reserve/pools, verify TLS/probes/roles/migration compatibility and rehearse compatible application fallback. Rollback is not generic down migration, old-secret restoration, database restore or provider resend. Deployment needs covered target/action authorization.


<a id="dec-019"></a>

### DEC-019 — Independent usable backup and bounded safe recovery

**State:** ACCEPTED BASELINE.  
**Decision:** Use independently stored authenticated encrypted backup with usable keys/resources and a fresh isolated restore. Reconcile privacy/deletion, auth revocation, source rights, crypto writers and historical/uncertain effects before reopening access or effects. Ordinary-data RPO ≤24 hours and core RTO ≤4 hours are conditional measured objectives under D30.

**Rationale and consequences:** A same-disk copy or checksum does not prove host-loss recovery. Missing reconciliation tails retain quarantine; restoring older valid passwords or old dispatch work can reintroduce revoked access or sends. No PITR, unconditional host-loss guarantee or automatic historical replay is promised.

**Owning sources:** D20, D29, D30, D31.  
**Affected coverage:** FR-OPS; NFR-010/013; Q-005/008/009; P00, P12, P13; G31-08; AS-015.  
**Verification impact:** Verify actual independent destination, key custody, bundle authentication, fresh compatible restore and measured objectives including reconciliation. A nominal export interval cannot prove the last uncertain tail is complete.


<a id="dec-020"></a>

### DEC-020 — Evidence-based completion and honest release labels

**State:** ACCEPTED BASELINE.  
**Decision:** Use task evidence and synchronized records for DONE. Phase files own checkboxes; PROGRESS owns aggregates; D32 owns actual bindings. The authored baseline has 14 phases, 48 sprints and 423 tasks, all unstarted with 0 accepted. Full release needs included requirements, AS-001–015 and G31-01–09 plus actual live/device/OPS acceptance.

**Rationale and consequences:** Planning, fixture, database, browser, physical, LIVE and OPS evidence answer different questions. M1–M3 can be honest limited milestones; M4 is a candidate and M5 requires authorized deployment/operations verification. OPT-001–010 remain deferred; no percentage overrides an unresolved mandatory gate.

**Owning sources:** AGENTS.md; protocol §§5/10/11/15; master; D27, D28, D31, D32; PROGRESS.  
**Affected coverage:** All included requirements; Q-010; P00–P13; G31-01–09; AS-001–015.  
**Verification impact:** Keep one active task per agent, reconcile accepted counts and retain defect/reopen history. A filename request authors only that file; it neither begins app execution nor authorizes delegation, commits/publication, production mutations or messages to others.


## 5. Pending choices and qualifications

The Q records below are existing dependency references. Their existence does not make every policy undecided: many choices are specified, while implementation and measured external evidence remain pending. No first/second store, SMTP route, device acceptance matrix, concrete deployment target, independent destination or numeric admission limit is selected by this log.

All qualification owners are **unassigned** and results are **NOT RUN**. Do not invent providers, approvals, prices, hardware or deadlines. Detailed execution blockers belong in the separately authored `BLOCKERS_AND_OPEN_QUESTIONS.md` when available, with affected task/gate, evidence/date, owner and concrete resolution condition.

| Dependency | Pending qualification | Gate |
|---|---|---|
| Q-001 | Independently approved stores, route/context/profile/rights coverage and current live evidence; no source support claim yet | G31-01 |
| Q-002 | Restricted registration/OTP policy specified; actual existing mail route and full lifecycle/security verification pending | G31-02 |
| Q-003 | Documented schedule/retry/freshness limits implemented and measured against approved store cadence | G31-04 |
| Q-004 | Actual browser/Android hardware/build/signing/update matrix and support-floor validation; iOS remains conditional | G31-06 |
| Q-005 | Existing host resources, storage/headroom, delivery limits and suitable independent backup destination | G31-04/07/08 |
| Q-006 | Exact matching, normalization, eligibility/history/formula contracts specified; implementation and evidence pending | G31-03 |
| Q-007 | Linking/episode/quiet/expiry/uncertainty policies specified; current provider and actual delivery validation pending | G31-05 |
| Q-008 | Retention/deletion/shared-data/backup policies specified; cleanup and restore reconciliation unverified | G31-02/08 |
| Q-009 | Workload/resource budgets and compatibility/refresh/recovery policies require measured target/device results | G31-04/06/07/08 |
| Q-010 | Release scope selected in D31; deployment-specific account/catalog admission limits and complete evidence bindings pending | G31-09 |

Resolve pending selections with dated evidence and append a DEC record only when a material selection/change actually occurs. For example, selecting a source needs independent rights/profile/context/limits and safe bounded feasibility evidence; selecting mail needs actual intended lifecycle delivery; freezing device support needs signed install/update tests; freezing admission needs measured workload/resource reserve; accepting backup needs usable independent restore/reconciliation evidence. Partial feasibility does not pre-pass later integrated acceptance.

Keep safe fixture work distinct from live enablement. Missing source access does not bar an independently scoped calculation task with complete prerequisites. Missing mail does not authorize a verified-account shortcut. Missing independent storage, keys or reconciliation cannot be replaced by a same-host copy or a weakened recovery claim. If a no-spending prerequisite proves unavailable, record the affected full-release limitation and any honest preview/pilot disposition; do not silently remove Android, two stores or mandatory verification.

The final product name remains undecided and “Personal Price Tracker” remains the working title in D01. Naming does not block independent implementation and must not become an invented execution blocker. Optional roadmap features stay deferred until explicit scope and contracts are established.

## 6. Adding or changing a decision

Routine helper names, local decomposition and equivalent safe details within existing architecture can be resolved by the assigned implementer. Record material changes to spending, source permission, platform support, authentication transport, ownership, money/context/formulas, external contracts or included release scope. Prepare the concrete options and impacts before seeking a genuinely missing product choice; do not ask again for existing authorization.

Use the next unused `DEC-NNN` identifier, preserve existing IDs and record:

| Field | Required content |
|---|---|
| Date and state | Actual decision/record date; proposed, accepted baseline, superseded or rejected |
| Trigger and context | Concrete issue, conflicting sections or new evidence requiring a choice |
| Decision and scope | Selected behavior, allowed context, limits and user outcome |
| Authority and owner | Source/user direction or technical authority; assigned owner for implementation/qualification |
| Alternatives and rationale | Actual considered options and reasons; distinguish assessed facts from inference |
| Impact | Requirement/Q/AS/G31 IDs, task/phase, budget, privacy/security, platform, migration and compatibility consequences |
| Synchronization | Exact owning specifications/sections and consumer/test changes required; actual status of those edits |
| Evidence and validity | Dated procedure/revision/config/rights/device scope, results, limitations and revalidation trigger |
| Supersession | Linked former/new decision, effective boundary and transition obligations; never erase history |
| Remaining work | Named unresolved dependency, owner and acceptance condition; effect/gate state stays explicit |

A decision can be recorded as proposed while independent authorized work continues. Its unresolved scope cannot be treated as an accepted contract. If a material choice conflicts with existing specifications, block dependent implementation until the accepted resolution and owning contracts are consistent.

After an accepted material change:

1. Update D02/D31 when requirements or release scope change, and synchronize the owning domain/D25/D26/client/environment specifications where affected. Preserve stable identifiers; add new IDs for new obligations.
2. Update affected phase tasks and D32 requirement/check/evidence bindings. A log entry alone is not a migration, implementation or passed check.
3. Reconcile task acceptance, PROGRESS counts/states and HANDOFF, plus the blocker record when available. Added/removed tasks require an explicit denominator change; cancelled/deferred work is not DONE.
4. Reassess prior evidence and invalidate affected PASS claims when rights, formulas, configuration, keys, release artifacts or device support change. Reopen acceptance gaps with their original evidence/defect trail and run affected verification.
5. Apply the chosen behavior only within the covered execution/target/action authorization. A policy decision does not automatically authorize messages, production rollout, purchases, remote publication or destructive operations.

For supersession, keep the old text and mark its state/forward link; add the new decision with its backward link and actual rationale. Do not reinterpret historical evidence as if the new choice had always applied. Record synchronization gaps explicitly and leave affected implementation/gates open until resolved.

## 7. Initial change record and next use

| Date | Record action | Implementation effect |
|---|---|---|
| 2026-10-06 | Authored DEC-001–DEC-020 from existing project authority; retained Q-001–Q-010 as pending qualifications | None; 0/423 tasks accepted, no active implementation task and no gate passed |

This request authors only DECISIONS_LOG.md. It does not edit existing specifications, phase checkboxes or the prior PROGRESS snapshot, create missing control files, begin P00, acquire credentials or perform live/deployment actions. The availability notes in earlier snapshots remain historical observations and should be refreshed during the next authorized execution session.

Before future implementation, follow AGENTS/protocol startup, check current required control-file availability and inspect the assigned task’s real dependencies. P00-S01-T001 remains the planned first execution-baseline candidate with no predecessor task; its entry/control/assignment prerequisites still apply. Current source, mail, hardware, capacity, recovery and release evidence must be established by their owning tasks rather than inferred from this decision log.

## 8. Execution decision — 2026-10-08

<a id="dec-021"></a>
### DEC-021 — Directory setup and isolated P00 bootstrap boundary

**State / owner:** ACCEPTED EXECUTION SCOPE; 2026-10-08; user direction, recorded by Codex.

**Trigger:** The user assigned repository folders/guides and ready P00 execution while resource details remain unavailable. Exact live targets must be confirmed before actions.

**Decision:** Create D04's directory skeleton, root guide/ignore rules and task-owned P00 evidence. Keep manifests, workspace installation, compiler configuration, service/client shells and migrations in P01. Use the existing Node.js 24.13.1 native TypeScript execution and built-in node:test only for the isolated feasibility prototype. No floating install or alternate production test family is introduced; the approved TypeScript/pnpm, Vitest/Jest and application stack remain unchanged.

**Rationale / alternative:** Installing the entire workspace would cross the assigned phase boundary. The installed runtime permits bounded offline checks without dependency installation; native stripping does not replace future strict type-checking. Unsupported transport modes remain unavailable.

**Synchronization:** D03's execution note, D04-aligned root guide, feasibility guide, P00-S03-T001 evidence, D32 and control records reflect this boundary. No public API/model, release scope, monetary/cadence rules or budget changed.

**Evidence / validity:** [Baseline](Evidence/P00/P00-S01-T001_Execution_Baseline.md), [harness](Evidence/P00/P00-S03-T001_Validation_Harness.md); reviewed nonsecret code hashes and 54 offline checks. Revalidate after runtime/guard changes. No source entitlement or provider/device/storage capability follows from this decision.

**Remaining work:** BLK-002–006 and six positive checks; full P00 closeout open. Commits, remote publication, deployment, provider outreach and real notifications are not covered by generic project execution.

The authoring-only statements in §§2/7 preserve the 2026-10-06 snapshot. Current counts and next actions are in PROGRESS/HANDOFF. No baseline DEC-001–020 is superseded.

## DEC-022 — Portable local PostgreSQL foundation

Date 2026-10-08; ACCEPTED; owner Codex. User selected portable Windows PostgreSQL 18. Local P01 verification uses a dedicated task-owned loopback cluster outside source, SCRAM, run-owned databases and identity/cleanup guards. Existing PG17/Docker directory remnants do not establish runnable tooling. No WSL/service installation or replacement is required. Production Docker architecture remains unchanged. D28/D29 and P01 notes are synchronized when the harness is implemented; no production capacity/recovery claim follows.

## DEC-023 — Compatible P01 dependency freeze

Date 2026-10-08; ACCEPTED selection; owner Codex. Exact matrix in P01-S01-T002 evidence. TypeScript 6.0.3 avoids unsupported TS7 peers. Expo bundled React/renderer patches match; optional server-component peer omitted, mandatory peers explicit, no forced peers. D03 synchronized. Freeze is resolution evidence only; installed/build compatibility requires S01-T003–T006 and G01/G08.

## DEC-024 — Correct consolidated NOT STARTED arithmetic

Date 2026-10-08; ACCEPTED correction; owner Codex. Phase files define 423 tasks. Prior P00 progress listed 408 NOT STARTED plus 7 BLOCKED and 15 DONE (430 total). Actual untouched phase files yield 401 NOT STARTED at P00 closeout. Current aggregates are recalculated from all task states; no task, acceptance or denominator changes. The phase-aware audit now rejects the historical arithmetic mismatch. Historical evidence remains attributable to its original audit scope.

## DEC-025 — Native vendor declaration-check exception

Date 2026-10-08; ACCEPTED narrow tooling exception; owner Codex. Actual mobile compiler reports vendor-only defects in ExpoRouter57.0.25 navigation/exactOptionalPropertyTypes declarations, missing react-native-screens4.26.0 TabsHost/TabsScreen declarations, Expo config-plugins xcode typings and expo-server Request types. Only apps/mobile tsconfig uses skipLibCheck; all project source strict flags remain enabled and Node/web/contracts configurations retain declaration checks. No @ts-ignore, peer force or source exclusion. Evidence in S01-T005; remove exception when the pinned native vendor declaration graph compiles under the strict baseline. Actual Metro export/Jest and project-source compiler checks remain required. References: https://github.com/expo/expo/tree/sdk-57/packages/expo-router and https://github.com/software-mansion/react-native-screens/tree/4.26.0 .
# DEC-026 — Pinned Drizzle declaration compatibility

Date: 2026-10-09. Scope: Phase 01 server and root test/compiler projects only. Importing the pinned Drizzle node-postgres implementation exposes vendor declaration defects under TypeScript 6 exact optional property checks and missing optional gel/mysql driver declarations. Keep the selected ORM/version and exclude vendor .d.ts checking with skipLibCheck in these two projects. All maintained .ts/.tsx source remains strict, including exact optional properties and unchecked index access. Contracts and client transport retain declaration checking. This does not waive source checks or database integration acceptance; prove source-error detection in the integrated gate. Related evidence: P01-S02-T004 connection/transaction tests.

## DEC-027 — Mandatory phase Git lifecycle

Date: 2026-10-10; ACCEPTED; origin: direct user instruction. Assigned phase implementation now requires a new phase/<NN>-<phase-slug> branch from verified local main, a distinct reviewed commit for every accepted task before the next task, and a verified local --no-ff phase merge into main after all required tasks/gates pass. Record the actual merge and final state in a documentation-only integration commit; retain branches and create a new branch for each next assigned phase. Routine local actions have standing authorization without repeated approval. Remote actions, deployment and real provider effects remain separate.

Authoritative procedure: [GIT_WORKFLOW.md](GIT_WORKFLOW.md), synchronized with root AGENTS section 9.1, agent protocol, D27, master startup and phase template. These replace the prior conditional task-branch/local-commit/no-mandatory-phase-merge defaults; product scope, acceptance criteria and 423-task denominator are unchanged.

Adoption preserves existing mixed uncommitted P00/P01 work and its historical technical evidence. No historical task commits are fabricated. This policy-only maintenance is committed separately on chore/phase-git-workflow; recovery/checkpoint of the legacy foundation is required before a dependent new phase branches from committed main. Blocked P00 live checks remain blocked. No push or application deployment is authorized by this decision.

## DEC-028 — Preserve the existing legacy foundation snapshot

Date: 2026-10-10; ACCEPTED recovery disposition; owner Codex. During assigned recovery, main advanced to local commit `441e29b` containing the 189 pre-policy paths. Review confirmed the accepted P01 source fingerprint unchanged and a clean checkout. Preserve this existing commit; do not rewrite it to manufacture historical phase/task commits. Reconcile records through chore/legacy-foundation-recovery and branch P02 from the verified result. P00 15/22 and P01 21/21 technical acceptance are unchanged. All newly accepted P02 tasks require distinct task commits and eventual verified phase integration. No remote/provider action follows.

## DEC-029 — P02 Android runtime deferred; acceptance preserved

Date: 2026-10-10; ACCEPTED execution disposition; origin: user's explicit reply “Leave Android runtime verification pending” after the low-memory preflight. Continue native implementation and automated checks, but leave P02-S01-T005 runtime acceptance open and preserve its partial checkpoint. BLK-007 records measured resources, exact affected dependencies and the resumption procedure. This is no waiver of native runtime, assistive-technology, task dependencies or phase merge gates. No emulator/system-image download or startup is needed while runtime verification remains pending. P00's separate signed physical-device obligations remain unchanged.

The native foundation theme adapter uses the explicit `foundation` namespace (`pt.mobile.foundation.theme.v1`) and stores only the three approved enum values through AsyncStorage2.2.0. This implements D24's separate presentation storage policy; it establishes no credential storage or account synchronization.

## DEC-030 — Website-first implementation and scoped local integration

Date: 2026-10-10; ACCEPTED; origin: explicit approved user implementation plan. The user explicitly assigned [website-first execution](WEB_FIRST_EXECUTION_PLAN.md) on 2026-10-10. Execute ready web/backend scopes across P02–P10 and applicable P12/P13 preparation, with interactive synthetic preview, no emulator and no external effects. Preserve all 423 original tasks and complete acceptance. Approved scoped predecessor evidence can unblock only its consuming scope; native/live/operations/browser obligations remain open. Verified implementation milestones may merge locally with --no-ff while the full phase stays open. Full D23 real-browser/manual qualification remains required. This later direction supersedes earlier instructions that unrelated native checks block all web implementation.

Preserve DEC-029 native/runtime deferral. Source permission is never replaced by synthetic sources. Fake mail/Telegram exist only in guarded test composition. Record exact scope dependencies/results/commits separately from original DONE counts. No original acceptance criterion or live gate is removed.

## DEC-031 — Recharts transitive declaration compatibility

Date: 2026-10-24; implementation compatibility disposition; owner Codex; task P02-S03-T004. Approved Recharts3.10.1/react-is19.2.3 resolves Redux Toolkit2.13.0. Actual web compilation with TypeScript6.0.3 and exactOptionalPropertyTypes reports vendor-only failures in merged optional thunk configuration and TaskAbortError's optional code contract. Preserve the selected runtime/framework pins and full web declaration checking. Apply the small reproducible pnpm patch to both vendor declaration entry points: permit explicit undefined for optional dispatch/error code and represent forbidden circular state/dispatch configuration as unset undefined. Actual state/dispatch values remain prohibited. Runtime sources are unchanged; no application Redux store is introduced.

The patch is an exact-version, hash-bound workspace dependency artifact, reviewed with the lockfile and frozen installation. It does not authorize broad compiler exclusions, forced peers or unrelated upgrades. Sources: [pinned exception implementation](https://raw.githubusercontent.com/reduxjs/redux-toolkit/v2.13.0/packages/toolkit/src/listenerMiddleware/exceptions.ts), [pnpm patch](https://pnpm.io/cli/patch), [pnpm patch-commit](https://pnpm.io/cli/patch-commit). Acceptance and any resulting limitations belong to the task evidence; remove the patch when an approved replacement passes the same strict checks.

## DEC-032 — P03 deterministic session admission and global lock order

Date: 2026-10-24; ACCEPTED contract reconciliation for P03-S01-T001; origin: the user's approved website-first plan. Preserve D19's ten-valid-family limit across web/native, with deterministic oldest issuance time/ID eviction and user-facing disclosure. Apply mandatory same-browser replacement first so an already freed slot does not cause an unnecessary second eviction. Validate account/credential/security epoch before eviction; revocation/current-token fencing and new issuance commit atomically. Expired/epoch-invalid families do not count, equality is expired, failed login revokes nothing, and unexpected preexisting over-cap state fails unavailable rather than arbitrary bulk cleanup. D26's existing DTOs/routes are unchanged; static sign-in/session disclosure is required in the owning UI task.

Adopt D25's context-before-account order everywhere a transaction needs browser coordination. Login's short context-only admission commits before hashing; completion locks context, then deduplicated prior/new accounts in stable ID order, then credentials/families and related records. Logout and context-bound web renewal follow that order; renewal does not change login/logout operation revision. Native/account-only operations take no later browser-context lock. Logical revocation can leave an inert context pointer; validity is always checked independently. Cap eviction and account-only reset/change/logout-all/session revoke/deletion do not repair other browser contexts while holding account locks. Physical reference cleanup is a separate correctly ordered unit, with no reverse-locking cascade.

Synchronized D19 sections9/19, D25 sections6/20 and D26 sections3/4 as document version1.1.0. No new public schema, provider effect, framework or database implementation is created by this decision. Actual controlled-interleaving, session-cap, proof/renewal and deletion tests remain in their owning P03 tasks; this baseline establishes one unambiguous contract, not verified authentication capability.

## DEC-033 — Auth primitive profile, protected purpose keys and nonce publication

Date: 2026-10-25; records review of work/checks from2026-10-24; implementation disposition for P03-S01-T003. Freeze node-argon2 package0.45.1 and retain the approved Argon2id v19/65,536KiB/three-iteration/parallelism1/32-byte writer with independent16-byte salts. Actual native Windows hashing and frozen installation pass; actual target-host capacity remains later evidence. Version the licensed/hash-pinned SecLists corpus and explicit whole-value service/account variants; compare weak values case-insensitively without altering NFC verifier input. D19 records recognized old-cost bounds and printable-input details. No new password-policy/blocklist check is imposed on current-password verification.

Use D29's exact role/environment/deployment/revision-bound protected keyring, independent material per declared purpose and bounded authorized old keys. Registry/control metadata remains runtime-read-only; custom0003 supplies only a hardened shared-selection reader. Allocation commits before AES-GCM sealing, unknown acknowledgements return no ciphertext and possible reservations remain burned. Publication locks current selection after any required browser context and before account/domain locks; a prepared result is one-shot across concurrent attempts. D25 owns the exact versioned framing/binding and lock order. Guarded transaction context rejects native hashing and independent allocation/encryption inside SQL work.

Local tests use generated protected keys and visibly synthetic bodies; they do not create a production keyring, account route, provider transport or readiness bypass. Synchronized D03/D19/D20/D25/D29 and [primary evidence](Evidence/P03/P03-S01-T003_Crypto_And_Password_Policy.md). Runtime deployment, complete auth/session flows, actual-host capacity, independent recovery and live mail remain separate obligations.

## DEC-034 — Restricted signup controls and durable issuance time

Date:2026-10-25; implementation disposition for P03-S01-T005. Keep restricted operator allowlisting, with protected environment/deployment/configuration identity and API-only composition. No public-registration mode, preverified account, default password or implied mail readiness. New pending accounts retain their original48-hour deadline; provisional credentials belong only to the current challenge and remain inactive until the owning proof transition.

Use confirmed durable endpoint-admission time for challenge issuance, ten-minute expiry and60-second resend alignment. Expensive preparation consumes the window and never extends it; backward clock inconsistency fails unavailable. Publish challenge, encrypted message and stable-ID-only outbox together. Preserve the API's existing SELECT/INSERT-only outbox authority: supersession cancels/erases the mail intent and advances its generation; a worker must reauthorize any queued ID against current records. Cancellation does not recall a possible in-flight external send.

Flow lookup uses the exact independent email-flow HMAC domain/context in D25, with no owner locator embedded in its opaque secret. Code verification separately binds purpose/owner/challenge/epoch/revision. Synchronize D19/D25/D26/D29 and [primary evidence](Evidence/P03/P03-S01-T005_Restricted_Signup_And_Provisional_Credentials.md). Actual resend/proof consumption, mail transport, route/client journeys and live/browser/native/operational qualification remain in their owning tasks.

## DEC-035 — Flow-only resend correlation and narrow proof completion

Date:2026-10-25; implementation disposition for P03-S01-T006. Keep the documented flow-only resend request and ownerless/email-free decoys. Use the confirmed server-generated message-admission UUID as the new challenge ID, and look up its existing per-policy bucket references under ordered locks. Forward-only0004 adds the bounded admission index. Preserve/move facts admitted within600 seconds even when their spacing window expired; missing or inconsistent references fail unavailable and never reset an identity budget. D30 cleanup must preserve those original reference windows without extending the underlying flow or creating a reverse FK.

Separate one-time durable proof reservation from atomic completion, including the valid fifth reservation. Use current account/candidate/lifecycle/epoch checks, no hashing/encryption under SQL locks and no implicit session. Activation advances account/control/security revisions and atomically installs only the current provisional candidate, erases challenge material, invalidates other pending proofs/mail and completes the safe receipt. Namespace the receipt by owner, exact operation and transport; HMAC its key and request body independently, retain original challenge expiry, return no public resource reference and resolve uncertain completion through status only. Preserve unknown outcomes; a missing completion acknowledgement does not authorize an automatic secret retry.

Synchronized D19/D25/D26/D30; [primary evidence](Evidence/P03/P03-S01-T006_Proof_Consumption_And_Resend.md) owns actual verification and limits. This does not register HTTP routes, send mail, implement password recovery or accept browser/native/live qualification. Applied prior migrations remain immutable; no production DDL or provider action occurs.

## DEC-036 — Durable SMTP authority, shared resources and keyless cleanup

Date:2026-10-25; implementation disposition for P03-S01-T007. Reuse D25's three resource records now for SMTP instead of per-process quotas or a new competing counter model. One stable route has an explicitly provisioned rolling quota and two global slots. Runtime cannot reset policy, change limits or expand the pool; unsupported/changed policy fails closed. Other provider constraints require reviewed operational work before live qualification. This advances no collection/Telegram task or capability.

Keep account/challenge authority read-only to worker roles through hardened ordered lock/expiry helpers; SMTP attempts belong to workers, intents to API. Only a disable-only route helper can close its gate. Forward0005 supplies records/helpers and0006 adds bounded maintenance indexes without rewriting prior applied artifacts. Sender authorization commits before network I/O, with saved start/send deadlines, monotonic late-start checks and unchanged message facts on retry. Record uncertainty under the correct account before reclaiming an expired permit; old generations cannot free replacements. Conservative quota charges are never silently refunded.

Use pinned Nodemailer10.2.1's connection API with actual teardown and no plaintext fallback, debug logging or user-controlled headers/resources. Real loader checks the loaded worker's capability before reading credentials; current ordinary configuration still refuses enabled mail. Default worker registers keyless priority cleanup only. Explicit fake composition is isolated to tests/preview and cannot prove inbox receipt. Optional outbox kind filtering keeps the implemented mail handler from mutating unimplemented work families. Synchronized D03/D19/D25/D29/D30 and [setup](ACCOUNT_MAIL_SETUP.md); [primary evidence](Evidence/P03/P03-S01-T007_Account_Mail_Delivery.md) owns actual results, pending gates and limitations. Q-002/host/native/full-browser/manual/independent-recovery obligations stay open.

## DEC-037 — Session lookup, conditional rehash and current authorization

Date:2026-10-25; implementation disposition for P03-S02-T001 under DEC-032. Opaque session secrets use separate purpose/transport-bound HMAC lookup domains without a client account locator. Owner/family identity comes from indexed current SQL rows and composite relationships, with account status/epoch, token kind/state/rotation and all deadlines revalidated after ordered locks. Scope headers only guard mismatch. No positive session cache or worker activity extension is introduced. Cookie/CSRF/renewal routes retain their following tasks, and an access secret is never accepted for renewal.

Keep browser admission as a short context-only revision transition before hashing and one-shot internal permit; completion locks context, crypto selection, sorted previous/new accounts, credentials and families. Recheck captured account/control/credential/epoch before any revocation; bounded11-row inspection detects over-cap state. Mandatory replacement then at most one oldest valid eviction, current-token fencing and issuance are atomic. Known SQL failure rolls everything back; unknown completion does not authorize an automatic credential replay. A lost browser response can only be replaced through a newer properly admitted operation.

Recognized old-cost credentials may be rehashed outside SQL without new-password blocklist/minimum enforcement; conditional publication preserves original policy/blocklist/changed_at evidence. No secret-bearing implicit JSON serialization is allowed; later transport adapters must explicitly construct their exact cookie/native responses. Synchronized D19/D25 and [primary evidence](Evidence/P03/P03-S02-T001_Session_Issuance_And_Authorization.md), which owns actual checks and limitations. This adds no endpoint, production account, migration, provider effect or live/device qualification.

## DEC-038 — Explicit web composition, atomic anonymous proof and scoped protocol evidence

Date:2026-10-25; implementation disposition for P03-S02-T002. Keep anonymous CSRF and durable coordination records separate, with fixed original lifetimes and exact host cookies. Freeze lookup/CSRF bindings in D25. Existing preauth locks precede crypto/account locks, and its consumption belongs inside the session issuance transaction. Context-only login admission precedes hashing; logout can fence it without valid access. Ordinary private unsafe operations require current family CSRF plus the actual account-scope guard; anonymous proof cannot authorize private writes. Cap reported CSRF lifetime by every governing context deadline.

Expose only explicit protected-service composition for the three documented web routes. Default API/worker roots remain unactivated/not-ready; no production bypass, sender or default account is added. Charge durable ingress before JSON parsing, preserve safe no-store errors/Retry-After, and serialize only exact web DTOs. OpenAPI lists only implemented routes, not every planned endpoint.

Use a protected run-owned synthetic TLS/browser harness with existing OpenSSL3 and managed Chromium; no trust-store changes or provider access. Test tooling never downloads missing prerequisites. The external generator has an explicit test-local config; native application, complete browser/manual UI, real host/mail and release qualification retain their original gates. [Setup](BROWSER_AUTH_SETUP.md) and [primary evidence](Evidence/P03/P03-S02-T002_Web_Bootstrap_Cookies_And_Fencing.md) own actual procedures/results and limits. No applied migration, dependency family or lockfile changes.

## DEC-039 — Native API separation and exact operation success

Date:2026-10-25; implementation disposition for P03-S02-T003. Native marker selects transport only. Public native login carries no old bearer, browser metadata or app auth cookies; discovery requires a native access verifier and projects its actual current owner/family, returning no credentials. No browser/native secret exchange or account-header ownership source is introduced. Explicit composition adds only the two documented routes; default roots stay unactivated/not-ready.

Extract shared pre-parse ingress/safe errors for both adapter families and refuse unassigned query fields, non-JSON POSTs and implicit auth HEAD aliases. Keep the existing generic client behavior by default, adding an optional exact expected success status so typed native operations can reject undocumented201/202/204 without misclassifying uncertain password effects as safe retries. Client helpers use fixed HTTPS, omit ambient credentials, reject redirects and retain no storage/global token.

No new package/migration/device capability is introduced. D24/D26 and [setup](BROWSER_AUTH_SETUP.md) describe the implementation boundary; [primary evidence](Evidence/P03/P03-S02-T003_Native_Transport_Separation.md) owns actual tests and limits. Native controller, secure persistence, renewal, actual runtime/network headers and P11 distribution retain their original acceptance; no emulator is needed for this API task.

## DEC-040 — Atomic renewal with bounded preparation and keyless replay erasure

Date:2026-10-27; implementation disposition for P03-S02-T004. Preserve D19's rotation/replay/reuse authority and D26's exact256-bit operation. Encryption remains outside locks, using a confirmed DB issue-time snapshot and unchanged control/epoch/family/current-key selections. Bound finalization to two seconds of both trusted DB and monotonic elapsed time; preparation consumes lifetime. Final transaction time owns the original60-second replay/settling deadline. Persist old-token consumption, old-access revocation, new pair, encrypted replay and family advancement atomically. Unknown commit acknowledgment is unavailable and recoverable only under the saved operation; no automatic new issuance is inferred.

Decrypt outside SQL then repeat full ordered authority, context/CSRF, window and exact replacement-verifier checks. Expired consumed-secret reuse commits family revocation, envelope erasure and pending-grant invalidation before returning denial. Expired current-replacement same-operation recovery is a benign conflict; it cannot resurrect a replay or silently rotate. Current-family replay admission remains durable across replicas and network changes. Request schemas are portable; no renewal endpoint is registered until its composition task.

Forward0007 supplies the partial expiry index and fixed-search-path, bounded worker-only eraser. Default worker performs keyless priority cleanup even without replay keys/providers and remains honestly not-ready. It never gains ciphertext/token mutation authority. Local process/restart tests establish only their measured workload; target-host capacity and operational monitoring retain their own gate. D19/D25/D26 and [setup](BROWSER_AUTH_SETUP.md) are synchronized; [primary evidence](Evidence/P03/P03-S02-T004_Atomic_Rotation_And_Replay.md) owns verification results and limits. No applied migration is rewritten, no device/emulator/provider action occurs, and manual review remains deferred.

## DEC-041 — Browser scope lifetime and advisory renewal coordination

Date: 2026-10-28; implementation disposition for P03-S02-T005. Pin approved-major TanStack Query5.105.0 in web, retain the existing React/runtime families and one lockfile. Construct memory-only query clients per verified environment/owner/generation; disable implicit refetch/retry and offline mutation queuing. Retired scopes cannot receive late data or transfer caches, including a new session of the same owner. Current same-family verification preserves its client until an actual lifecycle/identity retirement.

Use supported origin-scoped Web Locks with bounded acquisition and current bootstrap inside the lock. BroadcastChannel/storage fallback carries strict nonsecret invalidation metadata only. Server context/owner/rotation checks remain authoritative when coordination is missing or lost. Preserve the saved uncertain operation across hints, enforce conservative start+60s and erase it on expiry without a network call; expired recovery requires fresh sign-in and cannot be reopened by a hint. Gate at the conservative access/CSRF deadline, including round-trip cost, clock rollback and sleep. Never replay a password or transmitted mutation.

Keep the durable logout writer/revocation in S03-T004 and complete HTTP inventory in S02-T007. This task honors injected pending-logout refusal and provides immediate lifecycle/generation fencing; it does not accept their future capabilities. The dedicated synthetic browser harness uses no real accounts/providers and is excluded from production/gallery entries and assets. D03/D07/D23 and [setup](BROWSER_AUTH_SETUP.md) are synchronized. [Primary evidence](Evidence/P03/P03-S02-T005_Browser_Auth_Coordinator.md) owns actual checks and limits; full browser/manual/native/live/operational qualification remains open.

## DEC-042 — Serialized native envelope with explicit platform lifecycle prerequisites

Date:2026-10-29; P03-S02-T006. Keep access in memory and one bounded protected renewal envelope. Persist pending operation/start before transmission and retain committed recovery metadata through the conservative60-second window, including a crash after replacement persistence before access installation. Unknown clock continuity or rollback forbids pending replay; a new JavaScript performance origin is not a trusted native boot epoch. The production shell remains inert without the separately verified native marker/journal and clock ports.

One FIFO actor per composed vault object serializes all storage effects and fences recreated controller generations. Never release an unresolved native write through Promise.race; a newer login waits for settlement, then reconciles its own intent. Durable nonsecret replacement/logout intents prevent old stored credentials from being adopted after interrupted cleanup. Failed fresh-login installation attempts only captured-family revocation; uncertain existing-family rotation preserves recovery rather than silently deleting it. Low-level local erasure does not accept future remote logout/session controls.

Pin SecureStore57.0.4/Crypto57.0.4 within Expo57's installed map, use device-only unlocked accessibility without biometric/shared-group options, and use only asynchronous native random bytes. Prepare both Android backup/extraction exclusions through the pinned plugin, with Face ID permission disabled. Injected tests and actual Metro export establish protocol/JavaScript scope only. D03/D24 and [setup](BROWSER_AUTH_SETUP.md) are synchronized; [primary evidence](Evidence/P03/P03-S02-T006_Native_Credential_Controller.md) owns actual results. Device storage, uninstall/update, backup/transfer, native marker/clock continuity, privacy snapshots and process death remain P11; no emulator/provider/deployment action is implied.

## DEC-043 — Exact auth operation composition and class-S safe acknowledgement

Date:2026-10-29; disposition for P03-S02-T007. Compose only the15 already implemented auth operations through explicit optional API dependencies. Preserve all current framework pins, fixed web/native transports and default not-ready/effects-off behavior. Keep renewal admission network-only until the verified locator determines keyed account/family. After rotation/replay, project current authorized metadata again while retaining exact pair/deadlines. Browser credentials are cookie headers only; native has its separate output DTO. No generic credential object is serialized, no future recovery/account route is claimed and no live sender is enabled.

Expose portable flow helpers and native renewal with exact statuses, per-call CSRF/receipt metadata, strict responses and no automatic N/S retransmission. Generate the concrete OpenAPI inventory and mark secret request fields writeOnly without changing runtime scalar bounds/output fields. Ensure no-store/Vary also survives errors before ordinary request hooks.

When composing classS, a matching unexpired flow/transport/narrow receipt plus original body fingerprint can acknowledge the already completed safe proof outcome as409OPERATION_ALREADY_COMMITTED. It cannot consume proof or grant a session again. Changed input conflicts; a wrong key remains generic invalid. Unknown/decoy attempts take the same bounded receipt lookup. Preserve all single-use/fifth-attempt/erasure/no-session assertions; update only the former primitive's generic-invalid disposition for this explicitly authorized receipt case. D19/D26 and [setup](BROWSER_AUTH_SETUP.md) are synchronized. [Primary evidence](Evidence/P03/P03-S02-T007_Typed_Auth_Operation_Inventory.md) owns verification; native/runtime/manual/live/operational qualification remains open.

## DEC-044 — Single-use action grants under current authority

Date:2026-10-31; P03-S03-T001. Use existing reauth_grants persistence and protected purpose-bound HMAC, with actual owner/family/epoch/transport/action/target/revision. Capture current credential before password verification outside locks; recheck it and current private authority/target under ordered scope locks. Account actions bind the actual account ID. Preserve grants across legitimate same-family renewal without treating a grant as an access token. Keep exact five-minute original lifetime and durable five-per-family/ten-minute admission across replicas.

Wrong password/proof returns the safe action-proof error, unavailable dependencies remain503, and issuance ownership/revision conflicts use documented404/409. Consumption rejects all invalid proof variants uniformly, while ordinary revoked authority wins before proof parsing. One opaque process-local permit enters a short same-transaction conditional consume/effect callback; its rollback rolls back both. A lost commit acknowledgement never authorizes an automatic repeat; safe class-S outcomes belong to the future sensitive mutation. Raw grant response serialization must be explicit, with no-store and no reusable client proof flag/cache.

Only actual account/session target resolvers exist now. Telegram shapes are portable contracts but return CAPABILITY_UNAVAILABLE until P09 implements owned resources. This is an explicit scoped capability boundary, not Telegram acceptance. D19/D25/D26 and [setup](BROWSER_AUTH_SETUP.md) are synchronized. [Primary evidence](Evidence/P03/P03-S03-T001_Action_Bound_Grants.md) records actual checks and remaining limits. No migration, dependency upgrade, external effect, emulator or manual qualification is introduced.

## DEC-045 — Recovery-only proof eligibility and atomic credential replacement

Date:2026-11-01; P03-S03-T002. Reuse the existing challenge/publication/reservation/receipt protocol with explicit purpose. Registration remains default and retains its current allowlist/provisional-hash semantics. Recovery of existing eligible accounts is independent of enabling new registrations; no new user is created. Its challenge captures the current credential revision and contains no signup candidate. Both purposes retain exact ten-minute expiry and original durable admission.

Validate reset password policy before code attempt admission, outside SQL. Account-derived weakness must not disclose whether a public flow is real, so policy failures use the same invalid-proof result as decoys; structural DTO failures remain invalid request. Record only the separate body HMAC over flow/code/validated NFC new password. Hash a reserved valid candidate outside locks, then conditionally install under captured account/credential/epoch/lifecycle/deadline checks. Revoke current and other families/grants/replays in that transaction without acquiring their browser contexts afterward. Preserve verified timestamp and ordinary catalog/alert ownership and preferences. Safe receipts remain available through their original expiry, with no secret replay or implicit session.

D19/D25/D26 are synchronized. [Primary evidence](Evidence/P03/P03-S03-T002_Recovery_And_Atomic_Reset.md) owns actual verification and limitations. Isolated fake mail proves only transport behavior; production composition, exact HTTP/client inventory and real mailbox qualification remain their owning tasks. No applied migration, paid service, provider message or native runtime is introduced.

## DEC-046 — Private account replay and nonconsuming grant reservation

Date:2026-11-01; P03-S03-T003. Compose only owned /me/profile/password/status operations. Enforce R/S keys by exact method/path, repairing existing N/T/L/Read unexpected-key refusal rather than rewriting historical commits. Private admission can be reused by nested guards only for the same already charged actual owner/family and original deadline; it is not identity and cannot rebind an anonymous/different ticket. Public single-use admission remains unchanged.

Profile R replay reconstructs current authorized User from the owned resource; no private DTO cache. Password S first validates a grant without consuming it and reserves only bounded safe intent metadata, then verifies difference/hashes outside SQL. Final revalidation consumes proof with credential/epoch/all-family/proof/mail revocation and safe completion together. Failed pre-final work abandons its own record when possible; unresolved admission is bounded by original grant expiry. Unknown final acknowledgement must use status/current resource after normal sign-in; no automatic password/grant replay. Same-password refusal is invalid request, not credential replacement.

General private receipt binding is actual owner/exact shared operation, null transport/epoch/record/revision, distinct from the transport-bound public email-proof receipt. This permits the same owner's other authorized transport to recover an intent without transferring authority. Record only independent HMACs, owned references and allowlisted metadata, with exact24-hour DB-admission retention. Cookie unsafe actions keep family CSRF/origin; private reads rely on current host cookies plus non-simple owner header/no credentialed CORS, rejecting explicit foreign metadata. Default processes stay unactivated/not-ready. D19/D25/D26 and setup/evidence are synchronized; [primary evidence](Evidence/P03/P03-S03-T003_Password_Change_And_Profile.md) owns actual checks and pending qualification. No dependency, migration, live effect or emulator is introduced.

## DEC-047 — Safe session navigation and durable local logout intent

Date:2026-11-01; P03-S03-T004. Session navigation uses current owner authority and a bounded issuedAt/ID descending query, fixed cutoff and owner/operation/limit-bound HMAC cursor with a nonrenewing15-minute expiry. It returns only SessionSummary, deriving expired presentation from actual elapsed family deadlines without extending them. No raw token, browser context, security epoch, IP or private verifier is projected. The common protocol guard recognizes explicit route templates for dynamic IDs and permits only the assigned list query names; it does not loosen other auth routes.

Other-family revoke and logout-all consume exact action/target/revision grants with mutation and safe S receipt in one ordered transaction. Foreign/missing target404, stale owned revision409, own-current/terminal target409; invalid consuming proof403. A matching completed key acknowledges409 OPERATION_ALREADY_COMMITTED without replaying SessionSummary; changed valid body/path conflicts. Safe operation-status extends only to these two implemented operations and retains no private references. Original status is200 for revoke and204 for logout-all, retained24 hours from admission. Logout-all advances account security/control/revision and revokes every family including caller without changing password, verification or preferences. It does not acquire other browser contexts after account locks.

Native ordinary logout is L-class, accepts only empty body plus explicit native access presentation, and uses a matching digest only to revoke its actual family. A valid unknown/revoked/expired presentation acknowledges204 without creating access or revealing prior existence. Browser ordinary logout reuses context/CSRF/revision fencing. While a local logout gate is closed, the existing same-origin bootstrap may acquire only the CSRF/context revision needed for this deliberate revocation; its owner/session projection is never installed. A bounded context-conflict refresh does not restore private state or replay login/renewal.

The browser marker contains only version/pending/random local intent ID under the documented key. Read both guarded stores, fall back to session storage, and expose origin/tab/memory durability. Mask/generation-fence before any await, persist before dispatch, resolve only matching captured intent IDs through the bounded acknowledgement journal and reject old completions. Unknown storage fails closed on cold reconstruction. A confirmed logout can release unknown-storage gating for this document only; reload must re-confirm if storage remains unreadable. It does not promise origin-wide/reload persistence from memory fallback. Native logout durably journals and erases through its existing serialized vault generation before one captured-access attempt; it retains no retry credential and reports unconfirmed remote or local storage outcomes explicitly. D19/D23/D24/D25/D26 and setup are synchronized; physical native, full-browser/manual and live qualification remain separate.

Cross-tab implementation review refinement: localStorage has no compare-and-delete primitive, so resolving the pending marker uses one bounded nonsecret acknowledgement at pt.web.logout-confirmed.v1 (version plus matching random intent ID), not a read/remove race. Readers validate both records and recheck the pending marker around the acknowledgement read. An older completion cannot resolve a newer marker; an overwritten newer acknowledgement can only conservatively reopen a gate. Each store retains two bounded nonsecret records, with no account identity. D23 now freezes this mechanism; all consumers use it. This is an implementation of the existing stale-completion requirement, not a relaxed browser/storage gate.

Implementation review also found the common auth adapter inherited the64KiB general parser limit. Its explicitly owned routes now set Fastify's8KiB body limit at route registration, preserving durable ingress before parsing and strict protocol errors. New actual-API oversize cases cover private session controls plus existing native login/logout without domain mutation. No public schema, endpoint or denominator is added by this correction.

## DEC-048 — Atomic deletion admission and pre-generated narrow outcome pair

Date:2026-11-01; P03-S03-T005. Use the existing deletion_requests/api_idempotency_records/audit/outbox model. The client generates a UUIDv4 operation locator and256-bit key before submission; the server generates its own independent request primary key. Bind the original validated body through HMAC and the key through the actual owner/requestAccountDeletion/null-transport namespace. A locator collision or changed owned intent conflicts without exposing another owner. Current authorization always precedes private admission; loss of access after accepted deletion is expected, not proof of purge.

Consume current delete-specific grant and commit logical lifecycle/effects closure, epoch/control/revision advance, all-family/grant/proof/mail fencing, exact202 safe receipt, bounded safe audit and stable delete_account outbox together. No password hash, external call or independent-storage operation occurs under these locks. Align the stale local account-first sentence with the already approved global order: native/account-only admission begins with crypto/account; web current-context proof participation precedes crypto/account. Neither path acquires another browser context or source/target after account locks. Physical cleanup is a separate task, not a false completed response.

Narrow deletion status requires only the pre-generated locator/key, through normal public transport/CSRF and durable anonymous limits. It discloses current deletion state and the allowed times only through24 hours from original DB admission. Wrong/unknown/expired pair is unavailable with all times null; no email, account/request ID, private counts/reason, credential or ordinary access. The pair can be used on either permitted public transport, because the original shared mutation has null-transport receipt binding; it does not transfer authentication. The existing private status allowlist does not substitute for this post-revocation receipt.

Pending/claimed/uncertain mail intents are fenced and payloads erased, but prior authorized attempts retain their actual outcomes. Already authorized/submitted external work cannot be recalled. Future catalog/destination/shared-demand modules must honor closed current account controls; this task creates none of their tables or fake cleanup handlers. The durable audit/outbox supplies existing authoritative facts for later reconciliation export, not independent recoverability by itself. D19/D25/D26/D30 and [primary evidence](Evidence/P03/P03-S03-T005_Deletion_Admission_And_Receipt.md) are synchronized; complete purge, independent storage/restore, live mail and client/device/manual qualification remain separately owned.

## DEC-049 — Erased browser-context referential tombstones

Date:2026-11-01; P03-S03-T006; explicit user choice: “Use erased-context tombstones”. Resolve Q-008 without removing meaningful family/token evidence before the original absolute horizon. D25§6.4 now permits a nullable digest/key pair only with a nonnull proof_erased_at witness. The erased row has no proof/key or current owner/session binding, has last_operation logout and last_operation_at equal to that witness, and keeps its original created+30-day expiry. Natural expiry and isolated restore quarantine erase proof; the latter can erase before natural expiry. Application code cannot reactivate a tombstone.

Every authority/lookup/admission/renewal path rejects erased contexts. Session inventory and valid-family admission counts also exclude expired/erased/noncurrent context families while preserving the original records for reuse enforcement. Maintenance locks only an already-ineligible context for proof erasure; work that additionally changes account/family authority keeps the global context-first order. Keep the minimal nonsecret row only while existing session FKs require it, then delete within five minutes of physical reference release. This is an explicit referential exception, not a24-hour result receipt or a reason to retain a digest.

Forward0009 changes the representation and maintenance inventory; committed0008 and older migrations remain immutable. D25/D30 and current authentication notes are synchronized. Actual acceptance requires real-PG expiry, constraint/refusal, concurrency, original family retention, worker and restore-quarantine checks; the user decision alone completes no task. Independent reconciliation/fresh write keys and no-reopen recovery requirements remain unchanged. Manual review/Android runtime stay deferred, with no external effects.
