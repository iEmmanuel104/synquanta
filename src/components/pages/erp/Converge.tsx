import { useEffect, useRef, useState } from 'react';
import { gsap, MQ, ScrollTrigger, useGSAP } from '../../../motion/gsap';
import { revealLines } from '../../../motion/reveal';

const MODULES = ['Sales & clients', 'Stock', 'Invoices & money', 'Staff & tasks', 'Projects', 'Reports'];

type Side = 'left' | 'right';
interface ChipDef {
  label: string;
  side: Side;
  /** Position inside its side zone, from the 1248px design (zone is 414px wide). */
  x: number;
  y: number;
  rot: number;
  /** Where its line meets the panel edge, as a fraction of the panel height. */
  f: number;
}

const CHIPS: ChipDef[] = [
  { label: 'Spreadsheets', side: 'left', x: 26, y: 30, rot: -6, f: 0.38 },
  { label: 'Chat groups', side: 'left', x: 210, y: 141, rot: 4, f: 0.33 },
  { label: 'Paper notes', side: 'left', x: 58, y: 300, rot: -3, f: 0.51 },
  { label: 'Email threads', side: 'left', x: 250, y: 398, rot: 5, f: 0.8 },
  { label: 'Someone’s memory', side: 'right', x: 126, y: 45, rot: 5, f: 0.29 },
  { label: 'Stock book', side: 'right', x: 223, y: 220, rot: -4, f: 0.33 },
  { label: 'Invoices in a drawer', side: 'right', x: 96, y: 341, rot: 3, f: 0.55 },
  { label: 'WhatsApp photos', side: 'right', x: 243, y: 450, rot: -5, f: 0.87 },
];
// Rendered chip widths (px), used for the default lines and to keep chips inside their zone.
const CHIP_W = [142, 131, 129, 141, 172, 122, 178, 160];
// Arrival order: alternate sides so the panel fills from both.
const ORDER = [0, 4, 1, 5, 2, 6, 3, 7];

// Mobile: the falling-chips box (350 × 250 in the design).
const M_CHIPS: { label: string; x: number; y: number; rot: number }[] = [
  { label: 'Spreadsheets', x: -3, y: 10, rot: -6 },
  { label: 'Chat groups', x: 190, y: -10, rot: 5 },
  { label: 'Paper notes', x: 40, y: 64, rot: 3 },
  { label: 'Email threads', x: 198, y: 80, rot: -4 },
  { label: 'Someone’s memory', x: 10, y: 129, rot: 4 },
  { label: 'Stock book', x: 227, y: 150, rot: -5 },
  { label: 'Invoices in a drawer', x: 24, y: 189, rot: 4 },
  { label: 'WhatsApp photos', x: 194, y: 196, rot: -3 },
];

interface Pt {
  x: number;
  y: number;
}
interface Geo {
  w: number;
  h: number;
  lines: { s: Pt; c1: Pt; c2: Pt; e: Pt }[];
}

const bez = (g: Geo['lines'][number], t: number): Pt => {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return {
    x: a * g.s.x + b * g.c1.x + c * g.c2.x + d * g.e.x,
    y: a * g.s.y + b * g.c1.y + c * g.c2.y + d * g.e.y,
  };
};

const curve = (s: Pt, e: Pt) => {
  const dx = (e.x - s.x) * 0.5;
  return { s, c1: { x: s.x + dx, y: s.y }, c2: { x: e.x - dx, y: e.y }, e };
};

/** Default geometry for the 1248px stage, so the prerender already has lines. */
const defaultGeo = (): Geo => {
  const panel = { x: 414, y: 110, w: 420, h: 275 };
  const widths = CHIP_W;
  return {
    w: 1248,
    h: 520,
    lines: CHIPS.map((c, i) => {
      const left = c.side === 'left';
      const zx = left ? 0 : 834;
      const s = { x: zx + c.x + (left ? widths[i] : 0), y: c.y + 19 };
      const e = { x: left ? panel.x : panel.x + panel.w, y: panel.y + panel.h * c.f };
      return curve(s, e);
    }),
  };
};

const toD = (l: Geo['lines'][number]) => `M${l.s.x},${l.s.y} C${l.c1.x},${l.c1.y} ${l.c2.x},${l.c2.y} ${l.e.x},${l.e.y}`;

const Pill = ({ label, rot, small }: { label: string; rot: number; small?: boolean }) => (
  <span
    data-float
    className={`flex items-center whitespace-nowrap rounded-full border border-line bg-white font-medium text-ink shadow-[0_6px_16px_rgba(16,40,29,0.08)] ${
      small ? 'gap-1.5 px-3.5 py-2 text-[13px]' : 'gap-2 px-4 py-2.5 text-sm'
    }`}
    style={{ rotate: `${rot}deg` }}
  >
    <span className={`shrink-0 rounded-full bg-[#B7C4BC] ${small ? 'h-[7px] w-[7px]' : 'h-2 w-2'}`} />
    {label}
  </span>
);

const Panel = ({ mobile }: { mobile?: boolean }) => (
  <div
    data-panel
    className={`relative z-10 flex flex-col bg-night transition-shadow duration-700 ${
      mobile ? 'gap-5 rounded-[20px] p-6' : 'gap-5 rounded-[28px] p-8 xl:p-10'
    }`}
  >
    <p className={`font-medium text-white ${mobile ? 'text-xl' : 'text-2xl'}`}>One system</p>
    <ul className={`flex flex-wrap gap-2 ${mobile ? '' : 'xl:-mr-5'}`} aria-label="What one system holds">
      {MODULES.map((m) => (
        <li
          key={m}
          data-module
          className="rounded-full border border-mint/30 bg-white/8 px-3.5 py-[7px] text-sm font-medium leading-[1.3] text-cream transition-[background-color,color,border-color] duration-300 data-[lit=true]:border-sage-bright data-[lit=true]:bg-sage-bright data-[lit=true]:text-night"
        >
          {m}
        </li>
      ))}
    </ul>
    <p className={`leading-[1.5] text-white/70 ${mobile ? 'text-[15px]' : 'text-base'}`}>Enter it once. Everyone sees the same, up-to-date picture.</p>
  </div>
);

const GLOW = '0 0 60px rgba(82,183,136,0.45)';

/**
 * ★ Scattered → one. Desktop: pinned ~150vh and scrubbed. The chips drift;
 * as you scroll each dashed line draws, its chip slides along it into the
 * panel and vanishes, lighting one module. At the end the panel glows and
 * stays. Mobile: no pin; the chips fall along the arrow into the panel one by
 * one (120ms stagger) when it comes into view. Reduced motion: the scattered
 * state, lines drawn.
 */
export const Converge = () => {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [geo, setGeo] = useState<Geo>(defaultGeo);
  const geoRef = useRef(geo);
  geoRef.current = geo;

  // Measure the real stage (chips sit in fluid side zones) so lines meet the chips at any width.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () => {
      if (!el.offsetWidth) return;
      const panel = el.querySelector<HTMLElement>('[data-panel-wrap]');
      const chips = el.querySelectorAll<HTMLElement>('[data-chip]');
      if (!panel) return;
      const pr = { x: panel.offsetLeft, y: panel.offsetTop, w: panel.offsetWidth, h: panel.offsetHeight };
      const lines = CHIPS.map((c, i) => {
        const chip = chips[i];
        const zone = chip.offsetParent as HTMLElement;
        const left = c.side === 'left';
        const x0 = zone.offsetLeft + chip.offsetLeft;
        const s = { x: x0 + (left ? chip.offsetWidth : 0), y: zone.offsetTop + chip.offsetTop + chip.offsetHeight / 2 };
        const e = { x: left ? pr.x : pr.x + pr.w, y: pr.y + pr.h * c.f };
        return curve(s, e);
      });
      setGeo({ w: el.offsetWidth, h: el.offsetHeight, lines });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useGSAP(
    () => {
      const sec = root.current;
      const st = stage.current;
      if (!sec || !st) return;
      const mm = gsap.matchMedia();

      mm.add(MQ.motion, () => {
        const h = sec.querySelector('[data-converge-title]');
        if (h) revealLines(h);
        // Each chip drifts on its own clock.
        sec.querySelectorAll<HTMLElement>('[data-float]').forEach((el, i) => {
          gsap.to(el, { y: i % 2 ? 4 : -4, duration: 2.4 + (i % 4) * 0.45, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: (i % 3) * 0.3 });
        });
      });

      mm.add(`${MQ.motion} and ${MQ.desktop}`, () => {
        const chips = gsap.utils.toArray<HTMLElement>('[data-chip]', st);
        const masks = gsap.utils.toArray<SVGPathElement>('[data-mask-line]', st);
        const modules = gsap.utils.toArray<HTMLElement>('[data-module]', st);
        const panel = st.querySelector<HTMLElement>('[data-panel]');
        const prog = CHIPS.map(() => ({ t: 0 }));

        gsap.set(masks, { strokeDasharray: 1, strokeDashoffset: 1 });

        const render = () => {
          const g = geoRef.current;
          let arrived = 0;
          ORDER.forEach((ci, k) => {
            const t = prog[ci].t;
            const line = g.lines[ci];
            const p = bez(line, t);
            const fade = t < 0.75 ? 1 : Math.max(0, 1 - (t - 0.75) / 0.25);
            gsap.set(chips[ci], { x: p.x - line.s.x, y: p.y - line.s.y, autoAlpha: fade, scale: 1 - 0.35 * (1 - fade) });
            const done = t >= 0.999;
            if (done) arrived++;
            if (k < modules.length) modules[k].dataset.lit = String(done);
          });
          if (panel) panel.style.boxShadow = arrived === CHIPS.length ? GLOW : '';
        };

        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: sec,
            start: () => (sec.offsetHeight > window.innerHeight ? 'bottom bottom' : 'center center'),
            end: '+=150%',
            pin: true,
            anticipatePin: 1,
            scrub: 0.6,
            invalidateOnRefresh: true,
          },
        });
        ORDER.forEach((ci, k) => {
          const at = k * 0.09;
          tl.to(masks[ci], { strokeDashoffset: 0, duration: 0.22 }, at);
          tl.to(prog[ci], { t: 1, duration: 0.3, ease: 'power1.inOut', onUpdate: render }, at + 0.14);
        });
        tl.to({}, { duration: 0.15 });
        render();

        return () => {
          modules.forEach((m) => delete m.dataset.lit);
          if (panel) panel.style.boxShadow = '';
        };
      });

      mm.add(`${MQ.motion} and ${MQ.mobile}`, () => {
        const box = sec.querySelector<HTMLElement>('[data-m-box]');
        const arrow = sec.querySelector<HTMLElement>('[data-m-arrow]');
        const chips = gsap.utils.toArray<HTMLElement>('[data-m-chip]', sec);
        const modules = gsap.utils.toArray<HTMLElement>('[data-m-panel] [data-module]', sec);
        const panel = sec.querySelector<HTMLElement>('[data-m-panel] [data-panel]');
        if (!box || !arrow) return;
        const tl = gsap.timeline({ paused: true });
        chips.forEach((chip, k) => {
          const at = k * 0.12;
          const ax = arrow.offsetLeft + arrow.offsetWidth / 2 - (chip.offsetLeft + chip.offsetWidth / 2);
          const ay = arrow.offsetTop - (chip.offsetTop + chip.offsetHeight / 2);
          tl.to(chip, { x: ax, y: ay, duration: 0.35, ease: 'power2.in' }, at)
            .to(chip, { y: ay + arrow.offsetHeight + 24, scale: 0.6, autoAlpha: 0, duration: 0.25, ease: 'power1.in' }, at + 0.35)
            .add(() => {
              const m = modules[k % modules.length];
              if (m && k < modules.length) m.dataset.lit = 'true';
            }, at + 0.55);
        });
        tl.add(() => {
          if (panel) panel.style.boxShadow = GLOW;
        });
        const trig = ScrollTrigger.create({ trigger: box, start: 'top 45%', once: true, onEnter: () => tl.play() });
        return () => {
          trig.kill();
          modules.forEach((m) => delete m.dataset.lit);
          if (panel) panel.style.boxShadow = '';
        };
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} aria-labelledby="erp-converge-title" className="relative z-10 bg-surface px-5 py-14 lg:px-24 lg:py-28">
      <div className="mx-auto max-w-[1248px]">
        <div className="mb-6 flex max-w-[820px] flex-col gap-4 lg:mb-12">
          <h2
            id="erp-converge-title"
            data-converge-title
            className="font-normal text-4xl leading-[1.06] tracking-[-1.8px] text-ink lg:text-5xl lg:tracking-[-2.4px]"
          >
            From scattered to one system.
          </h2>
          <p className="text-base leading-[1.5] text-body lg:text-[19px]">
            An ERP is simply one system that brings your whole business together. We don’t sell you someone else’s software. We build yours around how
            you already work.
          </p>
        </div>

        {/* Desktop stage */}
        <div ref={stage} className="relative hidden h-[520px] lg:block">
          <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" viewBox={`0 0 ${geo.w} ${geo.h}`}>
            <defs>
              {geo.lines.map((l, i) => (
                <mask key={i} id={`erp-line-mask-${i}`} maskUnits="userSpaceOnUse" x={-20} y={-20} width={geo.w + 40} height={geo.h + 40}>
                  <path data-mask-line d={toD(l)} pathLength={1} fill="none" stroke="#fff" strokeWidth={6} strokeLinecap="round" />
                </mask>
              ))}
            </defs>
            {geo.lines.map((l, i) => (
              <path key={i} d={toD(l)} fill="none" stroke="#52B788" strokeWidth={1.5} strokeDasharray="3 6" mask={`url(#erp-line-mask-${i})`} />
            ))}
          </svg>

          {(['left', 'right'] as const).map((side) => (
            <div
              key={side}
              className={`absolute inset-y-0 w-[calc(50%-180px)] xl:w-[calc(50%-210px)] ${side === 'left' ? 'left-0' : 'right-0'}`}
            >
              {CHIPS.map((c, i) =>
                c.side === side ? (
                  <div
                    key={c.label}
                    data-chip
                    data-i={i}
                    className="absolute z-20"
                    // Keep chips clear of the panel when the side zones narrow (1024–1279).
                    style={{ left: `min(${((c.x / 414) * 100).toFixed(2)}%, calc(100% - ${CHIP_W[i] + (side === 'left' ? 8 : -40)}px))`, top: c.y }}
                  >
                    <Pill label={c.label} rot={c.rot} />
                  </div>
                ) : null,
              )}
            </div>
          ))}

          <div data-panel-wrap className="absolute left-[calc(50%-180px)] top-[110px] w-[360px] xl:left-[calc(50%-210px)] xl:w-[420px]">
            <Panel />
          </div>

          <p className="absolute left-0 top-[490px] max-w-[calc(50%-196px)] text-[15px] text-body xl:max-w-none">Today: the same details typed in three places.</p>
          <p className="absolute left-[calc(50%-180px)] top-[490px] text-[15px] font-medium text-forest xl:left-[calc(50%-210px)]">
            One system: enter it once.
          </p>
        </div>

        {/* Mobile: chips above an arrow into the panel */}
        <div className="flex flex-col gap-3 lg:hidden">
          <div data-m-box aria-hidden="true" className="relative mx-auto h-[250px] w-full max-w-[350px]">
            {M_CHIPS.map((c) => (
              <div key={c.label} data-m-chip className="absolute" style={{ left: `${(c.x / 350) * 100}%`, top: c.y }}>
                <Pill label={c.label} rot={c.rot} small />
              </div>
            ))}
            <span data-m-arrow className="absolute left-[calc(50%-5px)] top-[200px] block h-[50px] w-5">
              <svg viewBox="0 0 20 50" className="h-full w-full" fill="none" stroke="#52B788" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
                <path d="M10 2 V46 M3 39 L10 46 L17 39" />
              </svg>
            </span>
          </div>
          <div data-m-panel>
            <Panel mobile />
          </div>
        </div>
      </div>
    </section>
  );
};
