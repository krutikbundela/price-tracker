# P03-S01-T001 — Declared auth operation inventory

Snapshot:2026-10-24. D26 version1.1.0 section4.2 expands to32 unique method/path and operation identities:12web,12native,8shared. These are declared future contracts; no auth endpoint is implemented or qualified by this inventory. N/S/T/L/R and read recovery follow D26 sections4–5, never a generic POST retry.

| Method/path | Operation | Transport | Request | Success | Authority/recovery contract |
|---|---|---|---|---|---|
| GET `/auth/web/bootstrap` | bootstrapWeb | web | None | 200 `WebBootstrap` | Same-origin bootstrap; no password replay |
| GET `/auth/native/session` | discoverNativeSession | native | None | 200 `NativeSessionDiscovery` | Native access; scope discovery exception |
| POST `/auth/web/signup` | requestSignupWeb | web | `SignupInput` | 202 `Flow` | Public transport; secret issuance, N |
| POST `/auth/native/signup` | requestSignupNative | native | `SignupInput` | 202 `Flow` | Public transport; secret issuance, N |
| POST `/auth/web/resend` | resendProofWeb | web | `ResendInput` | 202 `Flow` | Public transport; secret issuance, N |
| POST `/auth/native/resend` | resendProofNative | native | `ResendInput` | 202 `Flow` | Public transport; secret issuance, N |
| POST `/auth/web/verify-email` | verifyEmailWeb | web | `VerifyEmailInput` | 200 `Acknowledgement` | Current registration proof, S |
| POST `/auth/native/verify-email` | verifyEmailNative | native | `VerifyEmailInput` | 200 `Acknowledgement` | Current registration proof, S |
| POST `/auth/web/login` | loginWeb | web | Web: `WebLoginInput`; native: `LoginInput` | 200 web/native session | Public transport; secret issuance, N |
| POST `/auth/native/login` | loginNative | native | Web: `WebLoginInput`; native: `LoginInput` | 200 web/native session | Public transport; secret issuance, N |
| POST `/auth/web/recovery` | requestRecoveryWeb | web | `RecoveryInput` | 202 `Flow` | Public transport; secret issuance, N |
| POST `/auth/native/recovery` | requestRecoveryNative | native | `RecoveryInput` | 202 `Flow` | Public transport; secret issuance, N |
| POST `/auth/web/reset-password` | resetPasswordWeb | web | `ResetPasswordInput` | 200 `Acknowledgement` | Current recovery proof, S |
| POST `/auth/native/reset-password` | resetPasswordNative | native | `ResetPasswordInput` | 200 `Acknowledgement` | Current recovery proof, S |
| POST `/auth/web/renew` | renewSessionWeb | web | Web: `RenewInput`; native: `NativeRenewInput` | 200 web/native session | Renewal credential, T |
| POST `/auth/native/renew` | renewSessionNative | native | Web: `RenewInput`; native: `NativeRenewInput` | 200 web/native session | Renewal credential, T |
| POST `/auth/web/logout` | logoutWeb | web | Web: `WebLogoutInput`; native: `{}` | 204 | Context/family revocation, L |
| POST `/auth/native/logout` | logoutNative | native | Web: `WebLogoutInput`; native: `{}` | 204 | Context/family revocation, L |
| POST `/auth/web/reauth` | issueActionGrantWeb | web | `ReauthInput` | 200 `ActionGrant` | Scoped current access; secret issuance, N |
| POST `/auth/native/reauth` | issueActionGrantNative | native | `ReauthInput` | 200 `ActionGrant` | Scoped current access; secret issuance, N |
| POST `/auth/web/deletion-status` | readDeletionReceiptWeb | web | `DeletionStatusInput` | 200 `DeletionStatus` | Narrow receipt only; no ordinary access |
| POST `/auth/native/deletion-status` | readDeletionReceiptNative | native | `DeletionStatusInput` | 200 `DeletionStatus` | Narrow receipt only; no ordinary access |
| POST `/auth/web/proof-status` | readProofOutcomeWeb | web | `ProofStatusInput` | 200 `MutationReceipt` | Narrow submitted-proof receipt; section 5 |
| POST `/auth/native/proof-status` | readProofOutcomeNative | native | `ProofStatusInput` | 200 `MutationReceipt` | Narrow submitted-proof receipt; section 5 |
| GET `/me` | getMe | shared | None | 200 `User` | Scoped current access |
| PATCH `/me` | updateMe | shared | `ProfilePatch` | 200 `User` | Scoped, R |
| POST `/me/password-change` | changePassword | shared | `PasswordChangeInput` | 200 `Acknowledgement` | Scoped, action grant, S; revokes all families |
| GET `/me/sessions` | listSessions | shared | Page query | 200 `Page<SessionSummary>` | Scoped |
| POST `/me/sessions/{sessionId}/revoke` | revokeOtherSession | shared | `{expectedRevision, grant}` | 200 `SessionSummary` | Scoped, `session_revoke`, S; noncurrent family |
| POST `/me/logout-all` | logoutAllSessions | shared | `{expectedRevision, grant}` | 204 | Scoped, `logout_all`, S; revokes current too |
| POST `/me/deletion-requests` | requestAccountDeletion | shared | `AccountDeleteInput` | 202 `DeletionAccepted` | Scoped, `account_delete`, S; closes account access |
| POST `/me/operation-status` | getOperationStatus | shared | `OperationStatusInput` | 200 `MutationReceipt` | Scoped read; no business mutation |

Web bootstrap and native discovery are deliberate account-scope establishment exceptions. Other auth flows/renewal/logout/receipt reads use their exact purpose and transport rules. Shared private operations require current principal, expected account, ownership and web CSRF/native bearer as applicable. Secret issuance N has no ordinary replay; S uses safe/narrow outcome reads; T is bounded rotation replay; L is lifecycle revocation; Read has no mutation key. DTO validation, concrete guards/errors, implementation and real PG/browser/native-controller checks remain in their owning P03 tasks.
