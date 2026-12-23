import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { gsap, MQ, ScrollTrigger, useGSAP } from '../../../motion/gsap';
import { onPageEnter } from '../../../motion/pageEnter';
import { introPlayed } from '../../../motion/boot';
import { portfolioProjects } from '../../../constants/portfolio';
import { WorkCard } from './WorkCard';

const [featured, ...rest] = portfolioProjects;
// Alternate the rest between the columns, newest first: A, B, A, B...
const colA = rest.filter((_, i) => i % 2 === 0);
const colB = rest.filter((_, i) => i % 2 === 1);
// The closing tile goes under column B, or under A when both hold the same number of cards.
const tileInA = colA.length === colB.length;
// Mobile reads as one list in date order; `order` re-threads the columns.
const orderOf = (slug: string) => portfolioProjects.findIndex((p) => p.slug === slug);

/**
 * The work grid (★ on the Portfolio motion notes).
 * - One featured card, then two columns; column B starts lower and drifts
 *   faster on scroll so the columns slide past each other. The shorter column
 *   ends with the "Let's build yours" tile.
 * - Load: cards fan out of a stack (desktop) or fade up in sequence (mobile).
 * Reduced motion: everything is static.
 */
export const WorkGrid = () => {
  const root = useRef<HTMLElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const colBRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      // Desktop: fan out of a stack, column B drifts, the closing tile fades up last.
      mm.add(`${MQ.motion} and ${MQ.desktop}`, () => {
        const g = grid.current!;
        const cards = gsap.utils.toArray<HTMLElement>('[data-card]', g);
        const inView = cards.filter((el) => el.getBoundingClientRect().top < window.innerHeight + 120);
        gsap.set(inView, { autoAlpha: 0 });
        const cancel = onPageEnter(() => {
          const box = g.getBoundingClientRect();
          const cx = box.left + box.width / 2;
          const cy = box.top + Math.min(300, window.innerHeight - box.top - 160);
          gsap.fromTo(
            inView,
            {
              autoAlpha: 1,
              x: (_i: number, el: HTMLElement) => {
                const r = el.getBoundingClientRect();
                return cx - (r.left + r.width / 2);
              },
              y: (_i: number, el: HTMLElement) => {
                const r = el.getBoundingClientRect();
                return cy - (r.top + r.height / 2);
              },
              rotation: (i: number) => (i % 2 ? 6 : -6) * (1 - i * 0.12),
              scale: 0.42,
            },
            {
              x: 0,
              y: 0,
              rotation: 0,
              scale: 1,
              duration: 0.9,
              ease: 'sq',
              delay: 0.3,
              stagger: 0.06,
              clearProps: 'transform',
            },
          );
        });

        if (colBRef.current) {
          gsap.fromTo(
            colBRef.current,
            { y: 110 },
            {
              y: -110,
              ease: 'none',
              scrollTrigger: { trigger: g, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true },
            },
          );
        }

        const next = g.querySelector('[data-next]');
        if (next) gsap.from(next, { autoAlpha: 0, y: 40, duration: 0.8, scrollTrigger: { trigger: next, start: 'top 92%', once: true } });
        return cancel;
      });

      // Mobile: cards fade up in sequence as they arrive.
      mm.add(`${MQ.motion} and ${MQ.mobile}`, () => {
        // On the first load the cards at the top are already showing: leave those be.
        const cards = gsap.utils
          .toArray<HTMLElement>('[data-card]', grid.current)
          .filter((el) => !introPlayed() || el.getBoundingClientRect().top > window.innerHeight);
        gsap.set(cards, { autoAlpha: 0, y: 24 });
        ScrollTrigger.batch(cards, {
          start: 'top 92%',
          once: true,
          onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.08, ease: 'sq', overwrite: true }),
        });
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} aria-label="Projects" className="px-5 pb-14 lg:px-24 lg:pb-28">
      <div className="mx-auto max-w-[1248px]">
        <div ref={grid} className="relative">
          <div data-hold className="flex flex-col gap-4 lg:gap-8">
            <div style={{ order: 0 }}>
              <WorkCard project={featured} featured />
            </div>
            <div className="contents lg:flex lg:items-start lg:gap-6">
              <div className="contents lg:flex lg:min-w-0 lg:flex-1 lg:flex-col lg:gap-8">
                {colA.map((p) => (
                  <div key={p.slug} style={{ order: orderOf(p.slug) }}>
                    <WorkCard project={p} />
                  </div>
                ))}
                {tileInA && <NextTile />}
              </div>
              <div ref={colBRef} className="contents lg:flex lg:min-w-0 lg:flex-1 lg:flex-col lg:gap-8 lg:pt-40">
                {colB.map((p) => (
                  <div key={p.slug} style={{ order: orderOf(p.slug) }}>
                    <WorkCard project={p} />
                  </div>
                ))}
                {!tileInA && <NextTile />}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

/** The closing tile (desktop only; mobile goes straight to the closing section). */
const NextTile = () => (
  <div
    data-next
    style={{ order: 99 }}
    className="hidden min-h-[466px] flex-col justify-between rounded-3xl bg-ink p-12 lg:flex"
  >
    <div className="flex max-w-[440px] flex-col gap-4">
      <h2 className="text-[44px] font-normal leading-[1.1] tracking-[-1.5px] text-white">Let's build yours.</h2>
      <p className="text-[17px] leading-[1.6] text-white/70">
        Tell us what you need built. You get a written plan and a quote back before any work starts.
      </p>
    </div>
    <Link
      to="/contact"
      className="sq-press self-start rounded-full bg-white px-7 py-4 text-base font-medium leading-[21px] text-ink hover:bg-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint"
    >
      Request a quote
    </Link>
  </div>
);
