import { useRef } from 'react';
import { Picture } from '../../ui/Picture';
import { gsap, MQ, useGSAP } from '../../../motion/gsap';
import { revealLines } from '../../../motion/reveal';
import { onPageEnter } from '../../../motion/pageEnter';
import { introPlayed } from '../../../motion/boot';

type Mode = 'questionnaire' | 'booking';

const EXPECT = ['Tell us about your business', 'We reply within one working day', 'Session with our team'];

// Fixed positions (percent of the hero) for the twinkling city lights. Kept static so the prerender matches.
const LIGHTS: [number, number][] = [
  [8, 46], [14, 53], [21, 44], [27, 58], [33, 49], [39, 55], [46, 43], [52, 51], [57, 60],
  [63, 47], [69, 56], [74, 45], [79, 52], [85, 59], [90, 48], [95, 55], [18, 64], [43, 66], [66, 67], [88, 65],
];

/**
 * ERP hero: full-bleed city at night under a night-green shade.
 * Load: the title lines rise and the 1·2·3 strip ticks in left to right.
 * Desktop scroll (★): the hero pins for one screen while the intake band rises
 * over it; the city shrinks into a rounded card (scale 1 → .86, radius 0 → 32).
 * Mobile: no pin, the image corners round to 24 and it scales to .94.
 * Reduced motion: still.
 */
export const ErpHero = ({ onStart }: { onStart: (m: Mode) => void }) => {
  const wrap = useRef<HTMLElement>(null);
  const card = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const root = wrap.current;
      const cardEl = card.current;
      if (!root || !cardEl) return;
      const q = gsap.utils.selector(root);
      const mm = gsap.matchMedia();

      mm.add(MQ.motion, () => {
        let cancel = () => {};
        // First load: CSS plays the intro (motion/boot.ts).
        if (!introPlayed()) {
          const title = q('[data-erp-title]')[0];
          const fades = q('[data-erp-fade]');
          const ticks = q('[data-erp-tick]');
          gsap.set([...fades, ...ticks], { autoAlpha: 0 });
          gsap.set(title, { autoAlpha: 0 });

          cancel = onPageEnter(() => {
            gsap.set(title, { autoAlpha: 1 });
            revealLines(title, { onScroll: false, delay: 0.15 });
            gsap
              .timeline()
              .fromTo(fades[0], { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.6 }, 0)
              .fromTo(fades.slice(1), { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.11 }, 0.42)
              .fromTo(ticks, { autoAlpha: 0, x: -14 }, { autoAlpha: 1, x: 0, duration: 0.5, stagger: 0.14 }, 0.8);
          });
        }

        // City lights twinkle, each on its own clock.
        q('.erp-twinkle').forEach((dot, i) => {
          gsap.to(dot, {
            opacity: 0.25 + ((i * 37) % 50) / 100,
            duration: 1.4 + ((i * 53) % 17) / 10,
            delay: ((i * 29) % 30) / 10,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
          });
        });

        return () => cancel();
      });

      // ★ Zoom-out: pin for one screen, shrink into a card behind the intake.
      mm.add(`${MQ.motion} and ${MQ.desktop}`, () => {
        gsap
          .timeline({
            defaults: { ease: 'none' },
            scrollTrigger: {
              trigger: root,
              start: 0,
              end: () => `+=${root.offsetHeight}`,
              pin: true,
              pinSpacing: false,
              anticipatePin: 1,
              scrub: true,
              invalidateOnRefresh: true,
            },
          })
          .fromTo(cardEl, { scale: 1, borderRadius: 0 }, { scale: 0.86, borderRadius: 37 /* 32px once scaled */, duration: 1 }, 0)
          // Fully covered by the intake band by now; hide it so no sliver shows when the pin releases.
          .to(cardEl, { autoAlpha: 0, duration: 0.04 }, 0.96);
      });

      mm.add(`${MQ.motion} and ${MQ.mobile}`, () => {
        gsap.fromTo(
          cardEl,
          { scale: 1, borderRadius: 0 },
          {
            scale: 0.94,
            borderRadius: 24,
            ease: 'none',
            scrollTrigger: { trigger: root, start: 0, end: () => `+=${root.offsetHeight * 0.8}`, scrub: true, invalidateOnRefresh: true },
          },
        );
      });
    },
    { scope: wrap },
  );

  return (
    <section ref={wrap} aria-labelledby="erp-hero-title" className="relative z-0">
      <div
        ref={card}
        className="relative flex min-h-[720px] origin-[50%_35%] flex-col justify-end overflow-hidden bg-night px-5 pb-6 pt-[120px] lg:min-h-[max(640px,calc(100svh-89px))] lg:px-24 lg:pb-[72px]"
      >
        <Picture
          src="/r2/products-city.jpg"
          noAvif
          phone
          alt=""
          {...{ fetchpriority: 'high' }}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
        />
        <div aria-hidden="true" className="erp-hero-shade absolute inset-0" />
        <div aria-hidden="true" className="absolute inset-0 hidden lg:block">
          {LIGHTS.map(([x, y]) => (
            <span key={`${x}-${y}`} className="erp-twinkle" style={{ left: `${x}%`, top: `${y}%` }} />
          ))}
        </div>

        <div className="relative mx-auto flex w-full max-w-[1248px] flex-col gap-5 lg:gap-7">
          <p data-intro data-erp-fade className="text-sm font-medium text-cream lg:text-[15px]">
            Custom business systems (ERP)
          </p>
          <h1
            id="erp-hero-title"
            data-intro
            data-erp-title
            className="font-normal max-w-[820px] text-[40px] leading-[1.04] tracking-[-2px] text-white lg:text-[72px] lg:tracking-[-3.6px]"
          >
            One system for your whole business.
          </h1>
          <p data-intro data-erp-fade className="max-w-[620px] text-[17px] leading-[1.5] text-white/80 lg:text-xl">
            Your sales, stock, money, staff and reports in one place, built around the way your business already works.
          </p>
          <div data-intro data-erp-fade className="flex flex-col gap-3 lg:flex-row">
            <button
              type="button"
              onClick={() => onStart('questionnaire')}
              className="sq-press rounded-full bg-white px-6 py-3.5 text-base font-medium leading-[1.3] text-ink hover:bg-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Tell us about your business
            </button>
            <button
              type="button"
              onClick={() => onStart('booking')}
              className="sq-press rounded-full border border-white px-[23px] py-[13px] text-base font-medium leading-[1.3] text-white hover:bg-white hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Book a session
            </button>
          </div>
          <ol aria-label="What happens next" className="flex flex-col gap-3 border-t border-white/20 pt-4 lg:flex-row lg:gap-8 lg:pt-6">
            {EXPECT.map((t, i) => (
              <li key={t} data-intro data-erp-tick className="flex items-center gap-2.5">
                <span className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full bg-white/15 text-[13px] font-semibold text-white">
                  {i + 1}
                </span>
                <span className="text-sm font-medium text-white lg:text-[15px]">{t}</span>
              </li>
            ))}
          </ol>
        </div>

        <div data-intro data-erp-fade aria-hidden="true" className="absolute bottom-10 right-[66px] hidden flex-col items-center gap-2.5 lg:flex">
          <span className="text-[13px] font-medium text-white">Scroll</span>
          <span className="erp-scroll-line h-11 w-0.5" />
        </div>
      </div>
    </section>
  );
};
