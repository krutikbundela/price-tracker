// A real, separate runtime reads only the marked run's protected synthetic input.
import process from 'node:process';
import { join } from 'node:path';
import { z } from 'zod';
import { loadRun, privateRoot, installEgressGuard } from '@price-tracker/test-support/node';
import {
  loadConfiguration,
  Database,
  AuthCrypto,
  AbuseAdmission,
  ClientNetwork,
  readProtectedJson,
} from '@price-tracker/server';
const restore = installEgressGuard([55432]);
let db, gate;
try {
  const run = await loadRun(process.argv[2]);
  const directory = join(privateRoot(), 'runs', run.runId);
  const input = z
    .strictObject({ email: z.email(), network: z.string().max(64), releaseId: z.string().max(80) })
    .parse(await readProtectedJson(join(directory, 'budget-child-input.json'), process.cwd()));
  const loaded = await loadConfiguration(
    {
      PT_ENVIRONMENT: 'test',
      PT_DEPLOYMENT_ID: 'p01-test',
      PT_RELEASE_ID: input.releaseId,
      PT_PROCESS_ROLE: 'api',
      PT_CONFIG_FILE: join(directory, 'budget-config.json'),
      PT_DATABASE_CREDENTIALS_FILE: join(directory, 'api-credentials.json'),
      PT_KEYRING_FILE: join(directory, 'budget-keyring.json'),
    },
    process.cwd(),
  );
  if (!loaded.keyring) throw new Error('Missing protected material');
  db = new Database(loaded.config, loaded.credentials);
  gate = new AbuseAdmission(db, await AuthCrypto.create(db, loaded.keyring));
  const request = await gate.begin(ClientNetwork.fromSocketAddress(input.network));
  let result = request;
  if (request.status === 'admitted') {
    result = await gate.classify(request.ticket, { accountId: null, sessionId: null });
    if (result.status === 'admitted')
      result = await gate.operation(request.ticket, { kind: 'login', email: input.email });
  }
  process.stdout.write(JSON.stringify({ decision: result.status, pid: process.pid }));
  if (result.status !== 'limited') process.exitCode = 2;
} catch {
  process.stderr.write('Owned abuse restart check failed\n');
  process.exitCode = 1;
} finally {
  gate?.close();
  await db?.close();
  restore();
}
