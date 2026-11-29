import {
  WebBootstrap,
  WebSession,
  WebLoginInput,
  RenewInput,
  WebLogoutInput,
  Secret,
  Id,
  type LoginInput,
} from '@price-tracker/contracts';
import {
  createAuthFlowClient,
  createReauthClient,
  createAccountClient,
  type FetchTransport,
  type Result,
  type Request,
} from '@price-tracker/api-client';
import { createWebTransport } from '../../transport.js';
export interface WebAuthPort {
  bootstrap(signal: AbortSignal): Promise<Result<WebBootstrap>>;
  renew(operationId: string, csrf: string, signal: AbortSignal): Promise<Result<WebSession>>;
  login(
    input: LoginInput,
    revision: string,
    csrf: string,
    signal: AbortSignal,
  ): Promise<Result<WebSession>>;
  privateRequest<T>(input: Request<T>, owner: string, csrf: string): Promise<Result<T>>;
}
export interface WebLogoutPort {
  bootstrap(signal: AbortSignal): Promise<Result<WebBootstrap>>;
  logout(revision: string, csrf: string, signal: AbortSignal): Promise<Result<never>>;
}
/** All auth context is per call and memory-only. Construction performs no request. */
export function createWebAuthTransport(fetch: FetchTransport): WebAuthPort &
  WebLogoutPort & {
    flows: ReturnType<typeof createAuthFlowClient>;
    reauth: ReturnType<typeof createReauthClient>;
    account: ReturnType<typeof createAccountClient>;
  } {
  const client = (headers: Readonly<Record<string, string>>) =>
    createWebTransport(fetch, async () => headers);
  return {
    flows: createAuthFlowClient({ fetch, base: '/api/v1', transport: 'web', timeoutMs: 20000 }),
    reauth: createReauthClient({ fetch, base: '/api/v1', transport: 'web', timeoutMs: 20000 }),
    account: createAccountClient({ fetch, base: '/api/v1', transport: 'web', timeoutMs: 20000 }),
    logout(revision, csrf, signal) {
      const value = WebLogoutInput.safeParse({ expectedContextRevision: revision });
      if (!value.success || !Secret.safeParse(csrf).success)
        return Promise.resolve({ kind: 'protocol', uncertain: false });
      return client({ 'X-CSRF-Token': csrf }).request({
        method: 'POST',
        path: '/auth/web/logout',
        body: value.data,
        expectedStatus: 204,
        decoder: {
          parse(): never {
            throw Error('Logout must be empty');
          },
        },
        signal,
      });
    },
    bootstrap(signal) {
      return client({ 'X-PT-Web-Request': '1' }).request({
        method: 'GET',
        path: '/auth/web/bootstrap',
        decoder: WebBootstrap,
        expectedStatus: 200,
        signal,
      });
    },
    renew(operationId, csrf, signal) {
      const body = RenewInput.safeParse({ operationId });
      if (!body.success || !Secret.safeParse(csrf).success)
        return Promise.resolve({ kind: 'protocol', uncertain: false });
      return client({ 'X-CSRF-Token': csrf }).request({
        method: 'POST',
        path: '/auth/web/renew',
        body: body.data,
        decoder: WebSession,
        expectedStatus: 200,
        signal,
      });
    },
    login(input, revision, csrf, signal) {
      const body = WebLoginInput.safeParse({ ...input, expectedContextRevision: revision });
      if (!body.success || !Secret.safeParse(csrf).success)
        return Promise.resolve({ kind: 'protocol', uncertain: false });
      return client({ 'X-CSRF-Token': csrf }).request({
        method: 'POST',
        path: '/auth/web/login',
        body: body.data,
        decoder: WebSession,
        expectedStatus: 200,
        signal,
      });
    },
    privateRequest(input, owner, csrf) {
      if (
        !Id.safeParse(owner).success ||
        (input.method !== 'GET' && !Secret.safeParse(csrf).success)
      )
        return Promise.resolve({ kind: 'protocol', uncertain: false });
      return client({
        'X-PT-Account-ID': owner,
        ...(input.method === 'GET' ? {} : { 'X-CSRF-Token': csrf }),
      }).request(input);
    },
  };
}
