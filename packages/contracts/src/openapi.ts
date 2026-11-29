import { z } from 'zod';
import { Id, Instant, Revision, Minor, Quantity, Currency, Secret, Cursor } from './scalars.js';
import { Meta, Failure, Acknowledgement, MutationReceipt, page } from './protocol.js';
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
  ProfilePatch,
  PasswordChangeInput,
  OperationStatusInput,
  SessionControlInput,
  AccountDeleteInput,
  DeletionAccepted,
  DeletionStatusInput,
  DeletionStatus,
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
const accountHeaders = (keyed: boolean, unsafe: boolean) => [
  header('X-PT-Account-ID', ref('Id')),
  {
    ...header('X-PT-Client', { type: 'string', const: 'native' }),
    required: false,
    description: 'Required for native bearer transport; absent for web cookie transport.',
  },
  ...(unsafe
    ? [
        {
          ...header('X-CSRF-Token', ref('Secret')),
          required: false,
          description:
            'Required for web cookie transport together with exact same-origin evidence; absent for native.',
        },
      ]
    : []),
  ...(keyed ? [header('Idempotency-Key', ref('Secret'))] : []),
];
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
        'recover',
        'requestRecovery',
        'RecoveryInput',
        'Flow',
        '202',
        'N: uniform request acknowledgement, no automatic resend or delivery claim',
      ],
      [
        'reset-password',
        'resetPassword',
        'ResetPasswordInput',
        'Acknowledgement',
        '200',
        'S: single recovery proof; use proof-status, then normal login',
      ],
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
            ...(['verify-email', 'reset-password'].includes(path)
              ? [header('Idempotency-Key', ref('Secret'))]
              : []),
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
    '/me/deletion-requests': {
      post: {
        operationId: 'requestAccountDeletion',
        security: [{ webAccess: [] }, { nativeAccess: [] }],
        parameters: accountHeaders(true, true),
        requestBody: body('AccountDeleteInput'),
        description:
          'S-class explicit current-owner/revision/delete-grant shutdown and durable cleanup admission. Server generates requestId; client pre-generates UUIDv4 operationId/key. Accepted is not physical purge. Lost response uses narrow receipt, never password/grant retry.',
        responses: {
          '202': json('DeletionAccepted'),
          '400': failure,
          '401': failure,
          '403': failure,
          '409': failure,
          '429': failure,
          '503': failure,
        },
      },
    },
    ...Object.fromEntries(
      (['web', 'native'] as const).map((transport) => [
        '/auth/' + transport + '/deletion-status',
        {
          post: {
            operationId: 'readDeletionReceipt' + (transport === 'web' ? 'Web' : 'Native'),
            parameters:
              transport === 'web'
                ? [header('X-CSRF-Token', ref('Secret'))]
                : [header('X-PT-Client', { type: 'string', const: 'native' })],
            requestBody: body('DeletionStatusInput'),
            description:
              'Narrow locator/key only, no ordinary session authority or Idempotency-Key header. Same-origin web CSRF or native public marker without bearer/browser metadata. Original24-hour receipt; unknown/wrong/expired pair is unavailable with null times and no identity.',
            responses: {
              '200': json('DeletionStatus'),
              '400': failure,
              '403': failure,
              '429': failure,
              '503': failure,
            },
          },
        },
      ]),
    ),
    '/auth/native/logout': {
      post: {
        operationId: 'logoutNative',
        security: [{ nativeAccess: [] }],
        parameters: [header('X-PT-Client', { type: 'string', const: 'native' })],
        requestBody: body('EmptyInput'),
        description:
          'L-class current-family revocation only. Valid unknown, expired or already-revoked access acknowledgement grants no access; no Idempotency-Key.',
        responses: {
          '204': { description: 'Revocation acknowledged; empty body' },
          '400': failure,
          '401': failure,
          '429': failure,
          '503': failure,
        },
      },
    },
    '/me/sessions': {
      get: {
        operationId: 'listSessions',
        security: [{ webAccess: [] }, { nativeAccess: [] }],
        parameters: [
          ...accountHeaders(false, false),
          {
            name: 'limit',
            in: 'query',
            required: false,
            schema: { type: 'integer', minimum: 1, maximum: 100, default: 50 },
          },
          { name: 'cursor', in: 'query', required: false, schema: ref('Cursor') },
        ],
        description:
          'Owned safe summaries only; issuedAt/ID descending, fixed cutoff, owner/operation/limit-bound 15-minute cursor. Read does not keep sessions alive.',
        responses: {
          '200': json('SessionPage'),
          '400': failure,
          '401': failure,
          '429': failure,
          '503': failure,
        },
      },
    },
    '/me/sessions/{sessionId}/revoke': {
      post: {
        operationId: 'revokeOtherSession',
        security: [{ webAccess: [] }, { nativeAccess: [] }],
        parameters: [
          ...accountHeaders(true, true),
          { name: 'sessionId', in: 'path', required: true, schema: ref('Id') },
        ],
        requestBody: body('SessionControlInput'),
        description:
          'S-class granted noncurrent owned-family revocation. Repeated committed intent acknowledges outcome without replaying response.',
        responses: {
          '200': json('SessionSummary'),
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
    '/me/logout-all': {
      post: {
        operationId: 'logoutAllSessions',
        security: [{ webAccess: [] }, { nativeAccess: [] }],
        parameters: accountHeaders(true, true),
        requestBody: body('SessionControlInput'),
        description:
          'S-class granted all-family revocation including caller; fresh login before ordinary safe outcome lookup.',
        responses: {
          '204': { description: 'Revocation committed; empty body' },
          '400': failure,
          '401': failure,
          '403': failure,
          '409': failure,
          '429': failure,
          '503': failure,
        },
      },
    },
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
    '/me': {
      get: {
        operationId: 'getMe',
        security: [{ webAccess: [] }, { nativeAccess: [] }],
        parameters: accountHeaders(false, false),
        description:
          'Current verified owner only. Native marker or same-origin host cookies; no request owner, token cache or idempotency header.',
        responses: {
          '200': json('User'),
          '400': failure,
          '401': failure,
          '403': failure,
          '429': failure,
          '503': failure,
        },
      },
      patch: {
        operationId: 'updateMe',
        security: [{ webAccess: [] }, { nativeAccess: [] }],
        parameters: accountHeaders(true, true),
        requestBody: body('ProfilePatch'),
        description:
          'R-class display-name-only patch. Web requires same-origin JSON/family CSRF; native requires marker/current bearer without browser credentials. Reconstruct current owned User on replay; no original private DTO cache.',
        responses: {
          '200': json('User'),
          '400': failure,
          '401': failure,
          '403': failure,
          '409': failure,
          '415': failure,
          '429': failure,
          '503': failure,
        },
      },
    },
    '/me/password-change': {
      post: {
        operationId: 'changePassword',
        security: [{ webAccess: [] }, { nativeAccess: [] }],
        parameters: accountHeaders(true, true),
        requestBody: body('PasswordChangeInput'),
        description:
          'S-class exact-action grant and a different policy-valid password. Web requires origin/family CSRF; native marker/current bearer. Revokes all families, clears applicable web credentials and requires normal sign-in. No password/grant retry or session output.',
        responses: {
          '200': json('Acknowledgement'),
          '400': failure,
          '401': failure,
          '403': failure,
          '409': failure,
          '415': failure,
          '429': failure,
          '503': failure,
        },
      },
    },
    '/me/operation-status': {
      post: {
        operationId: 'getOperationStatus',
        security: [{ webAccess: [] }, { nativeAccess: [] }],
        parameters: accountHeaders(false, true),
        requestBody: body('OperationStatusInput'),
        description:
          'Current-owner safe outcome only for implemented updateMe/changePassword operations. No Idempotency-Key header; key is in bounded body. Unsafe web transport still requires origin/family CSRF. Password change requires fresh sign-in before this read.',
        responses: {
          '200': json('MutationReceipt'),
          '400': failure,
          '401': failure,
          '403': failure,
          '415': failure,
          '429': failure,
          '503': failure,
        },
      },
    },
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
        ProfilePatch,
        PasswordChangeInput,
        OperationStatusInput,
        Acknowledgement,
        MutationReceipt,
        Cursor,
        SessionControlInput,
        SessionPage: page(SessionSummary),
        EmptyInput: z.strictObject({}),
        AccountDeleteInput,
        DeletionAccepted,
        DeletionStatusInput,
        DeletionStatus,
      }).map(([name, schema]) => [
        name,
        z.toJSONSchema(schema, { target: 'draft-2020-12', unrepresentable: 'throw' }),
      ]),
    ),
  },
};
