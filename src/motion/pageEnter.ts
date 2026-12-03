/**
 * Page-intro coordination with the page transition.
 *
 * On a fresh load a page's intro (headline masks, counters) plays straight
 * away. After an in-app navigation the new page mounts underneath the
 * transition sheet, so its intro must wait until the sheet has left the
 * screen. `onPageEnter(cb)` handles both cases.
 */
let covered = false;
const listeners = new Set<() => void>();

export const setCovered = (v: boolean) => {
  covered = v;
  if (!v) {
    const pending = [...listeners];
    listeners.clear();
    pending.forEach((cb) => cb());
  }
};

export const isCovered = () => covered;

/** Run `cb` now, or as soon as the transition sheet uncovers the page. Returns a cancel fn. */
export const onPageEnter = (cb: () => void) => {
  if (!covered) {
    cb();
    return () => {};
  }
  listeners.add(cb);
  return () => listeners.delete(cb);
};
