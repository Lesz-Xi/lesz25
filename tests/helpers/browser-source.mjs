// Serve repository/public bytes inside a browser context, without a server or
// external network. Later per-scenario routes can inject failures via fallback().
import { readFile, stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };

export async function routeLocalSource(context, origin) {
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    const relative = decodeURIComponent(url.pathname).replace(/^\//, '').replace(/\/$/, '/index.html') || 'index.html';
    for (const base of [root, resolve(root, 'public')]) {
      const path = resolve(base, relative);
      if (!path.startsWith(base + sep)) continue;
      try {
        if (!(await stat(path)).isFile()) continue;
        return await route.fulfill({ contentType: mime[extname(path)] || 'application/octet-stream', body: await readFile(path) });
      } catch { /* Try public assets, then return a local 404. */ }
    }
    return route.fulfill({ status: 404, body: 'Not found' });
  });
}
