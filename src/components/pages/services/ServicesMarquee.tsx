import { Fragment, useRef } from 'react';
import { gsap, MQ, ScrollTrigger, useGSAP } from '../../../motion/gsap';
import { services } from '../../../constants';

const Row = () => (
  <>
    {services.map((s, i) => (
      <Fragment key={s.id}>
        <span className={`shrink-0 whitespace-nowrap ${i % 2 === 0 ? 'text-ink' : 'text-[#1B433238]'}`}>{s.title}</span>
        <span className="size-2.5 shrink-0 rounded-full bg-sage-bright lg:size-3.5" />
      </Fragment>
    ))}
  </>
);

/**
 * The eight service names in a sideways loop (~40s desktop, ~50s mobile),
 * alternating solid and faded. Scroll velocity speeds it up and scrolling up
 * flips its direction; hovering pauses it. Reduced motion: a static row.
 * Decorative (the catalogue below lists the same services), so aria-hidden.
 */
export const ServicesMarquee = () => {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add({ motion: MQ.motion, desktop: MQ.desktop }, (ctx) => {
        const { motion, desktop } = ctx.conditions as { motion: boolean; desktop: boolean };
        if (!motion) return;
        const el = track.current!;
        const loopSeconds = desktop ? 40 : 50;
        // One loop period: distance from the first copy to the second.
        const period = () => (el.children[services.length * 2] as HTMLElement).offsetLeft;
        let half = period();
        let x = 0;
        let dir = 1;
        let boost = 0;
        let hovered = false;
        let speed = 0;
        const setX = gsap.quickSetter(el, 'x', 'px');
        const measure = () => (half = period());
        const tick = (_t: number, dt: number) => {
          const base = half / loopSeconds;
          const target = hovered ? 0 : base * (1 + boost);
          speed += (target - speed) * 0.08;
          x = gsap.utils.wrap(-half, 0, x - (dir * speed * dt) / 1000);
          setX(x);
          boost *= 0.94;
        };
        gsap.ticker.add(tick);
        const st = ScrollTrigger.create({
          trigger: root.current,
          start: 'top bottom',
          end: 'bottom top',
          onUpdate: (self) => {
            dir = self.direction;
            boost = Math.min(Math.abs(self.getVelocity()) / 400, 6);
          },
          onRefresh: measure,
        });
        const enter = () => (hovered = true);
        const leave = () => (hovered = false);
        const host = root.current!;
        if (desktop) {
          host.addEventListener('pointerenter', enter);
          host.addEventListener('pointerleave', leave);
        }
        return () => {
          gsap.ticker.remove(tick);
          st.kill();
          host.removeEventListener('pointerenter', enter);
          host.removeEventListener('pointerleave', leave);
          gsap.set(el, { clearProps: 'transform' });
        };
      });
    },
    { scope: root },
  );

  return (
    <div
      ref={root}
      aria-hidden="true"
      className="flex h-[76px] items-center overflow-hidden border-y border-line bg-surface lg:h-[132px]"
    >
      <div
        ref={track}
        className="relative -ml-[60px] flex shrink-0 items-center gap-5 text-[30px] leading-[1.3] tracking-[-1.2px] will-change-transform lg:-ml-[180px] lg:gap-10 lg:text-[56px] lg:tracking-[-2.4px]"
      >
        <Row />
        <Row />
      </div>
    </div>
  );
};
