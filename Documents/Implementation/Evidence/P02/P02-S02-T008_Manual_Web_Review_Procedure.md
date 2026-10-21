# P02-S02-T008 — Manual web review procedure

Status: NOT RUN; requires observed human results. This procedure is not acceptance evidence.

From the project-pinned terminal at the repository root, run `pnpm build:gallery:web`, then `pnpm exec tsx tests/e2e/support/serve-web.ts 4173 gallery`. An occupied port must fail; do not attach to another server. Open `http://127.0.0.1:4173/gallery.html` in your chosen local browser. This built synthetic gallery uses enforcing CSP, local callbacks and no account/provider service. Stop the owned server with Ctrl+C when finished. Do not use real personal data in fields.

Record date, reviewer, Windows version, browser exact version, Narrator version/settings and theme. Start Narrator with Windows+Ctrl+Enter if available. Check both themes:

1. Navigate headings and landmarks. Confirm labels, reading order and the synthetic-data explanation are understandable.
2. Tab through buttons, disabled/busy actions, links, text/select/checkbox/switch fields. Confirm names, purpose, checked/required/error states and visible focus; activate once and confirm one local intent.
3. Submit the synthetic field form empty. Confirm error summary and field descriptions are announced; follow each error link and correct it. Type/paste a Unicode draft without unintended submission. Check the money examples distinguish blank, zero, invalid and exact maximum values.
4. Open the synthetic dialog. Confirm title/description and meaningful initial focus, contained Tab/Shift+Tab, scrollable long content, Escape and return focus. Remove the trigger and confirm fallback focus. In confirmation, confirm least-destructive initial focus and that pending/uncertain dismissal never announces cancellation.
5. In tabs, use arrows to move without activation, then Enter/Space to select. Confirm hidden-panel controls are absent. Open the menu with the keyboard, skip disabled actions and dismiss with Escape. Confirm scope-labeled pagination without invented totals.
6. Exercise ordinary failure, revision conflict and uncertain write. Confirm safe drafts remain, review/discard are deliberate, notices do not repeat without changes, and uncertainty offers outcome checking rather than unconditional resend.
7. Queue a private callback, make a draft/selection/notice, then replace the synthetic owner or its generation and deliver the callback. Confirm old content is absent. Modal-open replacement is covered separately by the automated coordinator test; do not click through an active modal.
8. Check 320 CSS-pixel reflow, 200%/400% zoom where feasible, Windows high contrast/forced colors, enlarged text and reduced motion. Record clipped text, lost focus or unreadable states with reproducible steps.

Return PASS/FAIL/NOT RUN for each step and describe observed defects. Automated axe/keyboard checks cannot supply these observations. Apple Safari/VoiceOver and actual phone-browser rows remain separate. Android app/TalkBack review is deferred; do not start an emulator.

History/chart alternatives are added and reviewed under their owning later P02 tasks; this procedure currently covers implemented primitives only.
