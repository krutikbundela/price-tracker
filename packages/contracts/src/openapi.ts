import { z } from 'zod';
import { Id, Instant, Revision, Minor, Quantity, Currency, Secret } from './scalars.js';
import { Meta, Failure, Acknowledgement, MutationReceipt } from './protocol.js';
import {
  SignupInput,
  Flow,
  ResendInput,
  VerifyEmailInput,
  ProofStatusInput,
  LoginInput,
  WebLoginInput,
  WebLogoutInput,
  RenewInput,
  NativeRenewInput,
  User,
  SessionSummary,
  WebBootstrap,
  WebSession,
  NativeSession,
  NativeSessionDiscovery,
  GrantTarget,
  ReauthInput,
  ActionGrant,
  RecoveryInput,
  ResetPasswordInput,
} from './auth.js';

const ref = (name: string) => ({ $ref: '#/components/schemas/' + name });
const json = (name: string) => ({
  description: 'Validated response',
  content: {
    'application/json': {
      schema: {
        type: 'object',
        additionalProperties: false,
        required: ['data', 'meta'],
        properties: { data: ref(name), meta: ref('Meta') },
      },
    },
  },
});
const failure = {
  description: 'Safe failure',
  content: { 'application/json': { schema: ref('Failure') } },
};
const header = (name: string, schema: object) => ({ name, in: 'header', required: true, schema });
const body = (name: string) => ({
  required: true,
  content: { 'application/json': { schema: ref(name) } },
});

function additionalAuthPaths(): Record<string, object> {
  const paths: Record<string, object> = {};
  for (const transport of ['web', 'native'] as const) {
    const suffix = transport === 'web' ? 'Web' : 'Native';
    for (const [path, stem, input, output, status, recovery] of [
      ['signup', 'requestSignup', 'SignupInput', 'Flow', '202', 'N: deliberate new action only'],
      ['resend', 'resendProof', 'ResendInput', 'Flow', '202', 'N: no automatic resend'],
      [
        'verify-email',
        'verifyEmail',
        'VerifyEmailInput',
        'Acknowledgement',
        '200',
        'S: single proof consumption; use narrow proof-status after uncertainty',
      ],
      [
        'proof-status',
        'readProofOutcome',
        'ProofStatusInput',
        'MutationReceipt',
        '200',
        'Narrow flow+receipt capability; no identity or resource IDs',
      ],
      [
        'renew',
        'renewSession',
        transport === 'web' ? 'RenewInput' : 'NativeRenewInput',
        transport === 'web' ? 'WebSession' : 'NativeSession',
        '200',
        'T: one saved operation, bounded 60-second encrypted replay, no ordinary idempotency or access fallback',
      ],
    ]) {
      if (!path || !stem || !input || !output || !status || !recovery)
        throw Error('Auth operation inventory');
      paths[`/auth/${transport}/${path}`] = {
        post: {
          operationId: stem + suffix,
          requestBody: body(input),
          parameters: [
            transport === 'web'
              ? header('X-CSRF-Token', ref('Secret'))
              : header('X-PT-Client', { type: 'string', const: 'native' }),
            ...(path === 'verify-email' ? [header('Idempotency-Key', ref('Secret'))] : []),
          ],
          description: `${recovery}. Explicit ${transport} transport only; no-store including failures. ${
            transport === 'web'
              ? 'Same-origin JSON and current bootstrap/session CSRF; raw credentials are cookies only.'
              : 'No browser metadata, app cookies or prior bearer on public/renewal operations.'
          }`,
          responses: {
            [status]: json(output),
            '400': failure,
            '403': failure,
            '409': failure,
            '429': failure,
            '503': failure,
            ...(path === 'renew' ? { '401': failure } : {}),
          },
        },
      };
    }
  }
  return paths;
}

export const openapi = {
  openapi: '3.1.1',
  info: { title: 'Price Tracker — foundation schemas', version: '0.1.0' },
  servers: [{ url: '/api/v1' }],
  paths: {
    ...Object.fromEntries(
      ['web', 'native'].map((transport) => [
        `/auth/${transport}/reauth`,
        {
          post: {
            operationId: transport === 'web' ? 'issueActionGrantWeb' : 'issueActionGrantNative',
            requestBody: body('ReauthInput'),
            security: [transport === 'web' ? { webAccess: [] } : { nativeAccess: [] }],
            parameters: [
              header('X-PT-Account-ID', ref('Id')),
              transport === 'web'
                ? header('X-CSRF-Token', ref('Secret'))
                : header('X-PT-Client', { type: 'string', const: 'native' }),
            ],
            description:
              'Scoped current access and fresh password; N-class secret issuance, no automatic retry or ordinary replay cache. One five-minute action/target/revision-bound grant, memory only. Web requires same-origin family CSRF; native rejects browser metadata/cookies. Unimplemented target modules fail capability-unavailable.',
            responses: {
              '200': json('ActionGrant'),
              '400': failure,
              '401': failure,
              '403': failure,
              '404': failure,
              '409': failure,
              '429': failure,
              '503': failure,
            },
          },
        },
      ]),
    ),
    ...additionalAuthPaths(),
    '/auth/native/login': {
      post: {
        operationId: 'loginNative',
        requestBody: body('LoginInput'),
        parameters: [header('X-PT-Client', { type: 'string', const: 'native' })],
        description:
          'Explicit native public transport only; no browser metadata, app auth cookies or prior bearer. No automatic password replay.',
        responses: {
          '200': json('NativeSession'),
          '400': failure,
          '401': failure,
          '429': failure,
          '503': failure,
        },
      },
    },
    '/auth/native/session': {
      get: {
        operationId: 'discoverNativeSession',
        security: [{ nativeAccess: [] }],
        parameters: [header('X-PT-Client', { type: 'string', const: 'native' })],
        description:
          'Native access only; account-scope discovery exception. No credentials are returned in the discovery DTO.',
        responses: {
          '200': json('NativeSessionDiscovery'),
          '400': failure,
          '401': failure,
          '429': failure,
          '503': failure,
        },
      },
    },
    '/auth/web/bootstrap': {
      get: {
        operationId: 'bootstrapWeb',
        parameters: [header('X-PT-Web-Request', { const: '1', type: 'string' })],
        description:
          'Exact same-origin Fetch Metadata, or Origin/Referer fallback; host-only context cookies. No private authority from context alone.',
        responses: {
          '200': json('WebBootstrap'),
          '400': failure,
          '403': failure,
          '429': failure,
          '503': failure,
        },
      },
    },
    '/auth/web/login': {
      post: {
        operationId: 'loginWeb',
        requestBody: body('WebLoginInput'),
        parameters: [header('X-CSRF-Token', ref('Secret'))],
        description:
          'Exact same-origin JSON and bootstrap/session CSRF, context revision fencing. Access/renewal are only Secure HttpOnly host cookies; no automatic replay.',
        responses: {
          '200': json('WebSession'),
          '400': failure,
          '401': failure,
          '403': failure,
          '409': failure,
          '429': failure,
          '503': failure,
        },
      },
    },
    '/auth/web/logout': {
      post: {
        operationId: 'logoutWeb',
        requestBody: body('WebLogoutInput'),
        parameters: [header('X-CSRF-Token', ref('Secret'))],
        description:
          'Exact same-origin JSON/CSRF; fences pending login even without valid access. Clears applicable cookies after confirmed revocation.',
        responses: {
          '204': { description: 'No content' },
          '400': failure,
          '403': failure,
          '409': failure,
          '429': failure,
          '503': failure,
        },
      },
    },
  },
  components: {
    securitySchemes: {
      nativeAccess: { type: 'http', scheme: 'bearer', bearerFormat: 'opaque' },
      webAccess: { type: 'apiKey', in: 'cookie', name: '__Host-pt-access' },
    },
    schemas: Object.fromEntries(
      Object.entries({
        Id,
        Secret,
        Instant,
        Revision,
        Minor,
        Quantity,
        Currency,
        Meta,
        Failure,
        SignupInput,
        Flow,
        ResendInput,
        VerifyEmailInput,
        ProofStatusInput,
        LoginInput,
        WebLoginInput,
        WebLogoutInput,
        RenewInput,
        NativeRenewInput,
        User,
        SessionSummary,
        WebBootstrap,
        WebSession,
        NativeSession,
        NativeSessionDiscovery,
        GrantTarget,
        ReauthInput,
        ActionGrant,
        RecoveryInput,
        ResetPasswordInput,
        Acknowledgement,
        MutationReceipt,
      }).map(([name, schema]) => [
        name,
        z.toJSONSchema(schema, { target: 'draft-2020-12', unrepresentable: 'throw' }),
      ]),
    ),
  },
};
