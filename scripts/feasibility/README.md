# Phase 00 feasibility tooling

This isolated prototype serves P00-S03-T001. It does not initialize the application workspace or enable a retailer, mail sender, bot, device, or backup destination.

## Run the offline checks

From the repository root, using the tested Node.js 24.13.1 installation:

```powershell
node --test scripts/feasibility/harness.test.mts
node scripts/feasibility/verify-repository.mts
```

The tests use fake DNS/transport responses and temporary run-owned loopback servers. They never resolve or dial the synthetic public DNS answers. TLS tests require OpenSSL; Windows uses Git's bundled `C:/Program Files/Git/usr/bin/openssl.exe`. Missing prerequisites fail the check rather than silently skipping it. Generated test certificates and receipts stay outside source and are removed after the tests. Test-only request injection cannot be selected by a remote response or an operator route file.

Native Node TypeScript stripping executes the `.mts` files without installing a workspace. It does not type-check them. The installed global TypeScript 5.1.6 lacks an established compatible Node type setup and is not the project's future compiler pin. Production strict compiler configuration and the selected Vitest/Jest test families remain Phase 01 work.

## Guarded source sampling

Imports are inert. There is no live CLI or registered source configuration. `runSourceSample` rejects missing scope and requires explicit live enablement, target confirmation, source-validation role/action, a current permitted route revision, exact host/path/query allowlists, reviewed provider limits, and deployment network exclusions. Use the stricter D14/approval limits. No retailer currently satisfies these prerequisites.

The prototype permits only anonymous JSON API GET samples over verified HTTPS on port 443. It pins a validated DNS answer to the actual connection, rejects a mixed unsafe answer set, verifies TLS/peer identity, revalidates every same-origin redirect, and bounds requests, deadlines, response bytes, decompression, and isolated parsing. It has no page/robots acquisition, renderer, cookies, credentials, user headers, SDK retries, or provider messaging transport. A route requiring any unsupported behavior stays blocked until its owning validation task supplies and verifies a separately reviewed implementation.

`AttemptLedger` requires an existing absolute directory outside this repository and an explicit custody confirmation. The operator must review actual filesystem permissions, including Windows ACLs; POSIX mode bits do not prove Windows custody. Pending receipts are written exclusively and synced before a call. An interrupted attempt or failed final write remains non-replayable. Inspect and reconcile its protected receipt before authorizing another attempt; changing the ID is not reconciliation. Do not store destinations, secrets, or protected provider output in tracked evidence.

## Procedures awaiting resources and exact targets

The six positive-check evidence records under [Evidence/P00](../../Documents/Implementation/Evidence/P00/) contain the task-specific procedures and stop conditions. Before a live action, confirm the exact target, permitted method, resource owner, protected configuration, rights revision, tighter limits, one intended attempt, evidence retention, and cleanup scope.

- Sources: independently permitted first and second stores, one exact purchase unit, actual existing entitlement, and required data-use coverage. Verify INR/context, material variant, components, availability, and original observation time separately.
- Mail: existing authorized sender and controlled inbox; confirm actual receipt separately from provider acceptance. Add a reviewed transport only after its prerequisites exist.
- Telegram: prove control of the intended private chat, use an explicitly authorized innocuous message, keep paid sending disabled, and reconcile uncertainty before another attempt.
- Android: use a private inert prototype, compatible pinned tooling and protected signing key; verify signed release install/launch and same-key update on the actual phone.
- Backup: confirm an independent destination and key recovery; encrypt a small synthetic bundle, transfer, retrieve, decrypt and compare content. Clean up only approved task-owned bytes.

Consult [the phase plan](../../Documents/Implementation/Phase_00_Feasibility_and_Store_Access_Validation.md), [D14](../../Documents/14_Price_Collection_and_Store_Adapter_Spec.md), [D20](../../Documents/20_Security_Privacy_and_User_Isolation.md), and [the evidence policy](../../Documents/Implementation/Evidence/README.md). Fixtures and these procedures do not establish live capability, integrated authentication, qualifying product alerts, client parity, or database recovery.
