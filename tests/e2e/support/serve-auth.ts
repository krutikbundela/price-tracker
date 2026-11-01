import { createServer, type ServerResponse } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, relative, sep, extname } from 'node:path';
import { randomUUID } from 'node:crypto';
import { RenewInput } from '@price-tracker/contracts';

// Test-owned synthetic transport, not the API, preview, verification bypass or deployment.
const root = resolve('apps/web/dist-auth-harness'),
  port = Number(process.argv[2]);
if (!Number.isInteger(port) || port < 1024 || port > 65535)
  throw Error('Explicit owned test port required');
await readFile(resolve(root, 'auth-harness.html'));
const ownerA = '123e4567-e89b-42d3-a456-426614174001',
  ownerB = '123e4567-e89b-42d3-a456-426614174002',
  family = '123e4567-e89b-42d3-a456-426614174003',
  csrf = 'A'.repeat(43);
let owner = ownerA,
  active = false,
  renewals = 0,
  rotations = 0,
  bootstraps = 0,
  born = Date.now(),
  lastOperation: string | null = null,
  hold = false;
const held: { response: ServerResponse; value: string }[] = [];
const meta = () => ({
  requestId: randomUUID(),
  serverTime: new Date().toISOString(),
  apiVersion: 'v1',
  replayed: false,
});
function json(response: ServerResponse, status: number, data: unknown) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(data));
}
function success(response: ServerResponse, data: unknown) {
  json(response, 200, { data, meta: meta() });
}
function failure(response: ServerResponse, status: number, code: string) {
  json(response, status, {
    error: {
      code,
      message: 'Synthetic refusal',
      details: [],
      retryAfterSeconds: code === 'ROTATION_SETTLING' ? 1 : null,
    },
    meta: meta(),
  });
}
const access = () => new Date(born + 900000).toISOString(),
  expiry = () => new Date(born + 1800000).toISOString();
function bootstrap() {
  return {
    mode: active ? 'signed_in' : 'anonymous',
    csrfToken: csrf,
    csrfExpiresAt: expiry(),
    contextRevision: '1',
    accountId: active ? owner : null,
    sessionId: active ? family : null,
    accessExpiresAt: active ? access() : null,
  };
}
function session() {
  return {
    user: {
      id: owner,
      revision: '1',
      email: 'synthetic@example.invalid',
      emailVerified: true,
      displayName: null,
      status: 'active',
      createdAt: new Date(born).toISOString(),
    },
    session: {
      id: family,
      revision: '2',
      transport: 'web',
      state: 'active',
      clientLabel: null,
      issuedAt: new Date(born).toISOString(),
      lastUsedAt: new Date(born).toISOString(),
      absoluteExpiresAt: new Date(born + 30 * 86400000).toISOString(),
      idleExpiresAt: new Date(born + 7 * 86400000).toISOString(),
      current: true,
      revokedAt: null,
    },
    accessExpiresAt: access(),
    rotationVersion: '2',
    csrfToken: csrf,
    csrfExpiresAt: expiry(),
    contextRevision: '1',
  };
}
function release() {
  for (const pending of held.splice(0)) success(pending.response, { value: pending.value });
}
const server = createServer(async (request, response) => {
  response.on('error', () => {
    /* Test disconnect exposes no payload. */
  });
  response.setHeader(
    'Content-Security-Policy',
    "default-src 'none'; script-src 'self'; script-src-attr 'none'; style-src 'self'; style-src-elem 'self'; style-src-attr 'unsafe-inline'; connect-src 'self'; img-src 'self'; font-src 'self'; object-src 'none'; frame-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; worker-src 'none'; manifest-src 'self'",
  );
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  try {
    const url = new URL(request.url ?? '/', 'http://127.0.0.1');
    if (url.search) throw Error('No query');
    let body: unknown;
    if (request.method === 'POST') {
      const chunks: Buffer[] = [];
      let bytes = 0;
      for await (const chunk of request) {
        const buffer = Buffer.from(chunk);
        bytes += buffer.length;
        if (bytes > 4096) throw Error('Test body bound');
        chunks.push(buffer);
      }
      body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    }
    if (request.method === 'GET' && url.pathname === '/__synthetic/status') {
      json(response, 200, { owner, active, renewals, rotations, bootstraps, held: held.length });
      return;
    }
    if (request.method === 'POST' && url.pathname === '/__synthetic/control') {
      if (typeof body !== 'object' || body === null || !('action' in body))
        throw Error('Invalid test action');
      if (body.action === 'reset') {
        release();
        owner = ownerA;
        active = false;
        renewals = 0;
        rotations = 0;
        bootstraps = 0;
        born = Date.now();
        lastOperation = null;
        hold = false;
      } else if (body.action === 'owner-b') {
        owner = ownerB;
        active = true;
      } else if (body.action === 'expire') active = false;
      else if (body.action === 'hold') hold = true;
      else if (body.action === 'release') {
        hold = false;
        release();
      } else throw Error('Unknown test action');
      json(response, 200, { acknowledged: true });
      return;
    }
    if (request.method === 'GET' && url.pathname === '/api/v1/auth/web/bootstrap') {
      if (request.headers['x-pt-web-request'] !== '1') {
        failure(response, 403, 'ORIGIN_REJECTED');
        return;
      }
      bootstraps++;
      success(response, bootstrap());
      return;
    }
    if (request.method === 'POST' && url.pathname === '/api/v1/auth/web/renew') {
      const parsed = RenewInput.safeParse(body);
      if (!parsed.success || request.headers['x-csrf-token'] !== csrf) {
        failure(response, 400, 'INVALID_REQUEST');
        return;
      }
      renewals++;
      if (!active) {
        active = true;
        lastOperation = parsed.data.operationId;
        rotations++;
        success(response, session());
      } else if (lastOperation === parsed.data.operationId) success(response, session());
      else failure(response, 409, 'ROTATION_CONFLICT');
      return;
    }
    if (request.method === 'POST' && url.pathname === '/api/v1/auth/web/logout') {
      if (request.headers['x-csrf-token'] !== csrf) {
        failure(response, 403, 'CSRF_INVALID');
        return;
      }
      active = false;
      response.writeHead(204);
      response.end();
      return;
    }
    if (request.method === 'GET' && url.pathname === '/api/v1/me') {
      if (!active) {
        failure(response, 401, 'AUTH_REQUIRED');
        return;
      }
      if (request.headers['x-pt-account-id'] !== owner) {
        failure(response, 401, 'AUTH_CONTEXT_CHANGED');
        return;
      }
      const value = owner === ownerA ? 'synthetic owner A result' : 'synthetic owner B result';
      if (hold) {
        if (held.length >= 4) throw Error('Test hold bound');
        held.push({ response, value });
      } else success(response, { value });
      return;
    }
    if (request.method !== 'GET') {
      response.writeHead(405);
      response.end();
      return;
    }
    if (url.pathname === '/auth-public.html') {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      response.end(
        '<!doctype html><html lang="en"><title>Public test entry</title><body>Public synthetic navigation.</body></html>',
      );
      return;
    }
    const path = resolve(
        root,
        '.' + (url.pathname === '/' ? '/auth-harness.html' : decodeURIComponent(url.pathname)),
      ),
      rel = relative(root, path);
    if (rel === '..' || rel.startsWith('..' + sep) || rel.includes('node_modules'))
      throw Error('Unsafe test path');
    const bytes = await readFile(path),
      type =
        extname(path) === '.html'
          ? 'text/html; charset=utf-8'
          : extname(path) === '.js'
            ? 'text/javascript'
            : extname(path) === '.css'
              ? 'text/css'
              : 'application/octet-stream';
    response.writeHead(200, { 'Content-Type': type });
    response.end(bytes);
  } catch {
    if (!response.headersSent) response.writeHead(404);
    response.end();
  }
});
server.requestTimeout = 5000;
server.headersTimeout = 5000;
server.keepAliveTimeout = 1000;
server.listen(port, '127.0.0.1');
process.once('SIGTERM', () => {
  server.closeAllConnections();
  server.close();
});
