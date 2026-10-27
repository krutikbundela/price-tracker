import type { DigestBinding } from './keyring.js';
export const webLookupBinding = (kind: 'context' | 'preauth'): DigestBinding => ({
  ownerId: null,
  recordId: null,
  securityEpoch: null,
  revision: null,
  transport: 'web',
  context: kind === 'context' ? 'browser_context_lookup_v1' : 'preauth_context_lookup_v1',
});
export function webCsrfBinding(
  proof:
    | { kind: 'preauth'; id: string; revision: string }
    | { kind: 'session'; id: string; ownerId: string; epoch: string; revision: string },
): DigestBinding {
  return {
    ownerId: proof.kind === 'session' ? proof.ownerId : null,
    recordId: proof.id,
    securityEpoch: proof.kind === 'session' ? proof.epoch : null,
    revision: proof.revision,
    transport: 'web',
    context: proof.kind === 'session' ? 'session_csrf_v1' : 'preauth_csrf_v1',
  };
}
