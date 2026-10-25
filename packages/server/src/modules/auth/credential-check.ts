import { assertOutsideTransaction } from '../../database/connection.js';
import type { PasswordService } from './passwords.js';
import { newOpaqueSecret } from './random.js';
import { AbuseAdmission, type RequestAdmission, type AdmissionOutcome } from './abuse.js';
import { canonicalEmail } from './identity.js';

export type CredentialCandidate =
  { state: 'eligible'; phc: string } | { state: 'absent' | 'ineligible' };
export type CredentialCheckResult =
  | { status: 'password_matched'; needsRehash: boolean }
  | { status: 'rejected' }
  | Exclude<AdmissionOutcome, { status: 'admitted' }>;
type PasswordPort = Pick<PasswordService, 'hashNew' | 'verifyCurrent'>;
export class CredentialCheck {
  #dummy: string;
  #admission: AbuseAdmission;
  #passwords: PasswordPort;
  private constructor(admission: AbuseAdmission, passwords: PasswordPort, dummy: string) {
    this.#admission = admission;
    this.#passwords = passwords;
    this.#dummy = dummy;
  }
  static async create(
    admission: AbuseAdmission,
    passwords: PasswordPort,
  ): Promise<CredentialCheck> {
    assertOutsideTransaction();
    const dummy = await passwords.hashNew(newOpaqueSecret(), 'inert-identity@auth.invalid');
    return new CredentialCheck(admission, passwords, dummy);
  }
  async verify(
    ticket: RequestAdmission,
    email: string,
    input: unknown,
    lookup: (canonicalEmail: string) => Promise<CredentialCandidate>,
  ): Promise<CredentialCheckResult> {
    assertOutsideTransaction();
    const admitted = await this.#admission.operation(ticket, { kind: 'login', email });
    if (admitted.status !== 'admitted') return admitted;
    try {
      const candidate = await lookup(canonicalEmail(email).canonical);
      if (!['eligible', 'absent', 'ineligible'].includes(candidate.state))
        return { status: 'unavailable' };
      const eligible = candidate.state === 'eligible';
      const result = await this.#passwords.verifyCurrent(
        input,
        eligible ? candidate.phc : this.#dummy,
      );
      if (!this.#admission.isLive(ticket)) return { status: 'unavailable' };
      return eligible && result.valid
        ? { status: 'password_matched', needsRehash: result.needsRehash }
        : { status: 'rejected' };
    } catch {
      return { status: 'unavailable' };
    }
  }
  // Matching a password is not session admission. The caller must revalidate
  // captured account/credential/context revisions before issuing any family.
  toJSON(): never {
    throw new Error('Credential verifier is not serializable');
  }
}
