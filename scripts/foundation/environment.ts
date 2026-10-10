import { loadConfiguration } from '../../packages/server/src/configuration.js';
try {
  await loadConfiguration(process.env, process.cwd());
  console.log('PASS: protected foundation configuration');
} catch {
  console.error('Invalid foundation configuration; no resources constructed');
  process.exitCode = 2;
}
