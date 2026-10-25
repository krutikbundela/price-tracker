import { z } from 'zod';
// D19/D26 email proof; the shared Code scalar is a safe reason identifier.
export const EmailProofCode = z.string().regex(/^[0-9]{8}$/);
export type EmailProofCode = z.infer<typeof EmailProofCode>;
