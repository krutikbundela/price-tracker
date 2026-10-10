import { z } from 'zod';
import { Id } from '@price-tracker/contracts';
import { readProtectedJson } from '../configuration.js';
export const ProbeRecord = z.strictObject({
  schemaVersion: z.literal(1),
  instance: Id,
  runId: Id,
  pid: z.int().positive(),
  port: z.int().min(1).max(65535),
  nonce: z.string().regex(/^[a-f0-9]{64}$/),
});
export async function probeWorker(
  file: string,
  instance: string,
  repositoryRoot: string,
): Promise<boolean> {
  try {
    Id.parse(instance);
    const record = ProbeRecord.parse(await readProtectedJson(file, repositoryRoot));
    if (record.instance !== instance) return false;
    const response = await fetch('http://127.0.0.1:' + record.port + '/probe', {
      headers: { 'X-PT-Probe': record.nonce },
      signal: AbortSignal.timeout(3000),
      redirect: 'error',
    });
    if (response.status !== 200 || response.headers.get('cache-control') !== 'no-store')
      return false;
    const actual = z
      .strictObject({ instance: Id, pid: z.int().positive(), ready: z.boolean() })
      .parse(await response.json());
    return actual.instance === record.instance && actual.pid === record.pid && actual.ready;
  } catch {
    return false;
  }
}
