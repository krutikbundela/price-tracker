import { z } from 'zod';
// Composition-root policy: execute before importing modules that construct object schemas.
// Interpreted validation retains all checks without an unsafe-eval capability probe.
z.config({ jitless: true });
