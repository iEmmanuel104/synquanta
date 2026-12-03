import { useEffect, useRef, useState, type RefObject } from 'react';
import { Link } from 'react-router-dom';
import { gsap, MQ, prefersReducedMotion, useGSAP } from '../../../motion/gsap';

const STEPS = [
  { n: '01', title: 'We research', desc: 'Understand your users, market and competition.', tone: 'cream' },
  { n: '02', title: 'We design', desc: 'Map the product and design the experience.', tone: 'ink' },
  { n: '03', title: 'We build', desc: 'Engineer fast, reliable web and mobile products, and ship to launch.', tone: 'white' },
] as const;

const TONE = {
  cream: { card: 'bg-cream', num: 'text-body', title: 'text-ink', desc: 'text-body' },
  ink: { card: 'bg-ink', num: 'text-on-night', title: 'text-white', desc: 'text-on-night' },
  white: { card: 'bg-white border border-line', num: 'text-body', title: 'text-ink', desc: 'text-body' },
} as const;

const RAIL_START = 360 / 1165; // the design's static rail fill (step 1 of 3)

/**
 * Process: a horizontal pinned track on desktop. Vertical scroll slides the
 * three cards sideways, the rail fills 01 → 03 and the thread runs along the
 * top of the track and ends in a dot. Incoming cards scale .96 → 1 and their
 * numerals count up. After the track, the pin holds for one more screen while
 * the Ownership band (`curtain`) slides up over it.
 * Mobile: swipe carousel with snap and dots, no pin.
 * Reduced motion: the design's static layout; the row scrolls sideways.
 */
export const HomeProcess = ({ curtain }: { curtain: RefObject<HTMLElement> }) => {
  const root = useRef<HTMLElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLOListElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const mobileTrack = useRef<HTMLOListElement>(null);
  const [slide, setSlide] = useState(0);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(`${MQ.motion} and ${MQ.desktop}`, () => {
        const el = root.current!;
        const vp = viewport.current!;
        const tr = track.current!;
        const fill = el.querySelector('[data-rail-fill]');
        const thread = el.querySelector('[data-process-thread]');
        const threadDot = el.querySelector('[data-process-thread-dot]');
        const cards = gsap.utils.toArray<HTMLElement>('[data-process-card]', tr);

        const dist = () => Math.max(0, tr.scrollWidth - head.current!.offsetWidth);
        // Timeline proportions are fixed at setup; the scroll lengths below are
        // functions, so a resize re-measures them on ScrollTrigger refresh.
        const vh = window.innerHeight;
        const slideLen = Math.max(dist(), 400) * 1.6;
        const scrollLen = () => Math.max(dist(), 400) * 1.6 + window.innerHeight;

        gsap.set(vp, { overflow: 'visible' });
        gsap.set(thread, { autoAlpha: 1, scaleX: 0, transformOrigin: 'left center' });
        gsap.set(threadDot, { autoAlpha: 0, scale: 0 });
        if (curtain.current) gsap.set(curtain.current, { marginTop: '-100vh' });

        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: el,
            // The section is at least one screen tall: pin when its bottom meets the viewport bottom.
            start: 'bottom bottom',
            end: () => `+=${scrollLen()}`,
            pin: true,
            scrub: 0.6,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        });
        tl.to(tr, { x: () => -dist(), duration: slideLen }, 0)
          .fromTo(fill, { scaleX: RAIL_START }, { scaleX: 1, duration: slideLen }, 0)
          .to(thread, { scaleX: 1, duration: slideLen }, 0)
          .to(threadDot, { autoAlpha: 1, scale: 1, duration: slideLen * 0.08, ease: 'back.out(2)' }, slideLen * 0.94)
          // Hold while the Ownership curtain covers the pinned section.
          .to({}, { duration: vh });

        cards.slice(1).forEach((card) => {
          gsap.fromTo(
            card,
            { scale: 0.96 },
            {
              scale: 1,
              ease: 'none',
              scrollTrigger: { trigger: card, containerAnimation: tl, start: 'left 95%', end: 'left 45%', scrub: true },
            },
          );
          const num = card.querySelector<HTMLElement>('[data-step-num]');
          if (num) {
            const target = Number(num.dataset.stepNum);
            const counter = { v: 0 };
            gsap.to(counter, {
              v: target,
              duration: 0.6,
              ease: 'power2.out',
              onUpdate: () => {
                num.textContent = String(Math.round(counter.v)).padStart(2, '0');
              },
              scrollTrigger: {
                trigger: card,
                containerAnimation: tl,
                start: 'left 70%',
                toggleActions: 'play none none reverse',
              },
            });
          }
        });

        return () => {
          cards.forEach((c) => {
            const num = c.querySelector<HTMLElement>('[data-step-num]');
            if (num) num.textContent = num.dataset.stepNum!.padStart(2, '0');
          });
        };
      });
    },
    { scope: root, dependencies: [] },
  );

  // Mobile carousel: active dot follows the snapped card.
  useEffect(() => {
    const el = mobileTrack.current;
    if (!el) return;
    const onScroll = () => {
      const first = el.firstElementChild as HTMLElement | null;
      const step = first ? first.offsetWidth + 12 : 312;
      setSlide(Math.max(0, Math.min(STEPS.length - 1, Math.round(el.scrollLeft / step))));
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  // Numeral counts up when a card snaps into place (mobile, motion only).
  const firstSlide = useRef(true);
  useEffect(() => {
    if (firstSlide.current) {
      firstSlide.current = false;
      return;
    }
    const num = mobileTrack.current?.children[slide]?.querySelector<HTMLElement>('[data-step-num]');
    if (!num || prefersReducedMotion()) return;
    const target = Number(num.dataset.stepNum);
    const counter = { v: 0 };
    gsap.to(counter, {
      v: target,
      duration: 0.5,
      ease: 'power2.out',
      onUpdate: () => {
        num.textContent = String(Math.round(counter.v)).padStart(2, '0');
      },
    });
  }, [slide]);

  return (
    <section
      ref={root}
      aria-labelledby="home-process-title"
      className="relative overflow-x-clip bg-surface-2 px-5 pb-[104px] pt-16 lg:flex lg:min-h-screen lg:flex-col lg:justify-center lg:px-24 lg:py-[120px]"
    >
      <div className="mx-auto w-full max-w-[1248px]">
        <div ref={head} className="flex items-end justify-between gap-8">
          <h2
            id="home-process-title"
            className="max-w-[760px] text-4xl font-normal leading-[1.08] tracking-[-1.6px] text-ink lg:text-[56px] lg:leading-[1.05] lg:tracking-[-2.6px]"
          >
            We research, design, and build — in that order.
          </h2>
          <Link
            to="/contact"
            className="sq-press hidden h-[49px] shrink-0 items-center rounded-full bg-ink px-[26px] text-base font-medium text-white hover:bg-forest lg:inline-flex"
          >
            Discuss your project
          </Link>
        </div>

        {/* Desktop track */}
        <div ref={viewport} className="home-track relative mt-16 hidden overflow-x-auto lg:-mr-24 lg:block">
          <span
            data-process-thread
            aria-hidden="true"
            className="pointer-events-none invisible absolute -left-24 right-24 -top-8 h-[1.5px] bg-forest"
          />
          <span
            data-process-thread-dot
            aria-hidden="true"
            className="pointer-events-none invisible absolute right-24 top-[-37px] h-3 w-3 translate-x-1/2 rounded-full border-2 border-surface-2 bg-sage-bright shadow-[0_0_14px_#52B788]"
          />
          <ol ref={track} className="flex w-max gap-6 pr-24 will-change-transform">
            {STEPS.map((s) => {
              const t = TONE[s.tone];
              return (
                <li
                  key={s.n}
                  data-process-card
                  className={`flex h-[478px] w-[640px] shrink-0 flex-col rounded-3xl p-10 ${t.card}`}
                >
                  <span
                    data-step-num={Number(s.n)}
                    aria-hidden="true"
                    className={`flex-1 text-[80px] font-light leading-none tracking-[-4px] ${t.num}`}
                  >
                    {s.n}
                  </span>
                  <h3 className={`text-[40px] font-normal leading-[1.3] tracking-[-1.6px] ${t.title}`}>{s.title}</h3>
                  <p className={`text-lg leading-[1.5] ${t.desc}`}>{s.desc}</p>
                </li>
              );
            })}
          </ol>
        </div>

        {/* Desktop rail */}
        <div className="mt-16 hidden items-center gap-6 lg:flex" aria-hidden="true">
          <span className="text-sm font-semibold text-ink">01</span>
          <span className="relative h-0.5 flex-1 bg-[#1B43321F]">
            <span
              data-rail-fill
              className="absolute inset-0 origin-left bg-ink"
              style={{ transform: `scaleX(${RAIL_START})` }}
            />
          </span>
          <span className="text-sm font-semibold text-[#8A9A90]">03</span>
        </div>

        {/* Mobile carousel */}
        <ol
          ref={mobileTrack}
          className="home-track -mx-5 mt-4 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 lg:hidden"
          aria-label="Our process"
        >
          {STEPS.map((s) => {
            const t = TONE[s.tone];
            return (
              <li
                key={s.n}
                className={`flex min-h-[261px] w-[300px] shrink-0 snap-start flex-col gap-2.5 rounded-[20px] p-7 ${t.card}`}
              >
                <span
                  data-step-num={Number(s.n)}
                  aria-hidden="true"
                  className={`text-[64px] font-light leading-none tracking-[-3px] ${t.num}`}
                >
                  {s.n}
                </span>
                <span className="h-6" aria-hidden="true" />
                <h3 className={`text-[30px] font-normal leading-[1.3] tracking-[-1.2px] ${t.title}`}>{s.title}</h3>
                <p className={`text-base leading-[1.5] ${t.desc}`}>{s.desc}</p>
              </li>
            );
          })}
        </ol>
        <div className="mt-4 flex items-center gap-2 pt-1 lg:hidden" aria-hidden="true">
          {STEPS.map((s, i) => (
            <span
              key={s.n}
              className={`h-1.5 rounded-full transition-all duration-300 ${i === slide ? 'w-6 bg-ink' : 'w-1.5 bg-[#1B433240]'}`}
            />
          ))}
        </div>
        <Link
          to="/contact"
          className="sq-press mt-10 flex h-[52px] items-center justify-center rounded-full bg-ink text-base font-medium text-white hover:bg-forest lg:hidden"
        >
          Discuss your project
        </Link>
      </div>
    </section>
  );
};
