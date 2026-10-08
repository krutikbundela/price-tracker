# 08 — UI/UX Guidelines

## Personal Price Tracker

| Field | Value |
|---|---|
| Version | 1.0.0 |
| Date | 2026-10-01 |
| Status | Proposed UX baseline; detailed screens and visual tokens pending |
| Web | React, Tailwind CSS, Radix-based components, Recharts |
| Mobile | React Native primitives, StyleSheet, native chart presentation |
| Visual values | Owned by `21_Design_Tokens.md` |
| Intended location | `Documents/08_UI_UX_Guidelines.md` |

## 1. Purpose and authority

Design a private shopping workspace where users can answer four questions: Which products am I tracking? Which comparable store currently has a lower observed price? How does that price compare with recorded history? Will I receive an alert for the products I selected?

The interface must make those answers understandable even when collection fails, history is incomplete, or a store is unsupported. Attractive presentation must preserve the meaning of the backend data.

Inputs are [overview](01_Project_Overview.md), [requirements](02_Features_and_Requirements.md), [stack](03_Tech_Stack.md), [API design](06_API_Design.md), and [state architecture](07_State_Management_Architecture.md). The attached Saar UI document is a structural reference; its medical styling, feature set, default theme, and authentication options do not apply.

This document owns UX principles, information hierarchy, interaction conventions, and accessibility targets. Document 21 owns literal colors, typography, spacing, radii, breakpoints, elevation, and motion values. Document 22 owns component interfaces and states. Documents 10, 23, and 24 own detailed journeys and platform screen specifications. Documents 13–20 and 26 own domain/auth meanings and exact contracts. No mockup, implemented screen, or accessibility conformance is claimed here.

## 2. Product design principles

| Principle | Required behavior |
|---|---|
| Personal scope | The default view contains the owner's catalog, rules, and activity |
| Clear evidence | Every displayed price has an identifiable source and observation time |
| Comparable products | Size, flavor, quantity, pack, and seller/context differences remain visible |
| Honest uncertainty | Unknown fees, stale data, insufficient history, and conditional offers are explicit |
| Deliberate actions | Saving, tracking, enabling alerts, and opening a store have distinct meanings |
| Consistent behavior | The same backend facts produce the same conclusions on both clients |
| Accessible density | Prioritize useful information while preserving readable text and usable controls |
| Recoverable work | Errors retain safe drafts and provide a specific next action |

The catalog is the user's saved list; do not introduce an independent bookmark workflow. Avoid trending deals, public feeds, marketplace discovery, affiliate promotions, and general discount banners in the core experience.

Use progressive disclosure for detailed evidence and technical reasons. Keep the important caveat beside the relevant price or action; essential meaning must not require opening a help article.

## 3. Information architecture and navigation

| Destination | Main purpose | Primary action |
|---|---|---|
| Dashboard | Catalog summary and actionable tracking/delivery issues | Add product or review an issue |
| Catalog | Find, categorize, and manage saved products | Add product |
| Product detail | Compare listings, inspect history, manage tracking and rules | Contextual action for that product |
| Alerts | Own rules and alert activity, with separate views | Create/manage rule |
| Settings | Account, destinations, notification preferences, timezone, display | Save a specific preference |

Web uses a persistent navigation shell when space permits and an accessible compact navigation pattern at narrow widths. Native uses the dashboard/catalog/alerts/settings destinations established in document 04, with product detail as a deeper screen. Categories are managed within catalog workflows; they do not require a separate native main tab.

Keep labels stable across clients. Mark the current destination and give each screen a meaningful heading/title. Preserve relevant filters and scroll position on returning from detail where safe. Back behavior follows platform expectations; a detail page opened directly needs a clear route back to the catalog.

The release does not require a separate administrative dashboard. Integration and operational controls remain restricted operator tooling.

## 4. Visual language and theming

Use a calm, readable utility interface with restrained accent color, clear section hierarchy, consistent rounded containers, and modest elevation. Avoid large decorative heroes inside the authenticated workspace, excessive nested cards, gradients behind data, and decorative animation that delays use.

Proposed theme behavior is System on first use, with explicit Light and Dark choices. This is a project choice, not inherited from the reference document. Document 21 must define all semantic values and document 23/24 must settle whether the choice is device-local or account-synchronized. Both themes need equivalent contrast and status meaning.

Semantic roles include background, surface, raised surface, primary text, secondary text, border, accent/action, success, warning, error, disabled, focus, and chart series. Components consume those roles rather than inventing their own hex values. Chart-series colors remain distinct from success/error semantics.

Use readable platform/system fonts initially; no paid fonts or remote font dependency is required. Prices may use tabular numerals for alignment. Avoid uppercase body labels and light, tiny freshness text. Long product names wrap; truncation must preserve an accessible way to obtain the full name without hover alone.

Exact token values belong in document 21. This document sets priorities, not a second palette or spacing scale.

## 5. Layout and responsive behavior

Organize screens as a heading/action area followed by focused content sections. Give one action visual priority within each context. Secondary and destructive actions remain discoverable but quieter.

Desktop catalog views may use a compact table or structured rows. Mobile and narrow web views use cards/stacked rows that retain identity, price basis, freshness, and tracking status. Do not shrink a desktop table until the text becomes unreadable.

Product detail can use side-by-side summary and supporting sections on wide screens, then stack comparison, history, tracking, and alerts on narrow screens. Keep controls with their content. Tabs are appropriate where they reduce scroll while keeping important product status visible.

For web, ordinary content must reflow at 320 CSS pixels without whole-page horizontal scrolling; genuine two-dimensional data such as a chart/table may use a contained alternative. Test zoom and reflow under WCAG guidance. [S06] Native must accommodate text scaling, safe areas, orientation where supported, and the on-screen keyboard; its exact device matrix belongs in document 24.

Sticky navigation/actions must not cover focused fields, validation messages, or essential data. Dialogs and sheets need an internal scrolling strategy for long forms and small screens. Define content-driven breakpoints in document 21 instead of relying on specific device names.

## 6. Dashboard

Present the owner's catalog with a small set of useful summaries: saved products, tracking issues, products with eligible below-baseline signals when supported, and notification issues. Each summary links to the relevant filtered view.

Only show counts/calculations the backend provides with a defined scope. Do not infer whole-catalog totals from the current page. Avoid a universal “money saved” counter without documented purchase and calculation evidence.

The main content prioritizes products needing attention and the user's tracked items. A quiet dashboard is valid; it does not need fabricated deals to fill space. Empty state explains how to add a product and its store links.

Store-wide outages can appear as one concise notice with affected entries still identifiable. Avoid showing the same outage toast for every item or repeatedly on every refresh.

## 7. Catalog and categories

Each catalog row/card includes product name, distinguishing variant details, category if assigned, a meaningful price summary or no-price state, freshness, and tracking/alert summary. A summary price must state what it represents, such as the lowest eligible observed price.

Use search, category filters, lifecycle/status filters, and supported sorts. Active filters are visible and clearable. “No products yet” differs from “No products match these filters.” Do not hide archived products irretrievably; provide the documented archived view.

Creation begins with a product name and applicable identifying attributes, followed by user-supplied store links. Permit progressive completion where the requirements allow it; distinguish a saved incomplete item from a ready-to-compare item.

Editing category is lightweight. Deleting a category explains that its items become uncategorized. Archiving a product explains tracking/alert effects. Restoring it does not claim alerts have resumed automatically.

Bulk actions, replenishment prediction, automatic purchase records, and tagging are outside this baseline unless document 31 approves them. Do not add controls that have no contract or acceptance scenario.

## 8. Add-product and store-link workflows

Provide visible labels for product attributes and link inputs. Examples can clarify size/flavor/pack identity without claiming a fixture product is real. Users can paste links; the app recognizes the store where possible and shows the sanitized destination as a readable store/host label.

Separate these steps in the user's mental model:

1. Save a product in the private catalog.
2. Attach a store listing and inspect its status.
3. Confirm that the listing matches the intended variant.
4. Choose an available tracking option.
5. Configure a rule and verified notification destination if wanted.

These can share a streamlined form, but completion feedback must identify which steps actually succeeded. A URL accepted for storage is not proof that its store is supported or that a price was collected.

| Link condition | User-facing explanation/action |
|---|---|
| Unsupported store | Link saved where allowed; automated tracking unavailable |
| Resolution pending | Listing details are being checked; status visible |
| Variant mismatch | Show differing attributes; correct link or review product identity |
| Match uncertain | Request explicit review; exclude from comparable ranking meanwhile |
| Store blocked/disabled | Tracking unavailable; preserve catalog and previous history |
| Validated and eligible | Offer only currently supported checking intervals |

No automatic equivalent-listing search is assumed. The UI can help users attach additional links without implying the backend has searched Amazon, Flipkart, Myntra, or Nutrabay. Candidate store names do not establish support.

## 9. Product detail and price comparison

Keep product identity prominent: name, brand where supplied, size, flavor, quantity/pack, and category. Put the useful current comparison near the top with an explanation of eligibility.

Each store entry shows the store, variant/seller context as needed, observed amount/currency, observation time, availability, price basis, relevant conditions, and action to open the original listing. Unknown delivery charges remain unknown. Conditional coupon, bank, or membership prices are visually separate from an unconditional comparison.

Highlight a lowest eligible amount only among entries the backend qualifies. Explain excluded entries without forcing users to infer why a visually lower amount is not ranked. Ties are legitimate. If no entries qualify, show “No comparable current price” with reasons and corrective actions.

Do not use a large crossed-out MRP and discount percentage as a substitute for historical value. If reference prices are displayed at all, identify their source and meaning. Do not label a price “lowest ever” unless the retained evidence and scope support that claim.

The store action says “Open on [store]” or similarly precise language. It navigates externally; the tracker does not perform checkout. Native opening behavior and browser new-tab behavior follow documents 23–24. Communicate external navigation accessibly and exclude private tracker credentials from the destination.

## 10. History charts and buying signals

Charts answer how recorded prices changed over a selected period. Show the effective date range, currency, selected listing/series, aggregation resolution if applicable, and coverage. Presets must request periods supported by the final API rather than invent historical coverage.

Use source-distinguishable line styles/markers in addition to color. Legends let users select series where supported. A tooltip or accessible detail view shows time, amount, source, and applicable context. Keyboard and touch users need an equivalent to pointer hover.

Show missing observations and unsuitable data as gaps according to backend metadata. Do not connect an outage as though fresh prices were observed continuously. No smoothing or interpolation may change the represented facts. Axis labels and a disclosed scale prevent exaggerating small differences; a line-chart axis need not always start at zero, but the scale must be clear.

Include a text summary and accessible table/detail alternative for the meaningful data. Native uses the same backend series and summaries with the selected native renderer; importing the browser chart component is not the mobile design.

Buying signals show a statement, reason, current basis, historical period/statistic, and evidence limitation. Use wording such as “Below the recorded baseline for this period” rather than promising a future best buying time. Insufficient history produces an explicit state, not a neutral score that looks calculated.

Historical lows, baselines, and percentages must come from the backend. Illustrative screenshots/fixtures are visibly synthetic and never inserted into a real user's production history.

## 11. Tracking and freshness states

Keep independent conditions separate: saved-link lifecycle, match eligibility, collection outcome, availability, observation freshness, and personal alert status. A single green “Active” badge must not imply all of them are healthy.

| Condition | Example copy intent |
|---|---|
| No observation yet | No price recorded yet |
| Freshness expired | Last recorded price is outdated |
| Recent failed check | Latest check failed; previous price remains dated |
| Explicit out of stock | Store reported unavailable at the shown time |
| Personally paused | Tracking paused for this listing |
| Capacity/backoff delay | Next check delayed; timing is estimated |
| Store unavailable | Automated checks currently unavailable for this store |

Display absolute observation time with timezone context and optionally a relative label. Re-fetching the API does not change that timestamp. “Page refreshed” and “Price checked” are different events.

Requested intervals are labeled as requested frequency, subject to supported options and delays. Next-check times are estimates. A manual check action is shown only if release scope and capability support it; its pending state does not promise an immediate successful retailer fetch.

## 12. Alerts, destinations, and activity

Rule creation identifies the product, eligible-listing scope, condition, currency, destination, and relevant timing preferences. Threshold entry uses exact money validation. Explain historical-rule readiness without preventing unrelated catalog use.

Show saved, enabled, disabled, and unable-to-evaluate conditions clearly. If a destination is missing/unverified, explain what must happen before external alerts can operate. Do not present a saved rule as a message already sent.

Telegram linking explains the required bot interaction, shows the challenge/deep link only in the intended secure context, and waits for backend verification. Do not let a user-entered chat identifier appear verified. Provide cancel/retry/expiry states and return-to-app guidance.

Quiet hours show the account timezone and the final configured behavior. Avoid implying that price collection pauses during quiet hours unless the domain specification explicitly says so. Optional channels are hidden or clearly unavailable when not supported; WhatsApp/SMS/email/push are not assumed free working alternatives.

Activity distinguishes the price condition that qualified from each delivery outcome. “Accepted by Telegram” is not “Read.” Queued, deferred, failed, uncertain, canceled, and expired outcomes follow document 18/26.

Pause and disconnect confirmation explains effects on unsent work, while acknowledging that an already authorized external submission may still arrive. An optional test message is an explicit action with pending/result feedback, never a side effect of opening settings.

## 13. Authentication and onboarding

Provide the approved signup, login, verification, recovery, and logout flows with clear headings and minimal fields. Explain the email delivery dependency honestly; do not display “Email sent” as confirmed receipt or conceal a disabled verification route.

Support password managers, paste, autofill, and accessible OTP entry. Do not require users to memorize or manually transcribe credentials when supported assistance is available. Follow WCAG accessible-authentication guidance. [S07] A single accessible OTP field is preferable unless segmented fields preserve paste, focus, and screen-reader behavior.

Show verification/recovery expiry and resend availability based on server policy. Client countdowns are advisory; the server decides whether a challenge is valid. Error copy follows enumeration-safe responses defined by document 19/26.

On cold start, session verification unavailable is distinct from signed out. Show retry without exposing an unverified account's private catalog. On logout/account change, remove private content immediately under document 07. Never show another owner's cached product during navigation or authentication transitions.

Use a concise first-use guide: add a product, attach store links, review matching, connect Telegram, and enable an alert. Let users return later where the release allows it; no mandatory tutorial carousel is required. A public landing page, if included, uses synthetic examples and contains no private account data.

## 14. Forms, validation, and action feedback

Use persistent labels, useful descriptions, and explicit required/optional indications. Place units beside numeric inputs. Placeholder text supplements a label rather than replaces it. Validate at helpful points without showing errors before users have a chance to act.

Map server field errors to the relevant control and use a summary for multi-field failures. Focus the relevant error/summary after submission as appropriate. Keep safe unsaved values after ordinary failures; security-sensitive values follow document 19's handling rules.

Use specific buttons: “Save product,” “Add store link,” “Pause rule,” and “Disconnect Telegram.” Show pending state and prevent accidental duplicate submission. Do not report a successful save until the server confirms it.

Revision conflicts preserve the draft and explain that the saved version changed. Offer review of the latest data and deliberate retry/discard; do not silently overwrite either version. A lost response can mean the result is uncertain: reconcile using the API's idempotency/status contract.

Toasts complement persistent page/field feedback. Critical failures and actions requiring attention must remain discoverable after a toast disappears. Do not flood assistive technology with every poll result or repeated outage message.

## 15. Component interaction conventions

| Component | UX requirement |
|---|---|
| Product card/row | Clear detail navigation; nested actions are separate interactive controls |
| Price display | Currency/basis/freshness associated with amount; unknown is not zero |
| Status badge | Text meaning plus semantic cue; independent states remain distinguishable |
| Tabs | Labeled panels; predictable keyboard/native behavior |
| Dialog/sheet | Clear title, scoped task, usable cancel, safe focus/keyboard behavior |
| Menu | Secondary actions; no essential information available only inside it |
| Switch | Clear scope and state; show pending backend change where applicable |
| Empty/error panel | Explain this state and offer a relevant action |
| Chart controls | Accessible period/series selection and non-hover data access |
| Destructive confirmation | Name affected resource and concrete consequence |

Use dialogs for focused tasks and dedicated screens for long workflows. On web, modal behavior must manage initial focus, contained keyboard navigation, closing, background interaction, and sensible focus restoration in line with the WAI dialog pattern. [S02] Radix primitives require application-specific testing, not automatic conformance assumptions.

Do not nest buttons inside links or make a whole row's click handler swallow its child actions. Icon-only controls have accessible names. Native actions must not depend exclusively on swipe, long press, hover, or drag; provide visible equivalents.

Archiving/restoring, detaching a link, deleting an item, and disconnecting a destination are separate operations with separate consequences. Use confirmation where data loss or external effects warrant it, not for every harmless edit.

## 16. Accessibility acceptance target

Target WCAG 2.2 Level AA for web and corresponding accessible workflows on native, verified against the supported platform matrix. This is a design target, not a conformance claim. WCAG covers complete pages/processes; a passing component scan alone is insufficient. [S01]

Use semantic web controls and headings, meaningful names, visible keyboard focus, logical reading/focus order, and non-color status cues. Ensure important content is operable without a pointer and dynamic messages do not move focus unexpectedly. Apply the applicable WCAG criteria across complete journeys. [S01]

| Area | Required check |
|---|---|
| Text contrast | At least 4.5:1 for normal text and 3:1 for qualifying large text, subject to defined exceptions; measure both themes. [S04] |
| Controls/graphics | Meet applicable non-text contrast criteria; validate token pairs and focus indicators. [S01] |
| Web target size | Meet WCAG's 24-by-24 CSS-pixel minimum or its permitted spacing/other exceptions; choose larger touch targets as a project usability goal. [S05] |
| Reflow | Test narrow width and zoom without loss of ordinary content/actions. [S06] |
| Authentication | Password-manager/paste support and complete assisted entry/recovery workflows. [S07] |
| Native semantics | Configure accessible labels, roles, states, grouping, and announcements; verify actual screen-reader behavior. [S03] |

Document 21 defines the practical control sizes for each platform; do not equate CSS pixels and native layout units. Native testing includes text scaling, VoiceOver/TalkBack on the platforms actually supported, focus after navigation, and accessible error feedback. React Native provides platform-dependent accessibility APIs; behavior must be exercised rather than assumed identical. [S03]

Charts need readable summaries/data alternatives, and labels/line styles must work without relying only on hue. Prefer reduced-motion behavior for decorative transitions and avoid flashing or indefinite distracting effects. Record automated and manual evidence separately.

## 17. Loading, errors, and degraded operation

| State | Required experience |
|---|---|
| First load | Appropriately sized loading/skeleton state without fake product values |
| Refresh with cached data | Keep authorized content; show refresh separately |
| Empty catalog | Explain private saved list and offer Add product |
| Empty filtered result | Show active filters and Clear filters |
| No history | Explain when recording begins; no invented past data |
| Unsupported link | Preserve saved-link identity and explain lack of automated tracking |
| Store outage | Show affected state while other usable store entries remain available |
| Offline cached read | Label inability to refresh and retain real observation timestamps |
| Write failure/uncertainty | Preserve safe draft; retry/reconcile deliberately |
| Destination failure | Keep rule visible and provide destination repair action |

A network error is not an empty successful result. A partial comparison is not a full-market search. A failed recent check is not an out-of-stock observation. Display each distinction consistently across dashboard, cards, detail, and alerts.

The initial clients are online-first. Do not imply offline edits have been saved or will automatically synchronize later. Background cache refresh must not replace dirty form fields, shift the focused control, or abruptly reorder the visible list while a user is acting.

## 18. Content, images, motion, and privacy

Use plain, specific language. Prefer “Last recorded price,” “Latest check failed,” and “Delivery charge unknown” to ambiguous “Live price,” “Synced,” or “Total.” Explain uncertainty next to the data it affects. Store names and product titles are untrusted text rendered safely.

Synthetic copy examples below illustrate meaning, not actual prices or operations:

| Context | Example |
|---|---|
| Price caveat | “Observed on Amazon at 2:10 PM. Delivery charges are unknown.” |
| Historical signal | “Below the recorded baseline for the selected period.” |
| Missing history | “We need more valid observations to calculate this signal.” |
| Unsupported link | “Saved to your catalog. Automated tracking is unavailable for this store.” |
| Paused rule | “Rule paused. A message already submitted may still arrive.” |

Show currency unambiguously when more than one is possible. Respect configured locale/timezone without changing backend UTC facts. Pair relative dates with accessible absolute detail; do not omit timezone context from meaningful timing preferences.

Product imagery is optional supporting identity, never the only identifier. Use stable aspect ratios and fallbacks; missing images do not block use. Redundant images can be decorative; images conveying otherwise unavailable information need useful alternatives. External image loading/proxying follows the approved privacy and URL-access policy, not an unrestricted fetch shortcut.

Motion communicates a state transition and remains brief. Honor reduced-motion settings; avoid splash delays, autoplay decorative sequences, and animations on every price refetch. Literal durations belong in document 21.

Account/destination details are masked or limited where appropriate. Deep links, navigation history, screenshots used as evidence, and telemetry must exclude credentials/challenges and unnecessary private data. Device background-preview hiding, notification lock-screen content, and browser search-history handling require explicit platform/security decisions in documents 20, 23, and 24.

## 19. Acceptance matrix and agent workflow

Every included screen must demonstrate initial loading, successful populated content, meaningful empty state, validation failure, backend/network failure, and relevant degraded/disabled states. Test long names, multi-line attributes, large amounts, missing images, stale observations, conditional offers, many categories, and insufficient history.

| Journey | Critical evidence |
|---|---|
| Create item and attach links | Safe drafts, field feedback, partial success, unsupported/mismatch states |
| Compare same product | Variant identity, exclusions, currency/basis, unknown charges, source times |
| Inspect history | Range/coverage, gaps, aggregation, accessible data alternative |
| Configure alert | Rule scope, verified destination, readiness, quiet-hour timezone |
| Pause/archive/disconnect | Accurate lifecycle feedback and external-dispatch boundary |
| Edit from two clients | Conflict preserves draft and avoids silent overwrite |
| Authenticate/logout | Assisted entry, bootstrap failure, private-content removal |
| Navigate with assistive technology | Complete keyboard/screen-reader flow, focus, errors, and scaling |

Document 28 must freeze test procedures and documents 23–24 the supported browser/device matrix. Evidence identifies actual versions/devices, automated versus manual checks, fixtures versus real integrations, and remaining limitations. A screenshot alone does not prove interaction or accessibility behavior.

Agents read this document, tokens, component contracts, the assigned feature spec, and exact API schemas before implementation. Reuse existing components and states. Add no unsupported controls, sample production prices, independent status enums, or hardcoded design literals. If tokens/contracts are missing, record the dependency rather than invent a parallel design system.

Map flows to FR-CLIENT requirements and relevant AUTH/CAT/LINK/PRICE/HIST/ALERT/NOTIFY requirements in [32_Requirements_Traceability_Matrix.md](32_Requirements_Traceability_Matrix.md). Implementation progress requires actual acceptance evidence; authoring this file does not complete a phase.

## 20. Technical references and pending decisions

Official references checked on 2026-10-01:

- **S01:** [WCAG 2.2](https://www.w3.org/TR/WCAG22/) — web accessibility criteria and complete-process conformance.
- **S02:** [WAI modal dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) — dialog keyboard/focus behavior.
- **S03:** [React Native accessibility](https://reactnative.dev/docs/accessibility) — native accessibility properties and platform differences; consult the pinned release during implementation.
- **S04:** [Understanding text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) — contrast ratios and qualifying text.
- **S05:** [Understanding minimum target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) — size/spacing criteria and exceptions.
- **S06:** [Understanding reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) — narrow-width behavior and two-dimensional exceptions.
- **S07:** [Understanding accessible authentication](https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum.html) — assisted entry and authentication accessibility.

UX hierarchy, navigation choices, System-first theming, product states, and sample copy are project design decisions. Literal tokens, exact screen journeys, supported devices, theme synchronization, sensitive preview behavior, numeric performance budgets, and domain/auth policies remain assigned to their authoritative documents. No live store/channel availability or finished accessibility conformance is implied.
