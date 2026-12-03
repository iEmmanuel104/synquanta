/**
 * First-load hero entrance without waiting for JavaScript.
 *
 * The prerendered HTML marks hero elements with [data-boot]. While <html> has
 * the `sq-boot` class (set by the inline script in index.html), a pure CSS
 * entrance plays on them from the very first paint, so the hero text is on
 * screen (and counted as LCP) long before the bundle has loaded.
 *
 * main.tsx calls `captureBoot()` right before React renders over the
 * prerendered DOM: it records how far the CSS entrance got. The hero then
 * calls `takeBoot()` from its layout effect (after React's commit, before the
 * next paint): that drops the class, so the CSS animation can't override
 * GSAP, and returns the elapsed time in seconds for the GSAP timeline to seek
 * to (or the hero skips its intro if the CSS one already finished). The class
 * is dropped there and not in captureBoot because createRoot renders
 * asynchronously: dropping it early shows the prerendered text at full opacity
 * for a frame. The first in-app navigation calls `clearBoot()`, so later visits
 * get `null` and play the normal intro.
 */
const dropClass = () => document.documentElement.classList.remove('sq-boot');

let bootAt: number | null = null; // performance.now() at capture
let bootElapsed: number | null = null; // seconds of CSS entrance already played

export const captureBoot = () => {
  if (typeof document === 'undefined') return;
  if (!document.documentElement.classList.contains('sq-boot')) return;
  const el = document.querySelector('[data-boot]');
  if (!el) {
    dropClass(); // not the home page: nothing is animating
    return;
  }
  // The CSS animation on the first boot element (no delay). Measure from its
  // start time, not currentTime: a finished animation holds currentTime at
  // its end, which would rewind the elements that are still to come. No
  // animation means reduced motion: nothing to continue.
  const anim = el.getAnimations?.()[0];
  // performance.now(), not document.timeline.currentTime: the timeline only
  // advances per frame, and the bundle's parse/run is one long frameless task
  // while the compositor keeps the CSS animation moving.
  const start = anim?.startTime;
  bootElapsed =
    typeof start === 'number'
      ? Math.max(0, (performance.now() - start) / 1000)
      : Number.POSITIVE_INFINITY;
  bootAt = performance.now();
};

/** Seconds of entrance already shown on this first load, or null after the first navigation. */
export const takeBoot = (): number | null => {
  if (typeof document !== 'undefined') dropClass();
  if (bootElapsed === null || bootAt === null) return null;
  return bootElapsed + (performance.now() - bootAt) / 1000;
};

/** Called on the first in-app navigation: the first-load entrance is over. */
export const clearBoot = () => {
  dropClass();
  bootElapsed = null;
  bootAt = null;
};
