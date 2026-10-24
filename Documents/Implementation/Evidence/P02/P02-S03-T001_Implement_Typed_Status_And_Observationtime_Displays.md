# P02-S03-T001 — Implement typed status and observation-time displays

Scope: web implementation; owner/date Codex, 2026-10-21. Reviewed parent: 7c87c0944a1e0227fa515eaaa7cb3e317d7034e4. Task/Scope trailers bind the committed implementation.

## Web implementation

Added separate typed tracking, data-use access, quality, availability, freshness and delivery presentations. The local view vocabulary is explicitly not an endpoint schema. Feature-owned adapters remain responsible for validated D26 DTOs and mapping current eligibility/permission; this task adds no endpoints, database model or authoritative eligibility calculation.

`StatusBadge` has explicit visible meaning and optional description association, token-owned semantic colors and no live-region/click behavior. `DomainStatusBadge` accepts dimension-specific known states. The unknown-value boundary refuses future, inherited, malformed and wrong-dimension values conservatively without echoing them. Provider acceptance names a bounded provider and explicitly leaves receipt/reading unconfirmed; it never labels a message delivered/read.

`ObservationTime` validates the existing portable Instant, retains the absolute datetime, renders an explicit timezone and labels missing/invalid times. Invalid requested zones explicitly fall back to UTC. Relative age uses only a supplied reference snapshot; no import/render timer, Date.now, request or freshness formula is used. Future/unknown reference clocks are labeled. `ObservationTimes` distinguishes last priced observation and latest check attempt. The synthetic gallery demonstrates an old observation remaining dated after a later failure; availability-only results must not replace the last priced timestamp.

## Verification and limits

Project-scoped Node 24.21.0 / pnpm 12.10.1; existing framework pins unchanged; no dependencies added. Focused unit suite: 34 cases PASS covering all 30 named states, unknown/prototype/wrong-dimension values, provider wording and malformed names, missing/invalid timestamps, timezone conversion/fallback, relative-time minute/day boundaries and a future/unknown reference clock. Strict web and root TypeScript PASS. Initial lint rejected a non-null assertion; replaced it with an explicit conservative fallback, without suppressing the rule.

Focused ESLint, Prettier and strict root/web TypeScript PASS. Actual gallery and production builds PASS, including generated-token checks and production graph/artifact exclusion. Complete Chromium built-gallery suite 40/40 PASS with one worker, zero retries, owned origins, denied API/provider dispatch and enforcing CSP. This includes three new DOM cases for independent/non-announcing dimensions, preserved observation age after a later failure, explicit unknown times, description association and both-theme 320px reflow. Ten existing axe scans reran successfully against the extended gallery; inconclusive/manual obligations remain open. Final dependency/emitted-import boundaries PASS (125 web / 1359 native graph sources). The 34 focused unit cases were rerun after the lint correction and passed. Unchanged preceding foundation tests are reused from P02-S02-T008, not claimed as newly run here.

Codex inspected actual [light](P02-S03-T001_Light_320.png) and [dark](P02-S03-T001_Dark_320.png) captures: all long labels, provider qualification and absolute times wrap without horizontal clipping. This artifact inspection is not manual screen-reader evidence. Staged `verify:records` and `git diff --cached --check` PASS before the task commit; existing original counts remain P02 4/22 and project 40/423.

Original P02-S03-T001 remains BLOCKED: native presentation and runtime, full D23 real browser/version/device coverage and manual accessibility remain unperformed. Narrator was explicitly deferred by the user. These synthetic primitive tests establish no real source access, account isolation integration, provider receipt or production service. Existing P02-S02-T008 coverage is reused only where unchanged; Firefox launch remains unavailable and was not retried.


Overall task: BLOCKED; native implementation/runtime and/or full browser/manual qualification remain pending. This scoped PASS earns no original task acceptance and enables only the explicitly listed downstream web scope. No live provider, emulator or deployment effect occurred.
