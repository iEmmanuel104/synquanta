/**
 * Festive offer: 12 months free maintenance on new builds, for quotes requested
 * by 15 January 2027. The terms are on /terms#festive-offer.
 *
 * This file is in the first-load bundle, so it stays tiny. The popup itself
 * (components/site/FestiveOffer.tsx and styles/festive-offer.css) is a separate
 * file, fetched only when it is about to show.
 *
 * The popup and the contact form's note switch themselves off when the offer
 * ends. To remove the offer for good, delete this file, the two above and the
 * lines that use them. Keep the /terms section while anyone who took the offer
 * is still inside their 12 months.
 */

/** The end of 15 January in US Pacific time, the last of our visitors to get there. */
const ENDS = Date.UTC(2027, 0, 16, 8);

/** localStorage: when this visitor was shown the popup. */
const SEEN_KEY = 'sq-offer-seen';
/** localStorage: they chose "Request a quote" in it. */
const CLAIMED_KEY = 'sq-offer-claimed';

/** Pages the popup stays off: the form it leads to, the ERP landing page and the legal pages. */
const QUIET_PAGES = /^\/(contact|erp|terms|privacy)\b/;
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
