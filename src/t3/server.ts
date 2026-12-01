import { build } from 'vite';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { resolve, extname } from 'node:path';
import { jotmoriAdapter, jotmoriRoot } from '../../adapters/t3/jotmori-entry.js';
import { adapters } from '../../adapters/t3/registry.js';

export async function startServer() {
  const root = fileURLToPath(new URL('../../adapters/t3/', import.meta.url));
  const bundles = await build({ root, configFile: false, logLevel: 'error',
    resolve: { alias: jotmoriAdapter ? { '@jotmori': jotmoriRoot } : {} }, build: {
    write: false, rollupOptions: { input: adapters.map(a => resolve(root, a.page)) }
  } });
  const assets = new Map<string, Buffer>();
  for (const bundle of Array.isArray(bundles) ? bundles : [bundles]) {
    if (!('output' in bundle)) throw Error('Expected an in-memory bundle');
    for (const file of bundle.output) assets.set('/' + file.fileName,
      Buffer.from(file.type === 'chunk' ? file.code : file.source));
  }
  const mime: Record<string,string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
  const server = createServer((req, res) => {
    const path = req.url?.split('?')[0] ?? '';
    const body = assets.get(path);
    res.writeHead(body ? 200 : path === '/favicon.ico' ? 204 : 404, {
      'Content-Type': mime[extname(path)] ?? 'application/octet-stream'
    }).end(body);
  });
  await new Promise<void>((ok, fail) => server.once('error', fail).listen(0, '127.0.0.1', ok));
  const address = server.address();
  if (!address || typeof address === 'string') throw Error('Expected loopback port');
  return { url: 'http://127.0.0.1:' + address.port, close: () => new Promise<void>((ok, fail) =>
    server.close(err => err ? fail(err) : ok())) };
}
