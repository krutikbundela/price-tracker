import { it, expect } from 'vitest';
import { provisionRun, connectRun, verifyRun, cleanupRun } from '../src/node/postgres.js';

it('PG18 isolated provisioning, actual role/marker identity and cross-run cleanup guards', async () => {
  const a = await provisionRun();
  const b = await provisionRun();
  try {
    const c = await connectRun(a, 'api');
    try {
      expect(
        (await c.query<{ version: string }>("SELECT current_setting('server_version') AS version"))
          .rows[0]?.version,
      ).toMatch(/^18\./);
      await expect(verifyRun(c, a, 'worker')).rejects.toThrow();
      await expect(connectRun({ ...a, environment: 'production' }, 'api')).rejects.toThrow();
      await expect(cleanupRun({ ...a, database: b.database })).rejects.toThrow();
      await expect(connectRun({ ...a, clusterId: '0' }, 'api')).rejects.toThrow();
      await expect(
        connectRun({ ...a, runId: '00000000-0000-4000-8000-000000000001' }, 'api'),
      ).rejects.toThrow();
      await expect(c.query('CREATE TABLE public.forbidden(id int)')).rejects.toThrow();
      const other = b.roles.api;
      if (!other) throw new Error('Missing other run role');
      await expect(
        connectRun({ ...a, roles: { ...a.roles, api: other } }, 'api'),
      ).rejects.toThrow();
    } finally {
      await c.end();
    }
    const owner = await connectRun(a, 'provisioner');
    try {
      const original = await owner.query<{ marker: string }>(
        "SELECT shobj_description(oid,'pg_database') AS marker FROM pg_database WHERE datname=current_database()",
      );
      await owner.query(`COMMENT ON DATABASE "${a.database}" IS 'wrong-marker'`);
      const c = await connectRun(a, 'api').catch(() => null);
      expect(c).toBeNull();
      const marker = original.rows[0]?.marker;
      if (!marker) throw new Error('Missing marker');
      await owner.query(`COMMENT ON DATABASE "${a.database}" IS '${marker.replaceAll("'", "''")}'`);
    } finally {
      await owner.end();
    }
  } finally {
    await cleanupRun(a);
    await cleanupRun(b);
  }
}, 120000);
