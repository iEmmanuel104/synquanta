import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, NavLink as RouterNavLink, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { navLinks } from '../../constants/navigation';
import { gsap, prefersReducedMotion } from '../../motion/gsap';
import { useLenis } from '../../motion/SmoothScroll';

const useIso = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * Site header (Motion system board, section 2).
 * - Current page link is bold ink; a soft cream pill follows the hovered link.
 * - Home only: transparent over the hero at the top (99px tall, 80 on mobile).
 * - After 80px of scroll it shrinks to 68px and frosts (white 80% + blur).
 * - Scrolling down hides it, scrolling up brings it back; <html data-header>
 *   tells sticky sub-bars (.sticky-sub) to follow it.
 */
export const Header = () => {
  const { pathname } = useLocation();
  const overlay = pathname === '/';
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const lenis = useLenis();

  // Scroll state
  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 80);
      const dy = y - lastY;
      if (Math.abs(dy) > 4) {
        const hide = dy > 0 && y > 240;
        setHidden(hide);
        document.documentElement.dataset.header = hide ? 'hidden' : 'shown';
      }
      lastY = y;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [pathname]);

  // Close the menu on navigation
  useEffect(() => setMenuOpen(false), [pathname]);

  const tall = overlay && !scrolled;
  const solid = scrolled;

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[120] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to main content
      </a>
      <header
        className={[
          'fixed inset-x-0 top-0 z-50 transition-[transform,background-color,height,border-color,backdrop-filter] duration-300 ease-[var(--ease-sq)]',
          hidden && !menuOpen ? '-translate-y-full' : 'translate-y-0',
          solid
            ? 'h-[68px] border-b border-line/80 bg-white/80 backdrop-blur-[12px]'
            : tall
              ? 'h-20 border-b border-transparent bg-transparent lg:h-[99px]'
              : 'h-[69px] border-b border-line bg-surface lg:h-[89px]',
        ].join(' ')}
      >
        <nav
          aria-label="Main navigation"
          className="mx-auto flex h-full max-w-[1440px] items-center justify-between px-5 lg:px-24"
        >
          <Link to="/" aria-label="SynQuanta home" className="shrink-0">
            <img
              src="/brand-kit/orbit-atom-logo-primary.svg"
              alt="SynQuanta"
              width={178}
              height={43}
              className={[
                'w-auto shrink-0 transition-[height] duration-300',
                solid ? 'h-[29px] min-[390px]:h-8 lg:h-9' : tall ? 'h-[29px] lg:h-[43px]' : 'h-[29px] lg:h-10',
              ].join(' ')}
            />
          </Link>

          <DesktopLinks pathname={pathname} />

          <div className="flex items-center gap-2.5">
            <Link
              to="/contact"
              // Never wraps. Narrow phones get a tighter pill; under 340px it steps
              // aside (the menu opens with the same button).
              className="sq-press whitespace-nowrap rounded-full bg-ink px-4 py-2.5 text-base font-medium text-white transition-colors hover:bg-forest max-[389px]:px-3.5 max-[389px]:text-[15px] max-[359px]:px-3 max-[359px]:text-sm max-[339px]:hidden lg:px-[22px] lg:py-3"
            >
              Request a quote
            </Link>
            <button
              type="button"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-line text-ink lg:hidden"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              onClick={() => setMenuOpen((o) => !o)}
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </nav>
      </header>
      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} lenis={lenis} />
    </>
  );
};

/** Desktop links with the hover pill that slides between them. */
const DesktopLinks = ({ pathname }: { pathname: string }) => {
  const wrap = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLSpanElement>(null);

  const moveTo = (el: HTMLElement | null) => {
    const p = pill.current;
    if (!p || !wrap.current) return;
    if (!el) {
      gsap.to(p, { autoAlpha: 0, duration: 0.2 });
      return;
    }
    const r = el.getBoundingClientRect();
    const w = wrap.current.getBoundingClientRect();
    const vars = { x: r.left - w.left - 14, width: r.width + 28, autoAlpha: 1 };
    if (prefersReducedMotion() || gsap.getProperty(p, 'autoAlpha') === 0) gsap.set(p, vars);
    else gsap.to(p, { ...vars, duration: 0.32, ease: 'back.out(1.1)' });
  };

  useIso(() => {
    gsap.set(pill.current, { autoAlpha: 0 });
  }, []);

  return (
    <div
      ref={wrap}
      className="relative hidden items-center gap-9 lg:flex"
      onMouseLeave={() => moveTo(null)}
    >
      <span
        ref={pill}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-1/2 -mt-[17px] h-[34px] rounded-full bg-cream"
      />
      {navLinks.map((l) => (
        <RouterNavLink
          key={l.to}
          to={l.to}
          end={l.to === '/'}
          onMouseEnter={(e) => moveTo(e.currentTarget)}
          onFocus={(e) => moveTo(e.currentTarget)}
          className={({ isActive }) =>
            [
              'relative z-[1] text-[15px] transition-colors',
              isActive || (l.to !== '/' && pathname.startsWith(l.to))
                ? 'font-semibold text-ink'
                : 'font-medium text-body hover:text-ink',
            ].join(' ')
          }
        >
          {l.label}
        </RouterNavLink>
      ))}
    </div>
  );
};

/** Mobile menu: a night sheet that drops from the top, links rise in. */
const MobileMenu = ({
  open,
  onClose,
  lenis,
}: {
  open: boolean;
  onClose: () => void;
  lenis: ReturnType<typeof useLenis>;
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);

  // Open/close animation. No matchMedia revert here: reverting on every toggle
  // would wipe the inline display before the close tween could run.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = prefersReducedMotion();
    gsap.killTweensOf([el, ...el.querySelectorAll('[data-menu-item]')]);
    if (open) {
      wasOpen.current = true;
      lenis?.stop();
      gsap.set(el, { display: 'flex' });
      if (reduce) {
        gsap.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.15, ease: 'none' });
      } else {
        gsap.fromTo(el, { autoAlpha: 1, clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 0.45, ease: 'power3.out' });
        gsap.fromTo(
          el.querySelectorAll('[data-menu-item]'),
          { yPercent: 60, opacity: 0 },
          { yPercent: 0, opacity: 1, stagger: 0.05, delay: 0.12, duration: 0.5 },
        );
      }
      // Move focus into the dialog.
      el.querySelector<HTMLElement>('a, button')?.focus({ preventScroll: true });
    } else if (wasOpen.current) {
      wasOpen.current = false;
      lenis?.start();
      const done = () => {
        gsap.set(el, { display: 'none', clearProps: 'clipPath,opacity,visibility' });
      };
      if (reduce) gsap.to(el, { autoAlpha: 0, duration: 0.15, ease: 'none', onComplete: done });
      else gsap.to(el, { clipPath: 'inset(0 0 100% 0)', duration: 0.35, ease: 'power3.in', onComplete: done });
      // Return focus to the toggle if it was inside the menu.
      if (el.contains(document.activeElement)) {
        document.querySelector<HTMLElement>('button[aria-controls="mobile-menu"]')?.focus({ preventScroll: true });
      }
    }
  }, [open, lenis]);

  // Escape closes; Tab stays inside the menu and its toggle button.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key !== 'Tab' || !ref.current) return;
      const toggle = document.querySelector<HTMLElement>('button[aria-controls="mobile-menu"]');
      const items = [toggle, ...ref.current.querySelectorAll<HTMLElement>('a, button')].filter(Boolean) as HTMLElement[];
      const i = items.indexOf(document.activeElement as HTMLElement);
      const next = e.shiftKey ? (i <= 0 ? items.length - 1 : i - 1) : i === -1 || i === items.length - 1 ? 0 : i + 1;
      e.preventDefault();
      items[next]?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <div
      ref={ref}
      id="mobile-menu"
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      className="fixed inset-x-0 bottom-0 top-[69px] z-40 hidden flex-col justify-between bg-night px-5 pb-10 pt-8 lg:hidden"
      data-lenis-prevent
    >
      <ul className="flex flex-col">
        {navLinks.map((l) => (
          <li key={l.to} data-menu-item className="border-b border-white/10">
            <Link to={l.to} onClick={onClose} className="block py-3.5 text-[40px] leading-tight tracking-[-0.04em] text-white">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
      <div data-menu-item className="flex flex-col gap-3">
        <Link to="/contact" onClick={onClose} className="rounded-full bg-mint py-3.5 text-center text-base font-semibold text-night">
          Request a quote
        </Link>
        <a href="mailto:info@synquanta.com" className="text-center text-[15px] text-on-night">
          info@synquanta.com
        </a>
      </div>
    </div>
  );
};
