# Phase 02 — Design System and Shared Components

> Project: Personal Price Tracker — working title  
> Document version: 1.0.0  
> Date: 2026-10-05  
> Intended location: `Documents/Implementation/Phase_02_Design_System_and_Shared_Components.md`  
> Phase: P02  
> Status: BLOCKED
> Plan: three sprints, 22 atomic tasks; accepted tasks 4/22.
> Implementation and built-browser verification: see accepted task evidence; Android runtime and manual accessibility verification remain NOT RUN.

## 1. Goal and authority

Implement the documented visual values and reusable presentation foundations for web and Android. Shared components means shared meaning, states and interaction contracts with separate platform implementations. Tokens are portable; DOM, Radix, Recharts and native controls remain in their respective applications.

Authoring snapshot (2026-10-05): this document initially authored only a plan and established no implementation evidence. Execution was subsequently authorized on 2026-10-10; current task states and linked evidence below govern progress. The attached Saar design-system phase is not this project's execution plan.

Execution notes (2026-10-10): retain the existing 22 tasks and their acceptance contracts. Legacy source preservation was verified and recovery reconciliation merged locally as `a78c609`; the P02 branch starts at that fixed revision. Execute serially with one task active, and commit each acceptance with its task trailer. P02-S01-T001–T004 have their own accepted task commits. The user explicitly chose to leave Android runtime verification pending after the low-memory preflight. Native automated checks can establish partial T005 implementation, but its required runtime inspection remains open; T006/T007 and dependent control/domain tasks cannot be accepted without their documented prerequisites. No P02 completion merge is permitted while these obligations remain open.

| Read first | Responsibility |
|---|---|
| [AGENTS.md](../../AGENTS.md), [index](../README.md) | Project instructions and agreed filenames |
| [AGENT_PROTOCOL.md](AGENT_PROTOCOL.md), [master](00_Master_Implementation_Plan.md) §6.3 | Task workflow, sprint scope and completion |
| [Phase 01](Phase_01_Foundation_and_Tooling.md) | Package, client, transport and test prerequisites |
| [03_Tech_Stack.md](../03_Tech_Stack.md), [04_Project_Structure.md](../04_Project_Structure.md) | Approved tools, source paths and import graph |
| [07_State_Management_Architecture.md](../07_State_Management_Architecture.md), [08_UI_UX_Guidelines.md](../08_UI_UX_Guidelines.md) | State ownership, presentation and accessibility |
| [21_Design_Tokens.md](../21_Design_Tokens.md), [22_Component_Documentation.md](../22_Component_Documentation.md) | Exact visual values and component contracts |
| [23_Web_Application_Spec.md](../23_Web_Application_Spec.md), [24_Mobile_Application_and_Distribution_Spec.md](../24_Mobile_Application_and_Distribution_Spec.md) | Theme preference, screen and platform behavior |
| [26_API_Contract_Spec.md](../26_API_Contract_Spec.md), [20_Security_Privacy_and_User_Isolation.md](../20_Security_Privacy_and_User_Isolation.md) | Validated data and private UI boundaries |
| [27_Development_and_Agent_Coding_Standards.md](../27_Development_and_Agent_Coding_Standards.md), [28_Testing_Strategy_and_Test_Data.md](../28_Testing_Strategy_and_Test_Data.md) §14 | Implementation and verification |
| [31_MVP_Scope_and_Future_Roadmap.md](../31_MVP_Scope_and_Future_Roadmap.md), [32_Requirements_Traceability_Matrix.md](../32_Requirements_Traceability_Matrix.md) | Release boundaries and traceability |

Dxx references below identify these numbered specifications; task readings supplement this table. Read D01/D02 and applicable domain documents for the specific displayed facts. Exact token values, wire enums, domain limits and calculations remain in their owning specifications.

## 2. Entry and implementation boundary

Before executing an assigned task, read current PROGRESS, HANDOFF, DECISIONS_LOG and BLOCKERS_AND_OPEN_QUESTIONS under the protocol. Inspect actual source, Git state and applicable directory instructions; search for relocated prerequisites before recording missing files. The task's expected files are guidance, not an instruction to restrict investigation.

P01-S01-T004–T006 establish package exports, client shells and import checks. P01-S03-T001 provides portable scalars; T003 provides test runners; T004 provides guarded synthetic fixtures. Inspect their actual evidence rather than assuming all of P01 is complete. Task-level prerequisites below allow independent token work before the entire foundation phase closes. A missing native runtime or required check blocks affected work, with an explicit next action.

Use P01's verified pins and D03 tools: Tailwind 4/Radix on web, StyleSheet on native, Recharts for web history and react-native-svg for native. Do not force compatibility, add NativeWind/shared DOM UI or introduce paid tools. Runtime-specific implementation must check the pinned package's official documentation when needed; this plan adds no new compatibility claim.

This phase implements primitives, injected presentation interfaces and synthetic chart foundations. P03 owns real auth/account integration; P04 owns catalog workflows; P08 owns integrated history/signals; P09 owns real alert/linking flows; P10/P11 own complete platform journeys. No feature endpoints, provider calls, offline writes, native distribution or release certification belong here. Native component acceptance is required, while signed physical-device product acceptance remains in P11.

## 3. Sprint register and task conventions

| Sprint | Master work package | Tasks | Initial status |
|---|---|---:|---|
| P02-S01 | Exact tokens, themes and platform mappings | 7 | NOT STARTED |
| P02-S02 | Accessible controls, layout, forms, overlays and feedback | 8 | NOT STARTED |
| P02-S03 | Price/status/time presentation and chart/data foundations | 7 | NOT STARTED |
| Total | Design system and shared components | 22 | 0 accepted |

Every task starts NOT STARTED with one unchecked checkbox. Acceptance includes its listed verification; do not defer required task tests to phase closeout. Within authorized scope choose the earliest dependency-ready task, with one active task per agent. No task requires a live retailer, mail or Telegram route.

All tasks also record actual changed files, runtime/check commands, outcomes and limitations in `Evidence/P02/<task-id>_<subject>.md`. During implementation update the task, PROGRESS, HANDOFF and relevant D32 rows; record blockers/decisions when needed. These common record obligations apply to every task below. Do not edit those execution records merely for authoring this plan.

## 4. Sprint P02-S01 — Tokens and theme adapters

### P02-S01-T001 — Establish the component execution baseline

- [x] **P02-S01-T001** — Establish the component execution baseline.

**State:** DONE; owner Codex.
**Depends on:** phase entry; P01-S01-T004, P01-S01-T005, P01-S01-T006.  
**Read:** D04; D21 §§1–3; D22 §§1–6; D28 §14.  
**Expected files:** Evidence/P02 baseline and a component/state inventory.

**Steps:** Inspect existing controls, exports, styling and platform resources. Map governed token roles and component families to existing locations; identify available browser/native accessibility targets and unresolved prerequisites.

**Acceptance:** Inventory distinguishes implemented behavior from planned behavior; no duplicate framework or UI package is introduced.

**Verification/evidence:** Review paths, prerequisite evidence, relevant source and resource inventory; record the next ready task. Record task evidence and execution records under section 3.

**Execution state (2026-10-10):** DONE; owner Codex.
[Evidence](Evidence/P02/P02-S01-T001_Establish_The_Component_Execution_Baseline.md)

### P02-S01-T002 — Implement canonical typed token records

- [x] **P02-S01-T002** — Implement canonical typed token records.

**State:** DONE; owner Codex.
**Depends on:** P02-S01-T001.  
**Read:** D21 §§3–16/18–19.  
**Expected files:** packages/design-tokens/src/{colors,typography,spacing,themes,index}.ts.

**Steps:** Implement exact palette, semantic aliases, typography, spacing, controls, layers, motion and chart records. Preserve documented identifiers and numeric native values; expose explicit side-effect-free exports.

**Acceptance:** Both themes are complete; no missing aliases, cycles or duplicate names; package imports no React, DOM, native, server or environment modules.

**Verification/evidence:** Unit-check alias resolution, documented contrast pairs and export integrity; run package typecheck and import-boundary checks. Record task evidence and execution records under section 3.

**Execution state (2026-10-10):** DONE; owner Codex.
[Evidence](Evidence/P02/P02-S01-T002_Implement_Canonical_Typed_Token_Records.md)

### P02-S01-T003 — Generate and verify web token CSS

- [x] **P02-S01-T003** — Generate and verify web token CSS.

**State:** DONE; owner Codex.
**Depends on:** P02-S01-T002.  
**Read:** D21 §18; D27 script standards.  
**Expected files:** packages/design-tokens/src/web.css; scripts/ generator/check; package exports.

**Steps:** Generate CSS deterministically from typed records. Wire token generation and drift checks; expose only approved CSS entry. Validate missing roles and colliding names as errors.

**Acceptance:** Repeated generation is byte-stable; a stale generated artifact fails verification; hand-edited CSS cannot silently override canonical tokens.

**Verification/evidence:** Run generation twice and compare bytes; inject a token drift in an isolated test; check CSS exports in the web build. Record task evidence and execution records under section 3.

**Execution state (2026-10-10):** DONE; owner Codex.
[Evidence](Evidence/P02/P02-S01-T003_Generate_And_Verify_Web_Token_CSS.md)

### P02-S01-T004 — Implement web theme resolution and semantic styling

- [x] **P02-S01-T004** — Implement web theme resolution and semantic styling.

**State:** DONE; owner Codex.
**Depends on:** P02-S01-T003.  
**Read:** D21 §§17–18; D23 theme policy; D08 §§4–5.  
**Expected files:** apps/web/src/theme.css; web theme provider/entry.

**Steps:** Import generated CSS once. Map semantic utilities using @theme inline where required. Resolve Light/Dark/System and OS changes under D23 persistence rules; cover portal roots and first render.

**Acceptance:** No flash of unreadable content or theme-dependent data request; stored preference contains no private data; static utilities use governed tokens.

**Verification/evidence:** Build web; exercise explicit/system modes, OS changes, reload and portal colors; verify no API dispatch from theme changes. Record task evidence and execution records under section 3.

**Execution state (2026-10-10):** DONE; owner Codex.
[Evidence](Evidence/P02/P02-S01-T004_Implement_Web_Theme_Resolution_And_Semantic_Styling.md)

### P02-S01-T005 — Implement native token and theme adaptation

- [ ] **P02-S01-T005** — Implement native token and theme adaptation.

**State:** BLOCKED; owner Codex.
**Depends on:** P02-S01-T002.  
**Read:** D21 §§17/19; D24 theme/lifecycle policy.  
**Expected files:** apps/mobile/src/ theme context and style factories.

**Steps:** Resolve the same theme intent using numeric token values and StyleSheet. Handle safe areas, status bar, supported shadows and live OS-theme changes; follow D24 preference storage policy.

**Acceptance:** Native imports no CSS/Radix; theme changes update styles/SVG without refetching or changing signals; font scaling remains enabled.

**Verification/evidence:** Run native typecheck/bundle and rendered theme interaction tests; inspect available Android runtime in both themes and record exact coverage. Record task evidence and execution records under section 3.

**Execution state (2026-10-10):** BLOCKED; owner Codex.
[Evidence](Evidence/P02/P02-S01-T005_Implement_Native_Token_And_Theme_Adaptation.md)

### P02-S01-T006 — Create safe development galleries

- [ ] **P02-S01-T006** — Create safe development galleries.

**State:** BLOCKED; owner Codex.
**Depends on:** P02-S01-T004, P02-S01-T005; P01-S03-T003, P01-S03-T004.  
**Read:** D22 §28; D28 §§5/14; D20.  
**Expected files:** apps/web/src/dev/ComponentGallery.tsx; native development gallery; guarded presentation fixtures.

**Steps:** Create explicitly synthetic state galleries and local stub callbacks. Isolate them from release navigation and production imports. Add state families incrementally as components are implemented.

**Acceptance:** Gallery cannot authenticate, fetch retailers or send messages; screenshots contain no actual catalog/secrets; release build excludes fixtures/debug controls.

**Verification/evidence:** Run fixture guards; inspect production build import graph/assets and route availability; show that gallery interaction causes no external dispatch. Record task evidence and execution records under section 3.

**Execution state (2026-10-10):** BLOCKED; owner Codex.
**Scope web:** PASS; implementation only, outstanding native/manual/browser qualification retained.
[Evidence](Evidence/P02/P02-S01-T006_Create_Safe_Development_Galleries.md)

### P02-S01-T007 — Verify token and theme gate

- [ ] **P02-S01-T007** — Verify token and theme gate.

**State:** BLOCKED; owner Codex.
**Depends on:** P02-S01-T006.  
**Read:** D21 §21; D28 §14.4.  
**Expected files:** Evidence/P02 token/theme gate; affected token/theme fixes.

**Steps:** Review documented contrast pairs, focus tokens, native scaling, reduced motion and responsive mappings. Fix defects and record untested platform rows.

**Acceptance:** Exact token and adapter obligations pass on required available targets; missing mandatory native evidence leaves the gate open.

**Verification/evidence:** Run token drift/static/build checks and focused both-theme visual review; record screenshots and runtime versions without claiming full release accessibility. Record task evidence and execution records under section 3.

**Execution state (2026-10-10):** BLOCKED; owner Codex.
**Scope web:** PASS; implementation only, outstanding native/manual/browser qualification retained.
[Evidence](Evidence/P02/P02-S01-T007_Verify_Token_And_Theme_Gate.md)

## 5. Sprint P02-S02 — Controls, forms, layout and feedback

### P02-S02-T001 — Implement action controls and safe links

- [ ] **P02-S02-T001** — Implement action controls and safe links.

**State:** BLOCKED; owner Codex.
**Depends on:** P02-S01-T007.  
**Read:** D22 §§4–7; D08 §15.  
**Expected files:** web/native components/ui/ action/link controls.

**Steps:** Implement approved variants, busy/disabled states, keyboard/native activation and meaningful labels. Delegate link validation to reviewed safe input boundaries and keep activation explicit.

**Acceptance:** Click/Enter/Space or native press produces one intent; pending state guards repeat activation; external links follow platform safety policy.

**Verification/evidence:** Interaction-test activation, long labels, focus and disabled/busy behavior on both platforms; inspect keyboard and screen-reader naming. Record task evidence and execution records under section 3.

**Execution state (2026-10-10):** BLOCKED; owner Codex.
**Scope web:** PASS; implementation only, outstanding native/manual/browser qualification retained.
[Evidence](Evidence/P02/P02-S02-T001_Implement_Action_Controls_And_Safe_Links.md)

### P02-S02-T002 — Implement responsive layout and loading primitives

- [ ] **P02-S02-T002** — Implement responsive layout and loading primitives.

**State:** BLOCKED; owner Codex.
**Depends on:** P02-S02-T001.  
**Read:** D22 §§8/16; D21 §§8–15.  
**Expected files:** web components/layout/ and feedback/; native components/ui/ and feedback/.

**Steps:** Build stack/card/section, skeleton/loading, empty/error and notice foundations. Respect safe areas, keyboard, layout constraints and reduced motion.

**Acceptance:** Errors do not become empty successes; essential actions remain reachable at 320 CSS pixels and native large text; loaders have bounded accessible announcements.

**Verification/evidence:** Render long content and all feedback states in gallery; verify reflow, keyboard visibility, scaling and reduced motion. Record task evidence and execution records under section 3.

**Execution state (2026-10-10):** BLOCKED; owner Codex.
**Scope web:** PASS; implementation only, outstanding native/manual/browser qualification retained.
[Evidence](Evidence/P02/P02-S02-T002_Implement_Responsive_Layout_And_Loading_Primitives.md)

### P02-S02-T003 — Implement accessible field and selection composition

- [ ] **P02-S02-T003** — Implement accessible field and selection composition.

**State:** BLOCKED; owner Codex.
**Depends on:** P02-S02-T001.  
**Read:** D22 §§9–10/14; D08 §§14–16.  
**Expected files:** web/native components/ui/ fields and selection controls.

**Steps:** Implement visible labels, programmatic associations, help/error messages, first-error navigation and controlled values. Preserve paste/autofill and IME composition; keep secrets in bounded feature flows.

**Acceptance:** No silent value truncation; validation links errors to fields; loading/refetch does not overwrite a dirty draft; supported selection is keyboard/touch operable.

**Verification/evidence:** Interaction-test IME/paste, error focus, invalid/server-error states, long labels and native keyboard behavior; no real credentials in fixtures. Record task evidence and execution records under section 3.

**Execution state (2026-10-11):** BLOCKED; owner Codex.
**Scope web:** PASS; implementation only, outstanding native/manual/browser qualification retained.
[Evidence](Evidence/P02/P02-S02-T003_Implement_Accessible_Field_And_Selection_Composition.md)

### P02-S02-T004 — Implement exact-money input foundation

- [ ] **P02-S02-T004** — Implement exact-money input foundation.

**State:** BLOCKED; owner Codex.
**Depends on:** P02-S02-T003; P01-S03-T001.  
**Read:** D22 §11; D16 money parsing; D26 scalar contracts.  
**Expected files:** web/native money field and client-safe local draft helper.

**Steps:** Keep editable text separate from parsed validated minor-unit values. Apply contract bounds and currency; distinguish blank, invalid and zero without floats or local pricing rules.

**Acceptance:** Decimal and boundary inputs are exact; invalid precision/negative/out-of-range values cannot become accepted amounts; errors preserve safe drafts.

**Verification/evidence:** Unit-check independent money boundary examples and input interactions including paste, partial decimal drafts and correction; run shared scalar consumer checks. Record task evidence and execution records under section 3.

**Execution state (2026-10-11):** BLOCKED; owner Codex.
**Scope web:** PASS; implementation only, outstanding native/manual/browser qualification retained.
[Evidence](Evidence/P02/P02-S02-T004_Implement_Exactmoney_Input_Foundation.md)

### P02-S02-T005 — Implement dialogs and deliberate confirmation

- [ ] **P02-S02-T005** — Implement dialogs and deliberate confirmation.

**State:** BLOCKED; owner Codex.
**Depends on:** P02-S02-T001, P02-S02-T003.  
**Read:** D22 §13; D08 §15; D24 native Back.  
**Expected files:** web/native components/ui/ dialogs, sheets and confirmations.

**Steps:** Use approved web primitives and native equivalents. Implement focus entry/containment/restoration, explicit consequences, dismissal and pending/uncertain states; native Back follows the documented flow.

**Acceptance:** Confirmation invokes one intent; dismissal cannot imply canceled server work; no focus escapes a web modal or returns to an invalid private trigger.

**Verification/evidence:** Keyboard/native interaction tests plus manual overlay checks; exercise Escape/Back, removed trigger, pending action and uncertain result. Record task evidence and execution records under section 3.

**Execution state (2026-10-11):** BLOCKED; owner Codex.
**Scope web:** PASS; implementation only, outstanding native/manual/browser qualification retained.
[Evidence](Evidence/P02/P02-S02-T005_Implement_Dialogs_And_Deliberate_Confirmation.md)

### P02-S02-T006 — Implement navigation primitives and accessible collections

- [ ] **P02-S02-T006** — Implement navigation primitives and accessible collections.

**State:** BLOCKED; owner Codex.
**Depends on:** P02-S02-T005.  
**Read:** D22 §14; D23/D24 navigation contracts.  
**Expected files:** web/native tabs, menu and pagination primitives.

**Steps:** Implement supported keyboard/read order, active state, hidden-panel exclusion and explicit pagination intents. Keep complete application routing/auth guards in later phases.

**Acceptance:** Hidden panels cannot retain focus; active labels are clear without color alone; no unsupported route, hover-only menu or unbounded collection is invented.

**Verification/evidence:** Test arrows/activation/dismissal and page intents; native touch/read-order review; verify callbacks carry stable IDs rather than array positions. Record task evidence and execution records under section 3.

**Execution state (2026-10-11):** BLOCKED; owner Codex.
**Scope web:** PASS; implementation only, outstanding native/manual/browser qualification retained.
[Evidence](Evidence/P02/P02-S02-T006_Implement_Navigation_Primitives_And_Accessible_Collections.md)

### P02-S02-T007 — Implement feedback, draft/conflict and scope-reset interfaces

- [ ] **P02-S02-T007** — Implement feedback, draft/conflict and scope-reset interfaces.

**State:** BLOCKED; owner Codex.
**Depends on:** P02-S02-T002, P02-S02-T003, P02-S02-T005; P01-S03-T001.  
**Read:** D07 §§9–12/15; D22 §§3/8/26.  
**Expected files:** feedback components; injected owner-generation boundary; synthetic form controller.

**Steps:** Build safe error, conflict and uncertain-write presentations with injected callbacks. Clear forms, overlays, notices and queued callbacks when the owner generation changes; use fake generations for P02 checks.

**Acceptance:** Late A responses cannot repopulate B or a new generation of A; dirty safe drafts survive ordinary failure; uncertainty never offers an unconditional resend.

**Verification/evidence:** Race-test delayed callback after owner change, pending modal and toast cleanup, refetch/conflict preservation and lost-response presentation; actual auth integration remains P03. Record task evidence and execution records under section 3.

**Execution state (2026-10-11):** BLOCKED; owner Codex.
**Scope web:** PASS; implementation only, outstanding native/manual/browser qualification retained.
[Evidence](Evidence/P02/P02-S02-T007_Implement_Feedback_Draftconflict_And_Scopereset_Interfaces.md)

### P02-S02-T008 — Verify primitive accessibility and interaction gate

- [ ] **P02-S02-T008** — Verify primitive accessibility and interaction gate.

**State:** BLOCKED; owner Codex.
**Depends on:** P02-S02-T004, P02-S02-T006, P02-S02-T007.  
**Read:** D22 §29; D28 §14.4.  
**Expected files:** Evidence/P02 primitive gate; affected component fixes.

**Steps:** Exercise implemented control matrix in both themes and platforms. Review focus, names, error summaries, non-color cues, reduced motion, scaling and reflow; fix defects.

**Acceptance:** Required component behavior passes; automated accessibility output alone cannot substitute for focus and assistive-technology review.

**Verification/evidence:** Run focused web/native interaction tests, axe where configured, keyboard and available TalkBack/screen-reader review; identify uncovered platforms explicitly. Record task evidence and execution records under section 3.

**Execution state (2026-10-21):** BLOCKED; owner Codex.
**Scope web:** PASS; implementation only, outstanding native/manual/browser qualification retained.
[Evidence](Evidence/P02/P02-S02-T008_Verify_Primitive_Accessibility_And_Interaction_Gate.md)

## 6. Sprint P02-S03 — Domain presentation and history foundations

### P02-S03-T001 — Implement typed status and observation-time displays

- [ ] **P02-S03-T001** — Implement typed status and observation-time displays.

**State:** BLOCKED; owner Codex.
**Depends on:** P02-S02-T008; P01-S03-T001.  
**Read:** D22 §§12/17/23; D08 §§11–12; D16 freshness.  
**Expected files:** web/native status, observation-time and evidence components.

**Steps:** Map validated presentation states exhaustively. Keep tracking, permission, quality, availability and delivery dimensions distinct. Render absolute observation time and optional relative time from an injected clock.

**Acceptance:** Failed/latest check does not refresh observation age; held/unsupported/stale differ; provider accepted never means user read; unknown timestamps are labeled.

**Verification/evidence:** Fixture-test each state and missing timestamp plus time boundary; assert exhaustive mapping and safe unknown-value handling without invented wire enums. Record task evidence and execution records under section 3.

**Execution state (2026-10-21):** BLOCKED; owner Codex.
**Scope web:** PASS; implementation only, outstanding native/manual/browser qualification retained.
[Evidence](Evidence/P02/P02-S03-T001_Implement_Typed_Status_And_Observationtime_Displays.md)

### P02-S03-T002 — Implement exact price and signal presentation

- [ ] **P02-S03-T002** — Implement exact price and signal presentation.

**State:** BLOCKED; owner Codex.
**Depends on:** P02-S03-T001.  
**Read:** D22 §§17–18; D16; D17; D26 price/history DTOs.  
**Expected files:** web/native PriceDisplay, PriceEvidence and BuyingSignalPanel; pure adapters.

**Steps:** Render exact validated amounts, currency, basis, fees, conditional offers, source and signal readiness. Consume backend evidence; never compute authoritative eligibility/ranking/baselines locally.

**Acceptance:** Unknown fee is not zero; public price is not checkout guarantee; held/stale values cannot appear current; insufficient evidence does not become a buying recommendation.

**Verification/evidence:** Unit/component checks for null/zero/large money, fee/basis combinations, older quote with later failed/stock check and insufficient history; compare displayed facts across platforms. Record task evidence and execution records under section 3.

**Execution state (2026-10-24):** BLOCKED; owner Codex.
**Scope web:** PASS; implementation only, outstanding native/manual/browser qualification retained.
[Evidence](Evidence/P02/P02-S03-T002_Implement_Exact_Price_And_Signal_Presentation.md)

### P02-S03-T003 — Implement bounded history controls and renderer models

- [ ] **P02-S03-T003** — Implement bounded history controls and renderer models.

**State:** BLOCKED; owner Codex.
**Depends on:** P02-S03-T002.  
**Read:** D22 §21; D17 history bounds; D21 §16; D26 history.  
**Expected files:** web/native components/charts/ contracts and controls.

**Steps:** Define bounded validated render models using stable target identity, retained range, aggregation/coverage and gaps. Preserve eight-slot series identity and selection rules. Define callbacks for backend reads without fetching in primitives.

**Acceptance:** Different variants/bases/currencies never merge; no hidden series slicing; item/owner switch clears selection; ordinary refresh retains still-valid selection.

**Verification/evidence:** Test bounded fixtures, excessive/invalid series rejection, same-price series, range changes and scope reset; no domain calculations or provider requests occur. Record task evidence and execution records under section 3.

**Execution state (2026-10-24):** BLOCKED; owner Codex.
**Scope web:** PASS; implementation only, outstanding native/manual/browser qualification retained.
[Evidence](Evidence/P02/P02-S03-T003_Implement_Bounded_History_Controls_And_Renderer_Models.md)

### P02-S03-T004 — Implement web chart and accessible data alternative

- [ ] **P02-S03-T004** — Implement web chart and accessible data alternative.

**State:** BLOCKED; owner Codex.
**Depends on:** P02-S03-T003.  
**Read:** D22 §21; D17 chart semantics; D28 §14.  
**Expected files:** apps/web/src/components/charts/ Recharts wrapper and HistoryDataView.

**Steps:** Render validated series using documented colors/patterns/markers, visible scale/range and aggregation labels. Preserve gaps; support keyboard selection, safe tooltip and bounded data/text alternative.

**Acceptance:** No smoothing/backfill or gap bridging; hover is optional; coincident prices are distinguishable; loading/error never shows another item's tooltip.

**Verification/evidence:** Interaction and visual checks with no data, gaps, aggregation, eight series, coincident values and keyboard-only use; verify bounded data alternative and production web build. Record task evidence and execution records under section 3.

**Execution state (2026-10-24):** BLOCKED; owner Codex.
**Scope web:** PASS; implementation only, outstanding native/manual/browser qualification retained.
[Evidence](Evidence/P02/P02-S03-T004_Implement_Web_Chart_And_Accessible_Data_Alternative.md)

### P02-S03-T005 — Implement native chart and accessible data alternative

- [ ] **P02-S03-T005** — Implement native chart and accessible data alternative.

**State:** NOT STARTED; owner unassigned.  
**Depends on:** P02-S03-T003.  
**Read:** D22 §21; D21 §19; D24 accessibility; D28 §14.  
**Expected files:** apps/mobile/src/components/charts/ SVG renderer and data/detail view.

**Steps:** Implement native SVG plotting with the same backend facts and stable series semantics. Provide touch selection, accessible summary/detail and large-text controls; keep rendering coordinates separate from exact reported values.

**Acceptance:** Native chart preserves gaps/coverage and provides non-visual access; no Recharts/DOM dependency; theme/rotation cannot change statistical meaning.

**Verification/evidence:** Run native renderer/controller tests and bundle; review available Android touch, TalkBack, large-text and orientation behavior using synthetic data. Record task evidence and execution records under section 3.

### P02-S03-T006 — Verify integrated component and production-boundary gate

- [ ] **P02-S03-T006** — Verify integrated component and production-boundary gate.

**State:** BLOCKED; owner Codex.
**Depends on:** P02-S03-T004, P02-S03-T005.  
**Read:** D21 §21; D22 §§28–29; D28 §14; D20.  
**Expected files:** Evidence/P02 integrated gate; gallery state coverage and defect fixes.

**Steps:** Run supported token/primitive/domain/chart checks and targeted platform builds. Review galleries against required state families; verify private scope cleanup, no external effects and production exclusion.

**Acceptance:** All phase-required checks pass and limitations are explicit; build success is not signed device acceptance, live tracking or full WCAG certification.

**Verification/evidence:** Run applicable scripts from section 7; record exact versions, test paths, outcomes and redacted screenshots; required missing browser/native evidence leaves task open. Record task evidence and execution records under section 3.

**Execution state (2026-10-24):** BLOCKED; owner Codex.
**Scope web:** PASS; implementation only, outstanding native/manual/browser qualification retained.
[Evidence](Evidence/P02/P02-S03-T006_Verify_Integrated_Component_And_Productionboundary_Gate.md)

### P02-S03-T007 — Reconcile traceability and hand off design foundations

- [ ] **P02-S03-T007** — Reconcile traceability and hand off design foundations.

**State:** BLOCKED; owner Codex.
**Depends on:** P02-S03-T006 and all other 20 P02 tasks accepted.  
**Read:** protocol; D32; master §6.3; D22 §30.  
**Expected files:** phase records; PROGRESS/HANDOFF; D32 bindings; Evidence/P02 closeout.

**Steps:** Review every checkbox/evidence pair and actual component inventory. Bind delivered foundations to requirement rows, record later feature integrations and outstanding release/platform gates; supply usage and next ready tasks.

**Acceptance:** Counts agree; no mandatory check is failed/NOT RUN; P03/P04/P08/P10/P11 receive usable interfaces and explicit integration obligations; no full product requirement is closed solely from presentation fixtures.

**Verification/evidence:** Audit 22 task statuses, evidence paths and D32 mappings; confirm 22/22 only if accepted; otherwise keep closeout and phase open with named blockers. Record task evidence and execution records under section 3.

**Execution state (2026-10-24):** BLOCKED; owner Codex.
**Scope web:** PASS; implementation only, outstanding native/manual/browser qualification retained.
[Evidence](Evidence/P02/P02-S03-T007_Reconcile_Traceability_And_Hand_Off_Design_Foundations.md)

## 7. Required verification interfaces

Use P01's actual command wiring and package selectors after inspecting the repository. The following are required behaviors, not claims of existing scripts. If an interface is missing, add a meaningful script in the owning task and document it; never use an empty-success alias. Commands target local synthetic environments, with no production credentials or live sends.

| Interface | Required scope | Owning task |
|---|---|---|
| `pnpm tokens:generate` | Deterministic canonical-record CSS generation | P02-S01-T003 |
| `pnpm tokens:check` | Alias/name validation, token completeness and generated drift | P02-S01-T003 |
| P01 lint/typecheck/boundary checks | Changed token, platform component and adapter code; no server/DOM contamination | Each applicable task |
| P01 unit/component test commands | Exact display, interaction, form, scope-race and bounded chart cases | Each applicable task |
| P01 web build | Production resolution, theme CSS and exclusion of gallery/fakes | P02-S01-T006; P02-S03-T006 |
| P01 native bundle/check interface | Metro/native imports and actual rendered component checks | P02-S01-T005; P02-S03-T005–T006 |
| Available browser/Android manual checks | Keyboard, focus, contrast, scaling, reduced motion, accessible history and screen-reader behavior | Sprint gates |

Browser engine tests follow D23/D28; device cases follow D24/D28. Record exact browser/runtime/OS, assistive technology, viewport/text settings and limitations. A WebKit engine run is not real Safari testing. Missing Apple resources do not imply iOS completion or require buying equipment; record conditional platform coverage separately. Android component runtime evidence cannot replace P11's signed physical-release test.

## 8. Requirements, integration and evidence boundaries

| Requirement/acceptance area | P02 contribution | Later completion obligation |
|---|---|---|
| FR-CLIENT-001–006 | Consistent platform controls, exact views and data alternatives | Complete web/native workflows and cross-client evidence in P10/P11/P12 |
| NFR-004/006/007/009/014/015 | Applicable D22 token/component accessibility, privacy and platform obligations | Bind each exact D02/D32 definition to actual checks; system/release portions remain open |
| AS-003/AS-006 | Honest amounts, basis and observed-time component assertions | Integrated normalization/history/API evidence |
| Owner isolation | Scope reset for forms, portals, feedback and charts using synthetic generations | Actual auth/cache/session integration in P03 and later clients |
| History and buying signals | Bounded rendering, gaps and explicit readiness | Backend history, coverage and authoritative calculations in P08 |
| Delivery and Telegram | Correct outcome labels and callback boundaries | Real account/linking/rule/delivery workflows in P09 |

Read actual D32 rows before binding tasks; these are contribution mappings, not a new definition of requirement IDs. Link concrete tests and evidence at implementation time, retaining all broader obligations. Domain presentation fixtures demonstrate rendering only. No retailer approval, SMTP success, Telegram receipt, signed APK, recovery proof or deployment gate can close here.

All evidence is synthetic or redacted. Do not include actual passwords, codes, linking challenges, chat IDs, access tokens, private catalogs or sensitive network output. Persist only the allowed presentation preference under D23/D24; no private cache or draft is stored for offline replay. Import, render, theme, mount, focus and gallery interactions cannot send notifications or perform store collection.

## 9. Exit, initial progress and downstream handoff

The phase is DONE only after all 22 tasks and applicable mandatory checks pass, required browser/native component evidence is available, and progress/traceability records agree. An unavailable check remains open with its target and next action. Reuse valid passing evidence; rerun affected checks after fixes.

| Initial record | Value |
|---|---|
| P02 status | NOT STARTED |
| P02-S01 | 0/7 accepted (authoring snapshot only) |
| P02-S02 | 0/8 accepted |
| P02-S03 | 0/7 accepted |
| Total | 0/22 accepted |
| Active task | None |
| Implementation/browser/native checks | NOT RUN |
| Next execution task | P02-S01-T001 after entry prerequisites |

Handoff supplies token exports/generation instructions, platform component paths and usage, controlled-state/callback contracts, documented state matrix, theme persistence boundaries, actual evidence and open platform coverage. P03 wires real account generation and auth fields; P04 composes catalog/link flows; P08 connects history/signals; P09 composes rule/delivery/destination flows; P10/P11 complete routes and platform journeys. Implement those features in their owning phases rather than stretching a synthetic gallery into a product.

The original authoring snapshot established no execution progress. Subsequent accepted task evidence and synchronized execution records above describe actual implementation; remaining tasks and runtime gates retain their stated prerequisites.

## Website-first execution notes — 2026-10-10

The user explicitly assigned [website-first execution](WEB_FIRST_EXECUTION_PLAN.md) on 2026-10-10. Execute ready web/backend scopes across P02–P10 and applicable P12/P13 preparation, with interactive synthetic preview, no emulator and no external effects. Preserve all 423 original tasks and complete acceptance. Approved scoped predecessor evidence can unblock only its consuming scope; native/live/operations/browser obligations remain open. Verified implementation milestones may merge locally with --no-ff while the full phase stays open. Full D23 real-browser/manual qualification remains required. This later direction supersedes earlier instructions that unrelated native checks block all web implementation.


## Web implementation integration — 2026-10-24

The approved website-only milestone was verified and locally merged with --no-ff as 8b328da77105acfe2c3c26994c64eb01017912d0 from source 5fcc38c7cd115a999fb4a7c4f7cf966bbb3a9d3f into previous main 8bebaaf4d649b56a8682e93a6b531073f6a36d97. The trees match and the phase branch is retained. All16 selected web scopes have committed evidence; original P02 remains BLOCKED4/22 (17 BLOCKED,1 NOT STARTED). Native/full-browser/manual and live obligations remain open. This is an implementation milestone, not phase completion. [Integration evidence](Evidence/P02/P02-S03-T007_Reconcile_Traceability_And_Hand_Off_Design_Foundations.md). Next assigned phase: P03-S01-T001 on phase/03-authentication-and-app-shell from updated main.
