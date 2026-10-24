# P02-S01-T005 — Implement native token and theme adaptation

Owner/date: Codex; 2026-10-10 (Asia/Calcutta).
Reviewed parent: `347bdffca6ae3a3ad224b801af6d347813a497e0`; task change is staged and bound by its Task trailer.
Branch: `phase/02-design-system-and-shared-components`; phase-entry base: `a78c609aa320282b795c80c1e110d661661e293c`.
Scope: local synthetic presentation/foundation only; no provider, production, signing or deployment acceptance.

## Result — PARTIAL AUTOMATED PASS; TASK BLOCKED

Implemented numeric native StyleSheet mappings, content-driven 48-unit targets, responsive insets, safe-area-aware scrolling, navigation palette and status-bar icon intent. System/Light/Dark follows live OS changes; unspecified/null OS intent falls back to Light. Text scaling remains enabled by platform defaults; no web CSS, Radix, browser font family, authentication storage, request hook or signal calculation is imported.

The separate injected preference adapter uses pt.mobile.foundation.theme.v1 and stores only system/light/dark through AsyncStorage2.2.0. Writes are serialized; a delayed initial read cannot replace a newer choice; failed reads/writes remain usable without logging contents. Installed Expo57 bundledNativeModules.json specifies AsyncStorage2.2.0. Exact installation passed with strict peers and no forced peer option.

Actual automated results on Node24.21.0/pnpm12.10.1/Expo57.0.27/RN0.86.3: seven Jest/Expo rendered/native-adapter tests PASS, two suites (including unknown OS fallback, explicit/System, no fetch, delayed read, unmount, storage failures, serialized writes, numeric dimensions). Mobile strict TypeScript and ESLint PASS; repository format:check PASS after formatting the updated lockfile. Expo install --check PASS; actual Android Metro export PASS, 1352 bundled modules and source map. Actual boundary scan PASS: 123 web /1359 Metro sources, emitted/inert imports and negative graph fixtures. Lockfile semantic review preserved all 1083 preexisting package resolutions and every unrelated importer; only the two owned mobile dependencies were added. No database verification repeated because server/model code is unchanged.

## Android preflight and missing acceptance

Final workspace check: full `typecheck` PASS after the build-entry drift guard and native changes. That command validated the current generated CSS without writing it, emitted package declarations, and checked maintained API/worker/web/mobile/root source. Required runtime acceptance below is still unrun.

2026-10-10 Windows inspection: 7.83GiB usable RAM, eight logical CPUs, C:44.2GiB free, RAM typically 0.8–1.44GiB free; bounded saved preflight measured1.37GiB. Protected/local metadata: %LOCALAPPDATA%/PriceTracker/P02/preflight/P02-S01-T005.json. Existing emulator33.1.24 has no AVD/image; prior acceleration output does not establish a compatible API36 runtime. Official guidance rechecked: https://developer.android.com/studio/run/emulator and https://developer.android.com/studio/run/emulator-acceleration . The recommendation for best emulator experience is not treated as a hard proof of incompatibility.

After being asked about freeing memory, the user explicitly replied “Leave Android runtime verification pending”. No system-image download, AVD creation, emulator startup, phone selection or installation was performed. Actual both-theme Android chrome/safe-area/large-text inspection and TalkBack remain NOT RUN. Unit/Metro checks establish partial implementation only, so T005 is unchecked/BLOCKED under BLK-007 and DEC-029. T006/T007 and all remaining P02 task dependencies are not yet satisfied. No completion merge into main.

## Exact resumption procedure

When the user is ready, recheck resources/acceleration. Use only project-isolated official compatible emulator tools, one task-owned API36 x86_64 AVD with two CPUs and bounded memory, and a compatible official Expo Go. Keep tools, AVD and run ownership outside source under the P02 directory; Metro stays local. Confirm the created emulator serial before any install/reverse/start operation; never select an unrelated phone. Inspect Light/Dark/System, a live OS theme change, navigation/status icons and safe-area insets; increase font scale and rotate to inspect scrolling/wrapping. Capture actual synthetic screen evidence, then accept/commit T005 and create the galleries. The later Narrator/TalkBack gates require the user's observed review results. No BIOS/Hyper-V/global-Java changes, paid/cloud fallback or physical signing acceptance is implied.
