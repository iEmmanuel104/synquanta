import { useEffect, useRef, useState } from 'react';
import { Copy, EyeOff, Layers, UserRound, type LucideIcon } from 'lucide-react';
import { gsap, MQ, useGSAP } from '../../../motion/gsap';
import { revealLines } from '../../../motion/reveal';

const PAINS: { icon: LucideIcon; cls: string; title: string; text: string }[] = [
  { icon: Layers, cls: 'erp-ico-layers', title: 'Information everywhere', text: 'Spread across spreadsheets, chat groups and separate apps.' },
  { icon: EyeOff, cls: 'erp-ico-eye', title: 'No full picture', text: 'Nobody can see how the business is doing without asking around.' },
  { icon: UserRound, cls: 'erp-ico-user', title: 'One person holds it all', text: 'Too much depends on someone remembering everything.' },
  { icon: Copy, cls: 'erp-ico-copy', title: 'Double work', text: 'The same details typed in again and again, with mistakes creeping in.' },
];
// Grid placement on desktop: two cards each side of the anchor panel.
const PLACE = ['lg:col-start-1 lg:row-start-1', 'lg:col-start-3 lg:row-start-1', 'lg:col-start-1 lg:row-start-2', 'lg:col-start-3 lg:row-start-2'];

interface Wire {
  d: string;
  dot: { x: number; y: number };
}

const R = 8;
/** Elbow from a card edge (sx, sy) to the panel edge (ex, ey), with rounded corners. */
const elbow = (sx: number, sy: number, ex: number, ey: number): string => {
  const mx = (sx + ex) / 2;
  const hx = Math.sign(ex - sx) || 1;
  const vy = Math.sign(ey - sy) || 1;
  const r = Math.min(R, Math.abs(ey - sy) / 2, Math.abs(mx - sx));
  return [
    `M${sx},${sy}`,
    `H${mx - hx * r}`,
    `Q${mx},${sy} ${mx},${sy + vy * r}`,
    `V${ey - vy * r}`,
    `Q${mx},${ey} ${mx + hx * r},${ey}`,
    `H${ex}`,
  ].join(' ');
};

/** Wires for the 1248px design, so the prerender already has them. */
const defaultWires = (): Wire[] => {
  const card = [
    [400, 125],
    [848, 125],
    [400, 415],
    [848, 415],
  ];
  const panel = { l: 474, r: 774, t: 150 };
  return card.map(([x, y], i) => {
    const left = i % 2 === 0;
    const ey = panel.t + (i < 2 ? 70 : 170);
    return { d: elbow(x, y, left ? panel.l : panel.r, ey), dot: { x, y } };
  });
};

/**
 * Pains bento wired to the anchor panel that the converge section ended on.
 * Desktop: connectors draw from the panel to each card (150ms stagger) and the
 * cards fade up as their line arrives. Icons loop a little on hover.
 * Mobile: the panel first, then the four cards stacked on a left connector
 * that draws down as each card slides in. Reduced motion: static.
 */
export const Pains = () => {
  const root = useRef<HTMLElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const [wires, setWires] = useState<Wire[]>(defaultWires);
  const [size, setSize] = useState({ w: 1248, h: 540 });

  useEffect(() => {
    const el = grid.current;
    if (!el) return;
    const measure = () => {
      if (!el.offsetWidth || window.innerWidth < 1024) return;
      const cards = el.querySelectorAll<HTMLElement>('[data-pain]');
      const panel = el.querySelector<HTMLElement>('[data-anchor]');
      if (!panel || cards.length < 4) return;
      const pl = panel.offsetLeft;
      const pr = pl + panel.offsetWidth;
      const pt = panel.offsetTop;
      const ph = panel.offsetHeight;
      setWires(
        Array.from(cards).map((c, i) => {
          const left = i % 2 === 0;
          const x = left ? c.offsetLeft + c.offsetWidth : c.offsetLeft;
          const y = c.offsetTop + c.offsetHeight / 2;
          const ey = pt + ph * (i < 2 ? 70 / 240 : 170 / 240);
          return { d: elbow(x, y, left ? pl : pr, ey), dot: { x, y } };
        }),
      );
      setSize({ w: el.offsetWidth, h: el.offsetHeight });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useGSAP(
    () => {
      const sec = root.current;
      const g = grid.current;
      if (!sec || !g) return;
      const mm = gsap.matchMedia();

      mm.add(MQ.motion, () => {
        const h = sec.querySelector('[data-pains-title]');
        if (h) revealLines(h);
      });

      mm.add(`${MQ.motion} and ${MQ.desktop}`, () => {
        const panel = g.querySelector('[data-anchor]');
        const lines = gsap.utils.toArray<SVGPathElement>('[data-wire]', g);
        const dots = gsap.utils.toArray<SVGCircleElement>('[data-wire-dot]', g);
        const cards = gsap.utils.toArray<HTMLElement>('[data-pain]', g);
        gsap.set(lines, { strokeDasharray: 1, strokeDashoffset: 1 });
        const tl = gsap.timeline({ scrollTrigger: { trigger: g, start: 'top 72%', once: true } });
        tl.from(panel, { scale: 0.92, autoAlpha: 0, duration: 0.6, ease: 'sq' });
        // Lines draw from the panel outwards, so play them reversed in path order (path starts at the card).
        lines.forEach((l, i) => {
          const at = 0.3 + i * 0.15;
          tl.fromTo(l, { strokeDashoffset: -1 }, { strokeDashoffset: 0, duration: 0.45, ease: 'power1.inOut' }, at)
            .from(dots[i], { scale: 0, transformOrigin: '50% 50%', duration: 0.2 }, at + 0.4)
            .from(cards[i], { y: 20, autoAlpha: 0, duration: 0.6, ease: 'sq' }, at + 0.35);
        });
      });

      mm.add(`${MQ.motion} and ${MQ.mobile}`, () => {
        const panel = g.querySelector('[data-anchor]');
        if (panel) gsap.from(panel, { scale: 0.94, autoAlpha: 0, duration: 0.6, scrollTrigger: { trigger: panel, start: 'top 85%', once: true } });
        gsap.utils.toArray<HTMLElement>('[data-pain-item]', g).forEach((item) => {
          const stem = item.querySelector('[data-stem]');
          const card = item.querySelector('[data-pain]');
          gsap
            .timeline({ scrollTrigger: { trigger: item, start: 'top 85%', once: true } })
            .from(stem, { scaleY: 0, transformOrigin: '50% 0%', duration: 0.3, ease: 'none' })
            .from(card, { x: -16, autoAlpha: 0, duration: 0.5, ease: 'sq' }, '-=0.05');
        });
      });
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      aria-labelledby="erp-pains-title"
      className="relative z-10 rounded-t-3xl bg-surface-2 px-5 py-14 lg:rounded-t-[32px] lg:px-24 lg:py-28"
    >
      <div className="mx-auto max-w-[1248px]">
        <div className="mb-4 flex max-w-[760px] flex-col gap-4 pb-2 lg:mb-12 lg:pb-0">
          <h2 id="erp-pains-title" data-pains-title className="font-normal text-4xl leading-[1.06] tracking-[-1.8px] text-ink lg:text-5xl lg:tracking-[-2.4px]">
            Sound familiar?
          </h2>
          <p className="text-base leading-[1.5] text-body lg:text-[19px]">These are the problems a joined-up system can help solve.</p>
        </div>

        <div
          ref={grid}
          className="relative flex flex-col lg:grid lg:grid-cols-[minmax(0,400fr)_minmax(0,448fr)_minmax(0,400fr)] lg:grid-rows-[250px_250px] lg:gap-y-10"
        >
          <svg aria-hidden="true" className="pointer-events-none absolute inset-0 hidden h-full w-full overflow-visible lg:block" viewBox={`0 0 ${size.w} ${size.h}`}>
            {wires.map((w, i) => (
              <path key={i} data-wire d={w.d} pathLength={1} fill="none" stroke="#2D6A4F" strokeWidth={1.5} />
            ))}
            {wires.map((w, i) => (
              <circle key={i} data-wire-dot cx={w.dot.x} cy={w.dot.y} r={4} fill="#52B788" />
            ))}
          </svg>

          <div
            data-anchor
            className="relative z-10 flex h-[120px] items-center justify-center gap-3.5 rounded-[22px] bg-night shadow-[0_0_40px_rgba(82,183,136,0.33)] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:h-[240px] lg:w-[300px] lg:max-w-[calc(100%-48px)] lg:flex-col lg:gap-3 lg:self-center lg:justify-self-center lg:rounded-[28px] lg:shadow-[0_0_60px_rgba(82,183,136,0.33)]"
          >
            <img src="/brand-kit/orbit-atom-logomark-white.svg?v=2" alt="" className="h-9 w-9 lg:h-11 lg:w-11" />
            <span className="flex flex-col gap-0.5 lg:items-center lg:gap-3">
              <span className="text-xl text-white lg:text-2xl lg:tracking-[-0.8px]">One system</span>
              <span className="text-[13px] text-mint lg:text-sm">fixes all four</span>
            </span>
          </div>

          {PAINS.map(({ icon: Icon, cls, title, text }, i) => (
            <div key={title} data-pain-item className={`flex flex-col pl-5 lg:contents ${PLACE[i]}`}>
              <span data-stem aria-hidden="true" className="h-4 w-0.5 bg-forest lg:hidden" />
              <article
                data-pain
                className={`erp-pain flex flex-col gap-3 rounded-[20px] border border-line bg-white p-5 lg:rounded-3xl lg:p-7 ${PLACE[i]}`}
              >
                <Icon aria-hidden="true" className={`h-6 w-6 text-forest ${cls}`} strokeWidth={1.75} />
                <h3 className="text-lg font-medium leading-[1.3] text-ink lg:text-xl">{title}</h3>
                <p className="text-[15px] leading-[1.5] text-body">{text}</p>
              </article>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
