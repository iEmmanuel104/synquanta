import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import Lenis from 'lenis';
import { gsap, ScrollTrigger, prefersReducedMotion } from './gsap';

const LenisContext = createContext<Lenis | null>(null);

/** The active Lenis instance (null under reduced motion or before mount). */
export const useLenis = () => useContext(LenisContext);

/**
 * Smooth scrolling (Lenis) driven by GSAP's ticker so ScrollTrigger scrubs stay
 * in lock-step with the scroll position. Skipped entirely under
 * prefers-reduced-motion: native scrolling, no smoothing.
 */
export const SmoothScroll = ({ children }: { children: ReactNode }) => {
  const [lenis, setLenis] = useState<Lenis | null>(null);
  const raf = useRef<(t: number) => void>();

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const l = new Lenis({ lerp: 0.12, smoothWheel: true });
    l.on('scroll', ScrollTrigger.update);
    raf.current = (t: number) => l.raf(t * 1000);
    gsap.ticker.add(raf.current);
    gsap.ticker.lagSmoothing(0);
    setLenis(l);
    return () => {
      if (raf.current) gsap.ticker.remove(raf.current);
      l.destroy();
      setLenis(null);
    };
  }, []);

  return <LenisContext.Provider value={lenis}>{children}</LenisContext.Provider>;
};

/** Smooth-scroll to a target (selector, element or y), falling back to native. */
export const scrollToTarget = (lenis: Lenis | null, target: string | HTMLElement | number, offset = 0) => {
  if (lenis) {
    lenis.scrollTo(target, { offset, duration: 1.1 });
    return;
  }
  if (typeof target === 'number') return window.scrollTo({ top: target + offset });
  const el = typeof target === 'string' ? document.querySelector(target) : target;
  if (el) window.scrollTo({ top: (el as HTMLElement).getBoundingClientRect().top + window.scrollY + offset });
};
