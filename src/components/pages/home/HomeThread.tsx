import { useEffect, useRef, useState, type ReactNode } from 'react';
import { gsap, MQ, useGSAP } from '../../../motion/gsap';

interface Dims {
  w: number;
  h: number;
  x: number;
  dots: number[];
}

const R = 40; // corner radius where the thread turns toward Process
const STROKE = '#2D6A4F';

/**
 * "The thread" (design node J7ZJKa): a 1.5px forest line that starts beside the
 * explainer heading, runs down the left margin past Services and turns right
 * along the bottom of Services toward the Process track. Desktop only.
 * Geometry is measured from the wrapped sections, so it follows the real
 * layout. Motion: drawn with DrawSVG as you scroll; dots pop as the line
 * reaches them. Reduced motion: drawn in full.
 */
export const HomeThread = ({ children }: { children: ReactNode }) => {
  const root = useRef<HTMLDivElement>(null);
  const [dims, setDims] = useState<Dims | null>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const measure = () => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const explainer = el.querySelector<HTMLElement>('[data-thread-explainer]');
      const services = el.querySelector<HTMLElement>('[data-thread-services]');
      if (!explainer || !services) return;
      // The page content is 1440 wide and centred; the thread sits 56px in. The explainer starts 40px under the hero (the sheet lip).
      const x = Math.max(0, (w - 1440) / 2) + 56;
      const e = explainer.offsetTop;
      const s = services.offsetTop;
      setDims({ w, h, x, dots: [e + 190, e + 846, s + 772] });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useGSAP(
    () => {
      if (!dims) return;
      const mm = gsap.matchMedia();
      mm.add(`${MQ.motion} and ${MQ.desktop}`, () => {
        const el = root.current!;
        const v = el.querySelector('[data-thread-v]');
        const hz = el.querySelector('[data-thread-h]');
        const turnY = dims.h - 30;
        gsap.fromTo(
          v,
          { drawSVG: '0%' },
          {
            drawSVG: '100%',
            ease: 'none',
            scrollTrigger: { trigger: el, start: `top+=${dims.dots[0]} 60%`, end: `top+=${turnY} 60%`, scrub: 0.4 },
          },
        );
        gsap.fromTo(
          hz,
          { drawSVG: '0%' },
          {
            drawSVG: '100%',
            ease: 'none',
            scrollTrigger: { trigger: el, start: `top+=${turnY} 60%`, end: `top+=${turnY} 15%`, scrub: 0.4 },
          },
        );
        el.querySelectorAll<SVGCircleElement>('[data-thread-dot]').forEach((dot, i) => {
          gsap.from(dot, {
            scale: 0,
            transformOrigin: '50% 50%',
            duration: 0.45,
            ease: 'back.out(2)',
            scrollTrigger: { trigger: el, start: `top+=${dims.dots[i]} 60%`, toggleActions: 'play none none reverse' },
          });
        });
      });
    },
    { scope: root, dependencies: [dims], revertOnUpdate: true },
  );

  const turnY = dims ? dims.h - 30 : 0;

  return (
    // Pulled up 40px so the explainer's rounded top (the sheet lip) overlaps the hero.
    <div ref={root} className="relative z-[1] lg:-mt-10">
      {children}
      {dims && (
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[3] hidden lg:block"
          width={dims.w}
          height={dims.h}
          viewBox={`0 0 ${dims.w} ${dims.h}`}
          fill="none"
        >
          <path
            data-thread-v
            d={`M${dims.x} ${dims.dots[0]} V${turnY - R} Q${dims.x} ${turnY} ${dims.x + R} ${turnY}`}
            stroke={STROKE}
            strokeWidth={1.5}
          />
          <path data-thread-h d={`M${dims.x + R} ${turnY} H${dims.w}`} stroke={STROKE} strokeWidth={1.5} />
          <circle
            data-thread-dot
            cx={dims.x}
            cy={dims.dots[0]}
            r={6}
            fill="#52B788"
            stroke="#F8FAF9"
            strokeWidth={2}
            style={{ filter: 'drop-shadow(0 0 7px #52B788)' }}
          />
          <circle data-thread-dot cx={dims.x} cy={dims.dots[1]} r={6} fill="#1B4332" stroke="#F8FAF9" strokeWidth={2} />
          <circle data-thread-dot cx={dims.x} cy={dims.dots[2]} r={6} fill="#1B4332" stroke="#F8FAF9" strokeWidth={2} />
        </svg>
      )}
    </div>
  );
};
