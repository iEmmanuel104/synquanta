import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { gsap, MQ, T, useGSAP, type SplitText } from '../../../motion/gsap';
import { revealLines } from '../../../motion/reveal';
import { onPageEnter } from '../../../motion/pageEnter';
import { introPlayed } from '../../../motion/boot';

/**
 * Type-only intro: the title lines rise, then the eyebrow, copy and link fade
 * up; the grid's cards then fan out underneath (WorkGrid). Reduced motion: static.
 */
export const PortfolioIntro = () => {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        if (introPlayed()) return; // first load: CSS plays it (motion/boot.ts)
        const title = root.current?.querySelector('[data-title]');
        const rest = gsap.utils.toArray<HTMLElement>('[data-rise]', root.current);
        gsap.set(rest, { autoAlpha: 0, y: 16 });
        let split: SplitText | undefined;
        const cancel = onPageEnter(() => {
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
    <section ref={root} className="px-5 pb-12 pt-10 lg:px-24 lg:pb-16 lg:pt-24">
      <div className="mx-auto flex max-w-[1248px] flex-col gap-5 lg:gap-6">
        <p data-rise data-intro className="text-sm font-medium text-body lg:text-[15px]">
          Selected work<span className="max-lg:hidden"> · 2021–2026</span>
        </p>
        <h1 className="max-w-[980px] text-[40px] font-normal leading-[1.02] tracking-[-1.6px] text-ink lg:text-[88px] lg:leading-[0.96] lg:tracking-[-4.6px]">
          <span data-title data-intro className="block">
            Some of the products we've designed and built.
          </span>
        </h1>
        <p data-rise data-intro className="max-w-[640px] text-[17px] leading-[1.5] text-body lg:text-xl">
          Built for founders, businesses and non-profits, from AI marketing and service marketplaces to fintech,
          education and e-commerce. Each one started as a conversation. Yours can too: tell us what you need and we'll
          design and build it.
        </p>
        <Link
          data-rise
          data-intro
          to="/contact"
          className="sq-press self-start rounded-full bg-ink px-6 py-3.5 text-base font-medium text-white transition-colors hover:bg-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
        >
          Start your project
        </Link>
      </div>
    </section>
  );
};
