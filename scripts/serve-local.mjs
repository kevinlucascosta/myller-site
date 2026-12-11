import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, relative, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(process.argv[2] ?? '.');
const port = Number(process.argv[3] ?? 4173);
const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};

const server = createServer(async (request, response) => {
  try {
    const urlPath = decodeURIComponent((request.url ?? '/').split('?')[0]);
    const requested = resolve(root, `.${urlPath === '/' ? '/index.html' : urlPath}`);
    const relativePath = relative(root, requested);
    if (relativePath.startsWith('..') || relativePath.includes('..\\')) {
      response.writeHead(403).end('Forbidden');
      return;
    }
    const body = await readFile(requested);
    response.writeHead(200, {
      'Content-Type': contentTypes[extname(requested)] ?? 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    response.end(body);
  } catch {
    response.writeHead(404).end('Not found');
  }
});

server.listen(port, '127.0.0.1', () => {
  console.log(`MYLLER local server: http://127.0.0.1:${port}/index.html`);
});

const stop = () => server.close(() => process.exit(0));
process.on('SIGINT', stop);
process.on('SIGTERM', stop);

if (fileURLToPath(import.meta.url) === resolve(process.argv[1] ?? '')) {
  // Keep the process alive until the caller stops it.
}
