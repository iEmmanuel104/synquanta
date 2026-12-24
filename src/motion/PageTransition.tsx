import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { gsap, ScrollTrigger, prefersReducedMotion } from './gsap';
import { useLenis } from './SmoothScroll';
import { setCovered } from './pageEnter';
import { clearBoot } from './boot';
import { siteCss } from '../lib/siteCss';

/**
 * Site-wide page transition (Motion system board, section 1).
 *
 * Click an internal link: a forest sheet with a rounded top rises over the
 * page, the Orbit Atom mark turns once (first navigation of a visit only),
 * the route changes underneath, then the sheet keeps rising off the top and
 * the new page's heading masks in. Later navigations are the sheet alone.
 * A click while a transition runs cancels it and goes straight to the page.
 * Back/forward never animate, and cancel a transition in flight. Reduced
 * motion: a 150ms crossfade of the page.
 *
 * The click listener runs in the capture phase on `document`, before React's
 * own root listener, so it sees router <Link> clicks before react-router
 * handles them. Calling preventDefault() here makes <Link> skip its own
 * navigation (it checks event.defaultPrevented), and we navigate instead.
 */
export const PageTransition = () => {
  const sheet = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLImageElement>(null);
  const navigate = useNavigate();
  const { pathname, hash } = useLocation();
  const lenis = useLenis();
  const tl = useRef<gsap.core.Timeline | null>(null);
  const firstNav = useRef(true);
  const pending = useRef<string | null>(null);
  const turn = useRef(0);

  const hideSheet = () => {
    gsap.set(sheet.current, { autoAlpha: 0, yPercent: 100 });
    setCovered(false);
  };

  const go = async (to: string, instant: boolean) => {
    const mine = ++turn.current;
    pending.current = to;
    // The other page's styles: nearly always here already, and the wait is never seen, the sheet covers it.
    const styled = await Promise.race([siteCss(), new Promise<boolean>((done) => setTimeout(done, 4000, false))]);
    if (mine !== turn.current || pending.current !== to) return; // another click or the back button came first
    if (!styled) {
      hideSheet();
      window.location.assign(to); // no styles to be had: load the page the normal way, it brings its own
      return;
    }
    clearBoot();
    navigate(to);
    if (instant) hideSheet();
  };

  // Intercept internal link clicks (capture phase, see above).
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a');
      if (!a || !a.href || a.target === '_blank' || a.hasAttribute('download') || a.dataset.noTransition !== undefined) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      // Same page (hash links, ?query switches like /erp?path=book): let the router handle it.
      if (url.pathname === window.location.pathname) return;
      // Files served from /public (pdf, images) are not routes.
      if (/\.[a-z0-9]{2,5}$/i.test(url.pathname)) return;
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
      t.set(sheet.current, { y: 0, yPercent: 100, autoAlpha: 1 })
        .set(mark.current, { rotate: 0, autoAlpha: first ? 1 : 0 })
        .to(sheet.current, { yPercent: 0, duration: first ? 0.5 : 0.3, ease: 'power2.inOut' })
        .add(() => setCovered(true));
      if (first) t.to(mark.current, { rotate: 360, duration: 0.3, ease: 'power2.inOut' });
      t.add(() => go(to, false));
    };

    // Back/forward: drop any transition in flight so it can't navigate after the
    // browser already has.
    const onPop = () => {
      clearBoot();
      if (tl.current?.isActive()) tl.current.kill();
      pending.current = null;
      hideSheet();
    };

    document.addEventListener('click', onClick, true);
    window.addEventListener('popstate', onPop);
    return () => {
      document.removeEventListener('click', onClick, true);
      window.removeEventListener('popstate', onPop);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // After the route changes: reset scroll (unless a #hash is the target, which
  // the page or ScrollManager scrolls to), refresh triggers, uncover.
  useEffect(() => {
    if (!hash) lenis?.scrollTo(0, { immediate: true, force: true });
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
      data-page-sheet="" // the festive offer waits while it is up (offerPopup.ts)
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[100] flex items-center justify-center rounded-t-[32px] bg-ink"
      style={{ visibility: 'hidden' }}
    >
      <img ref={mark} src="/brand-kit/orbit-atom-logomark-white.svg?v=2" alt="" className="h-20 w-20" />
    </div>
  );
};
