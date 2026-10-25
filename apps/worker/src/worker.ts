import { createServer } from 'node:http';
import { randomUUID, randomBytes, timingSafeEqual } from 'node:crypto';
import { writeFile, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import {
  Database,
  Queue,
  coreReadiness,
  type Credentials,
  type DeploymentConfig,
} from '@price-tracker/server';

export interface WorkerLoop {
  name: string;
  queues?: readonly string[];
  tick(context: { db: Database; queue: Queue; signal: AbortSignal }): Promise<void>;
  drain?(): Promise<void>;
}
export async function startWorker(
  config: DeploymentConfig,
  credentials: Credentials,
  loops: readonly WorkerLoop[] = [],
  capabilityReady: (db: Database) => Promise<boolean> = coreReadiness,
) {
  if (config.role !== 'worker') throw new Error('Worker role required');
  const db = new Database(config, credentials),
    queue = new Queue(config, credentials, [
      ...new Set(loops.flatMap((loop) => loop.queues ?? [loop.name])),
    ]);
  const controller = new AbortController(),
    instance = randomUUID(),
    nonce = randomBytes(32).toString('hex');
  const file = join(dirname(config.releaseManifestFile), 'worker-' + instance + '.json');
  let draining = false,
    fault = false,
    lastCompleted = -Infinity,
    timer: ReturnType<typeof setTimeout> | undefined,
    pending: Promise<void> | undefined;
  const server = createServer(async (request, response) => {
    response.setHeader('Cache-Control', 'no-store');
    const supplied = request.headers['x-pt-probe'];
    if (
      request.method !== 'GET' ||
      request.url !== '/probe' ||
      typeof supplied !== 'string' ||
      !/^[a-f0-9]{64}$/.test(supplied) ||
      !timingSafeEqual(Buffer.from(supplied), Buffer.from(nonce))
    ) {
      response.writeHead(404);
      response.end();
      return;
    }
    let ready = false;
    try {
      if (!draining && !fault && performance.now() - lastCompleted < 7000) {
        await queue.verify();
        ready = await capabilityReady(db);
      }
    } catch {
      ready = false;
    }
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    response.end(JSON.stringify({ instance, pid: process.pid, ready }));
  });
  server.requestTimeout = 3000;
  server.headersTimeout = 3000;
  server.keepAliveTimeout = 1000;
  async function tick() {
    if (draining || fault) return;
    let deadline: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        (async () => {
          for (const loop of loops) await loop.tick({ db, queue, signal: controller.signal });
        })(),
        new Promise<never>((_ok, bad) => {
          deadline = setTimeout(() => bad(new Error('Loop deadline')), config.resources.queryMs);
        }),
      ]);
      lastCompleted = performance.now();
    } catch {
      fault = true;
      controller.abort();
    } finally {
      if (deadline) clearTimeout(deadline);
      if (!draining && !fault)
        timer = setTimeout(() => {
          pending = tick();
        }, 2000);
    }
  }
  async function close() {
    if (draining) return;
    draining = true;
    controller.abort();
    const drains = loops.map(async (loop) => {
      try {
        await loop.drain?.();
      } catch {
        fault = true;
      }
    });
    if (timer) clearTimeout(timer);
    server.closeAllConnections();
    await new Promise<void>((ok) => server.close(() => ok()));
    let deadline: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        Promise.allSettled([pending, ...drains]),
        new Promise<void>((ok) => {
          deadline = setTimeout(ok, config.resources.shutdownMs);
        }),
      ]);
    } finally {
      if (deadline) clearTimeout(deadline);
    }
    await Promise.all([queue.close(), db.close()]);
    await rm(file, { force: true });
  }
  try {
    await db.verify();
    await queue.start();
    await new Promise<void>((ok, bad) => {
      server.once('error', bad);
      server.listen(0, '127.0.0.1', ok);
    });
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('Probe address unavailable');
    await writeFile(
      file,
      JSON.stringify({
        schemaVersion: 1,
        instance,
        runId: config.database.runId,
        pid: process.pid,
        port: address.port,
        nonce,
      }),
      { flag: 'wx', mode: 0o600 },
    );
    pending = tick();
    return { instance, record: file, close };
  } catch {
    await close();
    throw new Error('Worker startup failed');
  }
}
