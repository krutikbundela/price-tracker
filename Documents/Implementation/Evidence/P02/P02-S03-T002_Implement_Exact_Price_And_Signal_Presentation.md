# P02-S03-T002 — Implement exact price and signal presentation

Scope: web implementation; owner/date Codex, 2026-10-24. Reviewed parent: a8d5a3065789e64773700be15b3d9a318af302fe. Task/Scope trailers bind the committed implementation.

## Implemented web scope

Added local bounded PriceDisplay, PriceEvidence and BuyingSignalPanel models/components. These are presentation interfaces, not endpoint schemas. Models reuse the existing portable scalars, exact INR formatter and D26 basis/state meanings; no endpoint, migration, source adapter, ranking, monetary sum or statistical calculation was added.

PriceDisplay distinguishes backend-current, last-known and unavailable states and preserves the backend response timestamp separately. A claimed current snapshot must be internally consistent with its supplied original times/expiry, quality and availability; expiry equality is refused. The browser does not select current facts, extend freshness or calculate the collection-age formula. Generic exact zero is displayable as a noncurrent fixture; it does not enable the disabled free-product profile. PriceEvidence retains original priced, source-quote, latest-attempt and availability-observation times, so a later failure/stock check cannot renew the old price.

Unknown, known-zero and not-applicable fees remain distinct. Unknown fees produce no total or zero assumption. Known total basis uses the backend-provided exact total without summing available components. Conditional offers retain eligibility, conditions, unknown expiry and stacking information, without being applied to the unconditional amount. MRP remains an attributed reference, not a savings/baseline claim. Revoked/invalidated presentation removes rendered price facts.

BuyingSignalPanel preserves the backend result/readiness, exact current/baseline values, threshold and formula version, requested/effective windows, support counts and limitations. It does not calculate a median, coverage qualification, percentage comparison or recommendation. A nonready baseline is not displayed as a measured amount. Missing/contradictory ready-result evidence and revoked permission produce unavailable presentation. Synthetic fixtures are hand-authored, use a disclosed frozen January 2026 response time, and remain behind the development-only gallery entry.

## Related shared-scalar correction

The new malformed-money tests exposed `Minor.safeParse('1.00')` / exponent inputs throwing during BigInt refinement after a continuable Zod regex failure. Fixed UInt/Minor/Revision rejection guards and added direct regression tests: canonical syntax, absolute end-of-input and bounded digit length are established before BigInt conversion. Existing scalar types, numeric ranges, accepted canonical values and API shapes are unchanged. This small shared correction is owned by this task because the new price renderer must safely reject these inputs; it is not a historical P01 task completion claim. D26 records the implementation finding.

## Verification

Project-scoped Node 24.21.0 / pnpm 12.10.1, React 19.2.3, Zod 4.6.5, TypeScript 6.0.3, Vitest 5.0.3 and Playwright 1.64.0. No dependency or lockfile changes. All following checks ran serially, on 2026-10-24, with one browser worker and zero retries.

- `check:static` PASS: complete formatting, ESLint, strict workspace/native-compatible TypeScript, positive/negative dependency boundaries and inert emitted imports.
- Full `test:unit` PASS: 17 files / 102 tests after the numeric guard fix. Final web-only refusal/readability changes then passed the affected price/contracts suites again: 2 files / 45 tests, including 34 final price cases and 11 contract cases. Unaffected prior cases remain valid; no claim that a second entire suite ran is made.
- `test:mobile` PASS: 3 Jest suites / 8 tests, without emulator/device. This checks compatibility, not native price UI parity.
- Actual gallery and production builds PASS, including token drift and production graph/asset exclusion. Final web/root TypeScript and focused lint PASS again after the web-only changes.
- Complete Chromium gallery 45/45 PASS and production shell 5/5 PASS. After final priced-evidence refusal and readable-duration/copy changes, all 15 affected price/accessibility scenarios reran and passed. Ten axe scans include the expanded gallery, with no disabled rules/exclusions; inconclusive/manual obligations retain P02-S02-T008's limitations. Provider/API egress is denied under enforcing CSP.
- Exact zero/maximum/null/overflow inputs, fee-state contradictions, conditional amounts, older quote/failure/stock times, expiry equality, revoked display, unknown quality, insufficient readiness, missing coverage and invalid models are covered. Calculation evidence opens/closes through the normal summary control and preserves raw counts. Duration display uses exact integer unit decomposition, not a readiness/statistical calculation.
- Final boundaries from the full run PASS: 125 web / 1359 native sources. No database test rerun was required: this task adds no persistence or server composition, and accepted foundation database evidence remains unchanged.

Visual review led to clearer duration labels and an expandable Calculation evidence section instead of raw millisecond counts in the primary flow. Codex inspected the actual 320px captures: [Price light](P02-S03-T002_Price_Light_320.png), [Price dark](P02-S03-T002_Price_Dark_320.png), [Signal light](P02-S03-T002_Signal_Light_320.png), [Signal dark](P02-S03-T002_Signal_Dark_320.png). Exact amounts, dates and long qualifiers wrap without horizontal clipping. Artifact inspection is not a manual screen-reader review. Staged verify:records and git diff --cached --check PASS before the task commit; original counts remain 40/423 and P02 4/22.

Native price/evidence/signal presentation and cross-platform UI parity, full D23 real-browser/version/device qualification and manual accessibility remain open. Prior P02-S02-T008 browser evidence is reused only for unchanged primitive behavior; new price scenarios require their own recorded browser coverage. No real price, history, retailer entitlement, message receipt, account integration or device acceptance is established by the synthetic gallery. No emulator, paid service, provider call, deployment or remote Git action occurred.


Overall task: BLOCKED; native implementation/runtime and/or full browser/manual qualification remain pending. This scoped PASS earns no original task acceptance and enables only the explicitly listed downstream web scope. No live provider, emulator or deployment effect occurred.
