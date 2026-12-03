import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { faqs } from '../../../constants/faq';
import { gsap, MQ, useGSAP } from '../../../motion/gsap';
import { revealLines } from '../../../motion/reveal';

// The design's wording for the first answer (one word differs from constants/faq.ts).
const ITEMS = faqs.map((f, i) =>
  i === 0
    ? {
        ...f,
        a: "We're a product studio. We design and build web and mobile products for founders and teams, from the first sketch through to launch, and keep working on them once they're live.",
      }
    : f,
);
const COLUMNS = [ITEMS.slice(0, 5), ITEMS.slice(5)];

/**
 * FAQ: centred head, two columns of questions (one list on mobile).
 * Motion: the heading masks in; rows fade up left column then right, 40ms
 * apart. Accordions spring open (~300ms) and the + turns into a −; opening
 * one closes the other in its column. Reduced motion: instant.
 */
export const HomeFaq = () => {
  const root = useRef<HTMLElement>(null);
  const [open, setOpen] = useState<(number | null)[]>([0, null]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        const el = root.current!;
        const split = revealLines(el.querySelector('h2')!);
        gsap.from(el.querySelectorAll('[data-faq-row]'), {
          y: 18,
          autoAlpha: 0,
          duration: 0.6,
          stagger: 0.04,
          scrollTrigger: { trigger: el.querySelector('[data-faq-cols]'), start: 'top 85%', once: true },
        });
        return () => split.revert();
      });
    },
    { scope: root },
  );

  const contact = (
    <p className="flex flex-wrap items-baseline gap-1.5 text-base text-body lg:justify-center lg:text-[17px]">
      Still have a question?
      <Link to="/contact" className="border-b border-ink pb-0.5 font-medium text-ink transition-colors hover:border-forest hover:text-forest">
        Contact us
      </Link>
    </p>
  );

  return (
    <section ref={root} aria-labelledby="home-faq-title" className="bg-white px-5 py-[72px] lg:px-24 lg:py-[120px]">
      <div className="mx-auto max-w-[1248px]">
        <div className="lg:text-center">
          <h2
            id="home-faq-title"
            className="text-4xl font-normal leading-[1.3] tracking-[-1.6px] text-ink lg:text-[72px] lg:tracking-[-2.6px]"
          >
            Before we begin.
          </h2>
          <div className="mt-5 hidden lg:block">{contact}</div>
        </div>

        <div data-faq-cols className="mt-6 grid lg:mt-16 lg:grid-cols-2 lg:gap-16">
          {COLUMNS.map((col, c) => (
            <ul key={c} className={c === 1 ? 'border-b border-line lg:border-b-0' : ''}>
              {col.map((item, i) => {
                const isOpen = open[c] === i;
                const id = `home-faq-${c}-${i}`;
                return (
                  <li key={item.q} data-faq-row className="border-t border-line">
                    <h3>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={id}
                        onClick={() => setOpen((o) => o.map((v, k) => (k === c ? (isOpen ? null : i) : v)))}
                        className="flex w-full items-center justify-between gap-3 py-[18px] text-left text-[17px] leading-[1.3] text-ink transition-colors hover:text-forest lg:py-[22px] lg:text-xl lg:tracking-[-0.3px]"
                      >
                        {item.q}
                        <span className="home-plus h-[18px] w-[18px] lg:h-5 lg:w-5" data-open={isOpen} aria-hidden="true" />
                      </button>
                    </h3>
                    <div id={id} className="home-collapse transition-[grid-template-rows,opacity,margin] data-[open=true]:-mt-2 lg:data-[open=true]:-mt-2.5" data-open={isOpen} aria-hidden={!isOpen}>
                      <div>
                        <p className="pb-[18px] text-base leading-[1.55] text-body lg:pb-[22px] lg:text-[17px]">{item.a}</p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          ))}
        </div>

        <div className="mt-6 lg:hidden">{contact}</div>
      </div>
    </section>
  );
};
