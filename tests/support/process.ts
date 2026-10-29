import { fork, type ChildProcess } from 'node:child_process';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { z } from 'zod';
import { privateRoot, type TestRun } from '@price-tracker/test-support/node';

export function processEnvironment(run: TestRun, role: 'api' | 'worker') {
  const dir = join(privateRoot(), 'runs', run.runId);
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !key.startsWith('PT_')),
  );
  return {
    ...env,
    PT_ENVIRONMENT: 'test',
    PT_DEPLOYMENT_ID: 'p01-test',
    PT_RELEASE_ID: 'foundation-1',
    PT_PROCESS_ROLE: role,
    PT_CONFIG_FILE: join(dir, role + '-config.json'),
    PT_DATABASE_CREDENTIALS_FILE: join(dir, role + '-credentials.json'),
  };
}
export async function launch(file: string, env: NodeJS.ProcessEnv, args: string[] = []) {
  const child = fork(resolve(file), args, {
    execPath: process.execPath,
    env: withEgress(env, [55432]),
    stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
    windowsHide: true,
    // Node's native type stripping does not map .js source specifiers to
    // maintained .ts files. Use the already pinned project loader explicitly;
    // do not depend on whichever flags the parent test runner inherited.
    ...(file.endsWith('.ts')
      ? {
          execArgv: ['--import', pathToFileURL(createRequire(import.meta.url).resolve('tsx')).href],
        }
      : {}),
  });
  // No inherited terminal and no secret-bearing child output is forwarded.
  child.stdout?.resume();
  child.stderr?.resume();
  try {
    const started = await new Promise<{
      role: string;
      port?: number | undefined;
      record?: string | undefined;
      instance?: string | undefined;
    }>((ok, bad) => {
      const timer = setTimeout(() => bad(new Error('Owned process startup deadline')), 30000);
      child.once('error', () => {
        clearTimeout(timer);
        bad(new Error('Owned process failed'));
      });
      child.once('exit', (code) => {
        clearTimeout(timer);
        bad(new Error('Owned process exited before startup: ' + file + ' (' + code + ')'));
      });
      child.on('message', (value) => {
        const result = z
          .object({
            type: z.literal('started'),
            role: z.string(),
            port: z.number().optional(),
            record: z.string().optional(),
            instance: z.uuid().optional(),
          })
          .safeParse(value);
        if (result.success) {
          clearTimeout(timer);
          ok(result.data);
        }
      });
    });
    return { child, started };
  } catch (error) {
    child.kill();
    throw error;
  }
}
export function withEgress(env: NodeJS.ProcessEnv, ports: readonly number[]) {
  return {
    ...env,
    NODE_OPTIONS:
      (env.NODE_OPTIONS ?? '') +
      ' --import ' +
      pathToFileURL(resolve('tests/support/egress-preload.mjs')).href,
    FOUNDATION_TEST_ALLOWED_PORTS: JSON.stringify(ports),
  };
}
export async function exit(child: ChildProcess, stop = true): Promise<number | null> {
  if (child.exitCode !== null || child.signalCode !== null) return child.exitCode;
  return new Promise((ok, bad) => {
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      bad(new Error('Owned process exit deadline'));
    }, 15000);
    child.once('exit', (code) => {
      clearTimeout(timer);
      ok(code);
    });
    if (stop) {
      if (child.connected) child.send('stop');
      else child.kill('SIGTERM');
    }
  });
}
