/**
 * Festive offer: 12 months free maintenance on new builds, for quotes requested
 * by 15 January 2027. The terms are on /terms#festive-offer.
 *
 * The popup itself is components/site/offerPopup.ts and styles/festive-offer.css,
 * built as a script of its own (vite.config.ts). It and the site's script never
 * import each other: each has a copy of this file, and they talk through the
 * events at the end of it.
 *
 * The popup and the contact form's note switch themselves off when the offer
 * ends. To remove the offer for good, delete this file, the two above and the
 * lines that use them (QuickAnswers.tsx, useEnquiry.ts, vite.config.ts). Keep the
 * /terms section while anyone who took the offer is still inside their 12 months.
 */
/** The end of 15 January in US Pacific time, the last of our visitors to get there. */
const ENDS = Date.UTC(2027, 0, 16, 8);

/** localStorage: when this visitor was shown the popup. */
const SEEN_KEY = 'sq-offer-seen';
/** localStorage: they chose "Request a quote" in it. */
const CLAIMED_KEY = 'sq-offer-claimed';

/** Pages the popup stays off: the form it leads to, the ERP and launch films landing pages and the legal pages. */
const QUIET_PAGES = /^\/(contact|erp|launch-films|terms|privacy)\b/;
const VISIT_MS = 30 * 60 * 1000;

// Blocked storage reads as '' (not null), so the popup never shows to someone
// we could not remember showing it to.
const read = (key: string) => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return '';
  }
};
const write = (key: string) => {
  try {
    window.localStorage.setItem(key, String(Date.now()));
  } catch {
    /* storage blocked */
  }
};

const offerOn = () => Date.now() < ENDS;

/** The popup may show on this page: the offer is running and this visitor has not seen it. */
export const offerDue = (path: string) => offerOn() && !QUIET_PAGES.test(path) && read(SEEN_KEY) === null;

/** Shown during this visit, so the chat's own welcome waits for a later one. */
export const offerJustSeen = () => Date.now() - Number(read(SEEN_KEY)) < VISIT_MS;

/** They came from the popup, so the contact form shows the note and the enquiry says so. */
export const offerClaimed = () => offerOn() && !!read(CLAIMED_KEY);

export const markOfferSeen = () => write(SEEN_KEY);
export const markOfferClaimed = () => write(CLAIMED_KEY);

// ---- Between the popup and the site's script ----

/** On window, from the site's script: they moved to another page. */
export const PAGE_CHANGED = 'sq-page-changed';
/** On window, from the popup: there is something for analytics (takeOfferReports). */
export const OFFER_REPORTED = 'sq-offer-reported';

type OfferReport = [event: string, props?: Record<string, unknown>];

/**
 * sessionStorage: what they did with the popup, until the site's script picks it up.
 * On a slow connection they can be on their way to /contact before it is there.
 */
const REPORTS_KEY = 'sq-offer-reports';

export const takeOfferReports = (): OfferReport[] => {
  try {
    const reports = window.sessionStorage.getItem(REPORTS_KEY);
    window.sessionStorage.removeItem(REPORTS_KEY);
    return JSON.parse(reports ?? '[]');
  } catch {
    return [];
  }
};

export const reportOffer = (...report: OfferReport) => {
  try {
    window.sessionStorage.setItem(REPORTS_KEY, JSON.stringify([...takeOfferReports(), report]));
  } catch {
    /* storage blocked */
  }
  window.dispatchEvent(new Event(OFFER_REPORTED));
};
