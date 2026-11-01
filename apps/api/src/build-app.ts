import Fastify from 'fastify';
import { randomUUID } from 'node:crypto';
import { Failure, parseJson } from '@price-tracker/contracts';
import type { Clock } from '@price-tracker/server';
import { ProtocolError } from './protocol-error.js';
import { registerReauthentication, type ReauthDependencies } from './plugins/reauth.js';
import { registerAccountRoutes, type AccountDependencies } from './plugins/account.js';
import {
  registerSessionControls,
  type SessionControlDependencies,
} from './plugins/session-controls.js';
import { registerDeletion, type DeletionDependencies } from './plugins/deletion.js';
import { registerWebAuth, type WebAuthDependencies } from './plugins/web-auth.js';
import { registerNativeAuth, type NativeAuthDependencies } from './plugins/native-auth.js';
import {
  registerAuthOperations,
  type AuthOperationDependencies,
} from './plugins/auth-operations.js';

function query(text: string): Record<string, string> {
  const result: Record<string, string> = Object.create(null) as Record<string, string>;
  for (const part of text ? text.split('&') : []) {
    const split = part.indexOf('=');
    const key = decodeURIComponent((split < 0 ? part : part.slice(0, split)).replaceAll('+', ' '));
    const value = decodeURIComponent((split < 0 ? '' : part.slice(split + 1)).replaceAll('+', ' '));
    if (Object.hasOwn(result, key)) throw new ProtocolError(400, 'INVALID_REQUEST');
    result[key] = value;
  }
  return result;
}
function acceptsJson(header: string | undefined): boolean {
  if (!header) return true;
  const entries = header
    .toLowerCase()
    .split(',')
    .map((part) => {
      const [type, ...params] = part.trim().split(';');
      let q = 1;
      for (const item of params) {
        const value = item.trim();
        if (value.startsWith('q=')) {
          const raw = value.slice(2);
          if (!/^(?:0(?:\.\d{1,3})?|1(?:\.0{1,3})?)$/.test(raw)) return { type, q: 0 };
          q = Number(raw);
        }
      }
      return { type, q };
    });
  for (const type of ['application/json', 'application/*', '*/*']) {
    const matches = entries.filter((entry) => entry.type === type);
    if (matches.length) return Math.max(...matches.map((entry) => entry.q)) > 0;
  }
  return false;
}
export function buildApp(dependencies: {
  clock: Clock;
  ready: () => Promise<boolean>;
  webAuth?: Omit<WebAuthDependencies, 'clock'>;
  nativeAuth?: Omit<NativeAuthDependencies, 'clock'>;
  authOperations?: Omit<AuthOperationDependencies, 'clock'>;
  reauth?: Omit<ReauthDependencies, 'clock'>;
  account?: Omit<AccountDependencies, 'clock'>;
  sessionControls?: Omit<SessionControlDependencies, 'clock'>;
  deletion?: Omit<DeletionDependencies, 'clock'>;
}) {
  let draining = false;
  const app = Fastify({
    logger: false,
    bodyLimit: 65536,
    requestTimeout: 5000,
    connectionTimeout: 5000,
    keepAliveTimeout: 1000,
    genReqId: () => randomUUID(),
    requestIdHeader: false,
    routerOptions: {
      querystringParser: (text) => {
        try {
          return query(text);
        } catch {
          return {};
        }
      },
    },
    trustProxy: false,
  });
  if (dependencies.webAuth)
    registerWebAuth(app, { ...dependencies.webAuth, clock: dependencies.clock });
  if (dependencies.nativeAuth)
    registerNativeAuth(app, { ...dependencies.nativeAuth, clock: dependencies.clock });
  if (dependencies.authOperations)
    registerAuthOperations(app, { ...dependencies.authOperations, clock: dependencies.clock });
  if (dependencies.reauth)
    registerReauthentication(app, { ...dependencies.reauth, clock: dependencies.clock });
  if (dependencies.account)
    registerAccountRoutes(app, { ...dependencies.account, clock: dependencies.clock });
  if (dependencies.sessionControls)
    registerSessionControls(app, { ...dependencies.sessionControls, clock: dependencies.clock });
  if (dependencies.deletion)
    registerDeletion(app, { ...dependencies.deletion, clock: dependencies.clock });
  app.removeContentTypeParser('application/json');
  app.addContentTypeParser('application/json', { parseAs: 'buffer' }, (_request, body, done) => {
    try {
      done(null, parseJson(body));
    } catch {
      done(new ProtocolError(400, 'INVALID_REQUEST'));
    }
  });
  app.addHook('onRequest', async (request, reply) => {
    reply
      .header('Cache-Control', 'no-store')
      .header('Pragma', 'no-cache')
      .header('X-Request-ID', request.id)
      .header('Vary', 'Origin, X-PT-Client');
    const question = request.url.indexOf('?');
    if (question >= 0) {
      try {
        query(request.url.slice(question + 1));
      } catch {
        throw new ProtocolError(400, 'INVALID_REQUEST');
      }
    }
    if (!acceptsJson(request.headers.accept)) throw new ProtocolError(406, 'NOT_ACCEPTABLE');
    if (request.headers['content-encoding'] && request.headers['content-encoding'] !== 'identity')
      throw new ProtocolError(415, 'UNSUPPORTED_MEDIA_TYPE');
    if (
      request.headers['content-type']?.includes('charset=') &&
      !/charset\s*=\s*utf-8(?:\s*;|\s*$)/i.test(request.headers['content-type'])
    )
      throw new ProtocolError(415, 'UNSUPPORTED_MEDIA_TYPE');
  });
  app.setErrorHandler((error, request, reply) => {
    const typed = error instanceof ProtocolError;
    const status = typed
      ? error.status
      : typeof error === 'object' &&
          error !== null &&
          'statusCode' in error &&
          [400, 413, 415].includes(Number(error.statusCode))
        ? Number(error.statusCode)
        : 500;
    const code = typed
      ? error.code
      : status === 413
        ? 'PAYLOAD_TOO_LARGE'
        : status === 415
          ? 'UNSUPPORTED_MEDIA_TYPE'
          : status === 400
            ? 'INVALID_REQUEST'
            : 'INTERNAL_ERROR';
    if (typed && error.retryAfterSeconds !== null)
      reply.header('Retry-After', String(error.retryAfterSeconds));
    reply
      .code(status)
      .header('Vary', 'Origin, X-PT-Client')
      .header('Cache-Control', 'no-store')
      .header('Pragma', 'no-cache')
      .header('X-Request-ID', request.id)
      .header('Vary', 'Origin, X-PT-Client')
      .send(
        Failure.parse({
          error: {
            code,
            message: status === 500 ? 'Request failed' : 'Request cannot be accepted',
            details: [],
            retryAfterSeconds: typed ? error.retryAfterSeconds : null,
          },
          meta: {
            requestId: request.id,
            serverTime: dependencies.clock().toISOString(),
            apiVersion: 'v1',
            replayed: false,
          },
        }),
      );
  });
  app.setNotFoundHandler(() => {
    throw new ProtocolError(404, 'NOT_FOUND');
  });
  app.get('/internal/live', async () => ({ status: 'ok' }));
  app.get('/internal/ready', async (_request, reply) => {
    let ready: boolean;
    try {
      ready = !draining && (await dependencies.ready());
    } catch {
      ready = false;
    }
    return reply.code(ready ? 200 : 503).send({ status: ready ? 'ready' : 'not_ready' });
  });
  app.addHook('preClose', async () => {
    draining = true;
  });
  return {
    app,
    drain: () => {
      draining = true;
    },
  };
}
