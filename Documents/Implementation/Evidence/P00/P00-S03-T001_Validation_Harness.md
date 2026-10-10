# P00-S03-T001 — Isolated validation harness

| Field | Actual record |
|---|---|
| Owner / review date | Codex; 2026-10-08, Asia/Calcutta |
| Task / assertions | D14 §§9–13/17–18; D20 §§8–11/14/17; D28 §10.4 and applicable T28-ADAPT-04; NFR-003/004/011/012; FR-LINK-002 |
| Scope | Automated deterministic guards; fake resolvers/transports and run-owned loopback HTTP/TLS endpoints |
| Environment | Windows 11; Node.js 24.13.1; Git-bundled OpenSSL; no workspace installation |
| Revision | `main`, baseline `b88a1c8`; uncommitted P00 prototype; reviewed code identities below |
| Overall result | PASS for the bounded prototype and task guards; no live provider capability accepted |

## Execution and independent assertions

Executed `node --test scripts/feasibility/harness.test.mts` from the repository root. Final reviewed run: exit 0, 54 tests, 54 PASS, 0 FAIL, 0 skipped/cancelled; reported duration 1301.339 ms; completion observed by 2026-10-08 17:21:39 UTC. Exact start instant was not retained. Earlier 51- and 53-test runs passed. Follow-up review added revocation/admission checks, checked temporary-directory cleanup, withheld HTTP bytes until peer validation, and exercised a stalled TLS handshake. No prior failed acceptance was replaced.

| Guard family | Expected and observed result |
|---|---|
| Live off / missing approval | Rejected before DNS, connection or receipt creation |
| Scope and expiry | Exact source action/role, confirmed target, permitted current revision, reviewed limits/networks required; revocation/expiry during DNS prevents connection |
| IPv4/IPv6 / URLs | Private, loopback, link-local, multicast, special-use, malformed, mapped-private and operator deployment ranges rejected; canonical CIDR edges checked |
| DNS and peer | Empty/malformed/excess/mixed answers fail closed; selected address pinned; changed redirect DNS blocks second connection; actual TLS peer checked before HTTP bytes; deliberately misrouted socket sees zero HTTP requests |
| Redirects and retries | Cross-origin/unsafe/unapproved paths rejected; loop, hop and request limits stop; no implicit retry |
| TLS and time | Run-owned valid certificate succeeds using a test-only CA; untrusted/wrong hostname fails; DNS/total/connect/header/body-idle deadlines exercised |
| Response bounds | Streamed compressed and decoded limits, aggregate bound, corrupt/unsupported encoding, response status/type and cancellation exercised |
| Parsing | Isolated bounded worker treats source as inert JSON; malformed/deep/oversized/deadline inputs fail; no script evaluation |
| Receipt/restart | Exclusive synced pending receipt precedes call; concurrent duplicate cannot start; timeout/crash remains uncertain and non-replayable across restart |
| Redaction | Static diagnostic codes and receipts exclude synthetic secrets, raw URLs and provider messages |
| Cleanup | Task-owned temporary directory is resolved and checked before recursive removal; run-owned servers closed and temporary certificate/receipt files removed |

Synthetic fixture host `fixture.invalid`; public address literals in resolver tests are never dialed. Loopback primitive tests cannot enable a loopback retailer route. No external DNS lookup, product acquisition, message, device installation or storage transfer occurred.

## Reviewed identities

SHA-256 of nonsecret code, recorded after the passing reviewed run:

- `harness.mts`: `19a5ced74eda034a84d149cd1b7d1ebb35c66a1cc24e1e43c63bb4d49597f48e`
- `harness.test.mts`: `adacf6177a56b09b4197e07daff7ad8cb7c5f8cf1846d9c0097ba7962c24b627`
- `json-worker.mts`: `bd79c471a47c26c2bb1d2c3d7cfec99c1bbb926acca76cdd437f9cb2ec4fd2de`
- `policy.mts`: `de3593b4ed18d98b7d74b1c3fe997f79442434aef8ece0368718ad25e6a4171a`
- `transport.mts`: `6b8f4ec2b0350c41770e5ac696f67ee33bc8d15d9ea7c822e761e6e0e74b8db1`

Transport ceilings follow D14: total 30 s, connect 5 s, headers 10 s, idle 5 s, three redirects, eight requests, compressed/decoded 2/8 MiB and aggregate 16 MiB, isolated parse 2 s. A future approval can only tighten them. Address policy was reviewed against [IANA IPv4](https://www.iana.org/assignments/iana-ipv4-special-registry/iana-ipv4-special-registry.xhtml) and [IANA IPv6](https://www.iana.org/assignments/iana-ipv6-special-registry/iana-ipv6-special-registry.xhtml) on 2026-10-08. Node behavior was checked against pinned [HTTPS](https://nodejs.org/download/release/v24.13.1/docs/api/https.html) and [native TypeScript](https://nodejs.org/download/release/v24.13.1/docs/api/typescript.html) documentation.

## Applicability and limitations

This is an anonymous JSON API source sampler and reusable no-replay receipt primitive. No source is registered. Page/robots acquisition, credentials, renderer and messaging SDKs are unavailable; those modes require task-specific reviewed tooling before a live check. Provider quotas and full rights remain separate prerequisites. SMTP/Telegram transport guards, private-chat proof, actual receipt, physical Android and independent storage are NOT RUN.

Protected custody is an explicit precondition; Windows ACLs are not proven by POSIX file modes. Tests used synthetic task-owned directories outside source, with no real tokens or signing material. Hard total/parser bounds and response-memory bounds are tested; full production parser admission/concurrency and workload are later capacity work. Global TypeScript 5.1.6 has no established compatible Node type setup here; native stripping is not static type-checking. Production workspace/test configuration remains P01.

Revalidate affected checks after guard/code/Node/address-policy changes; add and verify any provider-specific transport before use. The phase checkbox/D32/progress/handoff bind only this narrow task acceptance, not production security or AS-010 completion.
