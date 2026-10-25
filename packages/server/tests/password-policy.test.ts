import { test, expect, vi } from 'vitest';
import { hash, verify, argon2id } from 'argon2';
import { randomBytes } from 'node:crypto';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, relative, isAbsolute } from 'node:path';
import assert from 'node:assert/strict';
import { canonicalEmail, normalizePassword } from '../src/modules/auth/identity.js';
import { PasswordBlocklist, PasswordService } from '../src/modules/auth/passwords.js';
import { HashAdmission } from '../src/modules/auth/hash-admission.js';

const corpusFile = resolve('packages/server/resources/password-blocklist/seclists-10k.txt');
test('ASCII identity uses complete case normalization and preserves tags, dots and valid IDNA labels', () => {
  expect(canonicalEmail(" \tA+B.O'Neil@EXAMPLE.invalid\r\n")).toEqual({
    address: "A+B.O'Neil@EXAMPLE.invalid",
    canonical: "a+b.o'neil@example.invalid",
    version: 'email-ascii-v1',
  });
  expect(canonicalEmail('a@xn--p1ai.example').canonical).toBe('a@xn--p1ai.example');
  expect(
    canonicalEmail('a+b@example.invalid').canonical ===
      canonicalEmail('ab@example.invalid').canonical,
  ).toBe(false);
  const limit = 'a'.repeat(64) + '@' + 'b'.repeat(63) + '.' + 'c'.repeat(63) + '.' + 'd'.repeat(61);
  expect(canonicalEmail(limit).canonical.length).toBe(254);
  for (const value of [
    limit + 'd',
    'a'.repeat(65) + '@example.invalid',
    'a@' + 'b'.repeat(64) + '.invalid',
    'a..b@example.invalid',
    '.a@example.invalid',
    'a.@example.invalid',
    'a@-example.invalid',
    'a@example-.invalid',
    'a@xn--abc.invalid',
    '"a"@example.invalid',
    'a@192.168.0.1',
    'a@127.1',
    'a@[::1]',
    'a@invalid..example',
    'a@é.invalid',
    'a\u00a0@example.invalid',
    'a@ example.invalid',
  ])
    expect(() => canonicalEmail(value)).toThrow('email_invalid');
});
test('password normalization counts scalars and preserves spaces, case and complete input', () => {
  expect(normalizePassword('  e\u0301 tall violet lantern  ', 'new')).toBe(
    '  é tall violet lantern  ',
  );
  expect(normalizePassword('🚀'.repeat(128), 'new')).toBe('🚀'.repeat(128));
  expect(normalizePassword('e\u0301'.repeat(128), 'new')).toBe('é'.repeat(128));
  expect(normalizePassword('old', 'current')).toBe('old');
  for (const value of [
    'a'.repeat(14),
    '🚀'.repeat(129),
    'valid long text\n',
    'valid long text\u0000',
    'valid long text\u200d',
    'valid long text\ud800',
  ])
    expect(() => normalizePassword(value, 'new')).toThrow('password_invalid');
  expect(() => normalizePassword('', 'current')).toThrow('password_invalid');
});
test('approved licensed corpus verifies exact bytes and rejects missing or changed configuration', async () => {
  const list = await PasswordBlocklist.load(corpusFile);
  expect(list.rejects('password', 'owner@example.invalid')).toBe(true);
  expect(list.rejects('PRICE-TRACKER123!', 'owner@example.invalid')).toBe(true);
  expect(list.rejects('Owner@Example.invalid', 'owner@example.invalid')).toBe(true);
  expect(list.rejects('a very unusual password phrase', 'owner@example.invalid')).toBe(false);
  const scratch = await mkdtemp(join(tmpdir(), 'pt-auth-policy-'));
  try {
    await expect(PasswordBlocklist.load(join(scratch, 'missing.txt'))).rejects.toThrow();
    await writeFile(join(scratch, 'changed.txt'), 'synthetic tampered corpus\n');
    await expect(PasswordBlocklist.load(join(scratch, 'changed.txt'))).rejects.toThrow(
      'unavailable',
    );
  } finally {
    const path = relative(resolve(tmpdir()), resolve(scratch));
    assert.ok(!isAbsolute(path) && path.startsWith('pt-auth-policy-') && !path.includes('..'));
    await rm(scratch, { recursive: true, force: true });
  }
});
test('actual pinned native Argon2 uses independent salts and the full NFC password at the approved cost', async () => {
  const service = new PasswordService(await PasswordBlocklist.load(corpusFile));
  try {
    const password = '  cafe\u0301 tall violet lantern 🚀  ';
    const first = await service.hashNew(password, 'owner@example.invalid');
    const second = await service.hashNew(password, 'owner@example.invalid');
    expect(first !== second).toBe(true);
    expect(first.startsWith('$argon2id$v=19$')).toBe(true);
    expect(
      Object.fromEntries((first.split('$')[3] ?? '').split(',').map((value) => value.split('='))),
    ).toEqual({ m: '65536', t: '3', p: '1' });
    expect(await verify(first, password.normalize('NFC'))).toBe(true);
    expect(await verify(first, password.normalize('NFC').trim())).toBe(false);
    expect(await service.verifyCurrent(password, first)).toEqual({
      valid: true,
      needsRehash: false,
    });
    expect(await service.verifyCurrent(password.toUpperCase(), first)).toEqual({
      valid: false,
      needsRehash: false,
    });
    await expect(service.hashNew('owner@example.invalid', 'owner@example.invalid')).rejects.toThrow(
      'password_weak',
    );
    const legacy = await hash('password', {
      type: argon2id,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1,
      hashLength: 32,
      salt: randomBytes(16),
    });
    expect(await service.verifyCurrent('password', legacy)).toEqual({
      valid: true,
      needsRehash: true,
    });
    await expect(
      service.verifyCurrent('password', legacy.replace('m=19456', 'm=999999')),
    ).rejects.toThrow('unavailable');
  } finally {
    service.close();
  }
});
test('hash admission bounds concurrency, backlog and two-second queued lifetime without recalling active work', async () => {
  vi.useFakeTimers();
  const gate = new HashAdmission();
  let release: () => void = () => undefined;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  const active = [gate.run(() => held), gate.run(() => held)];
  const waiting = Array.from({ length: 20 }, () => gate.run(async () => true));
  const observed = Promise.allSettled(waiting);
  try {
    expect(gate.counts).toEqual({ active: 2, waiting: 20 });
    await expect(gate.run(async () => true)).rejects.toThrow('unavailable');
    await vi.advanceTimersByTimeAsync(2000);
    expect((await observed).every((result) => result.status === 'rejected')).toBe(true);
    expect(gate.counts).toEqual({ active: 2, waiting: 0 });
    gate.close();
    await expect(gate.run(async () => true)).rejects.toThrow('unavailable');
  } finally {
    release();
    await Promise.all(active);
    gate.close();
    vi.useRealTimers();
  }
});
