# P02-S02-T001 — Implement action controls and safe links

Scope: web implementation; owner/date Codex, 2026-10-10. Reviewed parent: 8c7180ea8795bfdfd546ab3a3d85161f78b2f5c4. Task/Scope trailers bind the committed implementation.

Web implementation PASS for D22 sections 4–7 / D08 keyboard and target obligations. Added separate web ActionButton, IconButton and AppLink controls, compiled semantic-token styling and synthetic examples. No API, router, database or provider behavior was added.

Controls default to non-submit buttons; explicit submit type has no onActivate callback and delegates the guarded intent to the form controller. Actual disabled semantics block unavailable controls; focused busy controls preserve their action text and block click/keyboard activation. The demonstration controller also guards repeated requestSubmit calls independently of the button. Icon actions require a nonempty name. Variants use canonical colors, focus, spacing and minimum 44px/default 48px target tokens; coarse pointer uses 48px. Labels wrap rather than truncate.

AppLink delegates external syntax to the existing portable SafeUrl boundary and accepts only the documented static app path allowlist. Dynamic resource navigation will be added by its owning route task. External navigation is explicitly labeled, isolated with noopener/noreferrer, and uses no-referrer. This is no DNS/store permission assertion; feature adapters must supply policy-approved sanitized destinations. No credentials or query parameters are appended.

Verification: strict web and root TypeScript PASS; focused ESLint/Prettier PASS. One unit case independently exercises unsafe schemes, userinfo, local destinations, fragments, protocol-relative inputs and unapproved app returns. Six built-gallery Chromium tests PASS, including three action tests: click/Enter/Space counts, disabled/busy refusal, one guarded submit, accessible names/link isolation, all variants/long labels/minimum targets at 320px in both themes. Test route guards deny API/provider traffic. Production build and actual artifact exclusion PASS; boundary checks PASS at 123 web/1359 retained Metro sources. Five production-built Chromium tests PASS. Tests ran serially using pinned Node 24.21.0 / pnpm 12.10.1 / React 19.2.3 / Vite 8.3.4 / Playwright 1.64.0.

Visual inspection of actual 320px captures confirms wrapping, readable variants and clearly identified external navigation. [Light](P02-S02-T001_Light_320.png), [Dark](P02-S02-T001_Dark_320.png). Gallery spacing/layout is refined in the next owning layout task. Native controls, actual Narrator/VoiceOver review and full browser matrix remain unrun. Existing token/theme evidence remains valid; no shared native code or dependency pins changed.

During strict verification the root non-JSX test project correctly rejected a direct unit-test import of AppLink.tsx. Extracted its pure navigation boundary into link-destination.ts, rather than widening compiler settings. Root/web strict checks, the boundary unit test, actual gallery build and affected browser checks passed after that correction.


Overall task: BLOCKED; native implementation/runtime and/or full browser/manual qualification remain pending. This scoped PASS earns no original task acceptance and enables only the explicitly listed downstream web scope. No live provider, emulator or deployment effect occurred.
