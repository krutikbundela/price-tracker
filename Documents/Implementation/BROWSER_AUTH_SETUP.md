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
