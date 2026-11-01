# 19 — Authentication and Account Management

## Personal Price Tracker

| Field | Value |
|---|---|
| Version | 1.1.1 |
| Date | 2026-10-24 |
| Status | Security/lifecycle contract; P03 admission/locking invariants reconciled; authentication implementation and live qualification pending |
| Applies to | Registration, email proof, passwords, web/native sessions, recovery, reauthentication and deletion |
| Intended location | `Documents/19_Authentication_and_Account_Management.md` |
| Budget | Existing Node/PostgreSQL infrastructure; no required hosted authentication, SMS or paid email service |

## 1. Purpose and authority

P03-S03-T006 retention refinement2026-11-01 (DEC-049, explicit user choice): expired browser coordination proofs are erased while a minimal nonsecret tombstone satisfies existing family FKs. Restore quarantine may erase proof earlier. Erased contexts never authorize, renew or re-enter login; inventory/admission exclude their inactive families without deleting original reuse evidence early. Exact representation and retention are D25§6.4 and D30§8.1; this refinement adds no login or reopening capability.

Give each user a private account shared by the React website and React Native app. Verify control of the account email, protect credentials, and stop access and background effects when authorization is revoked.

Follow [AGENTS.md](../AGENTS.md), [requirements](02_Features_and_Requirements.md), [stack](03_Tech_Stack.md), [database design](05_Database_Design.md), [API design](06_API_Design.md), [client state](07_State_Management_Architecture.md), [UX](08_UI_UX_Guidelines.md), [architecture](09_System_Architecture_and_Data_Flow.md), [acceptance journeys](10_User_Journeys_and_Acceptance_Criteria.md), [zero-cost constraints](11_Price_Tracking_Feasibility_and_Zero_Cost_Constraints.md), and [alerts/delivery](18_Alert_Rules_and_Notification_Delivery.md).

This document owns authentication behavior and numeric challenge/session defaults. Document 20 owns broader threat/privacy controls, document 25 exact records/constraints, and document 26 exact endpoints, DTOs and errors. Documents 29/30 own secret operations, deployment, retention, deletion processing and restore. Document 31 confirms release scope. Proposed semantic state names below are not an independent wire-enum contract.

No account was created, credential installed, email sent or deployment changed by authoring this document. Source guidance informs the design; it does not establish compliance certification or implementation readiness.

## 2. Authentication scope and registration policy

| Capability | Initial decision |
|---|---|
| Sign-in | Verified email plus password |
| Email codes | Registration verification and password recovery |
| Code on every login | Not required; email verification is not a second factor |
| Registration | Restricted to operator-allowlisted canonical email addresses by default |
| Public registration | Disabled until separately approved with mail/capacity/abuse acceptance |
| Phone/SMS/WhatsApp sign-in | Deferred; no assumed free delivery |
| Google/social sign-in, passkeys, TOTP | Deferred; require separate provider/linking/security contracts |
| Telegram linkage | Notification destination proof under document 18; not app sign-in or password recovery |
| Changing account email | Deferred initially; email is the login identity, not an editable profile field |

Restricted registration fits the initial personal deployment and controls mail/server demand. It still uses the normal email proof and password process; allowlisting does not verify a mailbox. Operator configuration contains no shared default passwords and is not a public administration API. Creating an allowlisted account is a user action, not automatic provisioning.

If no viable no-additional-cost mail route is validated, registration verification and recovery remain blocked at **Q-002**. Do not activate accounts automatically, print production codes, adopt Telegram as an undocumented recovery factor, or add a paid sender. Any provisioned-account alternative is a separate product/security decision, as document 11 states.

## 3. Email identity and profile boundaries

Use one canonical email key per account. Initial accepted format is a conservative ASCII dot-atom local part with a DNS domain, no display-name wrapper, quoted local part, whitespace within the address, control characters, IP literal or SMTPUTF8 local part. A maintained validator must implement these bounds consistently; a loose one-line regular expression is insufficient.

Trim surrounding ASCII whitespace, validate, and lowercase the complete address for this application's case-insensitive login/uniqueness policy. Accept already-ASCII IDNA domain labels; Unicode address conversion is outside the initial contract. Maximum total length is 254 ASCII bytes and local part 64 bytes. Document 25/26 must freeze domain/label validation and the canonicalization version. This is an application identity choice, not a claim that every mail server treats local-part case identically.

Do not remove dots, strip plus tags, apply Gmail-specific rules or merge aliases. Store the validated delivery address and canonical identity as protected account data. Unique canonical identity must be enforced in PostgreSQL, including concurrent requests and permitted pending accounts.

Only necessary profile fields are included initially: optional bounded display name and the existing timezone/notification preferences. Profile changes are owner-scoped, revision-checked and never change login identity, verification, roles or another user's records. Operator capabilities are separate from ordinary user permissions; no client-supplied role or `userId` is accepted as authority.

P03-S03-T003 implementation disposition (2026-11-01): current-owner /me reads and display-name patches are explicitly composed, with exact expected account header and live persisted authority. Names normalize NFC within the existing80-scalar/byte bound; explicit null clears, empty patch and unassigned fields refuse. Profile R replay reconstructs the current owned User rather than retaining an old private response. Cookie unsafe requests require current family CSRF and exact origin; native requires its current bearer/marker without browser credentials. Private cookie GETs reject explicit foreign Origin/Referer or nonsame-origin Fetch Metadata; without metadata the required non-simple owner header, valid host cookie and absent credentialed CORS preserve the read boundary. Read checks perform no idle keep-alive extension.

## 4. Account lifecycle and gates

| Semantic state | Permitted behavior |
|---|---|
| Pending verification | Purpose-bound signup/resend/proof workflows; no normal session, catalog, tracking, linking or alerts |
| Active and verified | Normal authenticated private features subject to current permissions and capabilities |
| Suspended/security restricted | No ordinary private access or new external effects; operator-approved recovery policy required |
| Deletion requested/processing | Access and effects revoked; cleanup status retained under the deletion contract |
| Deleted | No authentication, private visibility, challenge consumption or background effect |

Verification and lifecycle are separate attributes. A remembered email-verification timestamp cannot make a suspended/deleted account active. A challenge verifies only its intended account, purpose and current lifecycle/security revision.

Maintain a monotonic account security epoch and a separate account/control revision. Password replacement, logout-all, suspension, deletion and security remediation invalidate affected sessions/grants through current durable state. An epoch embedded in a token record is checked against the account on every authenticated request; clients cannot authorize themselves from a cached user DTO.

Unverified pending accounts have a proposed 48-hour lifetime from initial creation, not extended indefinitely by resend. Cleanup revokes their challenges and provisional hashes before releasing the canonical-email reservation. The exact cleanup cadence and abuse tombstones belong in documents 25/30. A fresh permitted signup after cleanup starts new proof; no old challenge can claim the replacement account.

## 5. Password policy and hashing

NIST's current password guidance supports longer single-factor passwords, blocklists, Unicode normalization, password managers and avoiding arbitrary composition or periodic-change rules. [S01] This application adopts the following concrete policy without claiming a NIST assurance level.

| Setting | Project decision |
|---|---|
| Length | 15–128 Unicode scalar values after NFC normalization |
| Encoding/input bound | Valid Unicode; at most 512 UTF-8 bytes after normalization; bounded request body |
| Allowed input | Printable characters and spaces; reject control characters and invalid surrogate input |
| Transformations | NFC only; no trimming, case folding or silent truncation of passwords |
| Composition | No mandatory uppercase/digit/symbol mixture |
| Weak-password check | Versioned local blocklist of common/compromised full passwords and defined whole-value service/account variants |
| Rotation | No periodic expiry; force replacement on established compromise/security action |
| UX | Permit paste/autofill/password managers; explicit show/hide; no security questions |

Blocklist evaluation applies when setting/replacing a password, not every login. Do not reject an otherwise strong passphrase merely because a common word occurs inside it. Ship a reviewed, licensed local list with its version; no paid lookup or submission of user passwords to a third party. Missing production blocklist configuration is a readiness failure, not permission to accept weak defaults.

Use `node-argon2` with **Argon2id**, an independently generated salt of at least 16 random bytes, and the algorithm/cost metadata in the stored PHC hash. Proposed starting cost: 65,536 KiB memory, three iterations, parallelism one and 32-byte output. OWASP currently recommends Argon2id and documents a minimum profile of 19 MiB, two iterations and parallelism one. [S02]

Benchmark the proposed cost on the actual server before release. Start with at most two concurrent password hash/verify operations per API process and a bounded queue of 20; set an aggregate replica budget before scaling. Queue admission expires after two seconds and fails safely on overload. Do not silently reduce cost, hash on the event loop, use a fast unsalted digest or switch to a different algorithm to fit a benchmark. Record any changed cost as a reviewed specification decision.

Hash/verify outside long database transactions. Before installing a hash or issuing a session, revalidate the credential/account revision used by the computation. Rehash an older permitted hash after a successful login using a conditional update; an intervening password reset must win. Never store or log plaintext passwords, form contents or password-history dumps.

### P03 primitive implementation profile — 2026-10-24

The local implementation retains the selected Argon2id writer profile: version19,65,536KiB,three iterations,parallelism1,32-byte output and independently generated16-byte salts. Stored verifier reads accept canonical Argon2id v19 parameters within19,456–65,536KiB,two–three iterations,parallelism1,16–64-byte salts and32-byte output; other algorithms, duplicate/unknown parameters and excessive work fail unavailable. PHC parameter order is not significant. Successful verification at a recognized older cost requests conditional rehash; it never lowers the writer cost or reapplies the new-password minimum/blocklist during login. Actual target-host capacity remains a release prerequisite.

`password-nfc-v1` implements printable input by rejecting Unicode Other categories (including controls, format controls and invalid/unassigned/private-use scalars) and line/paragraph separators. Ordinary spaces and assigned printable Unicode remain significant. The password itself is never case-folded or trimmed. Weak-password comparison separately uses complete NFC values lowercased for matching, never substring matching. Its account/service bases are the canonical address, its complete local part, `pricetracker`, `price tracker` and `price-tracker`; candidates are each base, doubled base, or base followed by `1`, `123`, `1234`, `!` or `123!`. This comparison does not alter the verifier input.

The licensed local corpus version is `seclists-10k-c5a0b8c79469`, pinned and hash-checked with its MIT license under server resources. Actual cardinality is10,001 entries; the filename's10k label is approximate. Missing/tampered material fails startup for the auth primitives; no empty-list fallback or online password lookup exists. Package/resource provenance and actual tests belong to [P03-S01-T003 evidence](Implementation/Evidence/P03/P03-S01-T003_Crypto_And_Password_Policy.md), whose task state still governs acceptance.

Email validation trims only ASCII edge whitespace (code points9–13 and32), bounds raw input to1,024 code units before parsing and retains the254-byte validated address cap. Local atoms, DNS labels and already-ASCII IDNA labels are checked independently; IP literals and invalid IDNA round trips are rejected. No Unicode-address conversion, alias folding or DNS/provider request is performed by this validator.

## 6. Registration and verification flow

1. Confirm the global registration/mail capability, browser/native transport safeguards and durable abuse admission. Validate canonical email and proposed password. Check restricted-registration eligibility without exposing the allowlist.
2. For a permitted new email, reserve one pending account and create a registration challenge. For a permitted existing pending account, use a new challenge only within its original pending lifetime. An active account is never overwritten by signup.
3. Store the candidate password hash as **provisional challenge-bound data**. Do not install an active password credential before email proof. An admitted fresh signup may supersede the previous pending challenge, but only successful proof for the current challenge installs its bound candidate hash. Resend preserves that candidate; a new candidate needs a new signup flow.
4. Commit challenge, protected email-message payload, delivery intent and outbox atomically. Return a generic accepted response with an opaque flow handle. It does not assert that email was sent or received.
5. The user enters the code for that flow. Atomically verify current purpose/account/lifecycle/attempt limits, consume the challenge, install its candidate hash, record email proof and activate the pending account. Cancel other pending registration proofs/messages and discard provisional hashes.
6. Return verification complete, then require normal password sign-in. Verification itself does not silently issue a full session.

The provisional credential rule prevents a person who preregistered someone else's email from keeping a password after the real mailbox owner completes their own signup. Never preserve an earlier active/provisional password merely because the canonical email row already exists. Final ownership comes from the current admitted challenge and proof.

For existing active accounts, disallowed addresses and otherwise ineligible identities, return the same accepted shape and a random opaque decoy flow; do not send a code or expose account details. Decoys consume appropriate public abuse admission but cannot create active credentials. Admitted structurally valid signup requests use the same bounded candidate-hashing path for real and decoy flows; discard the decoy hash rather than introducing an identity-dependent fast response. Duplicate/concurrent signup still respects canonical uniqueness. Exact retry/status/decoy retention behavior belongs in document 26, without a public existence oracle.

## 7. Email challenge specification

| Property | Initial decision |
|---|---|
| Code | Eight random decimal digits, including leading zeros; Node cryptographic random generation |
| Flow handle | 32 independent random bytes, base64url encoded; not an account ID |
| Purposes | Registration verification or password recovery; Telegram uses its own document 18 challenge |
| Lifetime | Ten elapsed minutes from issuance; equality with expiry is expired |
| Attempts | At most five admitted proof submissions per challenge, including the successful submission |
| Resend/new-code spacing | At least 60 seconds per canonical identity/purpose |
| Issue ceiling | At most five per rolling hour and ten per rolling 24 hours per canonical identity/purpose |
| Supersession | One current usable challenge per identity/purpose; an admitted new code immediately invalidates the previous one |
| Code storage | HMAC-SHA-256 verifier using a separate server key, key reference and purpose/account/challenge binding |
| Delivery payload | Short-lived authenticated encryption with key outside the database; never a plaintext queue payload |

Use an unambiguous versioned encoding of purpose, account identity, security epoch, challenge identity and code for the verifier. Compare fixed-size digests in constant time. A plain hash of an eight-digit code would permit cheap offline guessing of a database dump; a keyed verifier limits that risk while server-side rate limits protect online checks.

Attempts and challenge consumption use durable atomic counters/locks. A correct fifth attempt may succeed; a wrong fifth attempt makes that challenge unusable. For a proof precheck followed by hash computation, persist its admitted attempt identity/revisions: finalization neither increments again nor rejects its own valid fifth reservation merely because the counter is now five. Another request cannot reuse that reservation. Expired, consumed, superseded and wrong-purpose proofs never succeed and receive generic invalid/expired-proof feedback. Structurally malformed requests are rejected before proof checking and still count against network admission. Codes and handles are never stored in URLs, telemetry, clipboard history by the app, durable client form state or screenshots used as evidence.

Resend creates a new code/flow and expiry under its limits; it does not extend the old challenge or reset identity-level issue/abuse budgets. Delayed older emails explain that only the latest requested code works. Verification proves mailbox control; it is not government identity proof, phishing-resistant authentication or MFA.

## 8. Enumeration protection and abuse admission

OWASP recommends consistent recovery responses, secure expiring single-use proof, and protections against automated requests. [S03] Apply the same principle to public signup/resend/recovery where account existence would otherwise leak.

Use identical public status/body shapes for existent, absent, pending, disallowed, suspended and deleted identities where the operation is otherwise valid. Account-specific message outcomes are not publicly queryable. Global mail capability failure may be shown consistently for every address. Successful password proof may expose a verification-required state to that claimant, but incorrect credentials always receive the same generic failure.

Use an equivalent asynchronous admission path rather than an immediate absent-account shortcut. Login performs an equivalent dummy Argon2 verification for a nonexistent/ineligible identity. Measure timing classes; avoid promising perfectly constant network response times. Sensitive input validation can return useful format/password-policy errors independently of identity existence.

| Operation | Additional initial network/identity bound |
|---|---|
| Signup/resend/recovery requests combined | Ten per rolling hour per network address; identity issue limits in section 7 |
| Password login | Ten credential checks per identity and 50 per network address per rolling 15 minutes |
| Email proof submissions | 30 per network address per rolling ten minutes, plus challenge attempt limit |
| Reauthentication | Five checks per session per rolling ten minutes; login network ceiling also applies |
| Browser preauth-context issuance | Ten per rolling minute per network address |
| Renewal | Ten calls per session per rolling minute, including idempotent replays |

Enforce all applicable limits before expensive computation or email admission. Public identity keys are keyed canonical-email fingerprints, including nonexistent addresses; network keys use a separately keyed canonical trusted client-address representation. Counters are shared PostgreSQL state and survive process restart. Document 20 freezes proxy trust, address normalization, edge aggregate limits, key rotation, retention and NAT considerations.

Use bounded retry-after feedback; no permanent account lock merely because an attacker guessed a password or requested recovery. A limit may temporarily block the affected operation; it does not revoke existing valid sessions or disable the victim's account. Do not use an unrestricted process-local counter, compulsory paid CAPTCHA or automatic paid quota extension.

## 9. Password sign-in and session issuance

Only verified active accounts receive ordinary sessions. Verify credentials outside the transaction, then atomically recheck account/credential revisions and security epoch before creating the session family and token records. A concurrent password change, suspension or deletion fences a login based on an old hash.

Create a new server-generated session identity for every successful login; never adopt an anonymous/preauth identifier as a session. Select transport explicitly through the exact web/native contract. Generate independent 32-byte opaque access and renewal secrets; store only purpose-bound keyed digests plus metadata. JWTs and client-decoded claims are unnecessary for this database-backed design.

At most ten live session families per account initially, across both transports. First apply any mandatory replacement of the same browser coordination context's previous family. If admitting the new family would then exceed ten, atomically revoke the oldest remaining live family, ordered by `issued_at ASC, id ASC`, and its current credentials before issuing the new one. Count only active families with the current account security epoch and unexpired idle/absolute deadlines, using the transaction's trusted database time; equality is expired. Perform admission under the account lock and recheck credential/account revisions before any eviction. A failed or rolled-back login revokes no family. An unexpected existing count above ten is an invariant failure, not permission for arbitrary bulk eviction.

This is the selected deterministic cap policy, not rejection at the normal ten-session limit or eviction by last activity/client label. Browser replacement can already free a slot; do not unnecessarily revoke a second family. Explain before sign-in and in session management that signing in may sign out the oldest session once the limit is reached, and that the current browser profile replaces its prior session. No new eviction field is required in the existing session response. User-supplied device labels are bounded display data, not proof of device ownership.

P03 internal issuance/authorization implementation is tracked in [S02-T001 evidence](Implementation/Evidence/P03/P03-S02-T001_Session_Issuance_And_Authorization.md). A recognized old-cost verifier can be upgraded conditionally after successful verification using current-input normalization and the pinned writer; it does not reapply new-password length/blocklist checks, change password changed_at/provenance, reset security epoch or revoke otherwise valid families. Browser cookies/CSRF and the disclosure UI still require their following tasks; no internal fixture sign-in establishes a working public account journey.

Secret-bearing login responses are not ordinary idempotency-cache entries. If a response is lost, an explicit new login can create a new family within the cap; clients do not automatically replay login or password mutations. A browser login replaces its coordination context's previous family as section 11 specifies. Rate limits and family admission bound the effect. No production default credentials, unconditional operator login or retail-account credential reuse.

P03-S02-T007 composes the implemented public proof/flow and renewal operations through the exact D26 inventory, with explicit DTO projection and transport admission. A repeated original proof plus its matching unexpired narrow receipt returns409OPERATION_ALREADY_COMMITTED, never another consumption or implicit login; a changed body conflicts and a wrong receipt remains generic invalid. Unknown/decoy submissions take the same bounded receipt lookup. Clients recover through proof-status and never automatically resubmit a password/code. [Primary evidence](Implementation/Evidence/P03/P03-S02-T007_Typed_Auth_Operation_Inventory.md) owns actual results; complete account UI and real email lifecycle receipt remain separate acceptance.

## 10. Session lifetime and validation

| Setting | Initial shared policy |
|---|---|
| Access credential | Valid for 15 elapsed minutes from issuance |
| Family absolute lifetime | 30 elapsed days from password login; never extended by renewal |
| Idle lifetime | Seven elapsed days from the last successful authenticated foreground API use/renewal |
| Sensitive-action proof | Action-bound reauthentication grant, five elapsed minutes |
| Rotation replay window | 60 seconds from successful renewal commit |
| Maximum families | Ten per account |

The server checks token digest, token purpose/transport, token and family expiry, family revocation, account lifecycle and security epoch on every protected request. At equality with any governing deadline the credential is expired. Access cannot outlive family idle/absolute validity. Reading browser storage or finding a SecureStore entry establishes no current authorization.

Idle activity is a bounded server record of accepted client API use, not proof of human presence. Worker price collection, Telegram delivery and maintenance never extend it. Coalesce timestamp updates at most once per minute, but assess expiry before extending; an expired family cannot revive itself. A continuous open browser can remain active until absolute expiry. Clients should stop unnecessary background polling rather than promise human-only inactivity detection.

All replicas use current shared state; do not accept a cached positive session after revocation without a separately approved bounded invalidation contract. If validation storage is unavailable, fail closed with service-unavailable behavior, not an authenticated result or misleading invalid-password response. Private mutation/effect authorization must still recheck lifecycle at its commit boundary under documents 18/20.

## 11. Browser credentials and CSRF

OWASP describes Secure/HttpOnly cookie protection and treats SameSite as defense in depth rather than a replacement for CSRF controls. [S04] Use the same-origin production web/API deployment from document 3.

Access and renewal cookies are host-only, `Secure`, `HttpOnly`, `SameSite=Strict`, `Path=/`, with the `__Host-` prefix and no `Domain`. Cookie names are frozen in document 26. Max-Age must reflect the corresponding server deadline; deleting a cookie is not server revocation. Browser JavaScript never receives raw access/renewal secrets in JSON or stores them in local/session storage.

Use a session-bound synchronizer CSRF token and exact origin checks for every unsafe cookie/preauth action, including signup, login, proof, recovery, renewal and logout. OWASP recommends synchronizer tokens for stateful applications. [S05]

Before login, create a bounded 30-minute anonymous browser context with its own opaque HttpOnly host cookie; it grants no private access. A same-origin bootstrap returns an unpredictable CSRF value in a no-store response. Derive that value with a separate HMAC key bound to context/session identity, transport and CSRF revision, so the server can validate it without storing a plaintext bearer credential. After login, discard the anonymous context and issue the established family's CSRF context; renewals within the family preserve its CSRF revision. Revocation ends it.

Retain a separate durable browser authentication coordination context with an opaque HttpOnly host cookie and a maximum 30-day lifetime. It grants no private access and is distinct from the short-lived preauth CSRF context and session family. Admit login/logout operations with a monotonic context operation revision; stale hash completion cannot issue credentials. A newer successful login atomically revokes that context's previous family, including one whose response was lost. Logout fences pending issuance for that context. This permits one current account family per browser context; separate browser profiles/native clients may have separate families. Losing old responses may still install cookies, but those credentials remain revoked. Document 25/26 must freeze this record and operation admission before implementation.

The client holds CSRF values in memory and sends the named custom header, never a URL. Unsafe browser requests require JSON content type and an allowed exact `Origin`, or a documented same-origin `Referer` fallback if Origin is absent; reject when neither is available. Fetch Metadata provides an additional cross-site rejection layer. Bootstrap also rejects cross-site access and enforces same-origin metadata/header checks under document 26. CORS grants no arbitrary origin credential access.

Separate web/native auth operation contracts. Native operations reject app authentication cookies and browser Origin/Fetch-Metadata headers; a browser must not evade preauth CSRF by choosing native issuance. Native headers are transport selection, not secrets or identity. Compatibility must be validated with actual supported browser/native request behavior. Reject ambiguous cookie-plus-bearer authentication instead of picking a preferred identity.

Serve all production authentication over validated HTTPS. Any local development cookie exception is environment-specific and cannot be enabled by a request parameter or shipped as a production fallback. SameSite=Strict can affect external navigation; use a harmless entry screen and authenticated bootstrap, not weaker cookies invented by a component.

P03 browser implementation composes bootstrap/login/logout explicitly through protected API dependencies; the ordinary foundation process still supplies none and remains not-ready. Anonymous proof is consumed atomically with successful login, and ordinary private unsafe authorization has a separate family-only CSRF port. Reported CSRF expiry is capped by the original coordination context as well as its preauth/family lifetime. [Setup](Implementation/BROWSER_AUTH_SETUP.md) and [task evidence](Implementation/Evidence/P03/P03-S02-T002_Web_Bootstrap_Cookies_And_Fencing.md) distinguish actual loopback TLS/Chromium protocol checks from incomplete website UI, full-browser/manual and live-mail qualification.

## 12. Native credentials and bootstrap

Use the native access secret as a bearer credential held in memory. Store only the renewal secret and minimal rotation-recovery envelope in `expo-secure-store`; not AsyncStorage, persisted query caches, filesystem JSON, route parameters or logs. Every native request attaches only its intended credential and avoids an ambient browser-cookie jar. On login, securely persist the new envelope before opening the owner scope; storage failure blocks bootstrap and attempts safe revocation of only that newly issued family. A late failed login cannot erase a newer generation's credentials.

SecureStore documentation notes platform-specific persistence and Android backup restrictions. [S06] Configure a device-only appropriate iOS accessibility policy, exclude Android credential storage from backup, and validate behavior for the pinned Expo SDK/device builds. The SDK 57-specific reference could not be retrieved during this review; latest official guidance is informative, not proof of that build's behavior. Local biometric storage prompts, if added later, do not replace server session checks or become account MFA.

At cold start, load the protected envelope and renew/validate before opening a private ownership scope. Missing/expired/revoked credentials lead to sign-in. A network or secure-storage availability error leads to an unavailable/retry state: expose no persisted private catalog and do not automatically destroy a possibly valid renewal secret because the network failed.

A reinstall can leave iOS keychain values. Treat an absent application-install marker as a fresh installation and clear app-owned credential entries before bootstrap, rather than silently restoring an old owner. The marker is lifecycle information, not a secret or identity. Android restore must not restore unusable credential ciphertext. Document 24 owns exact install/update/device evidence.

During a temporary outage in an already verified running session, memory-only catalog reads may remain visibly stale as document 7 permits. Once the current access deadline passes, gate private views until online revalidation; the backend's authorization cannot be inferred from stale UI state. Offline writes, offline login and an offline private database are outside the baseline.

## 13. Renewal, rotation and response-loss handling

Renew only through the dedicated credential transport. Ordinary access credentials cannot renew; renewal credentials cannot call catalog APIs. A successful renewal checks current account/family state, rotates both secrets atomically, records the old renewal digest as consumed, revokes the previous access token, and issues a new 15-minute access token. Absolute lifetime stays anchored to login.

Each renewal carries a random operation identifier of at least 128 bits. The client creates it before transmission. Persist the transition and a short-lived **encrypted** replay envelope containing the replacement secrets, family/version and original operation binding. The envelope expires after 60 seconds; hashes alone cannot reconstruct a lost secret response. This explicit exception is protected transient data, not a general plaintext auth-response cache.

| Credential presented | Required behavior |
|---|---|
| Current renewal secret; family valid | Rotate once, subject to settling/admission policy |
| Consumed secret; same operation within 60 seconds | Return the exact replacement credentials through the original transport; no second rotation |
| Consumed secret; different operation within 60 seconds | Typed rotation-conflict; no secrets and no immediate family revocation |
| Consumed secret at/after 60 seconds | Reject and revoke that family as detected reuse; never restore its credentials |
| Unknown secret | Generic unauthenticated result; cannot identify/revoke an unrelated family |
| Expired/revoked family or changed security epoch | Reject, even inside replay window |

Allow no second rotation during a family's 60-second settling window. A request proving the current replacement renewal secret can receive its still-valid replay envelope without another rotation; return the original rotation version. Replays never extend deadlines or reinstall an older rotation. Replay envelope deletion must be enforced at lookup and within five minutes by maintenance; tombstone digests remain under the session retention contract for meaningful reuse detection.

P03 renewal implementation (2026-10-27): D26's chosen operation identifier is exactly256 random bits in canonical Secret encoding. Capture credential issue time/deadlines in a confirmed, ordered DB preparation snapshot; encrypt outside SQL locks, then finalize only within two seconds under unchanged account/control/epoch/family revisions and current key selection. This conservatively consumes access/idle lifetime during preparation. Final transaction time owns committed_at and exactly60 seconds of settling/replay; no credential or accepted rotation exists until that transaction commits. Clock rollback or delayed preparation fails unavailable without publishing a pair. Same-operation recovery with the current replacement after the replay deadline returns benign ROTATION_CONFLICT; it does not revoke that current credential or silently initiate a fresh rotation. Expired consumed-secret reuse commits revocation before rejecting. Replays consume the actual family admission budget. Final authority, context/CSRF and both replacement verifiers are checked again after out-of-transaction decryption. HTTP composition and client controllers retain their following tasks.

Native coordination has one renewal per active auth generation. Before the request, atomically replace one SecureStore value with a versioned envelope containing the old renewal secret, operation ID, request-start time and pending state. After success, atomically replace that same value with the new renewal secret/rotation version before installing the access credential. On a crash, retry the saved operation only within the supported window; use request-start plus 60 seconds as a conservative local cutoff, while the server's commit-time deadline remains authoritative. If recovery is late or storage cannot safely commit, require password sign-in. Never delete the old record before securely writing its replacement. This single-record strategy requires real platform validation; do not assume transactions across multiple SecureStore keys.

Web tabs coordinate renewal with Web Locks where supported and BroadcastChannel notifications; only nonsecret operation/version/lease metadata may be shared outside cookies. If unavailable, server settling/conflict behavior remains the fallback: a losing tab waits for cookie state and revalidates, rather than treating the benign race as compromise. Do not automatically clear current cookies on a rotation-conflict response. A per-tab promise alone is insufficient.

Request replay after successful renewal is limited to safe reads once. Mutations are replayed only under an exact document 26 guarantee/idempotency key; never replay all POSTs. Capture auth generation and rotation version for every continuation: logout/account switch supersedes pending renewal, storage installation, navigation and cache writes. Late browser Set-Cookie responses can repopulate a revoked or older rotated cookie; JavaScript generation guards cannot prevent that transport effect. Server token/family revocation and revalidation are mandatory. An older installed cookie may require sign-in after the supported recovery window; it cannot grant access merely because it exists.

## 14. Password recovery and replacement

Public recovery returns a generic accepted response and opaque flow for every valid canonical address. Issue a real recovery challenge only for a verified active eligible account; other identities use nonverifying decoy behavior. A recovery request does not suspend the account, change its password, revoke sessions or prove control of its mailbox.

The reset submission contains the flow handle, current email code and proposed new password in a bounded JSON body. Validate the new password policy before proof processing. Admit/count proof and verify its digest/current revisions in a short transaction, compute the new Argon2 hash outside the transaction, then revalidate and atomically consume the still-current challenge and replace the credential. Concurrent successful-looking resets can install at most one password; stale proof/computation must fail without overwriting the winner.

P03-S03-T002 implementation disposition (2026-11-01): recovery issuance is independent of new-registration admission and never creates a pending user or changes an existing credential/session. Eligibility includes current verified active account, open effects gate and current credential revision; unknown/ineligible addresses receive inert flows. Password reset reuses the single-use proof reservation protocol with recovery-only eligibility and no provisional candidate hash. Run pure complete new-password validation before code attempt admission, using the flow's actual account identity where available. Return the same narrow invalid-proof result for policy failure and decoy proof, avoiding an account-variant weakness oracle; structural DTO errors remain invalid request. Hash only a valid reserved candidate outside SQL, then recheck captured account/credential/epoch/lifecycle/deadlines and consume once. Registration policy does not disable recovery of existing eligible accounts. Exact consumer HTTP composition, client journeys and actual mailbox receipt remain separately owned.

The reset commit increments the security epoch, revokes **all sessions including the current device**, consumes/cancels account recovery challenges, invalidates reauth/Telegram-link grants and removes replay envelopes. The new password requires an ordinary sign-in; a recovery code is not a general login token. Other consumed proof reuse fails. Invalid/expired/superseded code, lifecycle change or wrong purpose cannot change a password.

Authenticated password change requires an action-bound fresh reauthentication grant plus the new password. Apply the same hash/revision/atomic replacement and all-session revocation policy. Require a different password from the current one; validate this without retaining historical plaintext. Success on one client signs other clients out on their next validation. Show that consequence before confirmation.

P03-S03-T003 verifies a grant nonconsumingly and admits its bounded safe intent before expensive password verification/hash work, with no transaction held during computation. Final use rechecks authority, current credential/target revision, original deadlines and receipt binding, then consumes the grant with credential/epoch/all-family revocation and safe outcome together. Cancel outstanding account proof/mail material, preserving preferences and the effects gate. A same-password candidate is invalid request and consumes no grant. Definite pre-final failure abandons its receipt where current authority/storage permit; unresolved admission cannot outlive the original grant deadline. Unknown final commit acknowledgement remains available only through safe outcome/current-resource reconciliation, never automatic password/grant resubmission. Applicable browser credential cookies clear on success; coordination context is not acquired after account locks. UI disclosure, full journeys and actual live/native/manual qualification remain their owning tasks.

Recovery does not alter catalog ownership or silently retarget Telegram. Existing product rules/destinations and alert preferences remain owned by the account; workers still check current active-account and rule/destination controls under document 18. A routine password change does not itself pause alerts or create a product-price event. An operator security suspension is a separate lifecycle action that blocks effects. Mailbox loss has no undocumented operator bypass, security-question fallback or SMS route; establish a separately approved support/recovery policy before claiming that case is recoverable.

## 15. Reauthentication and sensitive actions

Issue a fresh action-bound grant only after current password verification for a valid active session. Grant secret: 32 random bytes, protected verifier, five-minute lifetime, account/family/security-epoch binding and one specific action. It grants no general catalog access and is stored only in client memory.

Require such a grant for password change, account deletion, logout-all, revoking another family, Telegram linking confirmation/replacement and deliberate destination ownership release. Bind relevant destination or account revision where the action affects it. An exact action can alternatively verify the password in the same request if document 26 specifies the identical boundary; do not accept a generic old `reauthenticatedAt` flag from the client.

Consume the grant in the same transaction as the sensitive mutation. Wrong action, expired grant, revision/security change, use from another family or prior consumption fails. Concurrent confirmation attempts cause one effect. Lost responses use the action's safe durable outcome/status contract without replaying secret-bearing grants. No production operator can impersonate the user by setting a client field.

P03-S03-T001 implementation disposition (2026-10-31): current-password verification runs outside SQL locks, then issuance rechecks the captured credential revision/hash, current session/epoch and owned target under the global context-before-account order. Wrong current password returns ACTION_PROOF_INVALID without revoking ordinary access; verifier/storage unavailability is a dependency failure. A grant remains bound to the family across legitimate credential rotation, but its use still requires the current access credential and web family CSRF. Consumption and a short trusted SQL effect share one transaction, including final deadline checks; no external provider or password hash runs in that callback. The service supports account and session targets now. Telegram target resolution remains CAPABILITY_UNAVAILABLE until P09 supplies actual owned resources. No endpoint, fixture or fabricated destination substitutes for that prerequisite. See [decision](Implementation/DECISIONS_LOG.md#dec-044--single-use-action-grants-under-current-authority) and [primary evidence](Implementation/Evidence/P03/P03-S03-T001_Action_Bound_Grants.md).

## 16. Logout, sessions and client isolation

Ordinary logout revokes the current family, all its credentials/replay envelopes and action grants, then clears the matching browser cookies or native credential envelope. A revoked renewal secret cannot recreate the session. Other families remain valid unless the user explicitly requests logout-all with reauthentication.

Provide an owned session inventory with issuance/last-use time, bounded client label and current-session indication. Do not expose access/renewal digests, raw secrets, unrestricted IP history or another account's families. Revocation is idempotent and revision/lifecycle safe; details and pagination belong in document 26.

If native logout is offline, immediately clear local credentials/private state and show “Signed out on this device; server revocation was not confirmed.” Do not imply that the stolen/remote credential stopped working; its server lifetime still applies. If a browser logout request cannot reach the server, JavaScript cannot erase HttpOnly cookies: gate/clear local private UI and record only a nonsecret logout-pending marker, then revoke before any later authenticated bootstrap. Offer retry; do not silently resume from the old cookie on reload.

Follow document 7: cancel queries, discard owner drafts, destroy/reset the QueryClient scope and increment auth generation. A late request, mutation callback or credential response from account A must not enter account B's scope, including logout followed by login as A. No auth forms are persisted. Background native work does not continuously renew an otherwise unused family.

## 17. Authentication email transport and reliability

Nodemailer is an SMTP client, not an email account or evidence of inbox receipt; it supports explicit TLS requirements. [S07] Evaluate an existing authorized transactional SMTP route first. Record automated-use permission, no-new-charge terms, quotas, sender/domain ownership, credential security and actual recipient receipt. Self-hosted SMTP is conditional on network/sender/reputation configuration, not a guaranteed free delivery solution.

Production mail stays capability-disabled until Q-002 passes. Configure a fixed sender and validated SMTP endpoint, authenticated TLS/STARTTLS as applicable, certificate verification and bounded connections. Do not downgrade TLS, trust arbitrary client SMTP settings or include user-controlled mail headers/attachments. Document 29 freezes actual sender/DNS/relay deployment, rather than inventing a provider here.

Account-message deliveries are separate from price-alert events/destinations. Each code issuance creates one durable delivery with the same fixed challenge expiry, current purpose/account/credential revisions, encrypted payload and stable message identity. Workers authorize under account-then-challenge-then-delivery locking, commit, and call SMTP outside transactions. Deleted/superseded/expired/consumed proof must not be submitted by unauthorized pending work. As with document 18, a mutation after authorization cannot recall an already submitted email.

| Setting | Account-email policy |
|---|---|
| Concurrent SMTP calls | Two globally for the configured route |
| Deadline | 20 seconds total; connection/greeting subdeadlines no more than five seconds each |
| Claim | 45-second lease; ten-second heartbeat; two-second authorization start window |
| Attempts | Three total authorized sends per challenge delivery |
| Definite retry delays | 30 and 60 seconds plus stored 0–20% jitter; provider not-before takes precedence |
| Minimum usable lifetime | At least 60 seconds remaining before beginning a send; otherwise expire without sending |
| Provider quota | Mandatory configured route-specific no-cost quota; exhaustion defers/expires without paid fallback |
| Payload cleanup | Erase encrypted code payload/provisional delivery material on terminal state, or within five minutes by maintenance |

SMTP acceptance means the relay accepted the message, not that the recipient received/read it. Permanent recipient/configuration rejection terminates or disables the affected route. Definite temporary rejection or proven non-submission can retry within bounds. A timeout after possible acceptance is recorded as uncertain.

Unlike a price-alert message, an uncertain account email may be retried within the three-attempt budget using the **identical code, expiry, destination and message identity**. Duplicate copies of that still-single-use code may arrive; they cannot create additional account transitions. This is an explicit account-message policy, not guaranteed SMTP deduplication. Recovery waits until the previous saved send deadline plus five seconds before another send; old workers cannot resume an expired authorization. Never mint a new code inside transport retry. A deliberate user resend issues/supersedes through section 7.

Fake SMTP, local capture and deterministic codes are test-only isolated transports, never production verification shortcuts. Live acceptance requires deliberate authorized mail to the intended test owner, actual receipt, code consumption, expiry/resend cases and recovery usability. Sending a code does not enable email price alerts.

## 18. Account deletion and background-effect shutdown

Account deletion requires an authenticated active owner, expected account revision, fresh delete-specific grant and explicit confirmation of loss of private data. Explain session revocation, Telegram effects and the applicable retention/backup policy before submission. It is not triggered by a GET, deep link, logout or provider update.

In one short transaction, follow the global context/crypto/account order (current browser context first only when web proof participation requires it), lock account/control, consume confirmation proof, mark deletion requested, increment security/control revisions, revoke sessions and all auth/link/action challenges, cancel unauthorized account mail and set the global external-effects gate closed. Commit a durable idempotent cleanup request/outbox. This logical shutdown takes effect at commit, independently of later physical cleanup.

Collection/alert workers recheck active owner demand and current controls. This owner no longer contributes scheduling demand; targets still needed by other active owners continue. Document 18's boundary applies to price messages: deletion before dispatch authorization prevents sending; an already-authorized message may complete. Do not promise external recall or removal of Telegram/email copies already received.

Cleanup removes this account's private associations, categories/items, rules, destinations, sessions, protected proof material and owner-specific evidence under documents 20/25/30. Preserve permitted shared source observations still legitimately needed by other users. Release Telegram ownership reservation only at the explicit destination-release cleanup transition, after pending old-revision work is fenced. Canonical email release and permitted re-registration are similarly terminal cleanup decisions; they never transfer an old account's catalog/session identity.

Show deletion accepted/processing/completed truthfully. No ordinary login cancels deletion, and no automatic restore is offered initially. Account-free lookup of deletion status must not disclose identity or become an access token; document 26 must specify a narrowly scoped receipt or omit public polling. Cleanup retries are idempotent. Completion requires the defined live-data purge/release checks, not merely a checked queue job.

Physical erasure deadlines, minimal deletion/revocation tombstones, legal/source obligations and backup expiry are frozen by document 30 before release. Do not promise immediate removal from all backups. Restore must reconcile deletion instructions before private visibility or external effects resume.

## 19. Persistence, security boundaries and recovery

Use document 5's `users`, `password_credentials`, `sessions`, `session_tokens`, `auth_challenges`, `auth_attempt_buckets`, `account_message_deliveries`, idempotency and deletion records. Document 25 must specify provisional challenge hashes, preauth/browser coordination contexts, action grants, replay-envelope ciphertext, consumed-token markers, uniqueness, indexes, lock modes and cleanup relations.

Use distinct runtime key purposes for token digests, low-entropy proof verifiers, CSRF derivation, abuse fingerprints and transient/destination encryption. Keys remain outside the database, with version references and recovery/rotation instructions in documents 20/29/30. A password hash is verified with Argon2; do not confuse it with a high-entropy session digest or reversible email-delivery ciphertext. Retiring a key must not silently invalidate arbitrary live records or permit old proof replay.

API handlers validate transport/schema and call account services; shared server modules own proof, password, session and lifecycle transitions. Workers receive stable internal intent IDs, never passwords or plaintext OTPs in queue envelopes. Client-safe packages expose only allowlisted account/status contracts. Store credentials, Telegram bot credentials and SMTP secrets never reach client bundles.

All private requests derive account identity from current validated server state. Lists, nested IDs, histories, mutations, jobs, destinations, status queries and cursors require owner enforcement. Absent and foreign private resources share the documented not-found behavior. Account access is not inherited from knowing a shared source ID.

Within a verified client scope, private requests also assert the expected account/transport context under document 26. The server compares that assertion with its authenticated principal before any business effect; it is a mismatch guard, never an authorization source. A tab still scoped to A after another tab switches shared cookies to B must fail safely rather than read B into A's cache or create A's draft under B. Return a generic changed-context result without another account's data. Clients coordinate login/logout across tabs, gate mismatches and perform explicit bootstrap/account-scope transition before further private work.

Follow document25 section20's one global order. A transaction that needs durable browser coordination locks all relevant `browser_auth_contexts` rows first in stable ID order, then any applicable earlier shared-policy/target guards, then affected accounts in stable ID order, then credentials/session/challenge/grant controls and related delivery/audit/outbox/deletion records in stable order. Auth-only operations normally need no shared source/target guards. An account-only operation may begin with its account locks but must never acquire a browser coordination row later; newly discovered earlier scope requires rollback and bounded retry.

Browser login admits its monotonic operation in a short context-only transaction, commits before password hashing, and completes in a new context-before-account transaction. Lock the context, recheck its admitted operation revision/expiry, read its now-stable previous binding, and lock the previous/new account IDs once in sorted order. Recheck lifecycle, credential revision and security epoch before replacing a family or applying the cap. Logout can admit/fence and revoke in one short context-before-account transaction because it performs no expensive hash. Web renewal that validates the current coordination binding also takes context before account; it does not increment the login/logout operation revision. Native operations acquire no browser context.

Account-only password reset/change, logout-all, other-session revocation and immediate deletion shutdown revoke families under account/control locks without clearing their browser-context pointers in that transaction. A stale pointer grants no access: bootstrap/renewal must still reject a revoked, expired or epoch-invalid family. Eviction of a family belonging to another browser context similarly does not lock or rewrite that other context. This prevents reversed context/account acquisition during concurrent cross-account replacement or cap eviction. Physical cleanup/binding repair that needs context rows is a separate context-first unit; it must not rely on a cascade that acquires an earlier context lock from a later family/account deletion.

Where an operation also touches document18's source/item/destination controls, retain the full document25 tier order and recheck captured scope; never request an earlier guard while holding a later one. Expensive hash work, nonce allocation and network calls stay outside domain-lock transactions. These recipes establish the contract; controlled interleaving tests in the owning implementation tasks must prove the actual behavior.

Restored environments initially pause outbound effects and invalidate restored session families, preauth/browser coordination contexts, email/link challenges, action grants and replay envelopes before login/effects resume. Reconcile deletion/revocation records against the documented recovery source. Require fresh password login and new codes; restored expired proof cannot be presented as newly issued. Production and test secrets, databases, SMTP routes and bot identities remain isolated.

## 20. User experience and failure states

Use familiar signup, verify-email, sign-in, forgot-password, reset-password, sessions and deletion screens in both clients. Explain code purpose/expiry, latest-code-only behavior, resend availability and current delivery capability. Never say “Code delivered” because intent was accepted; show “Request accepted” or “Email submitted” only where supported without public enumeration.

Password forms support password-manager/autofill semantics, explicit visibility and keyboard accessibility. Code fields permit paste and leading zeros without numeric conversion. Display safe format/policy feedback, generic credential/proof failure, expiry, rate delay and service-unavailable states. Show verification-required only after the allowed credential/flow proof.

Reauthentication is a short explicit workflow; sensitive actions wait for authoritative server success. Renewal conflicts, network loss and secure-storage failure have retry/sign-in guidance without silently mixing owners. Email/recovery/code links navigate only to a safe app route, carry no proof secret, and never automatically mutate account state.

Document 23/24 must settle concrete browser/tab and native device behavior. Browser sign-out while offline, native reinstall, storage-write failure and access expiry are acceptance cases, not optional polish. Avoid any UI promise that contradicts the server authorization or external-delivery boundary.

## 21. Required boundary examples and acceptance evidence

These rows specify expected behavior, not a blanket verification claim. Executed S01 primitive scope is recorded in the [registration/proof/mail gate](Implementation/Evidence/P03/P03-S01-T008_Registration_Gate.md). Session/transport/recovery/deletion/client/live examples retain their owning task checks; synthetic mail does not prove mailbox receipt.

| Case | Expected result |
|---|---|
| Concurrent signup for canonical-equivalent addresses | One pending/account identity; no duplicate active credentials |
| ` Person@Example.com ` versus `person@example.com` | Same application email identity after permitted normalization |
| `person+shop@example.com` versus `person@example.com` | Distinct; no tag stripping |
| Fourteen-character new password | Reject; fifteen permitted characters still require blocklist evaluation |
| NFC-equivalent password spellings | Same normalized verifier; surrounding password spaces remain significant |
| Preregistration by another person, then owner's admitted signup/proof | Only current challenge-bound candidate password installed |
| Code `00001234` | Eight-character proof preserved, including zeros |
| Correct fifth code attempt before expiry | Success once; wrong fifth locks that challenge |
| Correct code exactly ten minutes after issue | Expired; no activation/reset |
| Old code after admitted resend | Superseded; no transition or extended validity |
| Recovery for absent versus existing address | Same public acceptance shape; no existence/status oracle |
| Invalid code or reset requested without valid proof | Password/session state unchanged |
| Valid reset races a prior-password login | Security revision fencing prevents an old-hash session from surviving reset |
| Password change/reset succeeds | All families revoked; normal sign-in required |
| Access exactly 15 minutes old | Expired; valid renewal may issue fresh access subject to family gates |
| Family idle seven days or absolute 30 days | Cannot renew/revive, even with a known secret |
| Same renewal operation/old token retried at 59 seconds | Same replacement response; no second rotation |
| Different operation/old token at 59 seconds | Rotation conflict; no secret and no immediate family revocation |
| Consumed renewal token at 60 seconds | Reject and revoke family as reuse |
| Native crashes after rotation before storage commit | Saved operation can recover within window; otherwise require sign-in |
| Browser tabs race renewal | One rotation; losers revalidate cookie state without blind logout |
| Earlier browser login response arrives after a newer login | Earlier context family is revoked; its late cookies cannot authorize private access |
| Tab A sends an owned-scope request after shared cookies switch to B | Expected-context mismatch blocks data/cache/business effects until explicit scope transition |
| Unsafe browser request missing CSRF/origin proof | Reject; native issuance cannot bypass browser checks |
| Cookies plus bearer auth | Reject ambiguous transport |
| Cold start cannot contact server | Unavailable/retry; no unverified persisted private catalog |
| Browser offline logout | Clear/gate local UI; report unconfirmed revocation and process pending logout before bootstrap |
| Logout then account B login; late account A continuation | No A data, credentials, navigation or toast installed in B's scope |
| Deletion commits before queued dispatch authorization | Suppress access and external submission; cleanup remains independent |
| Deleting A while B needs a shared source | B's permitted tracking/history stays usable |
| Mail relay accepts but recipient never receives | Acceptance is not receipt; Q-002 is not satisfied by that event |
| No validated mail route | Verification/recovery release gate remains blocked; no insecure automatic fallback |

| Requirements/journeys | Required verification |
|---|---|
| FR-AUTH-001/002; UJ-001 | Canonical uniqueness, provisional credential binding, attempts/resend/expiry, restricted policy and real permitted mail receipt |
| FR-AUTH-003/005; UJ-002 | Web/native issuance, cookie/CSRF flags, rotation replay/races, expiry, logout and storage/network failures |
| FR-AUTH-004; UJ-003 | Enumeration-safe recovery, proof reuse rejection, hash/install races, fresh action grants and all-session revocation |
| FR-AUTH-006; UJ-004 | Owner-negative API/job/cache/status tests and late generation callbacks |
| FR-AUTH-007; UJ-005 | Logical deletion commit, queued-effect fencing, idempotent purge, shared-source preservation and restore reconciliation |

Use controlled clocks, isolated transport fixtures and real PostgreSQL concurrency/rollback tests. Inject crashes between proof validation/hash computation, rotation commit/response/storage commit, SMTP authorization/outcome persistence and deletion commit/cleanup. Verify source/header/log redaction and global durable rate counters across restarts/replicas. Test supported browser engines and real native storage/install behavior separately.

Live email testing requires deliberate authorized use of the intended test mailbox; CI never contacts arbitrary real users or dumps production codes. Authentication-email receipt, native credential behavior and Telegram/store alert readiness are distinct gates. Record measured hash capacity and all blocked evidence in the implementation files when authored; no phase progress is established here.

## 22. Implementation dependencies and agent rules

| Dependency | Required contract/evidence |
|---|---|
| Mail feasibility; Q-002 | Existing route permission, quota, no-new-charge terms, actual receipt and recovery behavior |
| Security/privacy; document 20 | Proxy trust, secrets/encryption, response timing analysis, CSP/XSS controls, account suspension, retention fingerprints and operator recovery limits |
| Exact data model; document 25 | Canonical unique key, state/epoch guards, token purposes/rotation/replay, provisional credentials, atomic attempts, challenge/grant/deletion schemas and lock order |
| Exact API; document 26 | Transport-specific operations, CSRF bootstrap, flow/decoy behavior, idempotency, cookie clearing, safe errors/status reads and secret-response policy |
| Web/native; documents 23/24 | Tabs/renewal coordination, generation guards, SecureStore single-record recovery, offline logout, reinstall and device acceptance |
| Deployment/operations; documents 29/30 | HTTPS, mail/domain configuration, server hash budget, key rotation, physical purge/backup deadlines and safe restore |
| Release/tasks; documents 31/32 and Implementation files | Confirmed restricted/public policy, included flows, requirement-task-test mapping and evidence |

Agents read these dependencies before implementing account work. Keep pure normalization, password-policy checks, challenge decisions, session coordination, repositories and transports separate. Do not copy reference health-app credentials/contracts, add a hosted auth dependency, relax verification because SMTP is unavailable or mark fixture output as production acceptance. Synchronize material changes through the decision log and authoritative documents when that workflow exists.

## 23. Official references and review record

Official guidance checked on **2026-10-01**. Recheck before implementation against pinned libraries and real provider/platform configuration. These sources justify technical guidance, not this project's numerical defaults or a claim that its authentication has been audited.

| ID | Source | Used for |
|---|---|---|
| S01 | [NIST SP 800-63B-4 — authenticators/passwords](https://pages.nist.gov/800-63-4/sp800-63b/authenticators/) | Password length, normalization, blocklists and usability guidance |
| S02 | [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) | Argon2id and documented cost guidance |
| S03 | [OWASP Forgot Password Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html) | Enumeration resistance, proof generation/expiry and recovery safety |
| S04 | [OWASP Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) | Session lifecycle and cookie protections |
| S05 | [OWASP CSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) | Stateful synchronizer tokens and origin/defense-in-depth controls |
| S06 | [Expo SecureStore reference](https://docs.expo.dev/versions/latest/sdk/securestore/) | Protected storage, platform persistence and backup caveats; SDK 57 behavior still needs validation |
| S07 | [Nodemailer SMTP transport](https://nodemailer.com/smtp) | SMTP transport and explicit TLS configuration; mail service/deliverability remain separate |

Email-code verification/recovery, restricted registration, provisional password binding, lifetime/attempt defaults, encrypted rotation replay and conservative restore are project design choices. No source establishes a free production mail route, certifies this design, or substitutes for the implementation and acceptance work.

## P03-S01-T004 implementation note — 2026-10-25

The durable admission primitive now implements the reviewed numeric rolling ceilings. Ingress network admission, trusted account/anonymous classification and one endpoint operation are separate charged stages; all applicable budgets at each stage reserve atomically. Earlier ingress charges remain when a later stage denies. Endpoint denial adds no empty buckets or partial identity/network reservation. Issuance uses distinct registration/recovery identity windows plus the combined network cap. Random current-cost dummy verification gives wrong, absent and ineligible candidates the same awaited expensive path and rejected class; counter/key/hash failures remain unavailable. This is not account verification or session issuance. Actual routes, single-use proof attempts, concurrency admission and cleanup retain their owning tasks. [Primary evidence](Implementation/Evidence/P03/P03-S01-T004_Durable_Abuse_Admission.md).

## P03-S01-T005 implementation note — 2026-10-25

Challenge issuance time is the confirmed durable endpoint-admission timestamp. Hashing and envelope preparation consume part of the original600 seconds rather than starting a later lifetime. The public resend time is that same timestamp+60 seconds, aligned with its rolling spacing fact. A clock behind confirmed admission fails unavailable. This preserves the numeric policy while expensive work stays outside SQL locks.

Restricted signup now prepares challenge-bound candidates and encrypted mail intents without installing an active credential or session. All admitted structurally valid real/decoy inputs take the same new-password hashing path. New pending accounts use creation+48 elapsed hours; supersession preserves the original deadline and erases the old challenge candidate/code. Ineligible or expired identities receive inert flows, never renewed pending lifetime, mail or automatic activation. Actual resend/proof installation, mail attempts and route binding retain T006/T007/T008. No allowlist entry proves mailbox control or live mail readiness. [Primary evidence](Implementation/Evidence/P03/P03-S01-T005_Restricted_Signup_And_Provisional_Credentials.md).

## P03-S01-T006 implementation note — 2026-10-25

Registration resend uses the original confirmed message-admission identity for all three per-identity budgets, including ownerless decoys. It creates a fresh code/handle only after admission and preserves the current candidate and original pending deadline. A stale flow cannot replace a newer candidate. Missing protected budget references fail unavailable; no process-local email cache, new email request field or new budget identity is substituted.

Proof reservation and completion are separate, bounded, durable stages. Reservation increments once under account/challenge locks, binds current revision/epoch and original expiry, and returns only an internal one-use permit after confirmed commit. A valid fifth reservation can finish without incrementing again; a wrong fifth exhausts the challenge and erases its sensitive material. Completion rechecks current lifecycle, purpose, reservation, candidate profile and deadlines, installs that exact candidate, activates the account, advances account/security/control revisions and cancels other pending work in one transaction. Advancing the security epoch fences any pre-activation authority; proof grants no session. Password hashing/encryption remains outside SQL locks.

Only code-proven submissions allocate a narrow S-class receipt. An uncertain commit is not automatically retried. The exact flow, original receipt key and transport can read its safe outcome until the unchanged challenge deadline, without replaying the code, revealing account/resource IDs or granting ordinary access. An unresolved reservation can remain in progress until invalidation/expiry; this is not successful verification. HTTP/CSRF/session binding, recovery-password replacement, durable mail dispatch and expired-material maintenance retain their owning tasks. [Primary evidence](Implementation/Evidence/P03/P03-S01-T006_Proof_Consumption_And_Resend.md).

## P03-S01-T007 implementation note — 2026-10-25

Stable-ID mail dispatch now has generation-fenced claims, durable attempts, shared SMTP quota/slots and the section17 deadlines/backoff. Crypto opens outside SQL; authorization commits before transport. Monotonic elapsed time plus a fresh DB start check prevent delayed acknowledgements from opening late sends. Retried code/destination/expiry/message identity remain unchanged; uncertain outcomes retain quota and original deadline/grace. Stale completion cannot replace a new claim or free its newer permit.

API produces/cancels intents and cannot write SMTP attempts; workers cannot create intents or modify account credentials. Narrow helpers supply ordered locks, expired-proof erasure and disable-only route control. Default worker runs keyless priority cleanup with no production sender. Fake SMTP stays in isolated test/preview composition. Provider acceptance erases mail payload but neither verifies an account nor proves recipient receipt. [Evidence](Implementation/Evidence/P03/P03-S01-T007_Account_Mail_Delivery.md) owns actual checks and limitations; HTTP/session journeys and Q-002 remain separate.

P03-S03-T004 session/logout disposition (2026-11-01): current-owner bounded SessionSummary navigation and exact granted noncurrent-family revoke/logout-all are explicitly composed. Logout-all advances account epoch/control/revision and revokes caller too; it preserves password/verification/preferences and does not acquire other contexts after account locks. Both sensitive actions retain safe24-hour S outcomes, readable after normal fresh login, without replaying private responses. Native L-class logout uses a matching presented access digest only for its own family; unknown/revoked/expired acknowledgement establishes no ordinary access or prior-existence claim. Browser cold restoration checks both guarded marker stores; failure stays gated until deliberate confirmed revocation. That existing same-origin bootstrap supplies CSRF/context only, without private restoration. Session-storage/memory fallback reports its narrower persistence. Native serialized logout erasure and late-response generation checks are source/controller verified; actual app-private storage/device qualification remains P11. [DEC-047](Implementation/DECISIONS_LOG.md) and [primary evidence](Implementation/Evidence/P03/P03-S03-T004_Session_Controls_And_Logout.md) own exact scope.

Browser marker resolution uses the bounded nonsecret acknowledgement key defined in D23 section20; matching intent identity resolves a marker logically without unsafe cross-tab compare-and-delete. No credential/private body or account identity is stored.

P03-S03-T005 admission disposition (2026-11-01): current owner/revision/delete grant and explicit confirmation now atomically commit deletion_requested, closed external effects, epoch/control/revision, revoked family/grant/proof material, cancelled mail, safe audit, original24-hour202 receipt and delete_account outbox. The client pre-generates locator/key; the server independently generates requestId. Requested/processing/blocked is not physical purge. Web admission validates its current context before crypto/account; native acquires no context. No operation follows other context pointers after account locks. Narrow public status permits safe state/times only, with normal CSRF/public admission; unknown/wrong/expired pair exposes no identity. [DEC-048](Implementation/DECISIONS_LOG.md) and [primary evidence](Implementation/Evidence/P03/P03-S03-T005_Deletion_Admission_And_Receipt.md) distinguish admission, physical cleanup and independent recovery.
