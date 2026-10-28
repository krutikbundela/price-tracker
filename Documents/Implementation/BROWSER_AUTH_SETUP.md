# Isolated browser authentication checks

P03-S02-T002 supplies explicit browser bootstrap/login/logout composition. Exact route/DTO/cookie rules remain in D19/D25/D26. The ordinary process root still omits auth dependencies and stays not-ready for missing future controls; these checks do not enable production private access or mail. No production account, default password or verification bypass is introduced.

Use the pinned Node/pnpm and guarded PostgreSQL setup in the root README. Browser protocol integration requires an already installed OpenSSL3 CLI and the explicitly installed Playwright Chromium engine. The local verified generator is OpenSSL3.3.0; the test reports its actual version. It uses an explicit generated configuration and only creates one-day loopback test certificates. `openssl` is resolved from PATH; if needed, set `PRICE_TRACKER_TEST_OPENSSL_PATH` to an existing executable for this test command. This is a test-only variable, deliberately outside the production `PT_` configuration namespace. No tool, browser or package is downloaded by tests. A missing generator/engine is a failed prerequisite, not a skipped pass.

```powershell
./scripts/pnpm.ps1 run typecheck
./scripts/pnpm.ps1 exec vitest run --config vitest.integration.config.ts packages/server/tests/browser-auth.integration.test.ts --reporter verbose
```

The harness provisions a verified run-owned database, writes its canonical loopback HTTPS origin through the protected fixture configuration, generates synthetic account verifiers and composes the actual API/services. Generated key, certificate and CLI configuration stay inside that run's protected directory. The API listener binds only127.0.0.1 with bounded timeouts. The raw TLS client and new managed Chromium context accept only this harness's self-signed certificate; they change no user/system trust store. Chromium routing rejects other origins. There is no provider access, tunnel or device installation.

The synthetic entry `/__owned_auth_harness` exists only in test composition and enforces same-origin CSP. It verifies actual browser cookie/header behavior; it is not the website account UI. The test browser/profile, HTTPS listener, API and DB resources are closed through their owned handles. Exact generated TLS files are removed before the guarded run cleanup. Never target an unrelated existing process, browser profile or database.

Bootstrap uses memory-only CSRF and separate anonymous versus coordination cookies. Login consumes the anonymous proof inside session issuance; stale context/hash completion cannot issue. Logout fences pending login even without valid access. Web responses explicitly serialize their safe DTOs; generic service-response serialization refuses. Future ordinary private unsafe routes must use the family-only CSRF authorization port and revalidate lifecycle/revision again at their own effect commit. Anonymous CSRF cannot authorize private mutations.

Real-browser version coverage, Safari/VoiceOver, Narrator, phone transport and complete website journeys retain their owning gates. Chromium engine evidence does not substitute for those checks. Existing-host HTTPS, actual verification/recovery mailbox receipt and deployment remain unavailable prerequisites. The user explicitly deferred manual accessibility and Android runtime review; no emulator is needed for these protocol checks.

## Shared API native boundary

P03-S02-T003 additionally supplies explicit NativeAuthService composition for POST `/api/v1/auth/native/login` and GET `/api/v1/auth/native/session`. The default process omits these dependencies too. Native public login requires the literal marker and no prior bearer. Access discovery requires its actual access credential; it cannot use renewal/web credentials, an owner header, browser metadata or app cookies as authority. Native login returns only its documented native credential DTO; discovery returns no secrets and neither emits browser cookies.

The injected `createNativeAuthClient` uses credentials omit, redirect error, fixed HTTPS configuration, exact200 success and strict DTO decoding. It stores no token or response, adds no automatic password retry and preserves uncertain submissions. Discovery omits the account header only because its exact contract establishes the actual owner. Ordinary private routes retain their mismatch header and ownership checks. Controller/SecureStore/renewal and real native request behavior remain separate tasks.

```powershell
./scripts/pnpm.ps1 exec vitest run --config vitest.integration.config.ts packages/server/tests/native-auth.integration.test.ts packages/server/tests/browser-auth.integration.test.ts --reporter verbose
```

Both adapter families share pre-parse durable ingress and safe protocol errors; unknown query fields, unsupported body media and implicit auth HEAD aliases are refused. These harness checks use synthetic accounts, actual PostgreSQL and owned TLS wire requests; an injected client-to-API bridge is recorded as such. None is an emulator, physical phone, keychain test or distribution acceptance.

## Renewal primitives and maintenance

P03-S02-T004 adds strict RenewInput/NativeRenewInput and an explicitly injected RenewalService; it registers no route. Its input ticket is network-admitted only. Composition must let the service classify from the actual renewal verifier before charging the family budget, including replay; a preclassified anonymous ticket fails closed. No caller-supplied owner establishes identity. Keep browser context/CSRF checks and native browser-header/cookie rejection. S02-T007 must also bind authenticated discovery to its actual account budget when composing the full operation inventory.

The exact replacement pair is encrypted outside SQL after independent nonce reservation. Conservative DB issue time is frozen before encryption and finalization is bounded to2s with current revision checks. Final transaction time starts the60s replay/settling window. Recovery with old/current replacement and the saved operation rechecks authority after decryption; no secret JSON cache, blind new operation or automatic password/mutation replay is permitted. Current replacement with an expired saved operation conflicts benignly; expired consumed reuse revokes durably.

Apply reviewed0007 through explicit guarded migration before the new worker version. Default worker erases expired payloads without replay keys: five batches of at most20 per existing2s cycle, retaining token/operation evidence. It stays not-ready without all core controls. Target-host monitoring/capacity must sustain the5min physical-erasure bound; no production host is assumed. Use the primary task evidence for actual test coverage. Browser/native controllers, full renewal routes, protected device persistence and manual/browser/live qualification remain separately owned.

## Browser coordinator integration

P03-S02-T005 provides the explicitly constructed browser auth runtime, internal typed web transport, private generation/cache factory and PrivateAuthBoundary. Construction sends nothing. The caller supplies a synchronous privacy mask and the pending-logout gate; only a current verified active scope may render. The full application must apply that mask to all private roots/portals and remove it only after verified state. The owning logout controller must persist/resolve its intent before the coordinator can restore a scope; this task does not implement or clear its storage. No production entry activates the controller yet. Renewal HTTP composition remains S02-T007.

Run the task's separate synthetic browser harness with `./scripts/pnpm.ps1 run test:auth:web`; select an installed engine/channel with FOUNDATION_WEB_BROWSER. It builds only dist-auth-harness and starts an owned loopback server with fixed synthetic identities and test-only controls. This is neither the interactive website preview nor the real API and proves no password/mail/cookie/provider capability. It tests the actual browser locking, message fallback, React boundary and navigation behavior. Production/gallery graph checks reject its transitive entry, HTML and control literals. Missing browsers fail; none is downloaded automatically. The known Firefox blocker, complete real-browser/manual matrix and user-deferred Narrator remain separate.

Use the guarded current-owner API and per-call expected account header for every private feature. Do not cache auth DTOs, CSRF or operation IDs; use dedicated controller calls for passwords/proofs. TanStack defaults are deliberately overridden and no offline mutation queue is enabled. Pending renewal can recover only under its original operation/window; advisory hints do not reset that cutoff. Both the cutoff timer and access-expiry timer gate/erase only, with no keep-alive request. Source specifications and primary evidence own exact budgets, clock treatment, tested coverage and limitations.
