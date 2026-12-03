import { forwardRef, useRef } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Code, FileLock, ShieldCheck } from 'lucide-react';
import { gsap, MQ, useGSAP } from '../../../motion/gsap';

const ITEMS = [
  { Icon: Code, title: 'Code and IP ownership', desc: 'You own the code and intellectual property we create for your project.' },
  { Icon: FileLock, title: 'NDA on request', desc: 'An NDA is available before you share confidential project details.' },
  { Icon: ShieldCheck, title: 'Security-first engineering', desc: 'Security is considered throughout design and development.' },
  { Icon: BookOpen, title: 'Documented handover', desc: 'We provide documentation to support your handover.' },
];

/**
 * Ownership: the night band. On desktop it is the curtain that slides up over
 * the pinned Process (HomeProcess pulls it up and holds the pin); this
 * component handles its own reveals: 'ownership' writes in left to right, the
 * commitment icons draw stroke by stroke (120ms stagger) and the dusk image
 * drifts at .85 speed. Mobile: plain reveal, no overlap.
 */
export const HomeOwnership = forwardRef<HTMLDivElement>(function HomeOwnership(_props, ref) {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        const el = root.current!;
        gsap.from(el.querySelectorAll('[data-own-rise]'), {
          y: 24,
          autoAlpha: 0,
          duration: 0.7,
          stagger: 0.1,
          scrollTrigger: { trigger: el, start: 'top 70%', once: true },
        });

        const accent = el.querySelector('[data-own-accent]');
        gsap.fromTo(
          accent,
          { clipPath: 'inset(-20% 100% -20% 0%)' },
          {
            clipPath: 'inset(-20% -4% -20% 0%)',
            duration: 1.1,
            ease: 'power2.inOut',
            delay: 0.35,
            scrollTrigger: { trigger: el, start: 'top 70%', once: true },
          },
        );

        gsap.utils.toArray<HTMLElement>('[data-own-item]', el).forEach((item, i) => {
          const strokes = item.querySelectorAll('svg path, svg rect, svg circle, svg line, svg polyline');
          gsap.fromTo(
            strokes,
            { drawSVG: '0%' },
            {
              drawSVG: '100%',
              duration: 0.9,
              stagger: 0.12,
              ease: 'power2.inOut',
              delay: (i % 2) * 0.12,
              scrollTrigger: { trigger: item, start: 'top 85%', once: true },
            },
          );
        });

        const bg = el.querySelector('[data-own-bg]');
        gsap.fromTo(
          bg,
          { yPercent: -8 },
          { yPercent: 8, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } },
        );
      });
    },
    { scope: root },
  );

  return (
    <div ref={ref} className="relative z-[2] bg-surface-2">
      <section
        ref={root}
        aria-labelledby="home-ownership-title"
        className="relative overflow-hidden rounded-t-[28px] bg-night px-5 py-[72px] text-white shadow-[0_-14px_40px_rgba(16,40,29,0.2)] lg:rounded-t-[40px] lg:px-24 lg:py-[120px] lg:shadow-[0_-20px_60px_rgba(16,40,29,0.2)]"
      >
        <div data-own-bg aria-hidden="true" className="absolute inset-x-0 -top-[10%] h-[120%]">
          <picture>
            <source srcSet="/r2/dusk.avif" type="image/avif" />
            <source srcSet="/r2/dusk.webp" type="image/webp" />
            <img src="/r2/dusk.jpg" alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
          </picture>
        </div>
        <div
          aria-hidden="true"
          className="absolute inset-0 hidden lg:block"
          style={{ background: 'linear-gradient(180deg, rgba(16,40,29,.95) 0%, rgba(16,40,29,.6) 45%, rgba(16,40,29,.9) 80%, rgba(16,40,29,.95) 100%)' }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 lg:hidden"
          style={{ background: 'linear-gradient(180deg, rgba(16,40,29,.95) 0%, rgba(16,40,29,.8) 60%, rgba(16,40,29,.5) 100%)' }}
        />

        <div className="relative mx-auto max-w-[1248px]">
          <div className="flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between lg:gap-1.5">
            <div>
              <h2
                id="home-ownership-title"
                className="text-4xl font-normal leading-[1.1] tracking-[-1.6px] text-white lg:whitespace-nowrap lg:text-[56px] lg:leading-[1.3] lg:tracking-[-2.6px]"
              >
                <span data-own-rise className="inline-block">Your product. Your code. Your</span>
                <br className="lg:hidden" />{' '}
                <span
                  data-own-accent
                  className="font-accent inline-block pr-1 text-[44px] leading-[1.3] tracking-normal text-mint lg:ml-0.5 lg:text-[64px]"
                >
                  ownership.
                </span>
              </h2>
              <p data-own-rise className="mt-7 text-base leading-[1.5] text-on-night lg:mt-5 lg:text-lg">
                Clear expectations from the first conversation through handover.
              </p>
            </div>
            <Link
              to="/contact"
              className="sq-press order-last hidden h-[54px] shrink-0 items-center rounded-full bg-white px-7 text-[17px] font-medium text-ink hover:bg-cream lg:inline-flex"
            >
              Talk through your requirements
            </Link>
          </div>

          <ul className="mt-7 grid gap-7 lg:ml-auto lg:mt-[200px] lg:w-[760px] lg:grid-cols-2 lg:gap-8">
            {ITEMS.map(({ Icon, title, desc }) => (
              <li key={title} data-own-item className="flex flex-col gap-2.5 border-t border-white/20 pt-5 lg:gap-4 lg:pt-7">
                <Icon aria-hidden="true" className="h-[22px] w-[22px] text-mint lg:h-6 lg:w-6" strokeWidth={1.75} />
                <h3 className="text-xl leading-[1.3] tracking-[-0.3px] text-white lg:text-[22px] lg:tracking-[-0.4px]">{title}</h3>
                <p className="text-base leading-[1.5] text-on-night">{desc}</p>
              </li>
            ))}
          </ul>

          <Link
            to="/contact"
            className="sq-press mt-7 flex h-[52px] items-center justify-center rounded-full bg-white text-base font-medium text-ink hover:bg-cream lg:hidden"
          >
            Talk through your requirements
          </Link>
        </div>
      </section>
    </div>
  );
});
