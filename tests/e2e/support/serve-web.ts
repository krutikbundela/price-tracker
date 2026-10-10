import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, relative, sep } from 'node:path';
const root = resolve('apps/web/dist'),
  port = Number(process.argv[2]);
if (!Number.isInteger(port) || port < 1024 || port > 65535)
  throw new Error('Explicit test-owned port required');
await readFile(resolve(root, 'index.html'));
const server = createServer(async (request, response) => {
  try {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405);
      response.end();
      return;
    }
    const path = decodeURIComponent(new URL(request.url ?? '/', 'http://127.0.0.1').pathname);
    const target = resolve(root, '.' + (path === '/' ? '/index.html' : path));
    const rel = relative(root, target);
    if (rel === '..' || rel.startsWith('..' + sep) || rel.includes('node_modules'))
      throw new Error('Invalid test asset path');
    const bytes = await readFile(target);
    const type =
      extname(target) === '.html'
        ? 'text/html'
        : extname(target) === '.js'
          ? 'text/javascript'
          : extname(target) === '.css'
            ? 'text/css'
            : 'application/octet-stream';
    response.setHeader('Content-Type', type);
    response.setHeader('Cache-Control', 'no-store');
    response.end(bytes);
  } catch {
    response.writeHead(404);
    response.end();
  }
});
server.listen(port, '127.0.0.1');
process.once('SIGTERM', () => {
  server.closeAllConnections();
  server.close();
});
