import type { FastifyRequest } from 'fastify';
import { TrustedProxyPolicy, type ClientNetwork } from '@price-tracker/server';

export function requestClientNetwork(
  request: Pick<FastifyRequest, 'raw' | 'headers'>,
  policy: TrustedProxyPolicy,
): ClientNetwork {
  // req.ip may already reflect framework forwarding settings; authority is the socket.
  return policy.resolve(request.raw.socket.remoteAddress, request.headers['x-forwarded-for']);
}
