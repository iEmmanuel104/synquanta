import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { captureEvent } from '../../lib/posthog';
import { isChatLive } from '../../lib/smartsupp';
import { markOfferClaimed, markOfferSeen } from '../../constants/offer';
import '../../styles/festive-offer.css';

/**
 * The festive offer popup: 12 months free maintenance on new builds, until
 * 15 January 2027 (constants/offer.ts holds the date and who sees it).
 *
 * This file and its CSS are fetched by QuickAnswers.tsx just before the popup
 * shows, so they never count towards a page's first load. Keep it that way: do
 * not import it statically. No images, fonts or libraries: the scene is CSS and
 * two small inline SVGs.
 *
 * Computers get a centred card over a dimmed page (a modal <dialog>). Phones get
 * a card along the bottom with the page still usable behind it, because Google
 * can mark down popups that cover a phone page.
 *
 * Design: design/home/design.pen, "Festive offer (popup)" (design-notes.md, Change 1).
 */

type Layout = 'card' | 'sheet';
type ClosedBy = 'x' | 'not_now' | 'esc' | 'outside';

/** Room for the centred card. Anything smaller gets the bottom sheet. */
const ROOMY = '(min-width: 640px) and (min-height: 560px)';
const EXIT_MS = 200;
const RETRY_MS = 3000;

/** The string of lights as drawn for each layout: its box, and the curve the wire follows. */
const WIRE: Record<Layout, { w: number; h: number; curve: [number, number, number, number, number, number] }> = {
  card: { w: 760, h: 140, curve: [-10, 20, 330, 176, 668, -8] },
  sheet: { w: 366, h: 80, curve: [-6, 10, 156, 92, 312, -6] },
};

/** Twelve lights along the wire, one for each free month. */
const lightsFor = (layout: Layout) => {
  const { w, h, curve: [x0, y0, cx, cy, x1, y1] } = WIRE[layout];
  return Array.from({ length: 12 }, (_, i) => {
    const t = (i + 0.8) / 12.6;
    const u = 1 - t;
    return {
      left: `${((u * u * x0 + 2 * u * t * cx + t * t * x1) / w) * 100}%`,
      top: `${((u * u * y0 + 2 * u * t * cy + t * t * y1) / h) * 100}%`,
      '--i': i,
    } as CSSProperties;
  });
};

/** Not a good moment: the tab is hidden, someone is typing or chatting to us, or a menu is open. */
const busy = () =>
  document.hidden ||
  isChatLive() ||
  !!document.activeElement?.matches('input, textarea, select') ||
  [...document.querySelectorAll('[role="dialog"]')].some((d) => d.getClientRects().length > 0);

const Terms = () => (
  <a className="fo-terms" href="/terms#festive-offer" target="_blank" rel="noopener">
    T&amp;Cs apply<span className="sr-only"> (opens in a new tab)</span>
  </a>
);

export function FestiveOffer({ onShow, onDone }: { onShow: () => void; onDone: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<Layout | null>(null);
  const [closing, setClosing] = useState(false);

  // Hold until it interrupts nothing.
  useEffect(() => {
    let timer = 0;
    const check = () => {
      if (!dialogRef.current?.showModal) return; // a browser without <dialog>
      if (busy()) timer = window.setTimeout(check, RETRY_MS);
      else setLayout(window.matchMedia(ROOMY).matches ? 'card' : 'sheet');
    };
    check();
    return () => window.clearTimeout(timer);
  }, []);

  const close = (by?: ClosedBy) => {
    if (closing) return;
    setClosing(true);
    if (by) captureEvent('festive_offer_closed', { by });
    window.setTimeout(onDone, EXIT_MS);
  };

  // Open it, before the browser paints.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!layout || !dialog) return;
    markOfferSeen();
    captureEvent('festive_offer_seen', { layout });
    onShow();

    if (layout === 'sheet') {
      // Not show(): that moves focus, and the page behind is still in use.
      dialog.setAttribute('open', '');
      return;
    }

    dialog.showModal();
    // The card, not the button, so a stray Enter doesn't open the form.
    cardRef.current?.focus({ preventScroll: true });
    // The page behind stays put. Done here rather than by hiding its scrollbar,
    // which would shift the page sideways on Windows.
    const hold = (e: WheelEvent | TouchEvent) => {
      if (('ctrlKey' in e && e.ctrlKey) || ('touches' in e && e.touches.length > 1)) return; // zooming
      e.preventDefault();
      e.stopPropagation();
    };
    const holdKeys = (e: KeyboardEvent) => {
      const scrolls = [' ', 'PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown'].includes(e.key);
      if (scrolls && !(e.target as Element).closest('button')) e.preventDefault();
    };
    dialog.addEventListener('wheel', hold, { passive: false });
    dialog.addEventListener('touchmove', hold, { passive: false });
    dialog.addEventListener('keydown', holdKeys);
    return () => {
      dialog.removeEventListener('wheel', hold);
      dialog.removeEventListener('touchmove', hold);
      dialog.removeEventListener('keydown', holdKeys);
      if (dialog.open) dialog.close(); // gives focus back to the page
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout]);

  // The browser handles Escape for the modal card; the sheet needs its own.
  useEffect(() => {
    if (layout !== 'sheet') return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close('esc');
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const wire = WIRE[layout ?? 'card'];
  const [x0, y0, cx, cy, x1, y1] = wire.curve;

  return (
    <dialog
      ref={dialogRef}
      className={`fo${layout ? ` is-${layout}` : ''}${closing ? ' is-closing' : ''}`}
      aria-labelledby="fo-title"
      aria-describedby="fo-text"
      onCancel={(e) => {
        e.preventDefault(); // play the exit first
        close('esc');
      }}
      onClose={() => close('esc')} // Chrome skips onCancel if the page was never touched
      onPointerDown={(e) => layout === 'card' && e.target === e.currentTarget && close('outside')}
    >
      {layout && (
        <div className="fo-panel" ref={cardRef} tabIndex={-1}>
          <svg className="fo-hills" viewBox={layout === 'card' ? '0 0 760 200' : '330 0 430 200'} preserveAspectRatio="none" aria-hidden="true">
            <defs>
              {[['#2B6049', '#1C4535'], ['#1C4635', '#143527'], ['#143526', '#0D2219']].map(([from, to], i) => (
                <linearGradient key={i} id={`fo-hill-${i}`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="200">
                  <stop stopColor={from} />
                  <stop offset="1" stopColor={to} />
                </linearGradient>
              ))}
            </defs>
            <path fill="url(#fo-hill-0)" d="M0 150C110 128 214 132 322 128C430 123 494 74 566 44C634 16 704 10 760 26V200H0Z" />
            <path fill="url(#fo-hill-1)" d="M0 164C120 146 240 150 352 156C470 162 560 128 640 98C694 78 732 74 760 78V200H0Z" />
            <path fill="url(#fo-hill-2)" d="M0 176C150 158 300 170 440 178C580 186 690 160 760 134V200H0Z" />
          </svg>
          <div className="fo-lights" aria-hidden="true">
            <svg viewBox={`0 0 ${wire.w} ${wire.h}`}>
              <path d={`M${x0} ${y0}Q${cx} ${cy} ${x1} ${y1}`} fill="none" stroke="#5E7F70" strokeWidth="1.4" />
            </svg>
            {lightsFor(layout).map((style, i) => (
              <i key={i} className="fo-light" style={style}>
                <b />
              </i>
            ))}
          </div>

          <div className="fo-copy">
            <p className="fo-label">Festive offer</p>
            <h2 id="fo-title" className="fo-title">12 months free maintenance</h2>
            <p id="fo-text" className="fo-text">
              Included on new builds when you request a quote by 15&nbsp;January.
              {layout === 'sheet' && <> <Terms /></>}
            </p>
            <div className="fo-actions">
              <Link
                to="/contact"
                className="fo-quote sq-press"
                onClick={() => {
                  markOfferClaimed();
                  captureEvent('festive_offer_clicked');
                  close();
                }}
              >
                Request a quote
              </Link>
              <button type="button" className="fo-later" onClick={() => close('not_now')}>
                <span className="sq-underline">Not now</span>
              </button>
              {layout === 'card' && <Terms />}
            </div>
          </div>

          <button type="button" className="fo-x sq-press" onClick={() => close('x')} aria-label="Close the offer">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}
    </dialog>
  );
}
