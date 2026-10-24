# P02-S03-T006 — Verify integrated component and production-boundary gate

Scope: web implementation; owner/date Codex, 2026-10-24. Reviewed parent: 379999dd7a5767b27dbf9ff563cba032b67950ae. Task/Scope trailers bind the committed implementation.

## Implemented web gate

PASS applies only to the website implementation scope. The exact committed predecessor scopes in EXECUTION_SCOPES satisfy this consumer; P02-S03-T005 native SVG and the original complete-phase obligations remain open. Added P02-components to verify:web and the explicit verify:design-system --scope web entry. The default/full design-system command returns non-success with the missing native/browser/manual obligations instead of claiming qualification.

The gate requires all implemented web component predecessors and runs tokens:check, check:static, test:unit, build:gallery:web, build:web, test:components:web, test:web-e2e and verify:boundaries serially. Its deliberate component-runner failure must return nonzero for the expected assertion. Unsupported milestones remain refusals. Static/build commands do not migrate/seed or contact providers. New gallery graph checks permit only owned development fixtures and reject server/API/worker, Node externals, credentials/private artifacts, P00 transport controls and test-support. Production checks retain stricter gallery/fixture exclusion. Negative tests include traversal and Windows path forms plus empty discovery.

The [web state inventory](P02-S03-T006_Web_State_Coverage.md) maps implemented controls, layouts, forms, money, dialogs, navigation, safe errors, scope resets, status/time, exact prices/signals and bounded history/chart alternatives to actual tests. It distinguishes future account/catalog/comparison/rule/destination flows from reusable presentations. D21/D22 now identify their NOT RUN matrices as authoring baselines and point to current execution evidence. The root readiness guide reports40/423 original accepted tasks rather than its stale36/423 foundation snapshot. No domain endpoint, migration, live transport, production fake provider or new state manager is introduced.

## Environment and procedures

Windows11 Home Single Language10.0.26300,64-bit, actual OS inventory on2026-10-24. Project Node24.21.0/pnpm12.10.1/TypeScript6.0.3 and runtime pins retained. Recharts3.10.1/react-is19.2.3 and the exact-version declaration patch are unchanged from379999d; prior frozen-install and negative type-probe results remain valid. Builds, test files and browser targets run serially, with one browser worker and zero retries. RAM preflights were repeated before each expensive target; available memory varied, with no emulator, global configuration changes, user-process termination or cloud tunnel.

Actual aggregate command: project-pinned launcher `run verify:design-system --scope web` from D:/price-traker, equivalent to the documented scripts/pnpm.ps1 interface. Separate installed-channel runs select FOUNDATION_WEB_BROWSER=chrome/msedge; WebKit uses webkit. Each flag is scoped to its test process and cleared afterward. Servers use run-owned loopback origins, refuse occupied ports and are stopped by the runner. API/provider and foreign-origin requests are denied in component scenarios.

## Browser and accessibility coverage

[Detailed coverage](P02-S03-T006_Browser_Coverage.md): installed Chrome155.0.8059.86 and Edge155.0.4283.62 each passed the complete65-case gallery suite. WebKit27.2 passed the complete64-case suite, then all13 affected chart cases after adding inert-markup coverage. The52 remaining cases are unchanged, so valid results are reused for65 distinct cases. These are separately attributable installed-browser and engine results; no current/previous stable qualification is inferred.

The initial WebKit runs found two test-oracle issues: CanvasText was hard-coded black despite dark-mode white, and slot text was captured before hydration. Corrected the oracle to probe the independent system color and wait for eight required entries before capturing state. Original assertions, application semantics and deadlines were preserved. Subsequent affected/complete runs passed. No failure is hidden as a successful test.

The gallery now exercises hostile source/variant markup as literal escaped text, with no created img/script/iframe/foreignObject/event attributes or dispatch. All open-chart behaviors retain exact money/time, gap separation, stable eight-series slots, no fabricated aggregate/carry point, no stale context detail and usable data after lazy-renderer failure. Automated axe scans of both themes and default/dialog/confirmation/menu/error/open-chart states have no disabled rules; inconclusive findings remain manual obligations. The reviewed T004 captures are reused for unchanged rendering. The [manual procedure](P02-S02-T008_Manual_Web_Review_Procedure.md) now includes status/time, price and chart alternatives but remains NOT RUN, as the user requested.

Firefox's earlier spawn UNKNOWN condition is unchanged and was not repeatedly retried. Firefox/ESR, real macOS Safari/VoiceOver, phone browsers, exact current/previous version rows and Windows Narrator remain open. Native component/chart/runtime/TalkBack and physical signed-app checks remain separate. No automated scan or screenshot substitutes for them.

## Acceptance boundary and continuation

Original accepted counts remain P02 4/22 and project40/423. Scope PASS enables only the explicitly approved web handoff and consuming web/backend work. Full P02, full website qualification and all live/release gates remain open. P01 real PostgreSQL/queue/outbox, native foundation Jest/Metro and immutable P00 guard evidence are reused only for unchanged implementations; this task adds no database or native runtime claim. Target-host performance/capacity and complete feature journeys remain later obligations. No provider message, real source request, deployment, publication, remote Git action or emulator occurred.

Final aggregate and staged-record results are appended after actual execution. Next: commit this scope, execute P02-S03-T007 web handoff, review/integrate the local web-foundation milestone while keeping P02 open, then enter the assigned P03 baseline from updated local main.

## Final attributable results

Aggregate log window2026-10-24T09:01:37Z–09:08:19Z (actual run log creation/final-write timestamps). PASS: token generation/drift, full formatting/ESLint/strict workspace type checks,19 unit files/136 tests, gallery/production builds, actual813-module gallery graph security and125-module production exclusion, Chromium156.0.8078.4 gallery65/65 and production5/5, native retained graph1359 modules and emitted-import boundaries. The deliberate component sentinel failed for its expected assertion, and the aggregate command verified that nonzero propagation before reporting P02-components implementation PASS. No required implementation check was skipped or weakened. Default/full verification separately returned exit2 for pending qualification.

Node emitted its shell-argument deprecation advisory from the pre-existing gate launcher; dispatched command names/arguments are fixed internal lists, not user data. Vite's development-gallery uncompressed chunk advisory remains; no limit was raised and the renderer remains lazy. Neither advisory is represented as an application failure or hidden skipped check. Staged verify:records and whitespace/diff checks must pass before the scope commit. Original native/full-browser/manual and release acceptance remain open.


Overall task: BLOCKED; native implementation/runtime and/or full browser/manual qualification remain pending. This scoped PASS earns no original task acceptance and enables only the explicitly listed downstream web scope. No live provider, emulator or deployment effect occurred.
