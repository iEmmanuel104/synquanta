/**
 * Smartsupp live chat.
 *
 * The widget is ~200KB of third-party script plus a websocket, so it never
 * competes with the page itself: it loads on the visitor's first scroll, tap
 * or key press, or 6s after the page has loaded, whichever comes first.
 *
 * Styling: the colour and position are set here. The button style, greeting,
 * operator name and avatar live in the Smartsupp dashboard (Settings > Chat
 * box), and the chat window itself is Smartsupp's iframe, so its font can't be
 * changed from the site.
 *
 * Smartsupp sets its own cookies and keeps chat transcripts; /privacy says so.
 * If you change what loads here, update that page in the same commit. Its
 * hosts are allowed in the CSP (security-headers.json).
 */

/** Public widget key. Not a secret: it is visible in the page source. */
const KEY = (import.meta.env.VITE_SMARTSUPP_KEY as string | undefined) ?? '6cfc83a68a08df02036a03db32ccc330521c305e';

type SmartsuppFn = ((...args: unknown[]) => void) & { _: unknown[][] };
type SmartsuppConfig = {
  key?: string;
  color?: string;
  offsetX?: number;
  offsetY?: number;
  orientation?: 'left' | 'right';
};

declare global {
  interface Window {
    _smartsupp?: SmartsuppConfig;
    smartsupp?: SmartsuppFn;
  }
}

let started = false;

const load = () => {
  if (started || !KEY) return;
  started = true;

  window._smartsupp = {
    ...(window._smartsupp ?? {}),
    key: KEY,
    color: '#1B4332', // --color-ink, the site's primary button colour
    offsetX: 20,
    offsetY: 20,
  };

  // Smartsupp's own queueing stub, from their install snippet.
  if (!window.smartsupp) {
    const stub = ((...args: unknown[]) => {
      stub._.push(args);
    }) as SmartsuppFn;
    stub._ = [];
    window.smartsupp = stub;
  }
  window.smartsupp('language', 'en');

  const s = document.createElement('script');
  s.type = 'text/javascript';
  s.async = true;
  s.src = 'https://www.smartsuppchat.com/loader.js?';
  document.head.appendChild(s);
};

/** Load the chat widget on first interaction, or 6s after the page load. */
export function initSmartsupp() {
  if (typeof window === 'undefined' || !KEY) return;

  const events = ['pointerdown', 'keydown', 'scroll', 'touchstart'] as const;
  let timer: number | undefined;
  const go = () => {
    events.forEach((e) => window.removeEventListener(e, go));
    if (timer) window.clearTimeout(timer);
    load();
  };
  events.forEach((e) => window.addEventListener(e, go, { once: true, passive: true }));

  const afterLoad = () => {
    timer = window.setTimeout(go, 6000);
  };
  if (document.readyState === 'complete') afterLoad();
  else window.addEventListener('load', afterLoad, { once: true });
}

/** Open the chat window (loads the widget first if it hasn't yet). */
export function openSmartsupp() {
  load();
  window.smartsupp?.('chat:open');
}
