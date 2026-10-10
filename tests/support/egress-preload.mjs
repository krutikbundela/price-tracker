import { installEgressGuard } from '../../packages/test-support/dist/node/egress.js';
import process from 'node:process';
const ports = JSON.parse(process.env.FOUNDATION_TEST_ALLOWED_PORTS ?? '[]');
installEgressGuard(ports);
