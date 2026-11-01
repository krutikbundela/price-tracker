import {
  NativeSession,
  type LoginInput,
  type NativeRenewInput,
  type Meta,
  Secret,
  Id,
} from '@price-tracker/contracts';
import {
  credentialDeadline,
  deadlineRemaining,
  sampleClock,
  type AuthClock,
  type Deadline,
  type Result,
} from '@price-tracker/api-client';
import {
  decodeEnvelope,
  encodeEnvelope,
  InstallationMarker,
  type RenewalEnvelope,
} from './envelope.ts';

export interface CredentialVault {
  read(): Promise<string | null>;
  write(value: string): Promise<void>;
  remove(): Promise<void>;
}
// Required native integration: non-restored, app-private, removed on uninstall.
// AsyncStorage cannot assert these lifecycle properties. No default is supplied.
export interface InstallationJournal {
  read(): Promise<unknown>;
  write(value: InstallationMarker): Promise<void>;
}
export interface NativeAuthPorts {
  namespace: string;
  origin: string;
  vault: CredentialVault;
  journal: InstallationJournal;
  clock: AuthClock & { epoch(): string | null };
  randomSecret(): Promise<string>;
  randomId(): Promise<string>;
  login(input: LoginInput): Promise<Result<NativeSession>>;
  renew(input: NativeRenewInput): Promise<Result<NativeSession>>;
  revokeIssued(access: string, family: string): Promise<void>;
  logout?(access: string): Promise<Result<never>>;
  schedule(delayMs: number, callback: () => void): () => void;
  clearPrivate(): void;
}
export type NativeAuthState = 'gated' | 'storage-pending' | 'retry' | 'sign-in' | 'signed-in';
class StaleGeneration extends Error {}
class ReauthenticationRequired extends Error {}
interface VaultQueue {
  tail: Promise<unknown>;
  generation: number;
  retire: (() => void) | null;
}
const vaultQueues = new WeakMap<CredentialVault, VaultQueue>();
export function createNativeCredentialController(ports: NativeAuthPorts) {
  if (!/^[a-zA-Z0-9.-]{1,128}$/.test(ports.namespace)) throw Error('Invalid namespace');
  const origin = new URL(ports.origin);
  if (origin.protocol !== 'https:' || origin.origin !== ports.origin || origin.port)
    throw Error('Fixed HTTPS origin required');
  const queue = vaultQueues.get(ports.vault) ?? {
    tail: Promise.resolve(),
    generation: 0,
    retire: null,
  };
  vaultQueues.set(ports.vault, queue);
  let generation = -1,
    storageGeneration: number | null = null,
    state: NativeAuthState = 'gated',
    busy: number | null = null,
    cancelDeadline: (() => void) | null = null,
    access: { secret: string; owner: string; family: string; deadline: Deadline } | null = null;
  const retire = () => gate();

  function gate(next: NativeAuthState = 'gated') {
    cancelDeadline?.();
    cancelDeadline = null;
    access = null;
    state = next;
    ports.clearPrivate();
  }
  function check(expected: number) {
    if (!current(expected)) throw new StaleGeneration();
  }
  function current(expected: number) {
    return expected === generation && expected === queue.generation;
  }
  function fence() {
    if (queue.retire !== retire) queue.retire?.();
    generation = ++queue.generation;
    queue.retire = retire;
    busy = null;
    gate();
    return generation;
  }
  function accessValid() {
    try {
      return access !== null && deadlineRemaining(ports.clock, access.deadline) > 0;
    } catch {
      return false;
    }
  }
  // Never race a native write against a timeout and release the lock early.
  // Even an invalidated write must settle before another owner can install.
  function serial<T>(expected: number, work: () => Promise<T>): Promise<T> {
    const result = queue.tail.then(async () => {
      check(expected);
      state = 'storage-pending';
      storageGeneration = expected;
      try {
        const value = await work();
        check(expected);
        return value;
      } finally {
        storageGeneration = null;
      }
    });
    queue.tail = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  }
  async function io<T>(operation: () => Promise<T>): Promise<T> {
    const expected = storageGeneration;
    if (expected === null) throw Error('Storage operation outside coordinator');
    check(expected);
    const value = await operation();
    check(expected);
    return value;
  }
  async function marker(): Promise<InstallationMarker> {
    const raw = await io(() => ports.journal.read());
    if (raw !== null) return InstallationMarker.parse(raw);
    await io(() => ports.vault.remove());
    if ((await io(() => ports.vault.read())) !== null)
      throw Error('Credential removal unconfirmed');
    const fresh: InstallationMarker = {
      version: 1,
      installation: Id.parse(await io(() => ports.randomId())),
      intent: null,
    };
    await saveMarker(fresh);
    return fresh;
  }
  async function saveMarker(value: InstallationMarker) {
    await io(() => ports.journal.write(value));
    const actual = InstallationMarker.parse(await io(() => ports.journal.read()));
    if (JSON.stringify(actual) !== JSON.stringify(value)) throw Error('Marker write unconfirmed');
  }
  async function save(value: RenewalEnvelope) {
    const encoded = encodeEnvelope(value);
    await io(() => ports.vault.write(encoded));
    if ((await io(() => ports.vault.read())) !== encoded)
      throw Error('Credential write unconfirmed');
  }
  async function clearVault() {
    await io(() => ports.vault.remove());
    if ((await io(() => ports.vault.read())) !== null)
      throw Error('Credential removal unconfirmed');
  }
  function bound(value: RenewalEnvelope, installation: InstallationMarker) {
    if (
      value.namespace !== ports.namespace ||
      value.origin !== ports.origin ||
      value.installation !== installation.installation
    )
      throw Error('Credential scope mismatch');
  }
  function recoverable(recovery: NonNullable<RenewalEnvelope['recovery']>) {
    const now = sampleClock(ports.clock),
      epoch = ports.clock.epoch();
    return (
      epoch !== null &&
      epoch === recovery.epoch &&
      now.wall >= recovery.wall &&
      now.mono >= recovery.mono &&
      Math.max(now.wall - recovery.wall, now.mono - recovery.mono) < 60000
    );
  }
  async function abandonIssued(value: NativeSession) {
    // Captured newly issued family only; never consult mutable global access.
    try {
      await ports.revokeIssued(value.accessSecret, value.session.id);
    } catch {
      // Best effort, no retry and no claim of remote revocation.
    }
  }
  function installMemory(
    value: NativeSession,
    meta: Meta,
    started: ReturnType<typeof sampleClock>,
  ) {
    const deadline = credentialDeadline(
      ports.clock,
      started,
      meta,
      [value.accessExpiresAt, value.session.idleExpiresAt, value.session.absoluteExpiresAt],
      900000,
    );
    if (!deadline) throw Error('Untrusted access deadline');
    access = {
      secret: value.accessSecret,
      owner: value.user.id,
      family: value.session.id,
      deadline,
    };
    state = 'signed-in';
    const expected = generation;
    function expire() {
      if (!current(expected)) return;
      if (!accessValid()) gate();
      else if (access)
        cancelDeadline = ports.schedule(deadlineRemaining(ports.clock, access.deadline), expire);
    }
    cancelDeadline = ports.schedule(deadlineRemaining(ports.clock, deadline), expire);
  }
  async function renew(expected: number) {
    if (busy === expected) return;
    busy = expected;
    try {
      const pending = await serial(expected, async () => {
        const journal = await marker();
        if (journal.intent?.kind === 'logout') {
          await clearVault();
          await saveMarker({ ...journal, intent: null });
          return null;
        }
        const raw = await io(() => ports.vault.read());
        if (raw === null) return null;
        let value = decodeEnvelope(raw);
        bound(value, journal);
        if (journal.intent && journal.intent.id !== value.intent)
          throw Error('Incomplete credential replacement');
        if (journal.intent) await saveMarker({ ...journal, intent: null });
        if (value.recovery && !recoverable(value.recovery)) {
          if (value.recovery.phase === 'pending')
            throw new ReauthenticationRequired('Recovery timing unavailable');
          // A confirmed replacement survives; the old operation may not be retried.
          value = { ...value, recovery: null };
        }
        if (!value.recovery) {
          const epoch = ports.clock.epoch();
          if (epoch === null) throw Error('Recovery clock unavailable');
          const started = sampleClock(ports.clock);
          value = {
            ...value,
            recovery: {
              phase: 'pending',
              operationId: Secret.parse(await io(() => ports.randomSecret())),
              ...started,
              epoch,
            },
          };
          await save(value);
        }
        return value;
      });
      check(expected);
      if (!pending) {
        gate('sign-in');
        return;
      }
      const recovery = pending.recovery;
      if (!recovery || !recoverable(recovery)) throw Error('Recovery expired');
      const started = sampleClock(ports.clock);
      const result = await ports.renew({
        renewalSecret: pending.renewal,
        operationId: recovery.operationId,
      });
      check(expected);
      if (result.kind !== 'success') {
        // A network failure or benign conflict never erases a possibly valid pair.
        gate(result.kind === 'api' && result.status === 401 ? 'sign-in' : 'retry');
        return;
      }
      const value = NativeSession.parse(result.data);
      const same = recovery.phase === 'committed';
      if (
        value.user.id !== pending.owner ||
        value.session.id !== pending.family ||
        value.session.absoluteExpiresAt !== pending.absolute ||
        BigInt(value.rotationVersion) !== BigInt(pending.rotation) + (same ? 0n : 1n) ||
        (same && value.renewalSecret !== pending.renewal) ||
        !recoverable(recovery)
      )
        throw Error('Renewal response mismatch');
      await serial(expected, async () => {
        const journal = await marker(),
          raw = await io(() => ports.vault.read());
        if (journal.intent || raw !== encodeEnvelope(pending))
          throw Error('Credential changed during request');
        await save({
          ...pending,
          rotation: value.rotationVersion,
          renewal: value.renewalSecret,
          recovery: { ...recovery, phase: 'committed' },
        });
      });
      check(expected);
      installMemory(value, result.meta, started);
    } catch (error) {
      if (current(expected)) gate(error instanceof ReauthenticationRequired ? 'sign-in' : 'retry');
      // Do not revoke after a rotation storage failure: persisted recovery may
      // still recover this existing family. Fresh login cleanup is separate.
    } finally {
      if (busy === expected) busy = null;
    }
  }
  async function clearLocal() {
    const expected = fence();
    try {
      await serial(expected, async () => {
        const journal = await marker();
        await saveMarker({
          ...journal,
          intent: { id: Id.parse(await io(() => ports.randomId())), kind: 'logout' },
        });
        await clearVault();
        check(expected);
        const current = await marker();
        await saveMarker({ ...current, intent: null });
      });
      check(expected);
      gate('sign-in');
      return { expected, cleared: true };
    } catch {
      if (current(expected)) gate('retry');
      return { expected, cleared: false };
    }
  }
  return {
    get state(): NativeAuthState {
      if (!current(generation)) return 'gated';
      if (access && !accessValid()) gate();
      return state;
    },
    get generation() {
      return generation;
    },
    access(owner: string, expected: number): string | null {
      if (!current(expected) || access?.owner !== owner) return null;
      if (!accessValid()) {
        gate();
        return null;
      }
      return access.secret;
    },
    invalidate: fence,
    // Inactive/background/Android blur immediately mask private state. Resume
    // always goes online; no storage credential grants a private cold scope.
    suspend: fence,
    async resume() {
      await renew(fence());
    },
    async retry() {
      if (!current(generation)) return;
      gate();
      await renew(generation);
    },
    async login(input: LoginInput) {
      const expected = fence();
      busy = expected;
      let issued: NativeSession | null = null;
      try {
        const prepared = await serial(expected, async () => {
          const journal = await marker(),
            intent = { id: Id.parse(await io(() => ports.randomId())), kind: 'replace' as const };
          await saveMarker({ ...journal, intent });
          await clearVault();
          return { ...journal, intent };
        });
        check(expected);
        const started = sampleClock(ports.clock),
          result = await ports.login(input);
        if (result.kind === 'success') issued = NativeSession.parse(result.data);
        check(expected);
        if (result.kind !== 'success' || issued === null) {
          gate('sign-in');
          return;
        }
        const value = issued;
        await serial(expected, async () => {
          const journal = await marker();
          if (journal.intent?.id !== prepared.intent.id) throw Error('Login intent replaced');
          await save({
            version: 1,
            namespace: ports.namespace,
            origin: ports.origin,
            installation: journal.installation,
            intent: prepared.intent.id,
            owner: value.user.id,
            family: value.session.id,
            rotation: value.rotationVersion,
            renewal: value.renewalSecret,
            absolute: value.session.absoluteExpiresAt,
            recovery: null,
          });
          check(expected);
          await saveMarker({ ...journal, intent: null });
        });
        check(expected);
        installMemory(value, result.meta, started);
        issued = null;
      } catch {
        if (current(expected)) gate('retry');
      } finally {
        if (issued) await abandonIssued(issued);
        if (busy === expected) busy = null;
      }
    },
    clearLocal,
    async logout() {
      const captured = access?.secret ?? null;
      // Fence/clear synchronously before storage or network yields. No renewal retry queue.
      const local = await clearLocal();
      let confirmed = false;
      if (captured && ports.logout) {
        try {
          confirmed = (await ports.logout(captured)).kind === 'empty';
        } catch {
          /* Unknown remote outcome remains explicit. */
        }
      }
      return {
        localCleared: local.cleared,
        serverRevocationConfirmed: confirmed,
        current: current(local.expected),
        message: !local.cleared
          ? 'Sign-out storage could not be confirmed. This application remains locked.'
          : confirmed
            ? 'Signed out on this device.'
            : 'Signed out on this device; server revocation was not confirmed.',
      };
    },
  };
}
