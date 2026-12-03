import { gsap, SplitText, T } from './gsap';

interface LineRevealOpts {
  /** Seconds before the first line starts. */
  delay?: number;
  /** Start when the element scrolls into view (default) or immediately. */
  onScroll?: boolean;
  stagger?: number;
}

/**
 * The site's heading reveal: each line rises out of a mask, 80ms apart,
 * on the `sq` curve. Re-splits automatically when fonts load or the width
 * changes. Call inside a gsap.matchMedia(MQ.motion) branch; returns the
 * SplitText instance (revert() restores the original markup).
 */
export const revealLines = (el: Element, { delay = 0, onScroll = true, stagger = T.lineStagger }: LineRevealOpts = {}) =>
  SplitText.create(el, {
    type: 'lines',
    mask: 'lines',
    autoSplit: true,
    linesClass: 'sq-line',
    onSplit(self) {
      return gsap.from(self.lines, {
        yPercent: 110,
        duration: T.reveal,
        stagger,
        delay,
        ease: 'sq',
        scrollTrigger: onScroll ? { trigger: el, start: 'top 88%', once: true } : undefined,
      });
    },
  });

/** Fade-and-rise for a group of blocks, used sparingly (one per container). */
export const riseIn = (targets: gsap.TweenTarget, trigger: Element, opts: gsap.TweenVars = {}) =>
  gsap.from(targets, {
    y: 24,
    autoAlpha: 0,
    duration: 0.6,
    stagger: 0.07,
    ease: 'sq',
    scrollTrigger: { trigger, start: 'top 85%', once: true },
    ...opts,
  });
