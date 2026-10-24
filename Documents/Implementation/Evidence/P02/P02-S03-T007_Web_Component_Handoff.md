# P02-S03-T007 — Reusable web component handoff

Date: 2026-10-24. Website implementation only; full P02 and website qualification remain OPEN. Keep separate native implementations. No new shared UI package, endpoint or state manager was added.

| Use | Maintained entry | Controller obligations |
|---|---|---|
| Canonical values/CSS | [design-token exports](../../../../packages/design-tokens/src/index.ts), `@price-tracker/design-tokens/web.css` | D21 owns values; regenerate explicitly with tokens:generate; tokens:check is read-only |
| Appearance | [ThemeProvider](../../../../apps/web/src/theme/ThemeProvider.tsx), [store](../../../../apps/web/src/theme/store.ts) | Light/Dark/System, guarded preference storage and external first-paint initialization; no theme-triggered data calls |
| Actions/links | [ActionButton](../../../../apps/web/src/components/ui/ActionButton.tsx), [IconButton](../../../../apps/web/src/components/ui/IconButton.tsx), [AppLink](../../../../apps/web/src/components/ui/AppLink.tsx) | One intent, busy/disabled state; submit belongs to the form. Navigation requires a validated destination, never an arbitrary redirect |
| Layout/feedback | [ScreenFrame](../../../../apps/web/src/components/layout/ScreenFrame.tsx), [Surface](../../../../apps/web/src/components/layout/Surface.tsx), [Stack](../../../../apps/web/src/components/layout/Stack.tsx), [feedback](../../../../apps/web/src/components/feedback/Feedback.tsx) | Supply actual loading/empty/error/notice meaning; Toast has deliberate dismissal |
| Fields/forms | [Fields](../../../../apps/web/src/components/ui/Fields.tsx), [HookFormFields](../../../../apps/web/src/components/ui/HookFormFields.tsx) | Keep drafts controlled, associate labels/help/errors, forward focus and own submission/error summary; do not register an RHF field twice |
| INR input | [MoneyInput](../../../../apps/web/src/components/ui/MoneyInput.tsx), [portable helper](../../../../packages/contracts/src/money.ts) via contracts root export | Preserve rawText/onRawTextChange; parse on deliberate commit with parseInrDraft. Blank/incomplete/invalid/valid are separate. Features enforce their own positive-target policy |
| Modal/confirmation | [Dialog/ConfirmDialog](../../../../apps/web/src/components/ui/Dialog.tsx) | Supply fallback focus, meaningful initial focus and operation state. Use canRestoreFocus=lease.isCurrent. Dismissal does not cancel submitted work |
| Navigation | [Tabs/ActionMenu/PaginationControls](../../../../apps/web/src/components/ui/Navigation.tsx) | Controlled stable IDs, manual tab activation, explicit action/cursor intent. No invented total or application router |
| Conflict/uncertainty | [WriteFeedback](../../../../apps/web/src/components/feedback/WriteFeedback.tsx) | Preserve safe drafts; deliberate conflict review; use contract-specific reconciliation for uncertain writes, no automatic resend |
| Private presentation | [generation controller](../../../../apps/web/src/scope/generation.ts), [OwnerGenerationBoundary](../../../../apps/web/src/scope/OwnerGenerationBoundary.tsx) | Auth owns monotonic generations and cache disposal. Replace before new work; guard each final asynchronous continuation, including same-owner replacement |
| Status/time | [Status](../../../../apps/web/src/components/presentation/Status.tsx) and local models | Keep tracking/access/quality/availability/freshness/delivery separate. Relative time needs an injected reference; never make an attempted check a new observation |
| Prices/signals | [Price](../../../../apps/web/src/components/presentation/Price.tsx) and local price model | Supply validated authoritative facts/readiness. Exact minor strings, null fees, original basis/conditions/source/time; no client ranking, eligibility or baseline |
| History intent | [HistoryControls](../../../../apps/web/src/components/charts/HistoryControls.tsx), [models](../../../../apps/web/src/components/charts/history-model.ts) | Authorized feature adapter supplies scopes. Bound8series/366days/500raw/1000bins. Caller owns drafts and displayed-scope pagination |
| History plot/data | [PriceHistoryChart](../../../../apps/web/src/components/charts/PriceHistoryChart.tsx), [HistoryDataView](../../../../apps/web/src/components/charts/HistoryDataView.tsx) | Tag replies at dispatch with generation; provide independent expected item/revision/context, controlled selection and read intents. Keep gaps/carry/extrema original; no hover requirement or fabricated points |

For asynchronous installation, capture the lease before the read and guard the continuation after awaiting:

```ts
const lease = controller.capture();
const reply = await read({ signal: lease.signal }); // injected, feature-owned read
lease.guard(install)(reply);
```

Guarding only the initial call of an async function is insufficient. Give an item/view change its own epoch/context too; an owner lease alone cannot reject an old response for the same owner/item after a round trip. Keep callbacks context-bound and resolve selections from current facts. No guard authenticates an owner or proves server cancellation.

Production entries must not import `apps/web/src/dev/`, galleries, fixtures, fake transports or test-support. Gallery previews are deliberately synthetic, with inert callbacks. Use build:gallery:web and test:components:web for examples; build:web checks production exclusion. `verify:design-system --scope web`/`verify:web --milestone P02-components` run the implemented web gate; default/full design-system verification remains non-success while mandatory qualification is missing.

## Owning integrations still required

- P03: actual auth/coordinator, fields, proof expiry, secure transport, multi-tab/cookie races and private cache disposal. Reconcile the already selected session cap and lock order before dependent implementation.
- P04/P07: owned catalog/intent/link forms, review/matching, comparison rows and validated external destinations. Presentation does not approve a retailer.
- P08: owner-authorized history DTO adapters, actual backend coverage/baseline formulas, query/cursor orchestration, corrections/rights invalidation and chart context.
- P09: real rule/activity/destination composition, action proof and delivery semantics. Provider acceptance is distinct from receipt; uncertain sends are not retried automatically.
- P10: route tree, query admission/invalidation, browser lifecycle, drafts/conflicts, central scope coordination and complete local-backend website journeys.
- P11: native controls/SVG chart and physical signed parity. No emulator is requested now.
- P12/P13: complete browser/manual qualification, capacity/security/recovery evidence and target-specific deployment preparation. No deployment or live effect is authorized here.

Use the [state inventory](P02-S03-T006_Web_State_Coverage.md), [actual browser matrix](P02-S03-T006_Browser_Coverage.md) and pending [manual procedure](P02-S02-T008_Manual_Web_Review_Procedure.md). Full D23 coverage and human review remain mandatory. Original P02 acceptance is4/22 and project40/423; scoped contributions and this guide earn no extra tasks.
