import { useRef } from 'react';
import { gsap, MQ, useGSAP } from '../../../motion/gsap';
import { Picture } from '../../ui/Picture';

const SURFACE = '#F8FAF9';
const NIGHT = '#10281D';
const SAGE = '#52B788';

/** One node of the Research -> Design -> Build line. */
const Node = ({ label, lit, id }: { label: string; lit: boolean; id: string }) => (
  <div className="flex items-center gap-3 lg:gap-2.5">
    <span
      data-node={id}
      className={`size-3 shrink-0 rounded-full border-[1.5px] border-sage-bright lg:size-3.5 ${lit ? 'bg-sage-bright' : 'bg-night'}`}
    />
    <span data-label={id} className={`text-base font-medium leading-[1.3] lg:text-lg ${lit ? 'text-white' : 'text-white/50'}`}>
      {label}
    </span>
  </div>
);

/** Connector: a faint track with a sage fill that draws along it. */
const Connector = ({ id, filled }: { id: string; filled: boolean }) => (
  <div className="relative ml-[5px] h-[22px] w-0.5 bg-white/20 lg:ml-0 lg:h-0.5 lg:w-auto lg:flex-1">
    <span
      data-fill={id}
      data-off={filled ? undefined : ''}
      className="who-fill absolute inset-0 origin-top bg-sage-bright lg:origin-left"
    />
  </div>
);

/**
 * Who we are: the planning photo full bleed under a night-green scrim with
 * the studio copy and a Research -> Design -> Build line.
 * Motion, desktop: the photo enters as a 560px rounded card on the right and
 * grows to full bleed (scrubbed) while the copy fades in over the darkening
 * scrim. Mobile: the photo grows from an inset card to full width.
 * The line draws (left to right on desktop, down on mobile) and each node
 * fills as the line reaches it. Reduced motion: the static design.
 */
export const AboutWho = () => {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      const mm = gsap.matchMedia();

      mm.add({ motion: MQ.motion, desktop: MQ.desktop }, (ctx) => {
        const { motion, desktop } = ctx.conditions as { motion: boolean; desktop: boolean };
        if (!motion) return;
        const section = root.current!;
        const frame = q('[data-who-frame]')[0] as HTMLElement;

        if (desktop) {
          const card = () => {
            const w = section.offsetWidth;
            const h = section.offsetHeight;
            const cw = Math.min(560, w * 0.4);
            const ch = 400;
            const side = Math.max(96, (w - 1248) / 2);
            const top = (h - ch) / 2;
            return `inset(${top}px ${side}px ${top}px ${w - side - cw}px round 24px)`;
          };
          const tl = gsap.timeline({
            scrollTrigger: { trigger: section, start: 'top bottom', end: 'top top', scrub: 0.6, invalidateOnRefresh: true },
          });
          tl.fromTo(section, { backgroundColor: SURFACE }, { backgroundColor: NIGHT, ease: 'power1.in', duration: 0.45 }, 0.5)
            .fromTo(frame, { clipPath: card }, { clipPath: 'inset(0px 0px 0px 0px round 0px)', ease: 'none', duration: 1 }, 0)
            .fromTo(q('[data-who-photo]'), { scale: 1.12 }, { scale: 1, ease: 'none', duration: 1 }, 0)
            .fromTo(q('[data-who-scrim]'), { opacity: 0 }, { opacity: 1, ease: 'none', duration: 0.6 }, 0.35)
            .fromTo(q('[data-who-copy]'), { autoAlpha: 0, y: 32 }, { autoAlpha: 1, y: 0, ease: 'none', duration: 0.4 }, 0.6);
        } else {
          gsap.fromTo(
            frame,
            { clipPath: 'inset(0px 20px 0px 20px round 24px)' },
            {
              clipPath: 'inset(0px 0px 0px 0px round 0px)',
              ease: 'none',
              scrollTrigger: { trigger: section, start: 'top bottom', end: 'top 25%', scrub: 0.6 },
            },
          );
        }

        // The line: reset to unlit, then draw it once it scrolls into view.
        const axis = desktop ? 'scaleX' : 'scaleY';
        const fills = q('[data-fill]');
        gsap.set(fills, { [axis]: 0 });
        gsap.set(q('[data-node="d"], [data-node="b"]'), { backgroundColor: NIGHT });
        gsap.set(q('[data-label="d"], [data-label="b"]'), { color: 'rgba(255,255,255,0.5)' });
        const lit = (id: string) => [
          gsap.to(q(`[data-node="${id}"]`), { backgroundColor: SAGE, duration: 0.25 }),
          gsap.to(q(`[data-label="${id}"]`), { color: '#FFFFFF', duration: 0.25 }),
        ];
        const line = gsap.timeline({
          paused: true,
          defaults: { ease: 'power1.inOut' },
          scrollTrigger: { trigger: q('[data-who-line]')[0], start: 'top 85%', once: true },
        });
        line
          .to(q('[data-fill="rd"]'), { [axis]: 1, duration: 0.7 })
          .add(lit('d'))
          .to(q('[data-fill="db"]'), { [axis]: 1, duration: 0.7 }, '+=0.1')
          .add(lit('b'));
      });
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      aria-labelledby="who-title"
      className="relative flex flex-col overflow-hidden rounded-t-3xl bg-night pb-12 lg:block lg:h-[860px] lg:rounded-t-[32px] lg:pb-0"
    >
      <div data-who-frame className="relative h-[340px] overflow-hidden lg:absolute lg:inset-0 lg:h-auto">
        <Picture
          data-who-photo
          src="/r2/planning.jpg"
          alt="Hands typing on a laptop with code on the screen"
          loading="lazy"
          className="h-full w-full object-cover will-change-transform"
        />
        <div
          data-who-scrim
          aria-hidden="true"
          className="absolute inset-0 hidden bg-[linear-gradient(270deg,rgba(16,40,29,0.96)_0%,rgba(16,40,29,0.9)_48%,rgba(16,40,29,0.5)_75%,rgba(16,40,29,0.2)_100%)] lg:block"
        />
      </div>

      <div className="relative mx-auto flex w-full max-w-[1440px] flex-col gap-4 px-5 pt-8 lg:h-full lg:px-24 lg:pt-[150px]">
        <div data-who-copy className="flex max-w-[560px] flex-col gap-4 lg:gap-5">
          <h2 id="who-title" className="text-4xl leading-[1.06] tracking-[-1.8px] text-white lg:text-5xl lg:tracking-[-2.4px]">
            Who we are.
          </h2>
          <p className="text-lg font-medium leading-[1.35] text-cream lg:w-[564px] lg:text-[21px]">
            An independent studio, working with founders and teams.
          </p>
          <div className="flex flex-col gap-[1.6em] text-base leading-[1.6] text-white/80 lg:gap-[1.65em] lg:text-lg lg:leading-[1.65]">
            <p>
              SynQuanta Technologies, legally SynQuanta Technologies Ltd, designs and builds custom web and mobile
              products, staying involved beyond launch. Before code, we study the problem, the market and the people the
              product is meant to serve.
            </p>
            <p>
              Our clients are usually founders testing an idea or teams whose product has outgrown its first foundations.
              We tell them what we find, then build accordingly.
            </p>
          </div>
        </div>

        <div
          data-who-line
          aria-label="Research, then design, then build"
          role="img"
          className="flex flex-col items-start pt-4 lg:absolute lg:inset-x-24 lg:bottom-[137px] lg:flex-row lg:items-center lg:pt-0"
        >
          <Node id="r" label="Research" lit />
          <Connector id="rd" filled />
          <Node id="d" label="Design" lit />
          <Connector id="db" filled={false} />
          <Node id="b" label="Build" lit={false} />
        </div>
      </div>
    </section>
  );
};
