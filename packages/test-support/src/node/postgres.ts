import { mkdir, writeFile, readFile, access, rm } from 'node:fs/promises';
import { resolve, join, relative, sep, isAbsolute } from 'node:path';
import { randomUUID, randomBytes } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createServer } from 'node:net';
import { Client } from 'pg';
import { z } from 'zod';
import { readProtectedJson } from '@price-tracker/server';

const execute = promisify(execFile);
const clusterSchema = z.strictObject({
  schemaVersion: z.literal(1),
  deploymentId: z.literal('p01-test'),
  clusterId: z.string(),
  port: z.literal(55432),
  adminPassword: z.string().min(32),
  dataDirectory: z.string(),
  binDirectory: z.string(),
});
const runSchema = z.strictObject({
  schemaVersion: z.literal(1),
  environment: z.literal('test'),
  deploymentId: z.literal('p01-test'),
  runId: z.uuid(),
  database: z.string().regex(/^pt_test_[a-f0-9]{32}$/),
  clusterId: z.string(),
  purpose: z.literal('foundation-test'),
  roles: z.record(
    z.string(),
    z.strictObject({
      user: z.string().regex(/^pt_[a-f0-9]{8}_[a-z]+$/),
      password: z.string().min(32),
    }),
  ),
});
export type TestRun = z.infer<typeof runSchema>;
type Cluster = z.infer<typeof clusterSchema>;
export function privateRoot(): string {
  if (process.platform !== 'win32' || !process.env.LOCALAPPDATA)
    throw new Error('Portable Windows test profile unavailable');
  return resolve(process.env.LOCALAPPDATA, 'PriceTracker/P01');
}
export async function protectDirectory(directory: string): Promise<void> {
  const base = privateRoot(),
    rel = relative(base, resolve(directory));
  if (
    !rel ||
    isAbsolute(rel) ||
    rel === '..' ||
    rel.startsWith('..' + sep) ||
    resolve(directory) === resolve(base, 'tools')
  )
    throw new Error('Unsafe protected-directory target');
  await mkdir(directory, { recursive: true });
  const { stdout } = await execute('whoami.exe', ['/user', '/fo', 'csv', '/nh'], { timeout: 5000 });
  const sid = stdout.match(/S-1-[0-9-]+/)?.[0];
  if (!sid) throw new Error('Missing local owner identity');
  await execute(
    'icacls.exe',
    [
      directory,
      '/inheritance:r',
      '/grant:r',
      '*' + sid + ':(OI)(CI)F',
      '*S-1-5-18:(OI)(CI)F',
      '*S-1-5-32-544:(OI)(CI)F',
    ],
    { timeout: 5000, windowsHide: true },
  );
}
const clusterFile = () => join(privateRoot(), 'clusters/p01-test/cluster.json');
export async function clusterRecord(): Promise<Cluster> {
  return clusterSchema.parse(await readProtectedJson(clusterFile(), process.cwd()));
}
function client(
  cluster: Cluster,
  database = 'postgres',
  user = 'pt_bootstrap',
  password = cluster.adminPassword,
): Client {
  return new Client({
    host: '127.0.0.1',
    port: cluster.port,
    database,
    user,
    password,
    connectionTimeoutMillis: 3000,
    statement_timeout: 5000,
    application_name: 'p01-owned-test',
  });
}
export async function verifyCluster(connection: Client, cluster: Cluster): Promise<void> {
  const r = await connection.query<{ id: string; version: string }>(
    "SELECT system_identifier::text AS id, current_setting('server_version') AS version FROM pg_control_system()",
  );
  if (r.rows[0]?.id !== cluster.clusterId || !r.rows[0].version.startsWith('18.'))
    throw new Error('Wrong dedicated cluster');
}
async function freePort(): Promise<void> {
  await new Promise<void>((ok, bad) => {
    const server = createServer();
    server.once('error', () => bad(new Error('Dedicated test port occupied')));
    server.listen(55432, '127.0.0.1', () => server.close((error) => (error ? bad(error) : ok())));
  });
}
export async function ensureCluster(): Promise<Cluster> {
  const root = privateRoot(),
    base = join(root, 'clusters/p01-test'),
    bin = join(root, 'tools/postgresql-18.6/pgsql/bin'),
    data = join(base, 'data');
  const version = await execute(join(bin, 'postgres.exe'), ['--version'], {
    timeout: 5000,
    windowsHide: true,
  });
  if (!version.stdout.includes('18.6')) throw new Error('Wrong pinned PostgreSQL');
  let existing = false;
  try {
    await access(clusterFile());
    existing = true;
  } catch {
    /* absent dedicated metadata */
  }
  if (existing) {
    const cluster = await clusterRecord();
    if (cluster.dataDirectory !== data || cluster.binDirectory !== bin)
      throw new Error('Cluster path mismatch');
    const control = await execute(join(bin, 'pg_controldata.exe'), [data], {
      timeout: 5000,
      windowsHide: true,
    });
    if (control.stdout.match(/Database system identifier:\s*(\d+)/)?.[1] !== cluster.clusterId)
      throw new Error('Owned data identity mismatch');
    try {
      await execute(join(bin, 'pg_ctl.exe'), ['status', '-D', data], {
        timeout: 5000,
        windowsHide: true,
      });
    } catch {
      await freePort();
      await execute(
        join(bin, 'pg_ctl.exe'),
        ['start', '-D', data, '-l', join(base, 'postgres.log'), '-w', '-t', '30'],
        { timeout: 40000, windowsHide: true },
      );
    }
    const c = client(cluster);
    try {
      await c.connect();
      await verifyCluster(c, cluster);
      return cluster;
    } finally {
      await c.end();
    }
  }
  await freePort();
  await protectDirectory(base);
  const password = randomBytes(32).toString('hex'),
    passwordFile = join(base, 'init-password');
  await writeFile(passwordFile, password + '\n', { flag: 'wx', mode: 0o600 });
  try {
    await execute(
      join(bin, 'initdb.exe'),
      [
        '-D',
        data,
        '-U',
        'pt_bootstrap',
        '--auth-host=scram-sha-256',
        '--auth-local=scram-sha-256',
        '--encoding=UTF8',
        '--locale=C',
        '--pwfile=' + passwordFile,
      ],
      { timeout: 60000, windowsHide: true, maxBuffer: 1024 * 1024 },
    );
  } finally {
    await rm(passwordFile, { force: true });
  }
  await writeFile(
    join(data, 'pg_hba.conf'),
    'host all all 127.0.0.1/32 scram-sha-256\nhost all all 0.0.0.0/0 reject\nhost all all ::/0 reject\n',
  );
  await writeFile(
    join(data, 'postgresql.auto.conf'),
    "listen_addresses='127.0.0.1'\nport=55432\nmax_connections=32\nshared_buffers='64MB'\npassword_encryption='scram-sha-256'\nlog_statement='none'\nlog_min_error_statement='panic'\n",
  );
  await execute(
    join(bin, 'pg_ctl.exe'),
    ['start', '-D', data, '-l', join(base, 'postgres.log'), '-w', '-t', '30'],
    { timeout: 40000, windowsHide: true },
  );
  const control = await execute(join(bin, 'pg_controldata.exe'), [data], {
    timeout: 5000,
    windowsHide: true,
  });
  const id = control.stdout.match(/Database system identifier:\s*(\d+)/)?.[1];
  if (!id) throw new Error('Missing independent cluster identity');
  const cluster: Cluster = {
    schemaVersion: 1,
    deploymentId: 'p01-test',
    clusterId: id,
    port: 55432,
    adminPassword: password,
    dataDirectory: data,
    binDirectory: bin,
  };
  await writeFile(clusterFile(), JSON.stringify(cluster), { flag: 'wx', mode: 0o600 });
  const c = client(cluster);
  try {
    await c.connect();
    await verifyCluster(c, cluster);
  } finally {
    await c.end();
  }
  return cluster;
}
export async function loadRun(runId: string): Promise<TestRun> {
  const id = z.uuid().parse(runId);
  return runSchema.parse(
    await readProtectedJson(join(privateRoot(), 'runs', id, 'run.json'), process.cwd()),
  );
}
function marker(run: TestRun): string {
  return JSON.stringify({
    schemaVersion: 1,
    runId: run.runId,
    database: run.database,
    clusterId: run.clusterId,
    purpose: run.purpose,
    deploymentId: run.deploymentId,
  });
}
export async function verifyRun(connection: Client, run: TestRun, role: string): Promise<void> {
  const persisted = await loadRun(run.runId);
  if (
    JSON.stringify(persisted) !== JSON.stringify(run) ||
    run.environment !== 'test' ||
    role === 'browser_worker'
  )
    throw new Error('Wrong test run');
  const cluster = await clusterRecord();
  if (cluster.clusterId !== run.clusterId) throw new Error('Wrong cluster record');
  await verifyCluster(connection, cluster);
  const r = await connection.query<{ db: string; user: string; marker: string }>(
    'SELECT current_database() AS db,current_user AS "user",shobj_description(oid,\'pg_database\') AS marker FROM pg_database WHERE datname=current_database()',
  );
  if (
    r.rows[0]?.db !== run.database ||
    r.rows[0].user !== run.roles[role]?.user ||
    r.rows[0].marker !== marker(run)
  )
    throw new Error('Wrong database, role or marker');
}
export async function connectRun(input: unknown, role: string): Promise<Client> {
  const run = runSchema.parse(input);
  const cluster = await clusterRecord();
  const secret = run.roles[role];
  if (!secret) throw new Error('Unknown run role');
  const c = client(cluster, run.database, secret.user, secret.password);
  try {
    await c.connect();
    await verifyRun(c, run, role);
    return c;
  } catch {
    await c.end();
    throw new Error('Invalid test target');
  }
}
export async function provisionRun(): Promise<TestRun> {
  const cluster = await ensureCluster(),
    runId = randomUUID(),
    database = 'pt_test_' + runId.replaceAll('-', ''),
    prefix = 'pt_' + runId.slice(0, 8) + '_';
  const roles: TestRun['roles'] = {};
  for (const name of ['provisioner', 'application_migrator', 'queue_migrator', 'api', 'worker'])
    roles[name] = {
      user: prefix + name.replaceAll('_', ''),
      password: randomBytes(32).toString('hex'),
    };
  const run: TestRun = {
    schemaVersion: 1,
    environment: 'test',
    deploymentId: 'p01-test',
    runId,
    database,
    clusterId: cluster.clusterId,
    purpose: 'foundation-test',
    roles,
  };
  const dir = join(privateRoot(), 'runs', runId);
  await protectDirectory(dir);
  const admin = client(cluster);
  try {
    await admin.connect();
    await verifyCluster(admin, cluster);
    for (const [name, secret] of Object.entries(roles))
      await admin.query(
        `CREATE ROLE "${secret.user}" LOGIN NOSUPERUSER NOCREATEROLE ${name === 'provisioner' ? 'CREATEDB' : 'NOCREATEDB'} PASSWORD '${secret.password}'`,
      );
    const owner = roles.provisioner;
    if (!owner) throw new Error('Missing provisioner');
    await admin.query(`CREATE DATABASE "${database}" OWNER "${owner.user}"`);
    await admin.query(`REVOKE CONNECT ON DATABASE "${database}" FROM PUBLIC`);
    for (const secret of Object.values(roles))
      await admin.query(`GRANT CONNECT ON DATABASE "${database}" TO "${secret.user}"`);
  } finally {
    await admin.end();
  }
  const c = client(cluster, database);
  try {
    await c.connect();
    await verifyCluster(c, cluster);
    await c.query(`REVOKE CREATE ON SCHEMA public FROM PUBLIC`);
    await c.query(`COMMENT ON DATABASE "${database}" IS '${marker(run)}'`);
    for (const secret of Object.values(roles))
      await c.query(`GRANT EXECUTE ON FUNCTION pg_control_system() TO "${secret.user}"`);
    for (const name of ['application_migrator', 'queue_migrator']) {
      const secret = roles[name];
      if (!secret) throw new Error('Missing migrator');
      await c.query(`GRANT CREATE ON DATABASE "${database}" TO "${secret.user}"`);
    }
  } finally {
    await c.end();
  }
  await writeFile(join(dir, 'run.json'), JSON.stringify(run), { flag: 'wx', mode: 0o600 });
  await writeFile(
    join(dir, 'release.json'),
    JSON.stringify({ schemaVersion: 1, releaseId: 'foundation-1', configRevision: 1 }),
    { mode: 0o600 },
  );
  for (const name of ['api', 'worker', 'application_migrator', 'queue_migrator']) {
    const secret = roles[name];
    if (!secret) throw new Error('Missing role');
    await writeFile(
      join(dir, name + '-credentials.json'),
      JSON.stringify({
        deploymentId: 'p01-test',
        role: name,
        database,
        user: secret.user,
        password: secret.password,
      }),
      { mode: 0o600 },
    );
    await writeFile(
      join(dir, name + '-config.json'),
      JSON.stringify({
        schemaVersion: 1,
        environment: 'test',
        deploymentId: 'p01-test',
        releaseId: 'foundation-1',
        configRevision: 1,
        role: name,
        releaseManifestFile: join(dir, 'release.json'),
        database: {
          host: '127.0.0.1',
          port: 55432,
          name: database,
          clusterId: run.clusterId,
          runId,
          queueSchema: 'pgboss',
        },
        resources: { poolMax: 2, acquireMs: 1000, queryMs: 3000, shutdownMs: 3000 },
        api: { host: '127.0.0.1', port: 0, origin: 'https://api.price-tracker.invalid' },
        cryptoPurposes: [],
      }),
      { mode: 0o600 },
    );
  }
  return run;
}
export async function cleanupRun(input: unknown): Promise<void> {
  const run = runSchema.parse(input);
  const checked = await connectRun(run, 'provisioner');
  await checked.end();
  const cluster = await clusterRecord();
  const admin = client(cluster);
  try {
    await admin.connect();
    await verifyCluster(admin, cluster);
    const current = await admin.query<{ comment: string }>(
      "SELECT shobj_description(oid,'pg_database') AS comment FROM pg_database WHERE datname=$1",
      [run.database],
    );
    if (current.rows[0]?.comment !== marker(run)) throw new Error('Cleanup marker mismatch');
    await admin.query(
      'SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname=$1 AND pid<>pg_backend_pid()',
      [run.database],
    );
    await admin.query(`DROP DATABASE "${run.database}"`);
    for (const role of Object.values(run.roles)) await admin.query(`DROP ROLE "${role.user}"`);
  } finally {
    await admin.end();
  }
  const dir = join(privateRoot(), 'runs', z.uuid().parse(run.runId));
  await writeFile(
    join(dir, 'cleanup.json'),
    JSON.stringify({ runId: run.runId, result: 'PASS', at: new Date().toISOString() }),
    { mode: 0o600 },
  );
}
export async function stopCluster(): Promise<void> {
  const cluster = await clusterRecord();
  const c = client(cluster);
  try {
    await c.connect();
    await verifyCluster(c, cluster);
  } finally {
    await c.end();
  }
  const pid = (await readFile(join(cluster.dataDirectory, 'postmaster.pid'), 'utf8')).split(
    '\n',
  )[0];
  if (!pid || !/^[1-9]\d*$/.test(pid)) throw new Error('Missing owned postmaster identity');
  await execute(
    join(cluster.binDirectory, 'pg_ctl.exe'),
    ['stop', '-D', cluster.dataDirectory, '-m', 'fast', '-w', '-t', '30'],
    { timeout: 40000, windowsHide: true },
  );
}
