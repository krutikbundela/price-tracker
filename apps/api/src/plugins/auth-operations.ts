import type { FastifyInstance } from 'fastify';
import {
  success,
  SignupInput,
  ResendInput,
  VerifyEmailInput,
  ProofStatusInput,
  Flow,
  Acknowledgement,
  MutationReceipt,
  WebSession,
  NativeSession,
  Secret,
  RecoveryInput,
  ResetPasswordInput,
} from '@price-tracker/contracts';
import {
  AuthServiceError,
  nativePresentation,
  type BrowserAuthService,
  type NativeAuthService,
  type RegistrationService,
  type EmailProofService,
  type RenewalService,
  type RecoveryService,
  type PasswordResetService,
  type resendAuthFlow,
} from '@price-tracker/server';
import { authRoutes, type AuthRouteDependencies } from './auth-routes.js';

export interface AuthOperationDependencies extends AuthRouteDependencies {
  browser: Pick<BrowserAuthService, 'authorizePublic' | 'completeRenewal'>;
  native: Pick<NativeAuthService, 'completeRenewal'>;
  registration: Pick<RegistrationService, 'request' | 'resend'>;
  proof: Pick<EmailProofService, 'verify' | 'status'>;
  renewal: Pick<RenewalService, 'renew'>;
  recovery?: {
    request: RecoveryService['request'];
    resend: (
      ticket: Parameters<typeof resendAuthFlow>[1],
      raw: unknown,
    ) => ReturnType<typeof resendAuthFlow>;
    reset: PasswordResetService['verify'];
  };
}
const baseOperations = ['signup', 'resend', 'verify-email', 'proof-status', 'renew'] as const;
function fail(result: { status: string; retryAfterSeconds?: number }): never {
  switch (result.status) {
    case 'invalid':
      throw new AuthServiceError(400, 'PROOF_INVALID');
    case 'disabled':
      throw new AuthServiceError(503, 'CAPABILITY_UNAVAILABLE');
    case 'limited':
      throw new AuthServiceError(429, 'RATE_LIMITED', result.retryAfterSeconds ?? 1);
    case 'conflict':
      throw new AuthServiceError(409, 'IDEMPOTENCY_CONFLICT');
    case 'in_progress':
      throw new AuthServiceError(409, 'OPERATION_IN_PROGRESS', result.retryAfterSeconds ?? 1);
    case 'already_committed':
      throw new AuthServiceError(409, 'OPERATION_ALREADY_COMMITTED');
    default:
      throw new AuthServiceError(503, 'SERVICE_UNAVAILABLE');
  }
}
function parsed<T>(
  schema: { safeParse(input: unknown): { success: true; data: T } | { success: false } },
  input: unknown,
): T {
  const value = schema.safeParse(input);
  if (!value.success) throw new AuthServiceError(400, 'INVALID_REQUEST');
  return value.data;
}
export function registerAuthOperations(
  app: FastifyInstance,
  dependencies: AuthOperationDependencies,
) {
  const operations = dependencies.recovery
    ? ([...baseOperations, 'recover', 'reset-password'] as const)
    : baseOperations;
  const paths = ['web', 'native'].flatMap((t) => operations.map((op) => `/api/v1/auth/${t}/${op}`));
  const { ticket, meta, guarded } = authRoutes(
    app,
    dependencies,
    paths,
    ['/api/v1/auth/web/renew', '/api/v1/auth/native/renew'],
    [
      'POST /api/v1/auth/web/verify-email',
      'POST /api/v1/auth/native/verify-email',
      ...(dependencies.recovery
        ? ['POST /api/v1/auth/web/reset-password', 'POST /api/v1/auth/native/reset-password']
        : []),
    ],
  );
  for (const transport of ['web', 'native'] as const) {
    for (const operation of operations) {
      app.post(`/api/v1/auth/${transport}/${operation}`, async (request, reply) =>
        guarded(reply, async () => {
          // Renewal performs its own complete transport/proof and actual-family
          // classification. A preclassified anonymous ticket would be incorrect.
          if (operation === 'renew') {
            const credentials = await dependencies.renewal.renew(ticket(request), {
              transport,
              headers: request.headers,
              body: request.body,
            });
            if (transport === 'native') {
              const data = await dependencies.native.completeRenewal(credentials);
              return success(NativeSession).parse({
                data,
                meta: meta(request, credentials.replayed),
              });
            }
            const result = await dependencies.browser.completeRenewal(request.headers, credentials);
            const envelope = success(WebSession).parse({
              data: result.data,
              meta: meta(request, credentials.replayed),
            });
            reply.header('Set-Cookie', [...result.cookies]);
            return envelope;
          }
          if (transport === 'web') await dependencies.browser.authorizePublic(request.headers);
          else nativePresentation(request.headers, 'public');
          const admitted = ticket(request);
          if (operation === 'recover') {
            if (!dependencies.recovery) throw new AuthServiceError(503, 'CAPABILITY_UNAVAILABLE');
            const result = await dependencies.recovery.request(
              admitted,
              parsed(RecoveryInput, request.body),
            );
            if (result.status !== 'accepted') fail(result);
            return reply
              .code(202)
              .send(success(Flow).parse({ data: result.flow, meta: meta(request) }));
          }
          if (operation === 'reset-password') {
            if (!dependencies.recovery) throw new AuthServiceError(503, 'CAPABILITY_UNAVAILABLE');
            const result = await dependencies.recovery.reset(
              admitted,
              parsed(ResetPasswordInput, request.body),
              { transport, receiptKey: parsed(Secret, request.headers['idempotency-key']) },
            );
            if (result.status !== 'verified') fail(result);
            return success(Acknowledgement).parse({
              data: result.acknowledgement,
              meta: meta(request),
            });
          }
          if (operation === 'signup' || operation === 'resend') {
            const result =
              operation === 'signup'
                ? await dependencies.registration.request(
                    admitted,
                    parsed(SignupInput, request.body),
                  )
                : await (dependencies.recovery ?? dependencies.registration).resend(
                    admitted,
                    parsed(ResendInput, request.body),
                  );
            if (result.status !== 'accepted') fail(result);
            const envelope = success(Flow).parse({ data: result.flow, meta: meta(request) });
            return reply.code(202).send(envelope);
          }
          if (operation === 'verify-email') {
            const body = parsed(VerifyEmailInput, request.body),
              receiptKey = parsed(Secret, request.headers['idempotency-key']);
            const result = await dependencies.proof.verify(admitted, body, {
              transport,
              receiptKey,
            });
            if (result.status !== 'verified') fail(result);
            return success(Acknowledgement).parse({
              data: result.acknowledgement,
              meta: meta(request),
            });
          }
          const result = await dependencies.proof.status(
            admitted,
            parsed(ProofStatusInput, request.body),
            transport,
          );
          if (result.status !== 'ok') fail(result);
          return success(MutationReceipt).parse({ data: result.receipt, meta: meta(request) });
        }),
      );
    }
  }
}
