# P01-S01-T002 — Toolchain Matrix

Date: 2026-10-08. Owner: Codex. Result: PASS (resolution); installation/build validation belongs to subsequent tasks.

| Tool/package | Exact selected version |
|---|---|
| pnpm | 12.10.1 |
| typescript | 6.0.3 |
| fastify | 5.12.5 |
| zod | 4.6.5 |
| vite | 8.3.4 |
| expo | 57.0.27 |
| react-native | 0.86.3 |
| react | 19.2.3 |
| react-dom | 19.2.3 |
| drizzle-orm | 0.45.4 |
| drizzle-kit | 0.31.11 |
| pg | 8.23.1 |
| pg-boss | 12.37.1 |
| vitest | 5.0.3 |
| jest-expo | 57.0.5 |
| prettier | 3.9.9 |
| eslint | 10.12.0 |
| @vitejs/plugin-react | 6.1.2 |
| @fastify/swagger | 9.9.1 |
| fastify-type-provider-zod | 7.0.0 |
| @eslint/js | 10.0.1 |
| typescript-eslint | 8.71.1 |
| @types/node | 24.19.1 |
| @types/react | 19.2.18 |
| @types/react-dom | 19.2.7 |
| @types/pg | 8.23.1 |
| @playwright/test | 1.64.0 |
| @testing-library/react | 16.3.3 |
| @testing-library/react-native | 13.3.3 |
| jest | 29.7.0 |
| expo-doctor | 1.20.4 |
| tsx | 4.23.15 |
| expo-router | 57.0.25 |
| react-native-safe-area-context | 5.7.0 |
| react-native-screens | 4.26.0 |
| @expo/metro-runtime | 57.0.16 |
| react-test-renderer | 19.2.3 |
| @react-native/jest-preset | 0.86.3 |
| @types/react-test-renderer | 19.1.0 |
| node | 24.21.0 |
| postgresql | 18.6 |

## Resolution and verification

Registry metadata was fetched directly from https://registry.npmjs.org and peer/engine ranges reviewed. Node 24.21.0 Windows archive was downloaded from https://nodejs.org/dist/v24.21.0/ and SHA256 compared with the official SHASUMS256.txt; the portable binary reports v24.21.0. Project-scoped pnpm 12.10.1 installation completed outside source. Global tools were preserved.

Official compatibility sources reviewed on this date: [Expo SDK 57](https://docs.expo.dev/versions/v57.0.0/), [Expo monorepos](https://docs.expo.dev/guides/monorepos/), [pnpm installation](https://pnpm.io/installation), [Fastify LTS](https://fastify.dev/docs/latest/Reference/LTS/), [Drizzle migrations](https://orm.drizzle.team/docs/migrations), [PostgreSQL Windows binaries](https://www.postgresql.org/download/windows/). Expo's exact package commit bundledNativeModules map was inspected.

TypeScript latest 7.0.2 is outside typescript-eslint 8.71.1's supported <6.1 range; stable compatible 6.0.3 is selected. Native React/renderer remain 19.2.3 as a unit. Optional react-server-dom-webpack is omitted: its patched 19.2.4 peer requires React >=19.2.4 and server components are not in this foundation. Automatic peer installation is disabled; mandatory peers must be explicitly present. No forced peer override or SDK upgrade.

Windows-only local verification scope; no JDK/SDK upgrade, physical phone, signing or macOS/iOS build is established. Protected metadata/tools are outside source. Reviewed identity: b88a1c8 plus this scoped uncommitted version/evidence diff. Next: S01-T003 frozen workspace install and strict tooling.

### Installation peer review

Initial strict install correctly failed: Jest30 exceeds jest-expo watcher peer support, expo-linking and native drawer peers were missing, and pg-boss requires OpenTelemetry API. Selected Jest29.7.0 and explicit Expo-map native peers plus @opentelemetry/api1.9.0. No peer checks disabled. Subsequent installation verifies this resolution.

Frozen mandatory peer additions: expo-linking 57.0.12, expo-constants 57.0.21, @expo/log-box 57.0.4, react-native-gesture-handler 2.32.0, react-native-reanimated 4.5.1, react-native-worklets 0.10.1, @react-native/metro-config 0.86.3 and @jest/globals 29.7.0. These are explicit in manifests/lockfile. @testing-library/react from the selected family inventory is not installed in this foundation; the built browser smoke uses Playwright and native render uses RNTL. Final fresh frozen install, actual consumer builds and Expo's 21 checks passed; see S03-T005/T006 for execution proof.
