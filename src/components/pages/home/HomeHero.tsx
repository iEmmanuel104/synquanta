import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { gsap, MQ, T, useGSAP } from '../../../motion/gsap';
import { revealLines } from '../../../motion/reveal';
import { onPageEnter } from '../../../motion/pageEnter';
import { HeroLoop } from './HeroLoop';
import { takeBoot } from '../../../motion/boot';

/**
 * Hero: the landscape under the transparent header (the header is global).
 * Motion: headline lines rise on load, then the CTAs. On desktop the hero pins
 * while the explainer sheet rises over it and the camera pushes into the hills
 * (scale 1 → 1.25, scrubbed). Mobile: no pin, the landscape drifts slower than
 * the sheet. The landscape itself loops (grass in the wind, clouds) once the
 * page has loaded: see HeroLoop. Reduced motion: still image, no pin.
 */
// End of the first-load entrance: last [data-boot] delay (.77s) + T.reveal.
const BOOT_END = 0.77 + T.reveal;

export const HomeHero = () => {
  const root = useRef<HTMLElement>(null);
  const media = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        const el = root.current!;
        const h1 = el.querySelector('h1')!;
        const after = el.querySelectorAll('[data-hero-after]');
        const eyebrow = el.querySelector('[data-hero-eyebrow]');

        // First load: the CSS entrance (index.html, [data-boot]) has been
        // playing since first paint. Carry on from the same point instead of
        // starting over, or do nothing if it already finished.
        const boot = takeBoot();
        if (boot !== null) {
          if (boot >= BOOT_END) return;
          const tl = gsap.timeline();
          // Same values as the CSS keyframes in index.html.
          tl.fromTo(eyebrow, { opacity: 0.01, y: 16 }, { opacity: 1, y: 0, duration: T.reveal }, 0)
            .fromTo(h1, { opacity: 0.01 }, { opacity: 1, duration: T.reveal }, 0.12)
            .fromTo(after, { opacity: 0.01, y: 16 }, { opacity: 1, y: 0, duration: T.reveal, stagger: 0.11 }, 0.55);
          tl.seek(boot);
          return;
        }

        gsap.set([eyebrow, ...after], { autoAlpha: 0, y: 16 });
        gsap.set(h1, { autoAlpha: 0 });
        let split: ReturnType<typeof revealLines> | undefined;
        const cancel = onPageEnter(() => {
          gsap.to(eyebrow, { autoAlpha: 1, y: 0, duration: T.reveal });
          gsap.set(h1, { autoAlpha: 1 });
          split = revealLines(h1, { onScroll: false, delay: 0.12 });
          gsap.to(after, { autoAlpha: 1, y: 0, duration: T.reveal, stagger: 0.11, delay: 0.55 });
        });
        return () => {
          cancel();
          split?.revert();
        };
      });

      mm.add(`${MQ.motion} and ${MQ.desktop}`, () => {
        gsap.fromTo(
          media.current,
          { scale: 1 },
          {
            scale: 1.25,
            ease: 'none',
            scrollTrigger: {
              trigger: root.current,
              start: 'top top',
              end: 'bottom top',
              scrub: true,
              pin: true,
              pinSpacing: false,
              anticipatePin: 1,
            },
          },
        );
      });

      mm.add(`${MQ.motion} and ${MQ.mobile}`, () => {
        gsap.to(media.current, {
          yPercent: 18,
          ease: 'none',
          scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true },
        });
      });
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      aria-labelledby="home-hero-title"
      className="relative h-[max(100svh,700px)] overflow-hidden lg:h-[max(100vh,760px)] lg:max-h-[1100px]"
    >
      <div ref={media} className="absolute inset-0 will-change-transform" aria-hidden="true">
        <picture>
          <source media="(min-width: 1024px)" srcSet="/r2/hero.webp" type="image/webp" />
          <source srcSet="/r2/hero-mobile.webp" type="image/webp" />
          <img
            src="/r2/hero.jpg"
            alt=""
            {...{ fetchpriority: "high" }}
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover object-bottom lg:object-center"
          />
        </picture>
        <HeroLoop />
        {/* Mobile wash so the copy reads over the sky. */}
        <div
          className="absolute inset-0 lg:hidden"
          style={{ background: 'linear-gradient(180deg, rgba(248,250,249,.85) 0%, rgba(248,250,249,.5) 40%, rgba(248,250,249,0) 62%)' }}
        />
      </div>

      <div className="relative mx-auto flex max-w-[1440px] flex-col px-5 pt-[120px] lg:items-center lg:px-24 lg:pt-[191px] lg:text-center">
        <p data-hero-eyebrow data-boot className="text-sm font-medium text-ink/75 lg:text-[15px]">
          A research-led product studio
        </p>
        <h1
          id="home-hero-title"
          data-boot
          style={{ ['--boot-delay' as string]: '0.12s' }}
          className="mt-[18px] max-w-[300px] text-[48px] font-normal leading-[1.02] tracking-[-2.4px] text-ink lg:mt-6 lg:max-w-none lg:text-[104px] lg:leading-none lg:tracking-[-5.2px]"
        >
          We bring ideas to life.
        </h1>
        <p
          data-hero-after
          data-boot
          style={{ ['--boot-delay' as string]: '0.55s' }}
          className="mt-[18px] max-w-[350px] text-[17px] leading-[1.5] text-[#2E4A3C] lg:mt-6 lg:max-w-[600px] lg:text-xl"
        >
          We design platforms, build web &amp; mobile products, and help startups go from first sketch to launch — researched first, then engineered to last.
        </p>
        <div
          data-hero-after
          data-boot
          style={{ ['--boot-delay' as string]: '0.66s' }}
          className="mt-[18px] flex flex-col gap-3 pt-2 lg:mt-6 lg:flex-row lg:items-center lg:gap-7"
        >
          <Link
            to="/contact"
            className="sq-press flex h-[52px] items-center justify-center rounded-full bg-ink px-7 text-base font-medium text-white hover:bg-forest lg:h-[54px] lg:text-[17px]"
          >
            Request a quote
          </Link>
          <Link
            to="/services"
            className="sq-press flex h-[52px] items-center justify-center rounded-full bg-white/70 text-base font-medium text-ink hover:bg-white lg:hidden"
          >
            Explore services
          </Link>
          <Link
            to="/services"
            className="hidden border-b border-ink pb-0.5 text-[17px] font-medium leading-[22px] text-ink transition-colors hover:border-forest hover:text-forest lg:inline-block"
          >
            Explore services
          </Link>
        </div>
      </div>

      <div
        data-hero-after
        data-boot
        style={{ ['--boot-delay' as string]: '0.77s' }}
        aria-hidden="true"
        className="absolute bottom-11 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 lg:bottom-[59px] lg:gap-2.5"
      >
        <span className="text-xs font-medium text-ink lg:text-[13px]">Scroll</span>
        <span className="relative block h-9 w-[1.5px] overflow-hidden lg:h-11">
          <span
            className="home-cue-line absolute inset-0 block"
            style={{ background: 'linear-gradient(180deg, #1B4332 0%, rgba(27,67,50,0) 100%)' }}
          />
        </span>
      </div>
    </section>
  );
};
