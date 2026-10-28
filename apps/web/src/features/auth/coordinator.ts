import { Id, Secret, WebBootstrap, WebSession, type LoginInput } from '@price-tracker/contracts';
import type { Request, Result } from '@price-tracker/api-client';
import { createGenerationController } from '../../scope/generation.js';
import { createPrivateQueryScope, type PrivateQueryScope } from '../../app/query-client.js';
import {
  credentialDeadline,
  deadlineRemaining,
  sampleClock,
  type AuthClock,
  type Deadline,
} from './clock.js';
import type { WebAuthPort } from './transport.js';

export type AuthMode =
  | 'starting'
  | 'signed_out'
  | 'active'
  | 'unavailable'
  | 'review_required'
  | 'ending_session'
  | 'workflow_required'
  | 'invalidated';
export interface AuthState {
  readonly mode: AuthMode;
  readonly ownerId: string | null;
  readonly generation: string | null;
  readonly accessExpiresAt: string | null;
  readonly refreshUnavailable: boolean;
}
export type Gated = { kind: 'gated'; uncertain: boolean };
export interface AuthSignal {
  version: 1;
  type: 'rotation' | 'invalidate';
  eventId: string;
}
export interface AuthBus {
  connect(receive: (value: unknown) => void): () => void;
  publish(type: AuthSignal['type']): void;
}
export interface AuthLock {
  run<T>(signal: AbortSignal, operation: () => Promise<T>): Promise<T>;
}
export interface AuthTimers {
  set(callback: () => void, ms: number): ReturnType<typeof setTimeout>;
  clear(handle: ReturnType<typeof setTimeout>): void;
}
interface Options {
  environment: string;
  port: WebAuthPort;
  clock: AuthClock;
  timers: AuthTimers;
  randomId: () => string;
  randomOperation: () => string;
  /** Supplied by the owning logout controller; unknown must remain closed. */
  pendingLogout: () => boolean;
  maskPrivate: () => void;
  bus?: AuthBus;
  lock?: AuthLock;
}
const isSuccess = <T>(value: Result<T>): value is Extract<Result<T>, { kind: 'success' }> =>
  value.kind === 'success';
const gated = (uncertain = false): Gated => ({ kind: 'gated', uncertain });
function linkedSignal(signals: readonly (AbortSignal | undefined)[]) {
  const controller = new AbortController(),
    cleanups: (() => void)[] = [];
  for (const signal of signals) {
    if (!signal) continue;
    const abort = () => controller.abort();
    if (signal.aborted) abort();
    else {
      signal.addEventListener('abort', abort, { once: true });
      cleanups.push(() => signal.removeEventListener('abort', abort));
    }
  }
  return {
    signal: controller.signal,
    close: () => {
      for (const cleanup of cleanups) cleanup();
    },
  };
}
/** Explicitly started per-tab service. No ambient credentials, I/O, cache or timer at import. */
export class BrowserAuthCoordinator {
  readonly generations = createGenerationController();
  #state: AuthState = Object.freeze({
    mode: 'starting',
    ownerId: null,
    generation: null,
    accessExpiresAt: null,
    refreshUnavailable: false,
  });
  #listeners = new Set<() => void>();
  #scope: PrivateQueryScope | null = null;
  #expected: { owner: string; session: string } | null = null;
  #proof: { csrf: string; revision: string; deadline: Deadline } | null = null;
  #pending: { operation: string; mono: number; wall: number } | null = null;
  #pendingExpiry: ReturnType<typeof setTimeout> | undefined;
  #renewalRequiresSignIn = false;
  #requiredGate: 'review_required' | 'workflow_required' | null = null;
  #renewalCooldown: Deadline | null = null;
  #automaticChecks: number[] = [];
  #epoch = 0;
  #abort = new AbortController();
  #flight: Promise<boolean> | null = null;
  #visible = true;
  #started = false;
  #closed = false;
  #ending = false;
  #expiry: ReturnType<typeof setTimeout> | undefined;
  #schedule: ReturnType<typeof setTimeout> | undefined;
  #coalesce: ReturnType<typeof setTimeout> | undefined;
  #disconnect: (() => void) | null = null;
  #seenSignals = new Set<string>();
  constructor(private readonly options: Options) {}
  getSnapshot = () => this.#state;
  subscribe = (listener: () => void) => {
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  };
  get privateScope(): PrivateQueryScope | null {
    return this.#current() ? this.#scope : null;
  }
  #stateAs(mode: AuthMode, refreshUnavailable = false) {
    this.#state = Object.freeze({
      mode,
      ownerId: mode === 'active' ? (this.#expected?.owner ?? null) : null,
      generation: mode === 'active' ? (this.#scope?.lease.identity.generation ?? null) : null,
      accessExpiresAt: mode === 'active' ? this.#state.accessExpiresAt : null,
      refreshUnavailable,
    });
    for (const listener of [...this.#listeners]) listener();
  }
  #timerClear(name: 'expiry' | 'schedule' | 'coalesce') {
    const handle =
      name === 'expiry' ? this.#expiry : name === 'schedule' ? this.#schedule : this.#coalesce;
    if (handle !== undefined) this.options.timers.clear(handle);
    if (name === 'expiry') this.#expiry = undefined;
    else if (name === 'schedule') this.#schedule = undefined;
    else this.#coalesce = undefined;
  }
  #retire() {
    this.generations.replace(null);
    this.#scope?.retire();
    this.#scope = null;
  }
  #forgetPending() {
    this.#pending = null;
    if (this.#pendingExpiry !== undefined) this.options.timers.clear(this.#pendingExpiry);
    this.#pendingExpiry = undefined;
  }
  #expirePending() {
    this.#forgetPending();
    this.#renewalRequiresSignIn = true;
    this.#renewalCooldown = null;
    this.#supersede();
    this.#proof = null;
    this.#gate('workflow_required', true);
  }
  #supersede() {
    ++this.#epoch;
    this.#abort.abort();
    this.#abort = new AbortController();
    this.#flight = null;
    this.#timerClear('expiry');
    this.#timerClear('schedule');
    this.#timerClear('coalesce');
  }
  #gate(mode: AuthMode, retire = false) {
    if (mode === 'review_required' || mode === 'workflow_required') this.#requiredGate = mode;
    this.options.maskPrivate();
    this.#scope?.suspend();
    if (retire) this.#retire();
    this.#stateAs(mode === 'ending_session' ? mode : (this.#requiredGate ?? mode));
  }
  #current() {
    if (
      this.#closed ||
      !this.#visible ||
      this.#ending ||
      this.#state.mode !== 'active' ||
      !this.#scope?.isCurrent() ||
      !this.#proof
    )
      return false;
    try {
      return (
        deadlineRemaining(this.options.clock, this.#proof.deadline) > 0 &&
        !this.options.pendingLogout()
      );
    } catch {
      return false;
    }
  }
  async start(): Promise<boolean> {
    if (this.#closed) return false;
    if (!this.#started) {
      this.#started = true;
      this.#disconnect = this.options.bus?.connect((value) => this.receive(value)) ?? null;
    }
    return this.#automaticVerify();
  }
  async retry(): Promise<boolean> {
    return this.#verify(false);
  }
  async demand(): Promise<boolean> {
    return this.#current() ? true : this.#verify(true);
  }
  #eligible(deliberate = false) {
    if (this.#closed || !this.#visible) return false;
    let pending = true;
    try {
      pending = this.options.pendingLogout();
    } catch {
      /* unknown stays closed */
    }
    if (this.#ending || pending) {
      this.#gate('ending_session', true);
      return false;
    }
    if (!deliberate && this.#requiredGate) {
      this.#gate(this.#requiredGate, true);
      return false;
    }
    if (!deliberate && this.#renewalRequiresSignIn) {
      this.#gate('workflow_required', true);
      return false;
    }
    if (
      !deliberate &&
      (this.#state.mode === 'review_required' || this.#state.mode === 'workflow_required')
    )
      return false;
    return true;
  }
  #verify(demand: boolean, force = false): Promise<boolean> {
    if (!this.#eligible()) return Promise.resolve(false);
    if (this.#state.mode === 'active' && !this.#current()) this.#gate('unavailable');
    if (!force && !demand && this.#flight) return this.#flight;
    if (this.#flight) return this.#flight;
    const epoch = this.#epoch,
      signal = this.#abort.signal;
    const action = async () => {
      if (epoch !== this.#epoch || !this.#eligible()) return false;
      const start = sampleClock(this.options.clock),
        response = await this.options.port.bootstrap(signal);
      if (epoch !== this.#epoch || !this.#eligible()) return false;
      if (!isSuccess(response)) return this.#failed(response);
      const data = WebBootstrap.parse(response.data);
      if (data.mode === 'signed_in') return this.#apply(data, response, start);
      this.#proof = null;
      this.#gate(this.#expected ? 'unavailable' : 'signed_out');
      if (!demand) return false;
      return this.#renew(epoch, signal);
    };
    const flight = Promise.resolve()
      .then(action)
      .catch(() => {
        if (epoch === this.#epoch) this.#failed();
        return false;
      })
      .finally(() => {
        if (this.#flight === flight) this.#flight = null;
        if (epoch === this.#epoch) this.#scheduleVisible();
      });
    this.#flight = flight;
    return flight;
  }
  #failed<T>(result?: Result<T>): false {
    if (result?.kind === 'api' && result.failure.error.code === 'VERIFICATION_REQUIRED') {
      this.#proof = null;
      this.#gate('workflow_required', true);
      return false;
    }
    if (result?.kind === 'api' && result.failure.error.code === 'AUTH_CONTEXT_CHANGED') {
      this.#supersede();
      this.#proof = null;
      this.#forgetPending();
      this.#renewalCooldown = null;
      this.#gate('review_required', true);
      return false;
    }
    if (result?.kind === 'api' && result.status === 401) {
      this.#proof = null;
      this.#forgetPending();
      this.#renewalCooldown = null;
      this.#gate('signed_out', true);
      return false;
    }
    if (
      result &&
      (result.kind === 'network' || (result.kind === 'api' && result.status === 503)) &&
      this.#current()
    )
      this.#stateAs('active', true);
    else this.#gate('unavailable');
    return false;
  }
  #apply(
    data: WebBootstrap | WebSession,
    response: Extract<Result<unknown>, { kind: 'success' }>,
    start: ReturnType<typeof sampleClock>,
  ): boolean {
    const owner = 'user' in data ? data.user.id : data.accountId,
      session = 'session' in data ? data.session.id : data.sessionId;
    if (!owner || !session || !data.accessExpiresAt) return this.#failed();
    if (this.#expected && this.#expected.owner !== owner) {
      this.#supersede();
      this.#proof = null;
      this.#forgetPending();
      this.#renewalCooldown = null;
      this.#gate('review_required', true);
      return false;
    }
    const deadline = credentialDeadline(
      this.options.clock,
      start,
      response.meta,
      [data.accessExpiresAt, data.csrfExpiresAt],
      900000,
    );
    if (!deadline) return this.#failed();
    if (!this.#scope?.isCurrent() || this.#expected?.session !== session) {
      this.#retire();
      this.generations.replace({ ownerId: owner, generation: Id.parse(this.options.randomId()) });
      this.#scope = createPrivateQueryScope(this.options.environment, this.generations.capture());
    }
    this.#expected = { owner, session };
    this.#proof = { csrf: data.csrfToken, revision: data.contextRevision, deadline };
    this.#forgetPending();
    this.#renewalRequiresSignIn = false;
    this.#requiredGate = null;
    this.#renewalCooldown = null;
    this.#state = Object.freeze({ ...this.#state, accessExpiresAt: data.accessExpiresAt });
    this.#stateAs('active');
    this.#timerClear('expiry');
    this.#expiry = this.options.timers.set(
      () => {
        if (!this.#current()) this.#gate('unavailable');
      },
      deadlineRemaining(this.options.clock, deadline),
    );
    return true;
  }
  async #renew(epoch: number, signal: AbortSignal): Promise<boolean> {
    const operation = async () => {
      if (epoch !== this.#epoch || !this.#eligible()) return false;
      // Recheck after lock acquisition: another tab may already have installed cookies.
      const checkStart = sampleClock(this.options.clock),
        check = await this.options.port.bootstrap(signal);
      if (epoch !== this.#epoch || !this.#eligible()) return false;
      if (!isSuccess(check)) return this.#failed(check);
      const bootstrap = WebBootstrap.parse(check.data);
      if (bootstrap.mode === 'signed_in') return this.#apply(bootstrap, check, checkStart);
      const start = sampleClock(this.options.clock),
        proof = credentialDeadline(
          this.options.clock,
          checkStart,
          check.meta,
          [bootstrap.csrfExpiresAt],
          1800000,
        );
      if (!proof) return this.#failed();
      if (this.#renewalCooldown) {
        if (deadlineRemaining(this.options.clock, this.#renewalCooldown) > 0) {
          this.#gate('unavailable');
          return false;
        }
        this.#renewalCooldown = null;
      }
      if (
        this.#pending &&
        (start.mono < this.#pending.mono ||
          start.wall < this.#pending.wall ||
          Math.max(start.mono - this.#pending.mono, start.wall - this.#pending.wall) >= 60000)
      ) {
        this.#expirePending();
        return false;
      }
      if (!this.#pending) {
        this.#pending = {
          operation: Secret.parse(this.options.randomOperation()),
          mono: start.mono,
          wall: start.wall,
        };
        const record = this.#pending,
          remaining = deadlineRemaining(this.options.clock, {
            mono: record.mono,
            wall: record.wall,
            remaining: 60000,
          });
        if (remaining <= 0) {
          this.#expirePending();
          return false;
        }
        this.#pendingExpiry = this.options.timers.set(() => {
          this.#pendingExpiry = undefined;
          if (this.#pending === record) this.#expirePending();
        }, remaining);
      }
      const response = await this.options.port.renew(
        this.#pending.operation,
        bootstrap.csrfToken,
        signal,
      );
      if (epoch !== this.#epoch || !this.#eligible()) return false;
      if (isSuccess(response)) {
        const applied = this.#apply(WebSession.parse(response.data), response, start);
        if (applied) this.#publish('rotation');
        return applied;
      }
      if (
        response.kind === 'api' &&
        ['ROTATION_CONFLICT', 'ROTATION_SETTLING'].includes(response.failure.error.code)
      ) {
        const seconds = response.failure.error.retryAfterSeconds;
        if (
          response.failure.error.code === 'ROTATION_SETTLING' &&
          seconds !== null &&
          Number.isInteger(seconds) &&
          seconds >= 1 &&
          seconds <= 60
        ) {
          const at = sampleClock(this.options.clock);
          this.#renewalCooldown = { ...at, remaining: seconds * 1000 };
        }
        // One bounded read only. Preserve ambient cookies and never invent another op.
        const retryStart = sampleClock(this.options.clock),
          current = await this.options.port.bootstrap(signal);
        if (epoch !== this.#epoch || !this.#eligible()) return false;
        if (isSuccess(current) && current.data.mode === 'signed_in')
          return this.#apply(WebBootstrap.parse(current.data), current, retryStart);
        this.#queueCheck();
        return this.#failed(current);
      }
      if (response.kind === 'api' && response.status === 429) {
        const seconds = response.failure.error.retryAfterSeconds;
        if (seconds !== null && Number.isInteger(seconds) && seconds >= 1 && seconds <= 60) {
          this.#renewalCooldown = { ...sampleClock(this.options.clock), remaining: seconds * 1000 };
        }
      }
      return this.#failed(response);
    };
    return this.options.lock ? this.options.lock.run(signal, operation) : operation();
  }
  async login(input: LoginInput): Promise<Result<WebSession> | Gated> {
    if (!this.#eligible(true)) return gated();
    this.#supersede();
    this.#retire();
    this.#expected = null;
    this.#proof = null;
    this.#forgetPending();
    this.#renewalCooldown = null;
    this.#gate('starting');
    const epoch = this.#epoch,
      signal = this.#abort.signal;
    try {
      const before = await this.options.port.bootstrap(signal);
      if (epoch !== this.#epoch || !this.#eligible(true)) return gated();
      if (!isSuccess(before)) {
        this.#failed(before);
        return gated();
      }
      const proof = WebBootstrap.parse(before.data),
        start = sampleClock(this.options.clock);
      const response = await this.options.port.login(
        input,
        proof.contextRevision,
        proof.csrfToken,
        signal,
      );
      if (epoch !== this.#epoch || !this.#eligible(true)) return gated(true);
      if (isSuccess(response)) {
        if (this.#apply(WebSession.parse(response.data), response, start))
          this.#publish('invalidate');
        else return gated(true);
      } else this.#failed(response);
      return response;
    } catch {
      if (epoch === this.#epoch) this.#failed();
      return gated(true);
    } finally {
      if (epoch === this.#epoch) this.#scheduleVisible();
    }
  }
  async request<T>(input: Request<T>): Promise<Result<T> | Gated> {
    if (input.signal?.aborted) return { kind: 'cancelled', uncertain: false };
    if (!(await this.demand()) || !this.#current() || !this.#scope || !this.#proof) return gated();
    const epoch = this.#epoch,
      scope = this.#scope,
      owner = scope.lease.identity.ownerId;
    const linked = linkedSignal([input.signal, scope.lease.signal, this.#abort.signal]);
    try {
      const dispatch = () =>
        this.options.port.privateRequest(
          { ...input, signal: linked.signal },
          owner,
          this.#proof?.csrf ?? '',
        );
      let result = await dispatch();
      if (epoch !== this.#epoch || !scope.isCurrent() || !this.#visible)
        return gated(input.method !== 'GET');
      if (result.kind === 'api' && result.failure.error.code === 'AUTH_CONTEXT_CHANGED') {
        this.#failed(result);
        return gated(input.method !== 'GET');
      }
      if (result.kind === 'api' && result.status === 401) {
        this.#gate('unavailable');
        if (input.method !== 'GET') return result;
        if (
          !(await this.#verify(true, true)) ||
          epoch !== this.#epoch ||
          !scope.isCurrent() ||
          !this.#current()
        )
          return gated();
        result = await dispatch(); // Only a safe read can reach this one replay.
        if (result.kind === 'api' && result.status === 401) this.#gate('invalidated', true);
      }
      if (result.kind === 'api' && result.failure.error.code === 'AUTH_CONTEXT_CHANGED') {
        this.#failed(result);
        return gated(input.method !== 'GET');
      }
      if (epoch !== this.#epoch || !scope.isCurrent() || !this.#current())
        return gated(input.method !== 'GET');
      return result;
    } finally {
      linked.close();
    }
  }
  /** Future logout controller persists its intent before dispatch and owns acknowledgement. */
  #publish(type: AuthSignal['type']) {
    try {
      this.options.bus?.publish(type);
    } catch {
      /* Coordination is advisory; server/context checks remain authoritative. */
    }
  }
  beginLogout() {
    this.#supersede();
    this.#ending = true;
    this.#proof = null;
    this.#forgetPending();
    this.#renewalCooldown = null;
    this.#expected = null;
    this.#gate('ending_session', true);
    this.#publish('invalidate');
    return this.#epoch;
  }
  completeLogout(epoch: number, confirmed: boolean) {
    if (epoch !== this.#epoch || !confirmed) return;
    this.#ending = false;
    this.#renewalRequiresSignIn = false;
    this.#requiredGate = null;
    this.#stateAs('signed_out');
  }
  async continueAfterAccountChange() {
    if (this.#requiredGate !== 'review_required') return false;
    this.#supersede();
    this.#retire();
    this.#expected = null;
    this.#proof = null;
    this.#forgetPending();
    this.#renewalCooldown = null;
    this.#requiredGate = null;
    this.#stateAs('starting');
    return this.#verify(false);
  }
  setVisible(visible: boolean) {
    if (this.#visible === visible) return;
    this.#visible = visible;
    this.#supersede();
    this.#proof = null;
    this.#gate('unavailable');
    if (visible) this.#queueCheck();
  }
  pageHide() {
    this.#visible = false;
    this.#supersede();
    this.#proof = null;
    this.#gate('invalidated', true);
  }
  pageShow() {
    this.#visible = true;
    this.#supersede();
    this.#proof = null;
    this.#gate('starting', true);
    this.#queueCheck();
  }
  signalVisibleCheck() {
    if (this.#visible) this.#queueCheck();
  }
  receive(value: unknown) {
    if (this.#closed || typeof value !== 'object' || value === null || Array.isArray(value)) return;
    if (
      Object.keys(value).sort().join() !== 'eventId,type,version' ||
      !('version' in value) ||
      value.version !== 1 ||
      !('type' in value) ||
      (value.type !== 'rotation' && value.type !== 'invalidate') ||
      !('eventId' in value) ||
      !Id.safeParse(value.eventId).success ||
      typeof value.eventId !== 'string' ||
      this.#seenSignals.has(value.eventId)
    )
      return;
    this.#seenSignals.add(value.eventId);
    if (this.#seenSignals.size > 128) {
      const first = this.#seenSignals.values().next().value;
      if (first) this.#seenSignals.delete(first);
    }
    this.#supersede();
    this.#proof = null;
    this.#gate('invalidated', true);
    if (this.#visible) this.#queueCheck();
  }
  #queueCheck() {
    if (this.#coalesce !== undefined || this.#closed) return;
    this.#coalesce = this.options.timers.set(() => {
      this.#coalesce = undefined;
      void this.#automaticVerify();
    }, 1000);
  }
  #scheduleVisible() {
    this.#timerClear('schedule');
    if (this.#closed || !this.#visible || this.#ending || this.#state.mode !== 'active') return;
    this.#schedule = this.options.timers.set(() => {
      this.#schedule = undefined;
      void this.#automaticVerify();
    }, 60000);
  }
  #automaticVerify(): Promise<boolean> {
    let now: number;
    try {
      now = this.options.clock.monotonic();
    } catch {
      this.#gate('unavailable');
      return Promise.resolve(false);
    }
    if (!Number.isFinite(now) || this.#automaticChecks.some((at) => at > now)) {
      this.#gate('unavailable');
      return Promise.resolve(false);
    }
    this.#automaticChecks = this.#automaticChecks.filter((at) => at > now - 60000);
    if (this.#automaticChecks.length >= 30) {
      this.#gate('unavailable');
      return Promise.resolve(false);
    }
    this.#automaticChecks.push(now);
    return this.#verify(false);
  }
  close() {
    if (this.#closed) return;
    this.#closed = true;
    this.#supersede();
    this.#proof = null;
    this.#forgetPending();
    this.#expected = null;
    this.#requiredGate = null;
    this.#disconnect?.();
    this.#disconnect = null;
    this.#gate('invalidated', true);
    this.#listeners.clear();
  }
  toJSON(): never {
    throw Error('Auth coordinator requires an explicit safe snapshot');
  }
}
