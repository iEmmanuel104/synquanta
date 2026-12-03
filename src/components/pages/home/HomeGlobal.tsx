import { useRef, type RefObject } from 'react';
import { Link } from 'react-router-dom';
import { gsap, MQ, useGSAP } from '../../../motion/gsap';
import { Planet } from '../../site/Planet';

const GLOBE = 820; // desktop globe diameter (design)
const ORB = 64; // desktop closing orb diameter
const PLANET = Math.round(GLOBE * 1.2438 * 0.85); // Planet's image box is size / 0.85
const PLANET_M = Math.round(320 * 1.2438 * 0.85);

/** Arcs and pins in Globe Stage coordinates (664 × 900, design nodes MuhAD, xvhxq, Y5LRmF). */
const ARCS = ['M150 370 Q300 160 470 340', 'M330 510 Q460 430 590 510', 'M200 650 Q300 480 400 630'];
const PINS = [
  [150, 370],
  [470, 340],
  [330, 510],
  [590, 510],
  [200, 650],
  [400, 630],
];

/** offsetTop/offsetLeft of `el` measured from `ancestor` (ignores transforms). */
const offsetWithin = (el: HTMLElement, ancestor: HTMLElement) => {
  let x = 0;
  let y = 0;
  let n: HTMLElement | null = el;
  while (n && n !== ancestor) {
    x += n.offsetLeft;
    y += n.offsetTop;
    n = n.offsetParent as HTMLElement | null;
  }
  return { x, y };
};

const OverlapBar = ({ ticks }: { ticks: boolean }) => (
  <div className="flex flex-col gap-2 py-0 pt-2 lg:gap-2.5 lg:py-2" aria-label="Your working day and ours overlap for a few shared hours" role="img">
    <div className="relative flex h-3.5 items-center justify-between text-[11px] leading-[14px] text-body lg:h-4 lg:text-xs lg:font-medium">
      <span>Your day</span>
      <span className="absolute left-1/2 -translate-x-1/2 font-semibold text-forest">Shared hours</span>
      <span>Our day</span>
    </div>
    <div className="relative h-8 overflow-hidden rounded-full border border-line bg-white lg:h-10">
      <span className="absolute inset-y-0 left-0 w-[61.36%] bg-cream" />
      <span className="absolute inset-y-0 left-[38.64%] right-0 bg-[#95D5B266]" />
      <span data-shared-window className="absolute inset-y-0 left-[38.64%] w-[22.73%] bg-ink" />
    </div>
    {ticks && (
      <div className="relative h-4 text-xs text-[#8A9A90]" aria-hidden="true">
        <span className="absolute left-0">GMT−6</span>
        <span className="absolute left-[31.4%]">GMT</span>
        <span className="absolute left-[60%]">GMT+1</span>
        <span className="absolute right-0">GMT+3</span>
      </div>
    )}
  </div>
);

/**
 * Global: "We build for teams everywhere."
 * Desktop: the section pins; the globe grows from a 40px glowing dot to full
 * size (scrubbed) while it turns (cobe), the arcs draw between the pins and the
 * shared-hours window slides into place. On the way out the globe shrinks to a
 * dot and lands on the Closing orb (`orb`), which takes over.
 * Mobile: no pin; the globe turns while in view and the window slides in once.
 * Reduced motion: the static design.
 */
export const HomeGlobal = ({ orb }: { orb: RefObject<HTMLDivElement> }) => {
  const root = useRef<HTMLElement>(null);
  const travel = useRef<HTMLDivElement>(null);
  const grow = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(`${MQ.motion} and ${MQ.desktop}`, () => {
        const el = root.current!;
        const win = el.querySelector('[data-shared-window]');
        const arcs = el.querySelectorAll('[data-globe-arc]');
        const pins = el.querySelectorAll('[data-globe-pin]');

        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: el,
            start: 'center center',
            end: '+=90%',
            pin: true,
            scrub: 0.6,
            anticipatePin: 1,
          },
        });
        const spark = el.querySelector('[data-globe-spark]');
        gsap.set(spark, { autoAlpha: 1 });
        tl.fromTo(grow.current, { scale: 40 / GLOBE }, { scale: 1, duration: 0.6, ease: 'power1.inOut' }, 0)
          .to(spark, { autoAlpha: 0, scale: 3, duration: 0.25 }, 0.05)
          .fromTo(win, { xPercent: -170 }, { xPercent: 0, duration: 0.4, ease: 'sq' }, 0.15)
          .fromTo(arcs, { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.3, stagger: 0.08 }, 0.45)
          .fromTo(pins, { autoAlpha: 0, scale: 0 }, { autoAlpha: 1, scale: 1, duration: 0.15, stagger: 0.04, ease: 'back.out(2)' }, 0.45)
          .to({}, { duration: 0.15 });

        // Exit: shrink to a dot and land on the Closing orb.
        const target = orb.current;
        const closing = target?.offsetParent as HTMLElement | null;
        if (!target || !closing || !travel.current) return;
        const t = travel.current;
        const delta = () => {
          const g = offsetWithin(t, el);
          const gx = g.x + t.offsetWidth / 2;
          const gy = g.y + t.offsetHeight / 2;
          const ox = target.offsetLeft + target.offsetWidth / 2;
          const oy = target.offsetTop + target.offsetHeight / 2;
          // After the pin, Global sits directly above Closing.
          return { x: ox - gx, y: el.offsetHeight - gy + oy };
        };
        gsap.set(target, { autoAlpha: 0 });
        const exit = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: closing,
            start: 'top bottom',
            end: 'top 25%',
            scrub: 0.6,
            invalidateOnRefresh: true,
          },
        });
        exit
          .to(t, { x: () => delta().x, y: () => delta().y, scale: ORB / GLOBE, duration: 1, ease: 'power2.in' }, 0)
          .to(el.querySelector('[data-globe-overlay]'), { autoAlpha: 0, duration: 0.3 }, 0)
          .to(t, { autoAlpha: 0, duration: 0.12 }, 0.88)
          .to(target, { autoAlpha: 1, duration: 0.12 }, 0.88);
      });

      mm.add(`${MQ.motion} and ${MQ.mobile}`, () => {
        const el = root.current!;
        gsap.from(el.querySelector('[data-shared-window-mobile] [data-shared-window]'), {
          xPercent: -170,
          duration: 1,
          ease: 'sq',
          scrollTrigger: { trigger: el.querySelector('[data-shared-window-mobile]'), start: 'top 85%', once: true },
        });
        gsap.from(el.querySelector('[data-globe-mobile]'), {
          scale: 0.6,
          autoAlpha: 0,
          duration: 1.1,
          ease: 'sq',
          scrollTrigger: { trigger: el.querySelector('[data-globe-mobile]'), start: 'top 85%', once: true },
        });
      });
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      aria-labelledby="home-global-title"
      className="relative z-[3] bg-surface px-5 py-[72px] lg:flex lg:h-[900px] lg:items-center lg:overflow-x-clip lg:px-24 lg:py-0"
    >
      <div className="mx-auto flex w-full max-w-[1248px] flex-col lg:h-full lg:flex-row lg:items-center lg:gap-16">
        <div className="flex flex-col lg:w-[520px] lg:shrink-0">
          <h2
            id="home-global-title"
            className="text-4xl font-normal leading-[1.08] tracking-[-1.6px] text-ink lg:text-[56px] lg:leading-[1.05] lg:tracking-[-2.6px]"
          >
            We build for teams everywhere.
          </h2>
          <p className="mt-4 text-[17px] text-body lg:mt-6 lg:text-xl">Remote collaboration. Worldwide.</p>
          <p className="mt-4 max-w-[440px] text-base leading-[1.5] text-body lg:mt-6 lg:text-lg">
            Overlapping hours matter more than a shared postcode, and we plan the week around them.
          </p>
          <div className="mt-6 hidden pt-4 lg:block">
            <Link
              to="/contact"
              className="sq-press inline-flex h-[54px] items-center rounded-full bg-ink px-7 text-[17px] font-medium text-white hover:bg-forest"
            >
              Tell us where you’re building
            </Link>
          </div>
          <div className="mt-6 hidden w-[440px] lg:block">
            <OverlapBar ticks />
          </div>
          <div data-shared-window-mobile className="mt-4 lg:hidden">
            <OverlapBar ticks={false} />
          </div>
        </div>

        {/* Desktop globe stage */}
        <div className="relative hidden h-full flex-1 lg:block" aria-hidden="true">
          <div ref={travel} className="absolute left-[-78px] top-10" style={{ width: GLOBE, height: GLOBE }}>
            {/* Glowing dot the globe grows out of (motion only). */}
            <span
              data-globe-spark
              className="invisible absolute left-1/2 top-1/2 z-[1] h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{ background: 'radial-gradient(closest-side, #FFFFFF 0%, #95D5B2 35%, rgba(82,183,136,0.35) 60%, rgba(82,183,136,0) 100%)' }}
            />
            <div ref={grow} className="h-full w-full">
              {/* The design crops the globe image tighter than <Planet> does (1.2438 vs 1.176). */}
              <div className="relative h-full w-full overflow-hidden rounded-full shadow-[0_0_80px_#52B78855]">
                <div className="absolute" style={{ left: (GLOBE - PLANET) / 2, top: (GLOBE - PLANET) / 2 }}>
                  <Planet size={PLANET} />
                </div>
              </div>
            </div>
          </div>
          <svg
            data-globe-overlay
            className="pointer-events-none absolute left-0 top-0 overflow-visible"
            width="664"
            height="900"
            viewBox="0 0 664 900"
            fill="none"
          >
            {/* Dashed arcs drawn through a solid mask, so DrawSVG keeps the dash pattern. */}
            <defs>
              {ARCS.map((d, i) => (
                <mask key={d} id={`home-arc-${i}`} maskUnits="userSpaceOnUse" x="0" y="0" width="664" height="900">
                  <path data-globe-arc d={d} stroke="#fff" strokeWidth={6} strokeLinecap="round" />
                </mask>
              ))}
            </defs>
            {ARCS.map((d, i) => (
              <path
                key={d}
                d={d}
                mask={`url(#home-arc-${i})`}
                stroke="#95D5B2"
                strokeWidth={2}
                strokeLinecap="round"
                strokeDasharray="2 8"
              />
            ))}
            {PINS.map(([cx, cy]) => (
              <g key={`${cx}-${cy}`} data-globe-pin>
                <circle className="home-dot" cx={cx} cy={cy} r={7} fill="#D8F3DC" style={{ filter: 'drop-shadow(0 0 8px #52B788)' }} />
              </g>
            ))}
          </svg>
        </div>

        {/* Mobile globe */}
        <div data-globe-mobile className="mx-auto mt-5 lg:hidden" aria-hidden="true">
          <div className="relative h-80 w-80 overflow-hidden rounded-full shadow-[0_0_48px_#52B78855]">
            <div className="absolute" style={{ left: (320 - PLANET_M) / 2, top: (320 - PLANET_M) / 2 }}>
              <Planet size={PLANET_M} />
            </div>
          </div>
        </div>

        <Link
          to="/contact"
          className="sq-press mt-5 flex h-[52px] items-center justify-center rounded-full bg-ink text-base font-medium text-white hover:bg-forest lg:hidden"
        >
          Tell us where you’re building
        </Link>
      </div>
    </section>
  );
};
