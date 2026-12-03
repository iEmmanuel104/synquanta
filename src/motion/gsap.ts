/**
 * One place that registers GSAP and its plugins, so every component imports
 * `gsap` from here and never registers twice. All plugins used are free
 * (GSAP 3.13+ ships SplitText, DrawSVG and Flip at no cost).
 *
 * Safe to import during the prerender (react-dom/server): plugins are only
 * registered in the browser.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { Flip } from 'gsap/Flip';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { CustomEase } from 'gsap/CustomEase';
import { useGSAP } from '@gsap/react';

export const isBrowser = typeof window !== 'undefined';

if (isBrowser) {
  gsap.registerPlugin(ScrollTrigger, SplitText, Flip, DrawSVGPlugin, CustomEase, useGSAP);
  // The design's reveal curve: cubic-bezier(.22,1,.36,1).
  CustomEase.create('sq', '0.22,1,0.36,1');
  gsap.defaults({ ease: 'sq', duration: 0.7 });
}

/** Media queries every animation is wrapped in (gsap.matchMedia). */
export const MQ = {
  motion: '(prefers-reduced-motion: no-preference)',
  reduce: '(prefers-reduced-motion: reduce)',
  desktop: '(min-width: 1024px)',
  mobile: '(max-width: 1023px)',
} as const;

/** Timing tokens from the Motion system board. */
export const T = {
  micro: 0.15,
  ui: 0.28,
  reveal: 0.7,
  lineStagger: 0.08,
} as const;

export const prefersReducedMotion = () =>
  isBrowser && !!window.matchMedia && window.matchMedia(MQ.reduce).matches;

export { gsap, ScrollTrigger, SplitText, Flip, DrawSVGPlugin, useGSAP };
