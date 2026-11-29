import {
  LoginInput,
  NativeSession,
  NativeSessionDiscovery,
  Secret,
  NativeRenewInput,
} from '@price-tracker/contracts';
import { createClient, type FetchTransport, type Result } from './transport.js';
import { createAuthFlowClient } from './auth-flows.js';
import { createReauthClient } from './reauth.js';
import { createAccountClient } from './account.js';
export function createNativeAuthClient(options: {
  fetch: FetchTransport;
  base: string;
  timeoutMs?: number;
}) {
  if (options.base === '/api/v1') throw new Error('Native fixed HTTPS API base required');
  const client = (headers: Readonly<Record<string, string>>) =>
    createClient({ ...options, credentials: 'omit', headers: async () => headers });
  // Validate configuration now; no credentials, timers, connection or request.
  client({ 'X-PT-Client': 'native' });
  return {
    flows: createAuthFlowClient({ ...options, transport: 'native' }),
    reauth: createReauthClient({ ...options, transport: 'native' }),
    account: createAccountClient({ ...options, transport: 'native' }),
    async logout(accessSecret: string, signal?: AbortSignal): Promise<Result<never>> {
      const value = Secret.safeParse(accessSecret);
      if (!value.success) return { kind: 'protocol', uncertain: false };
      return client({ 'X-PT-Client': 'native', Authorization: 'Bearer ' + value.data }).request({
        method: 'POST',
        path: '/auth/native/logout',
        body: {},
        expectedStatus: 204,
        decoder: {
          parse(): never {
            throw Error('Logout must be empty');
          },
        },
        ...(signal ? { signal } : {}),
      });
    },
    async renew(input: NativeRenewInput, signal?: AbortSignal): Promise<Result<NativeSession>> {
      const parsed = NativeRenewInput.safeParse(input);
      if (!parsed.success) return { kind: 'protocol', uncertain: false };
      return client({ 'X-PT-Client': 'native' }).request({
        method: 'POST',
        path: '/auth/native/renew',
        body: parsed.data,
        decoder: NativeSession,
        expectedStatus: 200,
        ...(signal ? { signal } : {}),
      });
    },
    async login(input: LoginInput, signal?: AbortSignal): Promise<Result<NativeSession>> {
      const parsed = LoginInput.safeParse(input);
      if (!parsed.success) return { kind: 'protocol', uncertain: false };
      return client({ 'X-PT-Client': 'native' }).request({
        method: 'POST',
        path: '/auth/native/login',
        body: parsed.data,
        decoder: NativeSession,
        expectedStatus: 200,
        ...(signal ? { signal } : {}),
      });
    },
    async discover(
      accessSecret: string,
      signal?: AbortSignal,
    ): Promise<Result<NativeSessionDiscovery>> {
      const parsed = Secret.safeParse(accessSecret);
      if (!parsed.success) return { kind: 'protocol', uncertain: false };
      return client({ 'X-PT-Client': 'native', Authorization: 'Bearer ' + parsed.data }).request({
        method: 'GET',
        path: '/auth/native/session',
        decoder: NativeSessionDiscovery,
        expectedStatus: 200,
        ...(signal ? { signal } : {}),
      });
    },
  };
}
