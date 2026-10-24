# 22 — Component Documentation

## Personal Price Tracker

| Field | Value |
|---|---|
| Version | 1.0.0 |
| Date | 2026-10-02 |
| Status | Component contracts; scoped web implementation underway in P02; complete browser/device acceptance remains open |
| Intended location | `Documents/22_Component_Documentation.md` |
| Web | React; semantic HTML and approved Radix primitives; Tailwind semantic tokens; Recharts |
| Mobile | React Native controls and StyleSheet; native navigation/modal behavior; react-native-svg |
| Visual authority | `21_Design_Tokens.md` |
| Contract authority | Domain documents 13–20; exact wire schemas in document 26 |

## 1. Purpose and authority

Specify reusable controls and feature components so implementation agents can build a consistent private catalog, price comparison, history, alerts, authentication and settings experience. Each component must make successful, pending, empty, failed and uncertain conditions understandable without inventing store data or backend behavior.

Read [AGENTS.md](../AGENTS.md), [README.md](README.md), [requirements](02_Features_and_Requirements.md), [structure](04_Project_Structure.md), [state architecture](07_State_Management_Architecture.md), [UI/UX guidelines](08_UI_UX_Guidelines.md), and [design tokens](21_Design_Tokens.md). Attached Saar documents are examples from another project; their features and completion records do not apply.

This document owns component responsibilities, proposed presentation props, composition, interaction, accessibility and acceptance. Document 21 owns literal visual values. Documents 23/24 own routes, screens, supported browsers/devices and platform integration. Documents 25/26 own persisted fields, wire schemas, endpoints, revisions and errors. References to later documents do not establish that they exist.

Prop names below are local presentation contracts for future implementation, not API field names. Map actual validated DTOs into them in feature adapters after document 26 exists. Do not create missing endpoints or duplicate server enums to make a UI demonstration compile. No component or application implementation is claimed by this file.

| Component concern | Authoritative behavior |
|---|---|
| Item identity and matching | [13_Product_Catalog_and_Variant_Matching.md](13_Product_Catalog_and_Variant_Matching.md) |
| Source access and collection | [14_Price_Collection_and_Store_Adapter_Spec.md](14_Price_Collection_and_Store_Adapter_Spec.md), [15_Scheduling_Queues_and_Retry_Policy.md](15_Scheduling_Queues_and_Retry_Policy.md) |
| Price basis and freshness | [16_Price_Normalization_and_Data_Quality.md](16_Price_Normalization_and_Data_Quality.md) |
| Charts, baseline and dashboard candidate | [17_Price_History_and_Buying_Signals.md](17_Price_History_and_Buying_Signals.md) |
| Rule candidate, episodes, quiet hours and delivery | [18_Alert_Rules_and_Notification_Delivery.md](18_Alert_Rules_and_Notification_Delivery.md) |
| Proof, sessions, reauthentication and deletion | [19_Authentication_and_Account_Management.md](19_Authentication_and_Account_Management.md) |
| Private rendering, assets, URL and secret boundaries | [20_Security_Privacy_and_User_Isolation.md](20_Security_Privacy_and_User_Isolation.md) |

## 2. Ownership and source placement

| Component family | Web placement under `apps/web/src/` | Native placement under `apps/mobile/src/` |
|---|---|---|
| Basic controls | `components/ui/` | `components/ui/` |
| Loading, notices, errors, conflict feedback | `components/feedback/` | `components/feedback/` |
| Web shell/navigation layout | `components/layout/`, `layouts/` | Navigation composed in route layouts; reusable native frame in `components/ui/` |
| Chart renderers and data alternatives | `components/charts/` | `components/charts/` |
| Catalog cards and product forms | `features/catalog/components/` | `features/catalog/components/` |
| Links and variant review | `features/listings/components/` | `features/listings/components/` |
| Comparison/history presentation | `features/comparison/`, `features/history/` | Equivalent feature folders |
| Rule forms and cards | `features/alert-rules/components/` | Equivalent feature folder |
| Delivery activity | `features/alert-activity/components/` | Equivalent feature folder |
| Telegram and quiet-hour settings | `features/settings/components/` | Equivalent feature folder |
| Auth and reauthentication forms | `features/auth/components/` | Equivalent feature folder |

Use PascalCase filenames such as `ActionButton.tsx`. Keep feature-specific components with their feature until established reuse justifies promotion. Screen/page files compose controls and feature hooks; basic controls import no query hooks, API client, credentials, store adapter or database code.

`packages/design-tokens/` exports values, not UI components. `packages/contracts/` exports client-safe schemas/types, not React nodes. The API client remains framework-neutral. Share domain meaning and appropriate pure adapters without adding an unapproved shared UI package, NativeWind, paid kit or second state store. Web Radix and Recharts components are not native controls.

## 3. Data and effect boundaries

Feature hooks own authorized queries, mutations, cache reconciliation and operation progress. Presentational components receive safe view models and callbacks. A callback expresses user intent; it is not proof that a mutation or external delivery succeeded.

| Component may do | Component must delegate |
|---|---|
| Render validated/formatted fields | Authorization and credential handling |
| Manage local disclosure, focus, selection and editing | Store collection, background schedules and retries |
| Emit explicit user actions | Buying-signal formulas and authoritative ranking |
| Apply theme tokens and accessible semantics | Session renewal and owner-scope reset |
| Show a server-provided failure/readiness reason | Telegram verification and delivery acceptance |
| Request a new period through a callback | API response decoding, bounds and source-use policy |

Unmount or gate the entire private UI subtree when the auth coordinator invalidates its owner generation. Outstanding callbacks must check the captured scope before updating state. A mounted modal, portal, toast, query error, dirty form or chart tooltip is private state too. Clear it on logout/account change; no transition animation may postpone clearing.

Mounting a price card, switching theme, opening a menu or rendering a delivery row must never send a message, fetch a retailer page, enable a rule or save preferences. Explicit navigation can request authorized backend reads through the feature layer. Client polling timing belongs in documents 23/24, not a component default.

## 4. Common presentation contract

Use typed named props; avoid a generic `data: any`, arbitrary HTML injection or unrestricted style strings. Web and native prop signatures may differ for platform events, accessibility and refs while preserving the same user-facing meaning.

| Common prop/concept | Rule |
|---|---|
| `id` | Stable local control/description identity, not authorization |
| `label`, `description` | Plain text or trusted application composition; never HTML from a store |
| `disabled`, `disabledReason` | Explicit capability/interaction restriction; explain important unavailable actions |
| `busy`, `busyLabel` | Current operation in progress; preserve accessible action identity |
| `value`, `onValueChange` | Controlled input contract; changing a value is not necessarily a saved server change |
| `tone` | Presentation family from document 21, not a domain enum |
| `onActivate`, `onRequestClose` | Intent callback supplied by the owning controller |
| Focus ref | Platform control ref for validation/navigation; no cross-platform DOM assumption |
| Test locator | Stable nonsensitive identifier; no email, product title, token or secret embedded |

Core controls are controlled by their owner when integrated into a form. Do not mix controlled and uncontrolled modes after mount. Local disclosure such as password visibility may remain local. Forward focus to the actual input/action rather than a decorative wrapper. Optional class/style escape hatches must preserve token roles, interaction semantics and minimum sizes.

A field's visible label, helper text and error share stable associations. Web uses proper labels and descriptive relationships; native uses tested labels, roles, states and reading order. Native grouping must not hide child actions from assistive technology. Validate behavior on the actual supported platforms; importing a primitive does not prove conformance. [S06]

## 5. Component state model

Query, business, form and mutation states are separate dimensions. A resource can have cached content, a failed refresh and an enabled rule at the same time.

| Presentation condition | Required rendering |
|---|---|
| Initial load without content | Loading indication and no fabricated records |
| Authorized content refreshing | Keep the same resource visible; separate refresh indication |
| Successful empty collection | Specific empty state, distinct from error |
| Error without content | Persistent explanation and safe retry action |
| Refresh failed with cached content | Preserve authorized content and original observation times; mark refresh failure |
| Form invalid | Field feedback and submit summary where needed |
| Operation submitting | Pending action feedback; guarded duplicate activation |
| Operation confirmed | Canonical server result, not assumed external receipt |
| Operation rejected | Definite failure with safe draft preservation |
| Revision conflict | Keep safe draft and latest saved state separate |
| Operation uncertain | Persistent reconciliation status; no automatic destructive or message resend |
| Account scope invalid | Private subtree disappears immediately |

Feature code may use a local discriminated union for operation rendering; it must not pretend those labels are wire status values. Keep domain conditions supplied by the server separate from this UI union. A successful query response is not a successful collection run. A resolved provider request is not necessarily provider acceptance.

Do not provide the previous product's content as the next product's loading placeholder. Use stable resource identity in keyed views. Backend pause/enable/security changes remain server-confirmed; a switch thumb alone cannot claim a rule stopped sending.

## 6. Visual and accessibility baseline

All typography, color, spacing, corners, elevation, motion, focus, chart patterns and target sizes come from document 21. Support both themes and System changes, including portals, charts and native chrome. Essential labels/caveats use at least `type.meta`; forms use `type.body` inputs. Text grows and wraps; do not shrink it to fit fixed-height cards.

Web independent action targets follow the 44-base-unit project minimum, coarse-pointer targets 48; native targets use 48 logical units. Compact web controls need a valid larger activation area and never become native defaults. These are project choices, not interchangeable CSS/native physical measurements.

Use semantic controls before custom behavior. Every independent action has a useful name; icons, color, swipe or long press are never the only instruction. Status messages do not steal focus. Focus must remain visible and unobscured by sticky navigation, overlays or toasts. Complete-process accessibility and actual device evidence are required in addition to component scans.

Use platform-installed fonts and local icons/assets only. Baseline product imagery is a local neutral placeholder; external images stay unavailable until the document 20 access/privacy policy and source rights are implemented. Render untrusted names, URLs and reasons as safe text with appropriate line wrapping.

## 7. Action controls and links

| Component | Presentation props | Required behavior |
|---|---|---|
| `ActionButton` | `label`, `variant`, `size`, `disabled`, `busy`, `busyLabel`, `onActivate` | Primary, secondary, subtle or destructive intent; one action per activation |
| `IconButton` | `label`, trusted icon, `disabled`, `busy`, `onActivate` | Accessible name required; tooltip is supplementary |
| `AppLink` | `label`, approved internal destination or external destination, external hint | Navigation semantics; distinct from mutation |

`ActionButton` variants select existing semantic tokens. Default size uses the document 21 control size. Web defaults to `type="button"`; submission is an explicit web-only adapter choice. For submit buttons the form controller owns the submission event; do not run the mutation in both `onClick` and `onSubmit`. Native activation uses its native event adapter.

Busy controls preserve their label, expose busy state and guard activation. Where web uses `aria-disabled` to retain focus while busy, block keyboard, pointer and form submission in the controller too; an attribute alone does not stop effects. Normally unavailable actions use actual disabled semantics. Native disabled/busy behavior is explicitly wired and tested. Preserve the submitted form snapshot even if controls become temporarily noneditable; do not accidentally unregister or omit their values.

`AppLink` renders a web anchor for navigation. Native uses the application's approved router or external-opening adapter. Never place a button inside an anchor, submit a form from a link, or accept arbitrary URL schemes. Store links are sanitized destinations from the approved DTO/policy. Explain external navigation, use safe new-tab isolation where applicable, and append no tracker session or challenge credentials.

## 8. Layout and feedback components

| Component | Key props | Contract |
|---|---|---|
| `ScreenFrame` | title, description, action area, content | Heading hierarchy, responsive padding, scrolling/safe-area integration |
| `Surface` | semantic surface role, padding token, heading/content | Neutral grouping, no invisible click handler |
| `Notice` | tone, title, detail, optional action, announcement mode | Persistent condition/error information |
| `EmptyState` | title, explanation, optional primary action | Distinguish no catalog, no filter results, no history and no routes |
| `ErrorPanel` | safe message, optional retry intent | No stack trace, raw provider body or fabricated empty success |
| `BusyIndicator` | visible label, accessible progress intent | Static alternative under reduced motion; no arbitrary delay |
| `Skeleton` | approved shape/count and nonsensitive loading label | Static placeholder, no fake prices/product names |
| `Toast` | safe notice key, text, optional action | Supplementary feedback, owner-scoped when private |

`ScreenFrame` does not authenticate or own queries. Long forms and dialogs scroll within available space; native safe-area/keyboard geometry is applied once by its owning container. A `Surface` is not automatically a card link or extra heading level.

`Notice` uses polite status announcements for ordinary completion/progress and assertive alerts only for important immediate errors. Do not announce each polling tick or every unchanged badge. Alerts communicate without moving keyboard focus; urgent workflow interruption belongs in a dialog. [S07]

Persistent notices are dismissible only when their meaning remains discoverable or the underlying condition is resolved. Critical failures, uncertain writes and required remediation remain visible. Toasts do not replace field errors or durable delivery activity; expiration of a toast does not erase outcome evidence. Document 23/24 must freeze any transient timeout and user pause behavior before adopting timed dismissal.

## 9. Field composition and text input

| Component | Required props/concepts | Behavior |
|---|---|---|
| `Field` | label, required/optional indication, description, error, control association | Stable label/help/error relationships |
| `TextInput` | string value, change callback, purpose, disabled/read-only state | No implicit persistence or network lookup |
| `SelectField` | options with stable IDs, selected ID, change callback, empty/disabled reason | Basic native/web selection first |
| `CheckboxField` | label, checked state, change callback | Selection/acknowledgement; optional mixed state only when justified |
| `SwitchField` | stable label, checked state, pending intent, change callback | Binary setting with explicit saved/draft meaning |

React Hook Form owns values, touched/dirty state and submission. Use shared Zod wire schemas once defined; client checks supplement but cannot weaken server validation. Component adapters forward value/change/blur/ref correctly and do not register a field twice. These are application contracts; they do not prescribe a missing endpoint schema.

Validate on appropriate blur/change after interaction and on submit. Do not show a red form before the user begins. After failed submission focus a useful error summary or first invalid field, with links/refs to affected controls. Errors remain associated with their field and safe values stay available for correction.

Text inputs support paste and autofill appropriate to their purpose. Unknown fields, server revision errors and general failures map through a safe feature adapter. Input mode is a keyboard hint, not validation. Preserve text during IME composition and do not run remote category/store search on each keystroke without an approved bounded capability.

Use a basic labeled select for short choices. If a searchable combobox is justified by actual category/option volume, it must have a documented keyboard/focus and accessible popup contract; typing a label is not selecting an ID. Match the appropriate WAI pattern and provide equivalent native selection. [S03] Creating a category is a separate explicit action, not an unmatched option silently saved as an ID.

A switch label does not change between On and Off. Its checked state is programmatically exposed and keyboard-operable. [S08] For a draft preference, thumb changes affect the draft until Save. For immediate server mutation, retain the canonical checked value plus “Updating…” until confirmation; failure leaves the previous canonical value visible. Do not use an optimistic switch for guaranteed alert cancellation.

## 10. Authentication-specific controls

| Component | Props/presentation inputs | Contract |
|---|---|---|
| `PasswordField` | value, change callback, current/new password purpose, error | Concealed by default; explicit Show/Hide with stable field value |
| `OtpField` | code string, change callback, purpose, server challenge status | One labeled text field; eight digits including leading zeros under document 19 |
| `AuthFormShell` | title, guidance, field composition, submission state | No automatic session or mailbox-receipt claim |
| `ReauthForm` | action description, current-password input, server outcome | Produces action intent; grant stays in the auth controller |

Passwords support managers, paste and assisted entry; do not introduce puzzles or disable these mechanisms. OTP entry also supports paste/autofill without a manual-transcription requirement. [S09] Web sets the correct username/current-password/new-password/one-time-code purpose hints; native uses runtime-supported autofill/input properties verified on actual supported devices. Do not blindly combine conflicting platform autofill props. [S10]

The password field does not trim, case-fold or silently truncate the value. Document 19's NFC policy, length, encoding bound and blocklist behavior remain authoritative; a visual strength meter cannot add mandatory symbol rules. Input max length must not silently implement a different Unicode-scalar bound.

`OtpField` stores the code as a string, not a number. Prefer a single field with numeric keyboard hint, exact full-value validation, and a readable label. Overlong or nondigit input gets correction feedback, not silent truncation into an apparently valid code. The field never contains the opaque flow secret or action grant. No auto-submit on the eighth character; the user deliberately verifies. Resend uses the current flow's documented issuance contract rather than restarting signup with an empty or changed candidate password.

Expiry and resend availability use server timestamps/policy. Update a visual countdown without announcing each second. Crossing expiry disables local proof submission and offers the documented next step; the server remains authoritative. Submission may still fail for expiry, consumption or attempt limits. Generic accepted signup/recovery responses never become “Email received” or reveal whether an account exists.

No password, OTP, flow handle, grant or Telegram link secret enters URLs, navigation state, general context, Query keys, toasts, logs, analytics, screenshots or persisted drafts. Keep necessary flow material only in its bounded active controller. Secret-bearing auth/proof requests use the dedicated auth controller and transport; do not retain their request variables or credential responses in a general TanStack mutation cache, persisted inspector, devtools record or error serializer. Clear sensitive values on terminal completion, cancellation, logout or owner-generation change. Ordinary active-flow failures follow document 19's policy; do not imply JavaScript can guarantee memory erasure.

Registration verification completion leads to normal sign-in under document 19; email proof is not MFA on every login. Hide/defer phone, social and mailbox-change controls until approved. If production mail capability is unavailable, show the capability state rather than providing a fake verification bypass.

## 11. Exact-money input

`MoneyInput` accepts a raw editing string, the fixed contract currency, label, helper/error, and change callback. It is an input adapter, not a floating-point calculator. Target amounts remain strings until converted by the contract-owned exact minor-unit parser.

The web adapter now names its controlled props `rawText`, `onRawTextChange` and `currency: "INR"`. It uses a text input with a decimal keyboard hint and performs no conversion on change. The owning controller explicitly calls `parseInrDraft` on commit, keeps the validated minor string separate, and uses `formatInrMinor` for exact read-only display. [P02 evidence](Implementation/Evidence/P02/P02-S02-T004_Implement_Exactmoney_Input_Foundation.md) covers web/portable checks; the native field/runtime and full browser/manual matrix remain open.

| Case | Required behavior |
|---|---|
| Empty or partially entered value | Preserve editing state; validate on commit |
| Currency precision exceeded | Explain allowed precision; no silent rounding |
| Out-of-bounds amount | Field error using the exact contract bound |
| Grouping separators | Parse only the deliberately supported locale/input format; reject ambiguity |
| Unknown delivery fee | Display unknown; do not insert zero into a target or total |
| Currency changed by context | Deliberate reset/review, never reinterpret old digits silently |

Use text/decimal keyboard hints rather than a browser number input that coerces to floating point or accepts scientific notation unexpectedly. For baseline INR, document 16 defines two-decimal minor units; general currency support remains contract-controlled. Do not hardcode a UI-only maximum or infer backend value bounds from the font size.

Formatting runs after valid conversion, not on every keystroke if it disrupts caret/IME/paste. Test ₹ grouping, zeros, very large allowed amounts and keyboard entry. An editable target is separate from the read-only observed price.

## 12. Status presentation

`StatusBadge` receives a semantic presentation tone, explicit label, optional meaningful icon and optional description relationship. It has no network effect and is not an unlabeled interactive control. A clickable filter is a separate action with appropriate semantics, not a span made clickable.

The feature adapter maps validated domain outcomes into document 21's status families. An unmapped new wire state uses a conservative unavailable label and contract failure handling; it never falls through to green success. Do not create a single local `ProductStatus` that overwrites freshness, availability, matching, collection and alert readiness.

Stable badges are not live regions. Significant changes can be announced by the page/controller once with sufficient context. A “Provider accepted” badge preserves the provider name; it does not become “Delivered/read.” An old price may be visible as historical evidence alongside stale and failed-check labels, without becoming current again.

P02-S03-T001 web implementation: `components/presentation/Status.tsx` provides the noninteractive `StatusBadge`, dimension-typed `DomainStatusBadge`, `ObservationTime` and `ObservationTimes`. Feature adapters validate their own DTOs and map independent dimensions; the local permission/quality/freshness vocabulary is not an endpoint schema. `resolveStatus` fails conservatively on unrecognized state values and inherited properties. Provider acceptance names the supplied bounded provider and explicitly leaves receipt/reading unconfirmed. No stable badge announces itself.

Observation time retains the original validated Instant and an explicit timezone. Missing/invalid timestamps say “Time unknown”; an invalid requested timezone falls back explicitly to UTC. Optional age uses only a controller-injected reference snapshot, with future/unknown-clock labels. These primitives run no timers, fetches or freshness calculations. `ObservationTimes` labels the last priced observation separately from the latest attempt; availability-only evidence must not be passed as a new priced observation. Native counterparts and integrated real-data adapters remain in their owning scopes.

## 13. Dialogs, sheets and destructive confirmation

| Component | Required props | Contract |
|---|---|---|
| `Dialog` | controlled open state, title, description, content, close intent, focus refs | Scoped task with accessible modal behavior |
| `ConfirmDialog` | affected resource, consequence, confirm label, cancel label, operation state | Deliberate confirmation; sensitive action proof supplied by controller |

Web dialogs use tested Radix composition with a proper title/description and application-specific focus handling. WAI's modal pattern requires focus within the modal, contained Tab navigation, a meaningful initial focus and sensible restoration after closing. If the trigger no longer exists, return focus to the next logical workflow element. [S01, S04]

For long descriptive content initially focus its heading/text container rather than skipping context. For irreversible confirmation favor the least destructive action as initial actionable focus. Ordinary dismissible dialogs close through Escape and explicit Cancel; outside-click behavior is deliberate. Critical confirmations use the approved Radix Alert Dialog composition where appropriate, do not accept outside click as approval and never perform the effect on opening. [S05]

Native modal/sheet behavior uses supported native primitives, appropriate modal accessibility, focus after presentation, Back/dismiss behavior, scrolling and keyboard avoidance. Do not assume DOM focus trapping maps directly to native. Long workflows use a dedicated screen where a sheet would conceal context.

A request already submitted is not canceled merely because the dialog closes. Pending work belongs to a feature coordinator that survives cosmetic dismissal as needed; preserve outcome/reconciliation feedback on the parent screen. Closing the dialog may discard an unsent draft, but an explicit request cancellation must use an actual supported contract. Never leave an inaccessible, undismissable overlay indefinitely after a network failure.

Confirm archive, deletion, detach and disconnect using their different consequences. Restoration does not imply tracking/rules resume. Pause/disconnect copy acknowledges that already authorized external work may still arrive. Account deletion and Telegram ownership changes require the action-specific fresh proof in document 19 in addition to confirmation; a checked confirmation box is not authorization.

## 14. Tabs, menus and pagination

| Component | Presentation inputs | Contract |
|---|---|---|
| `Tabs` | tab IDs/labels, selected ID, change callback, panels | Local content selection, distinct from app navigation |
| `ActionMenu` | labeled trigger, allowed actions, action states | Secondary commands; essential evidence remains visible elsewhere |
| `PaginationControls` | contract page/cursor state, previous/next intents, pending state | No invented total or client-side slicing of incomplete data |

Web tabs expose tab/panel relationships, selected state and roving keyboard focus. Arrow keys move within the tablist; manual activation is the baseline for panels requiring a request, so focusing a tab does not cause repeated network reads. Enter/Space activates. Automatic activation requires instant/preloaded panel behavior and a documented component choice. [S02]

Native uses tested labeled tabs/segmented controls or screen navigation as appropriate; do not assign web ARIA attributes as a substitute for native semantics. Hidden panels retain no unintended focusable web content. Unsaved edits must be handled deliberately when switching would discard them.

Menus support predictable opening, focus, dismissal and return to their trigger using approved primitives. Native offers a visible labeled equivalent to menu actions; no essential action depends solely on swipe or long press. Destructive commands enter their confirmation flow.

Pagination only exposes operations supported by document 26. A cursor does not imply a page number, total count or arbitrary jump. Disable conflicting page activation while pending and retain visible indication of the resource/filter scope. Mobile lists may use explicit Load more; automatic infinite scrolling is not required by this baseline.

## 15. Product identity and catalog composition

`ProductCard` is a catalog feature component with a stable item identity, personal display name, structured variant summary, optional category label, canonical comparison summary, independent status summaries, and detail/action intents. `ProductForm` owns editable presentation and identity groups through its feature controller; observations are never editable product fields.

| Presentation requirement | Behavior |
|---|---|
| Long personal name | Wrap; full value accessible through detail, not hover alone |
| Incomplete matching profile | Explain readiness and missing attributes; do not imply “any flavor” |
| No store links | Valid saved item; invite explicit link attachment |
| Archived item | Archived status and relevant restore intent; no implied active alerts |
| No eligible price | Specific no-price summary; no zero or previous item's price |
| Category absent | Optional uncategorized label, not an error |
| Image unavailable | Local placeholder; identity remains textual |

Web cards/rows contain a real detail link plus sibling controls. Native uses separate accessible navigation and action targets; do not let a wrapping Pressable hide nested controls or swallow their events. A card's entire region is not a nested-button substitute.

Large-screen tables can share the same feature view model with narrow cards. Table headers/cells retain semantics; do not turn a table into an ARIA grid unless the full grid interaction is needed and specified. Reflow preserves variant, price basis, source time and important exclusions. No fixed row height clips scaled or wrapped information.

`ProductForm` separates name/category from intended product identity. Source suggestions require explicit review and cannot overwrite dirty fields. A category does not choose matching rules implicitly. Save progressive incomplete drafts only when domain/contract policy permits; indicate which links/steps actually succeeded during a multi-step workflow.

## 16. Store listing and safe-link components

`ListingCard` receives the owned association's safe view model: store name, readable destination host/label, selected variant/seller context, matching decision, collection outcome, dated observation, tracking controls and allowed action intents. It must not request retailer metadata itself.

`StoreLinkField` accepts a raw user link and local editing feedback. Submit goes to the backend safe-link intake under documents 14/20/26. The client can provide an explanatory unsupported/invalid hint but cannot approve DNS, redirects, private targets or store access. Do not probe links directly from either client or proxy arbitrary preview images.

| Condition | Display and action |
|---|---|
| Unsupported/unvalidated store | Saved-link state if permitted; automated tracking unavailable |
| Resolution pending | Pending metadata status, no price fabricated |
| Match uncertain | Review differences/evidence; no qualified rank meanwhile |
| Mismatch | Visible differing attributes and correction action |
| Store disabled/blocked | Preserve allowed dated history; collection unavailable |
| Detachment pending | Show pending canonical effect, prevent conflicting action |

Open-store navigation is explicit and separate from attaching/tracking. Candidate names Amazon, Flipkart, Myntra and Nutrabay do not establish availability. An association shared internally with other owners must not show follower counts, their categories or destination settings.

## 17. Price display and evidence

`PriceDisplay` receives a feature-owned discriminated view model: either an actual permitted observed amount with formatted currency, basis, source and evidence context, or an unavailable state with a specific reason. No-price and zero-price are distinct. Format from the validated exact-money representation; the component accepts neither binary-floating totals nor client-invented discounts.

`PriceEvidence` shows associated observation time, timezone, freshness, availability, source/variant context, known fees and conditions. Keep last successful observation separate from last attempted check. A current API fetch time cannot become the observation time.

| Fact | Presentation rule |
|---|---|
| Listed amount | Label listed-price basis when needed |
| Known mandatory total | Show only with the supported complete basis and conditions |
| Unknown shipping/fees | Explicit unknown; never add zero |
| Coupon/member/bank offer | Separate conditional offer, excluded from unconditional rank unless domain contract qualifies it |
| Stale old observation | Dated evidence and stale label, not an eligible current deal |
| Reference price/MRP | Attributed reference only; no historical-savings claim |

The feature mapper can format trusted UTC times for the user's chosen timezone and provide accessible absolute detail beside optional relative text. Do not make evidence metadata invisible in a tiny tooltip. Source-use revocation or correction can make data unavailable/invalidated; respect the backend result and remove retained UI content when required by policy.

P02-S03-T002 web implementation uses local presentation interfaces in `components/presentation/price-model.ts` and `Price.tsx`. They add no endpoint schemas. Feature adapters map validated D26 results and source-use permission into these bounded models. Current and last-known amounts remain distinct; malformed, revoked or contradictory current snapshots render unavailable. Backend response time is shown separately, with expiry equality refused for a claimed current snapshot. Generic zero formatting does not enable the currently disabled free-product profile.

`PriceEvidence` preserves priced-observation, source-quote, latest-attempt and availability-observation times independently. Known zero fees, unknown fees and not-applicable components differ. Offers show conditions, eligibility, expiry uncertainty and stacking information separately; they never reduce the displayed unconditional amount. Reference MRP supplies no savings/baseline claim. No fee sum, ranking, current-fact selection or freshness-lifetime formula is calculated in these components.

This priced-evidence view refuses revoked, invalidated, availability-only and unknown-quality inputs. Availability-only facts belong in the independent availability/status presentation; they cannot be relabeled as priced observations. Held candidate evidence remains explicitly held and cannot become a current price.

## 18. Comparison and buying-signal presentation

`ComparisonPanel` receives the backend-qualified ranking and excluded entries with reasons. It renders `ListingCard`, `PriceDisplay` and evidence, including ties and partial coverage. It must not select the cheapest raw numeric amount across incompatible variants, currencies or bases.

The dashboard/product summary can use document 17's lowest eligible candidate. Alert activity uses document 18's qualifying-rule candidate and frozen evidence. They can differ; do not replace an alert's recorded candidate with today's dashboard minimum.

`BuyingSignalPanel` receives the server's readiness/result, effective historical window, baseline/statistic, comparison basis and explanation. It renders eligible below-baseline, insufficient history or unavailable states without recalculation. A lack of history is not a neutral score that looks measured. No “Buy now guaranteed,” future-price prediction or universal “lowest ever” label.

The P02 web panel preserves the backend status, baseline readiness, exact current/baseline values, requested/effective windows, support counts, threshold, formula version and authored limitations. A nonready baseline is not displayed as a measured amount; invalid/revoked input is unavailable. Presentation validation refuses missing required ready-result evidence but does not calculate weighted medians, coverage qualification, percentage comparisons or recommendations. Integrated endpoint adapters and native parity remain later scoped work.

Support durations use exact integer display formatting into days/hours/minutes/seconds/milliseconds. This formatting does not determine readiness. Raw counts, statistic and formula version remain available in the keyboard-operable Calculation evidence disclosure; ordinary labels describe the assessment rather than application internals.

Show excluded listings and their exact reasons near the comparison. If nothing qualifies, use “No comparable current price” with relevant correction actions. An attractive green amount cannot suppress a mismatch, unknown mandatory fee or invalid evidence condition.

## 19. Variant matching review

`VariantDifferencePanel` presents intended attributes beside source attributes, with each value's provenance, difference/unknown indicator and backend review options. Attribute labels and requirements come from the approved matching profile; category names and fuzzy title similarity do not define equivalence.

| Review condition | Required presentation |
|---|---|
| Same attributes with sufficient evidence | Qualified decision only if backend reports it |
| Missing material attribute | Explicit unknown and review/correction path |
| Different flavor/size/pack/model | Named mismatch; no automatic cheapest substitution |
| Source suggestion | Proposed value requiring deliberate acceptance |
| Item identity edited elsewhere | Revision conflict; refresh/review evidence before commit |

Confirm matching only through permitted server mutation and expected revisions. A local checked box cannot turn a source into eligible evidence. Do not invent a “force match” capability that bypasses a known mismatch; expose only documented review actions.

## 20. Tracking controls

`TrackingControl` receives saved lifecycle/pause state, requested interval, supported interval choices, estimated next due/status, observation/attempt context and change intents. Keep personal demand distinct from store-wide support and actual successful frequency.

A draft interval selector says what will be requested when saved. Immediate pause/resume actions show the old canonical state plus pending intent until the response confirms. Request admission is not a completed collection. Resume/restore effects follow documents 13/15/18; do not fabricate a fresh observation or claim automatic alert rearming.

If capability changes while editing, the server may reject the proposed interval. Preserve the draft, explain the allowed choices and request deliberate review. If a manual-check action is not in approved scope/capabilities, do not display it. If supported, show queued/in-progress/outcome separately and prevent duplicate requests under the actual operation contract.

## 21. History components and accessible data

| Component | Presentation inputs | Responsibility |
|---|---|---|
| `HistoryControls` | permitted ranges, selected target IDs, aggregation choices, change intents | Bounded history requests, no unsupported period preset |
| `PriceHistoryChart` | validated series, gaps, currency, range, resolution, coverage, baseline metadata | Web/native plotting from the same backend facts |
| `HistoryDataView` | bounded permitted table/detail data and selection | Keyboard/touch/screen-reader alternative |

Use the chart tokens, eight-slot limit, stable target identity, line patterns and markers from document 21. No hidden slicing of excess targets, smoothing, null-gap connection or manufactured backfill. Theme or zoom changes do not recompute statistical meaning.

A tooltip/detail shows source, amount, absolute time and context. Pointer hover is an enhancement: provide keyboard/touch selection, period/series controls, text summary and an accessible data alternative. Coincident prices must remain distinguishable through labels/selection. Tiny SVG markers are not independent inaccessible buttons.

Render aggregation metadata faithfully: if a bin has minimum/maximum/coverage or gap information, do not turn it into a falsely continuous observed sample. Plot scale and effective retained range remain visible. Insufficient baseline history may coexist with useful available observations; distinguish no recorded data from no computed signal.

Web uses the approved Recharts wrapper; native uses its own SVG renderer. UI rendering may use plotting coordinates derived from validated amounts, but comparisons, thresholds and reported statistics continue to use exact backend values. Document 17's series/output bounds apply; do not implement an unbounded table by extracting every historical observation into memory.

Chart selections reset when the underlying item/owner scope changes. Ordinary data refresh preserves a valid selection without swapping series colors. Loading/error layers cannot overlay the next product's chart with the previous product's private tooltip.

P02-S03-T003 web implementation provides local bounded models and selection helpers under `components/charts/`, plus controlled `HistoryControls`. These are not endpoint schemas or an ownership check. Feature adapters must supply authorized D26 results and an active private-generation context. A frame has one basis/currency/purchase context and one selected identity segment per distinct target. Different intended identities, profiles or contexts are refused rather than merged; unavailable source-use permission cannot retain priced facts.

Validation enforces eight series, 366 elapsed days, 500 raw observations per page, 500 gap summaries and 1,000 aggregate bins total. Raw nullable/excluded facts, gap truncation, snapshot-wide summaries, empty bins, canonical UTC bucket boundaries, actual extrema and boundary support remain explicit. Boundary support does not become a new observation. Consistency checks do not compute a baseline, qualification or replacement summary from the current page.

Controls preserve caller-owned drafts, interpret range fields explicitly as UTC, and emit deliberate read intents without fetching. Raw intents use the documented 100-row default; aggregate intents omit raw cursor/limit fields. Explicit intervals exceeding 1,000 bins across all selected targets are refused, while `auto` remains a backend choice. Pagination is bound by the caller to the displayed response scope, independently of dirty draft fields. Stable slot reconciliation preserves remaining target identities across reorder/refresh; selection stores identifiers, resolves against current facts, and resets across item, generation, basis or identity replacement. The synthetic gallery demonstrates epoch/lease-fenced late callbacks; actual auth/query integration remains P03/P08/P10.

P02-S03-T004 web composition accepts a loading/error/ready `HistoryFrame`, an independently supplied expected item/identity/private-generation context, controlled presentation state, timezone and selection/read-retry callbacks. Tag a response with its generation when dispatching the read; never attach the current generation to an old response. An invalid or mismatched frame renders a safe error with no previous table, plot or selected detail. Feature composition must also guard callbacks against its current lease and request epoch.

`PriceHistoryChart` lazy-loads the Recharts-only `HistoryPlot` module when monetary observations exist. Raw lines are linear, split at every reported gap and nonpriced/excluded event, and never animated. Incomplete gap metadata disables every connecting line. Aggregates show only supplied extrema/last observations at their original times, with no bin-midpoint observations or connecting line. Boundary support is disclosed separately. Numeric axis coordinates and abbreviated tick labels are rendering aids; the table and persistent selected-fact region retain exact minor-unit amounts and absolute times. No baseline overlay is invented when a baseline has not been supplied.

The decorative SVG is hidden from assistive technology and its library keyboard layer is disabled deliberately: labelled native legend buttons and bounded HTML inspection buttons expose the same facts through keyboard/touch, without hover or tiny SVG targets. Eight canonical marker shapes and dash patterns retain stable slots. Selecting a coincident source draws it last with the governed emphasis. Data-table scrolling is contained in a labelled focusable region; the rest of the component reflows. A failed lazy renderer leaves the exact data alternative usable. Human assistive-technology and full browser qualification remain separate requirements.

Implementation references: [Recharts Line](https://recharts.github.io/en-US/api/Line/), [ResponsiveContainer](https://recharts.github.io/api/ResponsiveContainer/), and [maintainer accessibility guidance](https://github.com/recharts/recharts/blob/main/storybook/stories/API/Accessibility.mdx). Pinned-package declarations, actual browser rendering and the task evidence establish the tested scope.

## 22. Alert forms and rule cards

`AlertRuleEditor` receives the owned product/scope, canonical existing rule/revision or new draft, permitted condition choices, target-money draft, eligible/selectable associations, readiness reasons, cooldown choices, destination state and submit intent. It is a form, not an evaluator.

`AlertRuleCard` shows canonical enabled/paused state, rule type, currency/basis, scope summary, threshold or baseline explanation, cooldown and evaluation readiness. Independent rule types remain independent; their cards cannot imply one shared exactly-once message guarantee.

| Editing concern | Contract |
|---|---|
| New rule | Saved draft is disabled; enabling is deliberate under document 18 |
| Selected scope | Stable association IDs, never URL strings or array positions |
| All-listing scope | Explain current policy and capacity/waiting state; do not truncate to an arbitrary subset |
| Historical condition not ready | Show insufficient evidence; saved configuration differs from evaluability |
| Missing/unverified destination | Explain routing readiness; no fake verified toggle |
| Semantic edit | Expected revision and domain effect; preserve documented cooldown behavior |
| Pause/resume | Server-confirmed effects and dispatch boundary, no catch-up promise |

Selectable association count and domain bounds come from document 18/26. The component may display the validated scope but must not invent a wire enum or reset episodes locally. First enable may assess current evidence; resume requires domain-specific post-resume evidence. Explain this through approved server result/copy rather than implementing a client timer or sending a test automatically.

## 23. Delivery activity

`DeliveryActivityRow` presents original trigger evidence, per-destination route/revision summary, authorized dispatch evidence when permitted, delivery status, timestamps and safe reasons. Detail composition preserves original versus dispatch facts when the selected store/amount changed after a delay.

| Outcome | Presentation and action boundary |
|---|---|
| Pending/deferred | Explain known reason and fixed deadline where provided |
| Authorized/in progress | Submission authorized; final result not yet established |
| Provider accepted | Exact provider acceptance label; never read/receipt claim |
| Failed | Definite failure and allowed remediation, not automatic UI retry |
| Uncertain | Possible submission; no automatic resend or generic “Try again” send button |
| Suppressed/canceled | Reason for stopping pending work; prior accepted/uncertain attempt remains evidence |
| Expired | Original opportunity ended; no revival on later page refresh |

Changing destination does not retarget old deliveries. A new qualifying price does not mean an old consumed episode should resend. No operator or component redrive control for uncertain product alerts is included in baseline. A status-refresh action requests current permitted backend evidence, not another provider call.

Show masked destination labels, not raw chat IDs/tokens. Event and delivery records are owner-scoped even if the underlying public price source is shared. Deleting/archiving a product does not rewrite an earlier provider-accepted outcome into “never sent.”

## 24. Telegram linking and destination management

`TelegramLinkPanel` is controlled by a feature flow: unlinked, requesting a challenge, awaiting bot interaction, proposed destination awaiting explicit confirmation, confirming, verified, expired, blocked or failed. These are presentation stages mapped from document 18/26, not invented wire enum strings.

1. An explicit Link Telegram action requests a short-lived challenge.
2. Show the approved bot deep link in the secure active-flow context; opening it does not establish verification.
3. Await server-confirmed private-chat proof using the platform's bounded flow polling policy.
4. Display the safe proposed identity and ask for deliberate confirmation using the required action-bound reauthentication.
5. Show Verified only after the canonical server response; clear the expired/consumed secret and reconcile affected preferences/rules.

The user never enters a chat ID as proof. Group/forwarded/update validation belongs on the backend. Link conflict/expiry/blocked feedback follows the safe server contract; it does not expose another owner's account or chat reservation.

Challenge/deep-link secret stays out of general state, routes, logs and screenshots. No automatic clipboard writes or QR-code feature is required. An explicitly approved copy/open action, if implemented, stays within this flow and its secrecy/expiry rules; it is not a general Share action.

Disconnect or replace shows precise destination revision and consequences, obtains required proof, and reports canonical success/uncertainty. Already authorized external work may still arrive. Unblock/provider activity alone cannot turn the UI back into a verified active destination without the documented review flow.

A test message is an explicit owner action after linking, not a mount effect, tutorial side effect or CI check. Show queue/provider result distinctly. A test's uncertain outcome follows document 18's no-resend policy; no repeated tap shortcut bypasses backend quotas.

## 25. Quiet hours and notification preferences

`QuietHoursEditor` receives saved enabled state, saved IANA timezone, local start/end drafts, validation feedback and save intent. `NotificationPreferencesPanel` composes this with canonical product-alert pause/routing settings and explicit actions.

Use labeled timezone and time controls with keyboard/native alternatives. Equal start/end is invalid under document 18 rather than a hidden all-day interpretation. Explain overnight intervals, actual timezone and the server's DST behavior; the browser/device timezone cannot silently replace the saved preference.

Changing a draft switch/time does not change backend delivery until saved. Quiet hours delay eligible messages subject to freshness/expiry; they do not pause price collection. Global product-alert pause and quiet hours are separate controls. A test-message action can have its documented deliberate exception, but does not imply ordinary product alerts ignore quiet hours.

Disable/hide deferred channels accurately. No WhatsApp, SMS, email-price-alert or push toggle is shown as working merely because an email-verification sender or phone OS exists. Theme preference is a separate presentation setting whose persistence is frozen in documents 23/24.

## 26. Revision conflicts and uncertain writes

`RevisionConflictPanel` receives a safe draft summary, latest saved summary/revision, reviewed differences and discard/review intents. Feature controller owns actual request revisions and safe resubmission. Show no generic overwrite button that drops another client's update.

| Result | Required next step |
|---|---|
| Definite validation rejection | Correct fields and submit a new valid intent |
| Revision conflict | Fetch canonical state, preserve draft, deliberately rebase/review |
| Connection failed before proven submission | Retry only under the actual contract's safe policy |
| Lost response after possible commit | Reconcile operation/entity outcome; do not assume failure |
| Auth/owner changed during request | Discard old private result and draft; do not attach to new owner |
| Sensitive grant consumed/expired | Obtain a new purpose-bound proof only after reconciling prior outcome |

A local retry button invokes the appropriate controller action; it cannot generate an extra provider delivery or reuse consumed security proof. Use document 26's idempotency/status contract once frozen, not a guessed operation endpoint. Generic automatic mutation retry remains disabled unless explicitly justified.

Safe product/rule drafts can survive ordinary errors in memory. Password, proof and destination-link material follow document 19's bounded active-flow rules and are never included in conflict comparisons. An offline write is not queued for later sync in baseline.

## 27. Usage examples and composition boundaries

The following examples define intent and composition only. They are not executable implementation, exact DTO imports or completed components.

```tsx
<ActionButton
  label="Save product"
  variant="primary"
  busy={saveState === 'submitting'}
  busyLabel="Saving product"
  disabled={!canSubmit}
  onActivate={requestProductSave}
/>
```

`requestProductSave` delegates to the feature form/controller, which checks the active owner, validates fields, captures the draft/revision and prevents duplicate submission. Busy rendering does not prove the server saved anything. If this is a web form submit button, use the form submission adapter instead of also invoking this callback from click.

```tsx
<PriceDisplay model={pricePresentation} />
<PriceEvidence model={priceEvidencePresentation} />
<BuyingSignalPanel model={signalPresentation} />
```

The three models come from validated owned backend data through a feature adapter. The split preserves observed amount, evidence and statistical readiness independently. Do not reconstruct them from a retailer DOM, screenshot, synthetic production price or a local below-usual calculation.

```tsx
<ConfirmDialog
  open={disconnectReviewOpen}
  resourceLabel="Your Telegram destination"
  consequence="Unsent alerts will stop. A message already submitted may still arrive."
  confirmLabel="Disconnect Telegram"
  cancelLabel="Keep connected"
  operationState={disconnectState}
  onConfirm={requestConfirmedDisconnect}
  onRequestClose={requestCloseReview}
/>
```

The owning flow supplies current revision/proof and reconciles uncertainty. Closing this review cannot recall a submitted message. Real labels and strings are safely localized; never interpolate raw secrets or uncontrolled HTML.

## 28. Development gallery and fixtures

Build a development-only gallery when the design-system phase authorizes implementation. Document 04 permits web `src/dev/ComponentGallery.tsx`; native gallery placement is a development screen outside release navigation and must follow document 24. Production builds exclude debug controls and fake authentication.

| Fixture family | Required scenarios |
|---|---|
| Basic controls | Both themes; focus/pressed/hover where supported; disabled/pending; long label |
| Fields | Empty, valid, touched invalid, server error, IME/paste, large text |
| Catalog/listings | Long title, incomplete profile, no links, mismatch, unsupported source, archived |
| Price/evidence | Unknown fee, conditional offer, stale dated price, failed later check, no price |
| Comparison/history | Ties, excluded listing, partial scope, gaps, no history, insufficient baseline, eight series |
| Rules/activity | Draft/paused/waiting, conflict, accepted versus uncertain, delayed dispatch evidence |
| Destinations/auth | Challenge expiry, proposed-identity confirmation, unavailable mail, offline bootstrap, logout cleanup |

Fixture amounts/times/names are clearly synthetic and never seed real user history. Rendering fixture Accepted/Verified states demonstrates presentation only, not live service readiness. Stub adapters have no network side effects. Use neither live provider tokens nor real passwords/chats/catalogs as screenshots or fixture props.

Generate fixture view models through reviewed adapter tests once DTO contracts exist. Until then a primitive gallery may use explicitly local presentation fixtures; do not turn those into the application API contract.

## 29. Acceptance and verification matrix

All implementation acceptance below is **NOT RUN**. Authoring checks establish document consistency only.

This is the authoring baseline; current scoped web execution is mapped in the [implemented state inventory](Implementation/Evidence/P02/P02-S03-T006_Web_State_Coverage.md) and owning P02 evidence. Native, full-browser/manual and integrated feature obligations remain open. The table's complete acceptance is not established by those presentation checks.

| Check | Required evidence | Status |
|---|---|---|
| Basic control operation | One effect for click/Enter/Space/native activation; duplicate form submission guarded; focus retained appropriately | NOT RUN |
| Labels and errors | Visible/programmatic associations, first-error navigation, read order, no lost values when pending | NOT RUN |
| Theme/tokens | Light/Dark/System, portal colors, permitted contrast pairs, disabled/readable states, no governed hardcoded literals | NOT RUN |
| Modal/menu/tabs | Focus entry/containment/restoration, dismissal, native Back, no hidden-panel focus or hover-only action | NOT RUN |
| Responsive/scaling | 320 CSS-pixel ordinary reflow, supported native large text, keyboard/safe areas, long strings/amounts | NOT RUN |
| Honest domain presentation | Same validated facts produce consistent basis/readiness/outcome; no unknown fee becomes zero or old check becomes fresh | NOT RUN |
| Chart accessibility | Gaps and aggregation preserved, stable slots, eight-series detail, keyboard/touch access and text/table alternative | NOT RUN |
| Form/concurrency | Dirty draft survives refetch/conflict; no old revision overwrites newer state; uncertain result reconciled | NOT RUN |
| Auth/secrets | Paste/autofill; no silent password/code truncation; expiry respected; flow secrets excluded from logs/routes/gallery | NOT RUN |
| Owner transitions | Pending callbacks, overlays, toasts, forms and chart selections cleared on A-to-B switch and same-owner new generation | NOT RUN |
| External effects | Render/focus/theme/refresh cannot send alerts; test/link/enable are explicit; uncertain product delivery never blindly retried | NOT RUN |
| Release boundary | Gallery/debug transports absent from production; enforcing CSP and actual supported screen readers exercised | NOT RUN |

Test the behaviors that matter, not snapshots that mirror JSX. Use unit checks for pure view-model mapping/exact-money display, interaction checks for controls and form submissions, and complete journey/device checks for focus, native semantics and owner transitions. Ordinary tests use synthetic providers and do not send real notifications.

Map `FR-CLIENT-001` through `FR-CLIENT-006`, `NFR-004`, `NFR-006`, `NFR-007`, `NFR-009`, `NFR-014`, `NFR-015` and applicable domain requirements into [32_Requirements_Traceability_Matrix.md](32_Requirements_Traceability_Matrix.md). Documents 10/28 and the assigned phase own detailed test procedures. Record commands, actual browser/device/runtime versions, outcomes and limitations; no device coverage or live capability claim without evidence.

## 30. Agent rules and remaining dependencies

Implement controls only within an assigned, dependency-ready task. Read this file, tokens, feature/domain specification, exact contracts and current source. Reuse existing components before adding variants. Keep public APIs typed, adapters exhaustive and effects in the feature controller.

For a new component or changed prop, update its purpose, ownership, inputs, callbacks, states, tokens, accessibility, usage and affected acceptance. Breaking local props require updating all consumers and recording compatibility; changing a backend DTO also follows documents 25/26. Do not alter domain formulas to simplify rendering.

| Pending dependency | Owning specification | What remains blocked |
|---|---|---|
| Exact DTOs, mutation/status/idempotency/revision contracts | Documents 25/26 | Real feature integration and server-error mapping; primitives can progress independently |
| Screen/routes and supported platforms | Documents 23/24 | Full navigation, deep-link flow and release platform claims |
| Theme persistence and transient feedback timing | Documents 23/24 | Invented storage/sync endpoints or toast timers |
| Gallery fixture/test procedures and matrix | Document 28 and phases | Acceptance closure without actual evidence |
| Store/mail/Telegram production viability | Documents 11/12/18/19 | Working live tracking/auth/delivery claims; presentation fixtures remain separate |
| Enforcing CSP and asset policy | Documents 20/29 | External images/scripts or debug exceptions in production |

Update progress/handoff only during authorized implementation and only from actual evidence. This file creates no component source, production configuration, live messages, task checkmarks or extra release features. No paid UI tool or commercial library is required.

## 31. Official references

Checked on 2026-10-02. Sources inform platform behavior and accessibility patterns; prop names, controller boundaries, component inventory and domain presentation rules are project specifications.

| ID | Official source | Use |
|---|---|---|
| S01 | [WAI modal dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) | Modal keyboard/focus behavior |
| S02 | [WAI tabs pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/) | Tabs, focus and activation |
| S03 | [WAI combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) | Optional searchable selection |
| S04 | [Radix Dialog](https://www.radix-ui.com/primitives/docs/components/dialog) | Approved web dialog primitive |
| S05 | [Radix Alert Dialog](https://www.radix-ui.com/primitives/docs/components/alert-dialog) | Web confirmation primitive; application testing still required |
| S06 | [React Native accessibility](https://reactnative.dev/docs/accessibility) | Native labels, states, grouping and platform differences |
| S07 | [WAI alert pattern](https://www.w3.org/WAI/ARIA/apg/patterns/alert/) | Noninterrupting important feedback |
| S08 | [WAI switch pattern](https://www.w3.org/WAI/ARIA/apg/patterns/switch/) | Stable label and binary state |
| S09 | [W3C accessible authentication](https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum.html) | Assisted credential/code entry |
| S10 | [React Native TextInput](https://reactnative.dev/docs/textinput) | Native autofill/input properties; verify pinned runtime |

## Website-first implementation coverage — 2026-10-11

The primitive gate scans both themes and open/default/error states without axe exclusions. Notices use a generic wrapper with an appropriate status/alert/complementary role; nonmodal menu portals include a labeled region. Automated scans leave inconclusive findings for manual review. [Browser/accessibility coverage](Implementation/Evidence/P02/P02-S02-T008_Browser_Coverage.md) and the [Narrator procedure](Implementation/Evidence/P02/P02-S02-T008_Manual_Web_Review_Procedure.md) distinguish implementation checks from qualification.

`OwnerGenerationBoundary` consumes an injected coordinator, remounts the entire private subtree on generation replacement, and removes it for signed-out state. Capture a lease before work; apply `lease.guard` to each final state/cache/navigation continuation and use its AbortSignal for cancellable reads. A guard around an asynchronous function's initial call cannot guard later writes inside that function; each continuation must check again. `Dialog.canRestoreFocus` takes `lease.isCurrent`. Controllers own cache disposal, auth transitions and destination focus. Scope utilities do not authenticate identities or prove server cancellation. `SafeFailurePanel` uses authored enum copy; conflict summaries exclude credentials/proofs; uncertain-write feedback exposes reconciliation only. [Scope evidence](Implementation/Evidence/P02/P02-S02-T007_Implement_Feedback_Draftconflict_And_Scopereset_Interfaces.md) records the synthetic races and limitations.

Web `Tabs` takes stable IDs, a controlled selected ID, labeled panel records and selection intents; manual activation is fixed. Inactive panel contents unmount and programmatic panel changes restore focus to the new tab when needed. `ActionMenu` uses controlled nonmodal Radix dismissal, labeled actions and stable-ID intents; destructive intent must enter the owning confirmation/proof controller. `PaginationControls` takes a current-scope label, pending state and opaque next cursor; optional previous navigation must be supplied by an existing controller history, with no invented total/page number. [Navigation evidence](Implementation/Evidence/P02/P02-S02-T006_Implement_Navigation_Primitives_And_Accessible_Collections.md) owns actual coverage.

Web dialogs use the pinned Radix Content/Alert Content behavior with compiled application scrim and scroll-lock styling. Controllers supply a valid fallback focus ref and may supply a generation guard for restoration. Pending/uncertain operation state survives presentation dismissal in the owning controller; an uncertain operation cannot be confirmed again. [Dialog evidence](Implementation/Evidence/P02/P02-S02-T005_Implement_Dialogs_And_Deliberate_Confirmation.md) records automated web coverage; native and manual qualification remain open.

Web action controls/safe links, layout/feedback and controlled fields/RHF adapters are implemented under their original P02 tasks. Named props remain presentation contracts. Field adapters forward values, blur and actual focus refs through one useController registration; absent errors remain absent. Form controllers own validation, submission guards, snapshots and dirty-refresh policy. No authentication flow or endpoint is introduced by the synthetic examples. See the [field evidence](Implementation/Evidence/P02/P02-S02-T003_Implement_Accessible_Field_And_Selection_Composition.md), owning phase records and approved execution overlay for actual coverage; native, real-browser, manual and integrated acceptance remain separate.

