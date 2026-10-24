# P02-S03-T006 — Web-foundation browser coverage

Date: 2026-10-24. Scope: synthetic reusable web components under enforcing CSP; one worker, zero retries and original deadlines. This is implementation coverage, not completed D23 release qualification.

| Target | Executed result | Remaining qualification |
|---|---|---|
| Installed Chrome155.0.8059.86, Windows | Complete65-case gallery PASS through Playwright's installed Chrome channel | Current/previous stable attribution, full feature journeys and human review |
| Installed Edge155.0.4283.62, Windows | Complete65-case gallery PASS through Playwright's installed Edge channel | Current/previous stable attribution, full feature journeys and human review |
| Playwright WebKit27.2 | Complete64-case gallery PASS; after adding the inert-markup scenario, all13 affected chart cases PASS. The52 other cases are unchanged and their valid results are reused, covering65 distinct cases | Engine coverage is separate from actual macOS Safari and VoiceOver |
| Playwright Chromium156.0.8078.4, revision1248 | Complete65-case gallery and5-case production shell PASS in the aggregate gate | Complete feature journeys, real-browser rows and human review remain separate |
| Playwright Firefox157/revision1555 | NOT RUN here; earlier bounded launches failed with Windows spawn UNKNOWN, without executing scenarios. No relevant launch-condition change is known, so it was not retried | Resolve executable-launch condition, then run actual scenarios; no global security/settings change |
| Firefox stable/ESR | NOT RUN | Corresponding exact browser versions and scenarios |
| Safari macOS current/previous | NOT RUN; no supplied Apple runtime | Real Safari and applicable VoiceOver review |
| Chrome Android / Safari iOS | NOT RUN; no supplied real phone browser | Corresponding real-device coverage |
| Windows Narrator | NOT RUN; explicitly deferred by the user | Observed human review using the expanded procedure |
| Native UI / TalkBack | Deferred; no emulator | Native controls/chart, runtime and separate signed-device obligations |

Installed Chrome/Edge use isolated headless browser contexts and run-owned loopback servers. No user browser profile is reused, no default-browser/global trust setting is changed, and gallery routes deny non-owned origins and all API/provider requests. Exact runtime versions above supersede no historical record: Chrome154.0.8037.98 and Edge155.0.4283.45 in earlier primitive evidence remain dated historical results.

Both themes have axe scans of default, modal, confirmation, menu, error and open-chart states without disabled rules. Zero automated violations is not human accessibility acceptance. Inconclusive findings remain open. Keyboard/focus,320px reflow, enlarged text, text spacing, forced colors, reduced motion and the exact chart alternative have separately attributable checks. The chart's decorative SVG has equivalent keyboard/touch HTML controls and data rather than inaccessible marker buttons.

Failures were investigated and retained: the initial WebKit chart run exposed a test that hard-coded black CanvasText, while dark WebKit correctly used white. The oracle now compares with an independent system-color probe. The expanded run then exposed a test reading slot text before waiting for hydration; it now waits for the required eight entries before taking the comparison snapshot. Application behavior and deadlines were not relaxed. The corrected complete WebKit suite passed. A later final-gallery chart run passed all13 cases, including escaped hostile source/variant markup, both themes, context cleanup and failed lazy-renderer fallback.

Prior [primitive browser evidence](P02-S02-T008_Browser_Coverage.md), the [manual procedure](P02-S02-T008_Manual_Web_Review_Procedure.md), [state inventory](P02-S03-T006_Web_State_Coverage.md) and owning primary task evidence retain exact boundaries. Automated engines do not replace missing physical browsers, assistive technology or future real-backend journeys.
