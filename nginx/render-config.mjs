// Fills in the Content-Security-Policy placeholders of nginx.conf.
//
// The API addresses are fixed when the bundle is built, so the policy is built
// from the same validated configuration and can never disagree with the app.
//
// Usage: node nginx/render-config.mjs <output file>
import { readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'vite';

const [output] = process.argv.slice(2);
if (!output) throw new Error('Usage: node nginx/render-config.mjs <output file>');

// Vite loads env.ts exactly like the app does, including `.env` files.
const vite = await createServer({
  mode: 'production',
  appType: 'custom',
  logLevel: 'error',
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, ws: false, watch: null },
});

try {
  const { env } = await vite.ssrLoadModule('/src/config/env.ts');
  const usesBackend = env.dataProvider === 'rest' || env.authProvider === 'rest';
  const backendOrigin = new URL(env.backendUrl).origin;

  const connect = new Set(["'self'"]);
  if (usesBackend) connect.add(new URL(env.apiUrl).origin).add(backendOrigin);
  if (env.dataProvider === 'dummyjson') connect.add('https://dummyjson.com');

  const images = new Set(["'self'", 'data:', 'blob:', 'https:']);
  // `https:` does not cover uploads from a plain HTTP backend on localhost.
  if (usesBackend && backendOrigin.startsWith('http:')) images.add(backendOrigin);

  const template = await readFile(new URL('../nginx.conf', import.meta.url), 'utf8');
  await writeFile(
    output,
    template
      .replaceAll('__CSP_CONNECT_SRC__', [...connect].join(' '))
      .replaceAll('__CSP_IMG_SRC__', [...images].join(' ')),
  );
} finally {
  await vite.close();
}
