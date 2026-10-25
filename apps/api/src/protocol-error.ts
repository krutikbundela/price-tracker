import type { Failure } from '@price-tracker/contracts';
export class ProtocolError extends Error {
  constructor(
    readonly status: number,
    readonly code: Failure['error']['code'],
    readonly retryAfterSeconds: number | null = null,
  ) {
    super(code);
  }
}
