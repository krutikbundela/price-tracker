# Personal Price Tracker — Documentation

> Working project name: Personal Price Tracker
> Document version: 1.0.0
> Created: 2026-10-01
> Intended location: `Documents/README.md`
> Current stage (2026-10-10): P01 foundation DONE (21/21); P00 remains BLOCKED (15/22).

## 1. What we are building

A private shopping catalog where users save products they buy regularly, attach links from different stores, compare matching products, view recorded price history, and receive alerts for their own tracked items.

The planned clients are a React website and a React Native phone application using one backend. Node.js is the preferred backend platform. The selected architecture and boundaries are recorded in documents 03/04/09; exact installed compatible pins are recorded in Phase 01 evidence and manifests/lockfile.

The project must operate within the user's existing server and domain budget, without required additional spending. Telegram is the preferred external notification channel to evaluate first. Store access, email verification delivery, collection frequency, and mobile distribution must be validated before they are treated as available capabilities.

This README is the entry point to the documentation. It explains where each decision belongs, which files to read, and how the implementation plans will connect to the requirements.

## 2. Documentation status and reference material

The files listed below are the agreed documentation plan. They are being authored individually. A link in this index does not mean that the target file has already been created, reviewed, or implemented.

At the initial creation of this README, the new project's `AGENTS.md` has been authored and this README is being delivered. Other listed documents remain planned in this conversation. Future agents must inspect the actual repository to determine current document availability and use `Implementation/PROGRESS.md` for implementation status once it exists.

The supplied **Saar** documents are structural examples from a different application. Do not carry over their health requirements, architecture decisions, completed tasks, or progress percentages. A matching filename does not make a Saar document authoritative for this project.

All links in this file are relative to `Documents/`. Place downloaded documents at the intended paths to make navigation work. Links to planned files will become usable as those files are authored and added.

## 3. Where files belong

| Location | Purpose |
|---|---|
| [`../AGENTS.md`](../AGENTS.md) | Repository-wide instructions and project guardrails. |
| `Documents/README.md` | This documentation index and reading guide. |
| `Documents/01_*.md` through `Documents/32_*.md` | Product requirements, architecture, exact contracts, and operating standards. |
| `Documents/Implementation/` | Execution workflow, phase plans, progress, decisions, blockers, and handoffs. |
| `Documents/Implementation/Evidence/` | Dated acceptance and verification evidence linked to implementation tasks. |

Keep the agreed filenames and numbering stable. Do not create duplicate specifications in a separate documentation folder. The application source-code layout will be defined in document 04.

## 4. Reading order

### Understanding the product

Start with documents **01 → 02 → 11 → 12 → 31**: purpose, requirements, feasibility, store access, and release scope. Then read document 10 for user journeys and document 09 for the system architecture.

### Implementing an assigned phase

Follow the startup order defined in [`AGENTS.md`](../AGENTS.md):

1. Read `AGENTS.md`, then this README.
2. Read the project overview and MVP scope: documents 01 and 31.
3. Read `Implementation/AGENT_PROTOCOL.md` and `Implementation/00_Master_Implementation_Plan.md`.
4. Read `PROGRESS.md`, `HANDOFF.md`, `BLOCKERS_AND_OPEN_QUESTIONS.md`, and relevant `DECISIONS_LOG.md` entries under `Implementation/`.
5. Open the assigned phase file and identify a task with satisfied dependencies.
6. Read that task's referenced specifications and inspect the existing code before making changes.

### Authoring documentation

Generate the file requested by the user using confirmed requirements and already authored project documents. Label proposed choices and unresolved questions. Do not create the rest of the document set, generate application code, or mark implementation progress merely to fill missing references.

If implementation needs a missing specification, first search for a renamed or moved file. Record any unresolved dependency and proceed only with independent, authorized work. A filename alone is not a contract.

## 5. Product and architecture documents

| Document | What it defines |
|---|---|
| [01_Project_Overview.md](01_Project_Overview.md) | Problem, intended users, objectives, boundaries, constraints, and success measures. |
| [02_Features_and_Requirements.md](02_Features_and_Requirements.md) | Identified functional and non-functional requirements, priorities, and expected behavior. |
| [03_Tech_Stack.md](03_Tech_Stack.md) | Selected technologies, rationale, versions, dependencies, and cost constraints. |
| [04_Project_Structure.md](04_Project_Structure.md) | Source folders, package responsibilities, shared code, and import boundaries. |
| [05_Database_Design.md](05_Database_Design.md) | Database architecture, relationships, persistence strategy, and migration approach. |
| [06_API_Design.md](06_API_Design.md) | API conventions, versioning, pagination, validation, and error-handling principles. |
| [07_State_Management_Architecture.md](07_State_Management_Architecture.md) | Server state, UI state, cache ownership, invalidation, and client synchronization. |
| [08_UI_UX_Guidelines.md](08_UI_UX_Guidelines.md) | Navigation, accessibility, responsiveness, interaction patterns, and screen states. |
| [09_System_Architecture_and_Data_Flow.md](09_System_Architecture_and_Data_Flow.md) | Shared backend, clients, collection workers, storage, and notification data flow. |
| [10_User_Journeys_and_Acceptance_Criteria.md](10_User_Journeys_and_Acceptance_Criteria.md) | User workflows, expected outcomes, error paths, and acceptance scenarios. |

## 6. Price tracking and integration documents

| Document | What it defines |
|---|---|
| [11_Price_Tracking_Feasibility_and_Zero_Cost_Constraints.md](11_Price_Tracking_Feasibility_and_Zero_Cost_Constraints.md) | Feasibility evidence, capacity assumptions, service costs, limitations, and alternatives. |
| [12_Store_Integration_and_Data_Access_Policy.md](12_Store_Integration_and_Data_Access_Policy.md) | Per-store access methods, support status, restrictions, validation dates, and fallbacks. |
| [13_Product_Catalog_and_Variant_Matching.md](13_Product_Catalog_and_Variant_Matching.md) | Private catalog items, categories, store listings, equivalent variants, and review rules. |
| [14_Price_Collection_and_Store_Adapter_Spec.md](14_Price_Collection_and_Store_Adapter_Spec.md) | Adapter interfaces, extraction behavior, source evidence, and collection failures. |
| [15_Scheduling_Queues_and_Retry_Policy.md](15_Scheduling_Queues_and_Retry_Policy.md) | Scheduling, concurrency, durable jobs, deduplication, retries, and recovery. |
| [16_Price_Normalization_and_Data_Quality.md](16_Price_Normalization_and_Data_Quality.md) | Price components, currencies, availability, timestamps, validation, and stale data. |
| [17_Price_History_and_Buying_Signals.md](17_Price_History_and_Buying_Signals.md) | Recorded history, chart aggregation, comparison windows, formulas, and signal limitations. |
| [18_Alert_Rules_and_Notification_Delivery.md](18_Alert_Rules_and_Notification_Delivery.md) | Alert triggers, user destinations, preferences, quiet hours, cooldowns, and delivery tracking. |
| [19_Authentication_and_Account_Management.md](19_Authentication_and_Account_Management.md) | Registration, verification, login, sessions, recovery, and account lifecycle. |
| [20_Security_Privacy_and_User_Isolation.md](20_Security_Privacy_and_User_Isolation.md) | Ownership controls, URL-fetching security, secrets, retention, and privacy boundaries. |

## 7. Contracts, clients, and engineering standards

| Document | What it defines |
|---|---|
| [21_Design_Tokens.md](21_Design_Tokens.md) | Exact visual values and semantic tokens for themes, typography, spacing, and layout. |
| [22_Component_Documentation.md](22_Component_Documentation.md) | Reusable component interfaces, variants, states, accessibility, and usage examples. |
| [23_Web_Application_Spec.md](23_Web_Application_Spec.md) | Web routes, screens, forms, interactions, and browser-specific behavior. |
| [24_Mobile_Application_and_Distribution_Spec.md](24_Mobile_Application_and_Distribution_Spec.md) | Native navigation, platform behavior, device validation, builds, and distribution constraints. |
| [25_Data_Model_Spec.md](25_Data_Model_Spec.md) | Exact persisted fields, types, constraints, relationships, enums, and indexes. |
| [26_API_Contract_Spec.md](26_API_Contract_Spec.md) | Exact endpoints, request/response schemas, authorization, errors, and idempotency contracts. |
| [27_Development_and_Agent_Coding_Standards.md](27_Development_and_Agent_Coding_Standards.md) | Coding conventions, reuse, dependency handling, review, and repository workflow. |
| [28_Testing_Strategy_and_Test_Data.md](28_Testing_Strategy_and_Test_Data.md) | Test levels, fixtures, integration validation, acceptance checks, and test-data handling. |
| [29_Deployment_and_Environment_Standards.md](29_Deployment_and_Environment_Standards.md) | Environment configuration, builds, migrations, deployment, and rollback procedures. |
| [30_Monitoring_Backup_and_Recovery.md](30_Monitoring_Backup_and_Recovery.md) | Operational metrics, logs, failures, backups, restore checks, and recovery procedures. |
| [31_MVP_Scope_and_Future_Roadmap.md](31_MVP_Scope_and_Future_Roadmap.md) | First-release boundaries, deferred capabilities, milestones, and future options. |
| [32_Requirements_Traceability_Matrix.md](32_Requirements_Traceability_Matrix.md) | Mapping from requirements to specifications, phase tasks, tests, and acceptance evidence. |

## 8. Implementation control documents

| Document | Responsibility |
|---|---|
| [00_Master_Implementation_Plan.md](Implementation/00_Master_Implementation_Plan.md) | Phase order, dependencies, milestones, task conventions, and release gates. |
| [AGENT_PROTOCOL.md](Implementation/AGENT_PROTOCOL.md) | Detailed session startup, execution, verification, progress, and handoff workflow. |
| [PROGRESS.md](Implementation/PROGRESS.md) | Consolidated phase/sprint status and task counts, synchronized with phase files. |
| [DECISIONS_LOG.md](Implementation/DECISIONS_LOG.md) | Decisions, rationale, affected specifications, and superseded choices. |
| [BLOCKERS_AND_OPEN_QUESTIONS.md](Implementation/BLOCKERS_AND_OPEN_QUESTIONS.md) | Unresolved dependencies, decision owners, affected tasks, and resolution conditions. |
| [HANDOFF.md](Implementation/HANDOFF.md) | Current task context, verification results, remaining work, and the next action. |
| [PHASE_TEMPLATE.md](Implementation/PHASE_TEMPLATE.md) | Standard format for phases, sprints, tasks, dependencies, and acceptance criteria. |
| [Evidence/README.md](Implementation/Evidence/README.md) | Evidence naming, required metadata, organization, and sensitive-data exclusions. |

## 9. Planned implementation phases

This is the agreed phase outline. Detailed sprint breakdowns, prerequisites, and acceptance gates belong in the master plan and individual phase files. No phase is marked complete by this index.

| Phase file | Intended outcome |
|---|---|
| [Phase_00_Feasibility_and_Store_Access_Validation.md](Implementation/Phase_00_Feasibility_and_Store_Access_Validation.md) | Validate candidate integrations and budget constraints; record feasible paths and blockers. |
| [Phase_01_Foundation_and_Tooling.md](Implementation/Phase_01_Foundation_and_Tooling.md) | Establish the approved repository, runtime foundations, configuration, and development tools. |
| [Phase_02_Design_System_and_Shared_Components.md](Implementation/Phase_02_Design_System_and_Shared_Components.md) | Build accessible design primitives and reusable UI foundations. |
| [Phase_03_Authentication_and_App_Shell.md](Implementation/Phase_03_Authentication_and_App_Shell.md) | Implement account access, user isolation, and initial application navigation. |
| [Phase_04_Product_Catalog_and_Store_Links.md](Implementation/Phase_04_Product_Catalog_and_Store_Links.md) | Manage private products, categories, variants, and validated store links. |
| [Phase_05_First_Store_Adapter_and_Price_Collection.md](Implementation/Phase_05_First_Store_Adapter_and_Price_Collection.md) | Collect and persist valid observations from the first validated store integration. |
| [Phase_06_Scheduling_and_Collection_Reliability.md](Implementation/Phase_06_Scheduling_and_Collection_Reliability.md) | Run durable scheduled collection with retries, limits, and visible failure states. |
| [Phase_07_Multiple_Stores_and_Price_Comparison.md](Implementation/Phase_07_Multiple_Stores_and_Price_Comparison.md) | Add other validated adapters and compare equivalent listings accurately. |
| [Phase_08_Price_History_Charts_and_Buying_Signals.md](Implementation/Phase_08_Price_History_Charts_and_Buying_Signals.md) | Present observed history and explainable signals based on valid data. |
| [Phase_09_Alert_Rules_and_Telegram_Notifications.md](Implementation/Phase_09_Alert_Rules_and_Telegram_Notifications.md) | Evaluate personal alert rules and deliver verified Telegram notifications. |
| [Phase_10_Web_Dashboard_and_User_Settings.md](Implementation/Phase_10_Web_Dashboard_and_User_Settings.md) | Complete the integrated web experience and user preference flows. |
| [Phase_11_React_Native_Mobile_App.md](Implementation/Phase_11_React_Native_Mobile_App.md) | Implement the native client against shared contracts and validate supported distribution paths. |
| [Phase_12_End_to_End_Testing_and_Hardening.md](Implementation/Phase_12_End_to_End_Testing_and_Hardening.md) | Verify integrated workflows, security boundaries, failure recovery, and readiness. |
| [Phase_13_Deployment_and_Release_Verification.md](Implementation/Phase_13_Deployment_and_Release_Verification.md) | Deploy the authorized release and verify operation, backup, and recovery on the target server. |

Testing, security, accessibility, and documentation updates are part of every applicable phase. Phase 12 adds integrated verification; it does not defer all testing until the end. Feature phases include their necessary UI; Phase 10 brings the web experience together.

## 10. How to resolve overlapping documents

| Question | Source of truth |
|---|---|
| What must the product do? | Document 02; release inclusion is controlled by document 31. |
| Why is the database structured this way? | Document 05. |
| What are the exact persisted fields and constraints? | Document 25. |
| What are the general API conventions? | Document 06. |
| What does this endpoint accept and return? | Document 26. |
| How should the interface behave and look? | Document 08 for UX intent, 21 for exact visual tokens, 22 for component contracts. |
| Which price values are comparable and valid? | Documents 13 and 16. |
| How are buying signals and alerts calculated? | Documents 17 and 18. |
| What should an agent implement next? | Master plan, current progress, task dependencies, and assigned phase. |
| What is actually complete? | Phase task records and `PROGRESS.md`, supported by verification evidence. |

The root `AGENTS.md` defines project guardrails; the implementation protocol explains their execution. Phase plans must conform to authoritative specifications. Record changes in the decisions log and update the affected specifications together. Do not silently resolve contradictions or maintain separate conflicting copies of the same contract.

## 11. Decisions to validate before dependent implementation

- **Store support:** permitted and workable access for each candidate store, plus behavior when it is unsupported or blocked.
- **Price meaning:** which observed components are known, which are conditional, and when listings represent equivalent variants.
- **Collection frequency:** sustainable per-store intervals, server capacity, freshness targets, and recovery behavior.
- **Email authentication:** delivery route, verification/OTP role, limits, and account recovery requirements.
- **Notifications:** Telegram linking and delivery conditions; eligibility of other channels under the budget.
- **Technology:** final backend framework, database, job system, state-management tools, and versions.
- **Mobile delivery:** supported operating systems, available build hardware, signing, installation, and update routes.
- **Release scope:** user scale, first supported stores, mobile release coverage, and deferred features.

These are validation topics, not claims about current provider capabilities or pricing. Current external facts and supporting sources belong in the relevant specifications and feasibility evidence.

## 12. Keeping the documentation usable

- Give each authored specification a version, purpose, scope, dependencies, and explicit unresolved decisions where needed.
- Preserve filenames and relative links. If a rename is necessary, update every affected reference.
- Keep requirements, exact contracts, execution plans, and verification evidence in their designated documents.
- Use task IDs such as `P04-S01-T001`; record specification references and acceptance evidence against the task.
- Mark tasks complete only when implementation, applicable checks, and progress records agree.
- Keep secrets, real OTPs, credentials, and private customer data out of documentation and examples.
- When work stops, leave enough context in the handoff for another agent to continue without guessing.

The next document in the numbered specification sequence is [01_Project_Overview.md](01_Project_Overview.md). Each file can be requested and authored separately while preserving this shared structure.

## Current execution navigation — 2026-10-10

The project has a Git checkout on main, all 14 phase plans, complete control records, phase template and evidence policy. The approved denominator is 423 tasks, including 22 in P00. Follow [PROGRESS](Implementation/PROGRESS.md), [HANDOFF](Implementation/HANDOFF.md), [Phase 00](Implementation/Phase_00_Feasibility_and_Store_Access_Validation.md) and [Evidence/P00](Implementation/Evidence/P00/) for dated status. Historical authoring/availability entries are retained as snapshots; they do not override current inspected availability. The separately assigned [Phase 01](Implementation/Phase_01_Foundation_and_Tooling.md) now has 21 accepted foundation tasks and ten gates passed; [integrated evidence](Implementation/Evidence/P01/P01-S03-T006_Foundation_Gate.md) records actual Node/Vite/Metro/PG18 checks. Overall accepted work is 36/423. Live provider, signed-device, deployment and recovery qualification remain open.

## Website-first execution overlay

[Approved execution order and boundaries](Implementation/WEB_FIRST_EXECUTION_PLAN.md) supplement the existing phase plans; task ownership/423-task denominator and original release requirements are unchanged.
