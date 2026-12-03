import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { Check, MousePointerClick } from 'lucide-react';
import { gsap, MQ, SplitText, T, useGSAP } from '../../../motion/gsap';
import { Picture } from '../../ui/Picture';

const DAYS = [
  { day: 'Mon', label: 'Brief', state: 'done' },
  { day: 'Tue', label: 'Wireframe', state: 'done' },
  { day: 'Wed', label: 'Clickable', state: 'now' },
  { day: 'Thu', label: '', state: 'empty' },
  { day: 'Fri', label: '', state: 'empty' },
] as const;

const CELL_BG = { done: '#D8F3DC', now: '#1B4332', empty: '#FFFFFF' } as const;

/**
 * Editorial explainer: the sheet that rises over the hero.
 * Motion: the heading masks in line by line once the sheet is in place, the
 * photo clip-reveals (desktop: from a narrow vertical strip; mobile: bottom to
 * top, scrubbed), and the week strip fills Mon → Wed with 'Clickable' pulsing
 * once. Reduced motion: the final state.
 */
export const HomeExplainer = () => {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(
        { motion: MQ.motion, desktop: `${MQ.motion} and ${MQ.desktop}` },
        (ctx) => {
          if (!ctx.conditions?.motion) return;
          const desktop = !!ctx.conditions.desktop;
          const el = root.current!;
          const h2 = el.querySelector('h2')!;

          // Heading: waits until the sheet has covered the hero on desktop.
          const split = SplitText.create(h2, {
            type: 'lines',
            mask: 'lines',
            autoSplit: true,
            linesClass: 'sq-line',
            onSplit(self) {
              return gsap.from(self.lines, {
                yPercent: 110,
                duration: T.reveal,
                stagger: T.lineStagger,
                scrollTrigger: { trigger: el, start: desktop ? 'top 12%' : 'top 80%', once: true },
              });
            },
          });

          const photo = el.querySelector('[data-explainer-photo]');
          gsap.fromTo(
            photo,
            { clipPath: desktop ? 'inset(0% 44% 0% 44% round 24px)' : 'inset(100% 0% 0% 0% round 24px)' },
            {
              clipPath: 'inset(0% 0% 0% 0% round 24px)',
              ease: 'none',
              scrollTrigger: { trigger: photo, start: 'top 92%', end: desktop ? 'center 55%' : 'top 35%', scrub: 0.5 },
            },
          );

          const strip = el.querySelector('[data-week-strip]');
          const cells = gsap.utils.toArray<HTMLElement>('[data-week-fill]', el);
          gsap.set(cells, { backgroundColor: '#FFFFFF', boxShadow: 'inset 0 0 0 1px #DCE6DF' });
          gsap.set(cells.map((c) => c.children), { autoAlpha: 0, y: 6 });
          const tl = gsap.timeline({ scrollTrigger: { trigger: strip, start: 'top 85%', once: true } });
          cells.forEach((c, i) => {
            tl.to(c, { backgroundColor: c.dataset.weekFill, boxShadow: 'inset 0 0 0 1px rgba(220,230,223,0)', duration: 0.35 }, i * 0.32);
            tl.to(c.children, { autoAlpha: 1, y: 0, duration: 0.35 }, i * 0.32 + 0.08);
          });
          tl.add(() => cells[cells.length - 1]?.classList.add('home-pulse'));

          return () => split.revert();
        },
      );
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      data-thread-explainer
      aria-labelledby="home-explainer-title"
      className="relative rounded-t-[28px] bg-surface px-5 pb-16 pt-14 lg:rounded-t-[32px] lg:pb-[120px] lg:pl-40 lg:pr-24 lg:pt-[190px]"
    >
      <div className="mx-auto max-w-[1184px]">
        <h2
          id="home-explainer-title"
          className="text-[52px] font-normal leading-[0.98] tracking-[-2.6px] text-ink lg:text-[104px] lg:tracking-[-5.6px]"
        >
          A clear plan
          <br />
          before we build.
        </h2>

        <div className="mt-6 grid gap-6 lg:mt-[72px] lg:grid-cols-[640fr_472fr] lg:gap-12 xl:gap-[72px]">
          <div data-explainer-photo className="relative h-[340px] overflow-hidden rounded-3xl lg:h-[560px]">
            <Picture
              src="/r2/building.jpg"
              alt="Hands typing on a laptop keyboard, lit in green"
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover"
            />
          </div>

          <div className="flex flex-col lg:gap-8 lg:pt-24">
            <p className="text-[17px] leading-[1.5] text-body lg:text-[22px] lg:leading-[1.45] lg:text-ink">
              Bring a half-formed idea, a rough spec, or a product that has stopped scaling. You get back a written plan and a price before anyone starts work.
            </p>

            <div className="mt-6 border-t border-line pt-5 lg:mt-0 lg:pt-7">
              <h3 className="text-lg font-medium text-ink lg:text-[19px]">You see it every week.</h3>
              <p className="mt-1.5 text-[15px] leading-[1.5] text-body lg:mt-3.5 lg:text-base">
                You get something to click through while there is still time to change your mind about it.
              </p>
              <ol data-week-strip className="mt-6 grid grid-cols-5 gap-1.5 lg:mt-3.5 lg:gap-1 lg:pt-2 xl:gap-2" aria-label="A typical first week">
                {DAYS.map((d) => (
                  <li key={d.day} className="flex min-w-0 flex-col gap-1.5">
                    <span className="text-[11px] font-medium leading-[14px] text-body lg:text-xs lg:leading-4">{d.day}</span>
                    <span
                      data-week-fill={d.state === 'empty' ? undefined : CELL_BG[d.state]}
                      className={[
                        // Icon over label, centred, so the longest label fits the narrowest cell.
                        'flex h-9 min-w-0 flex-col items-center justify-center overflow-hidden rounded-[10px] px-0.5 lg:h-14 lg:gap-1 lg:rounded-xl xl:px-1',
                        d.state === 'done' ? 'bg-cream text-ink' : '',
                        d.state === 'now' ? 'bg-ink text-white' : '',
                        d.state === 'empty' ? 'bg-white shadow-[inset_0_0_0_1px_#DCE6DF]' : '',
                      ].join(' ')}
                    >
                      {d.state === 'done' && <Check aria-hidden="true" className="hidden h-3.5 w-3.5 shrink-0 lg:block" strokeWidth={2} />}
                      {d.state === 'now' && (
                        <MousePointerClick aria-hidden="true" className="hidden h-3.5 w-3.5 shrink-0 text-mint lg:block" strokeWidth={2} />
                      )}
                      {d.label && <span className="max-w-full truncate text-[10px] font-medium leading-tight xl:text-xs">{d.label}</span>}
                      {!d.label && <span className="sr-only">Not started</span>}
                    </span>
                  </li>
                ))}
              </ol>
            </div>

            <Link
              to="/portfolio"
              className="mt-6 self-start border-b border-ink pb-[3px] text-[15px] font-medium text-ink transition-colors hover:border-forest hover:text-forest lg:mt-0 lg:text-base"
            >
              Explore the portfolio
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};
