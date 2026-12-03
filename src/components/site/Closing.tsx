import { useRef, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { gsap, MQ, useGSAP } from '../../motion/gsap';
import { revealLines } from '../../motion/reveal';

interface Action {
  label: string;
  to: string;
}

interface ClosingProps {
  title?: string;
  text?: string;
  primary?: Action;
  /** Pass null to hide the secondary button (Portfolio). */
  secondary?: Action | null;
  /** Extra content above the panel (Home's orb hands off into it). */
  children?: ReactNode;
  className?: string;
}

/**
 * Shared closing call to action ("Bring us the hard part").
 * Motion: the panel grows in (scale .9 → 1, radius 48 → 32) as it enters,
 * the title masks in, and a mint glow follows the cursor (lerp) on desktop.
 * Buttons press to .97. Reduced motion: static.
 */
export const Closing = ({
  title = 'Bring us the hard part',
  text = 'A half-formed idea, or a product that has stopped scaling. Either way you get back a written plan and a price before anyone starts work.',
  primary = { label: 'Request a quote', to: '/contact' },
  secondary = { label: 'See our work', to: '/portfolio' },
  children,
  className = '',
}: ClosingProps) => {
  const root = useRef<HTMLElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const glow = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        gsap.fromTo(
          panel.current,
          { scale: 0.9, borderRadius: 48 },
          { scale: 1, borderRadius: 32, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top 90%', end: 'top 35%', scrub: 0.6 } },
        );
        const t = root.current?.querySelector('[data-closing-title]');
        if (t) revealLines(t);
      });
      mm.add(`${MQ.motion} and ${MQ.desktop}`, () => {
        const el = panel.current;
        const g = glow.current;
        if (!el || !g) return;
        const xTo = gsap.quickTo(g, 'x', { duration: 0.8, ease: 'power3' });
        const yTo = gsap.quickTo(g, 'y', { duration: 0.8, ease: 'power3' });
        const move = (e: PointerEvent) => {
          const r = el.getBoundingClientRect();
          xTo(e.clientX - r.left - r.width / 2);
          yTo(e.clientY - r.top - r.height * 0.6);
        };
        el.addEventListener('pointermove', move);
        return () => el.removeEventListener('pointermove', move);
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} className={`bg-surface px-5 py-12 lg:px-24 lg:py-24 ${className}`}>
      {children}
      <div
        ref={panel}
        className="relative mx-auto flex max-w-[1248px] flex-col items-center gap-5 overflow-hidden rounded-3xl bg-cream px-6 py-14 text-center lg:gap-6 lg:rounded-[32px] lg:px-24 lg:py-28"
      >
        <div
          ref={glow}
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[60%] h-[130%] w-full -translate-x-1/2 -translate-y-1/2"
          style={{ background: 'radial-gradient(closest-side, #95D5B2 0%, rgba(149,213,178,0) 100%)' }}
        />
        <h2 data-closing-title className="relative lg:-mx-6 text-[34px] leading-[1.08] tracking-[-1.7px] text-ink lg:text-[64px] lg:leading-[1.05] lg:tracking-[-3.2px]">
          {title}
        </h2>
        <p className="relative max-w-[600px] text-base leading-[1.5] text-body lg:text-xl">{text}</p>
        <div className="relative flex w-full flex-col gap-2.5 lg:w-auto lg:flex-row lg:gap-3 lg:pt-2">
          <Link to={primary.to} className="sq-press rounded-full bg-ink px-6 py-3.5 text-base font-medium text-white hover:bg-forest">
            {primary.label}
          </Link>
          {secondary && (
            <Link to={secondary.to} className="sq-press rounded-full border border-ink px-[23px] py-[13px] text-base font-medium text-ink hover:bg-ink hover:text-white">
              {secondary.label}
            </Link>
          )}
        </div>
      </div>
    </section>
  );
};
