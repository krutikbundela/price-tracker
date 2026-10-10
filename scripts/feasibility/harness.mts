import { open, readFile, realpath } from 'node:fs/promises';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Worker } from 'node:worker_threads';
import { assertScope, CEILINGS, diagnosticCode, GuardError, validateUrl } from './policy.mts';
import type { Scope } from './policy.mts';
import { abortable, resolveDestination, secureConnector, systemResolver } from './transport.mts';
import type { Connector, Resolver } from './transport.mts';

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const attemptId = /^[A-Za-z0-9_-]{1,80}$/;

export async function parseJson(body: Buffer, deadlineMs = CEILINGS.parseMs): Promise<unknown> {
  if (body.length > CEILINGS.decodedBytes || !Number.isSafeInteger(deadlineMs) || deadlineMs < 1 || deadlineMs > CEILINGS.parseMs) {
    throw new GuardError('PARSER_LIMIT');
  }
  return new Promise((resolveValue, reject) => {
    const worker = new Worker(new URL('./json-worker.mts', import.meta.url), {
      workerData: { text: body.toString('utf8') },
      resourceLimits: { maxOldGenerationSizeMb: 64, stackSizeMb: 2 },
    });
    let settled = false;
    const finish = (error?: Error, value?: unknown) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      void worker.terminate();
      if (error) reject(error); else resolveValue(value);
    };
    const timer = setTimeout(() => finish(new GuardError('PARSER_DEADLINE')), deadlineMs);
    worker.once('message', (message) => message?.ok === true ? finish(undefined, message.value) : finish(new GuardError('INVALID_JSON')));
    worker.once('error', () => finish(new GuardError('PARSER_FAILED')));
    worker.once('exit', () => finish(new GuardError('PARSER_FAILED')));
  });
}

// Minimal no-replay receipt, not a production queue/destination contract. The
// directory must already exist outside source and have reviewed protected custody.
export class AttemptLedger {
  readonly directory: string;
  readonly custodyConfirmed: boolean;
  constructor(directory: string, custodyConfirmed = false) {
    this.directory = directory;
    this.custodyConfirmed = custodyConfirmed;
  }
  async begin(id: string): Promise<{ finish: (state: 'accepted' | 'rejected' | 'uncertain', code: string) => Promise<void> }> {
    if (!this.custodyConfirmed || !isAbsolute(this.directory) || !attemptId.test(id)) throw new GuardError('LEDGER_NOT_APPROVED');
    const directory = await realpath(this.directory);
    const root = await realpath(repositoryRoot);
    const belowRoot = relative(root, directory);
    if (belowRoot === '' || (!belowRoot.startsWith(`..${sep}`) && !isAbsolute(belowRoot))) throw new GuardError('LEDGER_INSIDE_SOURCE');
    const path = resolve(directory, `${id}.json`);
    let file;
    try { file = await open(path, 'wx', 0o600); }
    catch { throw new GuardError('ATTEMPT_EXISTS_OR_LEDGER_UNAVAILABLE'); }
    // Keep the exclusive original pending receipt immutable. A crash/final-write
    // failure always remains non-replayable. No secret or target is stored here.
    try { await file.writeFile(JSON.stringify({ id, state: 'pending', createdAt: new Date().toISOString() })); await file.sync(); }
    finally { await file.close(); }
    return { finish: async (state, code) => {
      if (!['accepted', 'rejected', 'uncertain'].includes(state) || !/^[A-Z_]+$/.test(code)) throw new GuardError('INVALID_RECEIPT');
      const result = await open(`${path}.result`, 'wx', 0o600);
      try { await result.writeFile(JSON.stringify({ id, state, code, finishedAt: new Date().toISOString() })); await result.sync(); }
      finally { await result.close(); }
    } };
  }
  async inspect(id: string): Promise<{ state: string; code?: string }> {
    if (!attemptId.test(id)) throw new GuardError('INVALID_ATTEMPT');
    const directory = await realpath(this.directory);
    await readFile(resolve(directory, `${id}.json`), 'utf8');
    try {
      const receipt = JSON.parse(await readFile(resolve(directory, `${id}.json.result`), 'utf8'));
      if (!['accepted', 'rejected', 'uncertain'].includes(receipt.state) || !/^[A-Z_]+$/.test(receipt.code)) throw new Error();
      return { state: receipt.state, code: receipt.code };
    } catch { return { state: 'uncertain' }; }
  }
}

export async function runSourceSample(input: string, scope: Scope | undefined, ledger: AttemptLedger, id: string,
  dependencies: { resolver?: Resolver; connector?: Connector } = {}): Promise<{ value: unknown; requests: number; bytes: number }> {
  assertScope(scope);
  let url = validateUrl(input, scope.route);
  const receipt = await ledger.begin(id);
  const controller = new AbortController();
  const totalTimer = setTimeout(() => controller.abort(), scope.route.limits.totalMs);
  let requests = 0;
  let redirects = 0;
  let bytes = 0;
  let networkStarted = false;
  try {
    while (true) {
      // Recheck approval expiry after every awaited boundary and before each hop.
      assertScope(scope);
      url = validateUrl(url.href, scope.route);
      const selected = await resolveDestination(url, scope.route, dependencies.resolver ?? systemResolver, controller.signal);
      assertScope(scope);
      if (controller.signal.aborted) throw new GuardError('DEADLINE_EXCEEDED');
      if (++requests > scope.route.limits.requests) throw new GuardError('REQUEST_LIMIT');
      networkStarted = true;
      const response = await abortable((dependencies.connector ?? secureConnector)({ url, selected, route: scope.route, signal: controller.signal }), controller.signal);
      bytes += response.body.length;
      if (bytes > scope.route.limits.aggregateBytes || response.body.length > scope.route.limits.decodedBytes) throw new GuardError('AGGREGATE_LIMIT');
      if ([301, 302, 303, 307, 308].includes(response.status)) {
        if (++redirects > scope.route.limits.redirects || !response.location) throw new GuardError('REDIRECT_LIMIT');
        const redirected = new URL(response.location, url);
        // Conservatively require same origin; cross-origin API redirects disabled.
        if (redirected.origin !== url.origin) throw new GuardError('REDIRECT_ORIGIN');
        url = validateUrl(redirected.href, scope.route);
        continue;
      }
      if (response.status !== 200 || !scope.route.contentTypes.includes(response.contentType)) throw new GuardError('SOURCE_RESPONSE_REJECTED');
      const value = await abortable(parseJson(response.body, scope.route.limits.parseMs), controller.signal);
      assertScope(scope);
      await receipt.finish('accepted', 'SAMPLE_ACQUIRED');
      return { value, requests, bytes };
    }
  } catch (error) {
    // A final-write failure keeps the pending receipt. Do not resend or overwrite.
    try { await receipt.finish(networkStarted ? 'uncertain' : 'rejected', diagnosticCode(error)); } catch { /* inspect pending receipt */ }
    throw new GuardError(diagnosticCode(error));
  } finally { clearTimeout(totalTimer); controller.abort(); }
}
