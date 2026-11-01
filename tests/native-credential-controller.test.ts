import { expect, test, vi } from 'vitest';
import { randomBytes, randomUUID } from 'node:crypto';
import { NativeSession, type Meta } from '@price-tracker/contracts';
import type { Result } from '@price-tracker/api-client';
import {
  createNativeCredentialController,
  type NativeAuthPorts,
} from '../apps/mobile/src/features/auth/controller.js';
import {
  decodeEnvelope,
  encodeEnvelope,
  type InstallationMarker,
} from '../apps/mobile/src/features/auth/envelope.js';
import { attachNativeAuthLifecycle } from '../apps/mobile/src/features/auth/lifecycle.js';

const anchor = Date.parse('2026-10-29T00:00:00.000Z'),
  a = '123e4567-e89b-42d3-a456-426614174001',
  b = '123e4567-e89b-42d3-a456-426614174002',
  family = '123e4567-e89b-42d3-a456-426614174003';
const secret = () => randomBytes(32).toString('base64url');
const iso = (offset: number) => new Date(anchor + offset).toISOString();
function session(owner = a, rotation = '1', renewal = secret()): NativeSession {
  return NativeSession.parse({
    user: {
      id: owner,
      revision: '1',
      email: 'synthetic@example.invalid',
      emailVerified: true,
      displayName: null,
      status: 'active',
      createdAt: iso(-1000),
    },
    session: {
      id: family,
      revision: '1',
      transport: 'native',
      state: 'active',
      clientLabel: null,
      issuedAt: iso(0),
      lastUsedAt: iso(0),
      absoluteExpiresAt: iso(30 * 86400000),
      idleExpiresAt: iso(7 * 86400000),
      current: true,
      revokedAt: null,
    },
    accessSecret: secret(),
    renewalSecret: renewal,
    accessExpiresAt: iso(900000),
    rotationVersion: rotation,
  });
}
const meta = (): Meta => ({
  requestId: randomUUID(),
  serverTime: iso(0),
  apiVersion: 'v1',
  replayed: false,
});
const success = (data: NativeSession): Result<NativeSession> => ({
  kind: 'success',
  data,
  meta: meta(),
});
function deferred<T>() {
  let resolve!: (value: T) => void, reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((ok, bad) => {
    resolve = ok;
    reject = bad;
  });
  return { promise, resolve, reject };
}
async function until(predicate: () => boolean) {
  for (let i = 0; i < 100; i++) {
    if (predicate()) return;
    await Promise.resolve();
  }
  throw Error('Expected transition was not reached');
}
function fixture() {
  let stored: string | null = null,
    journal: InstallationMarker | null = null,
    wall = anchor,
    mono = 100,
    epoch: string | null = 'injected-trusted-boot-1';
  const issued = session();
  const ports: NativeAuthPorts = {
    namespace: 'local.pricetracker.foundation.development',
    origin: 'https://api.price-tracker.invalid',
    vault: {
      read: vi.fn(async () => stored),
      write: vi.fn(async (value) => {
        stored = value;
      }),
      remove: vi.fn(async () => {
        stored = null;
      }),
    },
    journal: {
      read: vi.fn(async () => structuredClone(journal)),
      write: vi.fn(async (value) => {
        journal = structuredClone(value);
      }),
    },
    clock: { wall: () => wall, monotonic: () => mono, epoch: () => epoch },
    randomSecret: vi.fn(async () => secret()),
    randomId: vi.fn(async () => randomUUID()),
    login: vi.fn(async () => success(issued)),
    renew: vi.fn(async () => success(session(a, '2'))),
    revokeIssued: vi.fn(async () => {}),
    schedule: vi.fn(() => vi.fn()),
    clearPrivate: vi.fn(),
  };
  return {
    ports,
    issued,
    controller: () => createNativeCredentialController(ports),
    get stored() {
      return stored;
    },
    set stored(value: string | null) {
      stored = value;
    },
    get journal() {
      return journal;
    },
    set journal(value: InstallationMarker | null) {
      journal = value;
    },
    advance(ms: number) {
      wall += ms;
      mono += ms;
    },
    rollback() {
      wall -= 1;
    },
    setEpoch(value: string | null) {
      epoch = value;
    },
  };
}

test('native online/offline logout clears private state and vault before a single captured-family attempt', async () => {
  for (const acknowledged of [true, false]) {
    const f = fixture(),
      c = f.controller();
    await c.login({
      email: 'synthetic@example.invalid',
      password: 'Synthetic example password 729!',
    });
    expect(c.state).toBe('signed-in');
    const old = c.generation;
    f.ports.logout = vi.fn(async (access: string): Promise<Result<never>> => {
      expect(access).toBe(f.issued.accessSecret);
      expect(c.access(a, old)).toBeNull();
      expect(f.stored).toBeNull();
      return acknowledged ? { kind: 'empty' } : { kind: 'uncertain', reason: 'network' };
    });
    const result = await c.logout();
    expect(result).toMatchObject({
      localCleared: true,
      serverRevocationConfirmed: acknowledged,
      current: true,
    });
    expect(c.state).toBe('sign-in');
    expect(f.ports.logout).toHaveBeenCalledTimes(1);
    expect(f.journal?.intent).toBeNull();
    expect(f.stored).toBeNull();
  }
});
test('native late logout response cannot delete a newly installed credential generation', async () => {
  const f = fixture(),
    c = f.controller(),
    delayed = deferred<Result<never>>();
  await c.login({
    email: 'synthetic@example.invalid',
    password: 'Synthetic example password 729!',
  });
  const logout = vi.fn(() => delayed.promise);
  f.ports.logout = logout;
  const old = c.logout();
  await until(() => logout.mock.calls.length === 1);
  await c.login({
    email: 'synthetic@example.invalid',
    password: 'Synthetic example password 729!',
  });
  const installed = f.stored,
    generation = c.generation;
  delayed.resolve({ kind: 'empty' });
  expect(await old).toMatchObject({ current: false });
  expect(f.stored).toBe(installed);
  expect(c.access(a, generation)).toBe(f.issued.accessSecret);
});
test('native failed erasure retains durable nonsecret logout intent and refuses reuse after reconstruction', async () => {
  const f = fixture(),
    c = f.controller();
  await c.login({
    email: 'synthetic@example.invalid',
    password: 'Synthetic example password 729!',
  });
  vi.mocked(f.ports.vault.remove).mockRejectedValue(Error('Owned storage refusal'));
  const result = await c.logout();
  expect(result.localCleared).toBe(false);
  expect(result.serverRevocationConfirmed).toBe(false);
  expect(f.journal?.intent?.kind).toBe('logout');
  expect(c.state).toBe('retry');
  const rebuilt = f.controller();
  await rebuilt.resume();
  expect(rebuilt.state).not.toBe('signed-in');
});
const login = { email: 'synthetic@example.invalid', password: 'Synthetic-only-password' };

test('construction is inert; fresh installation clears surviving credentials before creating marker', async () => {
  const f = fixture();
  f.stored = 'surviving-old-keychain-data';
  const c = f.controller();
  expect(f.ports.vault.read).not.toHaveBeenCalled();
  expect(f.ports.login).not.toHaveBeenCalled();
  await c.resume();
  expect(c.state).toBe('sign-in');
  expect(f.stored).toBeNull();
  expect(f.journal?.installation).toBeTruthy();
  expect(f.ports.vault.remove).toHaveBeenCalledBefore(vi.mocked(f.ports.journal.write));
});

test('read unavailability is not a fresh install; clearing failure cannot create a marker', async () => {
  const f = fixture(),
    c = f.controller();
  vi.mocked(f.ports.journal.read).mockRejectedValueOnce(Error('unavailable'));
  await c.resume();
  expect(c.state).toBe('retry');
  expect(f.ports.vault.remove).not.toHaveBeenCalled();
  vi.mocked(f.ports.vault.remove).mockRejectedValueOnce(Error('locked'));
  await c.resume();
  expect(f.journal).toBeNull();
  expect(f.ports.renew).not.toHaveBeenCalled();
});

test('login persists only bounded minimal renewal metadata before memory access; bootstrap is online', async () => {
  const f = fixture(),
    c = f.controller();
  await c.login(login);
  expect(c.state).toBe('signed-in');
  expect(c.access(a, c.generation)).toBe(f.issued.accessSecret);
  const value = decodeEnvelope(f.stored ?? '');
  expect(value.renewal).toBe(f.issued.renewalSecret);
  expect((f.stored ?? '').length).toBeLessThanOrEqual(1024);
  for (const forbidden of [f.issued.accessSecret, login.password, login.email, 'accessSecret'])
    expect(f.stored).not.toContain(forbidden);
  const cold = f.controller();
  expect(cold.access(a, cold.generation)).toBeNull();
  expect(cold.state).toBe('gated');
  await cold.resume();
  expect(f.ports.renew).toHaveBeenCalledTimes(1);
  expect(cold.state).toBe('signed-in');
});

test('unconfirmed login persistence never exposes access and cleanup targets captured new family', async () => {
  const f = fixture(),
    c = f.controller();
  vi.mocked(f.ports.vault.write).mockRejectedValueOnce(Error('native-write-failed'));
  await c.login(login);
  expect(c.state).toBe('retry');
  expect(c.access(a, c.generation)).toBeNull();
  expect(f.ports.revokeIssued).toHaveBeenCalledExactlyOnceWith(f.issued.accessSecret, family);
});

test('mutation acknowledgement without readback is insufficient', async () => {
  const f = fixture(),
    c = f.controller();
  vi.mocked(f.ports.vault.write).mockResolvedValueOnce(undefined);
  await c.login(login);
  expect(c.state).toBe('retry');
  expect(c.access(a, c.generation)).toBeNull();
  expect(f.ports.revokeIssued).toHaveBeenCalledTimes(1);
});

test('pending operation is durably readable before transmission; one request per generation', async () => {
  const f = fixture(),
    c = f.controller();
  await c.login(login);
  const reply = deferred<Result<NativeSession>>();
  vi.mocked(f.ports.renew).mockImplementationOnce(async (input) => {
    const stored = decodeEnvelope(f.stored ?? '');
    expect(stored.recovery?.phase).toBe('pending');
    expect(stored.recovery?.operationId).toBe(input.operationId);
    expect(stored.renewal).toBe(input.renewalSecret);
    return reply.promise;
  });
  const attempt = c.resume();
  await until(() => vi.mocked(f.ports.renew).mock.calls.length === 1);
  await c.retry();
  expect(f.ports.renew).toHaveBeenCalledTimes(1);
  reply.resolve(success(session(a, '2')));
  await attempt;
  expect(c.state).toBe('signed-in');
  expect(decodeEnvelope(f.stored ?? '').recovery?.phase).toBe('committed');
});

test('network uncertainty preserves old secret and original operation across injected restart', async () => {
  const f = fixture(),
    c = f.controller();
  await c.login(login);
  vi.mocked(f.ports.renew).mockResolvedValueOnce({ kind: 'uncertain', reason: 'network' });
  await c.resume();
  const pending = decodeEnvelope(f.stored ?? '');
  expect(pending.renewal).toBe(f.issued.renewalSecret);
  expect(c.state).toBe('retry');
  f.advance(59999);
  await f.controller().resume();
  expect(vi.mocked(f.ports.renew).mock.calls[1]?.[0]).toEqual({
    renewalSecret: pending.renewal,
    operationId: pending.recovery?.operationId,
  });
});

test.each(['cutoff', 'rollback', 'epoch', 'unknown-epoch'])(
  'pending replay refuses conservative timing failure: %s without erasure or transmission',
  async (kind) => {
    const f = fixture(),
      c = f.controller();
    await c.login(login);
    vi.mocked(f.ports.renew).mockResolvedValueOnce({ kind: 'uncertain', reason: 'network' });
    await c.resume();
    const before = f.stored;
    if (kind === 'cutoff') f.advance(60000);
    if (kind === 'rollback') f.rollback();
    if (kind === 'epoch') f.setEpoch('different-boot');
    if (kind === 'unknown-epoch') f.setEpoch(null);
    const cold = f.controller();
    await cold.resume();
    expect(cold.state).toBe('sign-in');
    expect(f.ports.renew).toHaveBeenCalledTimes(1);
    expect(f.stored).toBe(before);
  },
);

test('persisted replacement retains original operation for crash before memory installation', async () => {
  const f = fixture(),
    c = f.controller();
  await c.login(login);
  const replacement = session(a, '2');
  vi.mocked(f.ports.renew).mockResolvedValue(success(replacement));
  await c.resume();
  const committed = decodeEnvelope(f.stored ?? '');
  const cold = f.controller();
  expect(cold.state).toBe('gated');
  await cold.resume();
  expect(cold.state).toBe('signed-in');
  expect(vi.mocked(f.ports.renew).mock.calls[1]?.[0]).toEqual({
    renewalSecret: replacement.renewalSecret,
    operationId: committed.recovery?.operationId,
  });
  expect(decodeEnvelope(f.stored ?? '').rotation).toBe('2');
});

test('injected interruption immediately after replacement write recovers without installing old memory', async () => {
  const f = fixture(),
    c = f.controller();
  await c.login(login);
  const replacement = session(a, '2');
  vi.mocked(f.ports.renew).mockResolvedValue(success(replacement));
  vi.mocked(f.ports.vault.write).mockImplementation(async (encoded) => {
    f.stored = encoded;
    if (decodeEnvelope(encoded).recovery?.phase === 'committed') c.suspend();
  });
  await c.resume();
  expect(c.state).toBe('gated');
  expect(c.access(a, c.generation)).toBeNull();
  const operation = decodeEnvelope(f.stored ?? '').recovery?.operationId;
  vi.mocked(f.ports.vault.write).mockImplementation(async (encoded) => {
    f.stored = encoded;
  });
  const cold = f.controller();
  await cold.resume();
  expect(cold.state).toBe('signed-in');
  expect(vi.mocked(f.ports.renew).mock.calls[1]?.[0]).toEqual({
    operationId: operation,
    renewalSecret: replacement.renewalSecret,
  });
});

test('expired committed recovery starts a new operation using the confirmed replacement', async () => {
  const f = fixture(),
    c = f.controller();
  await c.login(login);
  await c.resume();
  const committed = decodeEnvelope(f.stored ?? '');
  f.advance(60001);
  vi.mocked(f.ports.renew).mockResolvedValueOnce(success(session(a, '3')));
  await c.resume();
  const input = vi.mocked(f.ports.renew).mock.calls[1]?.[0];
  expect(input?.renewalSecret).toBe(committed.renewal);
  expect(input?.operationId).not.toBe(committed.recovery?.operationId);
  expect(c.state).toBe('signed-in');
});

test('write committed then rejected preserves recoverable rotation and does not expose access', async () => {
  const f = fixture(),
    c = f.controller();
  await c.login(login);
  const originalWrite = f.ports.vault.write;
  vi.mocked(f.ports.vault.write).mockImplementationOnce(async (value) => {
    f.stored = value;
    throw Error('acknowledgement lost');
  });
  await c.resume();
  expect(f.ports.renew).not.toHaveBeenCalled();
  expect(c.state).toBe('retry');
  expect(decodeEnvelope(f.stored ?? '').recovery?.phase).toBe('pending');
  // Restore normal implementation without bypassing serialized readback.
  vi.mocked(originalWrite).mockImplementation(async (value) => {
    f.stored = value;
  });
  await c.retry();
  expect(c.state).toBe('signed-in');
});

test('replacement persistence failure preserves pending replay rather than revoking existing family', async () => {
  const f = fixture(),
    c = f.controller();
  await c.login(login);
  const replacement = session(a, '2');
  vi.mocked(f.ports.renew).mockImplementationOnce(async () => {
    vi.mocked(f.ports.vault.write).mockRejectedValueOnce(Error('replacement locked'));
    return success(replacement);
  });
  await c.resume();
  expect(c.state).toBe('retry');
  expect(decodeEnvelope(f.stored ?? '').recovery?.phase).toBe('pending');
  expect(f.ports.revokeIssued).not.toHaveBeenCalled();
  vi.mocked(f.ports.renew).mockResolvedValueOnce(success(replacement));
  await c.retry();
  expect(c.state).toBe('signed-in');
});

test.each(['owner', 'family', 'rotation', 'absolute'])(
  'a replacement cannot change bound %s',
  async (field) => {
    const f = fixture(),
      c = f.controller();
    await c.login(login);
    const altered = session();
    if (field === 'owner') altered.user.id = b;
    if (field === 'family') altered.session.id = randomUUID();
    if (field === 'rotation') altered.rotationVersion = '7';
    if (field === 'absolute') altered.session.absoluteExpiresAt = iso(31 * 86400000);
    vi.mocked(f.ports.renew).mockResolvedValueOnce(success(altered));
    await c.resume();
    expect(c.state).toBe('retry');
    expect(decodeEnvelope(f.stored ?? '').renewal).toBe(f.issued.renewalSecret);
  },
);

test('delayed A write remains serialized after invalidation; B installs only after A settles', async () => {
  const f = fixture(),
    c = f.controller();
  await c.resume();
  const hold = deferred<void>();
  vi.mocked(f.ports.vault.write).mockImplementationOnce(async (value) => {
    await hold.promise;
    f.stored = value;
  });
  const old = c.login(login);
  await until(() => vi.mocked(f.ports.vault.write).mock.calls.length === 1);
  const next = session(b);
  vi.mocked(f.ports.login).mockResolvedValueOnce(success(next));
  const newer = c.login(login);
  await Promise.resolve();
  expect(f.ports.login).toHaveBeenCalledTimes(1);
  expect(c.access(a, c.generation)).toBeNull();
  hold.resolve();
  await Promise.all([old, newer]);
  expect(c.state).toBe('signed-in');
  expect(decodeEnvelope(f.stored ?? '').owner).toBe(b);
  expect(f.ports.revokeIssued).toHaveBeenCalledExactlyOnceWith(f.issued.accessSecret, family);
  expect(c.access(b, c.generation)).toBe(next.accessSecret);
});

test.each([b, a])(
  'delayed local deletion cannot erase a newer owner/generation (%s)',
  async (owner) => {
    const f = fixture(),
      c = f.controller();
    await c.login(login);
    const hold = deferred<void>();
    vi.mocked(f.ports.vault.remove).mockImplementationOnce(async () => {
      await hold.promise;
      f.stored = null;
    });
    const old = c.clearLocal();
    await until(() => f.journal?.intent?.kind === 'logout');
    const next = session(owner);
    vi.mocked(f.ports.login).mockResolvedValueOnce(success(next));
    const newer = c.login(login);
    hold.resolve();
    await Promise.all([old, newer]);
    expect(decodeEnvelope(f.stored ?? '').owner).toBe(owner);
    expect(c.access(owner, c.generation)).toBe(next.accessSecret);
  },
);

test('durable logout intent gates next bootstrap after deletion fails; failed intent is not durable logout', async () => {
  const f = fixture(),
    c = f.controller();
  await c.login(login);
  vi.mocked(f.ports.vault.remove).mockRejectedValueOnce(Error('locked'));
  await c.clearLocal();
  expect(c.state).toBe('retry');
  expect(f.journal?.intent?.kind).toBe('logout');
  const cold = f.controller();
  await cold.resume();
  expect(cold.state).toBe('sign-in');
  expect(f.stored).toBeNull();
  expect(f.ports.renew).not.toHaveBeenCalled();
  await c.login(login);
  vi.mocked(f.ports.journal.write).mockRejectedValueOnce(Error('journal locked'));
  const before = f.stored;
  await c.clearLocal();
  expect(c.state).toBe('retry');
  expect(f.stored).toBe(before);
});

test('malformed, oversized, wrong environment and unsupported records cannot trigger network', async () => {
  const f = fixture(),
    c = f.controller();
  await c.login(login);
  const valid = decodeEnvelope(f.stored ?? '');
  for (const bad of [
    '{',
    'a'.repeat(1025),
    JSON.stringify({ ...valid, version: 2 }),
    JSON.stringify({ ...valid, namespace: 'another.environment' }),
    JSON.stringify({ ...valid, accessSecret: secret() }),
    JSON.stringify({ ...valid, installation: randomUUID() }),
  ]) {
    f.stored = bad;
    await c.resume();
    expect(c.state).toBe('retry');
    expect(f.stored).toBe(bad);
  }
  expect(f.ports.renew).not.toHaveBeenCalled();
  expect(() => encodeEnvelope({ ...valid, origin: '£' })).toThrow();
});

test('lifecycle masking and expired access reject old callbacks without deleting renewal', async () => {
  const f = fixture(),
    c = f.controller();
  await c.login(login);
  const generation = c.generation,
    before = f.stored;
  c.suspend();
  expect(c.access(a, generation)).toBeNull();
  expect(f.stored).toBe(before);
  await c.resume();
  expect(c.state).toBe('signed-in');
  f.advance(900001);
  expect(c.state).toBe('gated');
  expect(c.access(a, c.generation)).toBeNull();
  expect(f.stored).not.toBeNull();
});

test('access deadline timer gates immediately and a retired timer cannot mask a newer generation', async () => {
  const f = fixture(),
    c = f.controller();
  await c.login(login);
  const oldTimer = vi.mocked(f.ports.schedule).mock.calls[0]?.[1];
  expect(vi.mocked(f.ports.schedule).mock.calls[0]?.[0]).toBe(900000);
  const next = session(b);
  vi.mocked(f.ports.login).mockResolvedValueOnce(success(next));
  await c.login(login);
  oldTimer?.();
  expect(c.state).toBe('signed-in');
  expect(c.access(b, c.generation)).toBe(next.accessSecret);
  const currentTimer = vi.mocked(f.ports.schedule).mock.calls.at(-1)?.[1];
  f.advance(900000);
  currentTimer?.();
  expect(c.state).toBe('gated');
  expect(c.access(b, c.generation)).toBeNull();
  expect(f.stored).not.toBeNull();
});

test('a recreated coordinator shares the vault queue and retires the previous in-process generation', async () => {
  const f = fixture(),
    old = f.controller();
  await old.login(login);
  const generation = old.generation,
    hold = deferred<void>();
  vi.mocked(f.ports.vault.remove).mockImplementationOnce(async () => {
    await hold.promise;
    f.stored = null;
  });
  const clearing = old.clearLocal();
  await until(() => f.journal?.intent?.kind === 'logout');
  const current = f.controller(),
    newer = session(b);
  vi.mocked(f.ports.login).mockResolvedValueOnce(success(newer));
  const replacing = current.login(login);
  expect(old.access(a, generation)).toBeNull();
  hold.resolve();
  await Promise.all([clearing, replacing]);
  expect(old.state).toBe('gated');
  expect(current.state).toBe('signed-in');
  expect(decodeEnvelope(f.stored ?? '').owner).toBe(b);
});

test('delayed login response cleans only its own new family and never removes a newer login', async () => {
  const f = fixture(),
    c = f.controller(),
    first = deferred<Result<NativeSession>>();
  vi.mocked(f.ports.login).mockReturnValueOnce(first.promise);
  const old = c.login(login);
  await until(() => vi.mocked(f.ports.login).mock.calls.length === 1);
  const newer = session(b);
  vi.mocked(f.ports.login).mockResolvedValueOnce(success(newer));
  await c.login(login);
  first.resolve(success(f.issued));
  await old;
  expect(c.access(b, c.generation)).toBe(newer.accessSecret);
  expect(decodeEnvelope(f.stored ?? '').owner).toBe(b);
  expect(f.ports.revokeIssued).toHaveBeenCalledExactlyOnceWith(f.issued.accessSecret, family);
});

test('a foreign/incomplete login replacement marker cannot restore the old envelope', async () => {
  const f = fixture(),
    c = f.controller();
  await c.login(login);
  const marker = f.journal;
  if (!marker) throw Error('Missing expected marker');
  f.journal = { ...marker, intent: { id: randomUUID(), kind: 'replace' } };
  const before = f.stored;
  await c.resume();
  expect(c.state).toBe('retry');
  expect(f.ports.renew).not.toHaveBeenCalled();
  expect(f.stored).toBe(before);
});

test('lifecycle hooks mask on background/blur, revalidate foreground, and detach late events', async () => {
  const listeners = new Map<string, (state?: string) => void>();
  let current = 'active';
  const first = deferred<void>(),
    suspend = vi.fn(),
    resume = vi.fn(async () => {});
  resume.mockReturnValueOnce(first.promise);
  const dispose = attachNativeAuthLifecycle(
    { suspend, resume },
    {
      current: () => current,
      subscribe(event, listener) {
        listeners.set(event, listener);
        return () => listeners.delete(event);
      },
    },
  );
  expect(resume).toHaveBeenCalledTimes(1);
  listeners.get('blur')?.();
  listeners.get('focus')?.();
  expect(resume).toHaveBeenCalledTimes(2);
  const before = suspend.mock.calls.length;
  first.reject(Error('late retired resume'));
  await Promise.resolve();
  expect(suspend).toHaveBeenCalledTimes(before);
  current = 'background';
  listeners.get('change')?.(current);
  listeners.get('focus')?.();
  expect(resume).toHaveBeenCalledTimes(2);
  current = 'active';
  listeners.get('change')?.(current);
  expect(resume).toHaveBeenCalledTimes(3);
  const late = listeners.get('change');
  dispose();
  late?.('active');
  expect(listeners.size).toBe(0);
  expect(resume).toHaveBeenCalledTimes(3);
});
