import type { AuthCrypto } from './crypto.js';
import type { Transport } from './session-transport.js';

// Opaque lookup has no client-supplied owner/session locator. SQL joins and
// current epoch/transport/rotation checks bind the digest to its actual owner.
export function sessionFingerprints(
  crypto: AuthCrypto,
  kind: 'access' | 'renewal',
  transport: Transport,
  secret: string,
) {
  return crypto.fingerprints(
    kind === 'access' ? 'session_access' : 'session_renewal',
    {
      ownerId: null,
      recordId: null,
      securityEpoch: null,
      revision: null,
      transport,
      context: 'session_' + kind + '_lookup_v1',
    },
    secret,
  );
}
