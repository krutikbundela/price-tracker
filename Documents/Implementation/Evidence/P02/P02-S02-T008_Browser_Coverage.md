# P02-S02-T008 — Browser and accessibility coverage

Evidence dates: checks began 2026-10-11; records resumed 2026-10-21. Scope: synthetic built primitives only. Website qualification: OPEN.

| Target | Actual observed coverage | Outstanding |
|---|---|---|
| Playwright Chromium 156.0.8078.4, revision 1248 | Final 37 gallery tests and 5 production shell smoke tests PASS on 2026-10-21; one worker, enforcing CSP | Complete feature journeys and manual review |
| Installed Chrome 154.0.8037.98, Windows | Corrected 37-test gallery suite PASS on 2026-10-11; headless installed browser channel, zero skipped/flaky/unexpected | Stable release/version-row attribution, previous major, full journeys and manual review |
| Installed Edge 155.0.4283.45, Windows | Corrected 37-test gallery suite PASS on 2026-10-21; headless installed browser channel, zero skipped/flaky/unexpected | Stable release/version-row attribution, previous major, full journeys and manual review |
| Playwright Firefox 157.0, revision 1555 | Official download completed. Suite returned nonzero: Windows `browserType.launch: spawn UNKNOWN`; no component scenario executed. Bounded standalone checks on 2026-10-11 and after the 2026-10-21 environment refresh failed identically | Resolve the local executable-launch failure before rerunning; no global security/settings changes authorized |
| Playwright WebKit 27.2, revision 2370 | 37 gallery tests PASS, zero skipped/flaky/unexpected, enforcing CSP | Engine coverage is separate from Safari; complete journeys and manual review remain open |
| Firefox stable/ESR | NOT RUN | Actual corresponding browser versions and journeys |
| Safari macOS current/previous | NOT RUN; no Apple runtime supplied | Actual supported macOS/Safari coverage and VoiceOver |
| Chrome Android / Safari iOS | NOT RUN; no real device supplied | Actual phone-browser coverage |
| Windows Narrator | NOT RUN; user explicitly left review pending | Follow the [review procedure](P02-S02-T008_Manual_Web_Review_Procedure.md), record human observations |
| Native app / TalkBack | Deferred by website-first scope | Separate native obligations; no emulator now |

Ten axe 4.13 scans cover default, dialog, confirmation, menu and error/conflict/uncertain states in both themes. Automated violations are zero after fixes. Reported inconclusive categories include `aria-prohibited-attr`, `aria-hidden-focus`, `color-contrast` and `aria-valid-attr-value`; these are unresolved review items, not accepted accessibility outcomes. Full scanner reports remain in ignored run-owned output. Existing exact token-contrast and keyboard tests provide only their separately recorded evidence.

No disabled axe rules or element exclusions. Initial scans exposed invalid status semantics on an aside and the menu portal outside a landmark. Corrected the notice wrapper and labeled portal region; rerun scans passed. Check failures were retained until corrected. Screen-reader, zoom and actual input-method observations cannot be inferred from scan or screenshot results.

WebKit additionally exposed Zod's unsafe-eval capability probe. Both composition roots now initialize supported interpreted validation before schemas. A new test captures CSP events before initial load, then validates forms/money and opens/closes a dialog; no product violation is permitted. Playwright's WebKit screenshot routine independently injects/removes `body {}` for animation synchronization and is blocked by CSP. Captures are separate from strict product-CSP checks; no application violation is filtered. A field-demo blur-validation layout shift also caused pointer-up to target the parent instead of the refresh button. Deliberate submit validation keeps feedback geometry stable; the original draft-preservation/refresh assertions passed unchanged after the fix.

Installed browser channels use isolated Playwright contexts; existing user browser profiles are not used. Test servers bind only to run-owned loopback ports, refuse occupied ports, and stop through the runner. Provider/API egress is denied in the gallery tests. No current/previous stable claim is inferred solely from an installed executable version.

An Edge run begun on 2026-10-11 spanned the environment date change to 2026-10-21 and reported a timeout after a roughly ten-day elapsed interval. It was incomplete and earned no acceptance. A fresh 2026-10-21 run passed all 37 tests with the original deadlines and no retries. Earlier dated evidence is retained as historical evidence, not backdated to the resumption day.
