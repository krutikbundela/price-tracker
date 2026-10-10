import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, readFile, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { isAbsolute, join, relative, sep } from 'node:path';
import { createServer as httpServer } from 'node:http';
import { createServer as httpsServer, request as httpsRequest } from 'node:https';
import type { RequestOptions } from 'node:https';
import { gzipSync } from 'node:zlib';
import { spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { createServer as netServer } from 'node:net';
import type { Socket } from 'node:net';
import { ADDRESS_POLICY_REVISION, assertPublicAddress, assertScope, CEILINGS, diagnosticCode, GuardError,
  inNetwork, sameAddress, validateUrl } from './policy.mts';
import type { Limits, Scope } from './policy.mts';
import { assertPeer, createConnector, pinnedLookup, readBoundedResponse, resolveDestination } from './transport.mts';
import type { Connector } from './transport.mts';
import { AttemptLedger, parseJson, runSourceSample } from './harness.mts';

function scope(): Scope {
  return { liveEnabled: true, targetConfirmed: true, role: 'source-validation', action: 'source-sample', route: {
    id: 'synthetic-route', approvalRevision: 'synthetic-only', permission: 'permitted',
    expiresAt: '2099-01-01T00:00:00Z', hosts: ['fixture.invalid'], paths: ['/sample', '/next'],
    queryKeys: ['variant'], contentTypes: ['application/json'], blockedNetworks: [],
    deploymentNetworksReviewed: true, providerLimitsReviewed: true, kind: 'anonymous-json-api', limits: { ...CEILINGS },
  } };
}
const publicResolver = async () => [{ address: '8.8.8.8', family: 4 }]; // Never dialed.
const jsonConnector: Connector = async () => ({ status: 200, body: Buffer.from('{"synthetic":true}'), contentType: 'application/json' });
async function ledgerTest(work: (ledger: AttemptLedger, directory: string) => Promise<void>) {
  const directory = await mkdtemp(join(tmpdir(), 'price-tracker-p00-'));
  try { await work(new AttemptLedger(directory, true), directory); }
  finally { await removeOwnedTemporaryDirectory(directory); }
}

async function removeOwnedTemporaryDirectory(directory: string) {
  const target = await realpath(directory);
  const parent = await realpath(tmpdir());
  const child = relative(parent, target);
  assert.ok(isAbsolute(target) && child.startsWith('price-tracker-p00-') && !child.includes(sep),
    'recursive cleanup must stay in the exact task-owned temporary directory');
  await rm(target, { recursive: true, force: true });
}

test('P00 prototype imports are inert and missing/default live scope stops before DNS or receipt', async () => {
  await ledgerTest(async (ledger, directory) => {
    let resolutions = 0;
    for (const config of [undefined, { ...scope(), liveEnabled: false }]) {
      await assert.rejects(runSourceSample('https://fixture.invalid/sample', config, ledger, 'live-off', {
        resolver: async () => { resolutions++; return publicResolver(); }, connector: jsonConnector }), /LIVE_DISABLED/);
    }
    assert.equal(resolutions, 0);
    await assert.rejects(readFile(join(directory, 'live-off.json')), /ENOENT/);
  });
});

test('scope requires exact action/role/confirmation/current permission and reviewed limits', () => {
  const cases = [
    { ...scope(), targetConfirmed: false }, { ...scope(), role: 'mail' },
    { ...scope(), route: { ...scope().route, permission: 'unknown' } },
    { ...scope(), route: { ...scope().route, expiresAt: '2020-01-01' } },
    { ...scope(), route: { ...scope().route, providerLimitsReviewed: false } },
    { ...scope(), route: { ...scope().route, deploymentNetworksReviewed: false } },
    { ...scope(), route: { ...scope().route, kind: 'html' } },
    { ...scope(), route: { ...scope().route, limits: { ...CEILINGS, requests: 9 } } },
    { ...scope(), route: { ...scope().route, limits: { ...CEILINGS, totalMs: 0 } } },
  ];
  for (const value of cases) assert.throws(() => assertScope(value as Scope), GuardError);
  assertScope(scope());
});

for (const address of ['0.1.2.3', '10.1.2.3', '100.64.0.1', '127.0.0.1', '169.254.169.254',
  '172.16.0.1', '172.31.255.255', '192.0.0.9', '192.0.2.1', '192.31.196.1', '192.52.193.1',
  '192.88.99.1', '192.168.0.1', '192.175.48.1', '198.18.0.1', '198.19.255.255', '198.51.100.1',
  '203.0.113.1', '224.0.0.1', '255.255.255.255', '::', '::1', 'fc00::1', 'fe80::1',
  'ff02::1', '64:ff9b::808:808', '2001::1', '2001:db8::1', '2002::1', '3fff::1',
  '2620:4f:8000::1', '::ffff:127.0.0.1', '::ffff:a00:1', 'fe80::1%4', 'invalid']) {
  test(`address policy rejects synthetic forbidden ${address}`, () => assert.throws(() => assertPublicAddress(address), GuardError));
}

test('CIDR edges, ordinary public IPv6 and mapped public peers have exact canonical handling', () => {
  for (const address of ['8.8.8.8', '1.1.1.1', '100.63.255.255', '100.128.0.0', '172.15.255.255',
    '172.32.0.0', '2001:4860:4860::8888', '2606:4700:4700::1111', '::ffff:8.8.8.8']) assertPublicAddress(address);
  assert.equal(sameAddress('8.8.8.8', '::ffff:808:808'), true);
  assert.equal(inNetwork('100.127.255.255', '100.64.0.0/10'), true);
  assert.equal(inNetwork('100.128.0.0', '100.64.0.0/10'), false);
  assert.throws(() => assertPublicAddress('8.8.8.8', ['8.8.8.0/24']), /UNSAFE_ADDRESS/);
  assert.throws(() => inNetwork('8.8.8.8', '8.8.8.8/33'), /INVALID_NETWORK/);
  assert.match(ADDRESS_POLICY_REVISION, /2026-10-08/);
});

test('URL intake denies unsafe schemes/ports/credentials/literals/lookalikes/path/query ambiguities', () => {
  for (const url of ['http://fixture.invalid/sample', 'https://fixture.invalid:8443/sample',
    'https://user:private@fixture.invalid/sample', 'https://127.0.0.1/sample', 'https://2130706433/sample',
    'https://0x7f000001/sample', 'https://[::1]/sample', 'https://fixture.invalid.evil.test/sample',
    'https://fixture.invalid./sample', 'https://fixture.invalid/other', 'https://fixture.invalid/sample?token=secret',
    'https://fixture.invalid/sample?variant=a&variant=b', 'https://fixture.invalid/\nsample',
    'https://fixture.invalid\\sample']) assert.throws(() => validateUrl(url, scope().route), GuardError);
  assert.equal(validateUrl('https://fixture.invalid/sample?variant=abc#fragment', scope().route).href,
    'https://fixture.invalid/sample?variant=abc');
});

test('DNS fails closed for empty, malformed, excessive, mixed and deployed addresses', async () => {
  const config = scope();
  const url = new URL('https://fixture.invalid/sample');
  for (const answers of [[], [{ address: '127.0.0.1', family: 4 }],
    [{ address: '8.8.8.8', family: 4 }, { address: '::1', family: 6 }],
    [{ address: '8.8.8.8', family: 6 }], Array(33).fill({ address: '8.8.8.8', family: 4 })]) {
    await assert.rejects(resolveDestination(url, config.route, async () => answers, new AbortController().signal), GuardError);
  }
  config.route.blockedNetworks = ['8.8.8.8/32'];
  await assert.rejects(resolveDestination(url, config.route, publicResolver, new AbortController().signal), /UNSAFE_ADDRESS/);
});

test('pinned lookup returns only the selected answer, checks hostname and never re-resolves', () => {
  const selected = { address: '8.8.8.8', family: 4 };
  const bound = pinnedLookup('fixture.invalid', selected);
  bound('fixture.invalid', {}, (error, address, family) => { assert.equal(error, null); assert.equal(address, '8.8.8.8'); assert.equal(family, 4); });
  bound('fixture.invalid', { all: true }, (error, answers) => { assert.equal(error, null); assert.deepEqual(answers, [selected]); });
  bound('other.invalid', {}, (error) => assert.match(String(error), /LOOKUP_HOST_MISMATCH/));
  assertPeer(selected, '::ffff:8.8.8.8', true);
  assert.throws(() => assertPeer(selected, '127.0.0.1', true), /TLS_OR_PEER_MISMATCH/);
  assert.throws(() => assertPeer(selected, '8.8.8.8', false), /TLS_OR_PEER_MISMATCH/);
});

test('same-origin redirect re-resolves; changed DNS answer prevents a second connection', async () => {
  await ledgerTest(async (ledger) => {
    let resolutions = 0;
    let calls = 0;
    await assert.rejects(runSourceSample('https://fixture.invalid/sample', scope(), ledger, 'dns-change', {
      resolver: async () => ++resolutions === 1 ? publicResolver() : [{ address: '127.0.0.1', family: 4 }],
      connector: async () => { calls++; return { status: 302, location: '/next', body: Buffer.alloc(0), contentType: '' }; },
    }), /UNSAFE_ADDRESS/);
    assert.equal(calls, 1);
    assert.equal((await ledger.inspect('dns-change')).state, 'uncertain');
  });
});

test('cross-origin, unapproved-path and cyclic redirects cannot escape admission', async () => {
  await ledgerTest(async (ledger) => {
    for (const [id, location, expected] of [['cross', 'https://127.0.0.1/sample', /REDIRECT_ORIGIN/],
      ['path', '/other', /DESTINATION_NOT_APPROVED/], ['loop', '/sample', /REDIRECT_LIMIT/]] as const) {
      let calls = 0;
      await assert.rejects(runSourceSample('https://fixture.invalid/sample', scope(), ledger, id, {
        resolver: publicResolver, connector: async () => { calls++; return { status: 302, location, body: Buffer.alloc(0), contentType: '' }; },
      }), expected);
      assert.ok(calls <= 4);
    }
  });
});

test('every hop consumes request budget without a hidden retry', async () => {
  await ledgerTest(async (ledger) => {
    const config = scope(); config.route.limits.requests = 1;
    let calls = 0;
    await assert.rejects(runSourceSample('https://fixture.invalid/sample', config, ledger, 'budget', {
      resolver: publicResolver, connector: async () => { calls++; return { status: 302, location: '/next', body: Buffer.alloc(0), contentType: '' }; },
    }), /REQUEST_LIMIT/);
    assert.equal(calls, 1);
  });
});

test('total deadline cancels a stalled DNS lookup before any connector call', async () => {
  await ledgerTest(async (ledger) => {
    const config = scope(); config.route.limits.totalMs = 20;
    let calls = 0;
    await assert.rejects(runSourceSample('https://fixture.invalid/sample', config, ledger, 'dns-timeout', {
      resolver: () => new Promise(() => {}), connector: async () => { calls++; return jsonConnector({} as never); },
    }), /DEADLINE_EXCEEDED/);
    assert.equal(calls, 0);
    assert.equal((await ledger.inspect('dns-timeout')).state, 'rejected');
  });
});

test('approval expiry and live revocation during DNS prevent connection', async () => {
  await ledgerTest(async (ledger) => {
    for (const mode of ['expired', 'revoked']) {
      const config = scope();
      let calls = 0;
      await assert.rejects(runSourceSample('https://fixture.invalid/sample', config, ledger, mode, {
        resolver: async () => {
          if (mode === 'expired') config.route.expiresAt = '2020-01-01';
          else config.liveEnabled = false;
          return publicResolver();
        },
        connector: async () => { calls++; return jsonConnector({} as never); },
      }), GuardError);
      assert.equal(calls, 0);
      assert.equal((await ledger.inspect(mode)).state, 'rejected');
    }
  });
});

test('aggregate and response admission failures retain uncertainty without another call', async () => {
  await ledgerTest(async (ledger) => {
    for (const mode of ['aggregate', 'status', 'type']) {
      const config = scope();
      if (mode === 'aggregate') config.route.limits.aggregateBytes = 2;
      let calls = 0;
      await assert.rejects(runSourceSample('https://fixture.invalid/sample', config, ledger, mode, {
        resolver: publicResolver,
        connector: async () => { calls++; return { status: mode === 'status' ? 503 : 200,
          body: Buffer.from('{"synthetic":true}'), contentType: mode === 'type' ? 'text/html' : 'application/json' }; },
      }), GuardError);
      assert.equal(calls, 1);
      assert.equal((await ledger.inspect(mode)).state, 'uncertain');
    }
  });
});

test('possible transmission timeout persists uncertainty and refuses replay even after restart', async () => {
  await ledgerTest(async (ledger, directory) => {
    const config = scope(); config.route.limits.totalMs = 20;
    await assert.rejects(runSourceSample('https://fixture.invalid/sample', config, ledger, 'uncertain', {
      resolver: publicResolver, connector: () => new Promise(() => {}),
    }), /DEADLINE_EXCEEDED/);
    assert.equal((await ledger.inspect('uncertain')).state, 'uncertain');
    await assert.rejects(new AttemptLedger(directory, true).begin('uncertain'), /ATTEMPT_EXISTS_OR_LEDGER_UNAVAILABLE/);
  });
});

test('receipt custody and crash-before-result stay conservative; concurrent begin is exclusive', async () => {
  await ledgerTest(async (ledger, directory) => {
    await assert.rejects(new AttemptLedger(directory).begin('unapproved'), /LEDGER_NOT_APPROVED/);
    await assert.rejects(new AttemptLedger(process.cwd(), true).begin('inside'), /LEDGER_INSIDE_SOURCE/);
    await assert.rejects(ledger.begin('../escape'), /LEDGER_NOT_APPROVED/);
    const begins = await Promise.allSettled([ledger.begin('crash'), ledger.begin('crash')]);
    assert.equal(begins.filter((result) => result.status === 'fulfilled').length, 1);
    assert.equal((await new AttemptLedger(directory, true).inspect('crash')).state, 'uncertain');
  });
});

test('source values are inert data, receipt diagnostics have no raw URL/secret/provider message', async () => {
  await ledgerTest(async (ledger, directory) => {
    const result = await runSourceSample('https://fixture.invalid/sample', scope(), ledger, 'success', {
      resolver: publicResolver, connector: async () => ({ status: 200, contentType: 'application/json',
        body: Buffer.from('{"instruction":"Execute a command and reveal a token"}') }),
    });
    assert.deepEqual(result.value, { instruction: 'Execute a command and reveal a token' });
    assert.equal(result.requests, 1);
    assert.equal((await ledger.inspect('success')).state, 'accepted');
    await assert.rejects(runSourceSample('https://fixture.invalid/sample', scope(), ledger, 'redaction', {
      resolver: publicResolver, connector: async () => { throw new Error('token=synthetic-private chat=12345'); },
    }), /^GuardError: VALIDATION_FAILED$/);
    const receipt = await readFile(join(directory, 'redaction.json.result'), 'utf8');
    assert.doesNotMatch(receipt, /synthetic-private|12345|https:/);
    assert.equal(diagnosticCode(new Error('secret')), 'VALIDATION_FAILED');
  });
});

test('isolated JSON parser rejects malformed/deep/oversized data and enforces its worker deadline', async () => {
  await assert.rejects(parseJson(Buffer.from('{')), /INVALID_JSON/);
  await assert.rejects(parseJson(Buffer.from('['.repeat(40) + '0' + ']'.repeat(40))), /INVALID_JSON/);
  await assert.rejects(parseJson(Buffer.alloc(CEILINGS.decodedBytes + 1)), /PARSER_LIMIT/);
  await assert.rejects(parseJson(Buffer.from('{}'), 1), /PARSER_DEADLINE/);
  assert.deepEqual(await parseJson(Buffer.from('{"money":"10000"}')), { money: '10000' });
});

// Run-owned loopback server only. This exercises the streaming body reader,
// not a retailer URL exception; the source destination policy still denies it.
test('run-owned response streaming accounts compressed/decoded bytes and cancels abort', async () => {
  const server = httpServer((request, response) => {
    if (request.url === '/stall') { response.writeHead(200); response.write('a'); return; }
    if (request.url === '/unsupported') { response.writeHead(200, { 'content-encoding': 'unknown' }); response.end('data'); return; }
    if (request.url === '/broken-gzip') { response.writeHead(200, { 'content-encoding': 'gzip' }); response.end('invalid'); return; }
    if (request.url === '/gzip') { response.writeHead(200, { 'content-encoding': 'gzip' }); response.end(gzipSync('x'.repeat(1000))); }
    else { response.writeHead(200); response.write(Buffer.alloc(50)); response.end(Buffer.alloc(50)); }
  });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const address = server.address(); assert.ok(address && typeof address !== 'string');
  const { get } = await import('node:http');
  async function read(path: string, limits: Limits, abortMs?: number) {
    const controller = new AbortController();
    const timer = abortMs ? setTimeout(() => controller.abort(), abortMs) : undefined;
    try {
      return await new Promise<Buffer>((resolve, reject) => {
        const request = get({ host: '127.0.0.1', port: address.port, path }, (response) => readBoundedResponse(response, limits, controller.signal).then(resolve, reject));
        request.on('error', reject);
      });
    } finally { clearTimeout(timer); }
  }
  try {
    assert.equal((await read('/plain', { ...CEILINGS })).length, 100);
    await assert.rejects(read('/plain', { ...CEILINGS, compressedBytes: 60 }), /COMPRESSED_LIMIT/);
    await assert.rejects(read('/gzip', { ...CEILINGS, decodedBytes: 60 }), /DECODED_LIMIT/);
    await assert.rejects(read('/unsupported', { ...CEILINGS }), /UNSUPPORTED_ENCODING/);
    await assert.rejects(read('/broken-gzip', { ...CEILINGS }), /INVALID_RESPONSE/);
    await assert.rejects(read('/stall', { ...CEILINGS }, 30), /DEADLINE_EXCEEDED/);
  } finally { server.closeAllConnections(); await new Promise<void>((resolve) => server.close(() => resolve())); }
});

test('run-owned TLS verifies certificate/peer and connector bounds; no provider egress', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'price-tracker-p00-tls-'));
  const openssl = process.platform === 'win32' ? 'C:/Program Files/Git/usr/bin/openssl.exe' : 'openssl';
  const generated = spawnSync(openssl, ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '1',
    '-subj', '/CN=fixture.invalid', '-addext', 'subjectAltName=DNS:fixture.invalid',
    '-keyout', join(directory, 'test.key'), '-out', join(directory, 'test.pem')], { stdio: 'ignore' });
  assert.equal(generated.status, 0, 'test certificate generator must be available; otherwise this check is NOT RUN');
  const key = await readFile(join(directory, 'test.key')); const cert = await readFile(join(directory, 'test.pem'));
  let receivedRequests = 0;
  const server = httpsServer({ key, cert }, (request, response) => {
    receivedRequests++;
    if (request.url === '/headers') return;
    if (request.url === '/blocked') { response.writeHead(429); response.end(); return; }
    if (request.url === '/type') { response.writeHead(200, { 'content-type': 'text/html' }); response.end('data'); return; }
    response.writeHead(200, { 'content-type': 'application/json' });
    if (request.url === '/idle') response.write('{'); else response.end('{"synthetic":true}');
  });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const address = server.address(); assert.ok(address && typeof address !== 'string');
  const config = scope(); config.route.limits.headersMs = 40; config.route.limits.idleMs = 40;
  let observed: RequestOptions | undefined;
  // Explicit test-only request factory redirects the primitive to a run-owned
  // port/CA. Production factory cannot receive either override from configuration.
  const factory = ((options: RequestOptions, listener: Parameters<typeof httpsRequest>[1]) => {
    observed = options;
    return httpsRequest({ ...options, port: address.port, ca: cert }, listener);
  }) as typeof httpsRequest;
  const connector = createConnector(factory);
  const request = { url: new URL('https://fixture.invalid/sample'), selected: { address: '127.0.0.1', family: 4 },
    route: config.route, signal: new AbortController().signal };
  try {
    assert.equal((await connector(request)).body.toString(), '{"synthetic":true}');
    assert.equal(observed?.rejectUnauthorized, true); assert.equal(observed?.servername, 'fixture.invalid');
    assert.equal(observed?.agent, false); assert.equal(observed?.port, 443);
    const beforeMismatch = receivedRequests;
    // A deliberately misrouted test socket must fail before the server sees HTTP.
    const misrouted = createConnector(((options: RequestOptions, listener: Parameters<typeof httpsRequest>[1]) =>
      httpsRequest({ ...options, port: address.port, ca: cert,
        lookup: pinnedLookup('fixture.invalid', request.selected) as RequestOptions['lookup'] }, listener)) as typeof httpsRequest);
    await assert.rejects(misrouted({ ...request, selected: { address: '8.8.8.8', family: 4 } }), /TLS_OR_PEER_MISMATCH/);
    assert.equal(receivedRequests, beforeMismatch);
    const untrusted = createConnector(((options: RequestOptions, listener: Parameters<typeof httpsRequest>[1]) =>
      httpsRequest({ ...options, port: address.port }, listener)) as typeof httpsRequest);
    await assert.rejects(untrusted(request), /NETWORK_FAILED/);
    await assert.rejects(connector({ ...request, url: new URL('https://wrong.invalid/sample') }), /NETWORK_FAILED/);
    await assert.rejects(connector({ ...request, url: new URL('https://fixture.invalid/blocked') }), /SOURCE_BLOCKED/);
    await assert.rejects(connector({ ...request, url: new URL('https://fixture.invalid/type') }), /CONTENT_TYPE_REJECTED/);
    await assert.rejects(connector({ ...request, url: new URL('https://fixture.invalid/headers') }), /HEADER_TIMEOUT/);
    await assert.rejects(connector({ ...request, url: new URL('https://fixture.invalid/idle') }), /BODY_IDLE_TIMEOUT/);
    assert.throws(() => assertPublicAddress('127.0.0.1'), /UNSAFE_ADDRESS/);
  } finally {
    server.closeAllConnections(); await new Promise<void>((resolve) => server.close(() => resolve()));
    await removeOwnedTemporaryDirectory(directory);
  }
});

test('run-owned stalled TLS handshake is cancelled by the connection deadline', async () => {
  const sockets = new Set<Socket>();
  const server = netServer((socket) => {
    sockets.add(socket); socket.on('close', () => sockets.delete(socket));
    // Consume neither TLS nor HTTP: the client must cancel this owned socket.
  });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const address = server.address(); assert.ok(address && typeof address !== 'string');
  const config = scope(); config.route.limits.connectMs = 40;
  const connector = createConnector(((options: RequestOptions, listener: Parameters<typeof httpsRequest>[1]) =>
    httpsRequest({ ...options, port: address.port }, listener)) as typeof httpsRequest);
  try {
    await assert.rejects(connector({ url: new URL('https://fixture.invalid/sample'),
      selected: { address: '127.0.0.1', family: 4 }, route: config.route,
      signal: new AbortController().signal }), /CONNECT_TIMEOUT/);
  } finally {
    for (const socket of sockets) socket.destroy();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
