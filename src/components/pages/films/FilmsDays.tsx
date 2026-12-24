import { useEffect, useRef, useState } from 'react';
import { filmDays } from '../../../constants/films';
import { gsap, MQ, useGSAP } from '../../../motion/gsap';
import { revealLines } from '../../../motion/reveal';
import { Picture } from '../../ui/Picture';

/**
 * The five days. The picture stays put while the days scroll past it, and each
 * day wipes the next frame of The Sketch up over the last one: a drawing on day
 * 1, a working app on day 5. A line down the days fills as you go.
 * Reduced motion: the pictures change without the wipe.
 */
export const FilmsDays = () => {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const rows = [...(root.current?.querySelectorAll('[data-day]') ?? [])];
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(rows.indexOf(e.target))),
      // A thin band: just under the middle, clear of the pinned picture on phones.
      { rootMargin: '-55% 0px -44% 0px' },
    );
    rows.forEach((r) => io.observe(r));
    return () => io.disconnect();
  }, []);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        const q = gsap.utils.selector(root);
        const split = revealLines(q('h2')[0]);
        gsap.fromTo(
          q('[data-days-fill]'),
          { scaleY: 0 },
          { scaleY: 1, ease: 'none', scrollTrigger: { trigger: q('[data-days]')[0], start: 'top 55%', end: 'bottom 55%', scrub: 0.3 } },
        );
        return () => split.revert();
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} aria-labelledby="films-days-title" className="bg-white px-5 py-20 lg:px-24 lg:py-32">
      <div className="mx-auto max-w-[1248px]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <h2
            id="films-days-title"
            className="text-balance text-[36px] leading-[1.06] tracking-[-1.7px] text-ink lg:text-[64px] lg:leading-[1.02] lg:tracking-[-3.2px]"
          >
            How the five days go.
          </h2>
          <p className="max-w-[400px] text-[17px] leading-[1.5] text-body lg:pb-2">
            A 3D film takes the same four steps, on the dates we agree with you.
          </p>
        </div>

        <div className="mt-8 lg:mt-14 lg:grid lg:grid-cols-[7fr_5fr] lg:gap-20">
          <div className="films-days-pin">
            <div className="relative aspect-video overflow-hidden rounded-2xl bg-surface-2 lg:rounded-3xl">
              {filmDays.map((d, i) => (
                <div key={d.day} className="films-wipe absolute inset-0" data-on={i <= active} aria-hidden={i !== active}>
                  <Picture src={`/films/day-${i + 1}.jpg`} alt={d.alt} loading="lazy" phone width={1600} height={900} className="h-full w-full object-cover" />
                </div>
              ))}
            </div>
          </div>

          <ol data-days className="relative">
            <span aria-hidden="true" className="absolute bottom-0 left-0 top-0 w-0.5 bg-line" />
            <span data-days-fill aria-hidden="true" className="absolute bottom-0 left-0 top-0 w-0.5 origin-top bg-sage" />
            {filmDays.map((d, i) => (
              <li key={d.day} data-day className="films-day flex flex-col justify-center py-6 pl-6 lg:py-8 lg:pl-10">
                <p className="films-day-mark relative text-[15px] font-medium text-forest lg:text-base" data-on={i <= active}>
                  Day {d.day}
                </p>
                <h3 className="mt-2 text-[26px] leading-[1.12] tracking-[-0.9px] text-ink lg:mt-3 lg:text-[36px] lg:tracking-[-1.4px]">{d.title}</h3>
                <p className="mt-3 max-w-[420px] text-base leading-[1.55] text-body lg:text-lg">{d.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
};
