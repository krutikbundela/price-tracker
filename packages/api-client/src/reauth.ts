import { ReauthInput, ActionGrant, Secret, Id } from '@price-tracker/contracts';
import { createClient, type FetchTransport, type Result } from './transport.js';
export interface ReauthContext {
  accountId: string;
  accessSecret?: string;
  csrfToken?: string;
  signal?: AbortSignal;
}
export function createReauthClient(options: {
  fetch: FetchTransport;
  base: string;
  transport: 'web' | 'native';
  timeoutMs?: number;
}) {
  if (
    !['web', 'native'].includes(options.transport) ||
    (options.transport === 'web') !== (options.base === '/api/v1')
  )
    throw Error('Explicit reauthentication transport required');
  const client = (headers: Readonly<Record<string, string>>) =>
    createClient({
      ...options,
      credentials: options.transport === 'web' ? 'same-origin' : 'omit',
      headers: async () => headers,
    });
  client({});
  return {
    async issue(input: ReauthInput, context: ReauthContext): Promise<Result<ActionGrant>> {
      const parsed = ReauthInput.safeParse(input);
      if (
        !parsed.success ||
        !Id.safeParse(context.accountId).success ||
        (options.transport === 'web'
          ? !Secret.safeParse(context.csrfToken).success || context.accessSecret !== undefined
          : !Secret.safeParse(context.accessSecret).success || context.csrfToken !== undefined)
      )
        return { kind: 'protocol', uncertain: false };
      return client({
        'X-PT-Account-ID': context.accountId,
        ...(options.transport === 'web'
          ? { 'X-CSRF-Token': context.csrfToken ?? '' }
          : { 'X-PT-Client': 'native', Authorization: 'Bearer ' + context.accessSecret }),
      }).request({
        method: 'POST',
        path: `/auth/${options.transport}/reauth`,
        body: parsed.data,
        expectedStatus: 200,
        decoder: {
          parse(value) {
            const response = ActionGrant.parse(value);
            if (JSON.stringify(response.target) !== JSON.stringify(parsed.data.target))
              throw Error('Action target mismatch');
            return response;
          },
        },
        ...(context.signal ? { signal: context.signal } : {}),
      });
    },
  };
}
