import { test, expect, vi, afterEach } from 'vitest';
import { EventEmitter } from 'node:events';
import { Socket } from 'node:net';
import type SMTPConnection from 'nodemailer/lib/smtp-connection';
import { SmtpMailTransport, AccountMailPolicy, type AccountMailBody } from '@price-tracker/server';

const identity = {
  environment: 'test' as const,
  deploymentId: 'synthetic-mail',
  configRevision: 1,
  role: 'worker' as const,
};
// Public synthetic parser vectors. No usable SMTP credentials or real proof codes.
const configuration = {
  schemaVersion: 1,
  ...identity,
  enabled: true,
  host: 'smtp.example.invalid',
  port: 587,
  tlsMode: 'starttls',
  sender: 'sender@example.invalid',
  username: 'synthetic-user',
  password: 'synthetic-placeholder',
};
const { role: _role, ...settings } = configuration;
void _role;
const body: AccountMailBody = {
  schemaVersion: 1,
  email: 'recipient@example.invalid',
  code: '00001234',
  purpose: 'registration',
  expiresAt: '2026-10-25T10:10:00.000Z',
  messageIdentity: '00000000-0000-4000-8000-000000000001',
};
class Connection extends EventEmitter {
  secureConnection = true;
  _socket = new Socket();
  connectCallback: Parameters<SMTPConnection['connect']>[0] | undefined;
  sendCallback: Parameters<SMTPConnection['send']>[2] | undefined;
  autoConnect = true;
  autoSend = true;
  closed = 0;
  logins = 0;
  messages: string[] = [];
  envelopes: Parameters<SMTPConnection['send']>[0][] = [];
  connect(callback?: Parameters<SMTPConnection['connect']>[0]) {
    this.connectCallback = callback;
    if (this.autoConnect) queueMicrotask(() => callback?.());
  }
  login(
    _auth: Parameters<SMTPConnection['login']>[0],
    callback: Parameters<SMTPConnection['login']>[1],
  ) {
    this.logins++;
    callback(null);
  }
  send(
    envelope: Parameters<SMTPConnection['send']>[0],
    message: Parameters<SMTPConnection['send']>[1],
    callback: Parameters<SMTPConnection['send']>[2],
  ) {
    this.envelopes.push(envelope);
    this.messages.push(String(message));
    this.sendCallback = callback;
    if (this.autoSend) queueMicrotask(() => this.accept());
  }
  accept() {
    this.sendCallback?.(null, {
      accepted: [body.email],
      rejected: [],
      envelopeTime: 1,
      messageTime: 1,
      messageSize: this.messages[0]?.length ?? 0,
      response: '250 Synthetic accepted',
    });
  }
  close() {
    this.closed++;
  }
}
afterEach(() => vi.useRealTimers());
test('strict SMTP configuration refuses unknown/TLS/identity/header inputs and disabled transport opens no connection', async () => {
  for (const input of [
    { ...settings, port: 25 },
    { ...settings, port: 465 },
    { ...settings, tls: { rejectUnauthorized: false } },
    { ...settings, sender: 'sender@example.invalid\r\nBcc: victim@example.invalid' },
    { ...settings, host: 'https://smtp.example.invalid' },
    { ...settings, configRevision: 2 },
  ])
    expect(() => new SmtpMailTransport(input, identity)).toThrow('unavailable');
  const create = vi.fn(() => new Connection()),
    transport = new SmtpMailTransport({ ...settings, enabled: false }, identity, create);
  expect(
    await transport.send(body, { signal: new AbortController().signal, timeoutMs: 20000 }),
  ).toEqual({ outcome: 'definite_non_submission', reason: 'not_submitted' });
  expect(create).not.toHaveBeenCalled();
  expect(() => JSON.stringify(transport)).toThrow('not serializable');
  const policy = {
    schemaVersion: 1,
    environment: 'test',
    deploymentId: 'synthetic-mail',
    configRevision: 1,
    policyVersion: 'synthetic-v1',
    enabled: true,
    windowSeconds: 3600,
    limitUnits: 1,
  };
  expect(() => new AccountMailPolicy({ ...policy, limitUnits: 0 })).toThrow('unavailable');
  expect(() => new AccountMailPolicy({ ...policy, paidFallback: true })).toThrow('unavailable');
});
test('TLS is mandatory before authentication and both handshake modes preserve certificate checks and finite subdeadlines', async () => {
  const insecure = new Connection();
  insecure.secureConnection = false;
  const transport = new SmtpMailTransport(settings, identity, () => insecure);
  expect(
    await transport.send(body, { signal: new AbortController().signal, timeoutMs: 20000 }),
  ).toEqual({ outcome: 'permanent_rejection', reason: 'configuration_rejected' });
  expect(insecure.logins).toBe(0);
  expect(insecure.messages).toHaveLength(0);
  expect(insecure._socket.destroyed).toBe(true);
  for (const variant of [settings, { ...settings, port: 465, tlsMode: 'implicit' }]) {
    const connection = new Connection(),
      options: SMTPConnection.Options[] = [];
    const configured = new SmtpMailTransport(variant, identity, (value) => {
      options.push(value);
      return connection;
    });
    expect(
      (await configured.send(body, { signal: new AbortController().signal, timeoutMs: 20000 }))
        .outcome,
    ).toBe('provider_accepted');
    expect(options[0]).toMatchObject({
      requireTLS: true,
      ignoreTLS: false,
      secure: variant.port === 465,
      tls: { servername: 'smtp.example.invalid', rejectUnauthorized: true, minVersion: 'TLSv1.2' },
      connectionTimeout: 5000,
      greetingTimeout: 5000,
      dnsTimeout: 5000,
      socketTimeout: 20000,
      logger: false,
      debug: false,
    });
    expect(connection._socket.destroyed).toBe(true);
  }
});
test('identical bounded plain-text content preserves the exact code, expiry, recipient and message identity on retry', async () => {
  const connections: Connection[] = [];
  const transport = new SmtpMailTransport(settings, identity, () => {
    const c = new Connection();
    connections.push(c);
    return c;
  });
  for (let i = 0; i < 2; i++)
    expect(
      await transport.send(body, { signal: new AbortController().signal, timeoutMs: 20000 }),
    ).toEqual({ outcome: 'provider_accepted', reason: 'smtp_accepted' });
  expect(connections[0]?.messages).toEqual(connections[1]?.messages);
  const raw = connections[0]?.messages[0];
  expect(raw).toContain('Your code is 00001234.');
  expect(raw).toContain(body.expiresAt);
  expect(raw).toContain('Message-ID: <' + body.messageIdentity + '@example.invalid>');
  expect(raw).not.toContain('attachment');
  expect(Buffer.byteLength(raw ?? '')).toBeLessThanOrEqual(2048);
  expect(connections[0]?.envelopes).toEqual([{ from: settings.sender, to: [body.email] }]);
});
test('a connection deadline fences late DNS/greeting completion before authentication or send', async () => {
  vi.useFakeTimers();
  const connection = new Connection();
  connection.autoConnect = false;
  const transport = new SmtpMailTransport(settings, identity, () => connection),
    operation = transport.send(body, { signal: new AbortController().signal, timeoutMs: 100 });
  await vi.advanceTimersByTimeAsync(100);
  expect(await operation).toEqual({ outcome: 'definite_non_submission', reason: 'deadline' });
  connection.connectCallback?.();
  await Promise.resolve();
  expect(connection.logins).toBe(0);
  expect(connection.messages).toHaveLength(0);
  expect(connection._socket.destroyed).toBe(true);
  expect(vi.getTimerCount()).toBe(0);
});
test('possible SMTP acceptance timeout is uncertain, abort closes the socket and late success cannot rewrite the outcome', async () => {
  vi.useFakeTimers();
  const connection = new Connection();
  connection.autoSend = false;
  const transport = new SmtpMailTransport(settings, identity, () => connection),
    controller = new AbortController(),
    operation = transport.send(body, { signal: controller.signal, timeoutMs: 100 });
  await vi.advanceTimersByTimeAsync(1);
  expect(connection.messages).toHaveLength(1);
  controller.abort();
  expect(await operation).toEqual({ outcome: 'uncertain', reason: 'aborted' });
  connection.accept();
  expect(connection.closed).toBe(1);
  expect(connection._socket.destroyed).toBe(true);
  expect(vi.getTimerCount()).toBe(0);
});
test('certificate and SMTP rejections retain safe distinct outcomes without exception text', async () => {
  for (const scenario of [
    {
      error: { code: 'CERT_HAS_EXPIRED' },
      expected: { outcome: 'permanent_rejection', reason: 'configuration_rejected' },
    },
    {
      error: { responseCode: 535 },
      expected: { outcome: 'permanent_rejection', reason: 'configuration_rejected' },
    },
    {
      error: { responseCode: 451 },
      expected: { outcome: 'temporary_rejection', reason: 'temporary_rejection' },
    },
  ]) {
    const connection = new Connection();
    connection.autoConnect = false;
    const operation = new SmtpMailTransport(settings, identity, () => connection).send(body, {
      signal: new AbortController().signal,
      timeoutMs: 100,
    });
    connection.emit(
      'error',
      Object.assign(new Error('Synthetic private diagnostic must not escape'), scenario.error),
    );
    expect(await operation).toEqual(scenario.expected);
    expect(connection.logins).toBe(0);
  }
  const connection = new Connection();
  connection.autoConnect = false;
  const operation = new SmtpMailTransport(settings, identity, () => connection).send(body, {
    signal: new AbortController().signal,
    timeoutMs: 100,
  });
  connection.connectCallback?.(
    Object.assign(new Error('Synthetic TLS callback failure'), { code: 'ETLS' }),
  );
  expect(await operation).toEqual({
    outcome: 'permanent_rejection',
    reason: 'configuration_rejected',
  });
  expect(connection.logins).toBe(0);
});
