# 26 — API Contract Specification

> Project: Personal Price Tracker — working title  
> Version: 1.1.0
> Date: 2026-10-24
> Status: authoritative consumer API contract; common scalars/envelopes implemented, P03 admission/locking reconciled, auth/domain endpoints and their qualification pending
> Placement: `Documents/26_API_Contract_Spec.md`  
> API root: `/api/v1`  
> Consumers: React web and React Native mobile, using the same backend services

## 1. Purpose and authority

Define the client-visible operations, schemas, authentication boundaries, ownership checks, errors, revision checks, pagination, and outcome recovery needed to implement the personal catalog. Saving a store link, admitting collection work, observing a valid price, qualifying an alert, and provider acceptance are separate outcomes. The contract preserves those distinctions.

This document refines [06_API_Design.md](06_API_Design.md). [25_Data_Model_Spec.md](25_Data_Model_Spec.md) owns persistence types and invariants. Documents 12–20 own integration permissions, matching, collection, price interpretation, history, alerts, authentication, and security. Documents 23/24 own client lifecycle and storage. An endpoint does not weaken those policies or establish a live capability merely because its schema exists.

The uploaded health-project API file is a structural reference only. Its entities, authentication lifetime, database, and completion claims are not requirements here. This specification introduces no paid service, public price-search service, retailer-session collection, phone/SMS login, Google login, or guaranteed personalized checkout price.

Implement shared schemas in `packages/contracts/` and the injected-transport client in `packages/api-client/`, following document 04. Fastify routes validate and authorize, call application services, and serialize explicit DTOs. They do not fetch retailers or submit Telegram/email messages inline. Durable intent, domain mutation, idempotency outcome, and outbox publication commit together where specified.

## 2. Protocol and scalar contracts

### 2.1 HTTP behavior

All paths below are relative to `/api/v1`. Production requires HTTPS and the configured origin. Web uses same-origin requests. Native uses the fixed release-configured API origin; product links never select an API server. No endpoint performs an action on GET, except bounded authentication bootstrap metadata issuance explicitly described in section 4; GET never alters catalog, collection demand, rule episodes, or delivery state.

Requests with a body use `Content-Type: application/json`. Responses with a body use `application/json; charset=utf-8`. Require `Accept` to allow JSON; an incompatible explicit value returns `406 NOT_ACCEPTABLE`. No multipart, XML, JSONP, or JSON Patch. Unknown query, body, and object properties fail validation. Duplicated query keys, malformed percent encoding, duplicate JSON property names, and invalid UTF-8 return `400 INVALID_REQUEST`; do not rely on last-key-wins parsing. Compression/body decoding must enforce expanded bounds before parsing. Request content encodings other than identity are initially rejected with `415 UNSUPPORTED_MEDIA_TYPE`.

All authenticated, auth-flow, private search, and secret-bearing responses, including errors, use `Cache-Control: no-store` and `Pragma: no-cache`. Set `Vary` for relevant Origin/auth transport handling; it does not authorize caching. Initial capability/store/profile responses also use no-store to prevent obsolete permissions being represented as current. No ETag, `304`, `If-Match`, or `412` contract in v1. Private data is not stored in a service worker or native persistent query cache.

| Status | Meaning |
|---|---|
| 200 | Read, completed update/action, or generic account-flow acknowledgement |
| 201 | Private resource created; `Location` contains only its relative API path |
| 202 | Durable work/cleanup admitted; not observed price, completed cleanup, sent message, or email receipt |
| 204 | Successful removal/logout; empty body, never an envelope |
| 400 / 406 / 413 / 415 | Schema/protocol, Accept, body bound, or media-type failure |
| 401 | No valid ordinary session, invalid credentials, or changed client account context |
| 403 | Browser origin/CSRF failure, forbidden visible action, or invalid action-specific proof |
| 404 | Absent or foreign private resource; same public response shape |
| 409 | Revision, lifecycle, duplicate, rotation, or operation conflict |
| 422 | Syntactically valid input violates domain semantics |
| 429 | Caller/source admission rate limit; valid bounded `Retry-After` seconds |
| 500 / 503 | Unexpected sanitized failure, or unavailable dependency/capability/capacity |

`201`/`202` Locations contain resource IDs, never tokens, OTPs, product URLs, Telegram deep links, receipt keys, or cursor data. Redirect responses are not used for auth or product-link resolution.

### 2.2 Scalars and bounds

The aliases below are semantic types. Generated validators enforce the constraints; TypeScript `string` alone is insufficient.

| Alias | Wire contract |
|---|---|
| `Id` | Canonical lowercase UUID; newly created IDs are cryptographic UUID v4 |
| `Revision` | Canonical positive unsigned decimal string, up to signed bigint maximum |
| `UInt` | Canonical unsigned decimal integer string; no sign/exponent/leading zeros except `0` |
| `Minor` | `UInt`, 0–1,000,000,000,000; currency INR, scale 2; target prices strictly positive |
| `Quantity` | Positive exact decimal, at most 18 whole and six fractional digits; no exponent; integer for count |
| `Instant` | UTC ISO string, milliseconds, `Z`: `YYYY-MM-DDTHH:mm:ss.sssZ`; valid calendar instant |
| `Code` | Reviewed lowercase safe reason `[a-z][a-z0-9_]{0,79}`; not raw provider text |
| `VersionKey` | Reviewed ASCII identifier, max 80 characters; not client-executable configuration |
| `Secret` | Canonical unpadded base64url encoding of 32 cryptographically random bytes, 43 characters |
| `Cursor` | Opaque authenticated cursor, max 2,048 bytes; no client decoding requirement |
| `SafeUrl` | HTTPS URL, max 2,048 UTF-8 bytes; validation rules in section 7 |
| `Currency` | Literal `INR` in the initial enabled registry; no implicit conversion |

Text fields use document 25's character limit and at most four times that limit in UTF-8 bytes. Reject disallowed controls. Product/store strings are plain text; clients escape them, never render returned HTML. Names use NFC and documented trimming; passwords follow the distinct document 19 normalization. Money, revisions, exact durations, sequence-like values, and quantity do not pass through floating-point serialization.

All declared response fields are required, including fields whose value can be null. `?` appears only for optional request/query properties. In PATCH, absent means preserve; explicit null clears only nullable writable fields. An empty patch is invalid. Server-owned ID, owner, revision, timestamps, source evidence, observed prices, capabilities, and delivery state are never mass assignable.

### 2.3 Envelopes

```ts
type Id = string;
type Revision = string;
type UInt = string;
type Minor = string;
type Quantity = string;
type Instant = string;
type Code = string;
type VersionKey = string;
type Secret = string;
type Cursor = string;
type SafeUrl = string;
type Currency = "INR";
type Transport = "web" | "native";
type Basis = "unconditional_listed" | "known_mandatory_total";

interface Meta {
  requestId: Id;
  serverTime: Instant;
  apiVersion: "v1";
  replayed: boolean;
}
interface Success<T> { data: T; meta: Meta }
interface Failure {
  error: {
    code: ErrorCode;
    message: string;
    details: Array<{ path: string; code: Code }>;
    retryAfterSeconds: number | null;
  };
  meta: Meta;
}
interface Page<T> {
  items: T[];
  nextCursor: Cursor | null;
  cutoff: Instant;
}
interface Acknowledgement { acknowledged: true }
interface MutationReceipt {
  operation: string;
  resourceId: Id | null;
  resourceRevision: Revision | null;
  state: "in_progress" | "completed" | "unavailable";
  originalStatus: number | null;
  expiresAt: Instant | null;
}
```

`requestId` is server-generated, echoed in `X-Request-ID`; an untrusted incoming ID is not adopted. `serverTime` is response creation time and never a replacement for observation time. `replayed` is true only for a verified safe ordinary idempotency replay or bounded same-operation renewal replay. The server does not return stack traces, raw SQL, provider errors, input values, or another account's current revision.

`details.path` is a JSON Pointer to a request field, or `/query/<name>` for query errors; max 160 characters and 16 entries. Errors unrelated to valid field input use an empty array. Human messages are short English text, max 256 characters, and not a programmatic discriminator. Expected domain failures use `ErrorCode`; infrastructure proxies must be configured to return sanitized JSON where possible. Clients still handle non-JSON transport failures without treating them as successful writes.

## 3. Authentication, authorization, and account scope

### 3.1 Transport modes

| Mode | Credentials and browser boundary |
|---|---|
| Web | Opaque cookies; `credentials: same-origin`; no bearer header. Unsafe operations require Origin/Referer checks and session/preauth synchronizer CSRF token. |
| Native | `X-PT-Client: native`; ordinary requests use `Authorization: Bearer <accessSecret>`. Reject app auth cookies and browser Origin, Referer, or Fetch-Metadata headers. Renewal secret is accepted only in the dedicated native renewal body. |
| Public | Capability/profile/store reads and designated account-flow operations; no private principal implied. Auth-flow transport restrictions still apply. |

Shared private routes accept exactly one credential transport. Reject cookie-plus-bearer, bearer with browser transport metadata, renewal secret used as access, and auth cookies on native routes. Return `400 AMBIGUOUS_AUTH` for conflicting credential presentation without revealing whether either credential is valid. A forged native marker grants no identity; the real native request behavior must pass device acceptance before release.

Every scoped private request includes `X-PT-Account-ID: <Id>` from the established client account scope. Compare it with the authenticated principal before resource access or mutation admission. It is a mismatch guard, never an ownership source. Missing/malformed header returns `400 INVALID_REQUEST`; a valid different account returns `401 AUTH_CONTEXT_CHANGED` with no account data. This prevents a tab scoped to A from reading/writing under B after shared browser cookies change. Renewal, logout fencing, auth-flow operations, web bootstrap, and native session discovery are explicit exceptions because they establish/end transport context; their schemas still bind actual credentials and controls. Both clients clear private query/draft scope on any account transition.

Owner IDs are never accepted in body/query. Resources are selected using both authenticated owner and ID. Foreign IDs, missing IDs, and nested resources not belonging to the specified owned parent return the same `404 NOT_FOUND`. A valid current owner must also pass lifecycle checks at effect commit. Account suspension, deletion, stale epoch, revoked family, and expired credentials cannot be bypassed by cached DTOs, cursor, receipt, or idempotency key.

### 3.2 Web cookies and CSRF

Exact cookies: `__Host-pt-access`, `__Host-pt-renewal`, `__Host-pt-preauth`, `__Host-pt-auth-context`. All are Secure, HttpOnly, SameSite=Strict, Path=/, no Domain. Access lifetime is 15 minutes; preauth context at most 30 minutes; coordination context at most 30 days. Cookie expiry is capped at the corresponding server deadline. Renewal is also capped by family absolute/idle expiry. Browser JSON never contains raw access/renewal/cookie secrets.

`GET /auth/web/bootstrap` requires the custom header `X-PT-Web-Request: 1` and `Sec-Fetch-Site: same-origin`. If Fetch Metadata is absent in a supported browser, require an exact configured same-origin Origin, or same-origin Referer when Origin is absent, in addition to that custom header. A cross-site/same-site/none metadata value is not accepted as same-origin proof. Reject explicit foreign Origin/Referer even when other headers look acceptable. No arbitrary credentialed CORS/preflight allowance exists. This GET bootstrap rule works with the production no-referrer policy without assuming browsers attach Origin to GET; supported engines must pass the actual header tests. Issue/reuse bounded preauth and coordination contexts if necessary; bootstrap does not renew a family or perform business writes. For an eligible existing family it returns session-bound CSRF. An expired access cookie may produce anonymous bootstrap while retaining the coordination context and allowing properly bound renewal. Browser JavaScript retains CSRF only in memory.

Unsafe web auth and ordinary private requests include `X-CSRF-Token: <Secret>`. They require exact same-origin Origin, or same-origin Referer only when Origin is absent, plus rejection of cross-site Fetch Metadata; the bootstrap GET exception is not an unsafe-request exception. Server derives/verifies the token with the separate CSRF key and appropriate context/session revision. Missing, stale, or wrong token returns `403 CSRF_FAILED`; foreign/absent required origin evidence returns `403 ORIGIN_REJECTED`. Renewal after access expiry can use current preauth CSRF with the coordination context, only when the presented renewal family is that context's current bound family; otherwise the existing family's current CSRF is required. Neither anonymous context nor CSRF grants access without the valid renewal credential. CORS never enables arbitrary credentialed origins. Session invalidity remains `401 AUTH_REQUIRED`, rather than claiming password failure.

Web login/logout include `expectedContextRevision` obtained from bootstrap. Server admits the context operation by incrementing its monotonic revision before expensive work, fences stale completion, and applies the account/control locking protocol in documents 19/25. A stale expected revision returns `409 AUTH_COORDINATION_CONFLICT`. Successful new login revokes this coordination context's previous family even if its response was lost. Response loss requires fresh bootstrap and deliberate new login; never automatic password replay. Logout fences pending issuance as well as revoking the bound family. An old response can install cookies, but those cookies cannot revive a revoked family.

Context participation uses D25's context-before-account order. Login's context-only admission commits before hashing; completion locks the context and then the sorted previous/new account set. Web renewal that validates this binding uses the same order without incrementing login/logout revision. Account-only security revocation does not acquire or clear another browser context after locking accounts; stale bound pointers grant no authorization. No public request can select a different lock/admission policy.

Historical P03-S02-T002/T003 composition snapshot: five routes supplied web bootstrap/login/logout and native login/access discovery under `/api/v1`. S02-T007 and S03-T001 subsequently expand that implemented inventory; a DTO/reference alone still establishes no endpoint. Native public login carries no prior bearer; discovery returns no credentials and its account header exception establishes the actual authenticated scope. Browser credentials remain in exact host cookies. [Web protocol checks](Implementation/Evidence/P03/P03-S02-T002_Web_Bootstrap_Cookies_And_Fencing.md) and [native boundary checks](Implementation/Evidence/P03/P03-S02-T003_Native_Transport_Separation.md) do not establish production activation, actual device networking or complete browser qualification. CSRF expiry reports the earliest governing context/preauth/family deadline; original context creation lifetimes never extend on bootstrap. Auth GETs expose no implicit HEAD route, none accepts unassigned query fields and POSTs require JSON after durable ingress.

### 3.3 Grants and secret handling

Sensitive actions require a new five-minute single-use grant bound to the current family, security epoch, action, target, and relevant revision. Confirmation consumes it atomically with the effect. Grants, OTPs, passwords, flow handles, deep links, renewal operation IDs, receipt keys, and credentials are held in dedicated controllers, not TanStack Query data, persisted forms, telemetry, URLs, or logs. Browser CSRF is memory-only. Native access is memory-only; renewal/recovery envelope uses the one serialized SecureStore record in document 24.

## 4. Account and auth contracts

### 4.1 DTOs and request schemas

```ts
interface User {
  id: Id;
  revision: Revision;
  email: string;
  emailVerified: true;
  displayName: string | null;
  status: "active";
  createdAt: Instant;
}
interface SessionSummary {
  id: Id;
  revision: Revision;
  transport: Transport;
  state: "active" | "revoked" | "expired";
  clientLabel: string | null;
  issuedAt: Instant;
  lastUsedAt: Instant;
  absoluteExpiresAt: Instant;
  idleExpiresAt: Instant;
  current: boolean;
  revokedAt: Instant | null;
}
interface WebBootstrap {
  mode: "anonymous" | "signed_in";
  csrfToken: Secret;
  csrfExpiresAt: Instant;
  contextRevision: Revision;
  accountId: Id | null;
  sessionId: Id | null;
  accessExpiresAt: Instant | null;
}
interface WebSession {
  user: User;
  session: SessionSummary;
  accessExpiresAt: Instant;
  rotationVersion: Revision;
  csrfToken: Secret;
  csrfExpiresAt: Instant;
  contextRevision: Revision;
}
interface NativeSession {
  user: User;
  session: SessionSummary;
  accessSecret: Secret;
  renewalSecret: Secret;
  accessExpiresAt: Instant;
  rotationVersion: Revision;
}
interface NativeSessionDiscovery {
  user: User;
  session: SessionSummary;
  accessExpiresAt: Instant;
  rotationVersion: Revision;
}
interface Flow {
  flowHandle: Secret;
  purpose: "registration" | "password_recovery";
  expiresAt: Instant;
  resendAvailableAt: Instant;
  acknowledgement: "request_accepted";
}
interface SignupInput { email: string; password: string }
interface RecoveryInput { email: string }
interface ResendInput { flowHandle: Secret }
interface VerifyEmailInput { flowHandle: Secret; code: string }
interface ResetPasswordInput {
  flowHandle: Secret;
  code: string;
  newPassword: string;
}
interface LoginInput {
  email: string;
  password: string;
  clientLabel?: string;
}
interface WebLoginInput extends LoginInput { expectedContextRevision: Revision }
interface RenewInput { operationId: Secret }
interface NativeRenewInput extends RenewInput { renewalSecret: Secret }
interface WebLogoutInput { expectedContextRevision: Revision }
type GrantTarget =
  | { action: "password_change" | "account_delete" | "logout_all";
      accountRevision: Revision }
  | { action: "session_revoke"; sessionId: Id; sessionRevision: Revision }
  | { action: "telegram_confirm"; challengeId: Id; challengeRevision: Revision }
  | { action: "telegram_replace" | "destination_release";
      destinationId: Id; destinationRevision: Revision };
interface ReauthInput { password: string; target: GrantTarget }
interface ActionGrant { grant: Secret; expiresAt: Instant; target: GrantTarget }
interface PasswordChangeInput {
  expectedRevision: Revision;
  grant: Secret;
  newPassword: string;
}
interface AccountDeleteInput {
  operationId: Id;
  expectedRevision: Revision;
  grant: Secret;
  confirm: "delete_my_account";
}
interface DeletionAccepted {
  requestId: Id;
  operationId: Id;
  state: "requested" | "processing" | "blocked" | "completed";
  requestedAt: Instant;
  effectsClosedAt: Instant;
  receiptExpiresAt: Instant;
}
interface DeletionStatusInput { operationId: Id; receiptKey: Secret }
interface DeletionStatus {
  state: "requested" | "processing" | "blocked" | "completed" | "unavailable";
  requestedAt: Instant | null;
  effectsClosedAt: Instant | null;
  completedAt: Instant | null;
  receiptExpiresAt: Instant | null;
}
interface OperationStatusInput { operation: string; idempotencyKey: Secret }
interface ProfilePatch { expectedRevision: Revision; displayName?: string | null }
```

Email accepts only `email-ascii-v1` from document 25: ASCII dot-atom local part/DNS domain, total ≤254 bytes, local part ≤64, DNS labels ≤63, trim ASCII edge space, lowercase the complete address, no dot/plus alias folding. New passwords normalize NFC only, 15–128 Unicode scalars, ≤512 UTF-8 bytes, no controls, no trimming/case folding, and reviewed blocklist. Current-password login/reauth inputs allow 1–128 scalars within the same byte/control bounds and verify the stored hash; they do not apply a newly changed minimum-length/blocklist policy to an existing password. `code` is exactly eight ASCII digits, preserving leading zeros. `clientLabel` is plain text ≤80 characters; displayName ≤80 and null clears it.

Flow issuance is enumeration-safe: plausible real and decoy identities receive the same public shape and equivalent bounded admission path. A flow acknowledges acceptance, not message delivery or account existence. Current usable proof only; resending supersedes prior proof without extending pending-account lifetime. Registration proof installs its own challenge-bound provisional credential; it does not authenticate, return a session, or install an earlier request's password. Then use normal login. Invalid/expired/used/decoy email proof returns `400 PROOF_INVALID` without distinguishing identity or consumed state. Credential-proven verification-required can return `403 VERIFICATION_REQUIRED` only as document 19 permits.

P03-S03-T002 recovery disposition (2026-11-01): RecoveryInput and ResetPasswordInput components implement the existing strict DTOs without registering recovery/reset routes early. Recovery issuance/resend uses the same generic Flow shape and dedicated durable identity/purpose spacing/hour/day admission. Reset validates the complete new-password policy before code attempt processing; policy refusal is the same400 PROOF_INVALID as a decoy, without leaking account-dependent weakness. Structural DTO refusal remains400 INVALID_REQUEST. A correct fifth reserved proof may finish after hashing outside SQL; no second count or implicit login follows. Receipt fingerprint includes the validated NFC new password and is never stored as plaintext. A recognized exact completed submission can acknowledge409 OPERATION_ALREADY_COMMITTED, changed valid input conflicts, and the original narrow receipt returns only safe status through original expiry even after all sessions were revoked. No automatic code/password resend, recovery-to-login token or provisional signup hash is accepted. Exact route/header composition remains S03-T007, and actual mailbox validation remains S04-T004.

### 4.2 Exact auth route expansion

Every row with `{t}` defines **two routes only**, substituting `web` and `native`. Operation IDs concatenate the stem with `Web` or `Native`, e.g. `requestSignupWeb`. It is not an arbitrary transport path parameter. Web preauth operations require bootstrap+CSRF; native public operations require the native marker and browser-header/cookie rejection. All secret responses are no-store.

| Method / path | Operation stem or ID | Request | Success | Access / recovery class |
|---|---|---|---|---|
| GET `/auth/web/bootstrap` | `bootstrapWeb` | None | 200 `WebBootstrap` | Same-origin bootstrap; no password replay |
| GET `/auth/native/session` | `discoverNativeSession` | None | 200 `NativeSessionDiscovery` | Native access; scope discovery exception |
| POST `/auth/{t}/signup` | `requestSignup` | `SignupInput` | 202 `Flow` | Public transport; secret issuance, N |
| POST `/auth/{t}/resend` | `resendProof` | `ResendInput` | 202 `Flow` | Public transport; secret issuance, N |
| POST `/auth/{t}/verify-email` | `verifyEmail` | `VerifyEmailInput` | 200 `Acknowledgement` | Current registration proof, S |
| POST `/auth/{t}/login` | `login` | Web: `WebLoginInput`; native: `LoginInput` | 200 web/native session | Public transport; secret issuance, N |
| POST `/auth/{t}/recovery` | `requestRecovery` | `RecoveryInput` | 202 `Flow` | Public transport; secret issuance, N |
| POST `/auth/{t}/reset-password` | `resetPassword` | `ResetPasswordInput` | 200 `Acknowledgement` | Current recovery proof, S |
| POST `/auth/{t}/renew` | `renewSession` | Web: `RenewInput`; native: `NativeRenewInput` | 200 web/native session | Renewal credential, T |
| POST `/auth/{t}/logout` | `logout` | Web: `WebLogoutInput`; native: `{}` | 204 | Context/family revocation, L |
| POST `/auth/{t}/reauth` | `issueActionGrant` | `ReauthInput` | 200 `ActionGrant` | Scoped current access; secret issuance, N |
| POST `/auth/{t}/deletion-status` | `readDeletionReceipt` | `DeletionStatusInput` | 200 `DeletionStatus` | Narrow receipt only; no ordinary access |
| POST `/auth/{t}/proof-status` | `readProofOutcome` | `ProofStatusInput` | 200 `MutationReceipt` | Narrow submitted-proof receipt; section 5 |
| GET `/me` | `getMe` | None | 200 `User` | Scoped current access |
| PATCH `/me` | `updateMe` | `ProfilePatch` | 200 `User` | Scoped, R |
| POST `/me/password-change` | `changePassword` | `PasswordChangeInput` | 200 `Acknowledgement` | Scoped, action grant, S; revokes all families |
| GET `/me/sessions` | `listSessions` | Page query | 200 `Page<SessionSummary>` | Scoped |
| POST `/me/sessions/{sessionId}/revoke` | `revokeOtherSession` | `{expectedRevision, grant}` | 200 `SessionSummary` | Scoped, `session_revoke`, S; noncurrent family |
| POST `/me/logout-all` | `logoutAllSessions` | `{expectedRevision, grant}` | 204 | Scoped, `logout_all`, S; revokes current too |
| POST `/me/deletion-requests` | `requestAccountDeletion` | `AccountDeleteInput` | 202 `DeletionAccepted` | Scoped, `account_delete`, S; closes account access |
| POST `/me/operation-status` | `getOperationStatus` | `OperationStatusInput` | 200 `MutationReceipt` | Scoped read; no business mutation |

Auth transport-specific endpoints use the exact actual transport; web/native sessions are not exchanged. Shared `/me` mutations apply current web CSRF or native bearer requirements. Sensitive proof actions return a safe outcome only; they do not create a new session. Password reset/change revokes every family including current, clears web credentials where applicable, and requires ordinary login. Recovery request alone revokes nothing. The current session is ended using logout, not the other-session-revoke route. Owned already-revoked other sessions can report current terminal state through status/read without consuming another grant; a new mutation still follows its revision/grant check.

Successful login applies the ten-valid-family policy in D19/D25 across transports. First replace any family already bound to this browser context; only if the new issuance would exceed ten, atomically revoke the oldest remaining valid family by issuance time and stable ID before issuing. Credential/account revalidation precedes any eviction. The website discloses this behavior before sign-in and in session management; responses remain the existing WebSession/NativeSession schemas, with no invented eviction DTO or new normal-cap error. An unexpected over-cap invariant fails unavailable rather than silently evicting arbitrary families. Failed login cannot revoke another session.

### 4.3 Renewal and logout recovery

Renewal has a dedicated encrypted response replay, not ordinary API idempotency. `operationId` is client-generated before submission, minimum 256 random bits under the chosen `Secret` encoding. Rotate access and renewal once in a transaction; consume old renewal and bind it to that operation. For 60 seconds from commit, same operation+old credential returns the exact replacement credential pair/deadlines. Different operation+consumed credential during that window returns `409 ROTATION_CONFLICT` without family revocation. Consumed-token use at/after the window revokes the family and returns `401 AUTH_REQUIRED`. Do not extend original expiries, issue a second rotation during settling, or auto-rotate after uncertain completion.

Expose `409 ROTATION_SETTLING` with bounded Retry-After when a current replacement attempts a genuinely new operation before settling ends. A same-operation replay using the current replacement can recover the saved original outcome without a second rotation. Web restores the saved Set-Cookie values; JSON contains only web-safe fields. Native uses its saved single-record renewal envelope, replacing it durably before installing access. The server does not rehydrate unrelated private user DTOs from a stored secret response: recheck the active current owner and project current authorized user/session metadata, while the replayed credential pair and recorded deadlines are exact.

After that replay expires, current replacement+same operation returns409 ROTATION_CONFLICT without revoking the family or beginning another rotation. A genuinely new deliberate operation may rotate only after settling and all current gates pass. A lost/unknown commit acknowledgement is unavailable, never automatic rotation retry under a new ID. Credential deadlines are frozen from trusted DB preparation time with≤2-second finalization, conservatively consuming lifetime; final transaction time starts the60-second replay/settling window. Equality is expired. Replay requires current authority after decryption and never reads credential bodies from ordinary idempotency storage. Every attempt, including replay, consumes the keyed actual-family budget; renewal composition must pass a network-only admission ticket so classification follows the verified renewal locator. P03-S02-T004 implements these primitives and common request schemas; renewal HTTP routes remain S02-T007, without an invented endpoint implementation claim.

Native allows one renewal controller and persists `{renewalSecret, operationId, startedAt}` before first submission, under document 24's serialized generation guard. Client's conservative retry boundary is start+60 seconds and can be shorter than server commit+60; after uncertain late recovery, require sign-in. Web tabs serialize renewal and re-bootstrap after a rotation conflict; they do not react to a benign competing-tab conflict by revoking the family.

Native logout is idempotent family revocation: a syntactically valid presented access secret can locate its own already-revoked family for logout acknowledgement only, never catalog access. Unknown/expired absent family also returns 204 without confirmation that a secret once existed. Web logout uses the coordination/preauth/session context, current CSRF and expected context revision; it can fence a pending login even without valid access. A stale coordination revision returns conflict; bootstrap and retry the deliberate logout. Both transports clear only applicable local credentials after acknowledgement; offline handling must distinguish local sign-out from confirmed server revocation.

P03-S03-T001 reauthentication disposition (2026-10-31): explicit composition now adds the two documented reauth operations (17 implemented auth routes in total). Require current private access and expected owner; web additionally requires current family CSRF and same-origin evidence. Issuance is class N: no Idempotency-Key, automatic password resubmission or secret response cache. Wrong current password is403 ACTION_PROOF_INVALID; no ordinary session revocation follows. Verifier/storage failure is503 SERVICE_UNAVAILABLE. An absent/foreign owned target is404 NOT_FOUND; an owned stale revision is409 REVISION_CONFLICT; own current/terminal session-revoke target is409 RESOURCE_STATE_CONFLICT. Unimplemented Telegram resource targets return503 CAPABILITY_UNAVAILABLE, not a fabricated grant. During consumption, wrong/expired/used/invalidated/action/family/target/revision proof shares403 ACTION_PROOF_INVALID; ordinary invalid authority remains401 and wins before proof parsing. Consumer class-S outcome/status remains the consuming operation's responsibility. Both typed clients validate the exact returned target and200 shape, retain no credential/grant state and preserve uncertainty. Default process composition still omits these dependencies and remains not-ready. No password-change/logout-all/delete endpoint is implied by grant issuance.

## 5. Mutation revisions, idempotency, and lost outcomes

### 5.1 Revision and transaction rules

Every revisioned mutation requires `expectedRevision` on the actual mutable resource. Nested mutations also verify item ownership/lifecycle and captured identity/binding where relevant. Do not use last-write-wins. Check ownership before reporting conflict. A current owner's stale revision returns `409 REVISION_CONFLICT`; clients explicitly reread and reconcile. Do not return the full current resource in the error. A server transaction increments affected revisions and commits associated invalidation/demand/outbox changes atomically. A rolled-back mutation is not accepted.

Exactly one client intent uses one idempotency key across a bounded network retry; a semantic edit/reconciled form creates a new key. `Idempotency-Key` is a `Secret` generated cryptographically before the first send. It is not an authentication credential for ordinary operations. Apply account/operation/key namespace and canonical validated-request HMAC fingerprint, with document 20/25's stable key overlap. Reject a repeated key with different input, path resource, or expected revision as `409 IDEMPOTENCY_CONFLICT`. Never reset a budget or namespace when rotating HMAC keys.

| Class | Header / durable state | Permitted recovery |
|---|---|---|
| R | Required key; safe ordinary operation record, expires 24 elapsed hours after admission | Same original request/key may replay safely within expiry, after current auth/ownership checks; or use operation-status and reread |
| S | Required key; proof-bearing mutation stores safe durable outcome only | Never automatic resubmission of password, code, or grant; use protected or narrow outcome read, then deliberate fresh proof if outcome remains unknown |
| N | No ordinary idempotency key; secret issuance | No automatic replay; a deliberate new issuance/login follows spacing, supersession, coordination, and family limits |
| T | Renewal `operationId` and encrypted family replay | Section 4.3 only, bounded 60 seconds |
| L | Logout lifecycle operation | Section 4.3; no general mutation replay cache |
| Read | No key, including POST searches/status reads | Retry bounded reads under query/lifecycle budgets |

R includes create/update/detach/enable/pause/resume, link-resolution/check admission, category removal, rule edits, test-message admission, and cancellation of a linking challenge. S includes email proof, reset, password change, logout-all, other-session revoke, account deletion, Telegram confirmation/replacement, and ownership release. S outcome retention is 24 hours from admission except email verification/reset, which expire with the original challenge; deletion also has the explicit 24-hour receipt boundary below. Reauth/link-start returns a secret and is N. Reject an unexpected Idempotency-Key on N/T/L/Read with `400 INVALID_REQUEST`; do not silently imply a different retry contract.

Ordinary replay records contain only IDs, revision, original status and allowlisted SafeMetadataV1, not original private response JSON or secret material. Under current owner authorization, reconstruct the canonical **current** DTO from stored resource identity. It can have a later revision, completed asynchronous state, replacement association, or explicit removal acknowledgement. The original operation's effect is never applied again. Preserve original successful HTTP status for replay where that status remains representable; set `meta.replayed: true`. If the referenced resource is gone/inaccessible, return `409 REPLAY_RESULT_UNAVAILABLE`; the safe operation-status may still acknowledge its original completion. A 204 removal replay remains 204. Clients do not mistake a later DTO for a new effect.

An admitted in-progress operation returns `409 OPERATION_IN_PROGRESS` with Retry-After, not a new effect. Business changes and completed receipt publish in the same transaction. Where proof/hash admission is separate, durable in-progress state and reservation bind the later atomic completion; recovery of abandoned admissions follows the domain deadline. No indefinitely held database transaction during hashing or network calls. Expired keys are not retained indefinitely to grant replay: once outcome retention ends, reuse is forbidden by client contract and can no longer guarantee deduplication. Automatic retry stops at the original 24-hour bound; clients reread and explicitly create a new intent.

`POST /me/operation-status` accepts only an operation ID in this document that is R or S and the original key. It derives owner from the current principal. Unknown/expired/foreign key returns `state: unavailable` and all reference/status/expiry fields null, with the requested operation echoed only after allowlist validation. Completed/current safe receipts expose no original body. An unavailable receipt means outcome unknown, not rollback. If password change/logout-all ended the caller family, normal sign-in establishes a fresh scope before this read.

P03-S03-T003 composition (2026-11-01) adds getMe/updateMe/changePassword/getOperationStatus:21 implemented operations across20 paths. Default roots still omit these optional dependencies and stay closed/not-ready. ProfilePatch changes only displayName, normalizes NFC, requires a nonempty patch and distinguishes null from absence. Ordinary private GET requires verified current access plus expected owner, no idempotency header and no credentialed CORS; explicit foreign origin/metadata refuses. Cookie mutations/POST status reads require current family CSRF and exact origin; native uses its marker/current bearer and rejects browser credentials.

Current private status allowlist is updateMe/changePassword, expanding only with implemented operations. R replay returns200 with meta.replayed=true and current User; original revision remains safe receipt metadata. S never replays the body: after fresh current-owner sign-in, a matching original body/key can acknowledge409 OPERATION_ALREADY_COMMITTED; a changed valid body/revision conflicts. Same-current-password is400 INVALID_REQUEST without grant consumption. Stale request revision is409 REVISION_CONFLICT; authority revoked during computation is401, and a now-invalid bound action proof remains uniform403 ACTION_PROOF_INVALID. In-progress work returns409 OPERATION_IN_PROGRESS/Retry-After while its original grant is live; expired/unavailable retained replay cannot become a fresh effect. S status discloses no private resource reference; R status may expose the owned resource/original revision. Both use exact24-hour mutation-admission retention.

The shared guard now explicitly enforces required valid keys by method/path for R/S and refuses any Idempotency-Key header on N/T/L/Read, including existing auth operations. Missing/invalid required key returns400 INVALID_REQUEST after durable network admission; unsupported unsafe media returns415. This repairs a discovered adapter gap without changing the original retry policy. Header identity is never owner authority. No recovery/reset/native-logout/deletion endpoint is implied by this increment; their composition remains separately owned.

### 5.2 Narrow proof and deletion receipts

For email proof/reset S actions, the original Idempotency-Key additionally acts as a narrow proof-outcome receipt when combined with the exact flow handle. `POST /auth/{t}/proof-status` returns only MutationReceipt for the matching `verifyEmail<t>` or `resetPassword<t>` operation, derived from the challenge purpose, never account/email/credential data. Invalid or nonmatching pairs return unavailable with `operation: "proof"` and null references. For a recognized pair, operation is the concrete original operation ID; resource references remain null even on completion. Receipt expiry is the **original challenge expiry**, no more than ten minutes from issuance, and does not extend code validity or permit proof replay. Decoy/unknown receipt responses follow the same unavailable shape. Ordinary auth transport/CSRF and public read limits still apply.

Proof receipt records are admitted only after current proof validation/attempt reservation; guessed keys cannot reserve future valid proof or tell whether an account exists. A valid fifth reserved attempt is not rejected merely because finalization sees an attempt count of five. Final credential/proof transition and safe completion record commit together. If a response is lost, read the receipt within the original lifetime. If unavailable, use normal login with the intended new password or deliberately start a fresh flow after its spacing gate; no blind consumed-code replay. A fresh flow supersedes pending old proof and fences late hash completion. A receipt never says that email reached the inbox.

Account deletion immediately removes ordinary access. Before submission, the client generates a UUIDv4 operationId and the cryptographic Idempotency-Key; the pair becomes a narrow deletion-status receipt. operationId is a client intent locator, not a user-supplied database primary key or authority. The service generates its own requestId and stores the locator in document 25's uniquely indexed deletion_requests.request_operation_id, bound to that owner and receipt digest. Repeated locator with different key/input conflicts without disclosing another owner. Both values are known before the call, so a lost 202 can be reconciled without the now-revoked session or an unknown response ID. Poll for up to **24 hours from deletion admission**. Unknown, expired, or wrong pair returns unavailable with null times. No account-ID/email-based public lookup is provided. A valid receipt discloses only deletion state/times, not identity, request primary key, cleanup reason, private counts, or new login access. Revoked ordinary access by itself is not proof of completed purge.

Store only receipt-key digest through the existing idempotency record. Keep the minimized request/root/receipt references through the receipt expiry if public polling is offered; retention document 30 must approve this exception and eventual tombstone purge before release. Completion may occur sooner, but the minimized receipt remains until expiry. Receipt-read operations are POST to keep keys out of URLs. They are secret-like read capabilities and must not be persisted in query caches or analytics. Receipt unavailability never authorizes re-registration/undo; canonical email release is a terminal backend cleanup transition.

## 6. Capabilities and notification preferences

```ts
interface Capability {
  enabled: boolean;
  reasonCodes: Code[];
  checkedAt: Instant | null;
}
interface Capabilities {
  apiVersion: "v1";
  currency: Currency;
  currencyScale: 2;
  emailRegistration: Capability;
  emailRecovery: Capability;
  telegramLinking: Capability;
  telegramAlerts: Capability;
  telegramTests: Capability;
  nativeRelease: Capability;
  requestedIntervalsSeconds: Array<1800 | 3600>;
  limits: {
    attachedListingsPerItem: 32;
    calculationSeries: 8;
    pageMax: 100;
    historyRawPageMax: 500;
    historyDaysMax: 366;
    aggregateBinsMax: 1000;
  };
}
interface Store {
  id: Id;
  code: string;
  displayName: string;
  state: "unverified" | "enabled" | "suspended" | "unsupported";
  policyVersion: Revision | null;
  capabilities: {
    resolve: boolean;
    currentPrice: boolean;
    history: boolean;
    derivedSignals: boolean;
    notifications: boolean;
  };
  minimumIntervalSeconds: number | null;
  reasonCodes: Code[];
  checkedAt: Instant | null;
}
interface MatchingProfile {
  key: VersionKey;
  version: VersionKey;
  displayName: string;
  fields: Array<{
    key: VersionKey;
    label: string;
    requiredForMatch: boolean;
    permitsNotApplicable: boolean;
  }>;
  dimensions: Array<"mass" | "volume" | "count">;
}
interface Preferences {
  revision: Revision;
  timezone: string;
  globalAlertsPaused: boolean;
  telegramAlertsEnabled: boolean;
  quietHoursEnabled: boolean;
  quietHoursStartMinute: number | null;
  quietHoursEndMinute: number | null;
}
interface PreferencesPatch {
  expectedRevision: Revision;
  timezone?: string;
  globalAlertsPaused?: boolean;
  telegramAlertsEnabled?: boolean;
  quietHoursEnabled?: boolean;
  quietHoursStartMinute?: number | null;
  quietHoursEndMinute?: number | null;
}
```

| Method / path | Operation ID | Request | Success | Policy |
|---|---|---|---|---|
| GET `/capabilities` | `getCapabilities` | None | 200 `Capabilities` | Public bounded registry projection |
| GET `/stores` | `listStores` | None | 200 `{items: Store[]}` | Public, max 32 configured candidate stores |
| GET `/matching-profiles` | `listMatchingProfiles` | None | 200 `{items: MatchingProfile[]}` | Public, max 32 enabled intent profiles |
| GET `/me/preferences` | `getPreferences` | None | 200 `Preferences` | Scoped |
| PATCH `/me/preferences` | `updatePreferences` | `PreferencesPatch` | 200 `Preferences` | Scoped, R |

Capabilities are server configuration/readiness projections, not promises that every URL from a named store works. Candidate seeds remain unverified with false flags until validation. Do not expose host allowlists, source quotas, internal evidence references, bot token, bot numeric identifier, SMTP endpoint, operator controls, network diagnostics, or raw PolicyV1. Unknown permission is false. Q002 mail and Q004 native-readiness gates remain external release dependencies; default capabilities disabled where validation is missing. User-facing price tracking does not require a paid fallback when a capability is unavailable.

Timezone is a validated IANA identifier, max 80 characters; disclose the initial `Asia/Kolkata` default. Enabling quiet hours requires an explicit timezone in that request. Enabled start/end are integers 0–1439 and unequal; disabled state has both null. Crossing midnight is supported; rule service owns DST semantics. Preferences are cross-field validated after merging the patch. Initially globalAlertsPaused=false, telegramAlertsEnabled=false, quietHoursEnabled=false. Enabling Telegram preference alone does not invent a destination or enable a rule. Preferences return current persisted truth even if transport capability is currently unavailable; effective delivery gates are projected separately on rule/activity responses.

## 7. Catalog, categories, and store associations

### 7.1 Intent and catalog schemas

```ts
type AttributeInput =
  | { state: "known"; display: string }
  | { state: "unknown" | "not_applicable"; display: null };
interface AttributeValue {
  state: "known" | "unknown" | "not_applicable";
  display: string | null;
  normalized: string | null;
  provenance: "owner" | "source" | "rule";
  sourceField: string | null;
}
interface Attributes {
  schemaVersion: 1;
  profileVersion: VersionKey;
  attributes: Record<string, AttributeValue>;
}
interface Package {
  schemaVersion: 1;
  dimension: "mass" | "volume" | "count" | "unknown";
  unit: "g" | "ml" | "unit" | null;
  perUnit: Quantity | null;
  packageCount: number | null;
  structure: "single" | "multipack" | "bundle" | "unknown";
  bundleParts: Array<{
    identifier: string;
    dimension: "mass" | "volume" | "count";
    unit: "g" | "ml" | "unit";
    perUnit: Quantity;
    packageCount: number;
  }>;
}
interface IntentInput {
  profileKey: VersionKey;
  profileVersion: VersionKey;
  attributes: Record<string, AttributeInput>;
  package: Package;
}
interface CatalogItem {
  id: Id;
  revision: Revision;
  displayName: string;
  notes: string | null;
  categoryId: Id | null;
  profileKey: VersionKey;
  profileVersion: VersionKey;
  attributes: Attributes;
  package: Package;
  identityRevision: Revision;
  scopeRevision: Revision;
  readiness: "incomplete" | "ready" | "unsupported_profile";
  status: "active" | "archived" | "deleted";
  trackingPaused: boolean;
  alertsPaused: boolean;
  attachedListingCount: number;
  summary: CatalogSummary;
  createdAt: Instant;
  updatedAt: Instant;
}
interface CatalogSummary {
  trackingStatus: "active" | "paused" | "needs_attention" | "not_tracking";
  priceState: "eligible" | "no_eligible_price" | "scope_overflow";
  basis: "unconditional_listed";
  currency: Currency;
  cheapestMinor: Minor | null;
  associationId: Id | null;
  observedAt: Instant | null;
  freshnessExpiresAt: Instant | null;
  enabledRuleCount: number;
  reasonCodes: Code[];
}
interface CreateCatalogItem extends IntentInput {
  displayName: string;
  notes?: string | null;
  categoryId?: Id | null;
}
interface CatalogItemPatch {
  expectedRevision: Revision;
  displayName?: string;
  notes?: string | null;
  categoryId?: Id | null;
  intent?: IntentInput;
}
interface Category { id: Id; revision: Revision; name: string; createdAt: Instant }
interface SearchCatalogInput {
  query: string;
  categoryId?: Id | null;
  status?: "active" | "archived";
  trackingStatus?: "all" | "active" | "paused" | "needs_attention" | "not_tracking";
  sort?: "updated_desc" | "created_desc" | "name_asc";
  cursor?: Cursor;
  limit?: number;
}
interface CatalogQuery {
  categoryId?: Id | "uncategorized";
  status?: "active" | "archived";
  trackingStatus?: "all" | "active" | "paused" | "needs_attention" | "not_tracking";
  sort?: "updated_desc" | "created_desc" | "name_asc";
  cursor?: Cursor;
  limit?: number;
}
interface RevisionInput { expectedRevision: Revision }
interface ItemControlsInput extends RevisionInput {
  trackingPaused?: boolean;
  alertsPaused?: boolean;
}
interface Removal { resourceId: Id; removed: true }
```

`displayName` is 1–200 characters after NFC/edge trimming; notes ≤2,000, category name 1–80. One flat nullable category per item. Duplicate intended variants are allowed; names do not force identity merge. Category deletion clears all owned assignments and increments affected item revisions atomically; client explicitly acknowledges with `clearAssignments: true`. A category belonging to another account is 404. Search query is 1–200 characters of plain text, with bounded indexed owner search; no regex/SQL operators or global inventory search. Search body is redacted from logs, and no private title goes in query URLs.

CatalogSummary is a bounded server projection, not persisted source evidence or a client-computed cheapest price. It uses current eligible unconditional listed candidates; no eligible candidate has null amount/association/times. More than eight applicable bindings yields scope_overflow with null price fields and a selection-required reason. Summary evaluation does not recalculate full historical baselines for every card. Scope/rights/barrier changes invalidate any rebuildable server projection; inability to obtain safe current summaries returns 503 rather than fabricated zero. Catalog/detail schemas use the same projection so web/mobile cards have source/freshness and controls without a per-card unbounded fetch fan-out.

Intended attributes allow at most 32 profile-allowlisted keys with nonempty known display values ≤256 characters; unknown/not_applicable display is null and profile applicability must permit that state. Server assigns normalized value/provenance; clients cannot submit `normalized`, `sourceField`, source facts, or matching outcome. Missing required intent fields can yield a saved incomplete item rather than invented values. Unknown profile/version returns `422 PROFILE_UNSUPPORTED` or `409 PROFILE_VERSION_CHANGED`, respectively. Intent edits are a complete replacement of intent, not per-key merge; cosmetic edits do not change identity revision. Changing intent creates an identity version, invalidates current matches, fences evaluation, and requires a new eligible observation before resumed decisions as the domain specifies. Attribute JSON is ≤16 KiB and Package JSON ≤4 KiB under document 25's serialization byte checks; bundle identifiers are allowlisted profile keys, ≤80 ASCII characters.

Package uses exact base units; known dimensions require compatible unit, positive exact quantity and count 1–10,000. Unknown requires null unit/perUnit/count and unknown structure with empty bundleParts. Single requires count 1 and no bundleParts; multipack requires count ≥2 and no bundleParts. Bundle requires 1–16 profile-valid parts and explicit parent representation allowed by the profile; never flatten it into a purported equivalent single pack. API Package uses the document 25 semantic bundle-part identifiers; implementation schemas must share the profile registry rather than accept arbitrary fabricated bundle metadata. `2 × 500 g` and `1 × 1,000 g` remain distinct intent structures.

New item defaults: active, trackingPaused=true, alertsPaused=true, no links or rules. This creation endpoint does not accept URL arrays or turn on tracking. Archive preserves private history, removes active demand and suppresses alerts; restore explicitly returns active **paused** controls, requires current matching/policy, and performs no historical catch-up. Delete is a logical owner lifecycle removal with cleanup intent; it is not collection-target deletion for other users.

### 7.2 Association and match schemas

```ts
type MatchStatus = "pending_resolution" | "review_needed" | "mismatched" |
  "confirmed_automatic" | "confirmed_review" | "unavailable" | "invalidated";
interface TrackedListing {
  id: Id;
  revision: Revision;
  itemId: Id;
  savedUrl: SafeUrl;
  canonicalUrl: SafeUrl | null;
  sourceMetadata: {
    title: string | null;
    attributes: Attributes;
    package: Package;
    evidenceAt: Instant;
    evidenceExpiresAt: Instant | null;
  } | null;
  store: Store | null;
  bindingRevision: Revision;
  status: "attached" | "detached" | "replaced";
  resolutionState: "pending" | "resolved" | "unsupported" | "failed";
  matchStatus: MatchStatus;
  currentMatchDecisionId: Id | null;
  requestedIntervalSeconds: 1800 | 3600;
  trackingEnabled: boolean;
  effectiveTracking: {
    admitted: boolean;
    effectiveIntervalSeconds: number | null;
    nextDueAt: Instant | null;
    reasonCodes: Code[];
  };
  activatedAt: Instant | null;
  detachedAt: Instant | null;
  replacedById: Id | null;
  reconciliation: "none" | "duplicate_replaced";
  createdAt: Instant;
  updatedAt: Instant;
}
interface AttachListingInput {
  url: SafeUrl;
  requestedIntervalSeconds?: 1800 | 3600;
}
interface ListingControlsInput extends RevisionInput {
  requestedIntervalSeconds?: 1800 | 3600;
  trackingEnabled?: boolean;
}
interface MatchDecision {
  id: Id;
  associationId: Id;
  itemIdentityRevision: Revision;
  bindingRevision: Revision;
  outcome: MatchStatus;
  profileVersion: VersionKey;
  ruleVersion: VersionKey;
  comparisons: Array<{
    attribute: VersionKey;
    intended: AttributeValue;
    source: AttributeValue;
    result: "equal" | "different" | "unknown" | "not_applicable";
  }>;
  sourcePackage: Package | null;
  reasonCodes: Code[];
  evidenceAt: Instant | null;
  evidenceExpiresAt: Instant | null;
  reviewAllowed: boolean;
  decisionAuthority: "system" | "owner_review";
}
interface ConfirmMatchInput extends RevisionInput {
  decisionId: Id;
  itemIdentityRevision: Revision;
  bindingRevision: Revision;
  acknowledgement: "confirm_presented_equivalence";
}
interface ResolutionReceipt {
  associationId: Id;
  bindingRevision: Revision;
  state: "pending";
  statusUrl: string;
}
interface CheckRequest {
  id: Id;
  associationId: Id;
  bindingRevision: Revision;
  state: "pending" | "deferred" | "claimed" | "succeeded" | "failed" |
    "exhausted" | "cancelled" | "superseded" | "expired";
  coalesced: boolean;
  requestedAt: Instant;
  expiresAt: Instant;
  completedAt: Instant | null;
  observationId: Id | null;
  result: "waiting" | "price_observed" | "availability_observed" |
    "held_for_quality" | "no_usable_fact" | "cancelled";
  reasonCodes: Code[];
}
```

No global target, run, queue, retailer credential, or raw source response is exposed in these DTOs. Association IDs are owned bindings; observation IDs are scoped references whose authorization still derives through the association. `canonicalUrl` is server-validated public destination, never a tracking credential. Unsupported safe links remain bookmarks with disabled tracking. Shared worker/run status is projected through the owner's private check request; it does not list other demand/subscribers.

sourceMetadata is nullable until permitted attributable extraction exists. Title is at most 500 characters and null when unknown; source attributes/package remain typed unknown where necessary. No remote image URL is projected in v1; imagery remains disabled under document 23's validation gate. A current metadata projection losing permission is null with the association's safe explanation; the personal displayName never fills missing retailer title. Source facts are read-only.

### 7.3 Catalog route inventory

| Method / path | Operation ID | Request | Success | Access / effects |
|---|---|---|---|---|
| GET `/categories` | `listCategories` | Page query | 200 `Page<Category>` | Scoped |
| POST `/categories` | `createCategory` | `{name}` | 201 `Category` | Scoped, R |
| PATCH `/categories/{categoryId}` | `updateCategory` | `{expectedRevision, name}` | 200 `Category` | Scoped, R |
| DELETE `/categories/{categoryId}` | `removeCategory` | `{expectedRevision, clearAssignments:true}` | 200 `Removal` | Scoped, R; clear assignments |
| GET `/catalog-items` | `listCatalogItems` | `CatalogQuery` | 200 `Page<CatalogItem>` | Scoped; status active default |
| POST `/catalog-items/search` | `searchCatalogItems` | `SearchCatalogInput` | 200 `Page<CatalogItem>` | Scoped read, no mutation/key |
| POST `/catalog-items` | `createCatalogItem` | `CreateCatalogItem` | 201 `CatalogItem` | Scoped, R; paused default |
| GET `/catalog-items/{itemId}` | `getCatalogItem` | None | 200 `CatalogItem` | Scoped |
| PATCH `/catalog-items/{itemId}` | `updateCatalogItem` | `CatalogItemPatch` | 200 `CatalogItem` | Scoped, R; invalidate on intent change |
| PATCH `/catalog-items/{itemId}/controls` | `updateItemControls` | `ItemControlsInput` | 200 `CatalogItem` | Scoped, R; explicit controls |
| POST `/catalog-items/{itemId}/archive` | `archiveCatalogItem` | `RevisionInput` | 200 `CatalogItem` | Scoped, R |
| POST `/catalog-items/{itemId}/restore` | `restoreCatalogItem` | `RevisionInput` | 200 `CatalogItem` | Scoped, R; restore paused |
| DELETE `/catalog-items/{itemId}` | `removeCatalogItem` | `RevisionInput` | 200 `Removal` | Scoped, R; logical remove |
| GET `/catalog-items/{itemId}/listings` | `listItemListings` | None | 200 `{items: TrackedListing[]}` | Scoped; max 32 attached |
| POST `/catalog-items/{itemId}/listings` | `attachListing` | `AttachListingInput` | 201 `TrackedListing` | Scoped, R; persist safe bookmark and resolution intent |
| GET `/tracked-listings/{associationId}` | `getTrackedListing` | None | 200 `TrackedListing` | Scoped |
| PATCH `/tracked-listings/{associationId}/controls` | `updateListingControls` | `ListingControlsInput` | 200 `TrackedListing` | Scoped, R |
| DELETE `/tracked-listings/{associationId}` | `detachListing` | `RevisionInput` | 200 `TrackedListing` | Scoped, R; detached lifecycle retained |
| POST `/tracked-listings/{associationId}/resolution-requests` | `requestListingResolution` | `RevisionInput` | 202 `ResolutionReceipt` | Scoped, R; worker intent only |
| GET `/tracked-listings/{associationId}/match` | `getListingMatch` | None | 200 `{decision: MatchDecision\|null}` | Scoped |
| POST `/tracked-listings/{associationId}/match-confirmations` | `confirmListingMatch` | `ConfirmMatchInput` | 200 `TrackedListing` | Scoped, R; presented evidence only |
| POST `/tracked-listings/{associationId}/check-requests` | `requestPriceCheck` | `RevisionInput` | 202 `CheckRequest` | Scoped, R; gated admission/coalescing |
| GET `/check-requests/{requestId}` | `getCheckRequest` | None | 200 `CheckRequest` | Scoped; polling only |

Item listings return only attached associations, sorted createdAt ascending then ID ascending, bounded at 32. No status/page query is accepted on this route. Retained replaced/detached records can be retrieved by their known owned ID, with visible reconciliation/lifecycle state; old history remains accessible while its owner/item and retention permit. A future listing audit list requires an explicit paginated contract.

### 7.4 Link, matching, and collection behavior

URL validation is syntax/safety validation before persistence, not retailer fetching. Reject non-HTTPS, userinfo, fragment-encoded secrets, internal/private/link-local hosts or literal addresses, disallowed ports, unsafe redirector formats, and URLs containing credentials/session tokens/personal checkout parameters. Allow only port 443 or absent. Product locators use reviewed store URL rules; unknown hosts can be safe bookmarks but cannot cause an arbitrary fetch. Do not make DNS/network requests during unbounded URL parsing. Worker validates permitted host/route, DNS/resolved address and every redirect again under documents 12/14/20. HTTPS alone does not establish a safe fetch.

Attach returns 201 even when resolution will later be unsupported; its DTO never claims a price or enabled tracking. Synchronous duplicate active locator returns `409 LISTING_ALREADY_ATTACHED`; current owned association can be read through a safe receipt/reference only if authorized. Asynchronous convergence uses earliest `(createdAt,id)` survivor, disables the replaced binding, marks `reconciliation: duplicate_replaced`, exposes `replacedById`, and invalidates selected rule scopes. It never transfers another binding's settings silently.

Changing a URL requires attach-new/detach-old rather than a URL PATCH that hides identity change. Resolution retry is explicit; at most one active resolution intent per captured binding. It returns current pending receipt when coalesced; resolution-state polling reads the association, not queue internals. Terminal failed/unsupported resolution is visible without fabricated store/source attributes. If the source is currently suspended or has no permitted resolve capability, return `503 CAPABILITY_UNAVAILABLE` and do not queue a bypass.

Enable tracking only when item lifecycle/controls, current confirmed equivalent match, binding identity, source/context rights and capacity permit demand. `trackingEnabled` is the user's association preference; `effectiveTracking.admitted` is the current effective result. Pausing item/source/account later can leave that preference true while effective admission is false with reasons. Resume is explicit; no promised exact next observation. Requested interval only 1800/3600; effective interval can be slower, 1800–86400. `nextDueAt` is planned due time, not guarantee or observation timestamp.

Match confirmation binds the exact displayed decision/item/binding revisions and current source evidence. `reviewAllowed` is a server result. Known contradiction, missing source evidence, expiry, or material version change returns `422 MATCH_NOT_CONFIRMABLE` or `409 MATCH_EVIDENCE_CHANGED`; owner clicks cannot manufacture equivalence. Unknown intended facts should be edited through intent and matched again. System source corrections/reviews are restricted infrastructure workflows, not user price-edit endpoints.

Manual check requires active permitted matching demand and appropriate item controls; it is not an arbitrary fetch bypass. Shared current run can be joined with a new private request: 202 `coalesced: true`, no extra provider call. New target admissions obey source minimum spacing, at least 60 seconds; rate failure returns 429 with delay, capacity/rights outage 503. Requests expire no later than the admitted run deadline, at most 15 minutes, and an earlier next saved regular occurrence can constrain admission as document 15 specifies. New key may create a separate private demand receipt but cannot duplicate shared run admission. Success can be an availability-only observation or held candidate, not necessarily a current valid price.

Poll owned request at most once per five seconds, at most two active controllers, stop at terminal state, expiry, unmount, logout, or ten minutes (earlier boundary wins). Receipt retrieval never extends worker expiry or triggers a check. Replaced/detached binding cancels its future demand; a terminal private receipt can still be read during its approved retention but does not confer access to a new association/other user's run.

## 8. Current prices, comparison, history, and buying signals

### 8.1 Price and comparison DTOs

```ts
type Availability = "available" | "out_of_stock" | "unavailable" |
  "unknown" | "unsupported_conditional";
interface Fee {
  kind: "delivery" | "handling" | "tax" | "other";
  state: "known" | "unknown" | "not_applicable";
  amountMinor: Minor | null;
  currency: Currency;
  label: string;
}
interface Offer {
  kind: "coupon" | "membership" | "bank" | "subscription" | "basket" | "other";
  label: string;
  amountMinor: Minor | null;
  currency: Currency;
  condition: string;
  eligibility: "conditional" | "unknown";
  expiresAt: Instant | null;
  stackingKnown: boolean;
}
interface Observation {
  id: Id;
  associationId: Id;
  bindingRevision: Revision;
  currency: Currency;
  currencyScale: 2;
  unconditionalListedMinor: Minor | null;
  conditionalDisplayMinor: Minor | null;
  mrpMinor: Minor | null;
  mandatoryFeesMinor: Minor | null;
  mandatoryTotalMinor: Minor | null;
  mandatoryFeeState: "known" | "unknown" | "not_applicable";
  fees: Fee[];
  offers: Offer[];
  availability: Availability;
  quality: "accepted" | "availability_only";
  observedAt: Instant;
  receivedAt: Instant;
  sourceQuoteAt: Instant | null;
  sourceTimeSemantics: "quoted_at" | "updated_at" | "unknown";
  freshBasisAt: Instant | null;
  freshnessExpiresAt: Instant | null;
  identityEvidenceExpiresAt: Instant | null;
  historyUseExpiresAt: Instant | null;
  derivedUseExpiresAt: Instant | null;
  notificationUseExpiresAt: Instant | null;
  context: { market: string; pricingMode: "public"; conditions: Record<string, string> };
  normalizationVersion: VersionKey;
  policyVersion: Revision;
  reasonCodes: Code[];
}
interface CurrentPrice {
  associationId: Id;
  bindingRevision: Revision;
  asOf: Instant;
  state: "eligible" | "stale" | "unavailable" | "held" | "unsupported" |
    "match_required" | "pending";
  latestAttempt: {
    finishedAt: Instant | null;
    outcome: "waiting" | "succeeded" | "failed" | "cancelled";
    reasonCodes: Code[];
  };
  latestFact: Observation | null;
  lastPricedObservation: Observation | null;
  eligibleAmounts: { unconditionalListedMinor: Minor | null; mandatoryTotalMinor: Minor | null };
  reasonCodes: Code[];
}
interface CalculationScopeInput {
  scope: "all_eligible" | "selected";
  associationIds?: Id[];
  basis?: Basis;
}
interface Comparison {
  itemId: Id;
  itemIdentityRevision: Revision;
  scopeRevision: Revision;
  asOf: Instant;
  basis: Basis;
  currency: Currency;
  state: "ready" | "no_eligible_price";
  candidates: Array<{
    associationId: Id;
    amountMinor: Minor;
    observationId: Id;
    observedAt: Instant;
    freshnessExpiresAt: Instant;
    storeId: Id;
  }>;
  excluded: Array<{ associationId: Id; reasonCodes: Code[] }>;
  cheapestAssociationId: Id | null;
  priceGuarantee: "public_observed_only";
}
interface Coverage {
  requestedStart: Instant;
  requestedEnd: Instant;
  effectiveStart: Instant;
  effectiveEnd: Instant;
  coveredMs: UInt;
  effectiveMs: UInt;
  requestedMs: UInt;
  recentCoveredMs: UInt;
  recentSpanMs: UInt;
  qualifyingDays: number;
}
interface BuyingSignal {
  associationId: Id;
  status: "below_usual" | "not_below_usual" | "insufficient_history" |
    "no_current_price" | "unavailable";
  basis: Basis;
  currency: Currency;
  currentMinor: Minor | null;
  baselineMinor: Minor | null;
  thresholdBasisPoints: 1000;
  formulaVersion: VersionKey;
  observationId: Id | null;
  observedAt: Instant | null;
  freshnessExpiresAt: Instant | null;
  baselineReady: boolean;
  coverage: Coverage | null;
  reasonCodes: Code[];
}
interface ItemBuyingSignals {
  itemId: Id;
  asOf: Instant;
  basis: Basis;
  signals: BuyingSignal[];
  dashboardCandidateAssociationId: Id | null;
}
```

Response projection omits acquisition secrets/internal raw diagnostics; it is not a direct serialization of QuoteV1 or database rows. All observation references are authorized through the requested item/association. Fee/offer arrays max 16; fee label ≤128, offer label ≤256, condition ≤512; context max 16 allowlisted nonpersonal conditions. Context excludes address, loyalty eligibility, retail session and private coupons. Private seller IDs, raw sourceField names, and internal target identity are not required by clients and are omitted.

An exact known mandatory fee can be `"0"`. Unknown fees and unknown mandatory total are null. An unconditional positive listed price plus complete known mandatory fees yields the exact summed total; unknown/not-applicable fee state does not invent a zero total. MRP is a reference display, never a historical baseline. Conditional display/coupon/bank/member price is labeled and excluded from unconditional ranking/alerts; offers do not claim applicability or stacking. Initial free-product payable-zero profile is disabled.

`latestFact`, `lastPricedObservation`, and `latestAttempt` can differ. A newer unknown-stock/unavailable/held fact barrier can exclude an older priced observation from current eligibility without erasing its history. A failed request does not fabricate a fact or update its observedAt. Reviews can change interpretation eligibility, never acquisition time or original freshness. The server selects current facts by trusted observed time/admission ordering and knowledge authority, not last database insert. Clients must not calculate current price by taking their last chart point.

`eligibleAmounts` are null unless all current eligibility gates for that basis pass; displayable stale historical amounts can still appear in lastPricedObservation where current source rights allow. Freshness is evaluated at response/effect time, strictly before expiry. Its fixed observation lifetime uses `min(2 × effectiveInterval + 300, routeMaxAge, 7200)` seconds with bounded trusted source-age evidence under document 16. A reread, resolution retry, match click, or worker review cannot extend it. Unknown freshness authority returns null and is ineligible. Source history/derived/notification permissions and identity evidence expiry are independent.

### 8.2 History contracts

```ts
interface HistoryInput extends CalculationScopeInput {
  start: Instant;
  end: Instant;
  mode: "raw" | "aggregated";
  limit?: number;
  cursor?: Cursor;
  bucket?: "auto" | "1h" | "6h" | "1d" | "7d";
}
interface HistoryScope {
  itemId: Id;
  itemIdentityRevision: Revision;
  scopeRevision: Revision;
  basis: Basis;
  currency: Currency;
  start: Instant;
  end: Instant;
  cutoff: Instant;
  snapshotExpiresAt: Instant;
  series: HistorySegment[];
}
interface HistorySegment {
  associationId: Id;
  bindingRevision: Revision;
  itemIdentityRevision: Revision;
  sourceIdentityRevision: Revision;
  profileVersion: VersionKey;
  attributes: Attributes;
  package: Package;
  activatedAt: Instant;
  retiredAt: Instant | null;
}
interface SegmentSelection {
  bindingRevision: Revision;
  itemIdentityRevision: Revision;
  sourceIdentityRevision: Revision;
}
interface HistoryPoint {
  observationId: Id;
  associationId: Id;
  observedAt: Instant;
  amountMinor: Minor | null;
  availability: Availability;
  interpretation: "eligible" | "availability_only" | "excluded";
  reasonCodes: Code[];
}
interface HistoryGap {
  associationId: Id;
  start: Instant;
  end: Instant;
  kind: "unsupported_time" | "availability_barrier" | "quality_hold" |
    "rights_unavailable" | "identity_change";
}
interface RawHistory {
  mode: "raw";
  scope: HistoryScope;
  items: HistoryPoint[];
  nextCursor: Cursor | null;
  summaries: HistorySeriesSummary[];
  excluded: Array<{ associationId: Id; reasonCodes: Code[] }>;
  carriedSupport: CarriedSupport[];
  gaps: HistoryGap[];
  gapsTruncated: boolean;
}
interface Extremum { amountMinor: Minor; observationId: Id; observedAt: Instant }
interface HistoryBin {
  associationId: Id;
  start: Instant;
  end: Instant;
  observedCount: number;
  minimum: Extremum | null;
  maximum: Extremum | null;
  last: Extremum | null;
  supportedMs: UInt;
  uncoveredMs: UInt;
  hasAvailabilityBarrier: boolean;
  hasQualityHold: boolean;
  hasIdentityChange: boolean;
}
interface AggregatedHistory {
  mode: "aggregated";
  scope: HistoryScope;
  bucket: "1h" | "6h" | "1d" | "7d";
  bins: HistoryBin[];
  nextCursor: null;
  summaries: HistorySeriesSummary[];
  excluded: Array<{ associationId: Id; reasonCodes: Code[] }>;
  carriedSupport: CarriedSupport[];
}
interface HistorySeriesSummary {
  associationId: Id;
  eligibleObservedCount: number;
  minimum: Extremum | null;
  maximum: Extremum | null;
  firstActualObservationAt: Instant | null;
  lastActualObservationAt: Instant | null;
  supportedMs: UInt;
  uncoveredMs: UInt;
  reasonCodes: Code[];
}
interface CarriedSupport {
  associationId: Id;
  observationId: Id;
  observedAt: Instant;
  amountMinor: Minor;
  start: Instant;
  end: Instant;
}
type History = RawHistory | AggregatedHistory;
```

History range is `[start,end)`, start < end and ≤366 elapsed days; end cannot exceed current server time. Up to eight requested associations, no silent truncation. Default basis unconditional_listed. Selected scope requires unique 1–8 owned IDs belonging to this item; comparison/signal selections require attached bindings, while history can explicitly select a retained detached/replaced binding with its original identity segment. All-eligible history covers current attached compatible bindings only and forbids associationIds. The selection itself is not permission: excluded current/history series have explicit reason codes. With >8 applicable associations, return `422 SCOPE_LIMIT_EXCEEDED`, prompting explicit selection. A caller cannot access historical rows through a former foreign/shared target ID. Item lifecycle/identity changes do not relabel an old series; direct association history retains the original source/identity semantics while rights permit.

Each series is exactly one recorded identity/binding segment. Item-wide history selects each association's current compatible segment; it never combines old variants into current-item extrema. Direct association history defaults to the current or last bound retained segment. To inspect an older segment, list owned history-segments, then submit all three SegmentSelection revisions together. They must identify an attributable retained match/binding/target version for that association; foreign/nonexistent selection is 404, revoked retained facts are excluded with reasons. HistorySegment attributes/package describe the immutable intended identity associated with that segment, not today's edited name/variant. SourceIdentityRevision is an opaque revision reference, not a global target identifier. Material source changes create separate segments even where the association ID is unchanged; no pooled multi-segment baseline. Root HistoryScope itemIdentityRevision is the current container identity for cache fencing, while series carries each selected original identity. History-segments order activatedAt descending then the three revision values descending, with the standard 15-minute owner-bound cursor and max 100/page.

Summaries cover the whole requested authorized snapshot, independently of raw page size or aggregation. Return per-series eligible in-range observed count/extrema and first/last actual fact times, plus modeled supported/uncovered duration. No eligible in-range price means null extrema and count0, even if boundary carry contributes support. CarriedSupport contains at most one boundary interval per selected series, with the original observation time/ID before start and clipped support endpoints; it is not a new plotted observation. All summaries are computed under the same scan budget, never a first-page approximation or pooled usual-price baseline.

Raw limit defaults 100, max 500, across the requested scope, stable ascending `(observedAt, associationId, observationId)` after backend trusted interpretation order. A point has nullable amount when its fact cannot supply the requested basis; exclusion remains visible rather than becoming zero. Gap summaries are bounded to 500 per response and clipped to the returned page's time coverage; `gapsTruncated` explicitly reports a representational bound, not an undisclosed price-statistic truncation. Clients never draw continuous support across a truncated gap result. Supported-time bands are modeled evidence, distinguishable from actual observed points; missing checks are not inserted as fake observations.

Aggregated mode rejects raw `limit`/`cursor`. Raw mode rejects `bucket`. Aggregated bins are at most 1,000 **total across series**; auto chooses the smallest of 1h/6h/1d/7d fitting that bound. An explicit bucket exceeding the bound returns `422 HISTORY_BIN_LIMIT`; no hidden downsampling. Boundaries anchor UTC (7d starts Monday 00:00 UTC) and edge bins clip to requested endpoints. Empty bins have count 0 and null minimum/maximum/last. Nonempty extrema/last retain actual observation times/IDs, never synthetic boundary observations. `supportedMs + uncoveredMs` equals clipped bin duration; flags expose internal barriers/holds without false continuous support. No interpolation or sample-average baseline.

Snapshot cutoff is trusted database time at consistent calculation knowledge. Cursor binds owner, item identity/scope, association bindings, exact range/mode/basis/limit and knowledge/policy/quality/formula versions. Snapshot expiry is 15 minutes from first page, without renewal. V1 conservatively invalidates continuation on **any selected target knowledge revision change**, including a new observation, as well as binding, identity, interpretation, rights or relevant version changes. Return `409 HISTORY_CONTEXT_CHANGED`, requiring restart; no full raw-input snapshot is silently persisted. Revoked rights are enforced even before cursor expiry. Never serve revoked data just to preserve a snapshot. If the backend cannot obtain the consistent knowledge required for a page, return conflict/service-unavailable rather than a mixed-version history.

Calculations scan ≤100,000 input records; exceeding this returns `422 CALCULATION_LIMIT_EXCEEDED`, with safe `/start` or `/scope` detail. Do not return a biased partial baseline or quietly reduce the requested window. Nullable baseline and exact coverage fractions are more honest than manufactured summary values.

### 8.3 Read endpoints and signals

Private multi-association calculation inputs use POST reads so no URL contains selection/search draft metadata. They have no idempotency key or business effect. Association history uses `AssociationHistoryInput` below and derives the sole series; shared backend validation applies identical formula and limits.

```ts
type AssociationHistoryInput = Omit<HistoryInput, "scope" | "associationIds"> & {
  segment?: SegmentSelection;
};
interface PageQuery { cursor?: Cursor; limit?: number }
interface ProofStatusInput { flowHandle: Secret; receiptKey: Secret }
```

| Method / path | Operation ID | Request | Success | Policy |
|---|---|---|---|---|
| GET `/tracked-listings/{associationId}/current-price` | `getCurrentPrice` | None | 200 `CurrentPrice` | Scoped, no check triggered |
| GET `/tracked-listings/{associationId}/history-segments` | `listListingHistorySegments` | `PageQuery` | 200 `Page<HistorySegment>` | Scoped; retained original identity choices only |
| POST `/catalog-items/{itemId}/comparison` | `getItemComparison` | `CalculationScopeInput` | 200 `Comparison` | Scoped read; default all_eligible must be supplied |
| POST `/catalog-items/{itemId}/history` | `getItemHistory` | `HistoryInput` | 200 `History` | Scoped bounded read |
| POST `/tracked-listings/{associationId}/history` | `getListingHistory` | `AssociationHistoryInput` | 200 `History` | Scoped single-series read |
| POST `/catalog-items/{itemId}/buying-signals` | `getItemBuyingSignals` | `CalculationScopeInput` | 200 `ItemBuyingSignals` | Scoped bounded read |
| GET `/dashboard` | `getDashboard` | None | 200 `Dashboard` | Scoped owner summary |

```ts
interface Dashboard {
  asOf: Instant;
  counts: {
    activeItems: number;
    archivedItems: number;
    effectiveTrackedListings: number;
    matchesNeedingReview: number;
    itemsWithEligiblePrice: number;
    belowUsualItems: number;
    rulesWaitingForHistory: number;
    notificationProblems: number;
  };
  capabilityReasonCodes: Code[];
  summariesAvailable: boolean;
}
```

Dashboard counters are owner-only bounded database summaries. If a derived-price summary cannot be computed within budget, return `503 SUMMARY_UNAVAILABLE`, not sample data or misleading zero; `summariesAvailable` is true on successful v1 results. Empty account legitimately has zero counts. Counter definitions match documents 22/23; notificationProblems counts owned current destination/delivery problems, not global provider totals. Dashboard does not replace paginated catalog or calculate every full history on each render.

Comparison orders eligible prices ascending, then stable store code and association ID. No eligible candidate returns state no_eligible_price and null cheapest, with reasons. A tie uses that same stable order. Price guarantee is explicitly public_observed_only. Known mandatory-total ranking never mixes a listed-only unknown-total amount into that basis.

Below-usual signal uses each candidate's own compatible time-weighted median, not a global mixed-store median or sample average. Its historical window is the prior 30 complete UTC days, excluding the current day; effective start accounts for the first complete eligible day in the current identity segment. Ready requires ≥7 complete days, ≥70% effective coverage, ≥7 qualifying days each ≥50% coverage, and ≥50% coverage during the last 48 hours, with all rights/versions eligible. Qualifies when `10 × P <= 9 × B`, exactly 1,000 basis points below usual. Formula/version and integer coverage durations are server outputs; clients do not recompute eligibility from rounded percentages.

Median is the lower weighted median: group eligible supported-time duration by exact amount, sort amounts ascending, and take the first amount whose cumulative duration satisfies `2 × cumulative >= total`. Exactly half the duration at the lower amount selects that lower amount; no averaging adjacent values. Empty supported duration has no median. Only a ready permitted baseline is published as baselineMinor.

When coverage is insufficient, baselineMinor is null and baselineReady=false; coverage/reasons can still explain the deficit. No current eligible amount gives no_current_price even if history is ready. Source permission failure gives unavailable. The dashboard-selected candidate is the cheapest current eligible candidate; its own status is shown. Rule below-usual evaluation can select any qualifying candidate within its scope and then the cheapest qualifying one under document 18. Neither output predicts future prices or guarantees a best buying time.

## 9. Alert rules, destinations, and activity

### 9.1 Rule contracts

```ts
type RuleDefinition =
  | { condition: "target_price"; currency: Currency; basis: Basis;
      scope: "all_eligible" | "selected"; associationIds: Id[];
      targetMinor: Minor; cooldownHours: number }
  | { condition: "below_usual"; currency: Currency; basis: Basis;
      scope: "all_eligible" | "selected"; associationIds: Id[];
      thresholdBasisPoints: 1000; cooldownHours: number };
interface AlertRule {
  id: Id;
  revision: Revision;
  itemId: Id;
  state: "disabled" | "enabled" | "paused" | "deleted";
  definitionVersion: Revision;
  definition: RuleDefinition;
  destinationId: Id | null;
  destinationVersion: Revision | null;
  effectiveState: "active" | "paused" | "waiting_history" | "waiting_price" |
    "destination_required" | "scope_review_required" | "capability_unavailable";
  reasonCodes: Code[];
  cooldownUntil: Instant | null;
  lastEvaluatedAt: Instant | null;
  createdAt: Instant;
  updatedAt: Instant;
}
interface CreateRuleInput { definition: RuleDefinition }
interface UpdateRuleInput extends RevisionInput { definition: RuleDefinition }
interface EnableRuleInput extends RevisionInput {
  notificationMode: "in_app_only" | "telegram";
  destinationId: Id | null;
  expectedDestinationRevision: Revision | null;
}
interface RouteRuleInput extends RevisionInput {
  destinationId: Id | null;
  expectedDestinationRevision: Revision | null;
}
```

Create disabled rules; no event is sent merely because a draft exists. At most one enabled condition of each type per item. Rule condition is immutable; changing type creates a new draft. Selected scope has 1–8 unique IDs; all_eligible uses empty associationIds, not an implicit truncated selection. Definition currency is INR; target is positive; threshold exactly 1000; cooldown whole hours 1–168, default 24 must be explicitly supplied in a complete definition. Client form defaults use 24; server does not fill an absent required property silently. Definition update is a full semantic replacement under current owner revision, not arbitrary JSON merge.

Semantic edits create immutable definition versions. Preserve existing cooldown deadline; episode rearm semantics follow document 18, including its cooldown-only exception. Pause/resume preserves episode and cooldown, no catch-up, and requires a new qualifying observation after resume. Explicit initial enable/semantic edit may assess current eligible evidence once under document 18. Unknown/insufficient evidence does not rearm an episode. Routing changes do not reset episode; prior deliveries retain their frozen destination version and cannot retarget after reconnect. All control gates recheck before dispatch authorization.

### 9.2 Telegram linking and destination DTOs

```ts
interface Destination {
  id: Id;
  revision: Revision;
  currentVersion: Revision;
  channel: "telegram";
  state: "verified" | "unreachable" | "disconnected" | "deleted";
  maskedLabel: string;
  verifiedAt: Instant | null;
  lastTestAt: Instant | null;
  reasonCodes: Code[];
}
interface LinkChallenge {
  id: Id;
  revision: Revision;
  state: "issued" | "proposed" | "confirmed" | "cancelled" |
    "superseded" | "expired" | "conflict";
  expiresAt: Instant;
  proposedMaskedLabel: string | null;
  proposedAt: Instant | null;
  destinationId: Id | null;
  reasonCodes: Code[];
}
interface StartLinkInput {
  intent: "connect" | "replace";
  destinationId: Id | null;
  expectedDestinationRevision: Revision | null;
}
interface LinkStart {
  challenge: LinkChallenge;
  deepLink: string;
}
interface ConfirmLinkInput extends RevisionInput {
  grant: Secret;
  acknowledgement: "confirm_proposed_private_chat";
  expectedDestinationRevision: Revision | null;
}
interface ReleaseDestinationInput extends RevisionInput {
  grant: Secret;
  acknowledgement: "disconnect_and_release_destination";
}
interface NotificationTest {
  id: Id;
  destinationId: Id;
  destinationVersion: Revision;
  state: "pending" | "deferred" | "in_progress" | "provider_accepted" |
    "failed" | "uncertain" | "cancelled" | "expired";
  requestedAt: Instant;
  expiresAt: Instant;
  completedAt: Instant | null;
  reasonCodes: Code[];
}
```

Only Telegram channel is enabled in v1; future channels require revised contracts and validated budget/distribution. A user cannot submit chat ID/username/bot token to claim a destination. Start connect requires null destination fields and no existing owned active reservation; replace requires an owned current destination and matching revision. One pending challenge/account; new explicit start supersedes prior one. LinkStart deepLink is returned only by the deliberate secret-issuing action and is not returned on GET or ordinary outcome replay. It is a narrowly validated configured bot link containing the one-time 10-minute Secret. Do not log/copy it into the private catalog or analytics.

Provider private non-bot sender/chat proof proposes a masked destination. Server accepts it only under document 18's provider timestamp and ownership rules. Proposal is not consent. User reviews the proposed label, obtains a fresh `telegram_confirm` grant bound to challenge/revision (new connect) or `telegram_replace` grant bound to old destination/revision (replacement), and confirms the current challenge. Replacement confirmation also requires expected old destination revision; new connect requires null. Source proposal, challenge revision, expiry, account/session/grant epoch, and reservation uniqueness recheck atomically. Wrong owner or conflicting private-chat reservation returns generic conflict without revealing the other account.

Disconnect is explicit ownership release with `destination_release` grant. Commit old-work fences before releasing reservation. Unreachable/blocked chat retains ownership and is not silently relinked. Crypto-only re-encryption does not change business version; routing/address/lifecycle changes advance revision/currentVersion under document 25. No old event is replayed to a newly connected address.

### 9.3 Activity contracts

```ts
type DeliveryState = "pending" | "deferred" | "in_progress" | "provider_accepted" |
  "failed" | "uncertain" | "cancelled" | "expired";
interface AlertEvent {
  id: Id;
  itemId: Id;
  ruleId: Id;
  ruleDefinitionVersion: Revision;
  createdAt: Instant;
  expiresAt: Instant;
  condition: "target_price" | "below_usual";
  basis: Basis;
  currency: Currency;
  associationId: Id;
  triggerMinor: Minor;
  thresholdMinor: Minor | null;
  baselineMinor: Minor | null;
  observedAt: Instant;
  freshnessExpiresAt: Instant;
  formulaVersion: VersionKey;
  coverage: Coverage | null;
  evidenceReplay: "full" | "summary_only" | "unavailable";
  delivery: {
    state: DeliveryState;
    destinationId: Id;
    destinationVersion: Revision;
    attemptCount: number;
    providerAcceptedAt: Instant | null;
    terminalAt: Instant | null;
    reasonCodes: Code[];
  } | null;
}
```

Event fields identify original trigger evidence, never a later dispatch price substituted into history. The current authorized safe summary can become unavailable under source retention/rights; if mandatory evidence fields cannot lawfully be projected, return a separate `UnavailableAlertEvent` union member instead of fake numeric values:

```ts
interface UnavailableAlertEvent {
  id: Id;
  itemId: Id;
  ruleId: Id;
  createdAt: Instant;
  expiresAt: Instant;
  evidenceReplay: "unavailable";
  reasonCodes: Code[];
}
type AlertActivity =
  | (AlertEvent & { evidenceReplay: "full" | "summary_only" })
  | UnavailableAlertEvent;
```

`full` means permitted replayable evidence exists, not that the API exposes raw source pages. `summary_only` is the safe retained original decision; default until the full evidence/retention gate is validated. API activity does not expose provider chat/message IDs, payload, tokens, attempt exceptions, other owners, or restricted operational evidence.

`delivery: null` means a logical event with no external delivery, not provider failure. A qualifying episode can be consumed by no-route/cooldown/suppression according to document 18; clients do not synthesize an external message or auto-retry it. Provider accepted is not device receipt or read receipt. Uncertain price-message outcome is terminal and has no automatic or user “resend old bargain” API. Events expire at creation+24h or earlier applicable evidence rights. Each attempt requires a fresh qualifying dispatch decision within unchanged semantic scope/version and destination, with current pause/quiet-hour controls.

Test-message endpoint is required functionality, capability-gated until live validation. Explicit test admits dedicated notification_tests work, not fake price-alert events. Limit one/minute and five/day per account plus provider/global limits; expires in five minutes. 202 means queued, not delivered. No test sends from a GET, component mount, repeated refresh, or agent acceptance test unless the live test is explicitly authorized.

Tests bypass quiet hours and product/global price-alert pauses because the user explicitly requested an immediate connection test; the UI explains that behavior. Current account/destination/transport validity and rate/capacity gates still apply. Five/day is a rolling 24-hour admission budget. A test response does not prove that all price-alert source-use gates work.

### 9.4 Alert and destination route inventory

| Method / path | Operation ID | Request | Success | Access / effects |
|---|---|---|---|---|
| GET `/alert-rules` | `listAlertRules` | `PageQuery`, `itemId?`, `condition?`, `state?` | 200 `Page<AlertRule>` | Scoped; nondeleted current rules by default |
| GET `/catalog-items/{itemId}/alert-rules` | `listItemRules` | None | 200 `{items: AlertRule[]}` | Scoped; max 100 retained nondeleted drafts; bound admission |
| POST `/catalog-items/{itemId}/alert-rules` | `createAlertRule` | `CreateRuleInput` | 201 `AlertRule` | Scoped, R; disabled draft |
| GET `/alert-rules/{ruleId}` | `getAlertRule` | None | 200 `AlertRule` | Scoped |
| PATCH `/alert-rules/{ruleId}` | `updateAlertRule` | `UpdateRuleInput` | 200 `AlertRule` | Scoped, R; semantic version |
| POST `/alert-rules/{ruleId}/enable` | `enableAlertRule` | `EnableRuleInput` | 200 `AlertRule` | Scoped, R; explicit route/version |
| POST `/alert-rules/{ruleId}/pause` | `pauseAlertRule` | `RevisionInput` | 200 `AlertRule` | Scoped, R |
| POST `/alert-rules/{ruleId}/resume` | `resumeAlertRule` | `RevisionInput` | 200 `AlertRule` | Scoped, R; no catch-up |
| PATCH `/alert-rules/{ruleId}/routing` | `routeAlertRule` | `RouteRuleInput` | 200 `AlertRule` | Scoped, R; no episode reset |
| DELETE `/alert-rules/{ruleId}` | `removeAlertRule` | `RevisionInput` | 200 `Removal` | Scoped, R; disable/remove |
| GET `/notification-destinations` | `listDestinations` | None | 200 `{items: Destination[]}` | Scoped; current owned destination at most1 |
| POST `/notification-destinations/telegram/link-challenges` | `startTelegramLink` | `StartLinkInput` | 201 `LinkStart` | Scoped, N; new secret |
| GET `/notification-destinations/telegram/link-challenges/{challengeId}` | `getTelegramLinkChallenge` | None | 200 `LinkChallenge` | Scoped; no deep link/token |
| POST `/notification-destinations/telegram/link-challenges/{challengeId}/confirm` | `confirmTelegramLink` | `ConfirmLinkInput` | 200 `Destination` | Scoped, S; fresh bound grant |
| POST `/notification-destinations/telegram/link-challenges/{challengeId}/cancel` | `cancelTelegramLink` | `RevisionInput` | 200 `LinkChallenge` | Scoped, R |
| DELETE `/notification-destinations/{destinationId}` | `releaseDestination` | `ReleaseDestinationInput` | 200 `Destination` | Scoped, S; old work fenced |
| POST `/notification-destinations/{destinationId}/tests` | `requestNotificationTest` | `RevisionInput` | 202 `NotificationTest` | Scoped, R; deliberate test |
| GET `/notification-tests/{testId}` | `getNotificationTest` | None | 200 `NotificationTest` | Scoped polling |
| GET `/alert-events` | `listAlertEvents` | `PageQuery`, `itemId?`, `ruleId?`, `deliveryState?` | 200 `Page<AlertActivity>` | Scoped; filter ownership checked |
| GET `/alert-events/{eventId}` | `getAlertEvent` | None | 200 `AlertActivity` | Scoped |

Rules waiting for enough history can be enabled; their effectiveState is waiting_history and they do not trigger prematurely. Enable explicitly chooses in_app_only (both destination fields null) or telegram (verified owned destination, matching revision, current delivery capability). In-app-only can produce private activity with no external delivery; it does not claim a phone push notification. Source/history capability may differ per scoped association; those eligibility failures remain visible rather than falsely qualifying. Scope overflow/invalid selected binding cannot enable. Null rule route requires null expectedDestinationRevision and immediately prevents future unsent routing, without retargeting existing events. A missing route is displayed as in-app-only; effectiveState destination_required is used only when a selected Telegram route is no longer valid, not for a deliberately route-free rule. Removing a rule/item/source does not retract a provider-accepted message.

## 10. Pagination, request limits, and errors

### 10.1 Normal pagination

`PageQuery` defaults limit 50, max 100, min1. No offset/page-number query, arbitrary sorting, totals requiring unbounded count, or cursor decoding API. Categories order normalized name ascending then ID ascending; sessions and alert activity order issuedAt/createdAt descending then ID descending. Catalog/search allow only updated_desc (default, updatedAt then ID descending), created_desc (createdAt then ID descending), or name_asc (NFC/case-folded display name then ID ascending under versioned catalog-name-v1). Page cutoff is fixed on first request; cursor expires in 15 minutes and binds owner, filters, limit, operation, ordering and cutoff. Omitted query defaults canonicalize before fingerprint/cursor validation.

Global alert-rule list orders updatedAt descending then ID descending; condition accepts only target_price/below_usual and state only disabled/enabled/paused (absent means all nondeleted). Activity deliveryState accepts a DeliveryState or no_delivery. A supplied itemId/ruleId must be owned and mutually consistent; foreign or unrelated filter IDs return 404. For UnavailableAlertEvent, a delivery filter is evaluated against permitted internal metadata without exposing discarded evidence; if that metadata is no longer retained, the entry does not qualify for that filtered view. No totals from other owners appear.

Catalog lifecycle defaults active and trackingStatus defaults all. The tracking filter is mutually exclusive: needs_attention first for unresolved/mismatch/blocked/failure affecting requested tracking; otherwise active when any current demand is effectively admitted; otherwise paused when an explicit item/association pause stops otherwise supportable demand; otherwise not_tracking. All includes all four. Category and tracking filters combine with lifecycle/search. Query categoryId=uncategorized selects null category; search body categoryId=null does the same; absent means all. Search matches owner displayName and normalized known intended attribute values only, with bounded literal token search; it does not scan notes, private URLs, remote titles or global products. Sorting/search keys are database projections, never client-supplied SQL/collation.

Subsequent request repeats exact filters and limit alongside cursor. Different parameters, invalid signature/format, wrong operation or expired cursor returns `400 CURSOR_INVALID`. No foreign-owner cursor leaks its original scope; return the same invalid result. The cursor does not authenticate. Read ownership/lifecycle first; current source restrictions still apply.

No duplicate/omission guarantee across mutable catalog/category pages: records changed after cutoff may move or disappear; a bounded listing is a navigation view, not export snapshot. Fixed cutoff excludes later creation/updates where available, and clients restart after their own relevant mutation. An audit/export snapshot would need a separately specified operation. History has the stricter versioned calculation snapshot in section 8.2. No silent “best effort” continuation after a history context conflict.

### 10.2 Bounds and rate feedback

| Boundary | v1 requirement |
|---|---|
| JSON body | 64 KiB general; 8 KiB auth/proof/link operations; reject expanded body over limit |
| Headers / request target | 16 KiB total headers; 4 KiB request target |
| Ordinary JSON server deadline | 15 seconds; shorter dependency timeouts fit within it; uncertain write does not imply rollback |
| Network/account basic rates | Shared durable 300/min network, 30/min anonymous network, 120/min authenticated account; stricter operation limits apply |
| Concurrent expensive work | 8/account API in-flight, 2/account expensive history/calculation slots; shared capacity gates still apply |
| Client read budget | ≤30/min in visible scope, max 4 in-flight, max 1 history calculation/controller per client; pause background polling |
| Normal page / raw history | 50 default/100 max; history100 default/500 max |
| Catalog association bound | 32 attached/item; calculation scope8; no silent first-eight selection |
| Rule draft bound | 100 nondeleted rules/item, transactionally admitted under item lock; does not relax one-enabled-condition invariant |
| History | 366-day request, 1,000 bins total, 100,000 input records |

Auth rates additionally freeze document 19's defaults: signup/resend/recovery10/hour network and5/hour10/day per canonical identity/purpose, resend60s; login10 identity/50 network per15min; email proof30 network/10min plus5attempts/challenge including successful attempt; reauth5/session/10min plus login network gate; preauth bootstrap10/network/min; renewal10/family/min including replay. Default notification-test one/minute andfive/day. Manual target admission at least60s and source-specific spacing. Narrow proof/deletion receipt reads share anonymous limits; they do not get unlimited access because they hold a secret.

All rate ceilings use the stable shared-counter/window semantics in documents 19/20/25 and not per-process counters. Retry-After is integer seconds 1–86400, derived from the relevant admission boundary; do not expose identities, source secrets, or remaining OTP attempts to public callers. Header and error retryAfterSeconds agree. A browser controller waits server delay plus bounded local jitter; retries only eligible reads/R intents/T within original expiry. Network timeout, 500, or503 on a mutation can mean unknown outcome. Never automatically retry login, grant issuance, passwords, OTP/grant confirmation, or notification secret issuance.

Counter/authorization/idempotency storage outage returns503 SERVICE_UNAVAILABLE; it cannot become permissive admission. Readiness/capability outages can return 503 CAPABILITY_UNAVAILABLE even though a bookmark can still be saved. Saturated bounded queue/collection admission returns503 CAPACITY_UNAVAILABLE with safe delay where known; do not append unlimited work. A source rate failure is429 COLLECTION_RATE_LIMITED. These errors create no accepted work unless an already committed outcome can be recovered by its original receipt.

### 10.3 Stable error registry

```ts
type ErrorCode =
  | "INVALID_REQUEST" | "NOT_ACCEPTABLE" | "PAYLOAD_TOO_LARGE" | "UNSUPPORTED_MEDIA_TYPE"
  | "AMBIGUOUS_AUTH" | "AUTH_REQUIRED" | "AUTH_CONTEXT_CHANGED" | "INVALID_CREDENTIALS"
  | "VERIFICATION_REQUIRED" | "ORIGIN_REJECTED" | "CSRF_FAILED" | "ACTION_PROOF_INVALID"
  | "PROOF_INVALID" | "NOT_FOUND" | "FORBIDDEN" | "REVISION_CONFLICT"
  | "AUTH_COORDINATION_CONFLICT" | "ROTATION_CONFLICT" | "ROTATION_SETTLING"
  | "IDEMPOTENCY_CONFLICT" | "OPERATION_IN_PROGRESS" | "OPERATION_ALREADY_COMMITTED"
  | "REPLAY_RESULT_UNAVAILABLE" | "CURSOR_INVALID" | "HISTORY_CONTEXT_CHANGED"
  | "CATEGORY_NAME_CONFLICT" | "LISTING_ALREADY_ATTACHED" | "CATALOG_LIMIT_EXCEEDED"
  | "PROFILE_UNSUPPORTED" | "PROFILE_VERSION_CHANGED" | "UNSAFE_URL"
  | "MATCH_NOT_CONFIRMABLE" | "MATCH_EVIDENCE_CHANGED" | "TRACKING_NOT_ELIGIBLE"
  | "RESOURCE_STATE_CONFLICT" | "SCOPE_LIMIT_EXCEEDED" | "RULE_SCOPE_INVALID"
  | "RULE_CONDITION_IMMUTABLE" | "ENABLED_RULE_CONFLICT" | "DESTINATION_NOT_VERIFIED"
  | "DESTINATION_CONFLICT" | "LINK_CHALLENGE_INVALID" | "HISTORY_RANGE_INVALID"
  | "HISTORY_BIN_LIMIT" | "CALCULATION_LIMIT_EXCEEDED" | "PREFERENCES_INVALID"
  | "RATE_LIMITED" | "COLLECTION_RATE_LIMITED" | "CAPABILITY_UNAVAILABLE"
  | "CAPACITY_UNAVAILABLE" | "SUMMARY_UNAVAILABLE" | "SERVICE_UNAVAILABLE" | "INTERNAL_ERROR";
```

| HTTP | Stable codes and scope |
|---|---|
| 400 | INVALID_REQUEST, AMBIGUOUS_AUTH, PROOF_INVALID, CURSOR_INVALID |
| 401 | AUTH_REQUIRED, AUTH_CONTEXT_CHANGED, INVALID_CREDENTIALS |
| 403 | VERIFICATION_REQUIRED only after credential/flow proof; ORIGIN_REJECTED, CSRF_FAILED, ACTION_PROOF_INVALID, FORBIDDEN |
| 404 | NOT_FOUND for absent/foreign resources; do not return a foreign revision or existence reason |
| 406 / 413 / 415 | NOT_ACCEPTABLE / PAYLOAD_TOO_LARGE / UNSUPPORTED_MEDIA_TYPE |
| 409 | REVISION_CONFLICT, AUTH_COORDINATION_CONFLICT, ROTATION_CONFLICT, ROTATION_SETTLING, IDEMPOTENCY_CONFLICT, OPERATION_IN_PROGRESS, OPERATION_ALREADY_COMMITTED, REPLAY_RESULT_UNAVAILABLE, HISTORY_CONTEXT_CHANGED, CATEGORY_NAME_CONFLICT, LISTING_ALREADY_ATTACHED, PROFILE_VERSION_CHANGED, MATCH_EVIDENCE_CHANGED, RESOURCE_STATE_CONFLICT, ENABLED_RULE_CONFLICT, DESTINATION_CONFLICT |
| 422 | CATALOG_LIMIT_EXCEEDED, PROFILE_UNSUPPORTED, UNSAFE_URL, MATCH_NOT_CONFIRMABLE, TRACKING_NOT_ELIGIBLE, SCOPE_LIMIT_EXCEEDED, RULE_SCOPE_INVALID, RULE_CONDITION_IMMUTABLE, DESTINATION_NOT_VERIFIED, LINK_CHALLENGE_INVALID, HISTORY_RANGE_INVALID, HISTORY_BIN_LIMIT, CALCULATION_LIMIT_EXCEEDED, PREFERENCES_INVALID |
| 429 | RATE_LIMITED, COLLECTION_RATE_LIMITED |
| 503 | CAPABILITY_UNAVAILABLE, CAPACITY_UNAVAILABLE, SUMMARY_UNAVAILABLE, SERVICE_UNAVAILABLE |
| 500 | INTERNAL_ERROR |

Every route can produce protocol errors, rate/dependency errors and sanitized internal failure. Scoped routes additionally produce AUTH_REQUIRED/AUTH_CONTEXT_CHANGED/NOT_FOUND; unsafe web routes additionally origin/CSRF errors; R/S additionally revision/operation conflicts; S additionally ACTION_PROOF_INVALID where a grant is required. Public email proof uses PROOF_INVALID, not a grant error. Endpoint-specific codes are limited to their domain: category name conflicts, safe URL/association limits, profile/match/tracking gates, history bounds/context, rule scope/condition/enable conflict, preferences cross-fields, and destination/challenge states. Clients branch on a code only when it is applicable to that operation and otherwise show a generic safe failure.

For a repeated S request whose valid original safe outcome is already committed, return 409 OPERATION_ALREADY_COMMITTED only when current access or matching narrow proof receipt authorizes acknowledging it; never replay the submitted secret. Caller then reads status/current resource. If current session was revoked, AUTH_REQUIRED wins and the caller establishes a fresh scope or uses its allowed receipt. Invalid action proof always uses the same403 ACTION_PROOF_INVALID without exposing expired/used/wrong-action/other-family details. LINK_CHALLENGE_INVALID concerns an owned visible challenge lifecycle, not arbitrary private chat data.

Authorization/effect checks occur before response serialization and again at their commit/dispatch boundary as specified. Schema-first failures must not become existence or timing oracles: email-sensitive processing uses equivalent decoy/dummy work; private resource conflicts only follow owned selection. Record sanitized error codes/requestId, not complete request body, key, URL, headers or source response.

## 11. Examples and client synchronization

The following are illustrative fixtures, not real observations or implemented responses. Schema validators must parse them in contract tests. IDs/amounts are synthetic. These examples intentionally show a saved bookmark without a price, an admitted private check request, unknown totals, and a safe conflict.

### 11.1 Save a link

```http
POST /api/v1/catalog-items/11111111-1111-4111-8111-111111111111/listings
Content-Type: application/json
X-PT-Account-ID: 22222222-2222-4222-8222-222222222222
Idempotency-Key: <43-character random value>
X-CSRF-Token: <current browser synchronizer token>
```

```json
{
  "url": "https://example.com/products/whey-chocolate-1kg",
  "requestedIntervalSeconds": 3600
}
```

Expected201 TrackedListing has resolutionState pending, matchStatus pending_resolution, trackingEnabled=false and effectiveTracking.admitted=false. Unknown configured host can later become unsupported bookmark; it is not fetched merely because a URL was accepted. Its operation outcome is recovered using the original key if the creation response is lost; do not blindly attach a duplicate with a new key.

### 11.2 Admitted manual request

```json
{
  "data": {
    "id": "33333333-3333-4333-8333-333333333333",
    "associationId": "44444444-4444-4444-8444-444444444444",
    "bindingRevision": "2",
    "state": "pending",
    "coalesced": true,
    "requestedAt": "2026-10-02T06:30:00.000Z",
    "expiresAt": "2026-10-02T06:40:00.000Z",
    "completedAt": null,
    "observationId": null,
    "result": "waiting",
    "reasonCodes": []
  },
  "meta": {
    "requestId": "55555555-5555-4555-8555-555555555555",
    "serverTime": "2026-10-02T06:30:00.001Z",
    "apiVersion": "v1",
    "replayed": false
  }
}
```

This202 joins already admitted permitted work. It does not renew an old price or mean retailer fetch completed. Poll the private request and then invalidate association current-price/item comparison/history/signal queries on terminal completion, retaining owner/auth-generation guards.

### 11.3 Unknown mandatory total

An eligible public listed amount can be `"175000"` (₹1,750.00), mandatoryFeeState unknown, mandatoryFeesMinor null, and mandatoryTotalMinor null. Under unconditional_listed it may rank; under known_mandatory_total it is excluded with a safe unknown-fees reason. A known ₹1,800 total from another store cannot be compared to ₹1,750 as though shipping were zero. Returned conditionalDisplayMinor/offer amount also cannot substitute for the unconditional amount.

### 11.4 Concurrent edit

```json
{
  "error": {
    "code": "REVISION_CONFLICT",
    "message": "This record changed. Refresh it before saving again.",
    "details": [],
    "retryAfterSeconds": null
  },
  "meta": {
    "requestId": "66666666-6666-4666-8666-666666666666",
    "serverTime": "2026-10-02T06:31:00.000Z",
    "apiVersion": "v1",
    "replayed": false
  }
}
```

Return409 after owned selection; preserve unsaved draft in the current owner scope, reread, show the conflict and let the user reconcile. A reconciled revision/body uses a new idempotency key. Do not auto-overwrite with the higher revision or carry the draft into another account after AUTH_CONTEXT_CHANGED.

### 11.5 Cache invalidation matrix

| Committed operation | Revalidate within current authenticated scope |
|---|---|
| Category rename/remove | Categories, affected catalog/detail pages; removal may conflict with old item revisions |
| Item cosmetic edit | Item detail, catalog/search/dashboard; do not reset identity-bound series |
| Intent edit / listing attach/detach / match confirmation | Item, listings/matches, comparison/current/history/signals, rules/effective state, dashboard |
| Collection terminal outcome | Current-price, item comparison/history/signals, dashboard; observedAt remains server fact |
| Tracking/item controls | Item/listings, effective cadence, dashboard; affected alert effective state |
| Rule definition/control/route | Rule/detail lists, activity where applicable, dashboard; do not predict emitted events locally |
| Preferences / destination lifecycle | Preferences/destinations, rule effective state, activity/dashboard; cancel challenge/test controllers as relevant |
| Password/security/logout/deletion/account switch | Cancel in-flight work, discard owner drafts, clear query scope, increment auth generation; never install late old-scope credentials |

Mutation response applies only within its captured owner/auth generation. Response order is not commit order: revision guards prevent older DTOs overwriting newer resource revisions. Use invalidation and canonical reread for projections whose scope version changed. Clients do not create optimistic observations, pretend a202 message was sent, or extend timestamps while a refresh spinner runs. Mutation retry and query retry policies are different; no global automatic POST retry interceptor.

## 12. OpenAPI, compatibility, and agent implementation rules

### 12.1 Executable contract work

This Markdown is the agreed contract, not a generated OpenAPI artifact. Implement strict framework-neutral runtime schemas and infer TS types in packages/contracts; backend response serializers use explicit client-safe projections. Use OpenAPI **3.1.1** for machine documentation. Generate/validate the full route inventory, unique concrete operation IDs, request/response/nullability/enum/bounds, web/native security requirements and every common/domain failure. JSON Schema nullable fields use a null union, not the OpenAPI3.0-only nullable shorthand. Decimal/revision strings remain strings, including examples and SDK output. [S02]

Fastify validation and response serialization are distinct boundaries. Response schema must not simply expose an ORM row; test serialization strips/rejects prohibited fields while preserving required nulls. Perform owner/database-dependent validation in the appropriate async service boundary, not unbounded initial schema compilation. Treat schema definitions as trusted application code; retailer/profile text is not a schema to compile. [S03]

Document web-cookie and native-bearer security separately. OpenAPI's security declaration does not enforce CSRF, account-context guard, Origin rules, receipt capability, action grants, or dual-credential rejection; describe and test their headers and service rules explicitly. Raw renewal credentials have no ordinary access security scheme. Secret fields use writeOnly or separately named output schemas as appropriate, with redacted example values; browser credential fields are not in WebSession at all. Idempotency and cursor logic live in shared backend/client modules, not per-screen copies.

Contract examples must validate. Each HTTP operation has exactly one concrete operationId; placeholder auth rows expand to their two listed transports. Do not add guessed paths, fallback auth methods, unbounded list-all exports, retailer URL fetch endpoint, queue trigger, source price correction, provider webhook, ops reset, migrations, or store-policy enablement to this consumer API. Telegram long polling is the worker integration in document 18, not a client route. Operational health/metrics and operator workflows are separately restricted deployment contracts in documents29/30.

### 12.2 Versioning and release compatibility

P03-S02-T007 composition note (2026-10-29): the executable inventory expands15 concrete operations: web bootstrap/login/logout, native login/discovery, and signup/resend/verify-email/proof-status/renew for each of web/native. No placeholder transport parameter, recovery/reset/grant/native-logout/account endpoint is registered early. Routes are optional explicit composition; ordinary process roots remain closed/not-ready without their required controls. [Task evidence](Implementation/Evidence/P03/P03-S02-T007_Typed_Auth_Operation_Inventory.md) owns actual verification and acceptance, not this inventory statement.

Renewal ingress keeps its network-only ticket until the actual renewal locator determines account/family classification. Current lifecycle/owner/rotation is checked again while projecting response metadata, preserving the replayed pair and recorded deadlines. Web serializes only WebSession and cookie headers; native uses NativeSession. Meta.replayed reflects the dedicated replay result. Public input secrets are writeOnly in generated OpenAPI; separately named output schemas retain their required fields. Portable helpers use per-call transport/CSRF/receipt context and no automatic N/S submission retry.

ClassS composition acknowledges a repeated original email-proof request only through its matching live flow/transport/receipt/body fingerprint:409OPERATION_ALREADY_COMMITTED, with no new proof consumption or session. A changed body under that key is IDEMPOTENCY_CONFLICT; an unknown key remains generic PROOF_INVALID. The narrow proof-status capability returns only the documented minimized outcome. Unknown/decoy attempts perform the same bounded receipt lookup. D19 and DEC-043 are synchronized; complete UI, real mail, native runtime and release compatibility retain their owning gates.

`/api/v1` is the major compatibility boundary. New nonsecret optional request fields or new optional response projections can be additive only when schema/old-client behavior is verified; the initial exact response fields remain required. Removing/renaming fields, changing scalar type or meaning, making a required field newly mandatory, changing money scale, or incompatible enum/transport behavior requires a reviewed migration/major version strategy. New reason codes are registry additions; clients must safely display unknown reasons. New top-level state/error enums require compatibility tests and cannot be assumed harmless to exhaustive old native clients.

Release configuration must record the supported web/native versions, server contract revision and deprecation cutoff before production. No arbitrary unvalidated “last two versions” guarantee. Unsupported native release is presented through the release/capability gate in document 24; it must not silently call an incompatible host or force paid distribution. Preserve security fixes/current rights even if an old client expected a permissive state. Contract changes synchronize documents06/25/26, affected23/24 workflows and decision/traceability files when those exist; do not rewrite past evidence as though new schemas already passed.

### 12.3 Implementation sequence and acceptance gates

| Gate | Required evidence before claiming completion |
|---|---|
| G26-01 — Schema foundation | Scalar limits, nullable-vs-absent, unknown properties, duplicate keys/query, body encodings and example validation |
| G26-02 — Transport/security | Supported real web/native headers; cookie flags; origin/CSRF/preauth; dual credential rejection; account-context mismatches; no secret in JSON web/auth logs/cache |
| G26-03 — Ownership | Two-owner tests for each route, nested ID tampering, foreign cursors/receipt/rule/destination IDs, deleted/suspended account and epoch fencing |
| G26-04 — Account flows | Enumeration-safe real/decoy timing classes; challenge-specific candidate install; valid fifth attempt; password/proof/hash races; mail-disabled capability; no secret replay |
| G26-05 — Session concurrency | Login/logout coordination and lost responses; concurrent renew59s/60s boundaries; same-op replay/different-op conflict; native storage crash and stale response generation |
| G26-06 — Idempotency/revisions | Same-key same-input, different-input conflict, concurrent admission, rollback/crash, safe current DTO replay, resource removal, key expiry, grant-safe outcome recovery |
| G26-07 — Catalog/matching | Incomplete intent, exact pack structure, attach limit 32, unsafe URL/redirect/DNS, unsupported bookmark, duplicate convergence, evidence-bound confirmation, no blind tracking enable |
| G26-08 — Collection | Owner-private receipt vs shared run, coalesced202, source spacing/capacity, cancel/supersede/expiry, failed-refresh times unchanged, no inline retailer calls |
| G26-09 — Price/calculation | Exact minor/null fee/conditional roles; stale/unavailable/held barrier; matching/rights expiry; selected scope8, history windows/1,000bins/100,000scan, cursor knowledge changes; exact weighted signals |
| G26-10 — Alert/delivery | Rule draft/enable/episode/cooldown transitions, unknown never rearm, destination proof/replace/release race, quiet-hour revalidation, tests dedicated, provider acceptance vs uncertainty; no old-event resend |
| G26-11 — Deletion/retention | Immediate effects shutdown, narrow receipt expiry/no identity, minimal retained receipt exception, cleanup stage truth, canonical/destination release, restore reconciliation under document 30 |
| G26-12 — Generated/consumer contract | OpenAPI validated, unique expanded IDs, request/response fixtures against serializers, web/native API-client parsing, correct retry classes, safe unknown errors/reasons and owner-generation invalidation |

Use deterministic fixtures and isolated real PostgreSQL concurrency/rollback tests for domain durability. Do not send real emails/Telegram messages or hit retailers in default contract tests. Permitted live store/mail/Telegram/native checks are separately recorded with date, supported route/device and limitation. A stubbed202 or fake provider acceptance cannot complete a live capability gate. This authoring task completes the specification only; all implementation gates above remain **NOT RUN**.

Requirements coverage includes FR-AUTH account/security/isolation, FR-CAT catalog/category/control, FR-LINK supplied URL/matching/unsupported bookmark, FR-COLLECT durable scheduling, FR-PRICE exact comparison, FR-HIST bounded history/signals, FR-ALERT rules/evidence, FR-NOTIFY linking/test/delivery, FR-CLIENT shared cross-client state, and FR-OPS guarded operation. Exact task/test mapping belongs in planned document 32, not invented phase completion here.

## 13. Release dependencies and references

| Dependency | Required resolution |
|---|---|
| Q002 / email gate | Validate no-additional-cost production email route/delivery conditions; disabled registration/recovery is truthful503, never verification bypass |
| Each requested store | Validate permitted route and current/history/derived/notification rights independently; candidate name is not enabled support |
| Telegram gate | Validate configured bot/private-chat proof, quotas, test acceptance and operational budget without paid fallback |
| Q004 / native gate | Validate actual request headers, SecureStore renewal/crash behavior, builds/signing/install/distribution on each claimed platform |
| Document30 retention | Approve ordinary24h outcome TTL, proof-original-expiry receipts, deletion24h minimized receipt exception, private record/evidence/tombstone purge and backup/restore reconciliation |
| Deployment resource gate | Measure auth hash/API/history/worker capacity on the existing server; bounded settings do not prove throughput |
| Release compatibility | Freeze supported client/server contract revisions and migration path before release |

The endpoint schemas are implementation decisions made here within existing requirements. Gate outcomes, actual provider permission, deliverability, native distribution, and execution capacity remain unproven until their named acceptance evidence exists. No document declaration establishes a permanently free or unlimited provider.

Primary technical references checked on **2026-10-02**:

| Ref | Source | Use |
|---|---|---|
| S01 | [RFC 9110 — HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110.html) | Method/status semantics and Retry-After; application idempotency is defined here, not supplied by HTTP alone |
| S02 | [OpenAPI Specification 3.1.1](https://spec.openapis.org/oas/v3.1.1.html) | Machine contract structure, security schemes, JSON Schema-compatible nullability |
| S03 | [Fastify v5.6 — Validation and Serialization](https://fastify.dev/docs/v5.6.x/Reference/Validation-and-Serialization/) | Schema validation/serialization boundaries; exact runtime patch remains a lockfile/release concern |

Project-specific thresholds, DTO projections, header/cookie names, retry classes, receipt TTLs and limits are design choices. Read the earlier authoritative documents for their research/decision context; these references do not certify the application's implementation or retailer access.

## Portable INR draft helper — P02, 2026-10-11

Implementation finding, 2026-10-24: numeric scalar refinements explicitly guard canonical syntax and bounded digit length before BigInt conversion. The UInt pattern requires absolute end-of-input, including rejection of trailing line breaks. This fixes malformed-input exceptions/rejection behavior; canonical representations, Minor/Revision ranges and endpoint shapes are unchanged. P02 price/signal view models remain local presentation interfaces rather than endpoint contracts.

The explicit client-safe exports `parseInrDraft`, `formatInrMinor` and `InrDraftResult` implement local presentation conversion; they define no endpoint. `MINOR_MAXIMUM` is the shared implementation constant behind the existing unchanged Minor bound. Parsing runs on deliberate commit, while controls preserve their separate raw string. Accept ASCII decimal digits, or canonical Indian grouping with a nonzero first group of one/two digits, subsequent two-digit groups and final three digits. An optional leading ₹ and surrounding whitespace (including the boundary after ₹) are normalized only for conversion. Leading zeros in ungrouped digits canonicalize without losing value. At most two fractional digits are accepted; one is padded, and excess precision is rejected even when it consists of zeros.

Blank and incomplete drafts remain distinct from valid generic zero. Signs, exponent notation, other decimal/group separators, malformed grouping and overflow fail. Oversized canonical digit strings are rejected before BigInt conversion. Formatting validates canonical Minor and uses exact integer arithmetic with Indian grouping and two decimals. Null/unknown values are not amounts and must be presented separately. Feature-owned positive-target validation remains required. Retailer source grammars and their evidence/precision rules in D16 are separate. [Implementation evidence](Implementation/Evidence/P02/P02-S02-T004_Implement_Exactmoney_Input_Foundation.md).

## P03-S01-T005 implementation note — 2026-10-25

The portable package now implements SignupInput and Flow schemas/components without registering consumer endpoints. Raw parser allocation limits are1024 email and2048 password code units before authoritative server identity/NFC/blocklist validation; normalized254-byte email and new-password15–128-scalar/512-byte limits remain unchanged. Unknown fields refuse. A Flow contains only handle/purpose/expiry/resendAvailableAt/generic acknowledgement and does not claim sending, receipt, account existence or authentication. HTTP/transport/CSRF binding, response headers and actual route acceptance remain T008 and the relevant session tasks. [Primary evidence](Implementation/Evidence/P03/P03-S01-T005_Restricted_Signup_And_Provisional_Credentials.md).

## P03-S01-T006 implementation note — 2026-10-25

Portable strict ResendInput, VerifyEmailInput, ProofStatusInput, Acknowledgement and MutationReceipt components now implement the existing DTO inventory. Eight ASCII code digits retain leading zeros; unknown fields fail. No endpoint is registered by generating these common schemas. Registration proof service distinguishes invalid proof, unavailable state, body/key conflict and recognized in-progress/completed outcome. HTTP status/error envelopes, Idempotency-Key extraction, origin/CSRF/native-marker controls and headers remain transport-owned checks; direct service tests are not route acceptance.

Proof receipt namespace is owner/exact expanded operation/transport. Status reads charge the normal committed ingress and anonymous/account classification ceilings without consuming another proof attempt. An unknown/expired flow, wrong key or wrong transport returns the generic unavailable receipt with null resource/revision/status/expiry; a recognized invalidated receipt may retain its concrete operation name but no private references. A completed registration receipt reports200 through the original challenge expiry and still contains no session or credential. Never automatically repeat a secret submission to recover a lost response. Resend remains flow-handle-only and shares the original protected identity budgets even for decoys. [Primary evidence](Implementation/Evidence/P03/P03-S01-T006_Proof_Consumption_And_Resend.md).

P03-S03-T004 route disposition (2026-11-01): explicit composition adds GET /me/sessions, POST /me/sessions/{sessionId}/revoke, POST /me/logout-all and POST /auth/native/logout, bringing25 implemented operations across24 paths. Shared SessionControlInput is the existing strict {expectedRevision, grant} shape; target comes only from the owned path or actual account. List uses the exact Page query defaults/order/cutoff/owner-bound15-minute cursor; no idle keep-alive. Dynamic route ownership preserves network admission, strict media/query and method-specific Idempotency-Key rules. Revoke/logout-all require keys and return200 SessionSummary/empty204 respectively. Repeated completed intent returns409 OPERATION_ALREADY_COMMITTED, changed valid original body/path409 IDEMPOTENCY_CONFLICT; no S DTO replay. Safe operation-status now allows updateMe, changePassword, revokeOtherSession and logoutAllSessions only, with null private references for every S result and original200/204 status.

Native ordinary logout requires marker and syntactically valid access bearer with no browser metadata/cookies, exactly {}, and no Idempotency-Key or expected-owner assertion. It only revokes the actual matching native family, acknowledging204 for unknown/expired/revoked presentation without access or prior-existence disclosure. Missing/malformed or mixed transport retains normal401/400, and unavailable storage remains503. Browser pending-logout recovery deliberately calls existing GET /auth/web/bootstrap with X-PT-Web-Request and same-origin evidence while private restoration remains closed; it uses only returned CSRF/context revision, never installs owner/session/user state or renews credentials. It then calls the existing web L logout, with at most one fresh bootstrap/retry after AUTH_COORDINATION_CONFLICT; otherwise explicit retry remains pending. No new endpoint, verification bypass or generic authentication recovery is implied. [DEC-047](Implementation/DECISIONS_LOG.md) and [primary evidence](Implementation/Evidence/P03/P03-S03-T004_Session_Controls_And_Logout.md) record implementation and remaining qualification.

Browser marker resolution uses the bounded nonsecret acknowledgement key defined in D23 section20; matching intent identity resolves a marker logically without unsafe cross-tab compare-and-delete. No credential/private body or account identity is stored.

P03-S03-T005 route disposition (2026-11-01): optional explicit composition adds POST /me/deletion-requests and the two concrete POST /auth/{web,native}/deletion-status routes, bringing28 implemented operations across27 paths. AccountDeleteInput enforces UUIDv4 operationId, expectedRevision, grant and exact delete_my_account confirmation. DeletionAccepted is202 admission, never a purge assertion. Missing/invalid key or shape400, stale owned revision409, invalid consuming proof403, locator/body/key conflict409; current private authority wins first and does not revive after deletion. Browser202 clears only access/renewal/preauth cookies, retaining coordination.

DeletionStatusInput carries locator/key only in the bounded body, with no Idempotency-Key header. Web uses current public CSRF/same-origin bootstrap; native uses public marker without bearer or browser credentials. The original shared mutation receipt is owner/operation with null transport, so a valid pair may recover its same minimal outcome through either authorized public transport. Status returns only requested/processing/blocked/completed and permitted times through original24-hour expiry; wrong/unknown/expired pair is unavailable with all times null. It never exposes requestId, owner identity, cleanup reason/counts or ordinary access, and does not reopen registration. Current private operation-status remains its implemented allowlist; deletion uses this separate post-revocation recovery path. Default roots stay uncomposed/not-ready. [DEC-048](Implementation/DECISIONS_LOG.md) and [primary evidence](Implementation/Evidence/P03/P03-S03-T005_Deletion_Admission_And_Receipt.md) own actual scope; cleanup/full UI/runtime/live qualification remains open.
