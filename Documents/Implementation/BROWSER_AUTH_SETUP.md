# Isolated browser authentication checks

P03-S02-T007 additionally exposes `authOperations` in the explicit API builder. Supply the already validated registration/proof/renewal and browser/native services plus admission/proxy controls; omitting it registers no new operation. The existing web/native login/bootstrap composition remains explicit too. Never pass an anonymous-preclassified ticket into renewal: its verified locator owns keyed family classification. The dedicated route set is signup/resend/verify-email/proof-status/renew in exactly web/native. Future recovery/grant/account operations remain absent. Native public requests cannot carry web CSRF/markers; browser public requests must use current origin/CSRF. No private authority follows public flow validation.

Run `./scripts/pnpm.ps1 exec vitest run --config vitest.integration.config.ts tests/auth-operations.integration.test.ts` for actual PG18/API/TLS composition and typed-client/injected-controller recovery. It uses the existing owned TLS fixture/cluster guards and synthetic encrypted mail intents; no SMTP dispatch or actual email receipt. The test's bounded decoy-only timestamp adjustment exercises resend without sleeping or changing machine time. Default process readiness stays closed. [Primary record](Evidence/P03/P03-S02-T007_Typed_Auth_Operation_Inventory.md) distinguishes checks and unperformed qualification.

P03-S02-T006 adds the injected native credential controller and SDK adapters needed by the shared auth protocol sequence. Run `./scripts/pnpm.ps1 exec vitest run tests/native-credential-controller.test.ts tests/web-auth-coordinator.test.ts`, then `./scripts/pnpm.ps1 run test:mobile`. The pure clock/deadline helper now lives in the explicit api-client export; web retains its compatibility re-export. No storage/network effect occurs at native shell startup.

Use one vault adapter object and controller composition per application/environment. Controller recreation shares its FIFO actor; pending native operations must actually settle before another scope installs. Provide a separately verified non-restored installation/logout journal and trusted clock-continuity epoch before activation. Do not substitute theme AsyncStorage, invent a boot epoch from a newly reset JavaScript clock, or release a write lock after a timeout while the native operation is unresolved. Failed fresh-login persistence attempts only captured-family revocation; uncertain renewal preserves its recovery envelope. The `clearLocal` method is low-level durable erasure, not the future remote logout route.

SecureStore57.0.4 uses one namespaced renewal key with WHEN_UNLOCKED_THIS_DEVICE_ONLY, no shared access group and no biometric requirement. Crypto57.0.4 uses only getRandomBytesAsync; no weak synchronous development fallback. The backup plugin preparation is not physical backup/transfer evidence. Native screens, install/update, actual marker lifecycle, trusted process continuity and keychain/process-death qualification remain P11. The inert shell constructs factories but supplies no journal/epoch and activates no credential flow. No emulator is used. [Primary evidence](Evidence/P03/P03-S02-T006_Native_Credential_Controller.md) owns exact observed checks and limitations.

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

## Action-bound reauthentication

P03-S03-T001 exposes optional GrantService composition through the exact web/native reauth routes. The constructor opens no resource; ordinary roots remain unactivated/not-ready. Browser calls require current private family CSRF, exact origin and expected account; native requires its current access verifier, expected account and marker without browser credentials. `createReauthClient` is injected, sends once and holds no grant/password state. The UI may retain a fresh grant only in the active private generation's memory for its exact deliberate action.

Issue after verifying the captured current password outside locks; recheck current credential, authority, owned target and revisions before persisting the protected verifier. The generic consumer accepts an opaque single-use permit and a short SQL callback. Consumption and effect must use that same transaction: no network, hashing, nested transaction or automatic mutation retry. Account/session targets are implemented. Future Telegram targets refuse capability until their owning modules exist. Sensitive effect routes/receipts are separate S03 tasks and are not activated by this service.

```powershell
./scripts/pnpm.ps1 exec vitest run --config vitest.integration.config.ts tests/grants.integration.test.ts
./scripts/pnpm.ps1 exec vitest run --config vitest.config.ts tests/reauth.test.ts
```

The integration harness uses an independently marked PG18 run and a harness-only SQL effect table; the application model gains no fake work kind or target. It exercises actual API admission, Argon2 current-password verification, HMAC metadata, guarded transactions and loopback TLS. These checks establish no live-mail, Telegram, physical native, manual accessibility or complete website journey qualification.

## Recovery and password reset primitives

P03-S03-T002 adds injected RecoveryService and PasswordResetService. Neither constructor opens resources or registers HTTP routes. Recovery request/resend needs a normally admitted/classified public-flow ticket; it creates only a bounded real or decoy challenge and protected delivery/outbox intent. It never activates a user, changes credentials, revokes sessions or depends on enabling new registrations. A reset transport namespace/receipt key is not ordinary authentication: the actual current recovery proof and current persisted revisions authorize the transition.

PasswordResetService reuses reserve/finish/verify/status with recovery-only eligibility. Validate complete new-password policy before code attempt admission, then reserve once and hash outside SQL. Policy refusals use the same narrow invalid result as decoys. Finish rechecks account/credential/epoch/deadlines, conditionally replaces the credential and revokes all families/grants/replays atomically; it returns only acknowledgement, requiring normal login. Retain the original receipt key in its dedicated controller for safe status recovery; never automatically repeat codes/passwords. A completed same-body/key submission can acknowledge an already committed outcome without performing another reset.

```powershell
./scripts/pnpm.ps1 exec vitest run --config vitest.integration.config.ts tests/recovery.integration.test.ts tests/recovery-mail.integration.test.ts
./scripts/pnpm.ps1 exec vitest run --config vitest.integration.config.ts packages/server/tests/proof.integration.test.ts packages/server/tests/registration.integration.test.ts
```

The recovery-mail harness activates a synthetic account through actual registration proof, creates the actual recovery intent and runs the worker against an injected fake SMTP ledger. Transport acceptance is distinct from inbox receipt. The other harness exercises real PG transactions plus actual native/web login, session revocation, a bounded synthetic expiry seed, concurrent/reset-login races and pre/post-commit acknowledgement faults. No fixture bypass is in production composition. Recovery/reset/resend HTTP/client integration remains S03-T007; no new endpoint or current-user browser route is inferred from portable components. Actual mailbox/host and full browser/manual/native-device qualification remain open.

## Private profile, password and safe outcomes

P03-S03-T003 adds explicit optional AccountService composition for GET/PATCH /api/v1/me, POST /api/v1/me/password-change and POST /api/v1/me/operation-status. Default process roots still omit it. All derive the current owner from actual access authority and require the expected account header. Cookie unsafe requests need exact origin/current family CSRF; native needs marker/current bearer and no browser credentials. Private cookie reads retain no credentialed CORS and reject explicit foreign metadata. GetMe/status reads do not keep an otherwise idle family alive.

Only displayName is writable in ProfilePatch. Normalize NFC within existing bounds; null clears, absent/undefined-only patch is invalid, and identity/role/verification/server fields refuse. PATCH requires its original Idempotency-Key. R replay reconstructs the current authorized User and sets meta.replayed=true; it does not replay private JSON or repeat the edit. The original resource revision remains safe status metadata. A new semantic intent uses a fresh key.

Password change requires expected account revision, an exact-action grant and a different policy-valid new password. Grant inspection can reserve only bounded safe metadata/current SQL facts, without consuming proof or holding locks during verification/hash work. Final use rechecks all captured authority/credential/target/deadline/receipt bindings, then commits password/epoch/revocation/proof cancellation/outcome atomically. Browser success clears applicable credential cookies while retaining the coordination cookie; all transports need normal sign-in afterward. Unknown commit acknowledgement must use status after fresh authorization; never automatically resend password/grant. Definite pre-final failures abandon their own pending intent when possible, and unresolved admission is bounded by the original grant expiry.

Current private operation-status allowlist is updateMe/changePassword. The original key is in its bounded body, without an Idempotency-Key header; no key alone is authority. Shared private receipt namespace is owner/operation, so the same owner's other authorized transport can recover an intent. Status exposes only safe owned references/outcome, with null private references for password change. Both private mutation receipts retain exactly24 hours from DB admission. Existing public proof receipts remain transport-bound and expire with the original challenge.

The common method/path guard now rejects unexpected Idempotency-Key on N/T/L/Read, including existing auth routes, and requires valid keys on implemented R/S. No generic all-POST replay policy exists. Nested private receipt/grant checks share one charged actual-owner/family ticket without rebinding or extending its deadline. The opaque ticket is not authentication.

```powershell
./scripts/pnpm.ps1 exec vitest run --config vitest.integration.config.ts tests/account.integration.test.ts tests/auth-operations.integration.test.ts tests/grants.integration.test.ts
./scripts/pnpm.ps1 exec vitest run --config vitest.config.ts tests/account.test.ts
```

These are actual owned PG/API/TLS guards, with synthetic actors, bounded race connections and pre/post-commit faults. They are not the complete website screens, full browser/manual qualification, physical native coverage, live SMTP or deployment. Complete typed client/controller integration remains its owning tasks; no additional auth/catalog route is activated by publishing a component.
