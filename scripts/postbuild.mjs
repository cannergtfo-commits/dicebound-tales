// Make the Vite output loadable from file:// inside an Android WebView (no ES module CORS).
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
const dist = new URL('../dist/', import.meta.url).pathname;
const f = join(dist, 'index.html');
let html = readFileSync(f, 'utf8');
html = html.replace(/<script type="module" crossorigin src="([^"]+)"><\/script>/g, '<script defer src="$1"></script>')
  .replace(/<link rel="stylesheet" crossorigin href=/g, '<link rel="stylesheet" href=')
  .replace(/ crossorigin/g, '');
writeFileSync(f, html);
if (!existsSync(join(dist, 'art'))) throw new Error('art folder missing from dist');
let total = 0; const walk = (d) => { for (const x of readdirSync(d)) { const p = join(d, x); const st = statSync(p); if (st.isDirectory()) walk(p); else total += st.size; } }; walk(dist);
console.log(`postbuild: index.html patched for file://, dist size ${(total / 1048576).toFixed(2)} MB`);
