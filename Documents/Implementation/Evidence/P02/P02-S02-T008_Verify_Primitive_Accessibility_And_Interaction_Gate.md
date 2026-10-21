# P02-S02-T008 — Verify primitive accessibility and interaction gate

Scope: web implementation; owner/date Codex, 2026-10-21. Reviewed parent: 318bc1b9a20e0c5aef97fccbb781770ce93eab8b. Task/Scope trailers bind the committed implementation.

## Implemented scope

Built-gallery primitive verification, exact axe 4.13.0 pin, serial browser-channel selection and an explicit failing-runner sentinel. Tests enforce the existing CSP and deny unexpected provider/API egress. The milestone gate requires nonempty functional discovery, static checks, unit tests, built gallery and production shell checks, boundaries, and an observed deliberate nonzero runner result.

Scanner findings corrected notice semantics and the menu portal's missing landmark. WebKit exposed an initial Zod capability probe: web composition roots now select interpreted validation before schema construction. No CSP directive was relaxed. Its screenshot tool's temporary injected stylesheet is distinguished by running product CSP assertions separately from capture. A synthetic form blur-validation layout shift was corrected with deliberate submit validation; original draft preservation assertions remain intact. The final static run also caught and corrected the CSP test's Window-property type declaration without weakening its runtime assertion.

## Actual verification

Checks began 2026-10-11; final Chromium/static gate and resumed Edge checks ran 2026-10-21. Project-scoped Node 24.21.0 / pnpm 12.10.1, one test worker, zero retries. Global tooling unchanged. Frozen-lockfile installation passed after adding the single exact accessibility dependency. See the browser record for exact executable versions and open qualification rows.

`node .local/web-first/run.mjs run verify:web --milestone P02-primitives` completed with exit 0 on 2026-10-21: token drift, format, ESLint, strict workspace TypeScript including lightweight native compatibility, positive/negative dependency boundaries and inert emitted imports PASS; unit suite 15 files / 42 tests PASS; actual gallery and production builds PASS; production graph/artifact exclusion PASS; Chromium gallery 37/37 and production shell 5/5 PASS. The explicit component sentinel failed nonzero for `DELIBERATE_COMPONENT_RUNNER_FAILURE`, which the gate required and accepted. Final actual graphs: 125 web / 1359 native sources. No missing script, empty discovery or unavailable browser was silently skipped by this invocation; this gate declares Chromium implementation coverage, not full website qualification.

One preceding run stopped on the emitted-import subprocess's existing 20-second deadline (null exit status, no diagnostic output). A separate diagnostic completed with inert imports intact; the clean gate rerun retained the original deadline and passed that boundary check. The failed run earned no acceptance. No timeout increase, test suppression or global process cleanup was used.

- WebKit 27.2: corrected gallery 37/37 PASS, enforcing CSP.
- Installed Chrome 154.0.8037.98: corrected gallery 37/37 PASS.
- Installed Edge 155.0.4283.45: fresh resumed gallery 37/37 PASS. The interrupted run spanning the environment date change earned no acceptance.
- Firefox 157.0 revision 1555 downloaded through the pinned official Playwright downloader, but Windows launch returned `spawn UNKNOWN`. No component scenario ran. A bounded preflight reproduced the failure on both dates; no unsupported cause is asserted and no security/system setting was changed.
- Ten nonempty axe scans across five presentations and both themes have zero automated violations after fixes, without rule/element exclusions. Inconclusive rule results remain human review obligations.
- Codex visually inspected the generated light/dark dialog captures at 320 by 720 pixels: dialog content, wrapping and controls fit the viewport. This is artifact inspection, not Narrator or human accessibility review.

Procedures and limitations: [browser coverage](P02-S02-T008_Browser_Coverage.md), [manual review](P02-S02-T008_Manual_Web_Review_Procedure.md). The user explicitly left Narrator review pending; no human observations are claimed. Engine results do not establish actual Safari/phone/current-and-previous release coverage. Native primitive/runtime/TalkBack acceptance remains deferred. Gallery and fixtures remain outside production artifacts.


Staged `verify:records` and `git diff --cached --check` PASS before commit. Original accepted counts remain 40/423, P02 4/22; task contracts, immutable P00 guard checks, scoped dependencies, evidence links and provisional commit coverage remain enforced.

Overall task: BLOCKED; native implementation/runtime and/or full browser/manual qualification remain pending. This scoped PASS earns no original task acceptance and enables only the explicitly listed downstream web scope. No live provider, emulator or deployment effect occurred.
