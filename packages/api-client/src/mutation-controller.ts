import { Secret, MutationReceipt } from '@price-tracker/contracts';
import type { Result } from './transport.js';
import type { AccountOperation } from './account.js';
export interface MutationScope {
  subscribe(listener: () => void): () => void;
  capture(): {
    readonly identity: { readonly ownerId: string; readonly generation: string };
    readonly signal: AbortSignal;
    isCurrent(): boolean;
  };
}
export type MutationState = Readonly<{
  phase: 'idle' | 'submitting' | 'unknown' | 'reconciling' | 'confirmed' | 'rejected' | 'expired';
  operation: AccountOperation | null;
}>;
export type RetiredOutcome = { kind: 'gated'; uncertain: boolean };
const allowed = new Set<AccountOperation>([
  'updateMe',
  'changePassword',
  'revokeOtherSession',
  'logoutAllSessions',
]);
/** One active current-scope intent. Stores no body/password/code/grant or DTO.
 * Scope replacement drops the receipt too; ordinary access is never restored
 * to read a status. A caller with deliberately retained proof-free receipt data
 * uses the separate client under fresh normal authority, never replaying input. */
export function createMutationController(options: {
  scope: MutationScope;
  randomSecret: () => string;
}) {
  type Lease = ReturnType<MutationScope['capture']>;
  let state: MutationState = Object.freeze({ phase: 'idle', operation: null }),
    closed = false;
  let intent: {
    operation: AccountOperation;
    key: string;
    lease: Lease;
    abort: AbortController;
    started: number;
    monotonic: number;
  } | null = null;
  const listeners = new Set<() => void>();
  let expiryTimer: ReturnType<typeof setTimeout> | undefined;
  const ttl = 86400000;
  function release(value: NonNullable<typeof intent>) {
    value.key = '';
    if (expiryTimer !== undefined) clearTimeout(expiryTimer);
    expiryTimer = undefined;
  }
  function update(phase: MutationState['phase'], operation: AccountOperation | null) {
    state = Object.freeze({ phase, operation });
    for (const listener of [...listeners]) listener();
  }
  function clear() {
    const old = intent;
    intent = null;
    if (old) release(old);
    old?.abort.abort();
    update('idle', null);
  }
  const detach = options.scope.subscribe(clear);
  function expire() {
    const value = intent;
    if (!value) return;
    const wall = Date.now() - value.started,
      mono = performance.now() - value.monotonic;
    if (
      !Number.isFinite(wall) ||
      !Number.isFinite(mono) ||
      wall < 0 ||
      mono < 0 ||
      wall >= ttl ||
      mono >= ttl
    ) {
      intent = null;
      release(value);
      value.abort.abort();
      update('expired', value.operation);
    }
  }
  const current = (value: NonNullable<typeof intent>) =>
    !closed && intent === value && value.lease.isCurrent() && !value.lease.signal.aborted;
  function terminal(phase: 'confirmed' | 'rejected', value: NonNullable<typeof intent>) {
    if (!current(value)) return;
    intent = null;
    release(value);
    update(phase, value.operation);
  }
  return {
    getSnapshot: () => {
      expire();
      return state;
    },
    subscribe(listener: () => void) {
      if (closed || listeners.size >= 32) throw Error('Intent subscription unavailable');
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    async run<T>(
      operation: AccountOperation,
      transmit: (key: string, signal: AbortSignal) => Promise<Result<T>>,
    ): Promise<Result<T> | RetiredOutcome> {
      expire();
      if (closed || intent || state.phase === 'expired' || !allowed.has(operation))
        return { kind: 'gated', uncertain: !!intent };
      let lease: Lease, key: string;
      try {
        lease = options.scope.capture();
        key = Secret.parse(options.randomSecret());
      } catch {
        return { kind: 'gated', uncertain: false };
      }
      if (!lease.isCurrent() || lease.signal.aborted) return { kind: 'gated', uncertain: false };
      const value = {
        operation,
        key,
        lease,
        abort: new AbortController(),
        started: Date.now(),
        monotonic: performance.now(),
      };
      intent = value;
      expiryTimer = setTimeout(() => {
        if (intent === value) {
          intent = null;
          release(value);
          value.abort.abort();
          update('expired', operation);
        }
      }, ttl);
      update('submitting', operation);
      if (!current(value)) return { kind: 'gated', uncertain: false };
      const abort = () => value.abort.abort();
      lease.signal.addEventListener('abort', abort, { once: true });
      let result: Result<T>;
      try {
        result = await transmit(key, value.abort.signal);
      } catch {
        result = { kind: 'uncertain', reason: 'network' };
      } finally {
        lease.signal.removeEventListener('abort', abort);
      }
      if (!current(value)) return { kind: 'gated', uncertain: true };
      if (
        result.kind === 'success' ||
        result.kind === 'empty' ||
        (result.kind === 'api' && result.failure.error.code === 'OPERATION_ALREADY_COMMITTED')
      )
        terminal('confirmed', value);
      else if (
        result.kind === 'uncertain' ||
        ('uncertain' in result && result.uncertain) ||
        (result.kind === 'api' &&
          ['OPERATION_IN_PROGRESS', 'REPLAY_RESULT_UNAVAILABLE'].includes(
            result.failure.error.code,
          ))
      )
        update('unknown', operation);
      else terminal('rejected', value);
      return result;
    },
    async reconcile(
      read: (
        operation: AccountOperation,
        key: string,
        signal: AbortSignal,
      ) => Promise<Result<MutationReceipt>>,
    ): Promise<MutationState> {
      const value = intent;
      expire();
      if (!value || state.phase !== 'unknown' || !current(value)) return state;
      update('reconciling', value.operation);
      if (!current(value)) return state;
      let result: Result<MutationReceipt>;
      try {
        result = await read(value.operation, value.key, value.abort.signal);
      } catch {
        result = { kind: 'network', reason: 'network', uncertain: false };
      }
      if (!current(value)) return state;
      if (result.kind === 'success') {
        const parsed = MutationReceipt.safeParse(result.data);
        if (
          parsed.success &&
          parsed.data.operation === value.operation &&
          parsed.data.state === 'completed' &&
          parsed.data.originalStatus === (value.operation === 'logoutAllSessions' ? 204 : 200) &&
          parsed.data.expiresAt !== null &&
          Date.parse(parsed.data.expiresAt) > Date.parse(result.meta.serverTime) &&
          (value.operation === 'updateMe'
            ? parsed.data.resourceId === value.lease.identity.ownerId
            : parsed.data.resourceId === null && parsed.data.resourceRevision === null)
        ) {
          terminal('confirmed', value);
          return state;
        }
      }
      // unavailable, failed, malformed or in-progress status is still unknown.
      update('unknown', value.operation);
      return state;
    },
    discard() {
      clear();
    },
    dispose() {
      if (closed) return;
      closed = true;
      detach();
      clear();
      listeners.clear();
    },
    toJSON(): never {
      throw Error('Active mutation controller is not serializable');
    },
  };
}
