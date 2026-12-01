// Prism Panic — local play-test server (Node 22, standard library only).
//
// Serves game/ at http://localhost:8080 so the game can be played and its
// screenshots taken in a desktop browser:
//   node serve.ts
// The game needs no server to be judged; this only mirrors how a static host
// (or makefun.gg) would serve the same files.

import { readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const gameDir = join(fileURLToPath(new URL('.', import.meta.url)), 'game');
const port = Number(process.env.PORT ?? 8080);

const mimeTypes: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
};

const server = createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const relative = normalize(decodeURIComponent(url.pathname)).replace(/^[/\\]+/, '');
  const path = join(gameDir, relative === '' ? 'index.html' : relative);
  if (!path.startsWith(gameDir)) {
    res.writeHead(403).end('forbidden');
    return;
  }
  try {
    if (!statSync(path).isFile()) throw new Error('not a file');
    const body = readFileSync(path);
    res.writeHead(200, { 'content-type': mimeTypes[extname(path).toLowerCase()] ?? 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain' }).end('not found');
  }
});

server.listen(port, () => {
  console.log(`serve.ts: Prism Panic at http://localhost:${port}/ (game/ of this repo)`);
});
