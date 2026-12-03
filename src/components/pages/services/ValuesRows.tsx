import { useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { gsap, MQ, ScrollTrigger, useGSAP } from '../../../motion/gsap';
import { values } from '../../../constants';
import { valueIcons } from './valueIcons';

/**
 * Values as type rows; one row at a time expands into the dark band and its
 * sentence slides in from the right.
 * Desktop: the section pins for ~120vh and scroll steps through the six rows;
 * hovering a row expands it instead. Mobile: tap a row, and while scrolling
 * the row at the centre expands. The background morphs off-white to mint
 * towards the bottom so the closing card grows out of it.
 * Reduced motion: the static design (fourth row open), rows still open on
 * click/tap.
 */
export const ValuesRows = () => {
  const root = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(3);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        gsap.fromTo(
          '[data-mint]',
          { opacity: 0 },
          { opacity: 1, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top 70%', end: 'bottom bottom', scrub: true } },
        );
      });
      mm.add(`${MQ.motion} and ${MQ.desktop}`, () => {
        setOpen(0);
        ScrollTrigger.create({
          trigger: root.current,
          start: 'bottom bottom',
          end: '+=120%',
          pin: true,
          anticipatePin: 1,
          onUpdate: (self) => setOpen(Math.min(values.length - 1, Math.floor(self.progress * values.length))),
        });
      });
      mm.add(`${MQ.motion} and ${MQ.mobile}`, () => {
        gsap.utils.toArray<HTMLElement>('[data-value-row]', root.current).forEach((row, i) =>
          ScrollTrigger.create({
            trigger: row,
            start: 'top 55%',
            end: 'bottom 45%',
            onToggle: (self) => self.isActive && setOpen(i),
          }),
        );
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} aria-labelledby="values-title" className="relative overflow-hidden bg-surface px-5 py-16 lg:px-24 lg:py-28">
      <div
        data-mint
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,#F8FAF9_0%,#F8FAF9_70%,#D8F3DC_100%)]"
      />
      <div className="relative mx-auto max-w-[1248px]">
        <h2 id="values-title" className="text-4xl leading-[1.06] tracking-[-1.8px] text-ink lg:text-[56px] lg:tracking-[-2.8px]">
          What we hold to.
        </h2>
        <ul className="mt-7 border-t border-line lg:mt-10">
          {values.map((v, i) => {
            const on = i === open;
            const Icon = valueIcons[v.id];
            return (
              <li
                key={v.id}
                data-value-row
                onMouseEnter={() => window.matchMedia(MQ.desktop).matches && setOpen(i)}
                className={`relative border-b border-line transition-[background-color,padding,border-radius] duration-300 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${
                  on ? 'rounded-[18px] bg-ink px-5 py-[22px] lg:rounded-3xl lg:px-8 lg:py-9' : 'rounded-none px-0 py-[18px] lg:py-[26px]'
                }`}
              >
                <h3>
                  <button
                    type="button"
                    aria-expanded={on}
                    aria-controls={`value-${v.id}`}
                    onClick={() => setOpen(on ? -1 : i)}
                    className={`flex w-full items-center text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sage-bright ${
                      on ? 'gap-3 lg:gap-8 lg:pr-[484px]' : 'gap-3.5 lg:gap-8'
                    }`}
                  >
                    {Icon && (
                      <Icon
                        aria-hidden="true"
                        strokeWidth={2}
                        className={`size-5 shrink-0 transition-colors duration-300 lg:size-7 ${on ? 'text-mint' : 'text-forest'}`}
                      />
                    )}
                    <span
                      className={`flex-1 transition-[font-size,color,letter-spacing] duration-300 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${
                        on
                          ? 'text-2xl leading-[1.3] tracking-[-0.8px] text-white lg:text-[52px] lg:tracking-[-2.4px]'
                          : 'text-[22px] leading-[1.3] tracking-[-0.8px] text-[#5E6E64] lg:text-[44px] lg:tracking-[-2px]'
                      }`}
                    >
                      {v.title}
                    </span>
                    <Plus
                      aria-hidden="true"
                      strokeWidth={1.75}
                      className={`hidden size-[22px] shrink-0 text-ink/40 transition-opacity duration-300 lg:block ${on ? 'opacity-0' : 'opacity-100'}`}
                    />
                  </button>
                </h3>
                <div
                  id={`value-${v.id}`}
                  data-open={on}
                  aria-hidden={!on}
                  className="svc-value-body lg:pointer-events-none lg:absolute lg:inset-y-0 lg:left-[764px] lg:right-8"
                >
                  <div className="min-h-0 overflow-hidden">
                    <p
                      className={`pt-2.5 text-[15px] leading-[1.5] text-cream transition-[opacity,translate] duration-500 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none lg:pt-0 lg:text-lg ${
                        on ? 'translate-x-0 opacity-100' : 'translate-x-6 opacity-0'
                      }`}
                    >
                      {v.description}
                    </p>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
};
