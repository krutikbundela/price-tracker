import { z } from 'zod';
import {
  Id,
  Secret,
  Cursor,
  User,
  SessionSummary,
  page,
  ProfilePatch,
  PasswordChangeInput,
  SessionControlInput,
  AccountDeleteInput,
  DeletionAccepted,
  OperationStatusInput,
  MutationReceipt,
  Acknowledgement,
} from '@price-tracker/contracts';
import { createClient, type FetchTransport, type Result, type Decoder } from './transport.js';
import { asReadResult } from './read-result.js';
export type AccountOperation =
  'updateMe' | 'changePassword' | 'revokeOtherSession' | 'logoutAllSessions';
export interface AccountContext {
  accountId: string;
  accessSecret?: string;
  csrfToken?: string;
  idempotencyKey?: string;
  signal?: AbortSignal;
}
const operations = z.enum([
  'updateMe',
  'changePassword',
  'revokeOtherSession',
  'logoutAllSessions',
]);
const sessionQuery = z.strictObject({
  limit: z.int().min(1).max(100).optional(),
  cursor: Cursor.optional(),
});
/** No retained tokens, global storage, fetch at construction, retries or renewal. */
export function createAccountClient(options: {
  fetch: FetchTransport;
  base: string;
  transport: 'web' | 'native';
  timeoutMs?: number;
}) {
  if (
    !['web', 'native'].includes(options.transport) ||
    (options.transport === 'web') !== (options.base === '/api/v1')
  )
    throw Error('Explicit account transport/base required');
  const client = (headers: Readonly<Record<string, string>>) =>
    createClient({
      ...options,
      credentials: options.transport === 'web' ? 'same-origin' : 'omit',
      headers: async () => headers,
    });
  client({});
  function headers(
    context: AccountContext,
    write: boolean,
    key: boolean,
  ): Record<string, string> | null {
    if (
      !Id.safeParse(context.accountId).success ||
      (key
        ? !Secret.safeParse(context.idempotencyKey).success
        : context.idempotencyKey !== undefined)
    )
      return null;
    if (options.transport === 'web') {
      if (
        context.accessSecret !== undefined ||
        (write
          ? !Secret.safeParse(context.csrfToken).success
          : context.csrfToken !== undefined && !Secret.safeParse(context.csrfToken).success)
      )
        return null;
    } else if (!Secret.safeParse(context.accessSecret).success || context.csrfToken !== undefined)
      return null;
    return {
      'X-PT-Account-ID': context.accountId,
      ...(options.transport === 'web'
        ? write
          ? { 'X-CSRF-Token': context.csrfToken ?? '' }
          : { 'X-PT-Web-Request': '1' }
        : { 'X-PT-Client': 'native', Authorization: 'Bearer ' + context.accessSecret }),
      ...(key ? { 'Idempotency-Key': context.idempotencyKey ?? '' } : {}),
    };
  }
  function ownedUser(owner: string): Decoder<User> {
    return {
      parse(value) {
        const user = User.parse(value);
        if (user.id !== owner) throw Error('Owner mismatch');
        return user;
      },
    };
  }
  async function call<T>(
    method: 'GET' | 'POST' | 'PATCH',
    path: string,
    body: unknown,
    decoder: Decoder<T>,
    status: 200 | 202 | 204,
    context: AccountContext,
    key = false,
    query?: Record<string, string>,
  ): Promise<Result<T>> {
    const h = headers(context, method !== 'GET', key);
    if (!h) return { kind: 'protocol', uncertain: false };
    return client(h).request({
      method,
      path,
      decoder,
      expectedStatus: status,
      ...(body === undefined ? {} : { body }),
      ...(query ? { query } : {}),
      ...(context.signal ? { signal: context.signal } : {}),
    });
  }
  const invalid = () => Promise.resolve({ kind: 'protocol', uncertain: false } as const);
  return {
    getMe(context: AccountContext) {
      return call('GET', '/me', undefined, ownedUser(context.accountId), 200, context);
    },
    updateMe(input: ProfilePatch, context: AccountContext) {
      const p = ProfilePatch.safeParse(input);
      return p.success
        ? call('PATCH', '/me', p.data, ownedUser(context.accountId), 200, context, true)
        : invalid();
    },
    changePassword(input: PasswordChangeInput, context: AccountContext) {
      const p = PasswordChangeInput.safeParse(input);
      return p.success
        ? call('POST', '/me/password-change', p.data, Acknowledgement, 200, context, true)
        : invalid();
    },
    listSessions(input: { limit?: number; cursor?: string }, context: AccountContext) {
      const p = sessionQuery.safeParse(input);
      if (!p.success) return invalid();
      const decoder = {
        parse(value: unknown) {
          const result = page(SessionSummary).parse(value);
          if (
            result.items.length > (p.data.limit ?? 50) ||
            new Set(result.items.map((x) => x.id)).size !== result.items.length
          )
            throw Error('Session page bound');
          return result;
        },
      };
      return call('GET', '/me/sessions', undefined, decoder, 200, context, false, {
        ...(p.data.limit === undefined ? {} : { limit: String(p.data.limit) }),
        ...(p.data.cursor ? { cursor: p.data.cursor } : {}),
      });
    },
    revokeSession(sessionId: string, input: SessionControlInput, context: AccountContext) {
      const id = Id.safeParse(sessionId),
        p = SessionControlInput.safeParse(input);
      if (!id.success || !p.success) return invalid();
      return call(
        'POST',
        '/me/sessions/' + id.data + '/revoke',
        p.data,
        {
          parse(value) {
            const summary = SessionSummary.parse(value);
            if (summary.id !== id.data || summary.state !== 'revoked' || summary.current)
              throw Error('Revocation response mismatch');
            return summary;
          },
        },
        200,
        context,
        true,
      );
    },
    logoutAll(input: SessionControlInput, context: AccountContext) {
      const p = SessionControlInput.safeParse(input);
      return p.success
        ? call(
            'POST',
            '/me/logout-all',
            p.data,
            {
              parse(): never {
                throw Error('Logout-all must be empty');
              },
            },
            204,
            context,
            true,
          )
        : invalid();
    },
    requestDeletion(input: AccountDeleteInput, context: AccountContext) {
      const p = AccountDeleteInput.safeParse(input);
      if (!p.success) return invalid();
      return call(
        'POST',
        '/me/deletion-requests',
        p.data,
        {
          parse(value) {
            const result = DeletionAccepted.parse(value);
            if (result.operationId !== p.data.operationId) throw Error('Deletion locator mismatch');
            return result;
          },
        },
        202,
        context,
        true,
      );
    },
    async operationStatus(
      input: { operation: AccountOperation; idempotencyKey: string },
      context: AccountContext,
    ): Promise<Result<MutationReceipt>> {
      const p = OperationStatusInput.safeParse(input);
      if (!p.success || !operations.safeParse(p.data.operation).success) return invalid();
      return asReadResult(
        await call(
          'POST',
          '/me/operation-status',
          p.data,
          {
            parse(value) {
              const result = MutationReceipt.parse(value);
              if (
                result.operation !== p.data.operation ||
                (p.data.operation !== 'updateMe' &&
                  (result.resourceId !== null || result.resourceRevision !== null)) ||
                (result.resourceId !== null && result.resourceId !== context.accountId)
              )
                throw Error('Receipt binding mismatch');
              if (
                result.state === 'completed' &&
                result.originalStatus !== (p.data.operation === 'logoutAllSessions' ? 204 : 200)
              )
                throw Error('Receipt status mismatch');
              return result;
            },
          },
          200,
          context,
        ),
        (receipt, meta) =>
          receipt.state === 'unavailable' ||
          (receipt.expiresAt !== null &&
            Date.parse(receipt.expiresAt) > Date.parse(meta.serverTime)),
      );
    },
  };
}
