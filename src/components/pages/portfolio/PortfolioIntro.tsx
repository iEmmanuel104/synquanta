import { useRef } from 'react';
import { gsap, MQ, T, useGSAP, type SplitText } from '../../../motion/gsap';
import { revealLines } from '../../../motion/reveal';
import { onPageEnter } from '../../../motion/pageEnter';
import { portfolioProjects } from '../../../constants/portfolio';

const COUNT = portfolioProjects.length;

/**
 * Type-only intro: an oversized count beside the title. On load the count
 * runs 0 → 8 (600ms, ease-out) while the title lines rise; the grid's cards
 * then fan out underneath (WorkGrid). Reduced motion: static.
 */
export const PortfolioIntro = () => {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        const counts = gsap.utils.toArray<HTMLElement>('[data-count]', root.current);
        const title = root.current?.querySelector('[data-title]');
        const rest = gsap.utils.toArray<HTMLElement>('[data-rise]', root.current);
        gsap.set(counts, { autoAlpha: 0 });
        gsap.set(rest, { autoAlpha: 0, y: 16 });
        let split: SplitText | undefined;
        const cancel = onPageEnter(() => {
          const n = { v: 0 };
          gsap.set(counts, { autoAlpha: 1 });
          gsap.to(n, {
            v: COUNT,
            duration: 0.6,
            ease: 'power2.out',
            onUpdate: () => counts.forEach((el) => (el.textContent = String(Math.round(n.v)))),
          });
          if (title) split = revealLines(title, { onScroll: false, delay: 0.05 });
          gsap.to(rest, { autoAlpha: 1, y: 0, duration: T.reveal, stagger: 0.12, delay: 0.25 });
        });
        return () => {
          cancel();
          split?.revert();
        };
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} className="px-5 pb-12 pt-10 lg:px-24 lg:pb-14 lg:pt-24">
      <div className="mx-auto grid max-w-[1248px] grid-cols-[81px_1fr] gap-x-3.5 gap-y-5 lg:grid-cols-[182px_1fr] lg:gap-x-12 lg:gap-y-6">
        <p data-rise className="col-span-2 text-sm font-medium text-body lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:text-[15px]">
          Selected work<span className="max-lg:hidden"> · 2021–2026</span>
        </p>
        <span
          data-count
          data-intro
          aria-hidden="true"
          className="row-start-2 block self-end text-[150px] font-normal leading-[0.8] tracking-[-10px] text-ink tabular-nums lg:col-start-1 lg:row-span-3 lg:row-start-1 lg:text-[340px] lg:tracking-[-24px]"
        >
          {COUNT}
        </span>
        <h1 className="row-start-2 self-end text-[32px] font-normal leading-[1.02] tracking-[-1.4px] text-ink lg:col-start-2 lg:self-auto lg:text-[88px] lg:leading-[0.96] lg:tracking-[-4.6px]">
          <span className="sr-only">{COUNT} </span>
          <span data-title data-intro className="block">
            products we've <br className="max-lg:hidden" />
            designed and built.
          </span>
        </h1>
        <p
          data-rise
          className="col-span-2 text-[17px] leading-[1.5] text-body lg:col-span-1 lg:col-start-2 lg:row-start-3 lg:mb-6 lg:max-w-[620px] lg:text-xl"
        >
          Products we've shipped for founders, businesses and non-profits, from AI marketing and service marketplaces
          to fintech, education and e-commerce. Each one started as a conversation.
        </p>
      </div>
    </section>
  );
};
