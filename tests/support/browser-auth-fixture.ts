import { createServer, type Server } from 'node:https';
import { request as httpsRequest } from 'node:https';
import { execFileSync } from 'node:child_process';
import { readFile, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import {
  SessionService,
  BrowserAuthService,
  PasswordService,
  PasswordBlocklist,
  TrustedProxyPolicy,
  NativeAuthService,
  RegistrationService,
  RegistrationPolicy,
  EmailProofService,
  RenewalService,
  GrantService,
  AccountService,
  SessionControlService,
  DeletionService,
  RecoveryService,
  PasswordResetService,
  resendAuthFlow,
} from '@price-tracker/server';
import { allowOwnedPort } from '@price-tracker/test-support/node';
import { abuseFixture } from './abuse-fixture.js';
import { buildApp } from '../../apps/api/src/build-app.js';
import { registerOwnedPrincipalProbe } from './auth-principal-probe.js';

export async function browserAuthFixture(
  options: {
    native?: boolean;
    renewal?: boolean;
    flows?: boolean;
    gate?: boolean;
    grants?: boolean;
    account?: boolean;
    controls?: boolean;
    deletion?: boolean;
    recovery?: boolean;
  } = {},
) {
  if (options.deletion && (!options.grants || !options.flows))
    throw Error('Owned deletion fixture requires grants and receipt controls');
  if (options.recovery && !options.flows) throw Error('Recovery fixture requires flow composition');
  let instance: ReturnType<typeof buildApp> | undefined,
    owned: Awaited<ReturnType<typeof abuseFixture>> | undefined;
  const server: Server = createServer((req, res) =>
    instance ? instance.app.routing(req, res) : res.writeHead(503).end(),
  );
  server.requestTimeout = 5000;
  server.headersTimeout = 5000;
  server.keepAliveTimeout = 1000;
  server.setTimeout(5000, (socket) => socket.destroy());
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const address = server.address();
  if (!address || typeof address === 'string') throw Error('Owned TLS port unavailable');
  const port = address.port,
    origin = 'https://127.0.0.1:' + port;
  let passwords: PasswordService | undefined;
  const files: string[] = [];
  try {
    owned = await abuseFixture(
      [
        'session_access',
        'session_renewal',
        'browser_context',
        'preauth_context',
        'csrf',
        ...(options.controls ? (['api_cursor'] as const) : []),
        ...(options.grants ? (['reauth_grant'] as const) : []),
        ...(options.renewal || options.flows
          ? (['renewal_replay', 'renewal_operation'] as const)
          : []),
        ...(options.flows
          ? ([
              'email_flow',
              'email_code',
              'account_mail',
              'idempotency_key',
              'idempotency_fingerprint',
            ] as const)
          : []),
      ],
      { apiOrigin: origin },
    );
    const base = owned;
    passwords = new PasswordService(
      await PasswordBlocklist.load(
        resolve('packages/server/resources/password-blocklist/seclists-10k.txt'),
      ),
    );
    const service = passwords;
    let afterVerification: (() => Promise<void>) | null = null;
    async function verifyWithHook(...args: Parameters<PasswordService['verifyCurrent']>) {
      const result = await service.verifyCurrent(...args),
        hook = afterVerification;
      afterVerification = null;
      if (hook) await hook();
      return result;
    }
    const sessions = await SessionService.create({
        db: base.db,
        crypto: base.crypto,
        admission: base.gate,
        passwords: {
          hashNew: (...args) => service.hashNew(...args),
          rehashCurrent: (input) => service.rehashCurrent(input),
          verifyCurrent: verifyWithHook,
        },
      }),
      browser = new BrowserAuthService(base.db, base.crypto, base.gate, sessions),
      native = new NativeAuthService(base.db, base.crypto, base.gate, sessions);
    const grants = options.grants
      ? new GrantService({
          db: base.db,
          crypto: base.crypto,
          admission: base.gate,
          sessions,
          browser,
          passwords: { verifyCurrent: verifyWithHook },
        })
      : null;
    if (options.account && !grants) throw Error('Owned account composition requires grants');
    const accountService =
      options.account && grants
        ? new AccountService({
            db: base.db,
            crypto: base.crypto,
            admission: base.gate,
            sessions,
            browser,
            grants,
            passwords: service,
          })
        : null;
    const policy = options.flows
      ? new RegistrationPolicy({
          schemaVersion: 1,
          environment: base.db.config.environment,
          deploymentId: base.db.config.deploymentId,
          configRevision: base.db.config.configRevision,
          registrationEnabled: true,
          registrationAllowlist: [
            'flow-one@example.invalid',
            'flow-two@example.invalid',
            'flow-resend@example.invalid',
          ],
        })
      : null;
    const recovery = options.recovery
      ? new RecoveryService({ db: base.db, crypto: base.crypto, admission: base.gate })
      : null;
    const reset = options.recovery
      ? new PasswordResetService({
          db: base.db,
          crypto: base.crypto,
          admission: base.gate,
          passwords: service,
        })
      : null;
    const flows = policy
      ? {
          registration: new RegistrationService({
            db: base.db,
            crypto: base.crypto,
            admission: base.gate,
            passwords: service,
            policy,
          }),
          proof: new EmailProofService({
            db: base.db,
            crypto: base.crypto,
            admission: base.gate,
            policy,
          }),
          renewal: new RenewalService(base.db, base.crypto, base.gate),
          ...(recovery && reset
            ? {
                recovery: {
                  request: recovery.request.bind(recovery),
                  reset: reset.verify.bind(reset),
                  resend: (ticket: Parameters<typeof resendAuthFlow>[1], raw: unknown) =>
                    resendAuthFlow(
                      {
                        db: base.db,
                        crypto: base.crypto,
                        registration: new RegistrationService({
                          db: base.db,
                          crypto: base.crypto,
                          admission: base.gate,
                          passwords: service,
                          policy,
                        }),
                        recovery,
                      },
                      ticket,
                      raw,
                    ),
                },
              }
            : {}),
        }
      : null;
    let responseBarrier: ((body: string, cookies: readonly string[]) => Promise<void>) | null =
      null;
    instance = buildApp({
      clock: () => new Date(),
      ready: async () => false,
      webAuth: { browser, admission: base.gate, proxies: new TrustedProxyPolicy([]) },
      ...(options.deletion && grants
        ? {
            deletion: {
              deletion: new DeletionService({
                db: base.db,
                crypto: base.crypto,
                sessions,
                browser,
                grants,
                admission: base.gate,
              }),
              browser,
              admission: base.gate,
              proxies: new TrustedProxyPolicy([]),
            },
          }
        : {}),
      ...(options.controls && grants
        ? {
            sessionControls: {
              controls: new SessionControlService({
                db: base.db,
                crypto: base.crypto,
                sessions,
                browser,
                grants,
                admission: base.gate,
              }),
              admission: base.gate,
              proxies: new TrustedProxyPolicy([]),
            },
          }
        : {}),
      ...(accountService
        ? {
            account: {
              account: accountService,
              admission: base.gate,
              proxies: new TrustedProxyPolicy([]),
            },
          }
        : {}),
      ...(options.native || options.flows || options.grants
        ? { nativeAuth: { native, admission: base.gate, proxies: new TrustedProxyPolicy([]) } }
        : {}),
      ...(flows
        ? {
            authOperations: {
              ...flows,
              browser,
              native,
              admission: base.gate,
              proxies: new TrustedProxyPolicy([]),
            },
          }
        : {}),
      ...(grants
        ? { reauth: { grants, admission: base.gate, proxies: new TrustedProxyPolicy([]) } }
        : {}),
    });
    if (options.gate) {
      registerOwnedPrincipalProbe(instance.app, sessions);
      instance.app.addHook('onSend', async (request, reply, payload) => {
        if (
          responseBarrier &&
          request.url === '/api/v1/auth/web/login' &&
          reply.statusCode === 200 &&
          typeof payload === 'string'
        ) {
          const barrier = responseBarrier;
          responseBarrier = null;
          const raw = reply.getHeader('set-cookie');
          await barrier(
            payload,
            Array.isArray(raw) ? raw.map(String) : typeof raw === 'string' ? [raw] : [],
          );
        }
        return payload;
      });
    }
    // Harness-only same-origin entry; absent from every production composition.
    instance.app.get('/__owned_auth_harness', async (_req, reply) =>
      reply
        .header('Content-Type', 'text/html; charset=utf-8')
        .header(
          'Content-Security-Policy',
          "default-src 'none'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
        )
        .send(
          '<!doctype html><html lang="en"><title>Synthetic auth protocol harness</title><body>Synthetic protocol verification only.</body></html>',
        ),
    );
    const key = join(base.directory, 'web-auth-tls-key.pem'),
      cert = join(base.directory, 'web-auth-tls-cert.pem'),
      config = join(base.directory, 'web-auth-tls.cnf');
    files.push(key, cert, config);
    await writeFile(
      config,
      '[req]\nprompt=no\ndistinguished_name=dn\nx509_extensions=v3\n[dn]\nCN=127.0.0.1\n[v3]\nsubjectAltName=IP:127.0.0.1\nbasicConstraints=critical,CA:FALSE\nkeyUsage=critical,digitalSignature,keyEncipherment\nextendedKeyUsage=serverAuth\n',
      { flag: 'wx', mode: 0o600 },
    );
    const openssl = process.env['PRICE_TRACKER_TEST_OPENSSL_PATH'] ?? 'openssl';
    const opensslVersion = execFileSync(openssl, ['version'], {
      encoding: 'utf8',
      windowsHide: true,
      timeout: 5000,
    }).trim();
    if (!/^OpenSSL 3\./.test(opensslVersion))
      throw Error(
        'Owned TLS fixture requires OpenSSL 3; set PRICE_TRACKER_TEST_OPENSSL_PATH to an existing compatible executable',
      );
    console.info('Owned TLS certificate tool:', opensslVersion);
    execFileSync(
      openssl,
      [
        'req',
        '-x509',
        '-newkey',
        'rsa:2048',
        '-nodes',
        '-days',
        '1',
        '-config',
        config,
        '-subj',
        '/CN=127.0.0.1',
        '-addext',
        'subjectAltName=IP:127.0.0.1',
        '-keyout',
        key,
        '-out',
        cert,
      ],
      { stdio: 'ignore', windowsHide: true, timeout: 10000 },
    );
    server.setSecureContext({ key: await readFile(key), cert: await readFile(cert) });
    await instance.app.ready();
    const built = instance,
      phrase = 'Synthetic browser account candidate 7139!',
      phc = await service.hashNew(phrase, 'web@example.invalid');
    let sequence = 1;
    async function account() {
      const id = randomUUID(),
        email = 'web-' + id + '@example.invalid';
      await base.owner.query(
        `INSERT INTO app.users(id,email_address,canonical_email,status,email_verified_at)
        VALUES($1,$2,$2,'active',clock_timestamp())`,
        [id, email],
      );
      await base.owner.query(
        `INSERT INTO app.password_credentials(user_id,password_phc,password_policy_version,blocklist_version,changed_at)
        VALUES($1,$2,'synthetic-policy','synthetic-policy',clock_timestamp())`,
        [id, phc],
      );
      return { id, email };
    }
    return {
      ...base,
      origin,
      port,
      app: built.app,
      sessions,
      browser,
      native,
      flows,
      grants,
      accountService,
      passwords: service,
      holdNextLoginResponse(barrier: (body: string, cookies: readonly string[]) => Promise<void>) {
        if (!options.gate || responseBarrier) throw Error('Owned response barrier unavailable');
        responseBarrier = barrier;
      },
      phrase,
      account,
      hookAfterVerification(hook: () => Promise<void>) {
        afterVerification = hook;
      },
      inject(
        options:
          | string
          | {
              method: 'GET' | 'POST' | 'PATCH';
              url: string;
              headers?: Record<string, string | undefined>;
              payload?: Record<string, unknown> | string;
            },
      ) {
        if (typeof options === 'string')
          return built.app.inject({ url: options, remoteAddress: '198.51.100.' + sequence++ });
        return built.app.inject({
          ...options,
          headers: Object.fromEntries(
            Object.entries(options.headers ?? {}).filter(([, value]) => value !== undefined),
          ),
          remoteAddress: '198.51.100.' + sequence++,
        });
      },
      wire(path: string, headers: Record<string, string>, body?: string | Buffer) {
        allowOwnedPort(port);
        return new Promise<{
          status: number;
          headers: import('node:http').IncomingHttpHeaders;
          body: string;
        }>((resolve, reject) => {
          const req = httpsRequest(
            origin + path,
            {
              method: body === undefined ? 'GET' : 'POST',
              headers,
              rejectUnauthorized: false,
              agent: false,
              timeout: 10000,
            },
            (res) => {
              const chunks: Buffer[] = [];
              let bytes = 0;
              res.on('data', (chunk: Buffer) => {
                bytes += chunk.length;
                if (bytes > 65536) {
                  req.destroy();
                  reject(Error('Owned response exceeded bound'));
                } else chunks.push(chunk);
              });
              res.on('end', () =>
                resolve({
                  status: res.statusCode ?? 0,
                  headers: res.headers,
                  body: Buffer.concat(chunks).toString('utf8'),
                }),
              );
            },
          );
          req.on('error', reject);
          req.on('timeout', () => req.destroy(Error('Owned TLS timeout')));
          req.end(body);
        });
      },
      async dispose() {
        server.closeAllConnections();
        await new Promise<void>((resolve, reject) =>
          server.close((e) => (e ? reject(e) : resolve())),
        );
        await built.app.close();
        service.close();
        for (const file of files) await rm(file, { force: true });
        await base.dispose();
      },
    };
  } catch (error) {
    server.closeAllConnections();
    await new Promise<void>((r) => server.close(() => r()));
    await instance?.app.close();
    passwords?.close();
    for (const file of files) await rm(file, { force: true });
    await owned?.dispose();
    throw error;
  }
}
export function cookieJar(values: string | string[] | undefined, previous = ''): string {
  const cookies = new Map(
    previous
      .split('; ')
      .filter(Boolean)
      .map((part) => {
        const n = part.indexOf('=');
        return [part.slice(0, n), part.slice(n + 1)];
      }),
  );
  for (const raw of typeof values === 'string' ? [values] : (values ?? [])) {
    const part = raw.split(';')[0] ?? '',
      at = part.indexOf('=');
    const name = part.slice(0, at),
      value = part.slice(at + 1);
    if (/; Max-Age=0(?:;|$)/.test(raw)) cookies.delete(name);
    else cookies.set(name, value);
  }
  return [...cookies].map(([name, value]) => name + '=' + value).join('; ');
}
