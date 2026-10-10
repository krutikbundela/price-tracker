import { parentPort, workerData } from 'node:worker_threads';

// Only bounded JSON as data. No eval, source scripts or dynamic imports.
try {
  const value: unknown = JSON.parse(workerData.text);
  const stack: { value: unknown; depth: number }[] = [{ value, depth: 0 }];
  let nodes = 0;
  while (stack.length) {
    const current = stack.pop();
    if (!current || ++nodes > 50_000 || current.depth > 32) throw new Error('shape');
    if (current.value && typeof current.value === 'object') {
      for (const child of Object.values(current.value)) stack.push({ value: child, depth: current.depth + 1 });
    }
  }
  parentPort?.postMessage({ ok: true, value });
} catch { parentPort?.postMessage({ ok: false }); }
