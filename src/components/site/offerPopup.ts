import css from '../../styles/festive-offer.css?inline';
import { PAGE_CHANGED, markOfferClaimed, markOfferSeen, offerDue, reportOffer } from '../../constants/offer';

/**
 * The festive offer popup: 12 months free maintenance on new builds, until
 * 15 January 2027 (constants/offer.ts holds the date and who sees it).
 *
 * It glides in a beat after the page first appears, so it can't wait for the
 * site's script (210KB, React included). It is a script of its own instead, plain
 * DOM and about 4KB, which every page asks for first (offerPopup in vite.config.ts).
 * Keep it that way: no React, no images, no other imports. QuickAnswers.tsx tells
 * it about page changes and passes what it reports on to analytics.
 *
 * Computers get a centred card over a dimmed page (a modal <dialog>). Phones get
 * a card along the bottom with the page still usable behind it, because Google
 * can mark down popups that cover a phone page.
 *
 * Its button is an ordinary link. The page transition picks the click up
 * (motion/PageTransition.tsx); before the site's script is up, the browser
 * simply follows it.
 *
 * Design: design/home/design.pen, "Festive offer (popup)" (design-notes.md, Change 1).
 */

type Layout = 'card' | 'sheet';
type ClosedBy = 'x' | 'not_now' | 'esc' | 'outside';

/** Room for the centred card. Anything smaller gets the bottom sheet. */
const ROOMY = '(min-width: 640px) and (min-height: 560px)';
/** From the page's first paint to the popup setting off: time to see where you have landed. */
const BEAT_MS = 350;
/** The same after a later page change, where the page transition has to clear first. */
const NEXT_PAGE_MS = 800;
const RETRY_MS = 1000;
/** A tap in its first moments was meant for what was there before. */
const SETTLE_MS = 400;
const EXIT_MS = 200;

const wait = (ms: number) => new Promise<void>((done) => window.setTimeout(done, ms));

// ---- What it looks like ----

/** The string of lights as drawn for each layout: its box, and the curve the wire follows. */
const WIRE: Record<Layout, { w: number; h: number; curve: [number, number, number, number, number, number] }> = {
  card: { w: 760, h: 140, curve: [-10, 20, 330, 176, 668, -8] },
  sheet: { w: 366, h: 80, curve: [-6, 10, 156, 92, 312, -6] },
};

/** Twelve lights along the wire, one for each free month. */
const lights = ({ w, h, curve: [x0, y0, cx, cy, x1, y1] }: (typeof WIRE)[Layout]) =>
  Array.from({ length: 12 }, (_, i) => {
    const t = (i + 0.8) / 12.6;
    const u = 1 - t;
    const left = ((u * u * x0 + 2 * u * t * cx + t * t * x1) / w) * 100;
    const top = ((u * u * y0 + 2 * u * t * cy + t * t * y1) / h) * 100;
    return `<i class="fo-light" style="left:${left}%;top:${top}%;--i:${i}"><b></b></i>`;
  }).join('');

/** Three hills, back to front: the top and bottom of each one's shade, and its outline. */
const HILLS = [
  ['#2B6049', '#1C4535', 'M0 150C110 128 214 132 322 128C430 123 494 74 566 44C634 16 704 10 760 26V200H0Z'],
  ['#1C4635', '#143527', 'M0 164C120 146 240 150 352 156C470 162 560 128 640 98C694 78 732 74 760 78V200H0Z'],
  ['#143526', '#0D2219', 'M0 176C150 158 300 170 440 178C580 186 690 160 760 134V200H0Z'],
];
const shades = HILLS.map(
  ([from, to], i) =>
    `<linearGradient id="fo-hill-${i}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="200"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`,
).join('');
const hills = HILLS.map(([, , outline], i) => `<path fill="url(#fo-hill-${i})" d="${outline}"/>`).join('');

const TERMS =
  '<a class="fo-terms" href="/terms#festive-offer" target="_blank" rel="noopener">T&amp;Cs apply<span class="sr-only"> (opens in a new tab)</span></a>';

const markup = (layout: Layout) => {
  const wire = WIRE[layout];
  const [x0, y0, cx, cy, x1, y1] = wire.curve;
  const card = layout === 'card';
  return `<style>${css}</style>
<div class="fo-panel" tabindex="-1" data-nosnippet>
  <svg class="fo-hills" viewBox="${card ? '0 0 760 200' : '330 0 430 200'}" preserveAspectRatio="none" aria-hidden="true"><defs>${shades}</defs>${hills}</svg>
  <div class="fo-lights" aria-hidden="true">
    <svg viewBox="0 0 ${wire.w} ${wire.h}"><path d="M${x0} ${y0}Q${cx} ${cy} ${x1} ${y1}" fill="none" stroke="#5E7F70" stroke-width="1.4"/></svg>
    ${lights(wire)}
  </div>
  <div class="fo-copy">
    <p class="fo-label">Festive offer</p>
    <h2 id="fo-title" class="fo-title">12 months free maintenance</h2>
    <p id="fo-text" class="fo-text">Included on new builds when you request a quote by 15&nbsp;January.${card ? '' : ` ${TERMS}`}</p>
    <div class="fo-actions">
      <a class="fo-quote sq-press" href="/contact">Request a quote</a>
      <button type="button" class="fo-later"><span class="sq-underline">Not now</span></button>
      ${card ? TERMS : ''}
    </div>
  </div>
  <button type="button" class="fo-x sq-press" aria-label="Close the offer"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg></button>
</div>`;
};

// ---- Showing it ----

/** Takes the popup off the page at once. Null while there is none. */
let drop: (() => void) | null = null;

const show = () => {
  const layout: Layout = window.matchMedia(ROOMY).matches ? 'card' : 'sheet';
  const dialog = document.createElement('dialog');
  if (!dialog.showModal) return; // a browser without <dialog>
  dialog.className = `fo is-${layout}`;
  dialog.setAttribute('aria-labelledby', 'fo-title');
  dialog.setAttribute('aria-describedby', 'fo-text');
  dialog.innerHTML = markup(layout);
  document.body.append(dialog);
  const panel = dialog.querySelector<HTMLElement>('.fo-panel')!;

  let closing = false;
  const close = (by?: ClosedBy) => {
    if (closing) return;
    closing = true;
    dialog.classList.add('is-closing');
    if (by) reportOffer('festive_offer_closed', { by });
    window.setTimeout(() => drop?.(), EXIT_MS);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') close('esc');
  };
  drop = () => {
    drop = null;
    closing = true;
    window.removeEventListener('keydown', onKey);
    if (layout === 'card' && dialog.open) dialog.close(); // gives focus back to the page
    dialog.remove();
  };

  dialog.addEventListener('click', (e) => {
    const on = (part: string) => (e.target as Element).closest(part);
    if (on('.fo-x')) close('x');
    else if (on('.fo-later')) close('not_now');
    else if (on('.fo-quote')) {
      markOfferClaimed();
      reportOffer('festive_offer_clicked');
      close();
    }
  });

  markOfferSeen();
  reportOffer('festive_offer_seen', { layout });

  if (layout === 'sheet') {
    // Not show(): that moves focus, and the page behind is still in use.
    dialog.setAttribute('open', '');
    dialog.style.pointerEvents = 'none';
    window.setTimeout(() => (dialog.style.pointerEvents = ''), SETTLE_MS);
    window.addEventListener('keydown', onKey);
  } else {
    const settled = performance.now() + SETTLE_MS;
    dialog.showModal();
    // The card, not the button, so a stray Enter doesn't open the form.
    panel.focus({ preventScroll: true });
    dialog.addEventListener('pointerdown', (e) => {
      if (e.target === dialog && performance.now() > settled) close('outside');
    });
    dialog.addEventListener('cancel', (e) => {
      e.preventDefault(); // play the exit first
      close('esc');
    });
    dialog.addEventListener('close', () => close('esc')); // Chrome skips 'cancel' if the page was never touched
    // The page behind stays put. Done here rather than by hiding its scrollbar,
    // which would shift the page sideways on Windows.
    const hold = (e: WheelEvent | TouchEvent) => {
      if (('ctrlKey' in e && e.ctrlKey) || ('touches' in e && e.touches.length > 1)) return; // zooming
      e.preventDefault();
      e.stopPropagation();
    };
    dialog.addEventListener('wheel', hold, { passive: false });
    dialog.addEventListener('touchmove', hold, { passive: false });
    dialog.addEventListener('keydown', (e) => {
      const scrolls = [' ', 'PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown'].includes(e.key);
      if (scrolls && !(e.target as Element).closest('button')) e.preventDefault();
    });
  }

  void panel.offsetWidth; // settle the start, so the entrance runs from it
  dialog.classList.add('is-in');
};

// ---- When ----

/** They are chatting to us (the note lib/smartsupp.ts keeps for the visit). */
const chatting = () => {
  try {
    return window.sessionStorage.getItem('sq-chat-live') === '1';
  } catch {
    return false;
  }
};

/** Not a good moment: the tab is hidden, someone is typing, a menu or the chat panel is open, or the page is changing. */
const busy = () =>
  document.hidden ||
  !!document.activeElement?.matches('input, textarea, select') ||
  [...document.querySelectorAll('[role="dialog"], [data-page-sheet]')].some(
    (d) => d.getClientRects().length > 0 && getComputedStyle(d).visibility === 'visible',
  );

let page = '';
let timer = 0;

const attempt = () => {
  if (chatting() || !offerDue(page)) return;
  if (busy()) timer = window.setTimeout(attempt, RETRY_MS);
  else show();
};

const firstPaint = new Promise<number>((seen) => {
  new PerformanceObserver((list) => {
    const paint = list.getEntriesByName('first-contentful-paint')[0];
    if (paint) seen(paint.startTime);
  }).observe({ type: 'paint', buffered: true });
});

/**
 * The site's letters, which arrive with the page. Geist has a second, bigger file for
 * rare characters: document.fonts.load() would fetch that one as well.
 */
const lettersIn = () =>
  [...document.fonts].find((f) => f.family === 'Geist' && f.unicodeRange !== 'U+0-10FFFF')?.loaded.catch(() => {});

/** The page first, then the offer: a beat after the first paint, with the site's letters in. */
const pageSeen = async () => {
  const at = await firstPaint;
  await Promise.race([lettersIn(), wait(800)]);
  await wait(at + BEAT_MS - performance.now());
};

const onPage = () => {
  const path = window.location.pathname;
  if (path === page) return;
  const landing = !page;
  page = path;
  window.clearTimeout(timer);
  drop?.();
  if (!offerDue(path)) return;
  if (landing) void pageSeen().then(() => page === path && attempt());
  else timer = window.setTimeout(attempt, NEXT_PAGE_MS);
};

onPage();
window.addEventListener(PAGE_CHANGED, onPage);
