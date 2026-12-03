import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { gsap, MQ, useGSAP } from '../../../motion/gsap';
import { onPageEnter } from '../../../motion/pageEnter';
import { revealLines } from '../../../motion/reveal';

/*
 * Orbit geometry, in the design's 300×300 box (frame A7la9H, node MKLyx).
 * Centre (150,150), outer ring r150, inner ring r75, core r18.
 * The highlighted arc runs from 12 o'clock (-90°) to -37°: where the satellite
 * used to be. The dashed trail is a straight line from inside the ring out to
 * the satellite at (309,3).
 */
const C = 150;
const R = 149.25;
const polar = (deg: number) => {
  const a = (deg * Math.PI) / 180;
  return { x: C + R * Math.cos(a), y: C + R * Math.sin(a) };
};
const ARC_FROM = -90;
const ARC_TO = -37;
const arcEnd = polar(ARC_TO);
const ARC_D = `M ${C} ${C - R} A ${R} ${R} 0 0 1 ${arcEnd.x.toFixed(2)} ${arcEnd.y.toFixed(2)}`;
const TRAIL_FROM = { x: 200, y: 45 };
const SAT = { x: 309, y: 3 };
// Where the trail crosses the outer ring: the satellite leaves its orbit here.
const EXIT_T = 0.3636;
const EXIT = { x: TRAIL_FROM.x + (SAT.x - TRAIL_FROM.x) * EXIT_T, y: TRAIL_FROM.y + (SAT.y - TRAIL_FROM.y) * EXIT_T };
const EXIT_DEG = (Math.atan2(EXIT.y - C, EXIT.x - C) * 180) / Math.PI;
// Length of the trail inside the ring, so the outer half's dashes continue the pattern.
const INNER_LEN = Math.hypot(EXIT.x - TRAIL_FROM.x, EXIT.y - TRAIL_FROM.y);
const pt = (p: { x: number; y: number }) => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`;

/**
 * 404 body (frames A7la9H desktop / sTkCJ mobile). The satellite rides the
 * highlighted arc, leaves along the dashed trail (8s, ease-out), then bobs.
 * Desktop: it leans a little toward the cursor. Phones: device tilt nudges it
 * when orientation events are available without a permission prompt.
 * Reduced motion: the still frame as drawn.
 */
export const LostOrbit = () => {
  const scope = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const root = scope.current;
      if (!root) return;
      const mm = gsap.matchMedia();

      mm.add(MQ.motion, () => {
        const sat = root.querySelector<SVGGElement>('[data-sat]');
        const bob = root.querySelector<SVGGElement>('[data-bob]');
        // The dashed trail is revealed through a mask (DrawSVG on a dashed
        // stroke would replace its dashes); the part inside the ring fades in.
        const trail = root.querySelector<SVGPathElement>('[data-trail-mask]');
        const inner = root.querySelector<SVGPathElement>('[data-trail-in]');
        const intro = root.querySelectorAll('[data-intro]');
        if (!sat || !bob || !trail || !inner) return;

        gsap.set(intro, { autoAlpha: 0, y: 14 });
        // Start on the ring at 12 o'clock with no trail drawn.
        const start = polar(ARC_FROM);
        gsap.set(sat, { x: start.x - SAT.x, y: start.y - SAT.y });
        gsap.set(trail, { drawSVG: '0% 0%' });
        gsap.set(inner, { autoAlpha: 0 });

        let split: ReturnType<typeof revealLines> | undefined;
        let tl: gsap.core.Timeline | undefined;
        const cancel = onPageEnter(() => {
          const title = root.querySelector('[data-title]');
          if (title) split = revealLines(title, { onScroll: false, delay: 0.1 });
          gsap.to(intro, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.08, delay: 0.3, ease: 'sq' });

          const along = { deg: ARC_FROM };
          tl = gsap.timeline({ delay: 0.4 });
          // Ride the arc to the exit point…
          tl.to(along, {
            deg: EXIT_DEG,
            duration: 1.2,
            ease: 'sine.inOut',
            onUpdate: () => {
              const p = polar(along.deg);
              gsap.set(sat, { x: p.x - SAT.x, y: p.y - SAT.y });
            },
          })
            // …then drift out along the trail, drawing it behind.
            .to(sat, { x: 0, y: 0, duration: 8, ease: 'power3.out' })
            .to(trail, { drawSVG: '0% 100%', duration: 8, ease: 'power3.out' }, '<')
            .to(inner, { autoAlpha: 1, duration: 1.6, ease: 'sine.out' }, '<1.2')
            // Slow bob once it has settled.
            .add(() => {
              gsap.to(bob, { y: -4, duration: 2.6, ease: 'sine.inOut', yoyo: true, repeat: -1 });
            }, 6);
        });

        return () => {
          cancel();
          tl?.kill();
          split?.revert();
        };
      });

      // Desktop: lean slightly toward the cursor.
      mm.add(`${MQ.motion} and ${MQ.desktop}`, () => {
        const lean = root.querySelector('[data-lean]');
        const orbit = root.querySelector('[data-orbit]');
        if (!lean || !orbit) return;
        const qx = gsap.quickTo(lean, 'x', { duration: 0.8, ease: 'power3.out' });
        const qy = gsap.quickTo(lean, 'y', { duration: 0.8, ease: 'power3.out' });
        const onMove = (e: PointerEvent) => {
          const r = orbit.getBoundingClientRect();
          const dx = (e.clientX - (r.left + r.width / 2)) / window.innerWidth;
          const dy = (e.clientY - (r.top + r.height / 2)) / window.innerHeight;
          qx(gsap.utils.clamp(-8, 8, dx * 16));
          qy(gsap.utils.clamp(-8, 8, dy * 16));
        };
        window.addEventListener('pointermove', onMove);
        return () => window.removeEventListener('pointermove', onMove);
      });

      // Phones: device tilt nudges it (only where no permission prompt is needed).
      mm.add(`${MQ.motion} and ${MQ.mobile}`, () => {
        const lean = root.querySelector('[data-lean]');
        if (!lean || typeof DeviceOrientationEvent === 'undefined') return;
        const needsPermission =
          typeof (DeviceOrientationEvent as unknown as { requestPermission?: unknown }).requestPermission === 'function';
        if (needsPermission) return;
        const qx = gsap.quickTo(lean, 'x', { duration: 1, ease: 'power3.out' });
        const qy = gsap.quickTo(lean, 'y', { duration: 1, ease: 'power3.out' });
        const onTilt = (e: DeviceOrientationEvent) => {
          if (e.gamma == null || e.beta == null) return;
          qx(gsap.utils.clamp(-8, 8, e.gamma / 4));
          qy(gsap.utils.clamp(-8, 8, (e.beta - 45) / 6));
        };
        window.addEventListener('deviceorientation', onTilt);
        return () => window.removeEventListener('deviceorientation', onTilt);
      });
    },
    { scope },
  );

  return (
    <section
      ref={scope}
      className="relative flex min-h-[700px] flex-col items-center justify-center overflow-hidden px-5 py-12 text-center lg:min-h-[max(720px,calc(100svh-89px))] lg:px-24 lg:py-24"
    >
      <div className="relative flex flex-col items-center">
        {/* Faint 404, still, behind the orbit */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[-68px] -translate-x-[calc(50%+6px)] select-none whitespace-nowrap text-[220px] leading-none tracking-[-14px] text-[#1B43320D] lg:top-[-4px] lg:-translate-x-[calc(50%+30px)] lg:text-[520px] lg:tracking-[-36px]"
        >
          404
        </span>

        <svg
          data-orbit
          viewBox="0 0 300 300"
          aria-hidden="true"
          className="relative h-[200px] w-[200px] overflow-visible lg:h-[300px] lg:w-[300px]"
        >
          <circle cx={C} cy={C} r={R} fill="none" stroke="#DCE6DF" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
          <circle cx={C} cy={C} r={74.25} fill="none" stroke="#95D5B2" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
          <circle cx={C} cy={C} r={18} fill="#1B4332" />
          <path d={ARC_D} fill="none" stroke="#52B788" strokeWidth={2.5} strokeLinecap="round" />
          <defs>
            <mask id="nf-trail-mask" maskUnits="userSpaceOnUse" x="-40" y="-40" width="380" height="380">
              <path data-trail-mask d={`M ${pt(EXIT)} L ${pt(SAT)}`} fill="none" stroke="#fff" strokeWidth={8} />
            </mask>
          </defs>
          <path
            data-trail-in
            d={`M ${pt(TRAIL_FROM)} L ${pt(EXIT)}`}
            fill="none"
            stroke="#52B788"
            strokeWidth={1.5}
            strokeDasharray="3 6"
          />
          <path
            d={`M ${pt(EXIT)} L ${pt(SAT)}`}
            mask="url(#nf-trail-mask)"
            fill="none"
            stroke="#52B788"
            strokeWidth={1.5}
            strokeDasharray="3 6"
            strokeDashoffset={(INNER_LEN % 9).toFixed(2)}
          />
          <g data-lean>
            <g data-bob>
              <g data-sat>
                <circle cx={SAT.x} cy={SAT.y} r={9} fill="#52B788" />
              </g>
            </g>
          </g>
        </svg>

        <p data-intro className="relative mt-5 text-[15px] font-medium leading-[19px] text-body">
          404
        </p>
        <h1
          data-title
          className="relative mt-5 max-w-[760px] text-[34px] leading-[1.06] tracking-[-0.05em] text-ink lg:text-[64px]"
        >
          This page wandered off.
        </h1>
        <p data-intro className="relative mt-5 max-w-[560px] text-[17px] leading-[1.5] text-body lg:text-[20px]">
          The link may be broken or the page may have moved. Let&rsquo;s get you back on track.
        </p>
        <div data-intro className="relative mt-5 pt-2">
          <Link
            to="/"
            className="sq-press inline-flex h-[49px] items-center rounded-full bg-ink px-6 text-[16px] font-medium leading-[21px] text-white hover:bg-[#245A43] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            Back to home
          </Link>
        </div>
      </div>
    </section>
  );
};
