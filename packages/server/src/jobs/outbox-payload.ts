import { z } from 'zod';
import { Id, Revision } from '@price-tracker/contracts';
export const WorkKind = z.enum([
  'resolve',
  'collect',
  'evaluate',
  'fanout',
  'deliver',
  'account_mail',
  'delete_account',
  'recompute',
]);
export const OutboxV1 = z.strictObject({
  schemaVersion: z.literal(1),
  workKind: WorkKind,
  recordId: Id,
  revision: Revision.nullable(),
  generation: Revision.nullable(),
  continuationReference: Id.nullable(),
});
export type OutboxV1 = z.infer<typeof OutboxV1>;
