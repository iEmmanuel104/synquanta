import { useRef } from 'react';
import { filmIncludes, filmPrices, films, kindLabel, usd, type FilmKind } from '../../../constants/films';
import { gsap, MQ, useGSAP } from '../../../motion/gsap';
import { revealLines } from '../../../motion/reveal';
import { Picture } from '../../ui/Picture';
import type { OpenFilm } from './FilmPlayer';

/** The two prices side by side, then what both of them include. */
export const FilmsPrices = ({ onOpen, onPick }: { onOpen: OpenFilm; onPick: (kind: FilmKind) => void }) => {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        const q = gsap.utils.selector(root);
        const split = revealLines(q('h2')[0]);
        // Opacity only: hidden with autoAlpha, the buttons couldn't be reached with Tab.
        gsap.from(q('[data-price]'), {
          y: 32,
          opacity: 0,
          stagger: 0.12,
          clearProps: 'all',
          scrollTrigger: { trigger: q('[data-prices]')[0], start: 'top 85%', once: true },
        });
        gsap.from(q('[data-rule]'), {
          scaleX: 0,
          transformOrigin: '0 50%',
          duration: 0.9,
          stagger: 0.08,
          scrollTrigger: { trigger: q('[data-includes]')[0], start: 'top 85%', once: true },
        });
        return () => split.revert();
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="prices" aria-labelledby="films-price-title" className="bg-surface px-5 py-20 lg:px-24 lg:py-32">
      <div className="mx-auto max-w-[1248px]">
        <h2
          id="films-price-title"
          className="text-balance text-[36px] leading-[1.06] tracking-[-1.7px] text-ink lg:text-[64px] lg:leading-[1.02] lg:tracking-[-3.2px]"
        >
          Two kinds of film, two flat prices.
        </h2>

        <ul data-prices className="mt-8 grid grid-cols-1 gap-5 lg:mt-14 lg:grid-cols-2 lg:gap-8">
          {filmPrices.map((p) => (
            <li key={p.kind} data-price className="flex flex-col overflow-hidden rounded-3xl border border-line bg-white">
              <Picture
                src={`/films/${p.image}.jpg`}
                alt={p.alt}
                loading="lazy"
                phone
                width={1600}
                height={900}
                className="aspect-video w-full object-cover"
              />
              <div className="flex flex-1 flex-col p-6 lg:p-10">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <h3 className="text-[22px] leading-[1.2] tracking-[-0.5px] text-ink lg:text-[28px] lg:tracking-[-0.8px]">{kindLabel[p.kind]}</h3>
                  <p className="text-[40px] leading-none tracking-[-2px] text-ink lg:text-[56px] lg:tracking-[-2.8px]">{usd(p.usd)}</p>
                </div>
                <p className="mt-5 text-[17px] leading-[1.5] text-ink lg:mt-7 lg:text-[19px]">{p.text}</p>
                <p className="mt-2 text-base leading-[1.5] text-body">{p.when}</p>
                <p className="mt-5 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-base text-body">
                  Like
                  {films.map((f, i) =>
                    f.kind === p.kind ? (
                      <button
                        key={f.slug}
                        type="button"
                        onClick={(e) => onOpen(i, e.currentTarget)}
                        className="border-b border-line py-1 text-left font-medium text-ink transition-colors hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                      >
                        {f.name.split(', for')[0]}
                      </button>
                    ) : null,
                  )}
                </p>
                <div className="mt-auto pt-8">
                  <button
                    type="button"
                    onClick={() => onPick(p.kind)}
                    className="sq-press w-full rounded-full bg-ink px-6 py-3.5 text-base font-medium leading-[1.3] text-white hover:bg-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink lg:w-auto"
                  >
                    {p.cta}
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <h3 className="mt-14 text-[22px] leading-[1.2] tracking-[-0.5px] text-ink lg:mt-20 lg:text-[28px] lg:tracking-[-0.8px]">Both include</h3>
        <ul data-includes className="mt-5 grid grid-cols-1 sm:grid-cols-2 sm:gap-x-8 lg:mt-7 lg:grid-cols-4">
          {filmIncludes.map(([title, text]) => (
            <li key={title} className="relative pb-6 pt-4 lg:pt-5">
              <span data-rule aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-ink/25" />
              <p className="text-[17px] font-medium leading-[1.35] text-ink lg:text-lg">{title}</p>
              <p className="mt-1.5 max-w-[280px] text-base leading-[1.5] text-body">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};
