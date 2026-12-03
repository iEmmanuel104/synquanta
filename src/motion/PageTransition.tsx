import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { gsap, ScrollTrigger, prefersReducedMotion } from './gsap';
import { useLenis } from './SmoothScroll';
import { setCovered } from './pageEnter';

/**
 * Site-wide page transition (Motion system board, section 1).
 *
 * Click an internal link: a forest sheet with a rounded top rises over the
 * page, the Orbit Atom mark turns once (first navigation of a visit only),
 * the route changes underneath, then the sheet keeps rising off the top and
 * the new page's heading masks in. Later navigations are the sheet alone.
 * A click while a transition runs cancels it and goes straight to the page.
 * Back/forward: the sheet only exits (reverse direction). Reduced motion: a
 * 150ms crossfade of the page.
 */
export const PageTransition = () => {
  const sheet = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLImageElement>(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const lenis = useLenis();
  const tl = useRef<gsap.core.Timeline | null>(null);
  const firstNav = useRef(true);
  const pending = useRef<string | null>(null);

  // Intercept internal link clicks.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a');
      if (!a || a.target === '_blank' || a.hasAttribute('download') || a.dataset.noTransition !== undefined) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname) return; // same page (hash links etc.)
      e.preventDefault();
      const to = url.pathname + url.search + url.hash;

      // A click mid-transition skips straight to the page.
      if (tl.current?.isActive()) {
        tl.current.kill();
        go(to, true);
        return;
      }

      if (prefersReducedMotion() || !sheet.current) {
        go(to, true);
        return;
      }

      const first = firstNav.current;
      firstNav.current = false;
      pending.current = to;
      const t = gsap.timeline();
      tl.current = t;
      t.set(sheet.current, { yPercent: 100, autoAlpha: 1 })
        .set(mark.current, { rotate: 0, autoAlpha: first ? 1 : 0 })
        .to(sheet.current, { yPercent: 0, duration: first ? 0.5 : 0.3, ease: 'power2.inOut' })
        .add(() => setCovered(true));
      if (first) t.to(mark.current, { rotate: 360, duration: 0.3, ease: 'power2.inOut' });
      t.add(() => go(to, false));
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lenis]);

  const go = (to: string, instant: boolean) => {
    pending.current = to;
    navigate(to);
    if (instant) {
      gsap.set(sheet.current, { autoAlpha: 0, yPercent: 100 });
      setCovered(false);
    }
  };

  // After the route changes: reset scroll, refresh triggers, uncover.
  useEffect(() => {
    lenis?.scrollTo(0, { immediate: true, force: true });
    const id = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
      if (pending.current && sheet.current && gsap.getProperty(sheet.current, 'autoAlpha') === 1) {
        tl.current = gsap
          .timeline()
          .to(sheet.current, { yPercent: -100, duration: 0.35, ease: 'power2.out' })
          .add(() => setCovered(false), '-=0.2')
          .set(sheet.current, { autoAlpha: 0, yPercent: 100 });
      } else if (prefersReducedMotion()) {
        gsap.fromTo('#main-content', { opacity: 0 }, { opacity: 1, duration: 0.15, ease: 'none' });
      }
      pending.current = null;
    });
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return (
    <div
      ref={sheet}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[100] flex items-center justify-center rounded-t-[32px] bg-ink"
      style={{ visibility: 'hidden', transform: 'translateY(100%)' }}
    >
      <img ref={mark} src="/brand-kit/orbit-atom-logomark-white.svg" alt="" className="h-20 w-20" />
    </div>
  );
};
