import { performance } from 'node:perf_hooks';
import { z } from 'zod';
import { Id } from '@price-tracker/contracts';
import type { Database } from '../../database/connection.js';
import type { AuthCrypto } from './crypto.js';
import { canonicalEmail } from './identity.js';
import { ClientNetwork } from './client-network.js';
import {
  AbuseStore,
  type AdmissionOutcome,
  type StoredAdmissionOutcome,
  type BudgetSubject,
} from './abuse-store.js';
import { AuthOperation, budgets, type BudgetPolicy } from './abuse-policy.js';

export type { AdmissionOutcome } from './abuse-store.js';
export interface RequestAdmission {
  readonly requestAdmission: true;
}
export type RequestAdmissionOutcome =
  | { status: 'admitted'; ticket: RequestAdmission }
  | Exclude<AdmissionOutcome, { status: 'admitted' }>;
const Principal = z.strictObject({ accountId: Id.nullable(), sessionId: Id.nullable() });
type Phase = 'network' | 'pending' | 'classified' | 'consumed' | 'failed';
interface Ticket {
  network: ClientNetwork;
  deadline: number;
  phase: Phase;
  accountId: string | null;
  sessionId: string | null;
  admittedAt: Date | null;
  admissionId: string | null;
}
type Operation =
  | 'request'
  | 'classify'
  | 'login'
  | 'message'
  | 'proof'
  | 'reauth'
  | 'preauth'
  | 'renewal'
  | 'read';
export interface AuthAdmissionTelemetry {
  readonly operation: Operation;
  readonly status: AdmissionOutcome['status'];
  readonly retryAfterSeconds: number | null;
}
const subject = (
  policy: BudgetPolicy,
  value: string,
  recordId: string | null = null,
): BudgetSubject => ({ policy, value, recordId });
const unavailable = (): AdmissionOutcome => ({ status: 'unavailable' });
const publicOutcome = (result: StoredAdmissionOutcome): AdmissionOutcome =>
  result.status === 'admitted' ? { status: 'admitted' } : result;

// These tickets authorize bounded computation only. They are not account/session
// proof and are never sent to clients, stored in URLs or accepted from JSON.
export class AbuseAdmission {
  #tickets = new WeakMap<RequestAdmission, Ticket>();
  #store: AbuseStore;
  #closing = false;
  #telemetry: (event: AuthAdmissionTelemetry) => void;
  constructor(
    db: Database,
    crypto: AuthCrypto,
    telemetry: (event: AuthAdmissionTelemetry) => void = () => undefined,
  ) {
    this.#store = new AbuseStore(db, crypto);
    this.#telemetry = telemetry;
  }
  #emit(operation: Operation, result: AdmissionOutcome): void {
    // No identities, addresses, aliases, request bodies, hashes or driver errors.
    try {
      this.#telemetry(
        Object.freeze({
          operation,
          status: result.status,
          retryAfterSeconds: result.status === 'limited' ? result.retryAfterSeconds : null,
        }),
      );
    } catch {
      /* Optional telemetry failure never makes a denied request succeed. */
    }
  }
  #get(ticket: RequestAdmission, phase: Phase): Ticket | null {
    const value = this.#tickets.get(ticket);
    if (!value || value.phase !== phase || value.deadline <= performance.now() || this.#closing)
      return null;
    return value;
  }
  async begin(network: ClientNetwork): Promise<RequestAdmissionOutcome> {
    const deadline = performance.now() + 15000;
    let result: AdmissionOutcome = unavailable();
    if (network instanceof ClientNetwork && !this.#closing)
      result = publicOutcome(
        await this.#store.reserve('api_request', [
          subject(budgets.network, network.fingerprintInput()),
        ]),
      );
    if (this.#closing || deadline <= performance.now()) result = unavailable();
    this.#emit('request', result);
    if (result.status !== 'admitted') return result;
    const ticket = Object.freeze({ requestAdmission: true as const });
    this.#tickets.set(ticket, {
      network,
      deadline,
      phase: 'network',
      accountId: null,
      sessionId: null,
      admittedAt: null,
      admissionId: null,
    });
    return { status: 'admitted', ticket };
  }
  async classify(
    ticket: RequestAdmission,
    principal: z.infer<typeof Principal>,
  ): Promise<AdmissionOutcome> {
    const context = this.#get(ticket, 'network');
    if (!context) return unavailable();
    context.phase = 'pending';
    let result: AdmissionOutcome;
    try {
      const value = Principal.parse(principal);
      const selected = value.accountId
        ? subject(budgets.account, value.accountId, value.accountId)
        : subject(budgets.anonymous, context.network.fingerprintInput());
      result = publicOutcome(await this.#store.reserve('api_classify', [selected]));
      context.accountId = value.accountId;
      context.sessionId = value.sessionId;
    } catch {
      result = unavailable();
    }
    if (this.#closing || context.deadline <= performance.now()) result = unavailable();
    context.phase = result.status === 'admitted' ? 'classified' : 'failed';
    this.#emit('classify', result);
    return result;
  }
  async operation(ticket: RequestAdmission, input: AuthOperation): Promise<AdmissionOutcome> {
    const context = this.#get(ticket, 'classified');
    if (!context) return unavailable();
    context.phase = 'pending';
    let operation: AuthOperation;
    try {
      operation = AuthOperation.parse(input);
    } catch {
      context.phase = 'failed';
      return unavailable();
    }
    const network = context.network.fingerprintInput();
    const selected: BudgetSubject[] = [];
    // Input validation is independent of identity existence. Request/network
    // admission has already been charged, even when the input is malformed.
    try {
      switch (operation.kind) {
        case 'login':
          selected.push(
            subject(budgets.loginNetwork, network),
            subject(budgets.loginIdentity, canonicalEmail(operation.email).canonical),
          );
          break;
        case 'message': {
          const email = canonicalEmail(operation.email).canonical;
          const identity =
            operation.purpose === 'registration'
              ? [budgets.registrationSpacing, budgets.registrationHour, budgets.registrationDay]
              : [budgets.recoverySpacing, budgets.recoveryHour, budgets.recoveryDay];
          selected.push(
            subject(budgets.messageNetwork, network),
            ...identity.map((policy) => subject(policy, email)),
          );
          break;
        }
        case 'resend': {
          const identity =
            operation.purpose === 'registration'
              ? [budgets.registrationSpacing, budgets.registrationHour, budgets.registrationDay]
              : [budgets.recoverySpacing, budgets.recoveryHour, budgets.recoveryDay];
          selected.push(
            subject(budgets.messageNetwork, network),
            ...identity.map(
              (policy) =>
                ({ policy, sourceAdmissionId: operation.admissionId, recordId: null }) as const,
            ),
          );
          break;
        }
        case 'proof':
          selected.push(subject(budgets.proofNetwork, network));
          break;
        case 'preauth':
          selected.push(subject(budgets.preauthNetwork, network));
          break;
        case 'reauth':
          if (!context.sessionId) {
            context.phase = 'failed';
            return unavailable();
          }
          selected.push(
            subject(budgets.loginNetwork, network),
            subject(budgets.reauthSession, context.sessionId, context.sessionId),
          );
          break;
        case 'renewal':
          if (!context.sessionId) {
            context.phase = 'failed';
            return unavailable();
          }
          selected.push(subject(budgets.renewalSession, context.sessionId, context.sessionId));
          break;
      }
    } catch (error) {
      context.phase = 'failed';
      throw error;
    }
    const kind = operation.kind === 'resend' ? 'message' : operation.kind;
    const stored = await this.#store.reserve(kind, selected);
    let result = publicOutcome(stored);
    if (this.#closing || context.deadline <= performance.now()) result = unavailable();
    context.phase = result.status === 'admitted' ? 'consumed' : 'failed';
    context.admittedAt =
      result.status === 'admitted' && stored.status === 'admitted'
        ? new Date(stored.admittedAt.getTime())
        : null;
    context.admissionId =
      result.status === 'admitted' && stored.status === 'admitted' ? stored.admissionId : null;
    this.#emit(kind, result);
    return result;
  }
  isLive(ticket: RequestAdmission): boolean {
    return this.#get(ticket, 'consumed') !== null;
  }
  /** Read-only consumers use the already committed ingress/classification caps. */
  consumeRead(ticket: RequestAdmission): AdmissionOutcome {
    const context = this.#get(ticket, 'classified');
    if (!context) return unavailable();
    context.phase = 'consumed';
    const result = { status: 'admitted' } as const;
    this.#emit('read', result);
    return result;
  }
  /** One private request may compose receipt and grant guards under the same
   * already charged actual owner/family. This never extends its deadline or
   * rebinds an anonymous/different principal ticket. It grants no identity. */
  async admitPrivate(
    ticket: RequestAdmission,
    principal: { accountId: string; sessionId: string },
  ): Promise<AdmissionOutcome> {
    if (!Id.safeParse(principal.accountId).success || !Id.safeParse(principal.sessionId).success)
      return unavailable();
    const current = this.#tickets.get(ticket);
    if (!current || this.#closing || current.deadline <= performance.now()) return unavailable();
    if (current.phase === 'consumed' || current.phase === 'classified') {
      if (current.accountId !== principal.accountId || current.sessionId !== principal.sessionId)
        return unavailable();
      return current.phase === 'consumed' ? { status: 'admitted' } : this.consumeRead(ticket);
    }
    const result = await this.classify(ticket, principal);
    return result.status === 'admitted' ? this.consumeRead(ticket) : result;
  }
  /** Confirmed durable endpoint-admission time; no client or wall-clock input. */
  operationTime(ticket: RequestAdmission): Date | null {
    const value = this.#get(ticket, 'consumed')?.admittedAt;
    return value ? new Date(value.getTime()) : null;
  }
  /** Internal correlation only; not an account, proof or client operation ID. */
  admissionId(ticket: RequestAdmission): string | null {
    return this.#get(ticket, 'consumed')?.admissionId ?? null;
  }
  close(): void {
    this.#closing = true;
  }
  toJSON(): never {
    throw new Error('Admission context is not serializable');
  }
}
