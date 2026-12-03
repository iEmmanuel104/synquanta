// Build guard for the Content-Security-Policy in security-headers.json (served
// by functions/_middleware.ts).
//
// The CSP allows inline <script> blocks by their sha256 only. If an inline
// script in index.html changes (or a new one appears) without its hash being
// updated, the browser silently blocks it in production. This check runs after
// `vite build` and fails the build instead, printing the hash to add.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const dist = new URL('../dist/', import.meta.url).pathname;
const csp = JSON.parse(readFileSync(new URL('../security-headers.json', import.meta.url), 'utf8'))[
  'Content-Security-Policy'
];
if (!csp) {
  console.error('check-csp: no Content-Security-Policy in security-headers.json');
  process.exit(1);
}
const allowed = new Set([...csp.matchAll(/'(sha256-[A-Za-z0-9+/=]+)'/g)].map((m) => m[1]));

const htmlFiles = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (name.endsWith('.html')) htmlFiles.push(p);
  }
};
walk(dist);

const missing = new Map();
for (const file of htmlFiles) {
  const html = readFileSync(file, 'utf8');
  for (const m of html.matchAll(/<script(?![^>]*(?<![\w-])src=)([^>]*)>([\s\S]*?)<\/script>/g)) {
    const [, attrs, body] = m;
    if (/type=["']application\/ld\+json["']/.test(attrs)) continue; // data, not executed
    const hash = 'sha256-' + createHash('sha256').update(body).digest('base64');
    if (!allowed.has(hash)) missing.set(hash, file.slice(dist.length));
  }
}

if (missing.size) {
  console.error('check-csp: inline scripts not allowed by the CSP in security-headers.json:');
  for (const [hash, file] of missing) console.error(`  '${hash}'  (first seen in ${file})`);
  process.exit(1);
}
console.log(`check-csp: ${htmlFiles.length} pages, every inline script is allowed by the CSP`);
