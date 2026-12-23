import { build, defineConfig, type Plugin, type Rollup } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { vitePrerenderPlugin } from 'vite-prerender-plugin'

/**
 * Inline the built CSS into index.html instead of emitting a render-blocking
 * <link rel="stylesheet">. The whole stylesheet is only ~13KB gzipped, but as
 * an external file it costs a full round-trip before ANYTHING paints — and
 * Safari re-validates subresources on every reload, so that round-trip is paid
 * on each reload too. Inlined, the page styles (and the boot shell) paint the
 * moment the HTML arrives; the only remaining render-blocking resource is the
 * HTML itself.
 */
function inlineCss(): Plugin {
  return {
    name: 'synquanta:inline-css',
    apply: 'build',
    enforce: 'post',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const bundle = ctx.bundle
        if (!bundle) return html
        let out = html
        for (const [fileName, asset] of Object.entries(bundle)) {
          if (asset.type === 'asset' && fileName.endsWith('.css')) {
            const escaped = fileName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
            const linkRe = new RegExp(`<link[^>]+href="/${escaped}"[^>]*>`)
            if (linkRe.test(out)) {
              out = out.replace(linkRe, () => `<style>${asset.source}</style>`)
              delete bundle[fileName]
            }
          }
        }
        return out
      },
    },
  }
}

/**
 * Fetch the site's script after the page's own photo and fonts. The prerendered page
 * is complete without it, but the browser asks for both at the same priority, so on
 * phones the photo (what visitors are waiting for) often arrived behind 210KB of
 * script. Vite drops extra attributes from the script tag, so this adds it here.
 */
function scriptAfterPhoto(): Plugin {
  return {
    name: 'synquanta:script-after-photo',
    apply: 'build',
    transformIndexHtml: (html) =>
      html.replace(/<(script type="module"|link rel="modulepreload") /g, '<$1 fetchpriority="low" '),
  }
}

/**
 * The festive offer popup is a script of its own that every page asks for before the
 * site's script, so it can show as soon as the page does. It is built apart, and
 * nothing imports it: if it is blocked or fails to load, only the popup is missing.
 */
function offerPopup(): Plugin {
  let src = '/src/components/site/offerPopup.ts' // as it is while developing
  let building = false
  return {
    name: 'synquanta:offer-popup',
    configResolved(config) {
      building = config.command === 'build'
    },
    async buildStart() {
      if (!building) return
      const { output } = (await build({
        configFile: false,
        publicDir: false,
        logLevel: 'warn',
        build: {
          write: false,
          rollupOptions: { input: `.${src}`, output: { entryFileNames: 'assets/offer-[hash].js' } },
        },
      })) as Rollup.RollupOutput
      this.emitFile({ type: 'asset', fileName: output[0].fileName, source: output[0].code })
      src = `/${output[0].fileName}`
    },
    transformIndexHtml: (html) =>
      html.replace('<script type="module"', `<script type="module" async fetchpriority="high" src="${src}"></script>\n    $&`),
  }
}

// https://vitejs.dev/config/
// Deliberately default Vite chunking — no vendor splitting. The old 7-way split
// meant 7 modulepreloaded scripts on the critical path, and Safari is the
// slowest browser at resolving many parallel module requests (plus a known
// WebKit modulepreload caching quirk). One straightforward bundle is the
// stable, fast-everywhere configuration for a site this size.
//
// The one split keeps `react-dom/server` (build-only, 14KB) out of visitors'
// JavaScript. It takes both halves:
// - `entry-prerender.tsx` is named in the plugin options below, not in a script
//   tag in index.html, where it became part of the page's own entry.
// - `appChunk` puts exactly what main.tsx imports at startup into `app`. Left
//   alone, Rollup puts what the two entries share in the prerender's file.
let startup: Set<string> | undefined
const appChunk: Rollup.GetManualChunk = (id, { getModuleIds, getModuleInfo }) => {
  if (!startup) {
    const queue = [...getModuleIds()].filter((m) => m.endsWith('/src/main.tsx'))
    startup = new Set() // not main.tsx itself: the prerender loads `app` in Node, and main.tsx needs a browser
    for (const m of queue) {
      for (const dep of getModuleInfo(m)?.importedIds ?? []) {
        if (!startup.has(dep)) queue.push(dep)
        startup.add(dep)
      }
    }
  }
  return startup.has(id) ? 'app' : undefined
}

export default defineConfig({
  // Order matters: prerender renders each route into the HTML template, then
  // inlineCss() (enforce:'post') inlines the stylesheet into every emitted file.
  // renderTarget '#root' injects markup INTO #root and leaves the #sq-boot shell
  // and module scripts untouched.
  plugins: [
    react(),
    tailwindcss(),
    scriptAfterPhoto(),
    offerPopup(),
    vitePrerenderPlugin({ renderTarget: '#root', prerenderScript: '/src/entry-prerender.tsx' }),
    inlineCss(),
  ],
  build: { rollupOptions: { output: { manualChunks: appChunk } } },
})
