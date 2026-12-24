// Build step, after `vite build`: each page carries only the styles it can use.
//
// Vite inlines the whole site's stylesheet into every page. That was 27KB of a 40KB
// page, and nothing shows until all of it has arrived. Here a page keeps what its own
// parts can use (about 12KB). The whole sheet is written once to /assets and loads after
// the page has finished; src/lib/siteCss.ts makes sure it is there before another page
// is drawn.
//
// A rule goes only when it needs a class that is written somewhere in src/ but in none
// of this page's files, nor in its HTML. A class no file mentions (a library adds it)
// therefore stays everywhere. The fonts are declared in the page only: a second time
// they would load again and the text would flicker.
//
// The structured data (JSON-LD) moves to the end of the page: nobody waits for it.
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import postcss from 'postcss';

const dist = new URL('../dist/', import.meta.url).pathname;
const src = new URL('../src/', import.meta.url).pathname;
const read = (path) => readFileSync(path, 'utf8');

// ---- What each page is made of ----

const isFile = (path) => existsSync(path) && statSync(path).isFile();

/** A file and everything it imports, except what `skip` says. */
const withImports = (file, skip = () => false, seen = new Set()) => {
  if (seen.has(file)) return seen;
  seen.add(file);
  for (const [, from] of read(file).matchAll(/(?:from|import)\s*\(?\s*'(\.[^']+)'/g)) {
    if (skip(from)) continue;
    const path = resolve(dirname(file), from);
    const found = [path, `${path}.tsx`, `${path}.ts`, join(path, 'index.ts'), join(path, 'index.tsx')].find(isFile);
    if (found && /\.tsx?$/.test(found)) withImports(found, skip, seen);
  }
  return seen;
};

/** Every word in a text that could be a class name. */
const words = (text) => text.split(/[\s"'`{}<>]+|(?<=\s|^)[()]|[(),;](?=\s|$)/);

const app = read(join(src, 'App.tsx')).replace(/\{\/\*[\s\S]*?\*\/\}/g, ''); // without the routes that are commented out
const everyFile = readdirSync(src, { recursive: true }).filter((f) => /\.tsx?$/.test(f)).map((f) => join(src, f));
const inSrc = new Set(everyFile.flatMap((f) => words(read(f))));
const shell = withImports(join(src, 'main.tsx'), (from) => from.startsWith('./pages/'));
const routes = new Map(
  [...app.matchAll(/<Route path="(\/[^"]*)" element=\{<(\w+) \/>\}/g)].map(([, path, name]) => [path, join(src, 'pages', `${name}.tsx`)]),
);

// ---- Which rules a page needs ----

/** `:not(…)`, `:is(…)`, `:where(…)` and `:has(…)` can match without the classes they name. */
const withoutOptional = (selector) => {
  let out = '';
  for (let i = 0; i < selector.length; i++) {
    const m = /^(?::(?:not|is|where|has)\(|\[)/.exec(selector.slice(i));
    if (!m || selector[i - 1] === '\\') {
      out += selector[i];
      continue;
    }
    const [open, close] = m[0] === '[' ? '[]' : '()';
    let depth = 1;
    i += m[0].length;
    for (; i < selector.length && depth; i++) {
      if (selector[i] === '\\') i++;
      else if (selector[i] === open) depth++;
      else if (selector[i] === close) depth--;
    }
    i--;
  }
  return out;
};

const unescape = (s) =>
  s.replace(/\\([0-9a-f]{1,6})\s?|\\(.)/gi, (_, hex, char) => (hex ? String.fromCodePoint(parseInt(hex, 16)) : char));

/** The classes an element needs for this selector to match. */
const needs = (selector) =>
  [...withoutOptional(selector).matchAll(/\.((?:\\[0-9a-f]{1,6}\s?|\\.|[\w-]|[^\x00-\x7f])+)/gi)].map((m) => unescape(m[1]));

const entities = { amp: '&', lt: '<', gt: '>', quot: '"', '#x27': "'", '#39': "'" };

const usedBy = (sheet, html, files) => {
  const here = new Set(files.flatMap((f) => words(read(f))));
  for (const [, value] of html.matchAll(/\sclass="([^"]*)"/g)) {
    for (const name of value.replace(/&(#?\w+);/g, (all, e) => entities[e] ?? all).split(/\s+/)) here.add(name);
  }
  // Names with quotes in them, like content-[''], are not one word: look for those as they are.
  const quoted = files.map(read).join('\n');
  const usable = (name) => here.has(name) || (/['"`{}<>]/.test(name) ? quoted.includes(name) : !inSrc.has(name));

  const root = postcss.parse(sheet);
  root.walkRules((rule) => {
    if (rule.parent.type === 'atrule' && rule.parent.name.endsWith('keyframes')) return;
    const keep = rule.selectors.filter((s) => needs(s).every(usable));
    if (!keep.length) rule.remove();
    else if (keep.length < rule.selectors.length) rule.selectors = keep;
  });
  root.walkAtRules((at) => {
    if (at.nodes && !at.nodes.length) at.remove();
  });
  return root.toString();
};

// ---- Rewrite the pages ----

let file;
for (const [route, page] of routes) {
  const path = join(dist, route, 'index.html');
  if (!existsSync(path)) throw new Error(`page-css: ${route} was not prerendered`);
  const html = read(path);
  const sheet = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1]).sort((a, b) => b.length - a.length)[0];
  if (!sheet || sheet.length < 50_000) throw new Error(`page-css: ${route} does not carry the site's stylesheet`);

  if (!file) {
    const rest = postcss.parse(sheet);
    rest.walkAtRules('font-face', (at) => at.remove());
    const css = rest.toString();
    file = `assets/site-${createHash('sha256').update(css).digest('hex').slice(0, 8)}.css`;
    writeFileSync(join(dist, file), css);
  }

  const css = usedBy(sheet, html, [...shell, ...withImports(page)]);
  const data = [];
  const out = html
    .replace(/<script type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>\s*/g, (all) => (data.push(all.trim()), ''))
    .replace(`<style>${sheet}</style>`, () => `<style>${css}</style>\n    <meta name="site-css" content="/${file}">`)
    .replace('</body>', () => `${data.join('\n')}\n</body>`);
  writeFileSync(path, out);
  console.log(`page-css: ${route.padEnd(16)} styles ${Math.round(sheet.length / 1024)}KB -> ${Math.round(css.length / 1024)}KB`);
}
