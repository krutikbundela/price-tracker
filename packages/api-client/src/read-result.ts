import type { Result } from './transport.js';
import type { Meta } from '@price-tracker/contracts';
/** Only exact documented Read operations may use this projection. A failed
 * receipt read conveys no new mutation outcome and cannot authorize a retry. */
export function asReadResult<T>(
  result: Result<T>,
  valid?: (value: T, meta: Meta) => boolean,
): Result<T> {
  if (result.kind === 'success' && valid && !valid(result.data, result.meta))
    return { kind: 'protocol', uncertain: false };
  if (result.kind === 'uncertain')
    return result.reason === 'cancelled'
      ? { kind: 'cancelled', uncertain: false }
      : { kind: 'network', reason: result.reason, uncertain: false };
  if (result.kind === 'api' || result.kind === 'protocol') return { ...result, uncertain: false };
  return result;
}
