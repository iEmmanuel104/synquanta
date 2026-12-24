import { useRef, useState } from 'react';
import { filmFaqs } from '../../../constants/films';
import { gsap, MQ, useGSAP } from '../../../motion/gsap';
import { revealLines } from '../../../motion/reveal';
import { FaqAccordionItem } from '../faq/FaqAccordionItem';

export const FilmsFaq = () => {
  const root = useRef<HTMLElement>(null);
  const [open, setOpen] = useState<number | null>(0);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        const split = revealLines(root.current!.querySelector('h2')!);
        return () => split.revert();
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} aria-labelledby="films-faq-title" className="bg-surface px-5 py-20 lg:px-24 lg:py-32">
      <div className="mx-auto max-w-[1248px] lg:grid lg:grid-cols-[5fr_7fr] lg:gap-20">
        <h2
          id="films-faq-title"
          className="text-balance text-[36px] leading-[1.06] tracking-[-1.7px] text-ink lg:text-[64px] lg:leading-[1.02] lg:tracking-[-3.2px]"
        >
          Before you start.
        </h2>
        <div className="mt-8 border-b border-line lg:mt-2">
          {filmFaqs.map((f, i) => (
            <FaqAccordionItem key={f.q} item={f} index={i} open={open === i} onToggle={() => setOpen(open === i ? null : i)} query="" spotlight={false} />
          ))}
        </div>
      </div>
    </section>
  );
};
