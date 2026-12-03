import { useRef, useState } from 'react';
import { gsap, MQ, ScrollTrigger, useGSAP } from '../../../motion/gsap';
import { revealLines } from '../../../motion/reveal';

const STEPS = [
  ['01', 'Learn', 'We learn how your business runs today: the people, the steps, the tools.'],
  ['02', 'Plan', 'We agree what the system should do first, and what it will cost.'],
  ['03', 'Build', 'We build it around the way you already work, and show progress as we go.'],
  ['04', 'Launch', 'We set it up, move your information across and train your team.'],
] as const;

const LAST = STEPS.length - 1;

/**
 * ★ How we work: a vertical timeline. The heading column sticks on the left
 * (desktop) with a 01 / 04 counter. A line draws down as you scroll (scrubbed);
 * each node fills as the line reaches it, its step tints mint and its numeral
 * turns ink, and the previous step relaxes back to plain.
 * Mobile: same timeline, no pin. Reduced motion (and the prerender): all four
 * steps plain, line full.
 */
export const HowWeWork = () => {
  const root = useRef<HTMLElement>(null);
  const list = useRef<HTMLOListElement>(null);
  // -1 = static (all plain, line full); otherwise the step the line has reached.
  const [active, setActive] = useState(-1);
  const [reached, setReached] = useState(LAST);

  useGSAP(
    () => {
      const sec = root.current;
      const ol = list.current;
      if (!sec || !ol) return;
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        const h = sec.querySelector('[data-how-title]');
        if (h) revealLines(h);

        const segs = gsap.utils.toArray<HTMLElement>('[data-seg-lit]', ol);
        let last = -2;
        const update = (p: number) => {
          const pos = p * LAST; // 0..3, in steps
          segs.forEach((s, i) => gsap.set(s, { scaleY: gsap.utils.clamp(0, 1, pos - i) }));
          const idx = Math.min(LAST, Math.floor(pos + 0.001));
          if (idx !== last) {
            last = idx;
            setActive(idx);
            setReached(idx);
          }
        };
        const st = ScrollTrigger.create({
          trigger: ol,
          start: 'top 60%',
          end: 'bottom 60%',
          scrub: true,
          invalidateOnRefresh: true,
          onUpdate: (self) => update(self.progress),
          onRefresh: (self) => update(self.progress),
        });
        update(st.progress);
        return () => {
          gsap.set(segs, { clearProps: 'transform' });
          setActive(-1);
          setReached(LAST);
        };
      });
    },
    { scope: root },
  );

  const counter = String((active < 0 ? LAST : active) + 1).padStart(2, '0');

  return (
    <section ref={root} aria-labelledby="erp-how-title" className="relative z-10 bg-surface-2 px-5 py-14 lg:px-24 lg:py-28">
      <div className="mx-auto flex max-w-[1248px] flex-col gap-4 lg:flex-row lg:items-start lg:gap-24">
        <div className="flex flex-col gap-4 pb-2 lg:sticky lg:top-[calc(var(--header-offset)+48px)] lg:w-[400px] lg:shrink-0 lg:pb-0 lg:[transition:top_320ms_cubic-bezier(.22,1,.36,1)]">
          <h2
            id="erp-how-title"
            data-how-title
            className="font-normal text-4xl leading-[1.06] tracking-[-1.8px] text-ink lg:text-[64px] lg:tracking-[-2.4px]"
          >
            How we work.
          </h2>
          <p className="text-base leading-[1.5] text-body lg:text-[19px]">Four clear steps, with you involved the whole way.</p>
          <p aria-hidden="true" className="hidden text-[15px] font-semibold tabular-nums text-sage lg:block">
            {counter} / 04
          </p>
        </div>

        <ol ref={list} className="relative flex min-w-0 flex-1 flex-col">
          {STEPS.map(([n, t, d], i) => {
            const on = i === active;
            const filled = i <= reached;
            return (
              <li
                key={n}
                aria-current={on ? 'step' : undefined}
                className={`relative flex gap-4 rounded-[20px] py-5 pl-9 pr-4 transition-colors duration-500 lg:gap-10 lg:rounded-3xl lg:pb-10 lg:pl-14 lg:pr-10 lg:pt-8 ${
                  on ? 'bg-cream' : 'bg-transparent'
                }`}
              >
                {i < LAST && (
                  <span aria-hidden="true" className="absolute left-1.5 top-[37px] h-full w-0.5 bg-line lg:left-[7px] lg:top-[52px]">
                    <span data-seg-lit className="absolute inset-0 origin-top bg-ink" />
                  </span>
                )}
                <span
                  aria-hidden="true"
                  className={`absolute left-0 top-[30px] z-10 h-3.5 w-3.5 rounded-full border-2 transition-colors duration-300 lg:top-11 lg:h-4 lg:w-4 ${
                    filled ? 'border-ink bg-ink' : 'border-[#B7C7BD] bg-surface'
                  }`}
                />
                <span
                  aria-hidden="true"
                  className={`w-[42px] shrink-0 text-4xl leading-[1.3] tracking-[-1.6px] transition-colors duration-300 lg:w-[67px] lg:text-[56px] lg:tracking-[-2.5px] ${
                    on ? 'text-ink' : 'text-[#B7C7BD]'
                  }`}
                >
                  {n}
                </span>
                <span className="flex flex-col gap-2 pt-0 lg:pt-0">
                  <span className="text-xl font-medium leading-[1.3] text-ink lg:text-[22px]">{t}</span>
                  <span className="text-[15px] leading-[1.5] text-body">{d}</span>
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
};
