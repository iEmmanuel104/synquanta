import { useEffect, useRef, useState } from 'react';
import { gsap, MQ, ScrollTrigger, useGSAP } from '../../../motion/gsap';
import { scrollToTarget, useLenis } from '../../../motion/SmoothScroll';
import { values } from '../../../constants';
import { valueIcons } from '../services/valueIcons';
import { DigitRoll } from '../services/DigitRoll';

const TOTAL = String(values.length).padStart(2, '0');
/** Mobile card width + gap, the carousel's snap step. */
const STEP = 312;

/**
 * ★ Values as a pinned sequence on night green.
 * Desktop: pinned ~300vh; each scroll step swaps the value: the mint card
 * flips forward (rotateX 8deg to 0, y 40 to 0) while the old one sinks into
 * the dark stack behind, the list marker stretches to the active item and the
 * counter rolls. Clicking a list item jumps to its step.
 * Mobile: a snap carousel of the six cards; the card at the snap point turns
 * mint and the counter follows.
 * Reduced motion: the static design (second value showing); the list and the
 * carousel still switch values, without animation.
 */
export const AboutValues = () => {
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLUListElement>(null);
  const lenis = useLenis();
  const [active, setActive] = useState(1);
  const shown = useRef(1);
  const motionOn = useRef(false);
  const pin = useRef<ScrollTrigger | null>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(`${MQ.motion} and ${MQ.desktop}`, () => {
        const cards = gsap.utils.toArray<HTMLElement>('[data-vcard]', root.current);
        motionOn.current = true;
        gsap.set(cards, { autoAlpha: 0 });
        gsap.set(cards[0], { autoAlpha: 1 });
        shown.current = 0;
        setActive(0);
        pin.current = ScrollTrigger.create({
          trigger: root.current,
          start: 'top top',
          end: '+=300%',
          pin: true,
          anticipatePin: 1,
          onUpdate: (self) => setActive(Math.min(values.length - 1, Math.floor(self.progress * values.length))),
        });
        return () => {
          motionOn.current = false;
          pin.current = null;
          gsap.set(cards, { clearProps: 'all' });
        };
      });
    },
    { scope: root },
  );

  // Card swap (motion, desktop only).
  useGSAP(
    () => {
      const from = shown.current;
      shown.current = active;
      if (!motionOn.current || from === active) return;
      const cards = gsap.utils.toArray<HTMLElement>('[data-vcard]', root.current);
      gsap.fromTo(
        cards[active],
        { rotateX: 8, y: 40, autoAlpha: 0, transformPerspective: 1200, transformOrigin: '50% 100%' },
        { rotateX: 0, y: 0, autoAlpha: 1, duration: 0.6, overwrite: true },
      );
      gsap.to(cards[from], {
        x: 30,
        y: 14,
        rotation: 3,
        scale: 0.94,
        autoAlpha: 0,
        duration: 0.5,
        ease: 'power2.in',
        overwrite: true,
        onComplete: () => gsap.set(cards[from], { x: 0, y: 0, rotation: 0, scale: 1 }),
      });
    },
    { dependencies: [active], scope: root },
  );

  // Mobile carousel opens on the active value (the design shows the second).
  useEffect(() => {
    const el = track.current;
    if (el && el.offsetParent) el.scrollLeft = STEP * shown.current;
  }, []);

  const jump = (i: number) => {
    const st = pin.current;
    if (st && motionOn.current) {
      scrollToTarget(lenis, st.start + ((i + 0.5) / values.length) * (st.end - st.start));
      return;
    }
    setActive(i);
  };

  const onTrackScroll = () => {
    const el = track.current;
    if (!el) return;
    const i = Math.max(0, Math.min(values.length - 1, Math.round(el.scrollLeft / STEP)));
    if (i !== active) setActive(i);
  };

  return (
    <section ref={root} aria-labelledby="about-values-title" className="overflow-hidden bg-night px-5 py-16 lg:px-24 lg:py-28">
      <div className="mx-auto max-w-[1248px]">
        <div className="flex items-end justify-between gap-6 lg:min-h-[83px]">
          <h2
            id="about-values-title"
            className="max-w-[220px] text-[34px] leading-[1.06] tracking-[-1.7px] text-white lg:max-w-none lg:text-[56px] lg:tracking-[-2.8px]"
          >
            What we hold to.
          </h2>
          <p className="flex shrink-0 items-end gap-1 lg:gap-2">
            <DigitRoll value={active + 1} className="text-[40px] tracking-[-2px] text-mint lg:text-[64px] lg:tracking-[-3px]" />
            <span className="pb-0.5 text-sm text-white/40 lg:pb-1 lg:text-xl">/ {TOTAL}</span>
          </p>
        </div>

        {/* Desktop: list + card stage */}
        <div className="mt-14 hidden gap-12 lg:flex xl:gap-[72px]">
          <ul className="w-[320px] shrink-0 self-start border-t border-white/12 xl:w-[420px]">
            {values.map((v, i) => {
              const on = i === active;
              return (
                <li key={v.id} className="border-b border-white/12">
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => jump(i)}
                    className="group flex w-full items-center gap-3.5 py-[18px] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage-bright"
                  >
                    <span
                      aria-hidden="true"
                      className={`h-0.5 shrink-0 transition-[width,background-color] duration-300 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${
                        on ? 'w-6 bg-sage-bright' : 'w-2 bg-white/20 group-hover:bg-white/50'
                      }`}
                    />
                    <span
                      className={`text-lg font-medium leading-[1.3] transition-colors duration-300 ${
                        on ? 'text-white' : 'text-white/65 group-hover:text-white/85'
                      }`}
                    >
                      {v.title}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="relative h-[457px] min-w-0 flex-1 [perspective:1200px]">
            <div aria-hidden="true" className="absolute left-10 right-0 top-[30px] h-[420px] rotate-3 rounded-[32px] bg-ink opacity-50" />
            {values.map((v, i) => {
              const Icon = valueIcons[v.id];
              const on = i === active;
              return (
                <article
                  key={v.id}
                  data-vcard
                  aria-hidden={!on}
                  className={`absolute left-0 right-14 top-0 flex h-[440px] flex-col justify-between rounded-[32px] bg-cream p-12 ${on ? 'visible' : 'invisible'}`}
                >
                  {Icon && <Icon aria-hidden="true" strokeWidth={1.75} className="size-14 text-ink" />}
                  <div className="flex flex-col gap-4">
                    <h3 className="text-[40px] leading-[1.06] tracking-[-2px] text-ink xl:text-[52px] xl:tracking-[-2.6px]">{v.title}.</h3>
                    <p className="text-xl leading-[1.5] text-[#2D4A3A]">{v.description}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Mobile: snap carousel */}
        <ul
          ref={track}
          onScroll={onTrackScroll}
          className="-mx-5 mt-6 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 [scrollbar-width:none] lg:hidden [&::-webkit-scrollbar]:hidden"
        >
          {values.map((v, i) => {
            const Icon = valueIcons[v.id];
            const on = i === active;
            return (
              <li
                key={v.id}
                className={`flex h-[300px] w-[300px] shrink-0 snap-start flex-col justify-between rounded-3xl p-6 transition-colors duration-300 motion-reduce:transition-none ${
                  on ? 'bg-cream' : 'bg-ink'
                }`}
              >
                {Icon && (
                  <Icon aria-hidden="true" strokeWidth={1.75} className={`size-8 transition-colors duration-300 ${on ? 'text-ink' : 'text-mint'}`} />
                )}
                <h3 className={`text-[26px] leading-[1.3] tracking-[-1px] transition-colors duration-300 ${on ? 'text-ink' : 'text-white'}`}>
                  {v.title}
                </h3>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
};
