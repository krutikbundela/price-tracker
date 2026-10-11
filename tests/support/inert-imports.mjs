import assert from 'node:assert/strict';
import process from 'node:process';
import net from 'node:net';
import timers from 'node:timers';
import { syncBuiltinESMExports } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const deny = () => {
  throw new Error('Import attempted an external effect or timer');
};
net.Socket.prototype.connect = deny;
net.Server.prototype.listen = deny;
globalThis.fetch = deny;
globalThis.setTimeout = timers.setTimeout = deny;
globalThis.setInterval = timers.setInterval = deny;
syncBuiltinESMExports();
for (const packageName of ['contracts', 'api-client', 'server', 'design-tokens', 'test-support']) {
  const { exports } = await import(
    pathToFileURL(resolve('packages', packageName, 'package.json')).href,
    { with: { type: 'json' } }
  ).then((x) => x.default);
  for (const entry of Object.values(exports))
    if (typeof entry !== 'string') {
      const emitted = await import(
        pathToFileURL(resolve('packages', packageName, entry.import)).href
      );
      if (packageName === 'contracts') {
        assert.deepEqual(emitted.parseInrDraft('₹1,23,456.78'), {
          kind: 'valid',
          minor: '12345678',
        });
        assert.equal(emitted.formatInrMinor('1000000000000'), '₹10,00,00,00,000.00');
      }
    }
}
for (const role of ['api', 'worker']) {
  const exported = await import(pathToFileURL(resolve('apps', role, 'dist/index.js')).href);
  assert.equal(typeof exported[role === 'api' ? 'startApi' : 'startWorker'], 'function');
}
process.stdout.write('PASS: emitted package and process imports remain inert\n');
