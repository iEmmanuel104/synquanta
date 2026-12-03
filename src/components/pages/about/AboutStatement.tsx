import { Fragment, useRef } from 'react';
import { gsap, MQ, useGSAP } from '../../../motion/gsap';

/**
 * Desktop lines as drawn in the design. Words wrapped in [] only show on
 * desktop; mobile reads "...and stay with them to launch." and wraps
 * naturally.
 */
const LINES = [
  'We are SynQuanta Technologies.',
  'A software product studio that',
  'does its homework first. We design',
  'and build web and mobile products,',
  'and stay with them [from] [the] [first]',
  '[sketch] [through] to launch.',
];

const WORDS = LINES.flatMap((line, li) =>
  line.split(' ').map((raw, wi, arr) => ({
    text: raw.replace(/[[\]]/g, ''),
    desktopOnly: raw.startsWith('['),
    lineEnd: wi === arr.length - 1 && li < LINES.length - 1,
  })),
);

/** Words lit at load: lines 1-3 on desktop, the first four mobile lines. */
const LIT_DESKTOP = 15;
const LIT_MOBILE = 11;

/**
 * ★ About intro: one sentence fills the first screen and its words light up
 * from faint (16%) to ink one by one as you scroll (scrubbed). Desktop pins
 * for ~150vh; mobile lights by scroll position without a pin. The opening
 * lines are lit at load so the page never opens blank.
 * Reduced motion: the whole sentence in ink.
 */
export const AboutStatement = () => {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const words = gsap.utils.toArray<HTMLElement>('[data-word]', root.current);
      const mm = gsap.matchMedia();
      mm.add(`${MQ.motion} and ${MQ.desktop}`, () => {
        const rest = words.slice(LIT_DESKTOP);
        gsap.set(rest, { opacity: 0.16 });
        gsap.to(rest, {
          opacity: 1,
          ease: 'none',
          stagger: 0.1,
          scrollTrigger: { trigger: root.current, start: 'top top', end: '+=150%', pin: true, anticipatePin: 1, scrub: 0.5 },
        });
      });
      mm.add(`${MQ.motion} and ${MQ.mobile}`, () => {
        const rest = words.slice(LIT_MOBILE).filter((w) => !w.dataset.desktopOnly);
        gsap.set(rest, { opacity: 0.16 });
        gsap.to(rest, {
          opacity: 1,
          ease: 'none',
          stagger: 0.1,
          scrollTrigger: { trigger: '[data-statement]', start: 'top 30%', end: 'bottom 45%', scrub: 0.5 },
        });
      });
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      className="flex min-h-[720px] flex-col justify-center bg-surface px-5 py-10 lg:min-h-[calc(100svh-var(--header-h))] lg:px-24 lg:py-16"
    >
      <div className="mx-auto flex w-full max-w-[1248px] flex-col gap-5 lg:gap-10">
        <p className="text-sm font-medium text-body lg:text-[15px] lg:text-forest">About us</p>
        <h1
          data-statement
          className="text-[40px] leading-[1.08] tracking-[-1.8px] text-ink lg:text-[76px] lg:tracking-[-3.8px]"
        >
          {WORDS.map((w, i) => (
            <Fragment key={i}>
              <span
                data-word
                data-desktop-only={w.desktopOnly || undefined}
                className={w.desktopOnly ? 'hidden lg:inline' : undefined}
              >
                {w.text}
              </span>
              {w.lineEnd ? (
                <>
                  <br className="hidden lg:inline" />
                  <span className="lg:hidden"> </span>
                </>
              ) : (
                <span className={w.desktopOnly ? 'hidden lg:inline' : undefined}> </span>
              )}
            </Fragment>
          ))}
        </h1>
      </div>
    </section>
  );
};
