import { afterAll, afterEach } from 'vitest';
import {
  installEgressGuard,
  clearOwnedPorts,
  allowOwnedPort,
} from '@price-tracker/test-support/node';
const integration = process.env.FOUNDATION_SUITE === 'integration';
const restore = installEgressGuard(integration ? [55432] : []);
afterEach(() => {
  clearOwnedPorts();
  if (integration) allowOwnedPort(55432);
});
afterAll(restore);
