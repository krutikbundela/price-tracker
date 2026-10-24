# P02-S01-T006 — Create safe development galleries

Scope: web implementation; owner/date Codex, 2026-10-10. Reviewed parent: ad9f13d23888016530b37c39a13100063125a69e. Task/Scope trailers bind the committed implementation.

PASS: isolated web gallery is visibly synthetic, uses only local intent callbacks, and has a separate HTML/Vite entry and output. Production main imports no gallery or fixtures. Production and gallery actual build graphs are recorded separately so building the gallery cannot overwrite production-boundary evidence.

Actual pinned tools: Node 24.21.0, pnpm 12.10.1, TypeScript 6.0.3, Vite 8.3.4, React 19.2.3, Playwright 1.64.0. Global installations unchanged. No dependency added in this task.

Commands/results:

- build:gallery:web PASS, actual Vite build (24 modules); build:web PASS (124 transformed modules, production graph/assets exclusion).
- tsc -p apps/web --noEmit and tsc -p . --noEmit PASS; focused ESLint PASS.
- test:components:web PASS, two built Chromium tests under enforcing CSP and an origin/API dispatch guard: local callback count, both themes, 320px no overflow, no CSP errors.
- Vitest tests/web-artifacts.test.ts PASS, one test with independent positive source and negatives for empty graph, dev paths (Windows/POSIX), fixture/test-support exposure and malformed source.
- test:web-e2e PASS, five production-built Chromium tests including actual 404 for gallery.html and absence of synthetic controls, theme/storage/first paint and original inert shell.
- verify:boundaries PASS, AST/manifest/re-export/dynamic negatives, emitted inert imports and actual graphs: 123 web sources, 1359 retained Metro sources. No native source/behavior changed.
- format:check PASS after correcting Windows checkout line-ending drift. Added LF attributes only for maintained TS/TSX/JS/CJS/MJS/JSON/YAML; formatting normalization produced no substantive legacy source diff. The five immutable P00 MTS guard files were not rewritten.

Reviewed full diff, protected gallery artifacts in Git/Docker/ESLint ignores, and preserved production CSP. Root command wrappers propagate child failures. Native gallery, Android runtime, full real-browser matrix and manual assistive review NOT RUN. Exact web dependencies: P02-S01-T004 full acceptance, P01-S03-T003/T004 full acceptance. P02-S01-T005 native runtime is not consumed by this web gallery.


Overall task: BLOCKED; native implementation/runtime and/or full browser/manual qualification remain pending. This scoped PASS earns no original task acceptance and enables only the explicitly listed downstream web scope. No live provider, emulator or deployment effect occurred.
