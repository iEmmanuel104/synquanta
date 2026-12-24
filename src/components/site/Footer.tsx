import { useEffect, useRef, useState, type RefObject } from 'react';
import { Link } from 'react-router-dom';
import { gsap, MQ, useGSAP } from '../../motion/gsap';
import { useLenis, scrollToTarget } from '../../motion/SmoothScroll';
import { Planet } from './Planet';

const PAGES_A = [
  { label: 'Home', to: '/' },
  { label: 'Services', to: '/services' },
  { label: 'Portfolio', to: '/portfolio' },
];
const PAGES_B = [
  { label: 'About', to: '/about' },
  { label: 'FAQ', to: '/faq' },
  { label: 'Contact', to: '/contact' },
];
const SERVICES = [
  { label: 'Web Application', to: '/services#web-development' },
  { label: 'Custom ERP', to: '/erp' },
  { label: 'AI Systems', to: '/services#ai-systems' },
  { label: 'Mobile Application', to: '/services#mobile-development' },
  { label: 'AI Integrations', to: '/services#ai-integrations' },
  { label: 'Launch Films', to: '/launch-films' },
];

const HALO = 'radial-gradient(closest-side, rgba(82,183,136,0.35) 55%, rgba(82,183,136,0) 100%)';

/**
 * True while the end of the page is at most one screen away, false once it no
 * longer is, undefined until the first time.
 *
 * On tall desktops the footer waits underneath the page (sticky), where browsers
 * count it as on screen: without this its planet loads and spins, unseen, on
 * every page, and is timed as that page's main image (LCP). For the same reason a
 * visitor who has not scrolled yet does not count, unless the end is in view.
 */
const useNearEnd = (end: RefObject<HTMLElement>) => {
  const [near, setNear] = useState<boolean>();
  useEffect(() => {
    const el = end.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        const e = entries[entries.length - 1];
        if (e.isIntersecting || e.boundingClientRect.top < 0) setNear(true);
        else setNear((was) => (was === undefined ? was : false));
      },
      { rootMargin: '0px 0px 100% 0px' },
    );
    const watch = () => io.observe(el);
    if (window.scrollY > 0 || el.getBoundingClientRect().top < window.innerHeight) watch();
    else window.addEventListener('scroll', watch, { once: true, passive: true });
    return () => {
      window.removeEventListener('scroll', watch);
      io.disconnect();
    };
  }, [end]);
  return near;
};

/**
 * Footer E · Planet rise (picked in Round 3).
 * The page lifts off the footer (sticky reveal on tall desktops). The planet
 * rises from the bottom-right corner as the footer comes into view
 * (y +120 → 0, scrubbed) and keeps turning; the dashed orbit draws and the
 * three dots pulse. Reduced motion: planet in place, arc drawn, no turning.
 */
export const Footer = () => {
  const root = useRef<HTMLElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const near = useNearEnd(end);
  const lenis = useLenis();

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        const trig = { trigger: root.current, start: 'top bottom', end: 'bottom bottom', scrub: 0.6 };
        gsap.from('[data-planet]', { y: 120, ease: 'none', scrollTrigger: trig });
        gsap.from('[data-orbit]', { drawSVG: '0%', ease: 'none', scrollTrigger: trig });
        gsap.to('[data-dot]', {
          scale: 1.6,
          opacity: 0.4,
          duration: 1.2,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
          stagger: { each: 0.4 },
          transformOrigin: '50% 50%',
        });
      });
    },
    { scope: root },
  );

  const linkCls = 'text-base leading-[1.2] text-white transition-colors hover:text-mint';

  return (
    <>
    <div ref={end} /> {/* where the page ends: the footer itself is sticky */}
    <footer ref={root} className="sq-footer-reveal relative overflow-hidden bg-night text-white">
      <div className="relative mx-auto max-w-[1440px]">
        {/* Planet, halo, orbit (desktop) */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden lg:block">
          <div className="absolute" style={{ width: 1100, height: 1100, right: -300, bottom: -540, background: HALO }} />
          {/* Created on the first approach; hiding it after that pauses it. */}
          <div data-planet hidden={!near} className="absolute" style={{ right: -120, bottom: -340 }}>
            {near !== undefined && <Planet size={740} />}
          </div>
          <svg data-orbit-wrap className="absolute overflow-visible" style={{ right: -240, bottom: 30 }} width={980} height={520} viewBox="0 0 980 520" fill="none">
            <path data-orbit d="M 0 520 C 120 120 760 -40 980 160" stroke="#95D5B2" strokeWidth={1.5} strokeDasharray="3 7" />
          </svg>
          {[
            [688, 402],
            [350, 262],
          ].map(([r, t], i) => (
            <span key={i} data-dot className="absolute h-2.5 w-2.5 rounded-full bg-mint" style={{ right: r, top: t }} />
          ))}
        </div>

        <div className="relative px-5 pb-0 pt-14 lg:px-24 lg:pb-[30px] lg:pt-24">
          {/* Top-right: back to top (desktop) */}
          <div className="absolute right-24 top-[108px] hidden items-center gap-6 lg:flex">
            <button type="button" onClick={() => scrollToTarget(lenis, 0)} className="text-sm text-white hover:text-mint">
              Back to top ↑
            </button>
          </div>

          <div className="flex max-w-[620px] flex-col gap-6 lg:gap-10">
            <Link to="/" aria-label="SynQuanta home" className="w-fit">
              <img src="/brand-kit/orbit-atom-logo-white.svg?v=2" alt="SynQuanta" width={200} height={48} className="h-9 w-auto lg:h-12" />
            </Link>
            <div className="flex flex-col gap-4">
              <p className="max-w-[560px] text-[28px] leading-[1.15] tracking-[-0.8px] lg:text-[40px] lg:tracking-[-1.2px]">
                Remote-first, with founders and teams in several countries.
              </p>
              <p className="hidden text-[17px] text-on-night lg:block">
                Time zones matter more than borders, and we plan around them.
              </p>
            </div>
            <div className="flex flex-col items-start gap-6 lg:flex-row lg:items-center lg:gap-5">
              <Link to="/contact" className="sq-press rounded-full bg-mint px-[22px] py-[13px] text-[15px] font-semibold text-night hover:bg-mint-soft lg:px-[26px] lg:py-[15px] lg:text-base lg:leading-[21px]">
                Start a project
              </Link>
              <a href="mailto:info@synquanta.com" className="sq-underline text-base font-medium text-white lg:text-[17px]">
                info@synquanta.com
              </a>
            </div>

            <div className="grid grid-cols-2 gap-6 border-t border-white/[0.12] pt-6 lg:flex lg:gap-[72px] lg:pt-8">
              <nav aria-label="Pages" className="lg:contents">
                <div className="flex flex-col gap-2.5 lg:gap-3">
                  <p className="text-sm leading-[1.2] text-mint">Pages</p>
                  {[...PAGES_A, ...PAGES_B].map((l, i) => (
                    <Link key={l.to} to={l.to} className={`${linkCls} text-[15px] lg:text-base ${i >= 3 ? 'lg:hidden' : ''}`}>
                      {l.label}
                    </Link>
                  ))}
                </div>
                <div className="hidden flex-col gap-3 lg:flex">
                  <p className="text-sm leading-[1.2] text-mint" aria-hidden="true">&nbsp;</p>
                  {PAGES_B.map((l) => (
                    <Link key={l.to} to={l.to} className={linkCls}>
                      {l.label}
                    </Link>
                  ))}
                </div>
              </nav>
              <nav aria-label="Services" className="flex flex-col gap-2.5 lg:gap-3">
                <p className="text-sm leading-[1.2] text-mint">Services</p>
                {SERVICES.map((l) => (
                  <Link key={l.label} to={l.to} className={`${linkCls} text-[15px] lg:text-base`}>
                    {l.label}
                  </Link>
                ))}
              </nav>
            </div>
          </div>

          {/* Legal row */}
          <div className="mt-10 flex flex-col gap-1.5 lg:mt-14 lg:flex-row lg:items-center lg:gap-10">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-on-night">
              <Link to="/terms" className="hover:text-white">Terms of Use</Link>
              <Link to="/privacy" className="hover:text-white">Privacy Policy</Link>
              <button type="button" onClick={() => scrollToTarget(lenis, 0)} className="hover:text-white lg:hidden">
                Back to top ↑
              </button>
            </div>
            <p className="text-xs text-on-night lg:text-sm lg:text-on-night-2">© 2026 SynQuanta Technologies Ltd.</p>
          </div>
        </div>

        {/* Planet (mobile): rises at the bottom */}
        <div aria-hidden="true" className="pointer-events-none relative mt-[70px] h-[280px] overflow-hidden lg:hidden">
          <div className="absolute left-1/2 top-[-60px] -translate-x-1/2 rounded-full" style={{ width: 560, height: 560, background: HALO }} />
          <svg className="absolute left-1/2 top-[-40px] -translate-x-1/2 overflow-visible" width={410} height={180} viewBox="0 0 410 180" fill="none">
            <path data-orbit d="M 0 180 C 80 20 300 -20 410 60" stroke="#95D5B2" strokeWidth={1.5} strokeDasharray="3 7" />
          </svg>
          <div data-planet className="absolute left-1/2 top-0 -translate-x-1/2">
            <Planet size={410} live={false} />
          </div>
        </div>
      </div>
    </footer>
    </>
  );
};
