import {
  SignupInput,
  ResendInput,
  VerifyEmailInput,
  ProofStatusInput,
  Flow,
  Acknowledgement,
  MutationReceipt,
  Secret,
} from '@price-tracker/contracts';
import { createClient, type FetchTransport, type Decoder, type Result } from './transport.js';
export interface AuthFlowContext {
  csrfToken?: string;
  receiptKey?: string;
  signal?: AbortSignal;
}
export function createAuthFlowClient(options: {
  fetch: FetchTransport;
  base: string;
  transport: 'web' | 'native';
  timeoutMs?: number;
}) {
  if (
    !['web', 'native'].includes(options.transport) ||
    (options.transport === 'web') !== (options.base === '/api/v1')
  )
    throw Error('Explicit auth transport/base required');
  const client = (headers: Readonly<Record<string, string>>) =>
    createClient({
      ...options,
      credentials: options.transport === 'web' ? 'same-origin' : 'omit',
      headers: async () => headers,
    });
  client({}); // Configuration only; no request/storage/timer.
  function call<T>(
    path: string,
    input: unknown,
    schema: { safeParse(input: unknown): { success: true; data: unknown } | { success: false } },
    decoder: Decoder<T>,
    expectedStatus: 200 | 202,
    context: AuthFlowContext = {},
    proof = false,
  ): Promise<Result<T>> {
    const parsed = schema.safeParse(input);
    if (
      !parsed.success ||
      (options.transport === 'web'
        ? !Secret.safeParse(context.csrfToken).success
        : context.csrfToken !== undefined) ||
      (proof ? !Secret.safeParse(context.receiptKey).success : context.receiptKey !== undefined)
    )
      return Promise.resolve({ kind: 'protocol', uncertain: false });
    return client({
      ...(options.transport === 'native'
        ? { 'X-PT-Client': 'native' }
        : { 'X-CSRF-Token': context.csrfToken ?? '' }),
      ...(proof ? { 'Idempotency-Key': context.receiptKey ?? '' } : {}),
    }).request({
      method: 'POST',
      path: `/auth/${options.transport}/${path}`,
      body: parsed.data,
      decoder,
      expectedStatus,
      ...(context.signal ? { signal: context.signal } : {}),
    });
  }
  return {
    signup(input: SignupInput, context?: AuthFlowContext) {
      return call('signup', input, SignupInput, Flow, 202, context);
    },
    resend(input: ResendInput, context?: AuthFlowContext) {
      return call('resend', input, ResendInput, Flow, 202, context);
    },
    verifyEmail(input: VerifyEmailInput, context?: AuthFlowContext) {
      return call('verify-email', input, VerifyEmailInput, Acknowledgement, 200, context, true);
    },
    proofStatus(input: ProofStatusInput, context?: AuthFlowContext) {
      return call('proof-status', input, ProofStatusInput, MutationReceipt, 200, context);
    },
  };
}
