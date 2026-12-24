import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import App from './App.tsx'
import './styles/index.css'
import { initPostHog } from './lib/posthog'
import { initFacebookPixel } from './lib/facebook-pixel'
import { clearBoot, keepBoot } from './motion/boot'
import { initSmartsupp } from './lib/smartsupp'
import { siteCss } from './lib/siteCss'

const root = document.getElementById('root')!
const app = (
  <StrictMode>
    <HelmetProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </HelmetProvider>
  </StrictMode>
)

// The prerendered page is already on screen, so React attaches to it (hydrates)
// instead of throwing it away and drawing it again, which on a phone cost a
// second or more and made the main content count as "late" (LCP). This needs the
// first client render to match the prerender: read anything only the browser
// knows (URL query, storage, screen size) in an effect, never while rendering.
// If a page ever does differ, React quietly falls back to drawing it itself.
//
// Unknown URLs are served the home page's HTML, and the dev server serves none:
// there the canonical link doesn't match the address, and React draws the page.
const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
if (canonical && new URL(canonical.href).pathname === window.location.pathname) {
  keepBoot()
  root.normalize() // Cloudflare hides emails and its script puts them back, which can split a sentence in two
  hydrateRoot(root, app)
} else {
  clearBoot()
  void siteCss().then(() => createRoot(root).render(app)) // the styles that came with the page are the home page's
}

// Analytics is non-critical: load + init posthog-js and the Meta Pixel only
// once the page has loaded and the browser is idle (or 2s later as a fallback),
// so neither competes with the page's own photos and fonts or the initial render
// on slow mobile devices. Nothing is lost by
// deferring — the first $pageview is queued by capturePageview(), and fbq's own
// stub queues anything fired before fbevents.js lands.
if (typeof window !== 'undefined') {
  // Live chat: loads when Quick answers or a chat opens (lib/smartsupp.ts).
  initSmartsupp()

  const ric =
    window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 2000))
  const afterLoad = () =>
    ric(() => {
      void siteCss() // ready for the next page
      void initPostHog()
      initFacebookPixel()
    })
  if (document.readyState === 'complete') afterLoad()
  else window.addEventListener('load', afterLoad, { once: true })
}
