# 21 — Design Tokens

## Personal Price Tracker

| Field | Value |
|---|---|
| Version | 1.0.0 |
| Date | 2026-10-02 |
| Status | Proposed implementation baseline; application and device acceptance NOT RUN |
| Intended location | `Documents/21_Design_Tokens.md` |
| Source package | `packages/design-tokens/` — `@price-tracker/design-tokens` |
| Consumers | React web and React Native mobile; no backend presentation dependency |
| Themes | System preference, Light, Dark |
| Cost | System fonts, local build tools, existing infrastructure; no required paid assets or service |

## 1. Purpose and authority

Define one set of visual values for the private shopping catalog, product comparison, history, alerts, authentication, and settings. Agents must reuse these tokens so web and mobile share visual meaning without forcing DOM components into native screens.

Read [AGENTS.md](../AGENTS.md), [documentation index](README.md), [stack](03_Tech_Stack.md), [project structure](04_Project_Structure.md), [state architecture](07_State_Management_Architecture.md), and [UI/UX guidelines](08_UI_UX_Guidelines.md) first. The supplied Saar files illustrate documentation structure; their palettes, screens, and task status are not this application's design.

This document owns exact visual values, names, units, theme aliases, and permitted combinations. [22_Component_Documentation.md](22_Component_Documentation.md) owns reusable component interfaces and interaction states. [23_Web_Application_Spec.md](23_Web_Application_Spec.md) and [24_Mobile_Application_and_Distribution_Spec.md](24_Mobile_Application_and_Distribution_Spec.md) own screens, supported platforms, theme preference persistence, and platform integration. Referenced documents may still be pending.

Domain specifications 13–20 and exact contracts 25–26 determine eligibility, freshness, signal readiness, authentication, and delivery outcomes. Tokens never compute those facts. A change to color must not change a buying signal or expose a different account's data.

Values below are project design decisions, suitable for implementation planning. Authoring them does not establish a completed design-system sprint, working component library, or accessibility conformance.

## 2. Design direction

Use a restrained teal action color, neutral surfaces, rounded containers, clear text hierarchy, and modest elevation. Product identity and dated price evidence take priority over decoration. Status colors support explicit labels; charts use independent series colors.

Both themes have equal functionality. Do not introduce bright promotional banners, gradients behind financial data, store-colored action buttons, or a delay before the catalog becomes usable. Do not fetch fonts, images, or icon sprites from a third-party CDN.

Essential price caveats, variant differences, observation timestamps, and delivery uncertainty remain readable. Compact layouts reduce whitespace before they reduce text size or target size.

## 3. Token layers and naming

| Layer | Example | Usage |
|---|---|---|
| Primitive | `palette.teal700`, `space.4` | Literal values defined once in the package |
| Semantic | `color.action.background`, `color.text.secondary` | Theme-resolved role consumed by components |
| Structural | `layout.pageInset.compact`, `size.control.default` | Shared layout/control measurements |
| Platform representation | CSS custom property or typed numeric native value | Generated/adapted from the same canonical source |

Use dot-separated names in documentation and typed exports. CSS names use the `--pt-` prefix and replace dots with hyphens: `color.text.primary` becomes `--pt-color-text-primary`. Chart array slots map to `--pt-chart-series-1` through `--pt-chart-series-8`.

Primitive palette names describe color/value, not business state. If two semantic roles currently share a literal, retain both aliases so they can evolve independently. A color listed here is a canonical palette entry; identical hex values do not require duplicate primitive definitions.

Do not use arbitrary hex strings, Tailwind default color utilities, local spacing scales, or private copies of themes in feature code. Intentional computed geometry, safe-area values, platform hairlines, and backend-derived chart coordinates are exceptions, not new token families. A needed new visual role must be added here and to the shared package before repeated use.

## 4. Base colors and theme aliases

All colors are opaque sRGB hex unless explicitly marked RGBA. Components use semantic roles, not raw palette names.

| Semantic token | Light | Dark | Purpose |
|---|---|---|---|
| `color.background.page` | `#F8FAFC` | `#0F172A` | Application canvas |
| `color.background.surface` | `#FFFFFF` | `#1E293B` | Cards, fields, dialogs, chart plot |
| `color.background.raised` | `#F1F5F9` | `#334155` | Secondary section, hover row, raised neutral area |
| `color.text.primary` | `#0F172A` | `#F8FAFC` | Product titles, amounts, headings |
| `color.text.secondary` | `#475569` | `#CBD5E1` | Supporting evidence and body detail |
| `color.text.tertiary` | `#526179` | `#B0BECF` | Timestamps, helper text, placeholder text |
| `color.border.subtle` | `#CBD5E1` | `#475569` | Decorative separators only |
| `color.border.control` | `#64748B` | `#94A3B8` | Field/control boundary where identification requires it |
| `color.action.background` | `#0F766E` | `#5EEAD4` | Primary action fill |
| `color.action.hover` | `#115E59` | `#99F6E4` | Web pointer hover |
| `color.action.pressed` | `#134E4A` | `#2DD4BF` | Pressed action fill |
| `color.action.foreground` | `#FFFFFF` | `#0F172A` | Text/icon on all three action fills |
| `color.link` | `#0F766E` | `#5EEAD4` | Link text on neutral surfaces |
| `color.focus` | `#0F766E` | `#5EEAD4` | Focus ring against neutral backgrounds |
| `color.selection.background` | `#F0FDFA` | `#134E4A` | Selected row/navigation background |
| `color.selection.foreground` | `#115E59` | `#99F6E4` | Selected text/icon |
| `color.selection.border` | `#0F766E` | `#5EEAD4` | Selected outline/indicator |
| `color.disabled.background` | `#E2E8F0` | `#334155` | Inactive control fill |
| `color.disabled.foreground` | `#475569` | `#CBD5E1` | Inactive text, still deliberately readable |
| `color.disabled.border` | `#94A3B8` | `#64748B` | Inactive boundary |
| `color.overlay.scrim` | `rgba(15,23,42,0.48)` | `rgba(0,0,0,0.64)` | Behind modal/sheet; never a text background |
| `color.skeleton.base` | `#E2E8F0` | `#334155` | Static loading placeholder |
| `color.skeleton.highlight` | `#CBD5E1` | `#475569` | Reserved loading variation; no shimmer required |

`color.text.tertiary` is meaningful text, not an opacity treatment. Do not apply an additional opacity to it. `color.border.subtle` does not identify an input, selected control, focus, or meaningful chart line by itself. Disabled controls must expose their disabled state and an adjacent explanation where needed; do not make active helper text look disabled.

On status-tinted surfaces use that status's foreground. On a primary action fill use `color.action.foreground`, not ordinary primary text. Token combinations outside the permitted pairs require a new contrast check.

## 5. Status colors and their limits

| Family | Token suffix | Light | Dark |
|---|---|---|---|
| Success | `.background` | `#F0FDF4` | `#052E16` |
| Success | `.foreground` | `#166534` | `#BBF7D0` |
| Success | `.border` | `#15803D` | `#4ADE80` |
| Warning | `.background` | `#FFFBEB` | `#451A03` |
| Warning | `.foreground` | `#78350F` | `#FDE68A` |
| Warning | `.border` | `#B45309` | `#FBBF24` |
| Error | `.background` | `#FFF1F2` | `#4C0519` |
| Error | `.foreground` | `#9F1239` | `#FECDD3` |
| Error | `.border` | `#BE123C` | `#FB7185` |
| Info | `.background` | `#EFF6FF` | `#172554` |
| Info | `.foreground` | `#1E40AF` | `#BFDBFE` |
| Info | `.border` | `#1D4ED8` | `#60A5FA` |
| Neutral | `.background` | `#F1F5F9` | `#334155` |
| Neutral | `.foreground` | `#475569` | `#CBD5E1` |
| Neutral | `.border` | `#64748B` | `#94A3B8` |

Full names follow `color.status.success.background` and equivalent families. Destructive buttons use `color.destructive.background`: light `#BE123C`, dark `#FDA4AF`; hover: light `#9F1239`, dark `#FECDD3`; pressed: light `#881337`, dark `#FB7185`; foreground: light `#FFFFFF`, dark `#4C0519`. They require explicit destructive labels and the confirmation policy in the relevant journey; red is not confirmation.

The following mappings are presentation guidance, not backend enums or an exhaustive domain schema:

| Condition | Family and non-color cue | Meaning preserved |
|---|---|---|
| Eligible below-baseline signal | Success + downward-price indicator and explicit statement | Based on the specified recorded baseline, not a future guarantee |
| Verified destination / provider acceptance | Success + check icon and precise label | “Accepted by Telegram” does not mean read |
| Saved but unvalidated link / paused tracking | Neutral + link/pause symbol and label | Saving does not activate collection |
| Insufficient history | Info + information symbol and label | No calculated buying signal available |
| Collection queued or rule awaiting evaluation | Info + pending symbol and label | No successful check or message implied |
| Stale price / capacity delay / uncertain delivery | Warning + clock/question symbol and label | Preserve observation time and uncertainty |
| Rejected URL / match mismatch / definitive failed delivery | Error + warning/error symbol and label | Explain affected operation and available correction |
| Explicit out of stock | Neutral + unavailable symbol and label | Availability observation, not an extraction failure |

Render collection outcome, freshness, availability, match eligibility, personal tracking, and delivery separately when relevant. Never collapse them into one “Active” pill. Pending rendering must not start a store check, send a message, or trigger a private-data bootstrap.

## 6. Contrast policy and measured pairs

The web target in document 08 follows WCAG 2.2 AA. Normal text needs at least 4.5:1; qualifying large text may use 3:1. This project keeps its listed text pairs at 4.5:1 or more rather than relying on large-text exceptions. Applicable control boundaries and meaningful graphics need 3:1 against adjacent backgrounds. Color must accompany another meaningful cue. These are separate checks from complete interaction accessibility. [S01, S02]

Contrast is computed from the opaque sRGB values using relative luminance and `(lighter + 0.05) / (darker + 0.05)`. Evaluate full-precision ratios before rounding; a displayed 4.50 cannot rescue a failing unrounded value. Semi-transparent layers require compositing over every permitted underlying background.

The table records document-authoring calculations. Neutral minima cover page, surface, and raised. Status minima cover the corresponding status background. Chart minima cover the surface plot. Focus minimum covers neutral backgrounds with the ring separation in section 13.

| Pair group | Light minimum | Dark minimum | Required |
|---|---:|---:|---:|
| Primary text / neutral | 16.30:1 | 9.90:1 | 4.5:1 |
| Secondary text / neutral | 6.92:1 | 6.97:1 | 4.5:1 |
| Tertiary text / neutral | 5.73:1 | 5.48:1 | 4.5:1 |
| Control border / neutral | 4.34:1 | 4.04:1 | 3:1 |
| Focus ring / neutral | 5.00:1 | 7.00:1 | 3:1 |
| Primary-action text / default, hover, pressed | 5.47:1 | 9.59:1 | 4.5:1 |
| Success foreground / success background | 6.81:1 | 12.30:1 | 4.5:1 |
| Warning foreground / warning background | 8.75:1 | 12.03:1 | 4.5:1 |
| Error foreground / error background | 7.30:1 | 11.08:1 | 4.5:1 |
| Info foreground / info background | 8.01:1 | 10.34:1 | 4.5:1 |
| Chart series / surface | 5.36:1 | 7.92:1 | 3:1 |

These calculations do not prove rendered conformance. Implementation must check hover/pressed/selected/destructive combinations, outlines on tinted panels, browser forced colors, native rendering, and composited overlays. Do not lower foreground opacity, put text directly on images, or introduce a tinted background without checking the resulting pair. Borders in the table are only the specified neutral control borders.

## 7. Typography

Use installed system fonts. Web sans stack is `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`. Web code/diagnostic stack is `ui-monospace, SFMono-Regular, Consolas, monospace`; it is not for normal product names or prices. Native body text uses the platform default font by leaving `fontFamily` unset. Do not assign the web font-family string to React Native.

Each token contains base font size, base line height, weight, and letter spacing. Web emits size in rem at the reference root size of 16 CSS pixels and line height as the given unitless ratio. Native receives numeric base fontSize/lineHeight and string fontWeight; platform text scaling remains enabled. Equal base numbers do not establish identical physical measurements or glyph metrics.

| Typography token | Base size | Base line height | Ratio | Weight | Use |
|---|---:|---:|---:|---:|---|
| `type.caption` | 12 | 18 | 1.5 | 400 | Optional, nonessential auxiliary detail only |
| `type.meta` | 14 | 21 | 1.5 | 400 | Dates, caveats, help, small data labels |
| `type.label` | 14 | 21 | 1.5 | 600 | Form labels and compact headings |
| `type.body` | 16 | 24 | 1.5 | 400 | Default reading text and input text |
| `type.bodyStrong` | 16 | 24 | 1.5 | 600 | Emphasis and primary control labels |
| `type.section` | 20 | 28 | 1.4 | 600 | Section heading |
| `type.page` | 28 | 35 | 1.25 | 700 | Screen/page title |
| `type.price` | 24 | 30 | 1.25 | 700 | Prominent observed amount |
| `type.priceLarge` | 32 | 40 | 1.25 | 700 | Product-detail amount when space permits |

Letter spacing is `0` for all baseline tokens. Additional weight aliases are `font.weight.regular=400`, `medium=500`, `semibold=600`, `bold=700`; native converts them to the corresponding weight strings. No extra-light essential text or forced uppercase body labels.

Prices use tabular numerals where the actual system font/platform supports them: web `font-variant-numeric: tabular-nums`, native a supported `fontVariant` setting verified on the pinned runtime. Fallback is aligned layout with the readable system font, not a paid font or altered amount. Currency and exact money formatting follow documents 16/26, never token arithmetic.

Freshness, source, fees, conditions, validation errors, and variant differences use at least `type.meta`; body/input text defaults to `type.body`. At narrow widths switch `type.priceLarge` to `type.price`, then wrap or stack. Do not shrink a long amount below the selected readable style. Essential content must not depend on hover to reveal truncation.

## 8. Text scaling and localization

Keep the web root at the user-agent/default percentage rather than forcing a pixel size; rem tokens follow user text preferences. Layout containers use min-height or content height. Support the text-spacing overrides covered by WCAG, including increased line, paragraph, letter, and word spacing, without clipped text or lost controls. [S03]

Native `allowFontScaling` remains true. Do not impose an app-wide maximum multiplier or enable automatic text shrinking to maintain a fixed layout. Platform Text APIs and actual font metrics govern scaling; verify that line height scales appropriately without multiplying an already scaled value again. Wrapping and vertical growth are the fallback. The eventual native device matrix must include large supported accessibility settings. [S07]

Use logical start/end spacing, locale-aware money/date formatting, and content that can wrap. Layout direction is supplied by the platform/application, not token names. Translating text must not change backend UTC timestamps or money values. Test long product names, INR grouping, large amounts, mixed punctuation, and unbroken URL labels. Do not use unsafe URL text as a style, class, or font identifier.

## 9. Spacing and padding

Canonical space values are base layout numbers. Web spacing emits rem as `value / 16`; native emits numeric layout units. No device pixel-ratio multiplication.

| Token | Base value | Web rem |
|---|---:|---:|
| `space.0` | 0 | 0 |
| `space.0_5` | 2 | 0.125 |
| `space.1` | 4 | 0.25 |
| `space.2` | 8 | 0.5 |
| `space.3` | 12 | 0.75 |
| `space.4` | 16 | 1 |
| `space.5` | 20 | 1.25 |
| `space.6` | 24 | 1.5 |
| `space.8` | 32 | 2 |
| `space.10` | 40 | 2.5 |
| `space.12` | 48 | 3 |
| `space.16` | 64 | 4 |

| Structural alias | Value | Purpose |
|---|---:|---|
| `layout.pageInset.compact` | 16 | Narrow web/native content inset |
| `layout.pageInset.medium` | 24 | Intermediate content inset |
| `layout.pageInset.wide` | 32 | Wide web content inset |
| `layout.sectionGap` | 24 | Sections within a page |
| `layout.stackGap` | 16 | Cards or major form groups |
| `layout.fieldGap` | 16 | Form field blocks |
| `layout.labelGap` | 8 | Label-to-control/help separation |
| `layout.inlineGap` | 8 | Icon/label and related controls |
| `layout.cardPadding.compact` | 16 | Narrow cards |
| `layout.cardPadding.default` | 24 | Wide cards |
| `layout.controlPaddingInline` | 16 | Default action/input horizontal padding |
| `layout.controlPaddingBlock` | 12 | Default action/input vertical padding |

Section gaps and card padding may differ where a component contract explicitly selects an existing token. Do not nest padding repeatedly until comparison content becomes unusably narrow. Safe-area and keyboard insets are runtime geometry applied once by the relevant container, not values added to every card.

## 10. Responsive layout values

Breakpoints express available content space, not device identity. The web baseline uses media-query minimum widths in CSS pixels; root font changes do not silently redefine these thresholds. Native compares logical available container width after safe-area insets. Do not infer width from physical screen pixels.

| Token | Threshold | Intended adaptation |
|---|---:|---|
| `breakpoint.compact` | 0 | Stack ordinary content; narrow navigation pattern |
| `breakpoint.medium` | 640 | More spacious content and wrapping action groups where they fit |
| `breakpoint.wide` | 1024 | Persistent web navigation and optional two-column detail |
| `breakpoint.expanded` | 1440 | Wider catalog working area within the content maximum |

Intervals are `[0,640)`, `[640,1024)`, `[1024,1440)`, and `1440+`. Values are starting layout gates, not permission to keep two columns when text or navigation makes them unreadable. Test immediately below and at each transition. Native navigation remains a platform decision in document 24 rather than a web sidebar copied at 1024.

| Layout token | Base value | Rule |
|---|---:|---|
| `layout.contentMax` | 1280 | Web main content maximum, excluding navigation |
| `layout.readingMax` | 720 | Long prose/standard form maximum |
| `layout.authMax` | 440 | Auth card content maximum |
| `layout.sidebarWidth` | 240 | Wide web navigation rail |
| `layout.detailMainMin` | 480 | Minimum available main-column width before stacking |
| `layout.detailAsideMin` | 320 | Minimum available supporting-column width before stacking |
| `layout.columnGap` | 24 | Wide content columns |
| `layout.dialogMax` | 560 | Ordinary dialog preferred maximum width |
| `layout.dialogWideMax` | 800 | Larger review dialog only when justified |
| `layout.chartMinHeight` | 240 | Minimum readable plot container height |

Web maximum widths emit rem as `value / 16`; they are maxima within `width: 100%`, not minimum viewport widths. Dialog width is no greater than available width minus two current page insets. Its content scrolls within available viewport/keyboard height. Native dialogs and sheets use platform primitives and the same readable limits where applicable; no global fixed sheet height is implied.

Ordinary web content must reflow at 320 CSS pixels. Two-dimensional charts/tables can use a contained presentation and an accessible alternative, not whole-page overflow. [S04] Main/subpanel minimums are tested after navigation, padding, and gaps; a nominal wide viewport alone cannot justify a split layout.

## 11. Control dimensions and touch areas

| Token | Web | Native | Usage |
|---|---:|---:|---|
| `size.control.default` | 48 | 48 | Default minimum action/input block size |
| `size.control.compact` | 40 | Not selected | Dense fine-pointer web toolbars only |
| `size.target.minimum` | 44 | 48 | Project minimum independent action hit area |
| `size.icon.small` | 16 | 16 | Nonessential inline decoration |
| `size.icon.default` | 20 | 20 | Button/status icon |
| `size.icon.large` | 24 | 24 | Navigation/empty-state supporting icon |
| `size.indicator` | 20 | 24 | Checkbox/radio visual indicator; enclosing target is larger |
| `size.avatar` | 40 | 40 | Optional neutral account placeholder |
| `size.productImage` | 64 | 64 | Local product placeholder/approved image slot |

Web dimensions emit rem; native dimensions use logical numeric units. Minimum targets are width and height requirements for the actual activation area. Web compact controls can have a 40-unit visual region inside a nonoverlapping 44-unit target; if this cannot be achieved, use the default control. Coarse-pointer web switches to 48-unit minimum targets regardless of viewport width. Native never uses the compact web variant.

The 44/48 project values are usability choices and must not be described as WCAG's universal minimum. WCAG 2.2 AA has a 24-by-24 CSS-pixel criterion with specified exceptions; inline text links are assessed under the appropriate criterion rather than stretched into oversized paragraphs. [S05]

`hitSlop` cannot extend beyond a clipped parent, overlap another active control, or establish inaccessible focus geometry. Make the actual native layout target large enough where possible. Control height grows for scaled/wrapped text; table/list row height is content-driven. Spinner placement and text must not shift or lose an action's accessible name.

## 12. Borders, corners, and elevation

| Token | Value | Usage |
|---|---:|---|
| `border.width.default` | 1 | Fields, cards, ordinary outlines |
| `border.width.emphasis` | 2 | Selected or error boundary where specified |
| `radius.none` | 0 | Plot clipping or square structural edge |
| `radius.small` | 4 | Small visual marker |
| `radius.control` | 8 | Buttons, inputs, menus |
| `radius.card` | 12 | Product cards and panels |
| `radius.dialog` | 16 | Dialog/sheet exposed corners |
| `radius.pill` | 9999 | Status pill; content determines height |

Border widths use CSS px on web, native numeric units on mobile; decorative native dividers may use the platform hairline after testing. Radii emit rem on web and numeric values on native. Pills and cards do not clip an external focus outline. Essential field identification uses `color.border.control`; decorative card borders may use subtle.

Web shadow tokens use CSS-pixel geometry. They are not focus rings or meaningful control boundaries:

| Level | Light shadow | Dark shadow |
|---|---|---|
| `elevation.none` | `none` | `none` |
| `elevation.low` | `0 1px 3px 0 rgba(15,23,42,0.10)` | `0 1px 3px 0 rgba(0,0,0,0.24)` |
| `elevation.medium` | `0 4px 12px 0 rgba(15,23,42,0.14)` | `0 4px 12px 0 rgba(0,0,0,0.32)` |
| `elevation.high` | `0 12px 32px 0 rgba(15,23,42,0.18)` | `0 12px 32px 0 rgba(0,0,0,0.40)` |

Native elevation records deliberately use platform-specific mappings:

| Level | iOS offset / radius | iOS opacity Light / Dark | Android elevation |
|---|---|---|---:|
| None | `(0,0)` / 0 | 0 / 0 | 0 |
| Low | `(0,1)` / 2 | 0.10 / 0.24 | 2 |
| Medium | `(0,4)` / 6 | 0.14 / 0.32 | 6 |
| High | `(0,12)` / 16 | 0.18 / 0.40 | 12 |

iOS shadowColor is `#0F172A` in Light and `#000000` in Dark. Android appearance is not an exact translation of CSS or iOS shadows; retain surface/border hierarchy if the platform changes shadow rendering. Put shadows on an outer wrapper and clipping on an inner container when needed. Verify the selected native APIs against the pinned runtime; no experimental renderer assumption is required by these token values.

## 13. Focus, selection, and interaction

Web focus tokens: `focus.width=3px`, `focus.offset=2px`, `focus.color=color.focus`. Use a visible outline with a neutral separating gap for filled buttons and tinted panels. On neutral surfaces the ring uses the measured pairs in section 6; another surrounding surface requires validation or a neutral halo wrapper.

Use `:focus-visible` for intentional keyboard indication without removing user-agent focus before the replacement works. Links remain identifiable through underlining or another documented non-color cue. Selected navigation has an indicator and programmatic current state; selected fields/items expose their own appropriate semantics.

Native default accessible focus follows platform behavior. Custom keyboard focus, where supported, uses a tested visible boundary; do not emulate DOM focus CSS or assume a painted border becomes a screen-reader focus indicator.

A disabled action uses the dedicated tokens at full opacity and appropriate disabled semantics. A pending action keeps its identity, prevents unintended repeated submission according to its component contract, and exposes progress text/state. Hover is an enhancement for pointer devices; every action remains discoverable by keyboard and touch.

## 14. Layering

| Layer token | Web z-index | Purpose |
|---|---:|---|
| `layer.base` | 0 | Normal content |
| `layer.sticky` | 10 | Sticky heading/navigation within its layout |
| `layer.dropdown` | 20 | Menu/popover within the correct overlay root |
| `layer.modal` | 30 | Modal overlay container; scrim and dialog ordered internally |
| `layer.modalPopover` | 40 | Select/menu opened inside the active modal |
| `layer.toast` | 50 | Nonblocking transient notice |
| `layer.tooltip` | 60 | Accessible supporting tooltip |

These values order web content only when it participates in the intended stacking context. Portals belong to the appropriate overlay/focus root; a dropdown in a dialog must not render into a lower page layer. Native modal/navigation layering is platform-managed; zIndex alone is not a global cross-screen solution.

Toasts and tooltips must not conceal focus, validation messages, modal actions, or private-content shutdown. Persistent operational failures belong in their relevant screen, not an endless stack of transient notices. No layer reveals a previous owner's cached content during authentication transitions.

## 15. Motion and loading

| Token | Value | Use |
|---|---|---|
| `motion.duration.instant` | 0 ms | Immediate state change |
| `motion.duration.fast` | 120 ms | Small opacity/color feedback |
| `motion.duration.standard` | 180 ms | Modest control disclosure |
| `motion.duration.overlay` | 220 ms | Optional dialog/sheet visual entrance |
| `motion.easing.standard` | `cubic-bezier(0.2,0,0,1)` | Ordinary transition |
| `motion.easing.linear` | `linear` | Progress rotation only when necessary |
| `motion.spinnerPeriod` | 1000 ms | Ordinary indeterminate progress cycle |
| `motion.reducedDuration` | 0 ms | Remove optional animated motion |

Use web reduced-motion media queries and native accessibility APIs, including changes while the app is running. Disable chart entrance animation, shimmer, parallax, animated reordering, and smooth scrolling under reduced motion. Represent indeterminate work with a static progress symbol and visible loading text when rotation is disabled. Nonanimated progress must still update state. [S06, S08]

Client renderers adapt easing values; the shared package must not import a native animation library to construct an easing function. Do not animate every price refetch or impose an artificial splash duration. Credential clearing, logout, ownership changes, expired private access, and deletion hide private content immediately; visual exit effects cannot delay that boundary.

Baseline skeletons are static, never contain fake prices, and reserve only realistic space. No token delays submission, retries a request, or starts background collection. Network/job timing policies belong in documents 15, 18, and 19.

## 16. Chart tokens

The plot background is `color.background.surface`. Labels use `color.text.secondary` and at least `type.meta`. Decorative grid lines use `color.border.subtle`; axes needed to interpret the plot use `color.border.control`. An optional backend-defined baseline uses `color.text.secondary`, a `4 4` dashed stroke, and an explicit legend label.

| Slot | Light | Dark | Dash pattern | Marker |
|---|---|---|---|---|
| 1 | `#0F766E` | `#5EEAD4` | Solid | Circle |
| 2 | `#6D28D9` | `#C4B5FD` | `6 3` | Square |
| 3 | `#1D4ED8` | `#93C5FD` | `2 3` | Triangle |
| 4 | `#9A3412` | `#FDBA74` | `8 3 2 3` | Diamond |
| 5 | `#A21CAF` | `#F0ABFC` | `10 4` | Cross |
| 6 | `#3F6212` | `#BEF264` | `3 3 9 3` | Plus |
| 7 | `#334155` | `#CBD5E1` | `1 3` | Hexagon |
| 8 | `#0E7490` | `#67E8F9` | `12 3 2 3 2 3` | Hollow circle |

Names are `chart.series.1.color`, `.dash`, `.marker`, and equivalent slots. Dash numbers are renderer-local plot units, not rem; native SVG converts them using its own plot geometry. `chart.strokeWidth=2`, `chart.selectedStrokeWidth=3`, `chart.markerSize=6`, `chart.selectedMarkerSize=8`; marker size is the nominal bounding size, not an interactive target.

Assign a stable slot to each selected target ID within the current chart context. Sorting a legend or refreshing data must not swap identities. Theme changes preserve slots and stroke patterns. Do not hardcode “Amazon is teal” or imply a color means a store is validated. The chart API limit in document 17 is at most eight targets; if a caller exceeds that limit, request a valid selection rather than silently merging or dropping series.

Hue alone does not distinguish all eight series. Use labels, dashes, markers, selection emphasis, and a text/table alternative. Dense crossings and overlapping equal prices require accessible source-specific detail; the palette does not guarantee 3:1 between every pair of intersecting lines. Hover-only tiny markers are not the sole selection mechanism.

Draw only backend series and gaps from document 17. No smoothing, connecting null gaps, fabricated observations, or client-derived baseline. `chart.areaFillOpacity=0` in the baseline to avoid ambiguous blended areas; tooltips use an opaque surface, primary/secondary text, control border, and medium elevation. Rendering colors cannot change eligibility or freshness.

## 17. Theme resolution and preference boundaries

Theme mode is a client presentation value: `system`, `light`, or `dark`. Resolved theme is only `light` or `dark`. On first use, System is the default. In System mode subscribe to platform changes; explicit Light/Dark ignore OS color changes until the user selects System again.

Web uses the browser color-scheme preference when no explicit choice exists. Native uses the runtime color-scheme hook; if it returns no preference, resolve to Light. [S09] Apply the resolved theme to system chrome where supported and to chart/overlay backgrounds. A resolved Dark screen with a Light portal is a defect.

Documents 23/24 must freeze device-local versus account-synchronized persistence before implementing the setting. This document defines no new database field, account API, storage key, or sync endpoint. If the setting is device-local, keep its stored value nonsecret and minimal. If account-synchronized, owner-scope its loading and clear owner-derived state on logout according to document 07.

Initialization may use a permitted nonsecret preference before private API calls. Missing/invalid preference resolves to System. Do not block authentication on a preference read failure. Server-rendered HTML, if introduced later, needs a CSP-compatible initialization strategy; do not insert an inline script by default. First paint, overlays, and native chrome must be verified for theme consistency, not claimed from a token table.

## 18. Shared package and web consumption

Follow the package layout in document 04:

| File | Responsibility |
|---|---|
| `src/colors.ts` | Canonical palette, status families, chart color/shape records |
| `src/typography.ts` | Font stacks, base text records, weights |
| `src/spacing.ts` | Spaces, layout, controls, radii, borders, layers, motion and platform elevation records |
| `src/themes.ts` | Light/Dark semantic alias resolution and typed theme exports |
| `src/index.ts` | Public, side-effect-free typed exports |
| `src/web.css` | Generated CSS custom properties for both themes |
| `package.json` | Private package; typed entry and explicit CSS export |

The grouping in `spacing.ts` avoids unrequested structural churn; split it into focused token modules only when an implementation task justifies the change and updates document 04. The package imports no React, React Native, DOM runtime, server, database, auth, network, or environment-secret modules. No components or preference store live here.

Implementation must designate the typed canonical records as the source of truth and generate `web.css` deterministically. A local generation/check script may live under `packages/design-tokens/scripts/`; exact command wiring belongs in the assigned phase and document 27. Generated CSS is not hand-edited. Preserve token identifiers in native and CSS exports; unresolved aliases, cycles, duplicate CSS names, or missing theme roles fail the build.

Web application `theme.css` maps generated properties into Tailwind 4 semantic utilities. Theme variables that reference other CSS custom properties use `@theme inline`; raw theme overrides live in ordinary selectors rather than nested `@theme` declarations. [S10] The following is a specification example, not an implemented file:

```css
/* Shared generated CSS provides the complete token set. */
:root { --pt-color-background-surface: #FFFFFF; }
:root[data-theme="dark"] { --pt-color-background-surface: #1E293B; }

/* Web adapter, after importing generated tokens. */
@theme inline {
  --color-surface: var(--pt-color-background-surface);
  --color-content: var(--pt-color-text-primary);
  --color-action: var(--pt-color-action-background);
  --color-on-action: var(--pt-color-action-foreground);
}
```

The snippet is partial: generation must supply every role, not just surface. The web adapter controls selectors for the mode resolved in section 17, including an OS fallback when no explicit theme attribute is set. Tailwind utility discovery must use static semantic class names or documented mappings; do not build utility strings from product titles or arbitrary user input.

Import generated CSS once through the approved web entry/theme chain. Export native numeric records through the TypeScript entry; mobile must never import CSS. Default Tailwind theme utilities may remain installed, but feature code uses the project's semantic utility layer for governed values. Token emission cannot weaken the CSP in document 20; script execution exceptions are not a styling solution.

## 19. Native adaptation and platform differences

Native screens consume the resolved typed theme through the application theme context and use `StyleSheet` or memoized style factories. Native numeric spacing is not a CSS string; web shadow syntax and rem values cannot be passed to native styles. A theme change invalidates styles and SVG colors without refetching history or recomputing business signals.

Borders, shadows, navigation bars, keyboard avoidance, safe areas, accessibility focus, and status-bar colors need platform adapters in the mobile application. Shared tokens express intent and base values; the adapter provides tested platform behavior. No NativeWind, browser Radix import, or second shared component framework is introduced.

Keep theme/preference state apart from credentials and TanStack Query server data. Store no prices or destination secrets in theme persistence. Missing account verification continues to gate private screens regardless of how quickly a theme renders.

## 20. Change control and agent rules

1. Read the authoritative documents and the existing package before adding a token or component literal.
2. Reuse a semantic role that matches the meaning; do not select a color because it resembles a screenshot.
3. For a new role, document purpose, exact units, both theme values, allowed backgrounds, platform mappings, and applicable contrast/non-color checks.
4. Update canonical records, deterministic CSS generation, component references, and documentation together.
5. Record compatibility and token version changes in the implementation decision log when it exists. Do not mark a phase done without its applicable checks.

The baseline token contract is version `1.0.0`. Additive roles are minor changes; compatible value corrections are patch changes; removed/renamed roles or changed units are major changes. A value correction still requires visual/contrast review, even if semver-compatible. During a rename, keep a deprecated alias for a documented transition; never silently reuse a removed name for a different meaning.

Do not expose token version as an account credential, API permission, or source-policy version. Installed mobile clients retain their bundled values; a server release cannot assume they automatically receive a new palette. Domain API compatibility remains governed by documents 24–26.

## 21. Verification and acceptance evidence

Document-authoring checks: token naming and references inspected; opaque contrast minima calculated locally using the listed values. These checks are separate from implementation acceptance, which is **NOT RUN**.

That table is the authoring baseline. Subsequent canonical-token/web-theme and scoped component checks are recorded in the [P02 phase](Implementation/Phase_02_Design_System_and_Shared_Components.md) and [web state inventory](Implementation/Evidence/P02/P02-S03-T006_Web_State_Coverage.md). Native runtime, full browser/version and manual checks remain open; scoped web results do not qualify the full matrix below.

| Gate | Required evidence | Status |
|---|---|---|
| Canonical generation | Re-running generation produces no difference; all aliases resolve, units are correct, both theme key sets match | NOT RUN |
| Import boundary | Native entry resolves without CSS/DOM; web CSS and typed exports resolve; no server/network dependency | NOT RUN |
| Pair registry | Full-precision checks for permitted text, action/destructive states, selected states, controls, chart strokes, focus and composites | NOT RUN |
| Component gallery | Synthetic fixtures cover both themes, default/hover/focus/pressed/disabled/pending/error/selected states | NOT RUN |
| Responsive web | 320 CSS px, breakpoint boundaries, zoom, text enlargement/spacing, long names and amounts, no lost ordinary actions | NOT RUN |
| Native usability | Supported platforms/devices, large text, keyboard, safe areas, TalkBack/VoiceOver, dark portals/chrome | NOT RUN |
| Motion | Preference toggled during a session; optional animations absent; progress and immediate privacy transitions remain correct | NOT RUN |
| Chart distinction | Eight labeled series, coincident values, gaps, legend/selection, keyboard/touch detail and text alternative | NOT RUN |
| Web platform modes | Enforcing CSP, forced colors, focus ring separation, system-theme change, input autofill and validation | NOT RUN |
| Privacy | A-to-B account switch and logout hide prior private data immediately; preference/theme changes do not request retailer pages or send messages | NOT RUN |

Use only synthetic UI fixtures. A gallery can show state shapes without pretending stores are enabled or that messages were accepted in production. Automated pair/generation checks are necessary for a shared token contract; they must catch mismatched exports and inaccessible combinations, not simply assert that a constant equals itself. UI behavior still needs runtime and manual evidence.

Map to `NFR-009`, `NFR-001`, `NFR-004`, `NFR-014`, `NFR-015`, and applicable client requirements in [02_Features_and_Requirements.md](02_Features_and_Requirements.md) through [32_Requirements_Traceability_Matrix.md](32_Requirements_Traceability_Matrix.md). Record actual browser/device versions, task identifiers, outcomes, and limitations under implementation evidence. No real notification or live store test is required to validate a palette.

## 22. Dependencies and unresolved release choices

| Dependency/decision | Owner | Effect on implementation |
|---|---|---|
| Component contracts and keyboard/focus states | Document 22 | Tokens can be implemented independently; reusable controls require their behavior contract |
| Theme persistence and initialization | Documents 23/24 | No invented sync endpoint or storage contract; freeze choice before implementing setting |
| Browser/device and native accessibility matrix | Documents 23/24/28 | Limits any release conformance claim |
| Actual money/status DTOs and permissions | Documents 25/26 and domain specs | Never fabricate API enum strings or compute signal eligibility in token code |
| Allowed local asset handling and enforced CSP | Documents 20/29 | Placeholder/system-font baseline is independent of external product images |
| Progress/task gates and traceability | Implementation files and document 32 | Authored design values are not implemented feature progress |

No paid design software, font service, remote image proxy subscription, or commercial component kit is a prerequisite. Mobile distribution and signing costs remain governed by documents 11/24; the existence of native tokens does not establish free release on every platform.

## 23. Official references

Sources checked on 2026-10-02. Numeric palettes, spacing, typography, targets, breakpoints, shadows, layering, and version policy are project choices. The sources explain relevant standards or platform mechanisms; they do not endorse this palette or prove the app passes acceptance.

| ID | Official reference | Scope |
|---|---|---|
| S01 | [W3C text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) | Text criteria and sRGB calculation |
| S02 | [W3C non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) | Controls and meaningful graphics |
| S03 | [W3C text spacing](https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html) | User spacing overrides |
| S04 | [W3C reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) | Narrow layout and two-dimensional exceptions |
| S05 | [W3C minimum target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) | Pointer targets and exceptions |
| S06 | [MDN reduced-motion preference](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion) | Web preference mechanism |
| S07 | [React Native Text](https://reactnative.dev/docs/text) | Text scaling and text properties |
| S08 | [React Native AccessibilityInfo](https://reactnative.dev/docs/accessibilityinfo) | Native motion preferences and events |
| S09 | [React Native useColorScheme](https://reactnative.dev/docs/usecolorscheme) | Platform theme preference |
| S10 | [Tailwind theme variables](https://tailwindcss.com/docs/theme) | Semantic theme-variable mapping |

