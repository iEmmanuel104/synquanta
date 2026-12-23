// Cloudflare Pages serves dist/<route>/index.html at "/<route>/" and 308-redirects
// "/<route>" to it. Our canonical URLs have no trailing slash (as on Vercel), so
// each prerendered route is also written as dist/<route>.html, which Pages serves
// at "/<route>" directly.
//
// index.html preloads the home hero photo. No other page shows it, so its preload
// lines are taken out of every other page here.
import { readdirSync, existsSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
const dist = new URL('../dist/', import.meta.url).pathname;
for (const d of readdirSync(dist, { withFileTypes: true })) {
  const idx = join(dist, d.name, 'index.html');
  if (d.isDirectory() && existsSync(idx)) {
    const html = readFileSync(idx, 'utf8').replace(/<link rel="preload" href="\/r2\/hero[^>]*>\s*/g, '');
    writeFileSync(join(dist, d.name + '.html'), html);
    rmSync(idx);
    console.log('route', '/' + d.name);
  }
}
