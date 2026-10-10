# P02-S01-T007 — Verify token and theme gate

Scope: web implementation; owner/date Codex, 2026-10-10. Reviewed parent: 624b23f0939734dd876d34d3af330113688aa591. Task/Scope trailers bind the committed implementation.

Web implementation gate PASS on Windows with pinned Node 24.21.0, pnpm 12.10.1, TypeScript 6.0.3, Vite 8.3.4 and Playwright 1.64.0. No database or provider action.

Procedure: `pnpm verify:web --milestone P02-theme` serially ran read-only token drift, format/lint/full strict workspace typecheck (including retained native source), boundary checks, 12 unit files / 34 assertions, both actual gallery/production builds, 3 gallery Chromium tests and 5 production Chromium tests. All passed. Boundary graph checks passed at 123 production web and 1359 retained Metro sources. Token tests independently calculate full-precision contrast and validate canonical records, aliases and all eight chart slots. Unit theme checks cover failed storage, invalid preference, subscription cleanup and OS changes.

Built-browser checks cover external initialization before React, reload, actual cross-tab preference updates, portal-root inheritance, both themes, no API/provider dispatch and enforcing CSP. Added breakpoint tests at 320/639/640/1023/1024 CSS pixels, doubled root text with WCAG text-spacing values, forced-colors focus and reduced-motion rules. All 3 gallery tests passed. The explicit unknown-milestone invocation returned nonzero. Focused ESLint and Prettier checks for the gate/new test passed after final edits.

Visual review: inspected actual Chromium light/dark 320x720 captures. Heading, long synthetic description, preference control and local callback text wrap without horizontal clipping. [Light capture](P02-S01-T007_Light_320.png), [Dark capture](P02-S01-T007_Dark_320.png). The gallery's initial demonstration button is replaced by governed controls in its owning next task; this gate covers tokens/theme adapters, not final component accessibility.

Coverage limitation: only Chromium automation is currently installed. Firefox/WebKit automation, actual Chrome/Edge version rows, Firefox stable/ESR, Safari/macOS, Chrome/Android, Safari/iOS and guided Narrator/VoiceOver reviews remain unqualified. No Android runtime or TalkBack result. A passing implementation command explicitly reports these limitations; it is not `verify:website` or full phase completion. Detailed local command output is retained in ignored `.local/web-first/t007-gate.log`; recorded procedures and committed screenshots are the portable primary evidence.


Overall task: BLOCKED; native implementation/runtime and/or full browser/manual qualification remain pending. This scoped PASS earns no original task acceptance and enables only the explicitly listed downstream web scope. No live provider, emulator or deployment effect occurred.
