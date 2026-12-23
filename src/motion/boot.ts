/**
 * First load without waiting for JavaScript.
 *
 * The prerendered page is on screen long before the bundle has loaded, so its
 * intro plays in pure CSS from the first paint: <html> carries the `sq-boot`
 * class (inline script in index.html) and the intro elements are marked
 * [data-boot] or [data-intro]. React then attaches to that same page (main.tsx),
 * so every page's GSAP intro checks `introPlayed()` first and leaves it alone.
 * The first in-app navigation calls `clearBoot()`: from there on GSAP plays the
 * intros.
 */
let played = false;

/**
 * main.tsx, just before React attaches to a prerendered page: the entrance that
 * CSS started carries on. Whatever is still moving is copied to script
 * animations, which run on from the same moment. GSAP pins some hero sections by
 * moving them in the DOM, and a CSS animation would start again each time.
 */
export const keepBoot = () => {
  played = true;
  for (const css of document.getAnimations?.() ?? []) {
    const effect = css.effect as KeyframeEffect | null;
    if (!effect?.target || !(css as CSSAnimation).animationName?.startsWith('sq-boot')) continue;
    const copy = effect.target.animate(effect.getKeyframes(), effect.getTiming());
    if (css.startTime !== null) copy.startTime = css.startTime;
  }
  document.documentElement.classList.remove('sq-boot');
};

/** True on the page the visitor landed on: its intro is CSS's, don't play it again. */
export const introPlayed = () => played;

/** The first in-app navigation, or a page React draws from scratch. */
export const clearBoot = () => {
  played = false;
  document.documentElement.classList.remove('sq-boot');
};
